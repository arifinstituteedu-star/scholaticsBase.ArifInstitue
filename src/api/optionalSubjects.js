/**
 * optionalSubjects.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Persistence, Validation & Snapshot API for:
 *  1. Class-wise Optional Subject Settings (Branch + Class + Session isolated)
 *  2. Group-wise Optional Subject Configurations
 *  3. Student-wise Optional Subject Allocations (with history preservation)
 *  4. Calculation Profiles & Grade Scales
 *  5. Examination Snapshots & Result Publishing Protection
 * ─────────────────────────────────────────────────────────────────────────────
 */

import {
  COLLECTIONS,
  cleanId,
  getDocumentData,
  saveDocument,
  subscribeToDoc,
  withWriteMetadata,
} from './dataSchema.js';
import { extractFirebaseErrorDetails } from './firebaseDb.js';
import {
  DEFAULT_CALCULATION_PROFILES,
  DEFAULT_GRADE_SCALE,
  ENGINE_VERSION,
} from '../utils/resultCalculationEngine.js';

const STORAGE_PREFIX = 'scholasticbase_optional_config';

export const DEFAULT_ACADEMIC_SESSION = '2026';

export const DEFAULT_ALLOCATION_POLICY = {
  mode: 'single', // 'single' | 'multiple'
  minOptional: 1,
  maxOptional: 1,
  allowUnassignedExamCreation: true,
};

export const DEFAULT_CLASS_OPTIONAL_SETTINGS = {
  optionalSubjectEnabled: false,
  allocationPolicy: { ...DEFAULT_ALLOCATION_POLICY },
  calculationProfileId: 'optional_bonus',
  gradeScaleId: 'default_scale',
};

const buildConfigDocId = (schoolId) => {
  const safeSid = String(schoolId || '').trim();
  if (!safeSid || safeSid === 'PROGGA_DEFAULT' || safeSid === 'SCHOLASTICBASE_DEFAULT') {
    return 'optionalSubjectConfig';
  }
  return `optionalSubjectConfig_${safeSid}`;
};

const getLocalStorageKey = (schoolId) => `${STORAGE_PREFIX}_${schoolId || 'PROGGA_DEFAULT'}`;

export const buildClassContextKey = ({ branchKey, classKey, sessionId = DEFAULT_ACADEMIC_SESSION }) => {
  const b = cleanId(branchKey || 'general', 'general');
  const c = cleanId(classKey || 'class', 'class');
  const s = cleanId(sessionId || DEFAULT_ACADEMIC_SESSION, DEFAULT_ACADEMIC_SESSION);
  return `${s}::${b}::${c}`;
};

export const buildGroupContextKey = ({ branchKey, classKey, groupName, sessionId = DEFAULT_ACADEMIC_SESSION }) => {
  const classCtx = buildClassContextKey({ branchKey, classKey, sessionId });
  const g = cleanId(groupName || 'general', 'general');
  return `${classCtx}::${g}`;
};

const createEmptyConfig = () => ({
  activeSession: DEFAULT_ACADEMIC_SESSION,
  sessions: [DEFAULT_ACADEMIC_SESSION],
  classSettings: {},       // { [classContextKey]: { optionalSubjectEnabled, allocationPolicy, calculationProfileId, gradeScaleId } }
  groupOptionalSubjects: {}, // { [groupContextKey]: Array<OptionalSubjectDef> }
  studentAllocations: {},  // { [groupContextKey]: { [studentKey]: { studentId, studentName, roll, subjectIds: string[], subjects: string[], assignedAt, updatedAt } } }
  allocationHistory: [],   // Array<{ id, sessionId, branchKey, classKey, groupName, studentKey, previousSubjects, newSubjects, changedBy, changedAt, reason }>
  calculationProfiles: { ...DEFAULT_CALCULATION_PROFILES },
  gradeScales: {
    default_scale: {
      id: 'default_scale',
      name: 'Standard 5.00 Scale',
      bands: DEFAULT_GRADE_SCALE,
    },
  },
});

