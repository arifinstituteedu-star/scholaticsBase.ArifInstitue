/**
 * optionalSubjectCascade.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Database-level Optional Subject impact inspection, cascade deletion,
 * audit backup preservation, and exam synchronization across:
 *   - optionalSubjectConfig (groupOptionalSubjects, studentAllocations, tombstones)
 *   - exams collection & teacherPanel.examSessions & localStorage
 *   - results collection & localStorage (unpublished cleanup with backup; published preserved)
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { doc as fsDoc, writeBatch } from 'firebase/firestore';
import { db as firestoreDb, ensureFirebaseAnonymousAuth, isFirebaseConfigured } from './firebaseClient.js';
import { getDocs as dbGetDocs, invalidateApiCache } from './firebaseDb.js';
import {
  COLLECTIONS,
  getStoredResultsFromLocal,
  getTeacherPanelData,
  saveTeacherPanelData,
} from './dataSchema.js';
import {
  DEFAULT_ACADEMIC_SESSION,
  buildGroupContextKey,
  getGroupAllocations,
  getGroupOptionalSubjects,
  saveOptionalConfig,
} from './optionalSubjects.js';
import { normalizeSubjectKey, extractGroupName, findGroupMapEntry } from '../utils/subjectOrder.js';
import { isSameClass } from '../utils/schoolResolver.js';
import {
  findClassForExam,
  getExamGroupScope,
  isStudentInGroup,
} from '../utils/examStudentFilter.js';
import { stripSubjectsFromExam } from '../utils/examSubjectSync.js';

const norm = (v) => String(v || '').trim().toLowerCase();

const getExamStorageKey = (schoolId) => (
  schoolId ? `progga_exam_sessions_${schoolId}` : 'progga_exam_sessions'
);

export const readStoredExamsLocal = (schoolId) => {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(getExamStorageKey(schoolId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const writeStoredExamsLocal = (exams, schoolId) => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(getExamStorageKey(schoolId), JSON.stringify(exams));
    window.dispatchEvent(new CustomEvent('schoolExamsUpdate', { detail: exams }));
  } catch {
    // ignore storage errors
  }
};

const readStoredResultsAllLocal = (schoolId) => {
  const map = new Map();
  const addItems = (arr) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((r) => {
      if (!r) return;
      const k = r.key || r.id || r.resultId;
      if (k) map.set(String(k), r);
    });
  };

  addItems(getStoredResultsFromLocal(schoolId));
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const legacyKey = schoolId ? `progga_stored_results_${schoolId}` : 'progga_stored_results';
      const raw = window.localStorage.getItem(legacyKey);
      if (raw) addItems(JSON.parse(raw));
    } catch {}
  }
  return Array.from(map.values());
};

const removeResultsFromLocalCaches = (schoolId, deletedResultIdsSet) => {
  if (typeof window === 'undefined' || !window.localStorage || deletedResultIdsSet.size === 0) return;
  const keys = [
    `scholasticbase_results_${schoolId || 'PROGGA_DEFAULT'}`,
    schoolId ? `progga_stored_results_${schoolId}` : 'progga_stored_results',
  ];
  let latestFiltered = null;
  for (const storageKey of keys) {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      const filtered = parsed.filter((item) => {
        const k = String(item?.key || item?.id || item?.resultId || '');
        return !deletedResultIdsSet.has(k);
      });
      if (filtered.length !== parsed.length) {
        window.localStorage.setItem(storageKey, JSON.stringify(filtered));
      }
      latestFiltered = filtered;
    } catch {
      // ignore storage errors
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('schoolResultsUpdate', { detail: { schoolId, results: latestFiltered } }));
  }
};

const examTargetsClassAndGroup = (exam, { className, classKey, groupName, classes = [] }) => {
  if (!exam || exam.status === 'deleted') return false;
  const targetCls = String(exam.targetClass || exam.className || exam.class || '').trim();
  const clsMatch = Boolean(
    (classKey && exam.targetClassId && String(exam.targetClassId) === String(classKey)) ||
    (targetCls && className && (norm(targetCls) === norm(className) || isSameClass(targetCls, className)))
  );
  if (!clsMatch) return false;

  const classObj = findClassForExam(exam, classes) || { className, classId: classKey };
  const scope = getExamGroupScope(exam, classObj);
  const cleanTargetGroup = norm(extractGroupName(groupName));

  if (scope.isGroupScoped) {
    return norm(scope.groupName) === cleanTargetGroup;
  }

  // If exam is combined ('All') but carries an optionalSnapshot bound to a specific group, match that snapshot group
  const snapGroup = norm(extractGroupName(exam.optionalSnapshot?.groupName));
  if (snapGroup) {
    return snapGroup === cleanTargetGroup;
  }

  return false;
};

const examReferencesOptionalSubject = (exam, { subjectId, subjectName }) => {
  if (!exam) return false;
  const subKey = normalizeSubjectKey(subjectName);
  const subIdLower = norm(subjectId);

  if (exam.subjectRules && Object.keys(exam.subjectRules).some((k) => normalizeSubjectKey(k) === subKey)) {
    return true;
  }
  if (Array.isArray(exam.subjectOrder) && exam.subjectOrder.some((k) => normalizeSubjectKey(k) === subKey)) {
    return true;
  }
  const snap = exam.optionalSnapshot;
  if (snap && typeof snap === 'object') {
    if (
      Array.isArray(snap.optionalSubjects) &&
      snap.optionalSubjects.some(
        (o) =>
          (subIdLower && norm(o?.subjectId) === subIdLower) ||
          normalizeSubjectKey(o?.subjectName || o?.name) === subKey
      )
    ) {
      return true;
    }
    if (snap.studentAssignments && typeof snap.studentAssignments === 'object') {
      const hit = Object.values(snap.studentAssignments).some((entry) =>
        Array.isArray(entry?.optionalSubjects) &&
        entry.optionalSubjects.some((s) => normalizeSubjectKey(s) === subKey)
      );
      if (hit) return true;
    }
  }
  return false;
};

/**
 * Persists reconciled/cleaned exams to Firestore `exams`, `teacherPanel.examSessions`, and localStorage.
 */
const isClientOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

export async function persistReconciledExams({ schoolId, examsToPersist = [], nextExamsList = null }) {
  if (!Array.isArray(examsToPersist) || examsToPersist.length === 0) return 0;

  if (isFirebaseConfigured && firestoreDb && !isClientOffline()) {
    try {
      await ensureFirebaseAnonymousAuth();
      const BATCH_LIMIT = 400;
      let anyCommitted = false;
      for (let i = 0; i < examsToPersist.length; i += BATCH_LIMIT) {
        const slice = examsToPersist.slice(i, i + BATCH_LIMIT);
        const batch = writeBatch(firestoreDb);
        let batchCount = 0;
        for (const updatedExam of slice) {
          const docId = String(updatedExam._docId || updatedExam.id || updatedExam.examId || '');
          if (!docId) continue;
          const { _docId, ...payload } = updatedExam;
          batch.set(fsDoc(firestoreDb, COLLECTIONS.exams, docId), payload);
          batchCount += 1;
        }
        if (batchCount > 0) {
          await batch.commit();
          anyCommitted = true;
        }
      }
      if (anyCommitted) {
        invalidateApiCache(COLLECTIONS.exams);
      }
    } catch (err) {
      console.warn('[optionalSubjectCascade] Firestore exam batch update warning:', err?.message || err);
    }
  }

  const persistedMap = new Map(
    examsToPersist.map((ex) => [String(ex.examId || ex.id || ex.key || ''), ex])
  );

  const localBase = Array.isArray(nextExamsList) ? nextExamsList : readStoredExamsLocal(schoolId);
  if (localBase.length > 0) {
    const mergedLocal = localBase.map((ex) => {
      const k = String(ex?.examId || ex?.id || ex?.key || '');
      return persistedMap.get(k) || ex;
    });
    writeStoredExamsLocal(mergedLocal, schoolId);
  }

  try {
    const tpData = await getTeacherPanelData(schoolId).catch(() => null);
    if (tpData && Array.isArray(tpData.examSessions)) {
      const nextTpExams = tpData.examSessions.map((tpExam) => {
        const k = String(tpExam?.examId || tpExam?.id || tpExam?.key || '');
        return persistedMap.get(k) || tpExam;
      });
      await saveTeacherPanelData({ examSessions: nextTpExams }, schoolId);
    }
  } catch (err) {
    console.warn('[optionalSubjectCascade] teacherPanel.examSessions sync warning:', err?.message || err);
  }

  return examsToPersist.length;
}

