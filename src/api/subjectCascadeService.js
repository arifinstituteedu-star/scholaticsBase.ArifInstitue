/**
 * subjectCascadeService.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Centralized Single-Source-of-Truth, Cascade Deletion, Exam Subject Editing,
 * Result Recalculation, Audit Logging, and Legacy Migration Safety Engine.
 *
 * Scope Safety Guarantee:
 *  Every destructive or cascading operation is strictly scoped by:
 *    (schoolId, branchId, classId, groupId, subjectId, examId)
 *  and NEVER deletes data by subject name alone or across Groups/Classes/Branches.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import {
  COLLECTIONS,
  buildGroupSubjectDocId,
  cleanId,
  enrollExamParticipants,
  getDocumentData,
  getExamParticipants,
  getResultsForExam,
  saveDocument,
  saveExamSession,
} from './dataSchema.js';
import {
  deleteBatchDocs,
  getDocs as dbGetDocs,
  invalidateApiCache,
  queryDocs as dbQueryDocs,
  saveDoc as dbSaveDoc,
} from './firebaseDb.js';
import {
  buildGroupSubjectAssignments,
  extractActiveSubjectsFromGroupDoc,
  loadGroupSubjects,
  normalizeSubjectNameList,
  saveGroupSubjects,
} from './groupSubjects.js';
import {
  buildGroupContextKey,
  DEFAULT_ACADEMIC_SESSION,
  getClassOptionalSettings,
  getGroupAllocations,
  getGroupOptionalSubjects,
  loadOptionalConfig,
  saveOptionalConfig,
} from './optionalSubjects.js';
import {
  EXAM_SCOPES,
  buildExamDocument,
  cleanSlug,
  computeExamStatistics,
  doesResultMatchExamScope,
  extractGroupLabel,
  normalizeBranchId,
  resolveClassId,
  resolveClassRecord,
  resolveExamScope,
  resolveGroupInfo,
  resolveScopedExamStudents,
} from '../utils/examScope.js';
import {
  getBangladeshGradeInfo,
  getDynamicGradeInfo,
  getDynamicGradeInfoWithComponents,
  resolveRuleTotals,
} from '../utils/bangladeshGrading.js';
import { calculateStudentResult } from '../utils/resultCalculationEngine.js';

const activeCascadeLocks = new Map();

export const resolveSubjectId = (subjectNameOrId) => cleanSlug(subjectNameOrId, 'subject');

export const doesSubjectMatch = (candidateNameOrId, targetSubjectId, targetSubjectName = '') => {
  const raw = String(candidateNameOrId || '').trim();
  if (!raw) return false;
  const candidateSlug = cleanSlug(raw, '');
  const targetSlug = String(targetSubjectId || cleanSlug(targetSubjectName, '')).trim().toLowerCase();
  if (targetSlug && candidateSlug && candidateSlug === targetSlug) return true;
  if (targetSubjectName && raw.toLowerCase() === String(targetSubjectName).trim().toLowerCase()) return true;
  return false;
};

const getAuditDocId = (schoolId) => {
  const safeSid = String(schoolId || '').trim();
  if (!safeSid || safeSid === 'PROGGA_DEFAULT' || safeSid === 'SCHOLASTICBASE_DEFAULT') {
    return 'academicAuditLogs';
  }
  return `academicAuditLogs_${safeSid}`;
};

const getCascadeOpDocId = (opId) => `cascadeOp_${cleanSlug(opId, 'op')}`;

const getTeacherPanelDocId = (schoolId) => {
  const safeSid = String(schoolId || '').trim();
  if (!safeSid || safeSid === 'PROGGA_DEFAULT' || safeSid === 'SCHOLASTICBASE_DEFAULT') {
    return 'teacherPanel';
  }
  return `teacherPanel_${safeSid}`;
};

/**
 * Default Firestore adapter using the existing Firebase client layer.
 * Tests may pass a custom in-memory adapter to exercise full cascade logic without live network.
 */
export function createDefaultCascadeAdapter() {
  return {
    getExamsForSchool: (schoolId) => dbGetDocs(COLLECTIONS.exams, schoolId),
    getResultsForExam: (examId, schoolId) => getResultsForExam(examId, schoolId),
    queryResultsForExam: (examId, schoolId) =>
      dbQueryDocs(COLLECTIONS.results, [{ field: 'examId', op: '==', value: examId }], schoolId),
    deleteResultDocs: (docIds, schoolId) => deleteBatchDocs(COLLECTIONS.results, docIds, schoolId),
    saveExam: (exam, schoolId) => saveExamSession(exam, schoolId),
    getExamParticipants: (examId, schoolId) => getExamParticipants(examId, schoolId),
    enrollParticipants: (exam, participants, schoolId) => enrollExamParticipants(exam, participants, schoolId),
    loadGroupSubjects: (schoolId) => loadGroupSubjects(schoolId),
    saveGroupSubjects: (payload, schoolId) => saveGroupSubjects(payload, schoolId),
    loadOptionalConfig: (schoolId) => loadOptionalConfig(schoolId),
    saveOptionalConfig: (config, schoolId) => saveOptionalConfig(config, schoolId),
    getTeacherPanelDoc: (schoolId) =>
      getDocumentData({ collection: COLLECTIONS.schoolData, docId: getTeacherPanelDocId(schoolId), schoolId }),
    saveTeacherPanelDoc: (payload, schoolId) =>
      dbSaveDoc(COLLECTIONS.schoolData, getTeacherPanelDocId(schoolId), payload, schoolId || 'PROGGA_DEFAULT'),
    getSchoolDataDoc: (docId, schoolId) =>
      getDocumentData({ collection: COLLECTIONS.schoolData, docId, schoolId }),
    saveSchoolDataDoc: (docId, data, schoolId) =>
      saveDocument({ collection: COLLECTIONS.schoolData, docId, schoolId }, data),
    invalidateCaches: (schoolId) => {
      invalidateApiCache();
      if (typeof window !== 'undefined') {
        try {
          window.dispatchEvent(new CustomEvent('scholastic_cache_invalidated', { detail: { schoolId } }));
        } catch {}
      }
    },
  };
}

/**
 * Authoritative resolver for active eligible subjects of a Group (Single Source of Truth).
 */