export const readOptionalConfigLocal = (schoolId) => {
  if (typeof window === 'undefined' || !window.localStorage) return createEmptyConfig();
  try {
    const raw = window.localStorage.getItem(getLocalStorageKey(schoolId));
    if (!raw) return createEmptyConfig();
    const parsed = JSON.parse(raw);
    const base = createEmptyConfig();
    return {
      ...base,
      ...parsed,
      classSettings: parsed.classSettings || {},
      groupOptionalSubjects: parsed.groupOptionalSubjects || {},
      studentAllocations: parsed.studentAllocations || {},
      allocationHistory: Array.isArray(parsed.allocationHistory) ? parsed.allocationHistory : [],
      calculationProfiles: { ...base.calculationProfiles, ...(parsed.calculationProfiles || {}) },
      gradeScales: { ...base.gradeScales, ...(parsed.gradeScales || {}) },
    };
  } catch {
    return createEmptyConfig();
  }
};

export const writeOptionalConfigLocal = (config, schoolId) => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(getLocalStorageKey(schoolId), JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('schoolOptionalConfigUpdate', { detail: { schoolId, config } }));
  } catch {
    // ignore storage quota errors
  }
};

export const loadOptionalConfig = async (schoolId) => {
  const local = readOptionalConfigLocal(schoolId);
  try {
    const docRef = { collection: COLLECTIONS.schoolData, docId: buildConfigDocId(schoolId), schoolId };
    const remote = await getDocumentData(docRef);
    if (remote) {
      const base = createEmptyConfig();
      const merged = {
        ...base,
        ...remote,
        classSettings: remote.classSettings || local.classSettings || {},
        groupOptionalSubjects: remote.groupOptionalSubjects || local.groupOptionalSubjects || {},
        studentAllocations: remote.studentAllocations || local.studentAllocations || {},
        allocationHistory: Array.isArray(remote.allocationHistory) ? remote.allocationHistory : local.allocationHistory,
        calculationProfiles: { ...base.calculationProfiles, ...(remote.calculationProfiles || {}) },
        gradeScales: { ...base.gradeScales, ...(remote.gradeScales || {}) },
      };
      writeOptionalConfigLocal(merged, schoolId);
      return merged;
    }
  } catch (err) {
    // fallback to local
  }
  return local;
};

export const saveOptionalConfig = async (config, schoolId) => {
  const payload = { ...createEmptyConfig(), ...(config || {}) };
  writeOptionalConfigLocal(payload, schoolId);
  const docId = buildConfigDocId(schoolId);
  const docRef = { collection: COLLECTIONS.schoolData, docId, schoolId };
  try {
    await saveDocument(docRef, withWriteMetadata(payload, schoolId ? { schoolId } : {}));
    return true;
  } catch (err) {
    const details = extractFirebaseErrorDetails(err, {
      operation: 'saveOptionalConfig',
      collection: COLLECTIONS.schoolData,
      docId,
    });
    console.error('[optionalSubjects] Firestore save error:', details, err);
    const enriched = new Error(details.message);
    enriched.name = details.name;
    enriched.code = details.code;
    enriched.syncDetails = details;
    throw enriched;
  }
};

export const subscribeToOptionalConfig = (schoolId, onUpdate) => {
  const docId = buildConfigDocId(schoolId);
  return subscribeToDoc(
    COLLECTIONS.schoolData,
    docId,
    (remote) => {
      if (!remote || typeof onUpdate !== 'function') return;
      const base = createEmptyConfig();
      const merged = {
        ...base,
        ...remote,
        classSettings: remote.classSettings || {},
        groupOptionalSubjects: remote.groupOptionalSubjects || {},
        studentAllocations: remote.studentAllocations || {},
        allocationHistory: Array.isArray(remote.allocationHistory) ? remote.allocationHistory : [],
        calculationProfiles: { ...base.calculationProfiles, ...(remote.calculationProfiles || {}) },
        gradeScales: { ...base.gradeScales, ...(remote.gradeScales || {}) },
      };
      writeOptionalConfigLocal(merged, schoolId);
      onUpdate(merged);
    },
    () => {}
  );
};

