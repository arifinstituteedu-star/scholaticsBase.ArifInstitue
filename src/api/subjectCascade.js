import { doc as fsDoc, writeBatch } from 'firebase/firestore';
import { db as firestoreDb, ensureFirebaseAnonymousAuth, isFirebaseConfigured } from './firebaseClient.js';
import { invalidateApiCache } from './firebaseDb.js';
import { getDocs as dbGetDocs } from './firebaseDb.js';
import {
  COLLECTIONS,
  getTeacherPanelData,
  saveTeacherPanelData,
} from './dataSchema.js';
import {
  buildGroupContextKey,
  loadOptionalConfig,
  saveOptionalConfig,
} from './optionalSubjects.js';
import { normalizeSubjectKey, extractGroupName, findGroupMapEntry } from '../utils/subjectOrder.js';
import { getBranchKeyByClass } from '../utils/schoolResolver.js';

const normalizeText = (v) => String(v || '').trim().toLowerCase();

const getExamStorageKey = (schoolId) => (
  schoolId ? `progga_exam_sessions_${schoolId}` : 'progga_exam_sessions'
);

const readStoredExamsLocal = (schoolId) => {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(getExamStorageKey(schoolId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStoredExamsLocal = (exams, schoolId) => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(getExamStorageKey(schoolId), JSON.stringify(exams));
    window.dispatchEvent(new CustomEvent('schoolExamsUpdate', { detail: exams }));
  } catch {
    // ignore storage errors
  }
};

const removeResultsFromLocalStorage = (schoolId, predicate) => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const keys = [
    `scholasticbase_results_${schoolId || 'PROGGA_DEFAULT'}`,
    schoolId ? `progga_stored_results_${schoolId}` : 'progga_stored_results',
  ];
  for (const storageKey of keys) {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      const filtered = parsed.filter((item) => !predicate(item));
      if (filtered.length !== parsed.length) {
        window.localStorage.setItem(storageKey, JSON.stringify(filtered));
      }
    } catch {
      // ignore storage errors
    }
  }
};

/**
 * Checks whether an exam belongs to the target class and group.
 */
export const examMatchesClassAndGroup = (exam, classData, groupName) => {
  if (!exam || !classData) return false;
  const examClass = normalizeText(exam.targetClass || exam.className || exam.class);
  const targetClass = normalizeText(classData.className);
  if (!examClass || !targetClass || examClass !== targetClass) return false;

  const cleanGroup = normalizeText(extractGroupName(groupName));
  const examGroup = normalizeText(extractGroupName(exam.targetGroup));

  if (!cleanGroup || !examGroup || examGroup === 'all') {
    return true;
  }
  return examGroup === cleanGroup;
};

/**
 * Checks if a subject is still active in any other group of the same class.
 */
const isSubjectActiveInOtherGroup = (classData, currentGroupName, subjectKey) => {
  if (!classData?.groupSubjects || typeof classData.groupSubjects !== 'object') return false;
  const cleanCurrent = normalizeText(extractGroupName(currentGroupName));
  for (const [grpName, subs] of Object.entries(classData.groupSubjects)) {
    if (normalizeText(grpName) === cleanCurrent) continue;
    if (Array.isArray(subs) && subs.some((s) => normalizeSubjectKey(s) === subjectKey)) {
      return true;
    }
  }
  return false;
};

/**
 * Removes deleted subject keys from a single exam object (subjectRules, subjectOrder, optionalSnapshot).
 * Returns { exam, changed }.
 */