export function getEligibleGroupSubjectsForExam({
  exam = null,
  classObj = null,
  groupName = '',
  groupId = '',
  branchId = '',
  groupSubjectsDocs = [],
  optionalConfig = null,
  schoolId = '',
}) {
  const resolvedClassId = resolveClassId(classObj || exam?.classId || exam?.targetClass || '');
  const resolvedClassName = String(classObj?.className || exam?.targetClass || '').trim();
  const resolvedBranchId = normalizeBranchId(branchId || exam?.branchId || exam?.branchKey || classObj || resolvedClassName);

  const scope = exam ? resolveExamScope(exam, classObj ? [classObj] : []) : null;
  const isClassWide = scope?.examScope === EXAM_SCOPES.CLASS;
  const resolvedGroup = !isClassWide
    ? resolveGroupInfo(classObj, groupName || scope?.groupName || exam?.targetGroup, groupId || scope?.groupId || exam?.groupId)
    : { isAllGroups: true, groupId: null, groupName: 'All Groups' };

  const matchGroupDoc = (doc, targetGrp) => {
    if (!doc || typeof doc !== 'object') return false;
    if (schoolId && doc.schoolId && doc.schoolId !== schoolId && doc.schoolId !== 'PROGGA_DEFAULT') return false;
    const docClassId = String(doc.classId ?? '').trim().toLowerCase();
    const docClassName = String(doc.className || '').trim().toLowerCase();
    const classMatches =
      (resolvedClassId && docClassId && cleanSlug(docClassId, '') === cleanSlug(resolvedClassId, '')) ||
      (resolvedClassName && docClassName && docClassName === resolvedClassName.toLowerCase()) ||
      (classObj?.classNum != null && doc.classIdx != null && Number(doc.classIdx) === Number(classObj.classNum) - 1);

    if (!classMatches) return false;
    if (isClassWide) return true;

    const docGroupId = String(doc.groupId || cleanSlug(doc.groupName, '')).trim().toLowerCase();
    const docGroupName = String(doc.groupName || '').trim().toLowerCase();
    return (
      (targetGrp.groupId && docGroupId === String(targetGrp.groupId).toLowerCase()) ||
      (targetGrp.groupName && docGroupName === String(targetGrp.groupName).toLowerCase())
    );
  };

  let normalSubjects = [];
  const matchingDocs = (Array.isArray(groupSubjectsDocs) ? groupSubjectsDocs : []).filter((doc) =>
    matchGroupDoc(doc, resolvedGroup)
  );

  if (matchingDocs.length > 0) {
    normalSubjects = normalizeSubjectNameList(
      matchingDocs.flatMap((doc) => extractActiveSubjectsFromGroupDoc(doc))
    );
  } else if (classObj?.groupSubjects) {
    if (isClassWide) {
      normalSubjects = normalizeSubjectNameList(Object.values(classObj.groupSubjects).flat());
    } else if (resolvedGroup.groupName || resolvedGroup.groupId) {
      const direct =
        classObj.groupSubjects[resolvedGroup.groupName] ||
        classObj.groupSubjects[resolvedGroup.groupId] ||
        Object.entries(classObj.groupSubjects).find(
          ([k]) => cleanSlug(k, '') === cleanSlug(resolvedGroup.groupName, '')
        )?.[1] ||
        [];
      normalSubjects = normalizeSubjectNameList(direct);
    }
  }

  // Fallback to localStorage cache ONLY if both Firestore docs and classObj.groupSubjects are empty
  if (normalSubjects.length === 0 && typeof window !== 'undefined' && window.localStorage && !isClassWide) {
    try {
      const raw = window.localStorage.getItem('teacherPanelGroupSubjects');
      if (raw) {
        const parsed = JSON.parse(raw);
        const byClass = parsed?.[resolvedClassName] || parsed?.[resolvedClassId] || parsed?.[String(classObj?.classNum)] || null;
        if (byClass && resolvedGroup.groupName && Array.isArray(byClass[resolvedGroup.groupName])) {
          normalSubjects = normalizeSubjectNameList(byClass[resolvedGroup.groupName]);
        }
      }
    } catch {}
  }

  // Active optional subjects for this class & group
  let optionalSubjects = [];
  let optionalSubjectDefs = [];
  if (optionalConfig && resolvedClassName) {
    const classKey = classObj?.classId || classObj?.className || resolvedClassName;
    const classSettings = getClassOptionalSettings(optionalConfig, {
      branchKey: resolvedBranchId,
      classKey,
      sessionId: optionalConfig.activeSession || DEFAULT_ACADEMIC_SESSION,
    });
    if (classSettings.optionalSubjectEnabled && !isClassWide && resolvedGroup.groupName) {
      optionalSubjectDefs = getGroupOptionalSubjects(optionalConfig, {
        branchKey: resolvedBranchId,
        classKey,
        groupName: resolvedGroup.groupName,
        sessionId: optionalConfig.activeSession || DEFAULT_ACADEMIC_SESSION,
      }).filter((o) => o && o.status !== 'Inactive');
      optionalSubjects = normalizeSubjectNameList(optionalSubjectDefs.map((o) => o.subjectName));
    }
  }

  const allSubjects = normalizeSubjectNameList([...normalSubjects, ...optionalSubjects]);
  const assignments = buildGroupSubjectAssignments({
    schoolId: schoolId || 'PROGGA_DEFAULT',
    branchId: resolvedBranchId,
    classId: resolvedClassId,
    className: resolvedClassName,
    groupId: resolvedGroup.groupId || 'all-groups',
    groupName: resolvedGroup.groupName || 'All Groups',
    subjects: normalSubjects,
  });

  return {
    isGroupScoped: !isClassWide,
    activeBranchId: resolvedBranchId,
    activeClassId: resolvedClassId,
    activeGroupId: resolvedGroup.groupId,
    activeGroupName: resolvedGroup.groupName,
    normalSubjects,
    optionalSubjects,
    optionalSubjectDefs,
    allSubjects,
    assignments,
  };
}

/**
 * Evaluates all enrolled participants for an exam using remaining valid subjects & results.
 * Never treats a deleted subject as 0 marks; safely handles 0 remaining subjects.
 */
export function evaluateExamParticipantsSummary({
  exam,
  classes = [],
  examResults = [],
  participants = [],
  schoolId = '',
}) {
  const resolution = resolveScopedExamStudents({
    exam,
    classes,
    participants,
    examResults,
    schoolId,
  });
  const scope = resolution.scope;
  const students = resolution.students || [];
  const rules = exam?.subjectRules || {};
  const configuredSubjects = Object.keys(rules).filter(Boolean);
  const configuredSet = new Set(configuredSubjects.map((s) => s.trim().toLowerCase()));
  const snap = exam?.optionalSnapshot;

  const participantIdsSet = new Set(
    students.map((s) => String(s.studentId || s.id || '').trim().toLowerCase()).filter(Boolean)
  );
  const validResults = (examResults || []).filter((r) => {
    if (!doesResultMatchExamScope(r, scope, participantIdsSet.size > 0 ? participantIdsSet : null, schoolId)) {
      return false;
    }
    if (configuredSet.size > 0) {
      return configuredSet.has(String(r.subject || '').trim().toLowerCase());
    }
    return true;
  });

  const resultsByStudent = new Map();
  validResults.forEach((r) => {
    const sId = String(r.studentId || '').trim().toLowerCase();
    if (!sId) return;
    if (!resultsByStudent.has(sId)) resultsByStudent.set(sId, []);
    resultsByStudent.get(sId).push(r);
  });

  const evaluated = students.map((stu) => {
    const sId = String(stu.studentId || stu.id || '').trim().toLowerCase();
    const stuResults = resultsByStudent.get(sId) || [];

    if (snap?.optionalSubjectEnabled) {
      const optDefsByName = new Map(
        (snap.optionalSubjects || []).map((o) => [String(o.subjectName || '').trim().toLowerCase(), o])
      );
      const compulsory = (snap.compulsorySubjects || []).filter(
        (c) => configuredSet.size === 0 || configuredSet.has(String(c || '').trim().toLowerCase())
      );
      const applicableOpt = (snap.optionalSubjects || [])
        .map((o) => o.subjectName)
        .filter((name) => {
          if (configuredSet.size > 0 && !configuredSet.has(String(name || '').trim().toLowerCase())) return false;
          const entry = snap.studentAssignments?.[stu.studentId];
          return entry && (entry.optionalSubjects || []).some((n) => n.toLowerCase() === String(name).toLowerCase());
        });
      const expectedList = Array.from(new Set([...compulsory, ...applicableOpt]));
      if (expectedList.length === 0) {
        return { ...stu, subjects: [], totalMarks: 0, averageMarks: 0, averageGpa: 0, isComplete: false, status: 'Pending' };
      }

      const enteredMap = new Map(stuResults.map((r) => [String(r.subject || '').trim().toLowerCase(), r]));
      const engineInputs = expectedList.map((subName) => {
        const key = String(subName).trim().toLowerCase();
        const optDef = optDefsByName.get(key);
        const entered = enteredMap.get(key);
        const rule = rules[subName] || (optDef ? {
          cqTotal: optDef.cqTotal,
          cqPass: optDef.cqPass,
          mcqTotal: optDef.mcqTotal,
          mcqPass: optDef.mcqPass,
          hasMcq: optDef.hasMcq,
          totalMarks: optDef.fullMarks,
          passMarks: optDef.passMarks,
        } : { totalMarks: 100, passMarks: 33 });
        const resolved = resolveRuleTotals(rule);
        if (!entered) {
          return {
            subject: subName,
            subjectType: optDef ? 'optional' : 'compulsory',
            resultStatus: 'Pending',
            marks: null,
            fullMarks: resolved.totalMarks,
            passMarks: resolved.passMarks,
          };
        }
        const isAbsent = Boolean(entered.isAbsent) || String(entered.resultStatus || entered.status || '').toLowerCase() === 'absent';
        return {
          subject: subName,
          subjectType: optDef ? 'optional' : 'compulsory',
          resultStatus: isAbsent ? 'Absent' : 'Entered',
          isAbsent,
          marks: entered.marks,
          cqMarks: entered.cqMarks,
          mcqMarks: entered.mcqMarks,
          cqPass: rule.cqPass,
          mcqPass: rule.mcqPass,
          hasCqMcq: resolved.hasCqMcq,
          hasMcq: resolved.hasMcq,
          fullMarks: resolved.totalMarks,
          passMarks: resolved.passMarks,
          credit: optDef?.credit ?? 1,
          weight: optDef?.weight ?? 1,
        };
      });

      const calc = calculateStudentResult({
        subjects: engineInputs,
        profile: snap.calculationSnapshot,
        gradeScale: snap.calculationSnapshot?.gradeScaleBands,
      });

      return {
        ...stu,
        subjects: engineInputs.filter((s) => s.resultStatus !== 'Pending'),
        totalMarks: calc.totalMarks,
        averageMarks: calc.includedSubjects.length > 0 ? Math.round((calc.totalMarks / calc.includedSubjects.length) * 10) / 10 : 0,
        averageGpa: calc.finalGpa,
        isComplete: calc.isComplete,
        status: calc.status,
      };
    }

    // Standard Bangladesh grading mode
    if (configuredSubjects.length === 0 && stuResults.length === 0) {
      return { ...stu, subjects: [], totalMarks: 0, averageMarks: 0, averageGpa: 0, isComplete: false, status: 'Pending' };
    }

    const enteredNames = new Set(stuResults.map((r) => String(r.subject || '').trim().toLowerCase()));
    const isComplete = configuredSubjects.length > 0
      ? configuredSubjects.every((sub) => enteredNames.has(sub.trim().toLowerCase()))
      : stuResults.length > 0;

    let totalMarks = 0;
    let totalGp = 0;
    let hasFail = false;

    const evaluatedSubjects = stuResults.map((r) => {
      const rule = rules[r.subject] || { totalMarks: 100, passMarks: 33 };
      const resolved = resolveRuleTotals(rule);
      const rawCq = r.cqMarks != null && r.cqMarks !== '' ? Number(r.cqMarks) : null;
      const rawMcq = r.mcqMarks != null && r.mcqMarks !== '' ? Number(r.mcqMarks) : null;
      const hasCqMcq = rawCq != null && Number.isFinite(rawCq);
      const marks = hasCqMcq ? rawCq + (Number.isFinite(rawMcq) ? rawMcq : 0) : Number(r.marks ?? 0);
      totalMarks += Number.isFinite(marks) ? marks : 0;

      const gradeInfo = hasCqMcq || resolved.hasCqMcq
        ? getDynamicGradeInfoWithComponents(hasCqMcq ? rawCq : marks, rawMcq ?? 0, rule)
        : getDynamicGradeInfo(marks, resolved.totalMarks, resolved.passMarks);

      if (gradeInfo.grade === 'F' || gradeInfo.status === 'Fail') hasFail = true;
      totalGp += gradeInfo.gradePoint;

      return {
        ...r,
        marks,
        grade: gradeInfo.grade,
        gradePoint: gradeInfo.gradePoint,
        status: gradeInfo.status,
        resultStatus: r.resultStatus || (r.isAbsent ? 'Absent' : gradeInfo.status),
      };
    });

    const avgMarks = evaluatedSubjects.length > 0 ? Math.round((totalMarks / evaluatedSubjects.length) * 10) / 10 : 0;
    const avgGpa = !isComplete ? 0 : (hasFail ? 0 : (evaluatedSubjects.length > 0 ? Math.round((totalGp / evaluatedSubjects.length) * 100) / 100 : 0));
    const status = !isComplete ? 'Pending' : (hasFail ? 'Fail' : 'Pass');

    return {
      ...stu,
      subjects: evaluatedSubjects,
      totalMarks,
      averageMarks: isComplete ? avgMarks : 0,
      averageGpa: avgGpa,
      isComplete,
      status,
    };
  });

  const stats = computeExamStatistics(evaluated);
  return {
    stats,
    evaluatedStudents: evaluated,
    validResultsCount: validResults.length,
  };
}