// ── Class-wise Settings ──────────────────────────────────────────────────────

export const getClassOptionalSettings = (config, { branchKey, classKey, sessionId }) => {
  const ctxKey = buildClassContextKey({ branchKey, classKey, sessionId: sessionId || config?.activeSession });
  const found = config?.classSettings?.[ctxKey];
  if (!found) return { ...DEFAULT_CLASS_OPTIONAL_SETTINGS, allocationPolicy: { ...DEFAULT_ALLOCATION_POLICY } };
  return {
    ...DEFAULT_CLASS_OPTIONAL_SETTINGS,
    ...found,
    optionalSubjectEnabled: Boolean(found.optionalSubjectEnabled),
    allocationPolicy: { ...DEFAULT_ALLOCATION_POLICY, ...(found.allocationPolicy || {}) },
  };
};

export const updateClassOptionalSettings = async (config, params, patch, schoolId) => {
  const ctxKey = buildClassContextKey({
    branchKey: params.branchKey,
    classKey: params.classKey,
    sessionId: params.sessionId || config?.activeSession,
  });
  const current = getClassOptionalSettings(config, params);
  const nextSettings = {
    ...current,
    ...patch,
    allocationPolicy: {
      ...current.allocationPolicy,
      ...(patch?.allocationPolicy || {}),
    },
    branchKey: params.branchKey,
    classKey: params.classKey,
    sessionId: params.sessionId || config?.activeSession || DEFAULT_ACADEMIC_SESSION,
    updatedAt: new Date().toISOString(),
  };

  const nextConfig = {
    ...(config || createEmptyConfig()),
    classSettings: {
      ...(config?.classSettings || {}),
      [ctxKey]: nextSettings,
    },
  };
  await saveOptionalConfig(nextConfig, schoolId);
  return nextConfig;
};

// ── Group-wise Optional Subjects ─────────────────────────────────────────────

export const getGroupOptionalSubjects = (config, { branchKey, classKey, groupName, sessionId }) => {
  const grpKey = buildGroupContextKey({
    branchKey,
    classKey,
    groupName,
    sessionId: sessionId || config?.activeSession,
  });
  const list = config?.groupOptionalSubjects?.[grpKey];
  return Array.isArray(list) ? list : [];
};

export const saveGroupOptionalSubjects = async (config, params, subjects, schoolId) => {
  const grpKey = buildGroupContextKey({
    branchKey: params.branchKey,
    classKey: params.classKey,
    groupName: params.groupName,
    sessionId: params.sessionId || config?.activeSession,
  });
  const normalized = (Array.isArray(subjects) ? subjects : []).map((s) => ({
    subjectId: s.subjectId || cleanId(s.subjectName, 'opt-sub'),
    subjectName: String(s.subjectName || '').trim(),
    subjectCode: String(s.subjectCode || '').trim(),
    subjectType: 'optional',
    fullMarks: Number(s.fullMarks ?? 100) || 100,
    passMarks: Number(s.passMarks ?? 33),
    cqTotal: Number(s.cqTotal ?? s.fullMarks ?? 70),
    cqPass: Number(s.cqPass ?? 23),
    mcqTotal: s.hasMcq === false ? 0 : Number(s.mcqTotal ?? 30),
    mcqPass: s.hasMcq === false ? 0 : Number(s.mcqPass ?? 10),
    hasMcq: s.hasMcq !== false,
    credit: Number(s.credit ?? 1) || 1,
    weight: Number(s.weight ?? 1) || 1,
    gradeScaleId: s.gradeScaleId || 'default_scale',
    status: s.status === 'Inactive' ? 'Inactive' : 'Active',
  })).filter((s) => s.subjectName);

  const nextConfig = {
    ...(config || createEmptyConfig()),
    groupOptionalSubjects: {
      ...(config?.groupOptionalSubjects || {}),
      [grpKey]: normalized,
    },
  };
  await saveOptionalConfig(nextConfig, schoolId);
  return nextConfig;
};