export const stripSubjectsFromExam = (exam, deletedSubjectKeysSet, actorName = 'Administrator') => {
  if (!exam || !deletedSubjectKeysSet || deletedSubjectKeysSet.size === 0) {
    return { exam, changed: false };
  }

  let changed = false;
  const nextExam = { ...exam };

  if (exam.subjectRules && typeof exam.subjectRules === 'object') {
    const nextRules = {};
    for (const [subName, rule] of Object.entries(exam.subjectRules)) {
      if (deletedSubjectKeysSet.has(normalizeSubjectKey(subName))) {
        changed = true;
      } else {
        nextRules[subName] = rule;
      }
    }
    if (changed) {
      nextExam.subjectRules = nextRules;
    }
  }

  if (Array.isArray(exam.subjectOrder)) {
    const nextOrder = exam.subjectOrder.filter((subName) => !deletedSubjectKeysSet.has(normalizeSubjectKey(subName)));
    if (nextOrder.length !== exam.subjectOrder.length) {
      nextExam.subjectOrder = nextOrder;
      changed = true;
    }
  }

  if (exam.optionalSnapshot && typeof exam.optionalSnapshot === 'object') {
    const snap = exam.optionalSnapshot;
    const nextSnap = { ...snap };
    let snapChanged = false;

    if (Array.isArray(snap.compulsorySubjects)) {
      const nextComp = snap.compulsorySubjects.filter((s) => !deletedSubjectKeysSet.has(normalizeSubjectKey(s)));
      if (nextComp.length !== snap.compulsorySubjects.length) {
        nextSnap.compulsorySubjects = nextComp;
        snapChanged = true;
      }
    }

    if (Array.isArray(snap.optionalSubjects)) {
      const nextOpt = snap.optionalSubjects.filter((o) => !deletedSubjectKeysSet.has(normalizeSubjectKey(o?.subjectName || o?.name)));
      if (nextOpt.length !== snap.optionalSubjects.length) {
        nextSnap.optionalSubjects = nextOpt;
        snapChanged = true;
      }
    }

    if (snap.studentAllocations && typeof snap.studentAllocations === 'object') {
      const nextAllocs = {};
      for (const [stuKey, alloc] of Object.entries(snap.studentAllocations)) {
        if (!alloc || typeof alloc !== 'object') {
          nextAllocs[stuKey] = alloc;
          continue;
        }
        const origSubs = Array.isArray(alloc.subjects) ? alloc.subjects : [];
        const nextSubs = origSubs.filter((s) => !deletedSubjectKeysSet.has(normalizeSubjectKey(s)));
        if (nextSubs.length !== origSubs.length) {
          snapChanged = true;
          nextAllocs[stuKey] = {
            ...alloc,
            subjects: nextSubs,
          };
        } else {
          nextAllocs[stuKey] = alloc;
        }
      }
      if (snapChanged) {
        nextSnap.studentAllocations = nextAllocs;
      }
    }

    if (snapChanged) {
      nextExam.optionalSnapshot = nextSnap;
      changed = true;
    }
  }

  if (changed) {
    const now = new Date().toISOString();
    nextExam.updatedAt = now;
    nextExam.updatedBy = actorName;
    nextExam.auditHistory = [
      {
        action: 'subject_cascade_removed',
        removedSubjects: Array.from(deletedSubjectKeysSet),
        timestamp: now,
        updatedBy: actorName,
      },
      ...(Array.isArray(exam.auditHistory) ? exam.auditHistory : []),
    ].slice(0, 50);
  }

  return { exam: nextExam, changed };
};

/**
 * Sanitizes an exam against the latest class-group subject configuration and deletion tombstones,
 * preventing deleted subjects from being resurrected when opening or saving an exam.
 */
export const sanitizeExamAgainstClassSubjects = (exam, classes = []) => {
  if (!exam || !Array.isArray(classes) || classes.length === 0) return exam;
  const targetClass = normalizeText(exam.targetClass);
  if (!targetClass) return exam;

  const classObj = classes.find((c) => normalizeText(c?.className) === targetClass);
  if (!classObj) return exam;

  const examGroup = extractGroupName(exam.targetGroup);
  const removedKeys = new Set();

  if (examGroup && normalizeText(examGroup) !== 'all') {
    const removedList = findGroupMapEntry(classObj.removedGroupSubjects, examGroup);
    if (Array.isArray(removedList)) {
      removedList.forEach((s) => {
        const k = normalizeSubjectKey(s);
        if (k) removedKeys.add(k);
      });
    }
  } else if (classObj.removedGroupSubjects && typeof classObj.removedGroupSubjects === 'object') {
    // For 'All' group exams, only treat a subject as removed if it is not active in any group
    Object.values(classObj.removedGroupSubjects).forEach((list) => {
      if (!Array.isArray(list)) return;
      list.forEach((s) => {
        const k = normalizeSubjectKey(s);
        if (k && !isSubjectActiveInOtherGroup(classObj, '', k)) {
          removedKeys.add(k);
        }
      });
    });
  }

  if (removedKeys.size === 0) return exam;
  return stripSubjectsFromExam(exam, removedKeys).exam;
};

/**
 * Single source of truth for resolving active subjects of an exam (used by both Exam Card & Exam Details).
 * Counts configured active subjects (subjectRules / subjectOrder / optionalSnapshot) plus any entered result subjects,
 * excluding removed/inactive subjects and deduplicating case-insensitively.
 */