/**
 * Strips a removed subject cleanly from an Exam document (rules, order, IDs, optionalSnapshot)
 * and recalculates publishedSummary + marksheetVersion without altering unrelated subjects.
 */
export function stripSubjectFromExamObject({
  exam,
  subjectId,
  subjectName,
  classes = [],
  remainingResults = [],
  participants = [],
  actorName = 'Administrator',
  reason = 'Subject removed',
  now = new Date().toISOString(),
}) {
  if (!exam || typeof exam !== 'object') return exam;

  const targetSubjectId = String(subjectId || resolveSubjectId(subjectName)).trim().toLowerCase();

  // Filter subjectRules
  const nextRules = {};
  const removedRuleKeys = [];
  Object.entries(exam.subjectRules || {}).forEach(([subKey, rule]) => {
    if (doesSubjectMatch(subKey, targetSubjectId, subjectName)) {
      removedRuleKeys.push(subKey);
    } else {
      nextRules[subKey] = rule;
    }
  });

  // Filter subjectOrder if present
  const nextSubjectOrder = Array.isArray(exam.subjectOrder)
    ? exam.subjectOrder.filter((sub) => !doesSubjectMatch(sub, targetSubjectId, subjectName))
    : Object.keys(nextRules);

  const nextSubjectIds = Object.keys(nextRules).map((sub) => cleanSlug(sub, 'subject'));

  // Clean optionalSnapshot if enabled
  let nextSnapshot = exam.optionalSnapshot;
  if (nextSnapshot && typeof nextSnapshot === 'object' && nextSnapshot.optionalSubjectEnabled) {
    const nextCompulsory = (nextSnapshot.compulsorySubjects || []).filter(
      (sub) => !doesSubjectMatch(sub, targetSubjectId, subjectName)
    );
    const nextOptionalDefs = (nextSnapshot.optionalSubjects || []).filter(
      (opt) => !doesSubjectMatch(opt?.subjectId || opt?.subjectName, targetSubjectId, subjectName)
    );
    const nextStudentAssignments = {};
    const nextSubjectCounts = {};
    nextOptionalDefs.forEach((o) => {
      nextSubjectCounts[o.subjectName] = 0;
    });

    let unassignedCount = 0;
    Object.entries(nextSnapshot.studentAssignments || {}).forEach(([stuKey, entry]) => {
      const filteredSubs = (entry?.optionalSubjects || []).filter(
        (sub) => !doesSubjectMatch(sub, targetSubjectId, subjectName)
      );
      if (filteredSubs.length > 0) {
        nextStudentAssignments[stuKey] = {
          ...entry,
          optionalSubjects: filteredSubs,
        };
        filteredSubs.forEach((s) => {
          nextSubjectCounts[s] = (nextSubjectCounts[s] || 0) + 1;
        });
      } else {
        unassignedCount += 1;
      }
    });

    nextSnapshot = {
      ...nextSnapshot,
      snapshotVersion: (Number(nextSnapshot.snapshotVersion) || 1) + 1,
      compulsorySubjects: nextCompulsory,
      optionalSubjects: nextOptionalDefs,
      studentAssignments: nextStudentAssignments,
      subjectCounts: nextSubjectCounts,
      unassignedCount: (nextSnapshot.totalStudents || 0) - Object.keys(nextStudentAssignments).length || unassignedCount,
      auditHistory: [
        {
          action: 'subject_removed_from_snapshot',
          subjectId: targetSubjectId,
          subjectName: subjectName || removedRuleKeys[0] || targetSubjectId,
          timestamp: now,
          actor: actorName,
          reason,
        },
        ...(Array.isArray(nextSnapshot.auditHistory) ? nextSnapshot.auditHistory : []),
      ].slice(0, 50),
    };
  }

  const nextExam = {
    ...exam,
    subjectIds: nextSubjectIds,
    subjectOrder: nextSubjectOrder,
    subjectRules: nextRules,
    optionalSnapshot: nextSnapshot || { optionalSubjectEnabled: false },
    marksheetVersion: (Number(exam.marksheetVersion) || 1) + 1,
    pdfInvalidatedAt: now,
    updatedAt: now,
    updatedBy: actorName,
    auditHistory: [
      {
        action: 'subject_removed',
        subjectId: targetSubjectId,
        subjectName: subjectName || removedRuleKeys[0] || targetSubjectId,
        timestamp: now,
        actor: actorName,
        reason,
      },
      ...(Array.isArray(exam.auditHistory) ? exam.auditHistory : []),
    ].slice(0, 50),
  };

  // Recalculate published summary / exam summary if published or previously summarized
  if (nextExam.isPublished || nextExam.publishedSummary) {
    const evalRes = evaluateExamParticipantsSummary({
      exam: nextExam,
      classes,
      examResults: remainingResults,
      participants,
      schoolId: nextExam.schoolId,
    });
    const scope = resolveExamScope(nextExam, classes);
    nextExam.publishedSummary = {
      ...evalRes.stats,
      subjectCount: Object.keys(nextRules).length,
      examScope: scope.examScope,
      groupId: scope.groupId || null,
      groupName: scope.groupName || nextExam.targetGroup || '',
      recalculatedAt: now,
      publishedAt: nextExam.publishedAt || now,
      marksheetVersion: nextExam.marksheetVersion,
    };
  }

  return nextExam;
}

/**
 * Checks whether an exam belongs strictly to the target (schoolId, branchId, classId, groupId).
 */
export function isExamScopedToGroup({ exam, schoolId, branchId, classId, className = '', groupId, groupName = '', classes = [] }) {
  if (!exam || exam.status === 'deleted') return false;
  if (schoolId && exam.schoolId && exam.schoolId !== schoolId && exam.schoolId !== 'PROGGA_DEFAULT') return false;

  const scope = resolveExamScope(exam, classes);
  if (scope.examScope !== EXAM_SCOPES.GROUP) return false;

  const targetBranch = normalizeBranchId(branchId || className);
  if (targetBranch && scope.branchId && scope.branchId !== targetBranch) return false;

  const targetClassSlug = cleanSlug(classId || className, '');
  const examClassSlug = cleanSlug(scope.classId || scope.className || exam.classId || exam.targetClass, '');
  if (!targetClassSlug || !examClassSlug || targetClassSlug !== examClassSlug) return false;

  const targetGroupSlug = cleanSlug(groupId || groupName, '');
  const examGroupSlug = cleanSlug(scope.groupId || scope.groupName || exam.groupId || exam.targetGroup, '');
  if (!targetGroupSlug || !examGroupSlug) return false;

  return targetGroupSlug === examGroupSlug || cleanSlug(scope.groupName, '') === cleanSlug(groupName, '');
}

