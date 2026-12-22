/**
 * examScope.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Authoritative Exam Scope, Stable ID Resolution, Participant Enrollment,
 * Result Isolation, and Statistics Engine for ScholasticBase.
 *
 * Guarantees:
 *  - Group-specific exams default to EXAM_SCOPES.GROUP and bind to stable groupId.
 *  - Missing or invalid groupId NEVER falls back to all Class students.
 *  - Exam Participants (Exam -> Participant -> Student) enforce strict
 *    schoolId + branchId + classId + groupId isolation.
 *  - Statistics are derived exclusively from the exam's enrolled participants.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { getBranchKeyByClass, isSameClass } from './schoolResolver.js';

export const EXAM_SCOPES = Object.freeze({
  GROUP: 'GROUP',
  CLASS: 'CLASS',
  LEGACY_AMBIGUOUS: 'LEGACY_AMBIGUOUS',
});

export const EXAM_STATUS = Object.freeze({
  ACTIVE: 'active',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
  DELETED: 'deleted',
});

export const PARTICIPANT_STATUS = Object.freeze({
  ENROLLED: 'enrolled',
  WITHDRAWN: 'withdrawn',
});

export const cleanSlug = (value, fallback = 'item') => {
  if (value == null) return fallback;
  const str = String(value).trim().toLowerCase();
  if (!str) return fallback;

  const sanitized = str
    .replace(/[^\w\s\u0980-\u09FF-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  return sanitized || fallback;
};

export const extractGroupLabel = (g) => {
  if (!g) return '';
  if (typeof g === 'object') {
    return String(g.groupName || g.name || g.label || g.title || g.id || '').trim();
  }
  return String(g).trim();
};

export const normalizeBranchId = (branchOrClass) => {
  if (!branchOrClass) return 'primary';
  const raw = typeof branchOrClass === 'object'
    ? (branchOrClass.branchId || branchOrClass.branchKey || branchOrClass.branch || '')
    : String(branchOrClass);
  const lower = String(raw).trim().toLowerCase();
  if (lower === 'high-school' || lower === 'high_school' || lower === 'secondary') return 'secondary';
  if (lower === 'primary') return 'primary';
  if (lower === 'college') return 'college';
  return getBranchKeyByClass(branchOrClass) || 'primary';
};

export const isAllGroupsLabel = (value) => {
  const clean = String(value || '').trim().toLowerCase();
  return clean === 'all' || clean === 'all groups' || clean === 'all-groups' || clean === 'all_groups';
};

export const resolveClassRecord = (classes = [], targetClassOrId) => {
  if (!Array.isArray(classes) || classes.length === 0 || !targetClassOrId) return null;
  if (typeof targetClassOrId === 'object') {
    const targetId = String(targetClassOrId.classId || targetClassOrId.id || '').trim().toLowerCase();
    const targetName = String(targetClassOrId.className || targetClassOrId.name || '').trim().toLowerCase();
    return classes.find((cls) => {
      if (!cls) return false;
      const clsId = String(cls.classId || cls.id || '').trim().toLowerCase();
      if (targetId && clsId && clsId === targetId) return true;
      const clsName = String(cls.className || cls.name || '').trim().toLowerCase();
      if (targetName && clsName && clsName === targetName) return true;
      return isSameClass(cls, targetClassOrId);
    }) || null;
  }

  const key = String(targetClassOrId).trim();
  const keyLower = key.toLowerCase();
  const keySlug = cleanSlug(key, '');
  return classes.find((cls) => {
    if (!cls) return false;
    const clsId = String(cls.classId || cls.id || '').trim().toLowerCase();
    const clsName = String(cls.className || cls.name || '').trim();
    if (clsId && (clsId === keyLower || clsId === keySlug)) return true;
    if (clsName.toLowerCase() === keyLower) return true;
    if (keySlug && cleanSlug(clsName, '') === keySlug) return true;
    return isSameClass(cls, key);
  }) || null;
};

export const resolveClassId = (clsOrName, classes = []) => {
  if (!clsOrName) return '';
  if (typeof clsOrName === 'object') {
    if (clsOrName.classId) return String(clsOrName.classId).trim();
    if (clsOrName.id) return String(clsOrName.id).trim();
    const name = clsOrName.className || clsOrName.name || '';
    return cleanSlug(name, 'class');
  }
  const found = resolveClassRecord(classes, clsOrName);
  if (found) {
    return String(found.classId || found.id || cleanSlug(found.className || found.name, 'class')).trim();
  }
  return cleanSlug(clsOrName, 'class');
};

/**
 * Returns the list of configured group objects { groupId, groupName } for a class.
 */
export const getClassGroupsWithIds = (classObj) => {
  if (!classObj) return [];
  const seenIds = new Set();
  const seenNames = new Set();
  const result = [];

  const pushGroup = (raw) => {
    if (!raw) return;
    const name = extractGroupLabel(raw);
    if (!name || isAllGroupsLabel(name)) return;
    const explicitId = typeof raw === 'object' ? (raw.groupId || raw.id) : null;
    const groupId = String(explicitId || cleanSlug(name, 'group')).trim();
    const nameKey = name.toLowerCase();
    if (seenIds.has(groupId.toLowerCase()) || seenNames.has(nameKey)) return;
    seenIds.add(groupId.toLowerCase());
    seenNames.add(nameKey);
    result.push({ groupId, groupName: name });
  };

  if (Array.isArray(classObj.groups)) {
    classObj.groups.forEach(pushGroup);
  }
  if (classObj.groupSubjects && typeof classObj.groupSubjects === 'object') {
    Object.keys(classObj.groupSubjects).forEach((gName) => pushGroup(gName));
  }
  return result;
};

/**
 * Resolves a stable { groupId, groupName, isAllGroups, matchedInClass } for a class + group input.
 */