export const getExamActiveSubjects = (exam, resultsForExam = [], classes = []) => {
  if (!exam) return [];
  const sanitized = sanitizeExamAgainstClassSubjects(exam, classes);
  const seen = new Set();
  const activeSubjects = [];

  const addUnique = (rawName) => {
    const clean = String(rawName || '').trim();
    if (!clean) return;
    const key = normalizeSubjectKey(clean);
    if (!key || seen.has(key)) return;
    seen.add(key);
    activeSubjects.push(clean);
  };

  // 1. Configured subjectRules (authoritative active exam subjects)
  if (sanitized.subjectRules && typeof sanitized.subjectRules === 'object') {
    for (const [subName, rule] of Object.entries(sanitized.subjectRules)) {
      if (rule && rule.included !== false) {
        addUnique(subName);
      }
    }
  }

  // 2. Fallback to subjectOrder if subjectRules is empty
  if (activeSubjects.length === 0 && Array.isArray(sanitized.subjectOrder)) {
    sanitized.subjectOrder.forEach(addUnique);
  }

  // 3. Optional snapshot subjects (if enabled)
  if (sanitized.optionalSnapshot?.optionalSubjectEnabled) {
    (sanitized.optionalSnapshot.compulsorySubjects || []).forEach(addUnique);
    (sanitized.optionalSnapshot.optionalSubjects || []).forEach((o) => {
      if (o && o.status !== 'Inactive') {
        addUnique(o.subjectName || o.name);
      }
    });
  }

  // 4. Subjects present in entered student results (for legacy exams or extra entered subjects)
  if (Array.isArray(resultsForExam)) {
    resultsForExam.forEach((r) => addUnique(r?.subject));
  }

  // 5. Legacy fallback ONLY if exam has no configured rules, no optionalSnapshot, and no results yet
  if (activeSubjects.length === 0 && sanitized.isLegacy && sanitized.targetClass) {
    const classObj = (classes || []).find((c) => normalizeText(c?.className) === normalizeText(sanitized.targetClass));
    if (classObj?.groupSubjects) {
      const grp = extractGroupName(sanitized.targetGroup);
      if (grp && normalizeText(grp) !== 'all' && Array.isArray(classObj.groupSubjects[grp])) {
        classObj.groupSubjects[grp].forEach(addUnique);
      } else {
        Object.values(classObj.groupSubjects).forEach((list) => {
          if (Array.isArray(list)) list.forEach(addUnique);
        });
      }
    }
  }

  return activeSubjects;
};

/**
 * Inspects affected exams and results before deleting a subject from a Class/Group.
 */
export const inspectSubjectCascadeImpact = async ({ schoolId, classData, groupName, subjectName }) => {
  const subKey = normalizeSubjectKey(subjectName);
  if (!subKey || !classData) {
    return { affectedExamCount: 0, publishedExamCount: 0, affectedResultCount: 0 };
  }

  const [remoteExams, remoteResults] = await Promise.all([
    dbGetDocs(COLLECTIONS.exams, schoolId).catch(() => []),
    dbGetDocs(COLLECTIONS.results, schoolId).catch(() => []),
  ]);

  const examMap = new Map();
  readStoredExamsLocal(schoolId).forEach((ex) => {
    const id = ex?.examId || ex?.id || ex?.key;
    if (id) examMap.set(String(id), ex);
  });
  (remoteExams || []).forEach((ex) => {
    const id = ex?.examId || ex?.id || ex?.key;
    if (id && ex?.status !== 'deleted') examMap.set(String(id), ex);
  });

  let affectedExamCount = 0;
  let publishedExamCount = 0;
  for (const exam of examMap.values()) {
    if (!examMatchesClassAndGroup(exam, classData, groupName)) continue;
    const examGroup = normalizeText(extractGroupName(exam.targetGroup));
    if (examGroup === 'all' && isSubjectActiveInOtherGroup(classData, groupName, subKey)) {
      continue;
    }
    const inRules = exam.subjectRules && Object.keys(exam.subjectRules).some((k) => normalizeSubjectKey(k) === subKey);
    const inOrder = Array.isArray(exam.subjectOrder) && exam.subjectOrder.some((k) => normalizeSubjectKey(k) === subKey);
    if (inRules || inOrder) {
      affectedExamCount += 1;
      if (exam.isPublished) publishedExamCount += 1;
    }
  }

  const targetClassLower = normalizeText(classData.className);
  const targetGroupLower = normalizeText(extractGroupName(groupName));
  const affectedResultCount = (remoteResults || []).filter((r) => {
    if (!r) return false;
    if (normalizeText(r.class) !== targetClassLower) return false;
    const rGroup = normalizeText(extractGroupName(r.group || r.section));
    if (targetGroupLower && rGroup && rGroup !== targetGroupLower) return false;
    return normalizeSubjectKey(r.subject) === subKey;
  }).length;

  return { affectedExamCount, publishedExamCount, affectedResultCount };
};