// ── Student-wise Allocation & Validation ─────────────────────────────────────

export const getStudentStableKey = (student) => {
  if (!student) return '';
  return String(student.id || student.studentId || `${student.roll || '00'}-${cleanId(student.name, 'student')}`).trim();
};

export const getGroupAllocations = (config, { branchKey, classKey, groupName, sessionId }) => {
  const grpKey = buildGroupContextKey({
    branchKey,
    classKey,
    groupName,
    sessionId: sessionId || config?.activeSession,
  });
  return config?.studentAllocations?.[grpKey] || {};
};

export const validateOptionalAssignment = ({
  student,
  subjectNames = [],
  groupOptionalSubjects = [],
  allocationPolicy = DEFAULT_ALLOCATION_POLICY,
  groupStudents = [],
}) => {
  const errors = [];
  if (!student) {
    return { valid: false, errors: ['Student record is missing.'] };
  }

  const studentKey = getStudentStableKey(student);
  const belongsToGroup = groupStudents.length === 0 || groupStudents.some((s) => getStudentStableKey(s) === studentKey);
  if (!belongsToGroup) {
    errors.push(`Student "${student.name}" does not belong to the selected group.`);
  }

  const cleanList = Array.from(new Set((subjectNames || []).map((n) => String(n || '').trim()).filter(Boolean)));
  if (cleanList.length !== (subjectNames || []).filter(Boolean).length) {
    errors.push('Duplicate optional subject assignment is not allowed.');
  }

  const activeMap = new Map(
    (groupOptionalSubjects || []).map((s) => [s.subjectName.toLowerCase(), s])
  );

  for (const name of cleanList) {
    const def = activeMap.get(name.toLowerCase());
    if (!def) {
      errors.push(`Subject "${name}" is not configured as an optional subject for this group.`);
    } else if (def.status === 'Inactive') {
      errors.push(`Subject "${name}" is Inactive and cannot receive new assignments.`);
    }
  }

  const minOpt = allocationPolicy.mode === 'single' ? 0 : Math.max(0, Number(allocationPolicy.minOptional ?? 0));
  const maxOpt = allocationPolicy.mode === 'single' ? 1 : Math.max(1, Number(allocationPolicy.maxOptional ?? 1));

  if (cleanList.length > maxOpt) {
    errors.push(`Cannot assign more than ${maxOpt} optional subject${maxOpt > 1 ? 's' : ''} per student.`);
  }
  if (cleanList.length > 0 && cleanList.length < minOpt) {
    errors.push(`At least ${minOpt} optional subject${minOpt > 1 ? 's' : ''} must be assigned.`);
  }

  return { valid: errors.length === 0, errors, normalizedSubjects: cleanList };
};