export const resolveGroupInfo = (classObj, groupInput, explicitGroupId = null) => {
  const rawLabel = extractGroupLabel(groupInput);
  const rawId = explicitGroupId != null
    ? String(explicitGroupId).trim()
    : (typeof groupInput === 'object' && groupInput !== null ? String(groupInput.groupId || groupInput.id || '').trim() : '');

  if (isAllGroupsLabel(rawLabel) || isAllGroupsLabel(rawId)) {
    return {
      isAllGroups: true,
      groupId: null,
      groupName: 'All Groups',
      matchedInClass: true,
    };
  }

  const configured = getClassGroupsWithIds(classObj);
  if (configured.length > 0) {
    const match = configured.find((g) => {
      if (rawId && g.groupId.toLowerCase() === rawId.toLowerCase()) return true;
      if (rawId && cleanSlug(g.groupName, '') === cleanSlug(rawId, '')) return true;
      if (rawLabel && g.groupName.toLowerCase() === rawLabel.toLowerCase()) return true;
      if (rawLabel && cleanSlug(g.groupName, '') === cleanSlug(rawLabel, '')) return true;
      return false;
    });
    if (match) {
      return {
        isAllGroups: false,
        groupId: match.groupId,
        groupName: match.groupName,
        matchedInClass: true,
      };
    }
  }

  if (!rawLabel && !rawId) {
    return {
      isAllGroups: false,
      groupId: '',
      groupName: '',
      matchedInClass: false,
    };
  }

  const fallbackName = rawLabel || rawId;
  const fallbackId = rawId || cleanSlug(fallbackName, 'group');
  return {
    isAllGroups: false,
    groupId: fallbackId,
    groupName: fallbackName,
    matchedInClass: configured.length === 0,
  };
};

export const resolveStudentId = (student, fallbackClassId = '', fallbackGroupId = '') => {
  if (!student) return '';
  const direct = String(student.studentId || student.id || student.userId || '').trim();
  if (direct) return direct;
  const rollPart = String(student.roll || '00').trim();
  const namePart = cleanSlug(student.name || student.studentName, 'student');
  return [fallbackClassId || 'class', fallbackGroupId || 'group', rollPart, namePart]
    .filter(Boolean)
    .join('-');
};

export const isStudentActive = (student) => {
  if (!student || typeof student !== 'object') return false;
  if (student.isDeleted === true || student.deleted === true) return false;
  if (student.active === false || student.isActive === false) return false;
  const status = String(student.status || '').trim().toLowerCase();
  if (!status) return true;
  return !['inactive', 'deleted', 'archived', 'disabled', 'suspended', 'tc', 'left', 'withdrawn'].includes(status);
};

export const extractDocumentId = (value) => {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value).trim();
  }
  if (typeof value === 'object') {
    if (value.examId) return String(value.examId).trim();
    if (value.id) return String(value.id).trim();
    if (value.key) return String(value.key).trim();
    if (typeof value.path === 'string' && value.path.trim()) {
      const parts = value.path.trim().split('/').filter(Boolean);
      return parts[parts.length - 1] || '';
    }
  }
  return '';
};

export const extractResultExamId = (result) => {
  if (!result || typeof result !== 'object') return 'current';
  const candidates = [
    result.examId,
    result.examinationId,
    result.exam_id,
    result.examRef,
    result.exam,
    result.term,
  ];
  for (const cand of candidates) {
    const extracted = extractDocumentId(cand);
    if (extracted) return extracted;
  }
  if (result.examName) return String(result.examName).trim();
  return 'current';
};

export const doesExamIdMatch = (resultOrId, examOrScope) => {
  const rawResId = typeof resultOrId === 'object' && resultOrId !== null
    ? extractResultExamId(resultOrId)
    : extractDocumentId(resultOrId);
  const resId = String(rawResId || 'current').trim();
  const resLower = resId.toLowerCase();
  const resSlug = cleanSlug(resId, '');

  const targetIds = new Set();
  const addTarget = (val) => {
    const id = extractDocumentId(val);
    if (id) targetIds.add(id);
  };

  if (typeof examOrScope === 'object' && examOrScope !== null) {
    addTarget(examOrScope.examId);
    addTarget(examOrScope.id);
    addTarget(examOrScope.key);
    if (Array.isArray(examOrScope.altExamIds)) {
      examOrScope.altExamIds.forEach(addTarget);
    }
  } else {
    addTarget(examOrScope);
  }

  if (targetIds.size === 0) targetIds.add('current');

  for (const tid of targetIds) {
    const tLower = tid.toLowerCase();
    if (resLower === tLower) return true;
    const tSlug = cleanSlug(tid, '');
    if (resSlug && tSlug && resSlug === tSlug) return true;
  }

  // Legacy fallback: old results sometimes stored exam title/name as examId or term
  // when the exam doc ID was auto-generated or slugified; only match when result
  // matches the exam's explicit name/title directly (exact or slug).
  if (typeof examOrScope === 'object' && examOrScope !== null) {
    const nameCandidates = [examOrScope.examName, examOrScope.name, examOrScope.title]
      .map((n) => String(n || '').trim())
      .filter(Boolean);
    for (const nm of nameCandidates) {
      if (resLower === nm.toLowerCase()) return true;
      if (resSlug && resSlug === cleanSlug(nm, '')) return true;
    }
  }

  return false;
};

export const buildExamParticipantDocId = (examId, studentId) => (
  `${cleanSlug(examId, 'exam')}__${cleanSlug(studentId, 'student')}`
);

export const matchesSchoolId = (recordSchoolId, activeSchoolId) => {
  const rec = String(recordSchoolId || '').trim();
  const act = String(activeSchoolId || '').trim();
  if (!act || act === 'PROGGA_DEFAULT' || act === 'SCHOLASTICBASE_DEFAULT') {
    return true;
  }
  if (!rec || rec === 'PROGGA_DEFAULT' || rec === 'SCHOLASTICBASE_DEFAULT') {
    return true;
  }
  return rec.toLowerCase() === act.toLowerCase();
};