/**
 * Purges matching result entries and updates exam sessions in browser localStorage caches
 * so stale caches can never resurrect deleted subjects or marks.
 */
export function purgeSubjectCachesLocally({
  schoolId = '',
  affectedExamIds = [],
  targetSubjectId = '',
  targetSubjectName = '',
  updatedExamsById = new Map(),
  updatedGroupPayload = null,
}) {
  if (typeof window === 'undefined' || !window.localStorage) return;

  const examIdSet = new Set((affectedExamIds || []).map((id) => String(id).trim().toLowerCase()).filter(Boolean));
  const shouldKeepResult = (r) => {
    if (!r) return false;
    const rExam = String(r.examId || r.term || 'current').trim().toLowerCase();
    if (!examIdSet.has(rExam)) return true;
    return !doesSubjectMatch(r.subjectId || r.subject, targetSubjectId, targetSubjectName);
  };

  // 1. ScholasticBase results cache
  const resultKeys = [
    `scholasticbase_results_${schoolId || 'PROGGA_DEFAULT'}`,
    schoolId ? `progga_stored_results_${schoolId}` : 'progga_stored_results',
  ];
  resultKeys.forEach((key) => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          window.localStorage.setItem(key, JSON.stringify(parsed.filter(shouldKeepResult)));
        }
      }
    } catch {}
  });

  // 2. Student portal local results map
  try {
    const sidPrefix = schoolId && schoolId !== 'PROGGA_DEFAULT' && schoolId !== 'SCHOLASTICBASE_DEFAULT'
      ? `school_${schoolId}_schoolAppLocalResults`
      : 'schoolAppLocalResults';
    const rawStu = window.localStorage.getItem(sidPrefix);
    if (rawStu) {
      const map = JSON.parse(rawStu);
      if (map && typeof map === 'object') {
        Object.keys(map).forEach((uid) => {
          if (Array.isArray(map[uid])) {
            map[uid] = map[uid].filter(shouldKeepResult);
          }
        });
        window.localStorage.setItem(sidPrefix, JSON.stringify(map));
      }
    }
  } catch {}

  // 3. Exam sessions localStorage cache
  if (updatedExamsById.size > 0) {
    const examKey = schoolId ? `progga_exam_sessions_${schoolId}` : 'progga_exam_sessions';
    try {
      const rawExams = window.localStorage.getItem(examKey);
      if (rawExams) {
        const parsed = JSON.parse(rawExams);
        if (Array.isArray(parsed)) {
          const next = parsed.map((ex) => {
            const id = String(ex?.examId || ex?.id || ex?.key || '').trim();
            return updatedExamsById.get(id) || ex;
          });
          window.localStorage.setItem(examKey, JSON.stringify(next));
          window.dispatchEvent(new CustomEvent('schoolExamsUpdate', { detail: next }));
        }
      }
    } catch {}
  }

  // 4. Group subjects localStorage cache
  if (updatedGroupPayload) {
    try {
      const rawGrp = window.localStorage.getItem('teacherPanelGroupSubjects');
      if (rawGrp) {
        const parsed = JSON.parse(rawGrp);
        if (parsed && typeof parsed === 'object') {
          const { classIdx, classNum, groupName, subjects } = updatedGroupPayload;
          if (classNum != null && parsed[String(classNum)]) {
            parsed[String(classNum)][groupName] = subjects;
          }
          if (classIdx != null && parsed[String(classIdx)]) {
            parsed[String(classIdx)][groupName] = subjects;
          }
          window.localStorage.setItem('teacherPanelGroupSubjects', JSON.stringify(parsed));
        }
      }
    } catch {}
  }

  try {
    window.dispatchEvent(
      new CustomEvent('schoolResultsPurged', {
        detail: {
          schoolId,
          affectedExamIds: Array.from(examIdSet),
          subjectId: targetSubjectId,
          subjectName: targetSubjectName,
        },
      })
    );
  } catch {}
}

/**
 * Records an administrative audit event without retaining deleted student marks as active data.
 */
export async function recordSubjectAuditEvent(event, adapter = createDefaultCascadeAdapter()) {
  const schoolId = event?.schoolId || 'PROGGA_DEFAULT';
  const docId = getAuditDocId(schoolId);
  const now = new Date().toISOString();
  const entry = {
    id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    administratorId: event?.administratorId || 'admin',
    administratorName: event?.administratorName || 'Administrator',
    schoolId,
    branchId: event?.branchId || '',
    classId: event?.classId || '',
    groupId: event?.groupId || '',
    subjectId: event?.subjectId || '',
    subjectName: event?.subjectName || '',
    affectedExamIds: Array.isArray(event?.affectedExamIds) ? event.affectedExamIds : [],
    operationType: event?.operationType || 'SUBJECT_MUTATION',
    completionStatus: event?.completionStatus || 'completed',
    affectedResultCount: Number(event?.affectedResultCount || 0),
    affectedOptionalCount: Number(event?.affectedOptionalCount || 0),
    timestamp: event?.timestamp || now,
    details: event?.details || '',
  };

  try {
    const existing = await adapter.getSchoolDataDoc(docId, schoolId);
    const prevLogs = Array.isArray(existing?.logs) ? existing.logs : [];
    await adapter.saveSchoolDataDoc(
      docId,
      {
        schoolId,
        logs: [entry, ...prevLogs].slice(0, 250),
        updatedAt: now,
      },
      schoolId
    );
  } catch (err) {
    console.warn('[subjectCascadeService] Audit log write warning:', err);
  }
  return entry;
}

/**
 * Dry-run impact inspector prior to deleting a Subject from a Group.
 */