/**
 * Inspects full impact before deleting an Optional Subject from a Group:
 * - Student optional subject assignments
 * - Unpublished & published examinations
 * - Recorded result entries (unpublished vs published)
 */
export async function inspectOptionalSubjectDeletionImpact({
  schoolId,
  config,
  branchKey,
  classKey,
  className,
  groupName,
  subjectId,
  subjectName,
  classes = [],
}) {
  const sessionId = config?.activeSession || DEFAULT_ACADEMIC_SESSION;
  const cleanGroup = extractGroupName(groupName) || 'General';
  const subKey = normalizeSubjectKey(subjectName);
  const subIdLower = norm(subjectId);

  const allocations = getGroupAllocations(config, {
    branchKey,
    classKey,
    groupName: cleanGroup,
    sessionId,
  });

  let affectedStudentAssignments = 0;
  Object.values(allocations || {}).forEach((entry) => {
    if (!entry) return;
    const hitByName = Array.isArray(entry.subjects) && entry.subjects.some((s) => normalizeSubjectKey(s) === subKey);
    const hitById = subIdLower && Array.isArray(entry.subjectIds) && entry.subjectIds.some((id) => norm(id) === subIdLower);
    if (hitByName || hitById) affectedStudentAssignments += 1;
  });

  const [remoteExams, tpData, remoteResults] = await Promise.all([
    dbGetDocs(COLLECTIONS.exams, schoolId).catch(() => []),
    getTeacherPanelData(schoolId).catch(() => null),
    dbGetDocs(COLLECTIONS.results, schoolId).catch(() => []),
  ]);

  const effectiveClasses = Array.isArray(classes) && classes.length > 0
    ? classes
    : (Array.isArray(tpData?.classes) ? tpData.classes : []);

  const examMap = new Map();
  readStoredExamsLocal(schoolId).forEach((ex) => {
    const id = ex?.examId || ex?.id || ex?.key;
    if (id && ex?.status !== 'deleted') examMap.set(String(id), ex);
  });
  if (Array.isArray(tpData?.examSessions)) {
    tpData.examSessions.forEach((ex) => {
      const id = ex?.examId || ex?.id || ex?.key;
      if (id && ex?.status !== 'deleted') examMap.set(String(id), ex);
    });
  }
  (remoteExams || []).forEach((ex) => {
    const id = ex?.examId || ex?.id || ex?.key;
    if (id && ex?.status !== 'deleted') examMap.set(String(id), ex);
  });

  const allExamsList = Array.from(examMap.values());
  const affectedExams = allExamsList.filter(
    (exam) =>
      examTargetsClassAndGroup(exam, { className, classKey, groupName: cleanGroup, classes: effectiveClasses }) &&
      examReferencesOptionalSubject(exam, { subjectId, subjectName })
  );

  const unpublishedExams = affectedExams.filter((e) => !e.isPublished);
  const publishedExams = affectedExams.filter((e) => Boolean(e.isPublished));

  const publishedExamIds = new Set(
    allExamsList
      .filter((e) => e?.isPublished)
      .map((e) => norm(e.examId || e.id || e.key))
      .filter(Boolean)
  );

  const resultMap = new Map();
  readStoredResultsAllLocal(schoolId).forEach((r) => {
    const k = r?.key || r?.id || r?.resultId;
    if (k) resultMap.set(String(k), r);
  });
  if (Array.isArray(tpData?.storedResults)) {
    tpData.storedResults.forEach((r) => {
      const k = r?.key || r?.id || r?.resultId;
      if (k) resultMap.set(String(k), r);
    });
  }
  (remoteResults || []).forEach((r) => {
    const k = r?.key || r?.id || r?.resultId;
    if (k) resultMap.set(String(k), r);
  });

  const targetClassObj = (effectiveClasses || []).find(
    (c) => (classKey && String(c?.classId || '') === String(classKey)) || (className && isSameClass(c?.className, className))
  );

  const matchingResults = Array.from(resultMap.values()).filter((r) => {
    if (!r) return false;
    if (normalizeSubjectKey(r.subject) !== subKey) return false;
    const rCls = r.class || r.targetClass || '';
    if (className && norm(rCls) !== norm(className) && !isSameClass(rCls, className)) return false;

    const rGrp = extractGroupName(r.group || r.section);
    if (rGrp && norm(rGrp) !== 'n/a' && norm(rGrp) !== 'all') {
      return isStudentInGroup({ group: rGrp, groupId: r.groupId }, cleanGroup, targetClassObj);
    }

    // If result lacks group tag, check if it belongs to an exam for this group
    const rExamId = norm(r.examId || 'current');
    return affectedExams.some((ex) => norm(ex.examId || ex.id || ex.key) === rExamId);
  });

  const publishedResults = matchingResults.filter((r) => publishedExamIds.has(norm(r.examId || 'current')));
  const unpublishedResults = matchingResults.filter((r) => !publishedExamIds.has(norm(r.examId || 'current')));

  return {
    subjectId,
    subjectName,
    className: className || targetClassObj?.className || '',
    groupName: cleanGroup,
    sessionId,
    affectedStudentAssignments,
    affectedExams,
    unpublishedExams,
    publishedExams,
    unpublishedExamCount: unpublishedExams.length,
    publishedExamCount: publishedExams.length,
    totalExamCount: affectedExams.length,
    unpublishedResults,
    publishedResults,
    unpublishedResultCount: unpublishedResults.length,
    publishedResultCount: publishedResults.length,
    totalResultCount: matchingResults.length,
    allExamsList,
    effectiveClasses,
    tpData,
  };
}