/**
 * Resolves the effective scope of an exam (new or legacy) without ever silently
 * falling back to all Class students when a Group exam has a missing/invalid groupId.
 */
export const resolveExamScope = (exam, classes = []) => {
  if (!exam || typeof exam !== 'object') {
    return {
      isValid: false,
      examScope: EXAM_SCOPES.LEGACY_AMBIGUOUS,
      requiresReview: true,
      configError: 'MISSING_EXAM',
      configErrorMessage: 'Examination record is missing.',
      examId: '',
      examName: '',
      branchId: 'primary',
      classId: '',
      className: '',
      groupId: null,
      groupName: '',
      classObj: null,
    };
  }

  const examId = String(extractDocumentId(exam.examId) || extractDocumentId(exam.id) || extractDocumentId(exam.key) || '').trim();
  const examName = String(exam.examName || exam.name || exam.title || 'Examination').trim();
  const altExamIds = [...new Set([
    extractDocumentId(exam.examId),
    extractDocumentId(exam.id),
    extractDocumentId(exam.key),
  ].filter(Boolean))];
  const participantsInitialized = Boolean(exam.participantsInitialized);
  const classObj = resolveClassRecord(classes, exam.classId || exam.targetClass);
  const className = String(exam.targetClass || classObj?.className || '').trim();
  const classId = String(exam.classId || resolveClassId(classObj || className, classes)).trim();
  const branchId = normalizeBranchId(exam.branchId || exam.branchKey || classObj || className);
  const classGroups = getClassGroupsWithIds(classObj);

  const explicitScope = String(exam.examScope || '').trim().toUpperCase();

  // 1. Explicit CLASS scope
  if (explicitScope === EXAM_SCOPES.CLASS) {
    return {
      isValid: true,
      examScope: EXAM_SCOPES.CLASS,
      requiresReview: false,
      configError: null,
      configErrorMessage: null,
      examId,
      examName,
      altExamIds,
      participantsInitialized,
      branchId,
      classId,
      className,
      groupId: null,
      groupName: 'All Groups',
      classObj,
    };
  }

  // 2. Explicit GROUP scope
  if (explicitScope === EXAM_SCOPES.GROUP) {
    const hasRawGroupId = Boolean(String(exam.groupId || '').trim());
    const rawTargetGroup = String(exam.targetGroup || '').trim();

    if (!hasRawGroupId && (!rawTargetGroup || isAllGroupsLabel(rawTargetGroup))) {
      return {
        isValid: false,
        examScope: EXAM_SCOPES.GROUP,
        requiresReview: true,
        configError: 'MISSING_GROUP_ID',
        configErrorMessage: `Configuration error: "${examName}" is marked as a Group-specific exam but has no groupId.`,
        examId,
        examName,
        altExamIds,
        participantsInitialized,
        branchId,
        classId,
        className,
        groupId: null,
        groupName: rawTargetGroup || 'Missing Group',
        classObj,
      };
    }

    const groupInfo = resolveGroupInfo(classObj, rawTargetGroup, exam.groupId);
    if (groupInfo.isAllGroups || !groupInfo.groupId) {
      return {
        isValid: false,
        examScope: EXAM_SCOPES.GROUP,
        requiresReview: true,
        configError: 'MISSING_GROUP_ID',
        configErrorMessage: `Configuration error: "${examName}" has an invalid or missing Group assignment.`,
        examId,
        examName,
        altExamIds,
        participantsInitialized,
        branchId,
        classId,
        className,
        groupId: null,
        groupName: rawTargetGroup || 'Invalid Group',
        classObj,
      };
    }

    if (classObj && classGroups.length > 0 && !groupInfo.matchedInClass) {
      return {
        isValid: false,
        examScope: EXAM_SCOPES.GROUP,
        requiresReview: true,
        configError: 'INVALID_GROUP_ID',
        configErrorMessage: `Configuration error: Group "${groupInfo.groupName}" (${groupInfo.groupId}) does not match any active group in ${className}.`,
        examId,
        examName,
        altExamIds,
        participantsInitialized,
        branchId,
        classId,
        className,
        groupId: groupInfo.groupId,
        groupName: groupInfo.groupName,
        classObj,
      };
    }

    return {
      isValid: true,
      examScope: EXAM_SCOPES.GROUP,
      requiresReview: false,
      configError: null,
      configErrorMessage: null,
      examId,
      examName,
      altExamIds,
      participantsInitialized,
      branchId,
      classId,
      className,
      groupId: groupInfo.groupId,
      groupName: groupInfo.groupName,
      classObj,
    };
  }

  // 3. Legacy exam without examScope field — inspect carefully without guessing!
  const legacyGroupLabel = extractGroupLabel(exam.targetGroup);
  const legacyGroupId = String(exam.groupId || '').trim();

  if (isAllGroupsLabel(legacyGroupLabel)) {
    return {
      isValid: true,
      isLegacyResolved: true,
      examScope: EXAM_SCOPES.CLASS,
      requiresReview: false,
      configError: null,
      configErrorMessage: null,
      examId,
      examName,
      altExamIds,
      participantsInitialized,
      branchId,
      classId,
      className,
      groupId: null,
      groupName: 'All Groups',
      classObj,
    };
  }

  if (legacyGroupId || (legacyGroupLabel && legacyGroupLabel.toLowerCase() !== 'general')) {
    const groupInfo = resolveGroupInfo(classObj, legacyGroupLabel, legacyGroupId);
    if (groupInfo.groupId && (groupInfo.matchedInClass || classGroups.length === 0)) {
      return {
        isValid: true,
        isLegacyResolved: true,
        examScope: EXAM_SCOPES.GROUP,
        requiresReview: false,
        configError: null,
        configErrorMessage: null,
        examId,
        examName,
        altExamIds,
        participantsInitialized,
        branchId,
        classId,
        className,
        groupId: groupInfo.groupId,
        groupName: groupInfo.groupName,
        classObj,
      };
    }
  }

  // If the class itself has 0 or 1 group (or only 'General'), then legacy 'General' is unambiguous
  if (classGroups.length <= 1 && (!legacyGroupLabel || legacyGroupLabel.toLowerCase() === 'general')) {
    if (classGroups.length === 1) {
      return {
        isValid: true,
        isLegacyResolved: true,
        examScope: EXAM_SCOPES.GROUP,
        requiresReview: false,
        configError: null,
        configErrorMessage: null,
        examId,
        examName,
        altExamIds,
        participantsInitialized,
        branchId,
        classId,
        className,
        groupId: classGroups[0].groupId,
        groupName: classGroups[0].groupName,
        classObj,
      };
    }
    return {
      isValid: true,
      isLegacyResolved: true,
      examScope: EXAM_SCOPES.CLASS,
      requiresReview: false,
      configError: null,
      configErrorMessage: null,
      examId,
      examName,
      altExamIds,
      participantsInitialized,
      branchId,
      classId,
      className,
      groupId: null,
      groupName: 'All Groups',
      classObj,
    };
  }

  // Multi-group class (e.g. Science, Humanities, Business Studies) and legacy exam has no clear groupId/targetGroup
  return {
    isValid: false,
    isLegacyResolved: false,
    examScope: EXAM_SCOPES.LEGACY_AMBIGUOUS,
    requiresReview: true,
    configError: 'AMBIGUOUS_LEGACY_SCOPE',
    configErrorMessage: `Legacy exam "${examName}" for ${className || 'this class'} has no assigned Group scope. Existing historical results are preserved; please assign its intended Group or mark as Class-wide.`,
    examId,
    examName,
    altExamIds,
    participantsInitialized,
    branchId,
    classId,
    className,
    groupId: null,
    groupName: legacyGroupLabel || 'Scope Review Needed',
    classObj,
  };
};