export const assignOptionalSubjectsToStudents = async (
  config,
  params,
  assignments = [], // Array<{ student, subjectNames: string[] }>
  schoolId,
  actorName = 'Administrator',
  reason = 'Manual allocation'
) => {
  const sessionId = params.sessionId || config?.activeSession || DEFAULT_ACADEMIC_SESSION;
  const grpKey = buildGroupContextKey({
    branchKey: params.branchKey,
    classKey: params.classKey,
    groupName: params.groupName,
    sessionId,
  });

  const classSettings = getClassOptionalSettings(config, params);
  const groupOptionalSubjects = getGroupOptionalSubjects(config, params);
  const currentAllocations = { ...(config?.studentAllocations?.[grpKey] || {}) };
  const historyEntries = [];
  const now = new Date().toISOString();

  for (const item of assignments) {
    const validation = validateOptionalAssignment({
      student: item.student,
      subjectNames: item.subjectNames,
      groupOptionalSubjects,
      allocationPolicy: classSettings.allocationPolicy,
      groupStudents: params.groupStudents || [],
    });
    if (!validation.valid) {
      throw new Error(validation.errors[0]);
    }

    const sKey = getStudentStableKey(item.student);
    const prev = currentAllocations[sKey];
    const prevSubjects = prev?.subjects || [];
    const nextSubjects = validation.normalizedSubjects;

    const subjectDefs = nextSubjects
      .map((name) => groupOptionalSubjects.find((o) => o.subjectName.toLowerCase() === name.toLowerCase()))
      .filter(Boolean);

    if (nextSubjects.length === 0) {
      delete currentAllocations[sKey];
    } else {
      currentAllocations[sKey] = {
        studentId: sKey,
        studentName: item.student.name || '',
        roll: item.student.roll || '',
        subjectIds: subjectDefs.map((d) => d.subjectId),
        subjects: subjectDefs.map((d) => d.subjectName),
        assignedAt: prev?.assignedAt || now,
        updatedAt: now,
        sessionId,
        groupName: params.groupName,
      };
    }

    if (JSON.stringify(prevSubjects) !== JSON.stringify(nextSubjects)) {
      historyEntries.push({
        id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        sessionId,
        branchKey: params.branchKey,
        classKey: params.classKey,
        groupName: params.groupName,
        studentKey: sKey,
        studentName: item.student.name || '',
        previousSubjects: prevSubjects,
        newSubjects: nextSubjects,
        changedBy: actorName,
        changedAt: now,
        reason,
      });
    }
  }

  const nextConfig = {
    ...(config || createEmptyConfig()),
    studentAllocations: {
      ...(config?.studentAllocations || {}),
      [grpKey]: currentAllocations,
    },
    allocationHistory: [
      ...historyEntries,
      ...(config?.allocationHistory || []),
    ].slice(0, 500),
  };

  await saveOptionalConfig(nextConfig, schoolId);
  return nextConfig;
};

// ── Exam Snapshot & Applicability Helpers ────────────────────────────────────