/**
 * Permanently deletes an Optional Subject from a Group across:
 * 1. Optional subject configuration (`groupOptionalSubjects`)
 * 2. Student optional subject assignments (`studentAllocations`) + `allocationHistory`
 * 3. Persistent deletion tombstone (`deletedGroupOptionalSubjects`) & backup audit (`deletedOptionalSubjectAudit`)
 * 4. All matching unpublished exams (`exams`, `teacherPanel.examSessions`, `localStorage`)
 * 5. Optional cleanup of unpublished result rows (while preserving published exams & published historical marks)
 */
export async function deleteOptionalSubjectCascade({
  schoolId,
  config,
  branchKey,
  classKey,
  className,
  groupName,
  subjectId,
  subjectName,
  actorName = 'Administrator',
  deleteUnpublishedMarks = true,
  classes = [],
}) {
  const impact = await inspectOptionalSubjectDeletionImpact({
    schoolId,
    config,
    branchKey,
    classKey,
    className,
    groupName,
    subjectId,
    subjectName,
    classes,
  });

  const sessionId = impact.sessionId;
  const cleanGroup = impact.groupName;
  const grpKey = buildGroupContextKey({ branchKey, classKey, groupName: cleanGroup, sessionId });
  const subKey = normalizeSubjectKey(subjectName);
  const subIdLower = norm(subjectId);
  const now = new Date().toISOString();

  // 1. Remove subject from groupOptionalSubjects
  const currentGroupSubjects = getGroupOptionalSubjects(config, {
    branchKey,
    classKey,
    groupName: cleanGroup,
    sessionId,
  });
  const removedSubjectDef = currentGroupSubjects.find(
    (s) => (subIdLower && norm(s.subjectId) === subIdLower) || normalizeSubjectKey(s.subjectName) === subKey
  ) || { subjectId, subjectName };

  const nextGroupSubjects = currentGroupSubjects.filter(
    (s) => !((subIdLower && norm(s.subjectId) === subIdLower) || normalizeSubjectKey(s.subjectName) === subKey)
  );

  // 2. Clean studentAllocations for this group and record allocationHistory
  const currentAllocations = { ...(config?.studentAllocations?.[grpKey] || {}) };
  const nextAllocations = {};
  const historyEntries = [];
  const affectedAssignmentBackup = [];
  let cleanedAssignmentCount = 0;

  for (const [stuKey, entry] of Object.entries(currentAllocations)) {
    if (!entry || typeof entry !== 'object') continue;
    const prevSubs = Array.isArray(entry.subjects) ? entry.subjects : [];
    const prevIds = Array.isArray(entry.subjectIds) ? entry.subjectIds : [];

    const filteredSubs = prevSubs.filter((s) => normalizeSubjectKey(s) !== subKey);
    const filteredIds = prevIds.filter((id) => !subIdLower || norm(id) !== subIdLower);

    if (filteredSubs.length !== prevSubs.length || filteredIds.length !== prevIds.length) {
      cleanedAssignmentCount += 1;
      affectedAssignmentBackup.push({ studentKey: stuKey, previousSubjects: prevSubs, previousIds: prevIds });
      historyEntries.push({
        id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        sessionId,
        branchKey,
        classKey,
        groupName: cleanGroup,
        studentKey: stuKey,
        studentName: entry.studentName || '',
        previousSubjects: prevSubs,
        newSubjects: filteredSubs,
        changedBy: actorName,
        changedAt: now,
        reason: 'optional_subject_deleted',
      });
      if (filteredSubs.length > 0) {
        nextAllocations[stuKey] = {
          ...entry,
          subjects: filteredSubs,
          subjectIds: filteredIds,
          updatedAt: now,
        };
      }
    } else {
      nextAllocations[stuKey] = entry;
    }
  }

  // 3. Record persistent deletion tombstone & backup audit record
  const prevTombstones = Array.isArray(config?.deletedGroupOptionalSubjects?.[grpKey])
    ? config.deletedGroupOptionalSubjects[grpKey]
    : [];
  const tombstoneEntry = {
    subjectId: removedSubjectDef.subjectId || subjectId || subKey,
    subjectName: removedSubjectDef.subjectName || subjectName,
    deletedAt: now,
    deletedBy: actorName,
  };
  const nextTombstones = [
    tombstoneEntry,
    ...prevTombstones.filter(
      (t) =>
        !(subIdLower && norm(t?.subjectId) === subIdLower) &&
        normalizeSubjectKey(t?.subjectName) !== subKey
    ),
  ].slice(0, 100);

  const unpublishedBackupRows = deleteUnpublishedMarks
    ? impact.unpublishedResults.map((r) => ({
        id: r.id || r.key || r.resultId,
        examId: r.examId,
        studentId: r.studentId,
        roll: r.roll,
        name: r.name || r.studentName,
        subject: r.subject,
        marks: r.marks,
        cqMarks: r.cqMarks ?? null,
        mcqMarks: r.mcqMarks ?? null,
      }))
    : [];

  const auditBackupRecord = {
    id: `opt_del_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sessionId,
    branchKey,
    classKey,
    className: impact.className,
    groupName: cleanGroup,
    deletedSubject: removedSubjectDef,
    cleanedAssignmentCount,
    affectedAssignments: affectedAssignmentBackup,
    updatedExamIds: impact.unpublishedExams.map((e) => e.examId || e.id || e.key),
    preservedPublishedExamIds: impact.publishedExams.map((e) => e.examId || e.id || e.key),
    deletedUnpublishedMarksBackup: unpublishedBackupRows.slice(0, 200),
    deletedUnpublishedMarksCount: unpublishedBackupRows.length,
    deletedBy: actorName,
    deletedAt: now,
  };

  const nextConfig = {
    ...(config || {}),
    groupOptionalSubjects: {
      ...(config?.groupOptionalSubjects || {}),
      [grpKey]: nextGroupSubjects,
    },
    deletedGroupOptionalSubjects: {
      ...(config?.deletedGroupOptionalSubjects || {}),
      [grpKey]: nextTombstones,
    },
    studentAllocations: {
      ...(config?.studentAllocations || {}),
      [grpKey]: nextAllocations,
    },
    allocationHistory: [
      ...historyEntries,
      ...(Array.isArray(config?.allocationHistory) ? config.allocationHistory : []),
    ].slice(0, 500),
    deletedOptionalSubjectAudit: [
      auditBackupRecord,
      ...(Array.isArray(config?.deletedOptionalSubjectAudit) ? config.deletedOptionalSubjectAudit : []),
    ].slice(0, 100),
  };

  await saveOptionalConfig(nextConfig, schoolId);

  // 4. Clean all matching UNPUBLISHED exams (never overwrite published exams or valid compulsory subjects)
  const targetClassObj = (impact.effectiveClasses || []).find(
    (c) => (classKey && String(c?.classId || '') === String(classKey)) || (className && isSameClass(c?.className, className))
  );
  const compulsoryNamesSet = new Set();
  const groupCompulsory = findGroupMapEntry(targetClassObj?.groupSubjects, cleanGroup);
  if (Array.isArray(groupCompulsory)) {
    groupCompulsory.forEach((s) => {
      const k = normalizeSubjectKey(s);
      if (k) compulsoryNamesSet.add(k);
    });
  }

  const deletedNamesSet = subKey ? new Set([subKey]) : new Set();
  const deletedIdsSet = subIdLower ? new Set([subIdLower]) : new Set();
  const examsToPersist = [];
  const updatedExamById = new Map();

  for (const exam of impact.unpublishedExams) {
    const { exam: sanitized, changed } = stripSubjectsFromExam(exam, deletedNamesSet, actorName, {
      deletedSubjectIdsSet: deletedIdsSet,
      preserveCompulsory: true,
      compulsoryNamesSet,
      auditAction: 'optional_subject_deleted',
    });

    if (changed) {
      examsToPersist.push(sanitized);
      const id = String(sanitized.examId || sanitized.id || sanitized.key || '');
      if (id) updatedExamById.set(id, sanitized);
    }
  }

  const nextAllExams = impact.allExamsList.map((ex) => {
    const id = String(ex?.examId || ex?.id || ex?.key || '');
    return updatedExamById.get(id) || ex;
  });

  await persistReconciledExams({
    schoolId,
    examsToPersist,
    nextExamsList: nextAllExams,
  });

  // 5. Clean unpublished result rows (if confirmed) while keeping published results intact
  let deletedResultCount = 0;
  if (deleteUnpublishedMarks && impact.unpublishedResults.length > 0) {
    const deletedResultIdsSet = new Set();
    if (isFirebaseConfigured && firestoreDb && !isClientOffline()) {
      try {
        await ensureFirebaseAnonymousAuth();
        const BATCH_LIMIT = 400;
        let anyDeleted = false;
        for (let i = 0; i < impact.unpublishedResults.length; i += BATCH_LIMIT) {
          const slice = impact.unpublishedResults.slice(i, i + BATCH_LIMIT);
          const batch = writeBatch(firestoreDb);
          let chunkCount = 0;
          for (const r of slice) {
            const docId = String(r._docId || r.id || r.resultId || r.key || '');
            if (!docId) continue;
            batch.delete(fsDoc(firestoreDb, COLLECTIONS.results, docId));
            deletedResultIdsSet.add(docId);
            if (r.key) deletedResultIdsSet.add(String(r.key));
            deletedResultCount += 1;
            chunkCount += 1;
          }
          if (chunkCount > 0) {
            await batch.commit();
            anyDeleted = true;
          }
        }
        if (anyDeleted) {
          invalidateApiCache(COLLECTIONS.results);
        }
      } catch (err) {
        console.warn('[optionalSubjectCascade] Result batch delete warning:', err?.message || err);
      }
    } else {
      impact.unpublishedResults.forEach((r) => {
        const docId = String(r._docId || r.id || r.resultId || r.key || '');
        if (docId) {
          deletedResultIdsSet.add(docId);
          deletedResultCount += 1;
        }
        if (r.key) deletedResultIdsSet.add(String(r.key));
      });
    }

    removeResultsFromLocalCaches(schoolId, deletedResultIdsSet);

    if (impact.tpData && Array.isArray(impact.tpData.storedResults)) {
      const nextStored = impact.tpData.storedResults.filter((r) => {
        const k = String(r?.key || r?.id || r?.resultId || '');
        return !deletedResultIdsSet.has(k);
      });
      if (nextStored.length !== impact.tpData.storedResults.length) {
        await saveTeacherPanelData({ storedResults: nextStored }, schoolId).catch(() => {});
      }
    }
  }

  return {
    nextConfig,
    updatedExamCount: examsToPersist.length,
    skippedPublishedExamCount: impact.publishedExamCount,
    cleanedAssignmentCount,
    deletedResultCount,
    preservedPublishedResultCount: impact.publishedResultCount,
  };
}