/**
 * Checks whether a student belongs to the specified exam scope.
 */
export const doesStudentMatchExamScope = (student, scope, classObj = null, schoolId = '') => {
  if (!student || !scope || !scope.isValid) return false;
  if (!isStudentActive(student)) return false;

  if (student.schoolId && !matchesSchoolId(student.schoolId, schoolId)) {
    return false;
  }

  if (student.branchId || student.branchKey) {
    const stBranch = normalizeBranchId(student.branchId || student.branchKey);
    if (stBranch !== scope.branchId) return false;
  }

  if (student.classId && scope.classId && cleanSlug(student.classId, '') !== cleanSlug(scope.classId, '')) {
    return false;
  }
  if (student.className || student.class) {
    const stClass = student.className || student.class;
    if (scope.className && !isSameClass(stClass, scope.className)) {
      return false;
    }
  }

  if (scope.examScope === EXAM_SCOPES.CLASS) {
    return true;
  }

  if (scope.examScope === EXAM_SCOPES.GROUP) {
    if (!scope.groupId) return false;
    const rawStGroup = student.group || student.section || '';
    const rawStGroupId = student.groupId || '';
    if (!rawStGroup && !rawStGroupId) return false;

    const stGroup = resolveGroupInfo(classObj, rawStGroup, rawStGroupId);
    if (!stGroup.groupId || stGroup.isAllGroups) return false;

    return (
      stGroup.groupId.toLowerCase() === scope.groupId.toLowerCase() ||
      cleanSlug(stGroup.groupName, '') === cleanSlug(scope.groupName, '')
    );
  }

  return false;
};

/**
 * Selects active eligible participants from a class roster for an exam.
 * Returns normalized participant documents ready for Firestore `examParticipants`.
 */
export const selectEligibleParticipantsForExam = ({
  exam,
  classObj,
  schoolId = '',
  now = new Date().toISOString(),
}) => {
  const scope = resolveExamScope(exam, classObj ? [classObj] : []);
  if (!scope.isValid || !classObj) return [];

  const resolvedSchoolId = schoolId || exam?.schoolId || classObj?.schoolId || 'PROGGA_DEFAULT';
  const seenStudentIds = new Set();
  const participants = [];

  (classObj.students || []).forEach((student) => {
    if (!doesStudentMatchExamScope(student, scope, classObj, resolvedSchoolId)) return;

    const stGroup = resolveGroupInfo(classObj, student.group || student.section, student.groupId);
    const groupId = stGroup.groupId || scope.groupId || 'general';
    const groupName = stGroup.groupName || scope.groupName || 'General';
    const studentId = resolveStudentId(student, scope.classId, groupId);
    const dedupKey = studentId.toLowerCase();

    if (!studentId || seenStudentIds.has(dedupKey)) return;
    seenStudentIds.add(dedupKey);

    const participantId = buildExamParticipantDocId(scope.examId, studentId);
    participants.push({
      id: participantId,
      participantId,
      examId: scope.examId,
      studentId,
      schoolId: resolvedSchoolId,
      branchId: scope.branchId,
      classId: scope.classId,
      className: scope.className,
      groupId,
      groupName,
      roll: String(student.roll || '').trim(),
      studentName: String(student.name || student.studentName || '').trim(),
      enrollmentStatus: PARTICIPANT_STATUS.ENROLLED,
      enrolledAt: now,
      updatedAt: now,
    });
  });

  return participants;
};

/**
 * Builds a complete, schema-compliant Exam document with stable IDs and explicit scope.
 */