export async function previewGroupSubjectRemovalImpact(
  {
    schoolId = 'PROGGA_DEFAULT',
    branchId = '',
    classId = '',
    className = '',
    groupId = '',
    groupName = '',
    subjectId = '',
    subjectName = '',
    classes = [],
    optionalConfig = null,
  },
  adapter = createDefaultCascadeAdapter()
) {
  const resolvedClassObj = resolveClassRecord(classes, classId || className);
  const effectiveClassId = resolveClassId(resolvedClassObj || classId || className, classes);
  const effectiveClassName = String(className || resolvedClassObj?.className || '').trim();
  const effectiveBranchId = normalizeBranchId(branchId || resolvedClassObj || effectiveClassName);
  const grpInfo = resolveGroupInfo(resolvedClassObj, groupName, groupId);
  const effectiveGroupId = grpInfo.groupId || cleanSlug(groupName || groupId, 'group');
  const effectiveGroupName = grpInfo.groupName || groupName || effectiveGroupId;
  const targetSubjectId = String(subjectId || resolveSubjectId(subjectName)).trim().toLowerCase();

  const [allExams, loadedOptConfig] = await Promise.all([
    adapter.getExamsForSchool(schoolId),
    optionalConfig ? Promise.resolve(optionalConfig) : adapter.loadOptionalConfig(schoolId),
  ]);

  const affectedExams = (allExams || []).filter((exam) =>
    isExamScopedToGroup({
      exam,
      schoolId,
      branchId: effectiveBranchId,
      classId: effectiveClassId,
      className: effectiveClassName,
      groupId: effectiveGroupId,
      groupName: effectiveGroupName,
      classes,
    })
  );

  const affectedExamDetails = [];
  const affectedStudentIds = new Set();
  const affectedResultDocs = [];

  for (const exam of affectedExams) {
    const examId = String(exam.examId || exam.id || exam.key || '').trim();
    if (!examId) continue;

    const examResults = await adapter.queryResultsForExam(examId, schoolId);
    const scope = resolveExamScope(exam, classes);
    const matchingResults = (examResults || []).filter(
      (r) =>
        doesResultMatchExamScope(r, scope, null, schoolId) &&
        doesSubjectMatch(r.subjectId || r.subject, targetSubjectId, subjectName)
    );

    const hasInRules = Object.keys(exam.subjectRules || {}).some((s) =>
      doesSubjectMatch(s, targetSubjectId, subjectName)
    );
    const hasInSnapshot = Boolean(
      exam.optionalSnapshot?.optionalSubjectEnabled &&
        ((exam.optionalSnapshot.compulsorySubjects || []).some((s) =>
          doesSubjectMatch(s, targetSubjectId, subjectName)
        ) ||
          (exam.optionalSnapshot.optionalSubjects || []).some((o) =>
            doesSubjectMatch(o?.subjectId || o?.subjectName, targetSubjectId, subjectName)
          ))
    );

    if (hasInRules || hasInSnapshot || matchingResults.length > 0) {
      matchingResults.forEach((r) => {
        if (r.studentId) affectedStudentIds.add(String(r.studentId).trim().toLowerCase());
        affectedResultDocs.push({
          examId,
          docId: r._docId || r.id || r.key,
          studentId: r.studentId,
          subject: r.subject,
        });
      });

      affectedExamDetails.push({
        examId,
        examName: exam.name || exam.title || examId,
        isPublished: Boolean(exam.isPublished),
        marksCount: matchingResults.length,
        hasInRules,
        hasInSnapshot,
      });
    }
  }

  // Check optional subject allocations in this specific group
  let affectedOptionalAllocationsCount = 0;
  let configuredAsOptionalInGroup = false;
  if (loadedOptConfig && effectiveClassName) {
    const classKey = resolvedClassObj?.classId || resolvedClassObj?.className || effectiveClassName;
    const sessionId = loadedOptConfig.activeSession || DEFAULT_ACADEMIC_SESSION;
    const grpOptionalList = getGroupOptionalSubjects(loadedOptConfig, {
      branchKey: effectiveBranchId,
      classKey,
      groupName: effectiveGroupName,
      sessionId,
    });
    configuredAsOptionalInGroup = grpOptionalList.some((o) =>
      doesSubjectMatch(o?.subjectId || o?.subjectName, targetSubjectId, subjectName)
    );
    const allocs = getGroupAllocations(loadedOptConfig, {
      branchKey: effectiveBranchId,
      classKey,
      groupName: effectiveGroupName,
      sessionId,
    });
    Object.values(allocs || {}).forEach((entry) => {
      const hasMatch =
        (entry?.subjectIds || []).some((id) => doesSubjectMatch(id, targetSubjectId, subjectName)) ||
        (entry?.subjects || []).some((name) => doesSubjectMatch(name, targetSubjectId, subjectName));
      if (hasMatch) {
        affectedOptionalAllocationsCount += 1;
        if (entry?.studentId) affectedStudentIds.add(String(entry.studentId).trim().toLowerCase());
      }
    });
  }

  const publishedAffectedCount = affectedExamDetails.filter((e) => e.isPublished).length;

  return {
    schoolId,
    branchId: effectiveBranchId,
    classId: effectiveClassId,
    className: effectiveClassName,
    groupId: effectiveGroupId,
    groupName: effectiveGroupName,
    subjectId: targetSubjectId,
    subjectName: subjectName || targetSubjectId,
    affectedExams: affectedExamDetails,
    affectedExamCount: affectedExamDetails.length,
    affectedPublishedCount: publishedAffectedCount,
    affectedResultCount: affectedResultDocs.length,
    affectedResultDocs,
    affectedStudentsCount: affectedStudentIds.size,
    affectedOptionalAllocationsCount,
    configuredAsOptionalInGroup,
  };
}

/**
 * OPERATION B — Centralized, Safe, Idempotent, Resumable Group Subject Cascade Deletion Engine.
 */