export const buildExamOptionalSnapshot = ({
  config,
  branchKey,
  classKey,
  groupName,
  sessionId,
  compulsorySubjects = [],
  groupStudents = [],
}) => {
  const effectiveSession = sessionId || config?.activeSession || DEFAULT_ACADEMIC_SESSION;
  const classSettings = getClassOptionalSettings(config, { branchKey, classKey, sessionId: effectiveSession });

  if (!classSettings.optionalSubjectEnabled) {
    return {
      optionalSubjectEnabled: false,
      sessionId: effectiveSession,
    };
  }

  const rawOptionalSubjects = getGroupOptionalSubjects(config, {
    branchKey,
    classKey,
    groupName,
    sessionId: effectiveSession,
  });
  const optionalSubjects = rawOptionalSubjects.filter((o) => o && o.status !== 'Inactive');
  const activeOptionalNameSet = new Set(
    optionalSubjects.map((o) => String(o.subjectName || '').trim().toLowerCase()).filter(Boolean)
  );
  const allocations = getGroupAllocations(config, {
    branchKey,
    classKey,
    groupName,
    sessionId: effectiveSession,
  });

  const profile =
    config?.calculationProfiles?.[classSettings.calculationProfileId] ||
    DEFAULT_CALCULATION_PROFILES[classSettings.calculationProfileId] ||
    DEFAULT_CALCULATION_PROFILES.optional_bonus;

  const gradeScaleObj =
    config?.gradeScales?.[classSettings.gradeScaleId] ||
    { id: 'default_scale', name: 'Standard 5.00 Scale', bands: DEFAULT_GRADE_SCALE };

  // Build frozen student -> optional subjects map
  const studentAssignments = {};
  const subjectCounts = {};
  optionalSubjects.forEach((opt) => {
    subjectCounts[opt.subjectName] = 0;
  });

  let unassignedCount = 0;
  (groupStudents || []).forEach((student) => {
    const sKey = getStudentStableKey(student);
    const alloc = allocations[sKey];
    const assignedNames = (Array.isArray(alloc?.subjects) ? alloc.subjects : []).filter(
      (subName) => activeOptionalNameSet.has(String(subName || '').trim().toLowerCase())
    );
    if (assignedNames.length === 0) {
      unassignedCount += 1;
    } else {
      studentAssignments[sKey] = {
        studentId: sKey,
        studentName: student.name || '',
        roll: student.roll || '',
        optionalSubjects: assignedNames,
      };
      assignedNames.forEach((subName) => {
        subjectCounts[subName] = (subjectCounts[subName] || 0) + 1;
      });
    }
  });

  return {
    optionalSubjectEnabled: true,
    sessionId: effectiveSession,
    branchKey,
    classKey,
    groupName,
    snapshotCreatedAt: new Date().toISOString(),
    snapshotVersion: 1,
    allocationPolicy: classSettings.allocationPolicy,
    compulsorySubjects: [...compulsorySubjects],
    optionalSubjects: optionalSubjects.map((o) => ({ ...o })),
    studentAssignments,
    subjectCounts,
    totalStudents: groupStudents.length,
    unassignedCount,
    calculationSnapshot: {
      ...profile,
      gradeScaleId: gradeScaleObj.id,
      gradeScaleName: gradeScaleObj.name,
      gradeScaleBands: gradeScaleObj.bands,
      engineVersion: ENGINE_VERSION,
    },
    auditHistory: [
      {
        action: 'snapshot_created',
        timestamp: new Date().toISOString(),
        details: `Initial snapshot with ${compulsorySubjects.length} compulsory and ${optionalSubjects.length} optional subjects.`,
      },
    ],
  };
};

/**
 * Checks whether a student is applicable for a given subject in an exam.
 * Always returns true for compulsory subjects or when optionalSubjectEnabled is false.
 */
export const isStudentApplicableForSubject = (examSession, student, subjectName) => {
  if (!examSession?.optionalSnapshot?.optionalSubjectEnabled) return true;

  const snap = examSession.optionalSnapshot;
  const subClean = String(subjectName || '').trim().toLowerCase();
  const isCompulsory = (snap.compulsorySubjects || []).some(
    (c) => String(c || '').trim().toLowerCase() === subClean
  );
  if (isCompulsory) return true;

  const isOptional = (snap.optionalSubjects || []).some(
    (o) => String(o.subjectName || '').trim().toLowerCase() === subClean
  );

  if (!isOptional) {
    // If compulsorySubjects is populated, any unknown/deleted/inactive optional subject is NOT applicable
    return Array.isArray(snap.compulsorySubjects) && snap.compulsorySubjects.length === 0;
  }

  const sKey = getStudentStableKey(student);
  const direct = snap.studentAssignments?.[sKey];
  if (direct) {
    return (direct.optionalSubjects || []).some(
      (n) => String(n || '').trim().toLowerCase() === subClean
    );
  }

  // Fallback match by roll or name if student ID changed format
  const studentRoll = String(student?.roll || '').trim().toLowerCase();
  const studentName = String(student?.name || '').trim().toLowerCase();
  const fallbackEntry = Object.values(snap.studentAssignments || {}).find(
    (entry) =>
      (studentRoll && String(entry.roll || '').trim().toLowerCase() === studentRoll &&
       studentName && String(entry.studentName || '').trim().toLowerCase() === studentName)
  );
  if (!fallbackEntry) return false;
  return (fallbackEntry.optionalSubjects || []).some(
    (n) => String(n || '').trim().toLowerCase() === subClean
  );
};