export const buildExamDocument = ({
  examId,
  examName,
  branchId,
  classObj = null,
  targetClass,
  examScope = EXAM_SCOPES.GROUP,
  groupInput = null,
  explicitGroupId = null,
  subjectRules = {},
  optionalSnapshot = { optionalSubjectEnabled: false },
  participantCount = 0,
  participantsInitialized = true,
  schoolId = 'PROGGA_DEFAULT',
  actorName = 'Administrator',
  existingExam = null,
  status = EXAM_STATUS.ACTIVE,
  extraFields = {},
}) => {
  const now = new Date().toISOString();
  const resolvedBranchId = normalizeBranchId(branchId || classObj || targetClass);
  const resolvedClassName = String(targetClass || classObj?.className || '').trim();
  const resolvedClassId = resolveClassId(classObj || resolvedClassName, classObj ? [classObj] : []);

  const requestedScope = String(examScope || EXAM_SCOPES.GROUP).trim().toUpperCase();
  const finalScope = requestedScope === EXAM_SCOPES.CLASS ? EXAM_SCOPES.CLASS : EXAM_SCOPES.GROUP;

  let resolvedGroupId = null;
  let resolvedGroupName = 'All Groups';
  if (finalScope === EXAM_SCOPES.GROUP) {
    const groupInfo = resolveGroupInfo(classObj, groupInput, explicitGroupId);
    if (groupInfo.isAllGroups || !groupInfo.groupId) {
      throw new Error('A valid Group must be selected for a Group-specific examination.');
    }
    resolvedGroupId = groupInfo.groupId;
    resolvedGroupName = groupInfo.groupName;
  }

  const cleanExamName = String(examName || '').trim();
  const finalExamId = String(
    examId ||
    existingExam?.examId ||
    existingExam?.id ||
    `${cleanSlug(cleanExamName, 'exam')}-${resolvedBranchId}-${cleanSlug(resolvedClassId, 'class')}-${finalScope === EXAM_SCOPES.CLASS ? 'all-groups' : cleanSlug(resolvedGroupId, 'group')}`
  ).trim();

  const subjectNames = Object.keys(subjectRules || {}).filter(Boolean);
  const subjectIds = subjectNames.map((sub) => cleanSlug(sub, 'subject'));

  return {
    ...(existingExam || {}),
    ...extraFields,
    id: finalExamId,
    key: finalExamId,
    examId: finalExamId,
    examName: cleanExamName,
    name: cleanExamName,
    schoolId: schoolId || existingExam?.schoolId || 'PROGGA_DEFAULT',
    branchId: resolvedBranchId,
    branchKey: resolvedBranchId,
    classId: resolvedClassId,
    targetClass: resolvedClassName,
    groupId: resolvedGroupId,
    targetGroup: resolvedGroupName,
    examScope: finalScope,
    subjectIds,
    subjectRules: subjectRules || {},
    optionalSnapshot: optionalSnapshot || { optionalSubjectEnabled: false },
    participantCount: Number(participantCount) || 0,
    participantsInitialized: Boolean(participantsInitialized),
    status: existingExam?.isPublished ? EXAM_STATUS.PUBLISHED : (status || EXAM_STATUS.ACTIVE),
    createdAt: existingExam?.createdAt || now,
    updatedAt: now,
    createdBy: existingExam?.createdBy || actorName,
    updatedBy: actorName,
  };
};

/**
 * Checks whether a result entry belongs to the active exam & participant scope.
 */
export const doesResultMatchExamScope = (
  result,
  scope,
  participantIdsSet = null,
  schoolId = '',
  participantMatchInfo = null
) => {
  if (!result || !scope) return false;
  if (!matchesSchoolId(result.schoolId, schoolId)) return false;

  if (!doesExamIdMatch(result, scope)) return false;

  if (result.branchId && normalizeBranchId(result.branchId) !== scope.branchId) return false;

  const rClass = String(result.class || result.className || result.targetClass || '').trim();
  if (rClass && scope.className && !isSameClass(rClass, scope.className)) {
    return false;
  }
  if (!rClass && result.classId && scope.classId && cleanSlug(result.classId, '') !== cleanSlug(scope.classId, '')) {
    if (!isSameClass(result.classId, scope.className)) {
      return false;
    }
  }

  // For ambiguous legacy exams, keep existing results for that examId + class
  if (scope.examScope === EXAM_SCOPES.LEGACY_AMBIGUOUS) {
    return true;
  }

  if (!scope.isValid) return false;

  const rGroupId = String(result.groupId || '').trim().toLowerCase();
  const rGroupLabel = extractGroupLabel(result.group || result.section);
  const rGroupLower = rGroupLabel.toLowerCase();
  const isUnsetGroup = (val) => !val || val === 'n/a' || val === 'general' || isAllGroupsLabel(val);

  const matchesExamGroupIfPresent = () => {
    if (scope.examScope !== EXAM_SCOPES.GROUP) return true;
    const sGrpId = String(scope.groupId || '').trim().toLowerCase();
    const sGrpSlug = cleanSlug(scope.groupName, '');
    if (rGroupId && !isUnsetGroup(rGroupId)) {
      return rGroupId === sGrpId || cleanSlug(rGroupId, '') === sGrpSlug;
    }
    if (!isUnsetGroup(rGroupLower)) {
      return rGroupLower === String(scope.groupName || '').trim().toLowerCase() || cleanSlug(rGroupLabel, '') === sGrpId;
    }
    return true;
  };

  // Enforce participant membership if explicit participants exist
  if (participantIdsSet && participantIdsSet.size > 0) {
    const rSid = String(result.studentId || '').trim().toLowerCase();
    if (rSid && rSid !== 'n/a' && participantIdsSet.has(rSid)) {
      return matchesExamGroupIfPresent();
    }
    // Backward-compatible identity fallback for legacy results saved before stable studentId
    if (participantMatchInfo?.allowLegacyFallback) {
      const rRoll = String(result.roll || '').trim().toLowerCase();
      const rName = String(result.studentName || result.name || '').trim().toLowerCase();
      if (rRoll && rName && participantMatchInfo.rollNameSet?.has(`${rRoll}::${rName}`)) {
        return matchesExamGroupIfPresent();
      }
      if (rRoll && participantMatchInfo.uniqueRollSet?.has(rRoll)) {
        return matchesExamGroupIfPresent();
      }
    }
    return false;
  }

  if (scope.examScope === EXAM_SCOPES.GROUP) {
    if (!isUnsetGroup(rGroupId)) {
      return (
        rGroupId === String(scope.groupId).trim().toLowerCase() ||
        cleanSlug(rGroupId, '') === cleanSlug(scope.groupName, '')
      );
    }
    if (!isUnsetGroup(rGroupLower)) {
      return (
        rGroupLower === scope.groupName.toLowerCase() ||
        cleanSlug(rGroupLabel, '') === cleanSlug(scope.groupId, '')
      );
    }
    // Legacy results saved without group/section on a legacy exam (no participantsInitialized)
    return Boolean(scope.isLegacyResolved || !scope.participantsInitialized);
  }

  return true;
};