/**
 * Performs class-scoped cascade deletion of removed subjects across:
 * 1. Exams (`exams` collection + `teacherPanel.examSessions` + localStorage)
 * 2. Optional subject configs & student allocations (`optionalSubjectConfig*` + localStorage)
 * 3. Subject-specific result records (`results` collection + localStorage)
 */
export const cascadeDeleteClassGroupSubjects = async ({
  schoolId,
  classData,
  classIdx,
  groupName,
  deletedSubjects = [],
  actorName = 'Administrator',
}) => {
  const cleanDeleted = (Array.isArray(deletedSubjects) ? deletedSubjects : [])
    .map((s) => String(s || '').trim())
    .filter(Boolean);
  if (cleanDeleted.length === 0 || !classData) {
    return { updatedExams: 0, deletedResults: 0, updatedOptional: false };
  }

  const deletedKeysAll = new Set(cleanDeleted.map(normalizeSubjectKey));
  const targetClassLower = normalizeText(classData.className);
  const cleanGroupName = extractGroupName(groupName) || 'General';
  const targetGroupLower = normalizeText(cleanGroupName);

  // ── 1. Clean up affected Exams in Firestore + teacherPanel.examSessions + localStorage ──
  const [remoteExams, teacherPanelData] = await Promise.all([
    dbGetDocs(COLLECTIONS.exams, schoolId).catch(() => []),
    getTeacherPanelData(schoolId).catch(() => null),
  ]);

  const examMap = new Map();
  readStoredExamsLocal(schoolId).forEach((ex) => {
    const id = ex?.examId || ex?.id || ex?.key;
    if (id) examMap.set(String(id), ex);
  });
  if (Array.isArray(teacherPanelData?.examSessions)) {
    teacherPanelData.examSessions.forEach((ex) => {
      const id = ex?.examId || ex?.id || ex?.key;
      if (id) examMap.set(String(id), ex);
    });
  }
  (remoteExams || []).forEach((ex) => {
    const id = ex?.examId || ex?.id || ex?.key;
    if (id && ex?.status !== 'deleted') examMap.set(String(id), ex);
  });

  const examsToPersist = [];
  const nextExamsList = [];

  for (const exam of examMap.values()) {
    if (!examMatchesClassAndGroup(exam, classData, cleanGroupName)) {
      nextExamsList.push(exam);
      continue;
    }

    const examGroupLower = normalizeText(extractGroupName(exam.targetGroup));
    const effectiveKeysToDelete = new Set();
    for (const k of deletedKeysAll) {
      if (examGroupLower === 'all' && isSubjectActiveInOtherGroup(classData, cleanGroupName, k)) {
        continue;
      }
      effectiveKeysToDelete.add(k);
    }

    if (effectiveKeysToDelete.size === 0) {
      nextExamsList.push(exam);
      continue;
    }

    const { exam: sanitized, changed } = stripSubjectsFromExam(exam, effectiveKeysToDelete, actorName);
    nextExamsList.push(sanitized);
    if (changed) {
      examsToPersist.push(sanitized);
    }
  }

  // Batch-write updated exams to Firestore
  if (examsToPersist.length > 0 && isFirebaseConfigured && firestoreDb) {
    await ensureFirebaseAnonymousAuth();
    const batch = writeBatch(firestoreDb);
    for (const updatedExam of examsToPersist) {
      const docId = String(updatedExam._docId || updatedExam.id || updatedExam.examId || '');
      if (!docId) continue;
      const { _docId, ...payload } = updatedExam;
      batch.set(fsDoc(firestoreDb, COLLECTIONS.exams, docId), payload, { merge: true });
    }
    await batch.commit();
    invalidateApiCache(COLLECTIONS.exams);
  }

  // Update teacherPanel.examSessions & localStorage so stale caches never resurrect deleted subjects
  writeStoredExamsLocal(nextExamsList, schoolId);
  if (teacherPanelData && Array.isArray(teacherPanelData.examSessions)) {
    const nextTpExams = teacherPanelData.examSessions.map((tpExam) => {
      const id = String(tpExam?.examId || tpExam?.id || tpExam?.key || '');
      const updated = examsToPersist.find((u) => String(u.examId || u.id || u.key) === id);
      return updated || tpExam;
    });
    await saveTeacherPanelData({ examSessions: nextTpExams }, schoolId).catch((err) => {
      console.warn('[subjectCascade] Could not update teacherPanel.examSessions:', err?.message || err);
    });
  }

  // ── 2. Clean up Optional Subject Configurations & Student Allocations for this Class/Group ──
  let updatedOptional = false;
  try {
    const optConfig = await loadOptionalConfig(schoolId);
    if (optConfig) {
      const branchKey = classData.branchKey || classData.branchId || classData.branch || getBranchKeyByClass(classData.className) || 'primary';
      const classKey = classData.classId || classData.className || String(classIdx);
      const sessionId = optConfig.activeSession;
      const groupCtxKey = buildGroupContextKey({
        branchKey,
        classKey,
        groupName: cleanGroupName,
        sessionId,
      });

      const nextGroupOpt = { ...(optConfig.groupOptionalSubjects || {}) };
      const nextStudentAllocs = { ...(optConfig.studentAllocations || {}) };
      const nextHistory = [...(Array.isArray(optConfig.allocationHistory) ? optConfig.allocationHistory : [])];
      const removedIds = new Set();

      if (Array.isArray(nextGroupOpt[groupCtxKey])) {
        const kept = [];
        for (const item of nextGroupOpt[groupCtxKey]) {
          if (deletedKeysAll.has(normalizeSubjectKey(item?.subjectName || item?.name))) {
            if (item?.id) removedIds.add(String(item.id));
            updatedOptional = true;
          } else {
            kept.push(item);
          }
        }
        nextGroupOpt[groupCtxKey] = kept;
      }

      if (nextStudentAllocs[groupCtxKey] && typeof nextStudentAllocs[groupCtxKey] === 'object') {
        const nextGroupAllocs = { ...nextStudentAllocs[groupCtxKey] };
        const now = new Date().toISOString();
        for (const [stuKey, alloc] of Object.entries(nextGroupAllocs)) {
          if (!alloc || typeof alloc !== 'object') continue;
          const prevSubs = Array.isArray(alloc.subjects) ? alloc.subjects : [];
          const prevIds = Array.isArray(alloc.subjectIds) ? alloc.subjectIds : [];
          const filteredSubs = prevSubs.filter((s) => !deletedKeysAll.has(normalizeSubjectKey(s)));
          const filteredIds = prevIds.filter((id) => !removedIds.has(String(id)));
          if (filteredSubs.length !== prevSubs.length || filteredIds.length !== prevIds.length) {
            updatedOptional = true;
            nextGroupAllocs[stuKey] = {
              ...alloc,
              subjects: filteredSubs,
              subjectIds: filteredIds,
              updatedAt: now,
            };
            nextHistory.unshift({
              id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              sessionId,
              branchKey,
              classKey,
              groupName: cleanGroupName,
              studentKey: stuKey,
              previousSubjects: prevSubs,
              newSubjects: filteredSubs,
              changedBy: actorName,
              changedAt: now,
              reason: 'subject_deleted_from_class',
            });
          }
        }
        nextStudentAllocs[groupCtxKey] = nextGroupAllocs;
      }

      if (updatedOptional) {
        await saveOptionalConfig(
          {
            ...optConfig,
            groupOptionalSubjects: nextGroupOpt,
            studentAllocations: nextStudentAllocs,
            allocationHistory: nextHistory.slice(0, 300),
          },
          schoolId
        );
      }
    }
  } catch (err) {
    console.warn('[subjectCascade] Optional subject cleanup note:', err?.message || err);
  }

  // ── 3. Clean up Subject-Specific Result Records for this Class/Group ──
  let deletedResults = 0;
  try {
    const remoteResults = await dbGetDocs(COLLECTIONS.results, schoolId).catch(() => []);
    const matchesDeletedResult = (r) => {
      if (!r) return false;
      if (normalizeText(r.class) !== targetClassLower) return false;
      const rGroup = normalizeText(extractGroupName(r.group || r.section));
      if (targetGroupLower && rGroup && rGroup !== targetGroupLower) return false;
      return deletedKeysAll.has(normalizeSubjectKey(r.subject));
    };

    const toDelete = (remoteResults || []).filter(matchesDeletedResult);
    if (toDelete.length > 0 && isFirebaseConfigured && firestoreDb) {
      await ensureFirebaseAnonymousAuth();
      const batch = writeBatch(firestoreDb);
      for (const r of toDelete) {
        const docId = String(r._docId || r.id || '');
        if (!docId) continue;
        batch.delete(fsDoc(firestoreDb, COLLECTIONS.results, docId));
        deletedResults += 1;
      }
      if (deletedResults > 0) {
        await batch.commit();
        invalidateApiCache(COLLECTIONS.results);
      }
    }
    removeResultsFromLocalStorage(schoolId, matchesDeletedResult);
  } catch (err) {
    console.warn('[subjectCascade] Result cleanup note:', err?.message || err);
  }

  return {
    updatedExams: examsToPersist.length,
    deletedResults,
    updatedOptional,
  };
};