export async function removeGroupSubjectAndRelatedData(
  {
    schoolId = 'PROGGA_DEFAULT',
    branchId = '',
    classId = '',
    className = '',
    classIdx = null,
    groupId = '',
    groupName = '',
    subjectId = '',
    subjectName = '',
    classes = [],
    optionalConfig = null,
    actorId = 'admin',
    actorName = 'Administrator',
    confirmed = false,
    operationId = null,
    onProgress = null,
  },
  adapter = createDefaultCascadeAdapter()
) {
  if (!confirmed) {
    throw new Error('Explicit administrator confirmation is required before deleting a Group Subject and its related data.');
  }

  const resolvedClassObj = resolveClassRecord(classes, classId || className);
  const effectiveClassId = resolveClassId(resolvedClassObj || classId || className, classes);
  const effectiveClassName = String(className || resolvedClassObj?.className || '').trim();
  const effectiveBranchId = normalizeBranchId(branchId || resolvedClassObj || effectiveClassName);
  const grpInfo = resolveGroupInfo(resolvedClassObj, groupName, groupId);
  const effectiveGroupId = grpInfo.groupId || cleanSlug(groupName || groupId, 'group');
  const effectiveGroupName = grpInfo.groupName || groupName || effectiveGroupId;
  const targetSubjectId = String(subjectId || resolveSubjectId(subjectName)).trim().toLowerCase();
  const targetSubjectName = String(subjectName || targetSubjectId).trim();

  if (!effectiveClassId || !effectiveGroupId || !targetSubjectId) {
    throw new Error('Scope validation failed: classId, groupId, and subjectId are strictly required.');
  }

  const lockKey = `${schoolId}::${effectiveBranchId}::${effectiveClassId}::${effectiveGroupId}::${targetSubjectId}`;
  if (activeCascadeLocks.has(lockKey)) {
    throw new Error(`Cascade deletion for "${targetSubjectName}" in ${effectiveGroupName} is already in progress.`);
  }

  const opId = operationId || `${effectiveClassId}-${effectiveGroupId}-${targetSubjectId}-${Date.now()}`;
  const checkpointDocId = getCascadeOpDocId(opId);
  activeCascadeLocks.set(lockKey, opId);

  const reportProgress = (step, message) => {
    if (typeof onProgress === 'function') {
      onProgress({ step, message, operationId: opId });
    }
  };

  const now = new Date().toISOString();
  const completedSteps = new Set();

  const saveCheckpoint = async (status, extra = {}) => {
    try {
      await adapter.saveSchoolDataDoc(
        checkpointDocId,
        {
          operationId: opId,
          status,
          schoolId,
          branchId: effectiveBranchId,
          classId: effectiveClassId,
          groupId: effectiveGroupId,
          subjectId: targetSubjectId,
          subjectName: targetSubjectName,
          completedSteps: Array.from(completedSteps),
          updatedAt: new Date().toISOString(),
          ...extra,
        },
        schoolId
      );
    } catch {}
  };

  try {
    reportProgress('inspecting', 'Validating scope and identifying affected exams & records...');
    await saveCheckpoint('in_progress', { startedAt: now });

    // 1. Identify all exams strictly scoped to this Group
    const allExams = await adapter.getExamsForSchool(schoolId);
    const groupExams = (allExams || []).filter((exam) =>
      isExamScopedToGroup({
        exam,
        schoolId,
        branchId: effectiveBranchId,
        classId: effectiveClassId,
        className: effectiveClassName,
        groupId: effectiveGroupId,
        groupName: effectiveGroupName,
        classes,
      })
    );

    const affectedExamIds = [];
    const updatedExamsById = new Map();
    let totalDeletedResults = 0;

    // 2. Delete affected marks & update each affected exam (order guarantees no orphaned marks remain if interrupted)
    reportProgress('deleting_results', 'Removing affected student marks and recalculating exam results...');
    for (const exam of groupExams) {
      const examId = String(exam.examId || exam.id || exam.key || '').trim();
      if (!examId) continue;

      const scope = resolveExamScope(exam, classes);
      const examResults = await adapter.queryResultsForExam(examId, schoolId);

      const toDeleteIds = [];
      const remainingResults = [];
      (examResults || []).forEach((r) => {
        const matchesExamScope = doesResultMatchExamScope(r, scope, null, schoolId);
        const matchesSub = doesSubjectMatch(r.subjectId || r.subject, targetSubjectId, targetSubjectName);
        if (matchesExamScope && matchesSub) {
          const docId = r._docId || r.id || r.key;
          if (docId) toDeleteIds.push(docId);
        } else {
          remainingResults.push(r);
        }
      });

      if (toDeleteIds.length > 0) {
        await adapter.deleteResultDocs(toDeleteIds, schoolId);
        totalDeletedResults += toDeleteIds.length;
      }

      const hasSubjectInExam =
        Object.keys(exam.subjectRules || {}).some((s) => doesSubjectMatch(s, targetSubjectId, targetSubjectName)) ||
        Boolean(
          exam.optionalSnapshot?.optionalSubjectEnabled &&
            ((exam.optionalSnapshot.compulsorySubjects || []).some((s) =>
              doesSubjectMatch(s, targetSubjectId, targetSubjectName)
            ) ||
              (exam.optionalSnapshot.optionalSubjects || []).some((o) =>
                doesSubjectMatch(o?.subjectId || o?.subjectName, targetSubjectId, targetSubjectName)
              ))
        ) ||
        toDeleteIds.length > 0;

      if (hasSubjectInExam) {
        affectedExamIds.push(examId);
        const examParticipants = (exam.isPublished || exam.publishedSummary) && typeof adapter.getExamParticipants === 'function'
          ? await adapter.getExamParticipants(examId, schoolId)
          : [];
        const updatedExam = stripSubjectFromExamObject({
          exam,
          subjectId: targetSubjectId,
          subjectName: targetSubjectName,
          classes,
          remainingResults,
          participants: examParticipants,
          actorName,
          reason: `Group Subject "${targetSubjectName}" deleted from ${effectiveGroupName}`,
          now,
        });
        await adapter.saveExam(updatedExam, schoolId);
        updatedExamsById.set(examId, updatedExam);
      }
    }
    completedSteps.add('results_and_exams');
    await saveCheckpoint('in_progress', { affectedExamIds, totalDeletedResults });

    // 3. Optional Subject Cleanup for ONLY this Group
    reportProgress('cleaning_optional', 'Cleaning optional subject assignments in this group...');
    let affectedOptionalCount = 0;
    const loadedOptConfig = optionalConfig || (await adapter.loadOptionalConfig(schoolId));
    if (loadedOptConfig && effectiveClassName) {
      const classKey = resolvedClassObj?.classId || resolvedClassObj?.className || effectiveClassName;
      const sessionId = loadedOptConfig.activeSession || DEFAULT_ACADEMIC_SESSION;
      const grpKey = buildGroupContextKey({
        branchKey: effectiveBranchId,
        classKey,
        groupName: effectiveGroupName,
        sessionId,
      });

      const prevGrpOpt = Array.isArray(loadedOptConfig.groupOptionalSubjects?.[grpKey])
        ? loadedOptConfig.groupOptionalSubjects[grpKey]
        : [];
      const nextGrpOpt = prevGrpOpt.filter(
        (o) => !doesSubjectMatch(o?.subjectId || o?.subjectName, targetSubjectId, targetSubjectName)
      );

      const prevAlloc = loadedOptConfig.studentAllocations?.[grpKey] || {};
      const nextAlloc = {};
      const historyAdds = [];

      Object.entries(prevAlloc).forEach(([stuKey, entry]) => {
        const prevSubs = Array.isArray(entry?.subjects) ? entry.subjects : [];
        const prevSubIds = Array.isArray(entry?.subjectIds) ? entry.subjectIds : [];
        const nextSubs = prevSubs.filter((s) => !doesSubjectMatch(s, targetSubjectId, targetSubjectName));
        const nextSubIds = prevSubIds.filter((id) => !doesSubjectMatch(id, targetSubjectId, targetSubjectName));

        if (nextSubs.length !== prevSubs.length || nextSubIds.length !== prevSubIds.length) {
          affectedOptionalCount += 1;
          historyAdds.push({
            id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            sessionId,
            branchKey: effectiveBranchId,
            classKey,
            groupName: effectiveGroupName,
            studentKey: stuKey,
            studentName: entry?.studentName || '',
            previousSubjects: prevSubs,
            newSubjects: nextSubs,
            changedBy: actorName,
            changedAt: now,
            reason: `Cascade cleanup: "${targetSubjectName}" removed from ${effectiveGroupName}`,
          });
        }
        if (nextSubs.length > 0) {
          nextAlloc[stuKey] = {
            ...entry,
            subjects: nextSubs,
            subjectIds: nextSubIds,
            updatedAt: now,
          };
        }
      });

      if (nextGrpOpt.length !== prevGrpOpt.length || affectedOptionalCount > 0) {
        const nextOptConfig = {
          ...loadedOptConfig,
          groupOptionalSubjects: {
            ...(loadedOptConfig.groupOptionalSubjects || {}),
            [grpKey]: nextGrpOpt,
          },
          studentAllocations: {
            ...(loadedOptConfig.studentAllocations || {}),
            [grpKey]: nextAlloc,
          },
          allocationHistory: [
            ...historyAdds,
            ...(Array.isArray(loadedOptConfig.allocationHistory) ? loadedOptConfig.allocationHistory : []),
          ].slice(0, 500),
        };
        await adapter.saveOptionalConfig(nextOptConfig, schoolId);
      }
    }
    completedSteps.add('optional_cleanup');
    await saveCheckpoint('in_progress', { affectedExamIds, totalDeletedResults, affectedOptionalCount });

    // 4. Update authoritative Group Subject Assignment in `groupSubjects` collection
    reportProgress('updating_group', 'Updating Group Subject Assignment...');
    const existingGroupDocs = await adapter.loadGroupSubjects(schoolId);
    const matchedGroupDoc = (Array.isArray(existingGroupDocs) ? existingGroupDocs : []).find((doc) => {
      if (!doc) return false;
      const docClassId = String(doc.classId ?? '').trim().toLowerCase();
      const docClassName = String(doc.className || '').trim().toLowerCase();
      const clsMatch =
        (docClassId && cleanSlug(docClassId, '') === cleanSlug(effectiveClassId, '')) ||
        (effectiveClassName && docClassName === effectiveClassName.toLowerCase()) ||
        (classIdx != null && doc.classIdx != null && Number(doc.classIdx) === Number(classIdx));
      if (!clsMatch) return false;
      const docGrpId = String(doc.groupId || cleanSlug(doc.groupName, '')).trim().toLowerCase();
      return docGrpId === cleanSlug(effectiveGroupId, '') || String(doc.groupName || '').trim().toLowerCase() === effectiveGroupName.toLowerCase();
    });

    const baseGroupSubjects = matchedGroupDoc
      ? extractActiveSubjectsFromGroupDoc(matchedGroupDoc)
      : normalizeSubjectNameList(resolvedClassObj?.groupSubjects?.[effectiveGroupName] || []);

    const remainingGroupSubjects = baseGroupSubjects.filter(
      (sub) => !doesSubjectMatch(sub, targetSubjectId, targetSubjectName)
    );

    const effectiveClassKeyForDoc = resolvedClassObj?.classId || matchedGroupDoc?.classId || resolvedClassObj?.classNum || classIdx || effectiveClassId;
    await adapter.saveGroupSubjects(
      {
        classId: effectiveClassKeyForDoc,
        className: effectiveClassName,
        classIdx: classIdx ?? matchedGroupDoc?.classIdx,
        groupId: effectiveGroupId,
        groupName: effectiveGroupName,
        branchId: effectiveBranchId,
        subjects: remainingGroupSubjects,
        existingAssignments: matchedGroupDoc?.assignments || [],
      },
      schoolId
    );
    completedSteps.add('group_subjects');

    // 5. Update central TeacherPanel document (`classes[].groupSubjects`, `examSessions`, `storedResults`)
    reportProgress('syncing_teacher_panel', 'Synchronizing central school records & caches...');
    const tpDoc = await adapter.getTeacherPanelDoc(schoolId);
    if (tpDoc) {
      const nextClasses = Array.isArray(tpDoc.classes)
        ? tpDoc.classes.map((cls, idx) => {
            const clsMatch =
              (cls?.classId && cleanSlug(cls.classId, '') === cleanSlug(effectiveClassId, '')) ||
              (effectiveClassName && String(cls?.className || '').trim().toLowerCase() === effectiveClassName.toLowerCase()) ||
              (classIdx != null && idx === Number(classIdx));
            if (!clsMatch) return cls;
            const prevGs = cls.groupSubjects || {};
            const nextGs = { ...prevGs };
            Object.keys(nextGs).forEach((k) => {
              if (cleanSlug(k, '') === cleanSlug(effectiveGroupName, '') || k === effectiveGroupId) {
                nextGs[k] = remainingGroupSubjects;
              }
            });
            if (!nextGs[effectiveGroupName]) nextGs[effectiveGroupName] = remainingGroupSubjects;
            return { ...cls, groupSubjects: nextGs };
          })
        : tpDoc.classes;

      const nextExamSessions = Array.isArray(tpDoc.examSessions)
        ? tpDoc.examSessions.map((ex) => {
            const id = String(ex?.examId || ex?.id || ex?.key || '').trim();
            return updatedExamsById.get(id) || ex;
          })
        : tpDoc.examSessions;

      const affectedExamIdSet = new Set(affectedExamIds.map((id) => id.toLowerCase()));
      const nextStoredResults = Array.isArray(tpDoc.storedResults)
        ? tpDoc.storedResults.filter((r) => {
            if (!r) return false;
            const rExam = String(r.examId || r.term || 'current').trim().toLowerCase();
            if (!affectedExamIdSet.has(rExam)) return true;
            return !doesSubjectMatch(r.subjectId || r.subject, targetSubjectId, targetSubjectName);
          })
        : tpDoc.storedResults;

      await adapter.saveTeacherPanelDoc(
        {
          ...(nextClasses ? { classes: nextClasses } : {}),
          ...(nextExamSessions ? { examSessions: nextExamSessions } : {}),
          ...(nextStoredResults ? { storedResults: nextStoredResults } : {}),
        },
        schoolId
      );
    }
    completedSteps.add('teacher_panel_sync');

    // 6. Purge local browser caches & invalidate Firebase read cache
    purgeSubjectCachesLocally({
      schoolId,
      affectedExamIds,
      targetSubjectId,
      targetSubjectName,
      updatedExamsById,
      updatedGroupPayload: {
        classIdx,
        classNum: resolvedClassObj?.classNum,
        groupName: effectiveGroupName,
        subjects: remainingGroupSubjects,
      },
    });
    adapter.invalidateCaches(schoolId);
    completedSteps.add('cache_invalidation');

    // 7. Record Administrative Audit Log
    const auditEvent = await recordSubjectAuditEvent(
      {
        administratorId: actorId,
        administratorName: actorName,
        schoolId,
        branchId: effectiveBranchId,
        classId: effectiveClassId,
        groupId: effectiveGroupId,
        subjectId: targetSubjectId,
        subjectName: targetSubjectName,
        affectedExamIds,
        operationType: 'GROUP_SUBJECT_CASCADE_DELETE',
        completionStatus: 'completed',
        affectedResultCount: totalDeletedResults,
        affectedOptionalCount,
        details: `Cascade deleted "${targetSubjectName}" from ${effectiveClassName} — ${effectiveGroupName}.`,
      },
      adapter
    );
    completedSteps.add('audit_log');

    await saveCheckpoint('completed', {
      affectedExamIds,
      totalDeletedResults,
      affectedOptionalCount,
      completedAt: new Date().toISOString(),
    });

    reportProgress('completed', 'Cleanup completed successfully.');

    return {
      success: true,
      operationId: opId,
      schoolId,
      branchId: effectiveBranchId,
      classId: effectiveClassId,
      groupId: effectiveGroupId,
      groupName: effectiveGroupName,
      subjectId: targetSubjectId,
      subjectName: targetSubjectName,
      remainingGroupSubjects,
      affectedExamIds,
      updatedExams: Array.from(updatedExamsById.values()),
      deletedResultsCount: totalDeletedResults,
      affectedOptionalCount,
      auditEvent,
    };
  } catch (err) {
    await saveCheckpoint('failed', {
      errorMessage: err?.message || 'Cascade deletion interrupted',
    });
    throw err;
  } finally {
    activeCascadeLocks.delete(lockKey);
  }
}