/**
 * Resolves the authoritative scoped student list for an examination.
 * Never returns unrelated Group, Class, or Branch students.
 */
export const resolveScopedExamStudents = ({
  exam,
  classes = [],
  participants = [],
  examResults = [],
  schoolId = '',
}) => {
  const scope = resolveExamScope(exam, classes);
  const classObj = scope.classObj || resolveClassRecord(classes, exam?.classId || exam?.targetClass);
  const classStudents = Array.isArray(classObj?.students) ? classObj.students : [];

  // Index class students for profile enrichment ONLY (never for expanding scope!)
  const classStudentById = new Map();
  const classStudentByRollName = new Map();
  classStudents.forEach((s) => {
    if (!s) return;
    const stGrp = resolveGroupInfo(classObj, s.group || s.section, s.groupId);
    const sId = resolveStudentId(s, scope.classId, stGrp.groupId);
    if (sId) classStudentById.set(sId.toLowerCase(), s);
    const rollKey = String(s.roll || '').trim().toLowerCase();
    const nameKey = String(s.name || s.studentName || '').trim().toLowerCase();
    if (rollKey && nameKey) {
      classStudentByRollName.set(`${rollKey}::${nameKey}`, s);
    }
  });

  // Case A: Ambiguous legacy exam — preserve ONLY students who already have recorded results
  if (scope.examScope === EXAM_SCOPES.LEGACY_AMBIGUOUS) {
    const byKey = new Map();
    (examResults || []).forEach((r) => {
      if (!doesResultMatchExamScope(r, scope, null, schoolId)) return;
      const rSid = String(r.studentId || '').trim();
      const rRoll = String(r.roll || '00').trim();
      const rName = String(r.studentName || r.name || 'Student').trim();
      const profile =
        (rSid && classStudentById.get(rSid.toLowerCase())) ||
        classStudentByRollName.get(`${rRoll.toLowerCase()}::${rName.toLowerCase()}`) ||
        null;
      const key = (rSid || `${rRoll}::${rName}`).toLowerCase();
      if (!byKey.has(key)) {
        byKey.set(key, {
          studentId: rSid || resolveStudentId(profile || r, scope.classId, ''),
          roll: profile?.roll || rRoll,
          name: profile?.name || rName,
          fatherName: profile?.fatherName || r.fatherName || 'N/A',
          motherName: profile?.motherName || r.motherName || 'N/A',
          profilePic: profile?.profilePic || r.profilePic || '',
          class: scope.className || r.class || '',
          classId: scope.classId,
          group: extractGroupLabel(profile?.group || profile?.section || r.group || r.section) || 'N/A',
          groupId: profile?.groupId || r.groupId || '',
          branchId: scope.branchId,
          schoolId: schoolId || r.schoolId || 'PROGGA_DEFAULT',
          rawStudent: profile || null,
        });
      }
    });
    return {
      scope,
      participantsSource: 'legacy_results',
      students: Array.from(byKey.values()),
    };
  }

  // Case B: Invalid or missing groupId on a GROUP exam — NEVER fall back to Class students
  if (!scope.isValid) {
    return {
      scope,
      participantsSource: 'invalid_scope',
      students: [],
    };
  }

  // Case C: Explicit examParticipants records exist (or participantsInitialized === true)
  const validStoredParticipants = (Array.isArray(participants) ? participants : []).filter((p) => {
    if (!p || p.enrollmentStatus === PARTICIPANT_STATUS.WITHDRAWN) return false;
    if (!matchesSchoolId(p.schoolId, schoolId)) return false;
    if (p.examId && !doesExamIdMatch(p.examId, scope)) return false;
    if (p.branchId && normalizeBranchId(p.branchId) !== scope.branchId) return false;
    if (p.classId && scope.classId && cleanSlug(p.classId, '') !== cleanSlug(scope.classId, '')) return false;
    if (scope.examScope === EXAM_SCOPES.GROUP) {
      const pGrpId = String(p.groupId || '').trim().toLowerCase();
      const pGrpSlug = cleanSlug(p.groupName, '');
      const sGrpId = String(scope.groupId || '').trim().toLowerCase();
      const sGrpSlug = cleanSlug(scope.groupName, '');
      return (
        (pGrpId && pGrpId === sGrpId) ||
        (pGrpSlug && pGrpSlug === sGrpSlug) ||
        (pGrpId && sGrpSlug && cleanSlug(pGrpId, '') === sGrpSlug) ||
        (pGrpSlug && sGrpId && pGrpSlug === cleanSlug(sGrpId, ''))
      );
    }
    return true;
  });

  const hasExplicitlyZeroParticipants =
    Boolean(exam?.participantsInitialized) &&
    exam?.participantCount === 0 &&
    (!Array.isArray(examResults) || examResults.length === 0);
  const usesExplicitParticipants = validStoredParticipants.length > 0 || hasExplicitlyZeroParticipants;
  const participantRecords = usesExplicitParticipants
    ? validStoredParticipants
    : selectEligibleParticipantsForExam({ exam, classObj, schoolId });

  const students = [];
  const seenIds = new Set();
  const seenRollNames = new Set();

  participantRecords.forEach((p) => {
    const sId = String(p.studentId || '').trim();
    if (!sId || seenIds.has(sId.toLowerCase())) return;
    seenIds.add(sId.toLowerCase());

    const profile =
      classStudentById.get(sId.toLowerCase()) ||
      (p.roll && p.studentName
        ? classStudentByRollName.get(`${String(p.roll).trim().toLowerCase()}::${String(p.studentName).trim().toLowerCase()}`)
        : null);

    // If profile exists in class and is now assigned to a DIFFERENT group while exam wasn't explicitly initialized, skip
    if (!usesExplicitParticipants && profile && !doesStudentMatchExamScope(profile, scope, classObj, schoolId)) {
      return;
    }

    const effectiveGroupName =
      scope.examScope === EXAM_SCOPES.GROUP
        ? scope.groupName
        : (p.groupName || extractGroupLabel(profile?.group || profile?.section) || 'General');
    const effectiveGroupId =
      scope.examScope === EXAM_SCOPES.GROUP
        ? scope.groupId
        : (p.groupId || resolveGroupInfo(classObj, effectiveGroupName, profile?.groupId).groupId);

    const rollVal = p.roll || profile?.roll || '00';
    const nameVal = p.studentName || profile?.name || 'Student';
    seenRollNames.add(`${String(rollVal).trim().toLowerCase()}::${String(nameVal).trim().toLowerCase()}`);

    students.push({
      studentId: sId,
      id: sId,
      roll: rollVal,
      name: nameVal,
      fatherName: profile?.fatherName || 'N/A',
      motherName: profile?.motherName || 'N/A',
      profilePic: profile?.profilePic || '',
      class: scope.className || p.className || '',
      classId: scope.classId || p.classId || '',
      group: effectiveGroupName,
      groupId: effectiveGroupId,
      branchId: scope.branchId,
      schoolId: p.schoolId || schoolId || 'PROGGA_DEFAULT',
      enrollmentStatus: p.enrollmentStatus || PARTICIPANT_STATUS.ENROLLED,
      enrolledAt: p.enrolledAt || null,
      rawStudent: profile || null,
    });
  });

  // Backward compatibility: for legacy exams without explicit examParticipants records,
  // ensure historical saved results for promoted/removed/missing-group students still load.
  if (!usesExplicitParticipants && Array.isArray(examResults) && examResults.length > 0) {
    examResults.forEach((r) => {
      if (!doesResultMatchExamScope(r, scope, null, schoolId)) return;
      const rSid = String(r.studentId || '').trim();
      const rRoll = String(r.roll || '00').trim();
      const rName = String(r.studentName || r.name || 'Student').trim();
      const rnKey = `${rRoll.toLowerCase()}::${rName.toLowerCase()}`;
      if ((rSid && rSid.toLowerCase() !== 'n/a' && seenIds.has(rSid.toLowerCase())) || seenRollNames.has(rnKey)) {
        return;
      }

      const profile =
        (rSid && rSid.toLowerCase() !== 'n/a' && classStudentById.get(rSid.toLowerCase())) ||
        classStudentByRollName.get(rnKey) ||
        null;

      const effectiveSid = (rSid && rSid.toLowerCase() !== 'n/a')
        ? rSid
        : resolveStudentId(profile || r, scope.classId, scope.groupId || 'general');

      if (effectiveSid) seenIds.add(effectiveSid.toLowerCase());
      seenRollNames.add(rnKey);

      students.push({
        studentId: effectiveSid,
        id: effectiveSid,
        roll: profile?.roll || rRoll,
        name: profile?.name || rName,
        fatherName: profile?.fatherName || r.fatherName || 'N/A',
        motherName: profile?.motherName || r.motherName || 'N/A',
        profilePic: profile?.profilePic || r.profilePic || '',
        class: scope.className || r.class || '',
        classId: scope.classId,
        group: scope.examScope === EXAM_SCOPES.GROUP
          ? scope.groupName
          : (extractGroupLabel(profile?.group || profile?.section || r.group || r.section) || 'General'),
        groupId: scope.examScope === EXAM_SCOPES.GROUP
          ? scope.groupId
          : (profile?.groupId || r.groupId || ''),
        branchId: scope.branchId,
        schoolId: r.schoolId || schoolId || 'PROGGA_DEFAULT',
        enrollmentStatus: PARTICIPANT_STATUS.ENROLLED,
        isHistoricalResultStudent: true,
        rawStudent: profile || null,
      });
    });
  }

  // Sort by numeric roll ascending, then name
  students.sort((a, b) => {
    const ra = parseInt(a.roll, 10);
    const rb = parseInt(b.roll, 10);
    if (!Number.isNaN(ra) && !Number.isNaN(rb) && ra !== rb) return ra - rb;
    const rollCmp = String(a.roll || '').localeCompare(String(b.roll || ''), undefined, { numeric: true });
    if (rollCmp !== 0) return rollCmp;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });

  return {
    scope,
    participantsSource: usesExplicitParticipants ? 'examParticipants' : 'derived_group_roster',
    students,
  };
};

