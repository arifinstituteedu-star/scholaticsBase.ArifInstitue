import {
  COLLECTIONS,
  buildGroupSubjectDocId,
  cleanId,
  loadGroupSubjectRecords,
  saveGroupSubjectRecord,
  saveSubjectRecord,
  subscribeToCollection,
} from './dataSchema.js';
import { extractFirebaseErrorDetails, saveDoc as dbSaveDoc } from './firebaseDb.js';
import { normalizeBranchId, cleanSlug } from '../utils/examScope.js';

export const normalizeSubjectNameList = (subjects = []) => (
  Array.isArray(subjects)
    ? [...new Set(subjects.map((s) => String(s || '').trim()).filter(Boolean))]
    : []
);

/**
 * Builds structured, single-source-of-truth Group Subject Assignment entries
 * preserving stable subjectId references and full academic scope.
 */
export const buildGroupSubjectAssignments = ({
  schoolId = 'PROGGA_DEFAULT',
  branchId = 'secondary',
  classId,
  className = '',
  groupId,
  groupName,
  subjects = [],
  existingAssignments = [],
  assignmentType = 'normal',
  now = new Date().toISOString(),
}) => {
  const normalizedNames = normalizeSubjectNameList(subjects);
  const existingById = new Map();
  (Array.isArray(existingAssignments) ? existingAssignments : []).forEach((item) => {
    if (!item) return;
    const sId = String(item.subjectId || cleanId(item.subjectName || item.name, 'subject')).trim();
    if (sId) existingById.set(sId, item);
  });

  const resolvedBranchId = normalizeBranchId(branchId || className);
  const resolvedClassId = String(classId || cleanSlug(className, 'class')).trim();
  const resolvedGroupId = String(groupId || cleanSlug(groupName, 'group')).trim();

  return normalizedNames.map((subjectName) => {
    const subjectId = cleanId(subjectName, 'subject');
    const prev = existingById.get(subjectId);
    return {
      schoolId: schoolId || 'PROGGA_DEFAULT',
      branchId: resolvedBranchId,
      classId: resolvedClassId,
      groupId: resolvedGroupId,
      groupName: String(groupName || '').trim(),
      subjectId,
      subjectName,
      assignmentType: prev?.assignmentType || assignmentType,
      isActive: prev?.isActive !== false,
      createdAt: prev?.createdAt || now,
      updatedAt: now,
    };
  });
};

export const extractActiveSubjectsFromGroupDoc = (entry) => {
  if (!entry || typeof entry !== 'object') return [];
  if (Array.isArray(entry.assignments) && entry.assignments.length > 0) {
    return normalizeSubjectNameList(
      entry.assignments
        .filter((a) => a && a.isActive !== false && a.subjectName)
        .map((a) => a.subjectName)
    );
  }
  return normalizeSubjectNameList(entry.subjects || []);
};

export const loadGroupSubjects = async (schoolId) => {
  try {
    return await loadGroupSubjectRecords(schoolId);
  } catch (err) {
    const details = extractFirebaseErrorDetails(err, {
      operation: 'loadGroupSubjects',
      collection: COLLECTIONS.groupSubjects,
    });
    console.error('[groupSubjects] Load error:', details, err);
    return [];
  }
};
export const loadGroupSubjectsFromFirestore = loadGroupSubjects;

export const subscribeToGroupSubjects = (schoolId, onUpdate, onError) => {
  return subscribeToCollection(
    COLLECTIONS.groupSubjects,
    (docs) => {
      if (typeof onUpdate === 'function') {
        onUpdate(Array.isArray(docs) ? docs : []);
      }
    },
    (err) => {
      if (typeof onError === 'function') onError(err);
    },
    1500,
    schoolId
  );
};

export const saveGroupSubjects = async ({
  classId,
  className,
  classIdx,
  groupId,
  groupName,
  branchId,
  subjects,
  existingAssignments = [],
}, schoolId) => {
  const normalizedSubjects = normalizeSubjectNameList(subjects);
  const effectiveClassKey = classId ?? classIdx;
  const resolvedGroupId = String(groupId || cleanSlug(groupName, 'group')).trim();
  const resolvedBranchId = normalizeBranchId(branchId || className);
  const docId = buildGroupSubjectDocId(effectiveClassKey, groupName);
  const now = new Date().toISOString();

  const assignments = buildGroupSubjectAssignments({
    schoolId: schoolId || 'PROGGA_DEFAULT',
    branchId: resolvedBranchId,
    classId: String(effectiveClassKey),
    className,
    groupId: resolvedGroupId,
    groupName,
    subjects: normalizedSubjects,
    existingAssignments,
    now,
  });

  try {
    await dbSaveDoc(
      COLLECTIONS.groupSubjects,
      docId,
      {
        id: docId,
        schoolId: schoolId || 'PROGGA_DEFAULT',
        branchId: resolvedBranchId,
        classId: effectiveClassKey,
        className,
        classIdx,
        groupId: resolvedGroupId,
        groupName,
        subjects: normalizedSubjects,
        assignments,
        isActive: true,
        updatedAt: now,
      },
      schoolId || 'PROGGA_DEFAULT'
    );

    // Ensure Subject Master records exist for stable subjectId references (non-blocking best-effort)
    Promise.all(
      normalizedSubjects.map((subName) => saveSubjectRecord(subName, schoolId).catch(() => {}))
    ).catch(() => {});

    return { docId, subjects: normalizedSubjects, assignments };
  } catch (err) {
    // Fallback to legacy helper signature if needed
    try {
      await saveGroupSubjectRecord({
        classId: effectiveClassKey,
        className,
        classIdx,
        groupName,
        subjects: normalizedSubjects,
        schoolId,
      });
      return { docId, subjects: normalizedSubjects, assignments };
    } catch (innerErr) {
      const targetErr = innerErr || err;
      const details = extractFirebaseErrorDetails(targetErr, {
        operation: 'saveGroupSubjects',
        collection: COLLECTIONS.groupSubjects,
        docId,
      });
      console.error('[groupSubjects] Save error:', details, targetErr);
      const enriched = new Error(details.message);
      enriched.name = details.name;
      enriched.code = details.code;
      enriched.syncDetails = details;
      throw enriched;
    }
  }
};
export const saveGroupSubjectsToFirestore = saveGroupSubjects;