/**
 * OPERATION A — Remove a Subject from a SINGLE Examination ONLY.
 * Keeps the Group Subject Assignment and all other examinations completely untouched.
 */
export async function removeSubjectFromExamOnly(
  {
    schoolId = 'PROGGA_DEFAULT',
    exam,
    subjectId = '',
    subjectName = '',
    classes = [],
    actorId = 'admin',
    actorName = 'Administrator',
    deleteExistingMarks = true,
  },
  adapter = createDefaultCascadeAdapter()
) {
  if (!exam) throw new Error('Target examination is required.');
  const examId = String(exam.examId || exam.id || exam.key || '').trim();
  if (!examId) throw new Error('Valid examId is required.');

  const targetSubjectId = String(subjectId || resolveSubjectId(subjectName)).trim().toLowerCase();
  const targetSubjectName = String(subjectName || targetSubjectId).trim();
  const scope = resolveExamScope(exam, classes);
  const now = new Date().toISOString();

  const examResults = await adapter.queryResultsForExam(examId, schoolId);
  const toDeleteIds = [];
  const remainingResults = [];

  (examResults || []).forEach((r) => {
    const matchesScope = doesResultMatchExamScope(r, scope, null, schoolId);
    const matchesSub = doesSubjectMatch(r.subjectId || r.subject, targetSubjectId, targetSubjectName);
    if (deleteExistingMarks && matchesScope && matchesSub) {
      const docId = r._docId || r.id || r.key;
      if (docId) toDeleteIds.push(docId);
    } else if (!matchesSub) {
      remainingResults.push(r);
    }
  });

  if (toDeleteIds.length > 0) {
    await adapter.deleteResultDocs(toDeleteIds, schoolId);
  }

  const examParticipants = (exam.isPublished || exam.publishedSummary) && typeof adapter.getExamParticipants === 'function'
    ? await adapter.getExamParticipants(examId, schoolId)
    : [];

  const updatedExam = stripSubjectFromExamObject({
    exam,
    subjectId: targetSubjectId,
    subjectName: targetSubjectName,
    classes,
    remainingResults,
    participants: examParticipants,
    actorName,
    reason: `Removed "${targetSubjectName}" from exam "${exam.name || examId}" only`,
    now,
  });

  await adapter.saveExam(updatedExam, schoolId);

  const tpDoc = await adapter.getTeacherPanelDoc(schoolId);
  if (tpDoc) {
    const nextExamSessions = Array.isArray(tpDoc.examSessions)
      ? tpDoc.examSessions.map((ex) =>
          String(ex?.examId || ex?.id || ex?.key || '').trim() === examId ? updatedExam : ex
        )
      : tpDoc.examSessions;
    const nextStoredResults = Array.isArray(tpDoc.storedResults) && toDeleteIds.length > 0
      ? tpDoc.storedResults.filter((r) => {
          if (!r) return false;
          const rExam = String(r.examId || r.term || 'current').trim().toLowerCase();
          if (rExam !== examId.toLowerCase()) return true;
          return !doesSubjectMatch(r.subjectId || r.subject, targetSubjectId, targetSubjectName);
        })
      : tpDoc.storedResults;

    await adapter.saveTeacherPanelDoc(
      {
        ...(nextExamSessions ? { examSessions: nextExamSessions } : {}),
        ...(nextStoredResults ? { storedResults: nextStoredResults } : {}),
      },
      schoolId
    );
  }

  const updatedMap = new Map([[examId, updatedExam]]);
  purgeSubjectCachesLocally({
    schoolId,
    affectedExamIds: [examId],
    targetSubjectId,
    targetSubjectName,
    updatedExamsById: updatedMap,
  });
  adapter.invalidateCaches(schoolId);

  const auditEvent = await recordSubjectAuditEvent(
    {
      administratorId: actorId,
      administratorName: actorName,
      schoolId,
      branchId: scope.branchId,
      classId: scope.classId,
      groupId: scope.groupId || '',
      subjectId: targetSubjectId,
      subjectName: targetSubjectName,
      affectedExamIds: [examId],
      operationType: 'EXAM_SUBJECT_REMOVED',
      completionStatus: 'completed',
      affectedResultCount: toDeleteIds.length,
      details: `Removed "${targetSubjectName}" from exam "${exam.name || examId}" without modifying Group Subject Assignment.`,
    },
    adapter
  );

  return {
    success: true,
    updatedExam,
    deletedResultsCount: toDeleteIds.length,
    auditEvent,
  };
}

/**
 * Saves dynamic exam edits (added eligible Group subjects, removed subjects, rule/order updates),
 * cleaning up marks ONLY for removed subjects in THIS exam, preserving kept subjects' marks,
 * and recalculating published results & marksheet versions.
 */