/**
 * Computes exam statistics strictly from the exam's enrolled participant evaluations.
 * Guarantees: passed + failed + pending === examParticipants (no double-counting).
 */
export const computeExamStatistics = (evaluatedParticipants = []) => {
  const list = Array.isArray(evaluatedParticipants) ? evaluatedParticipants : [];
  const examParticipants = list.length;
  let resultsEntered = 0;
  let passed = 0;
  let failed = 0;
  let pending = 0;
  let absent = 0;
  let gpa5 = 0;

  list.forEach((student) => {
    const subjects = Array.isArray(student?.subjects) ? student.subjects : [];
    const hasEnteredSubject = subjects.some((sub) => sub && sub.resultStatus !== 'Pending');
    if (hasEnteredSubject) {
      resultsEntered += 1;
    }

    const hasAbsent = subjects.some(
      (sub) => Boolean(sub?.isAbsent) || String(sub?.resultStatus || sub?.status || '').toLowerCase() === 'absent'
    );
    if (hasAbsent) {
      absent += 1;
    }

    if (!student?.isComplete) {
      pending += 1;
    } else if (student.status === 'Pass') {
      passed += 1;
      if (Number(student.averageGpa || 0) >= 5.0) {
        gpa5 += 1;
      }
    } else {
      failed += 1;
    }
  });

  const passRate = examParticipants > 0 ? ((passed / examParticipants) * 100).toFixed(1) : '0.0';

  return {
    examParticipants,
    resultsEntered,
    passed,
    failed,
    pending,
    absent,
    gpa5,
    passRate,
  };
};

