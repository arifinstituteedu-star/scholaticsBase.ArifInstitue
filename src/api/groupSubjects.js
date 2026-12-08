import {
  buildGroupSubjectDocId,
  loadGroupSubjectRecords,
  saveGroupSubjectRecord,
} from './dataSchema.js';

const isPermissionOrOfflineError = (err) => {
  const errStr = String(err?.message || err || '').toLowerCase();
  const code = String(err?.code || '').toLowerCase();
  return (
    code.includes('permission') ||
    errStr.includes('permission') ||
    errStr.includes('insufficient') ||
    errStr.includes('client is offline') ||
    errStr.includes('failed to get document') ||
    errStr.includes('offline') ||
    code.includes('unavailable') ||
    code.includes('failed-precondition') ||
    code.includes('offline')
  );
};

export const loadGroupSubjects = async (schoolId) => {
  try {
    return await loadGroupSubjectRecords(schoolId);
  } catch (err) {
    if (!isPermissionOrOfflineError(err)) {
      console.warn('[groupSubjects] Load Note:', err?.message || err);
    }
    return {};
  }
};
export const loadGroupSubjectsFromFirestore = loadGroupSubjects;

export const saveGroupSubjects = async ({ classId, className, classIdx, groupName, subjects }, schoolId) => {
  const normalizedSubjects = Array.isArray(subjects) ? [...new Set(subjects.filter(Boolean))] : [];
  const effectiveClassKey = classId ?? classIdx;
  const docId = buildGroupSubjectDocId(effectiveClassKey, groupName);

  try {
    await saveGroupSubjectRecord({
      classId: effectiveClassKey,
      className,
      classIdx,
      groupName,
      subjects: normalizedSubjects,
      schoolId,
    });
    return { docId, subjects: normalizedSubjects };
  } catch (err) {
    if (!isPermissionOrOfflineError(err)) {
      console.warn('[groupSubjects] Save Note:', err?.message || err);
    }
    return { docId, subjects: normalizedSubjects };
  }
};
export const saveGroupSubjectsToFirestore = saveGroupSubjects;