export async function saveDynamicExamChanges(
  {
    schoolId = 'PROGGA_DEFAULT',
    existingExam = null,
    updatedExam,
    classes = [],
    groupSubjectsDocs = [],
    optionalConfig = null,
    removedSubjects = [],
    addedSubjects = [],
    participants = [],
    actorId = 'admin',
    actorName = 'Administrator',
  },
  adapter = createDefaultCascadeAdapter()
) {
  if (!updatedExam) throw new Error('Updated examination payload is required.');
  const now = new Date().toISOString();
  const examId = String(updatedExam.examId || updatedExam.id || updatedExam.key || '').trim();
  const scope = resolveExamScope(updatedExam, classes);
  const classObj = scope.classObj || resolveClassRecord(classes, updatedExam.classId || updatedExam.targetClass);

  // Enforce Single Source of Truth for newly added subjects (must be active in Group)
  if (Array.isArray(addedSubjects) && addedSubjects.length > 0 && scope.examScope === EXAM_SCOPES.GROUP) {
    const eligibility = getEligibleGroupSubjectsForExam({
      exam: updatedExam,
      classObj,
      groupSubjectsDocs,
      optionalConfig,
      schoolId,
    });
    const eligibleSlugSet = new Set(eligibility.allSubjects.map((s) => cleanSlug(s, '')));
    for (const added of addedSubjects) {
      if (!eligibleSlugSet.has(cleanSlug(added, ''))) {
        throw new Error(`Subject "${added}" is not an active subject assigned to ${scope.groupName}.`);
      }
    }
  }

  let totalDeletedResults = 0;
  let remainingResults = [];

  if (existingExam && examId) {
    const existingResults = await adapter.queryResultsForExam(examId, schoolId);
    const removedList = Array.isArray(removedSubjects) ? removedSubjects : [];

    if (removedList.length > 0) {
      const toDeleteIds = [];
      (existingResults || []).forEach((r) => {
        const matchesScope = doesResultMatchExamScope(r, scope, null, schoolId);
        const matchesRemoved = removedList.some((sub) =>
          doesSubjectMatch(r.subjectId || r.subject, resolveSubjectId(sub), sub)
        );
        if (matchesScope && matchesRemoved) {
          const docId = r._docId || r.id || r.key;
          if (docId) toDeleteIds.push(docId);
        } else {
          remainingResults.push(r);
        }
      });
      if (toDeleteIds.length > 0) {
        await adapter.deleteResultDocs(toDeleteIds, schoolId);
        totalDeletedResults = toDeleteIds.length;
      }
    } else {
      remainingResults = existingResults || [];
    }
  }

  const nextExam = {
    ...updatedExam,
    subjectOrder: Array.isArray(updatedExam.subjectOrder)
      ? updatedExam.subjectOrder
      : Object.keys(updatedExam.subjectRules || {}),
    subjectIds: Object.keys(updatedExam.subjectRules || {}).map((s) => cleanSlug(s, 'subject')),
    marksheetVersion: existingExam
      ? (Number(existingExam.marksheetVersion) || 1) + (removedSubjects.length > 0 || addedSubjects.length > 0 ? 1 : 0)
      : 1,
    ...(existingExam && (removedSubjects.length > 0 || addedSubjects.length > 0)
      ? { pdfInvalidatedAt: now }
      : {}),
    updatedAt: now,
    updatedBy: actorName,
  };

  if (nextExam.isPublished || nextExam.publishedSummary) {
    const effectiveParticipants = (Array.isArray(participants) && participants.length > 0)
      ? participants
      : (examId && typeof adapter.getExamParticipants === 'function'
          ? await adapter.getExamParticipants(examId, schoolId)
          : []);
    const evalRes = evaluateExamParticipantsSummary({
      exam: nextExam,
      classes,
      examResults: remainingResults,
      participants: effectiveParticipants,
      schoolId,
    });
    nextExam.publishedSummary = {
      ...evalRes.stats,
      subjectCount: Object.keys(nextExam.subjectRules || {}).length,
      examScope: scope.examScope,
      groupId: scope.groupId || null,
      groupName: scope.groupName || nextExam.targetGroup || '',
      recalculatedAt: now,
      publishedAt: nextExam.publishedAt || now,
      marksheetVersion: nextExam.marksheetVersion,
    };
  }

  await adapter.saveExam(nextExam, schoolId);
  if ((!existingExam || remainingResults.length === 0) && Array.isArray(participants) && participants.length > 0) {
    await adapter.enrollParticipants(nextExam, participants, schoolId);
  }

  // Sync TeacherPanel doc
  const tpDoc = await adapter.getTeacherPanelDoc(schoolId);
  if (tpDoc) {
    const prevSessions = Array.isArray(tpDoc.examSessions) ? tpDoc.examSessions : [];
    const existsInTp = prevSessions.some((ex) => String(ex?.examId || ex?.id || ex?.key || '').trim() === examId);
    const nextExamSessions = existsInTp
      ? prevSessions.map((ex) => (String(ex?.examId || ex?.id || ex?.key || '').trim() === examId ? nextExam : ex))
      : [...prevSessions, nextExam];

    const nextStoredResults = Array.isArray(tpDoc.storedResults) && removedSubjects.length > 0
      ? tpDoc.storedResults.filter((r) => {
          if (!r) return false;
          const rExam = String(r.examId || r.term || 'current').trim().toLowerCase();
          if (rExam !== examId.toLowerCase()) return true;
          return !removedSubjects.some((sub) => doesSubjectMatch(r.subjectId || r.subject, resolveSubjectId(sub), sub));
        })
      : tpDoc.storedResults;

    await adapter.saveTeacherPanelDoc(
      {
        examSessions: nextExamSessions,
        ...(nextStoredResults ? { storedResults: nextStoredResults } : {}),
      },
      schoolId
    );
  }

  // Clean removed subject caches locally
  removedSubjects.forEach((sub) => {
    purgeSubjectCachesLocally({
      schoolId,
      affectedExamIds: [examId],
      targetSubjectId: resolveSubjectId(sub),
      targetSubjectName: sub,
      updatedExamsById: new Map([[examId, nextExam]]),
    });
  });

  adapter.invalidateCaches(schoolId);

  if (existingExam && (removedSubjects.length > 0 || addedSubjects.length > 0 || nextExam.isPublished)) {
    await recordSubjectAuditEvent(
      {
        administratorId: actorId,
        administratorName: actorName,
        schoolId,
        branchId: scope.branchId,
        classId: scope.classId,
        groupId: scope.groupId || '',
        subjectId: [...addedSubjects, ...removedSubjects].map((s) => resolveSubjectId(s)).join(','),
        subjectName: [...addedSubjects.map((s) => `+${s}`), ...removedSubjects.map((s) => `-${s}`)].join(', '),
        affectedExamIds: [examId],
        operationType: nextExam.isPublished ? 'PUBLISHED_EXAM_EDITED' : 'EXAM_SUBJECTS_UPDATED',
        completionStatus: 'completed',
        affectedResultCount: totalDeletedResults,
        details: `Edited exam "${nextExam.name}": added [${addedSubjects.join(', ')}], removed [${removedSubjects.join(', ')}].`,
      },
      adapter
    );
  }

  return {
    success: true,
    exam: nextExam,
    deletedResultsCount: totalDeletedResults,
  };
}

/**
 * Phase 16: Non-destructive dry-run scanner for legacy data & migration safety.
 * Identifies orphaned exam subject references, missing subjectIds, or inconsistent group subjects
 * WITHOUT automatically deleting ambiguous historical data.
 */
export function dryRunRepairLegacySubjectReferences({
  schoolId = 'PROGGA_DEFAULT',
  classes = [],
  exams = [],
  groupSubjectsDocs = [],
  optionalConfig = null,
}) {
  const report = {
    schoolId,
    scannedAt: new Date().toISOString(),
    examsMissingSubjectIds: [],
    orphanedExamSubjects: [],
    duplicateGroupSubjects: [],
    ambiguousHistoricalExams: [],
    repairableExamPatches: [],
  };

  // 1. Check for duplicate subject names within a Group
  (groupSubjectsDocs || []).forEach((doc) => {
    const rawList = Array.isArray(doc?.subjects) ? doc.subjects : [];
    const seenSlugs = new Map();
    const dupes = [];
    rawList.forEach((s) => {
      const slug = cleanSlug(s, '');
      if (!slug) return;
      if (seenSlugs.has(slug)) {
        dupes.push({ original: seenSlugs.get(slug), duplicate: s });
      } else {
        seenSlugs.set(slug, s);
      }
    });
    if (dupes.length > 0) {
      report.duplicateGroupSubjects.push({
        docId: doc.id,
        className: doc.className,
        groupName: doc.groupName,
        duplicates: dupes,
      });
    }
  });

  // 2. Check Exams for missing subjectIds or subjects no longer in Group
  (exams || []).forEach((exam) => {
    if (!exam || exam.status === 'deleted') return;
    const examId = String(exam.examId || exam.id || exam.key || '').trim();
    const scope = resolveExamScope(exam, classes);
    if (!scope.isValid) {
      report.ambiguousHistoricalExams.push({
        examId,
        examName: exam.name || examId,
        reason: scope.configErrorMessage,
      });
      return;
    }

    const ruleKeys = Object.keys(exam.subjectRules || {});
    if (ruleKeys.length > 0 && (!Array.isArray(exam.subjectIds) || exam.subjectIds.length !== ruleKeys.length)) {
      report.examsMissingSubjectIds.push({
        examId,
        examName: exam.name || examId,
        expectedSubjectIds: ruleKeys.map((s) => cleanSlug(s, 'subject')),
      });
      report.repairableExamPatches.push({
        examId,
        patch: {
          subjectIds: ruleKeys.map((s) => cleanSlug(s, 'subject')),
          subjectOrder: Array.isArray(exam.subjectOrder) ? exam.subjectOrder : ruleKeys,
        },
      });
    }

    if (scope.examScope === EXAM_SCOPES.GROUP) {
      const eligibility = getEligibleGroupSubjectsForExam({
        exam,
        classObj: scope.classObj,
        groupSubjectsDocs,
        optionalConfig,
        schoolId,
      });
      if (eligibility.allSubjects.length > 0) {
        const eligibleSlugs = new Set(eligibility.allSubjects.map((s) => cleanSlug(s, '')));
        const orphaned = ruleKeys.filter((sub) => !eligibleSlugs.has(cleanSlug(sub, '')));
        if (orphaned.length > 0) {
          report.orphanedExamSubjects.push({
            examId,
            examName: exam.name || examId,
            groupName: scope.groupName,
            orphanedSubjects: orphaned,
          });
        }
      }
    }
  });

  return report;
}