/**
 * Computes diff between current enrolled exam participants and current active group roster
 * for safe participant synchronization without silently corrupting existing marks.
 */
export const diffExamParticipants = ({
  existingParticipants = [],
  currentEligibleParticipants = [],
  examResults = [],
}) => {
  const activeExisting = (existingParticipants || []).filter(
    (p) => p && p.enrollmentStatus !== PARTICIPANT_STATUS.WITHDRAWN
  );
  const existingById = new Map(activeExisting.map((p) => [String(p.studentId).toLowerCase(), p]));
  const eligibleById = new Map((currentEligibleParticipants || []).map((p) => [String(p.studentId).toLowerCase(), p]));

  const toAdd = [];
  const toRemove = [];
  const unchanged = [];

  eligibleById.forEach((p, idKey) => {
    if (existingById.has(idKey)) {
      unchanged.push(p);
    } else {
      toAdd.push(p);
    }
  });

  existingById.forEach((p, idKey) => {
    if (!eligibleById.has(idKey)) {
      toRemove.push(p);
    }
  });

  const marksCount = (examResults || []).length;
  const affectedWithMarks = toRemove.filter((p) =>
    (examResults || []).some((r) => String(r.studentId || '').trim().toLowerCase() === String(p.studentId).toLowerCase())
  );

  return {
    toAdd,
    toRemove,
    unchanged,
    hasExistingMarks: marksCount > 0,
    existingMarksCount: marksCount,
    affectedWithMarks,
    hasChanges: toAdd.length > 0 || toRemove.length > 0,
  };
};

/**
 * Service-layer write validation for saving a result entry.
 */
export const validateResultWriteScope = ({
  result,
  exam,
  classes = [],
  participants = [],
  schoolId = '',
}) => {
  if (!result) {
    return { valid: false, error: 'Result payload is missing.' };
  }
  if (!exam) {
    return { valid: false, error: 'Selected examination does not exist.' };
  }

  const scope = resolveExamScope(exam, classes);
  if (!scope.isValid) {
    return {
      valid: false,
      error: scope.configErrorMessage || 'Examination scope is invalid or requires review before entering marks.',
    };
  }

  if (result.schoolId && !matchesSchoolId(result.schoolId, schoolId || scope.schoolId)) {
    return { valid: false, error: 'School scope mismatch on result write.' };
  }

  const rClass = result.class || result.targetClass || '';
  if (rClass && scope.className && !isSameClass(rClass, scope.className)) {
    return { valid: false, error: `Student class "${rClass}" does not match exam class "${scope.className}".` };
  }

  if (scope.examScope === EXAM_SCOPES.GROUP) {
    const rGroupId = String(result.groupId || '').trim();
    const rGroupName = extractGroupLabel(result.group || result.section);
    const resolvedResultGroup = resolveGroupInfo(scope.classObj, rGroupName, rGroupId);
    if (
      !resolvedResultGroup.groupId ||
      resolvedResultGroup.isAllGroups ||
      resolvedResultGroup.groupId.toLowerCase() !== scope.groupId.toLowerCase()
    ) {
      return {
        valid: false,
        error: `Group mismatch: only "${scope.groupName}" students can receive marks in this examination.`,
      };
    }
  }

  const rStudentId = String(result.studentId || '').trim().toLowerCase();
  if (!rStudentId) {
    return { valid: false, error: 'Student ID is required for saving results.' };
  }

  const activeParticipants = (participants || []).filter(
    (p) => p && p.enrollmentStatus !== PARTICIPANT_STATUS.WITHDRAWN
  );
  if (activeParticipants.length > 0) {
    const isEnrolled = activeParticipants.some(
      (p) => String(p.studentId || '').trim().toLowerCase() === rStudentId
    );
    if (!isEnrolled) {
      return {
        valid: false,
        error: `Student (${result.name || result.studentName || rStudentId}) is not enrolled in "${scope.examName}".`,
      };
    }
  } else if (scope.classObj) {
    const matchedStudent = (scope.classObj.students || []).find(
      (s) => resolveStudentId(s, scope.classId, scope.groupId).toLowerCase() === rStudentId
    );
    if (matchedStudent && !doesStudentMatchExamScope(matchedStudent, scope, scope.classObj, schoolId)) {
      return {
        valid: false,
        error: `Student (${matchedStudent.name}) does not belong to ${scope.groupName || scope.className}.`,
      };
    }
  }

  return { valid: true, scope };
};
