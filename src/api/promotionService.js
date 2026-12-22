/**
 * promotionService.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Safe Firebase/Firestore persistence layer for:
 *  - Administrator-configurable Class & Branch Progression Mappings
 *  - Post-Exam Promotion Execution (duplicate-guarded & batched)
 *  - Promotion History & Audit Log
 *  - Rollback / Reversal with concurrent-modification protection
 *
 * Uses existing `schoolData` collection docs (no Firestore rule changes needed):
 *  - `promotionConfig` / `promotionConfig_${schoolId}`
 *  - `promotionHistory` / `promotionHistory_${schoolId}`
 *
 * NEVER modifies historical `results` or `examParticipants` documents.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import {
  COLLECTIONS,
  getDocumentData,
  getTeacherPanelData,
  saveDocument,
  saveExamSession,
  saveTeacherPanelData,
  subscribeToDoc,
  withWriteMetadata,
} from './dataSchema.js';
import { saveBatchDocs } from './firebaseDb.js';
import {
  POST_EXAM_OPERATION_TYPES,
  POST_EXAM_STATUSES,
  applyClassPromotionToClasses,
  applyPostExamPlanToClasses,
  applyRollRearrangementToClasses,
  inferOperationType,
  normalizePostExamConfig,
  reversePostExamPlanOnClasses,
  validateDestinationGroupId,
} from '../utils/postExamPromotion.js';

const CONFIG_PREFIX = 'scholasticbase_promotion_config';
const HISTORY_PREFIX = 'scholasticbase_promotion_history';

const buildConfigDocId = (schoolId) => {
  const safeSid = String(schoolId || '').trim();
  if (!safeSid || safeSid === 'PROGGA_DEFAULT' || safeSid === 'SCHOLASTICBASE_DEFAULT') {
    return 'promotionConfig';
  }
  return `promotionConfig_${safeSid}`;
};

const buildHistoryDocId = (schoolId) => {
  const safeSid = String(schoolId || '').trim();
  if (!safeSid || safeSid === 'PROGGA_DEFAULT' || safeSid === 'SCHOLASTICBASE_DEFAULT') {
    return 'promotionHistory';
  }
  return `promotionHistory_${safeSid}`;
};

const readLocal = (key, fallback) => {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeLocal = (key, value) => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

export async function loadPromotionConfig(schoolId = 'PROGGA_DEFAULT') {
  const localKey = `${CONFIG_PREFIX}_${schoolId}`;
  const local = readLocal(localKey, { customMappings: {}, defaultTargetSession: '' });
  try {
    const remote = await getDocumentData({ collection: COLLECTIONS.schoolData, docId: buildConfigDocId(schoolId) });
    if (remote) {
      const merged = {
        customMappings: remote.customMappings || {},
        defaultTargetSession: remote.defaultTargetSession || '',
        updatedAt: remote.updatedAt || null,
      };
      writeLocal(localKey, merged);
      return merged;
    }
  } catch (err) {
    console.warn('[promotionService] Failed to load remote promotion config:', err);
  }
  return local;
}

export async function savePromotionConfig(config, schoolId = 'PROGGA_DEFAULT') {
  const localKey = `${CONFIG_PREFIX}_${schoolId}`;
  const payload = withWriteMetadata({
    customMappings: config?.customMappings || {},
    defaultTargetSession: config?.defaultTargetSession || '',
    schoolId,
  });
  writeLocal(localKey, payload);
  await saveDocument({ collection: COLLECTIONS.schoolData, docId: buildConfigDocId(schoolId) }, payload);
  return payload;
}

export async function loadPromotionHistory(schoolId = 'PROGGA_DEFAULT') {
  const localKey = `${HISTORY_PREFIX}_${schoolId}`;
  const local = readLocal(localKey, []);
  try {
    const remote = await getDocumentData({ collection: COLLECTIONS.schoolData, docId: buildHistoryDocId(schoolId) });
    if (remote && Array.isArray(remote.operations)) {
      writeLocal(localKey, remote.operations);
      return remote.operations;
    }
  } catch (err) {
    console.warn('[promotionService] Failed to load remote promotion history:', err);
  }
  return Array.isArray(local) ? local : [];
}

export async function savePromotionHistory(operations = [], schoolId = 'PROGGA_DEFAULT') {
  const localKey = `${HISTORY_PREFIX}_${schoolId}`;
  const trimmed = Array.isArray(operations) ? operations.slice(0, 100) : [];
  writeLocal(localKey, trimmed);
  await saveDocument(
    { collection: COLLECTIONS.schoolData, docId: buildHistoryDocId(schoolId) },
    withWriteMetadata({ operations: trimmed, schoolId })
  );
  return trimmed;
}

export function subscribeToPromotionHistory(callback, schoolId = 'PROGGA_DEFAULT') {
  return subscribeToDoc(
    COLLECTIONS.schoolData,
    buildHistoryDocId(schoolId),
    (data) => {
      if (typeof callback === 'function') {
        callback(Array.isArray(data?.operations) ? data.operations : []);
      }
    },
    () => {},
    2500,
    schoolId
  );
}

/**
 * Helper: persists updated teacherPanel classes & rosters WITHOUT overwriting existing teachers/routines/timeSlots.
 */
async function persistClassesToPanel({ nextClasses, teachers, teacherRoutines, timeSlots, schoolId }) {
  const existingPanel = await getTeacherPanelData(schoolId).catch(() => null);
  await saveTeacherPanelData(
    {
      ...(existingPanel || {}),
      classes: nextClasses,
      teachers: Array.isArray(teachers) && teachers.length > 0 ? teachers : (existingPanel?.teachers || []),
      teacherRoutines: teacherRoutines && Object.keys(teacherRoutines).length > 0 ? teacherRoutines : (existingPanel?.teacherRoutines || {}),
      timeSlots: Array.isArray(timeSlots) && timeSlots.length > 0 ? timeSlots : (existingPanel?.timeSlots || []),
    },
    schoolId
  );
}

/**
 * Helper: checks whether a specific operation type has already been completed for an exam.
 */
function findCompletedOperation(history = [], examId, operationType) {
  return history.find((op) => {
    if (op.examId !== examId) return false;
    if (op.status !== POST_EXAM_STATUSES.COMPLETED && op.status !== POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS) {
      return false;
    }
    const opType = inferOperationType(op);
    if (opType === operationType) return true;
    // A legacy COMBINED operation already ran both
    if (opType === POST_EXAM_OPERATION_TYPES.COMBINED) return true;
    return false;
  }) || null;
}

/**
 * Persists an exam's independent post-exam operation configuration (enabled flags,
 * roll pad width, eligibility mode, target session, roll strategy) without executing anything.
 */
export async function saveExamOperationConfig({ exam, patch = {}, schoolId = 'PROGGA_DEFAULT' }) {
  if (!exam) throw new Error('Examination is required.');
  const current = normalizePostExamConfig(exam);
  const nextRoll = {
    ...current.rollRearrangement,
    ...(patch.rollRearrangement || {}),
  };
  const nextClass = {
    ...current.classPromotion,
    ...(patch.classPromotion || {}),
  };
  const updatedExam = {
    ...exam,
    postExamActions: {
      ...(exam.postExamActions || {}),
      rankPromotionEnabled: nextRoll.enabled,
      classPromotionEnabled: nextClass.enabled,
      eligibilityMode: nextClass.eligibilityMode,
      targetSession: nextClass.targetSession,
      rollPadWidth: nextRoll.padWidth,
      rollRearrangement: nextRoll,
      classPromotion: nextClass,
    },
  };
  await saveExamSession(updatedExam, schoolId);
  return updatedExam;
}

/**
 * INDEPENDENT EXECUTION 1: Roll Rearrangement Only.
 *  - Guarded by operation type (does NOT block Class Promotion, and is NOT blocked by it).
 *  - Updates ONLY student roll numbers and roll-rearrangement metadata.
 *  - Preserves historical exam results and marksheets.
 */
export async function executeRollRearrangement({
  exam,
  preview,
  classes = [],
  teachers = [],
  teacherRoutines = {},
  timeSlots = [],
  schoolId = 'PROGGA_DEFAULT',
  actorId = 'admin',
  actorName = 'Administrator',
  allowReExecution = false,
}) {
  if (!exam || !preview) {
    throw new Error('Examination and preview data are required to execute Roll Rearrangement.');
  }
  if (!preview.isReadyToExecute) {
    throw new Error(preview.blockers?.[0] || 'Resolve all roll conflicts before executing Roll Rearrangement.');
  }

  const examId = String(exam.examId || exam.id || exam.key || '').trim();
  const existingHistory = await loadPromotionHistory(schoolId);

  if (!allowReExecution) {
    const alreadyDone = findCompletedOperation(existingHistory, examId, POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT);
    if (alreadyDone) {
      throw new Error(`Roll Rearrangement for "${preview.examName}" has already been executed (Operation ID: ${alreadyDone.operationId}). Reverse it first or confirm re-execution with a fresh preview.`);
    }
  }

  const timestamp = new Date().toISOString();
  const { nextClasses, studentUpdates, historyEntries, skipped } = applyRollRearrangementToClasses({
    classes,
    preview,
    actorId,
    actorName,
    timestamp,
  });

  const finalStatus = skipped.length > 0 && studentUpdates.length === 0
    ? POST_EXAM_STATUSES.FAILED
    : skipped.length > 0
      ? POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS
      : POST_EXAM_STATUSES.COMPLETED;

  const operationRecord = {
    operationId: preview.operationId,
    operationType: POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT,
    examId,
    examName: preview.examName,
    sourceSession: preview.sourceSession,
    targetSession: preview.sourceSession,
    actionTypes: {
      rankPromotionEnabled: true,
      classPromotionEnabled: false,
    },
    configurationSnapshot: {
      padWidth: preview.padWidth,
      autoResolveConflicts: preview.autoResolveConflicts,
      hasDeferredMoves: Boolean(preview.hasDeferredMoves),
    },
    sourceBranchId: preview.sourceBranchId,
    sourceClassName: preview.sourceClassName,
    summary: {
      ...preview.summary,
      appliedCount: studentUpdates.length,
      skippedCount: skipped.length,
    },
    entries: historyEntries,
    skipped,
    status: finalStatus,
    initiatedBy: actorName,
    initiatedById: actorId,
    timestamp,
    reversedAt: null,
    reversedBy: null,
  };

  const currentCfg = normalizePostExamConfig(exam);
  const updatedExam = {
    ...exam,
    postExamActions: {
      ...(exam.postExamActions || {}),
      rankPromotionEnabled: true,
      classPromotionEnabled: currentCfg.classPromotionEnabled,
      rollPadWidth: preview.padWidth,
      rollRearrangement: {
        ...currentCfg.rollRearrangement,
        enabled: true,
        status: finalStatus,
        padWidth: preview.padWidth,
        autoResolveConflicts: Boolean(preview.autoResolveConflicts),
        lastOperationId: preview.operationId,
        executedAt: timestamp,
        executedBy: actorName,
        lastSummary: operationRecord.summary,
      },
      classPromotion: currentCfg.classPromotion,
      // Keep top-level status reflective for legacy badges
      status: finalStatus,
      lastOperationId: preview.operationId,
      executedAt: timestamp,
      executedBy: actorName,
      lastSummary: operationRecord.summary,
    },
  };

  if (studentUpdates.length > 0) {
    const batchItems = studentUpdates.map((stu) => ({
      docId: String(stu.studentId || stu.id),
      data: { ...stu, schoolId },
    }));
    await saveBatchDocs(COLLECTIONS.students, batchItems, schoolId);
  }

  await persistClassesToPanel({ nextClasses, teachers, teacherRoutines, timeSlots, schoolId });
  await saveExamSession(updatedExam, schoolId);

  const nextHistory = [operationRecord, ...existingHistory].slice(0, 100);
  await savePromotionHistory(nextHistory, schoolId);

  return {
    operation: operationRecord,
    exam: updatedExam,
    classes: nextClasses,
    history: nextHistory,
  };
}

/**
 * INDEPENDENT EXECUTION 2: Class Promotion Only.
 *  - Guarded by operation type (does NOT block Roll Rearrangement, and is NOT blocked by it).
 *  - Moves eligible students to destination class/branch/session (or marks graduating).
 *  - Preserves historical exam results and marksheets.
 */
export async function executeClassPromotion({
  exam,
  preview,
  classes = [],
  teachers = [],
  teacherRoutines = {},
  timeSlots = [],
  schoolId = 'PROGGA_DEFAULT',
  actorId = 'admin',
  actorName = 'Administrator',
  allowReExecution = false,
}) {
  if (!exam || !preview) {
    throw new Error('Examination and preview data are required to execute Class Promotion.');
  }
  if (!preview.isReadyToExecute) {
    throw new Error(preview.blockers?.[0] || 'Resolve all destination mapping and conflict issues before executing Class Promotion.');
  }

  // Independent service-level validation of destination class & group relationships
  if (preview.targetRule && !preview.targetRule.isGraduating) {
    const tBranch = preview.targetRule.targetBranchId;
    const tClass = preview.targetRule.targetClassName;
    const promotedRows = (preview.rows || []).filter((r) => r.eligibleForPromotion && !r.isGraduating);
    for (const row of promotedRows) {
      const check = validateDestinationGroupId(classes, tBranch, tClass, row.newGroupId);
      if (!check.valid) {
        throw new Error(`Invalid destination group for ${row.studentName}: ${check.reason}`);
      }
    }
  }

  const examId = String(exam.examId || exam.id || exam.key || '').trim();
  const existingHistory = await loadPromotionHistory(schoolId);

  if (!allowReExecution) {
    const alreadyDone = findCompletedOperation(existingHistory, examId, POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION);
    if (alreadyDone) {
      throw new Error(`Class Promotion for "${preview.examName}" has already been executed (Operation ID: ${alreadyDone.operationId}). Reverse it first or confirm re-execution with a fresh preview.`);
    }
  }

  const timestamp = new Date().toISOString();
  const { nextClasses, studentUpdates, historyEntries, skipped } = applyClassPromotionToClasses({
    classes,
    preview,
    actorId,
    actorName,
    timestamp,
  });

  const finalStatus = skipped.length > 0 && studentUpdates.length === 0
    ? POST_EXAM_STATUSES.FAILED
    : skipped.length > 0
      ? POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS
      : POST_EXAM_STATUSES.COMPLETED;

  const operationRecord = {
    operationId: preview.operationId,
    operationType: POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION,
    examId,
    examName: preview.examName,
    sourceSession: preview.sourceSession,
    targetSession: preview.targetSession,
    actionTypes: {
      rankPromotionEnabled: false,
      classPromotionEnabled: true,
    },
    configurationSnapshot: {
      eligibilityMode: preview.eligibilityMode,
      rollStrategy: preview.rollStrategy,
      autoResolveConflicts: Boolean(preview.autoResolveConflicts),
      targetBranchId: preview.targetRule?.targetBranchId || preview.sourceBranchId,
      targetClassId: preview.targetRule?.isGraduating ? null : (preview.targetRule?.targetClassId || null),
      targetClassName: preview.targetRule?.isGraduating ? 'Graduated' : (preview.targetRule?.targetClassName || preview.sourceClassName),
      groupAssignmentMode: preview.groupAssignmentMode || 'single',
      targetGroupId: preview.targetGroupId || '',
      targetGroupName: preview.targetGroupName || '',
      groupMappings: preview.groupMappings || {},
      studentGroupOverrides: preview.studentGroupOverrides || {},
    },
    eligibilityMode: preview.eligibilityMode,
    sourceBranchId: preview.sourceBranchId,
    sourceClassId: preview.sourceClassId || null,
    sourceClassName: preview.sourceClassName,
    targetBranchId: preview.targetRule?.targetBranchId || preview.sourceBranchId,
    targetClassId: preview.targetRule?.isGraduating ? null : (preview.targetRule?.targetClassId || null),
    targetClassName: preview.targetRule?.isGraduating ? 'Graduated' : (preview.targetRule?.targetClassName || preview.sourceClassName),
    groupAssignmentMode: preview.groupAssignmentMode || 'single',
    targetGroupId: preview.targetGroupId || '',
    targetGroupName: preview.targetGroupName || '',
    summary: {
      ...preview.summary,
      appliedCount: studentUpdates.length,
      skippedCount: skipped.length,
    },
    entries: historyEntries,
    skipped,
    status: finalStatus,
    initiatedBy: actorName,
    initiatedById: actorId,
    timestamp,
    reversedAt: null,
    reversedBy: null,
  };

  const currentCfg = normalizePostExamConfig(exam);
  const updatedExam = {
    ...exam,
    postExamActions: {
      ...(exam.postExamActions || {}),
      rankPromotionEnabled: currentCfg.rankPromotionEnabled,
      classPromotionEnabled: true,
      eligibilityMode: preview.eligibilityMode,
      targetSession: preview.targetSession,
      rollRearrangement: currentCfg.rollRearrangement,
      classPromotion: {
        ...currentCfg.classPromotion,
        enabled: true,
        status: finalStatus,
        eligibilityMode: preview.eligibilityMode,
        targetSession: preview.targetSession,
        rollStrategy: preview.rollStrategy,
        groupAssignmentMode: preview.groupAssignmentMode || 'single',
        targetGroupId: preview.targetGroupId || '',
        groupMappings: preview.groupMappings || {},
        studentGroupOverrides: preview.studentGroupOverrides || {},
        autoResolveConflicts: Boolean(preview.autoResolveConflicts),
        lastOperationId: preview.operationId,
        executedAt: timestamp,
        executedBy: actorName,
        lastSummary: operationRecord.summary,
      },
      status: finalStatus,
      lastOperationId: preview.operationId,
      executedAt: timestamp,
      executedBy: actorName,
      lastSummary: operationRecord.summary,
    },
  };

  if (studentUpdates.length > 0) {
    const batchItems = studentUpdates.map((stu) => ({
      docId: String(stu.studentId || stu.id),
      data: { ...stu, schoolId },
    }));
    await saveBatchDocs(COLLECTIONS.students, batchItems, schoolId);
  }

  await persistClassesToPanel({ nextClasses, teachers, teacherRoutines, timeSlots, schoolId });
  await saveExamSession(updatedExam, schoolId);

  const nextHistory = [operationRecord, ...existingHistory].slice(0, 100);
  await savePromotionHistory(nextHistory, schoolId);

  return {
    operation: operationRecord,
    exam: updatedExam,
    classes: nextClasses,
    history: nextHistory,
  };
}

/**
 * Executes a confirmed Post-Exam Promotion operation safely (legacy combined entry point).
 * Preserved for backward compatibility.
 */
export async function executePostExamPromotion({
  exam,
  preview,
  classes = [],
  teachers = [],
  teacherRoutines = {},
  timeSlots = [],
  schoolId = 'PROGGA_DEFAULT',
  actorId = 'admin',
  actorName = 'Administrator',
}) {
  if (!exam || !preview) {
    throw new Error('Examination and preview data are required to execute promotion.');
  }
  if (!preview.isReadyToExecute) {
    throw new Error(preview.blockers?.[0] || 'Resolve all blockers and roll conflicts before confirming.');
  }

  const examId = String(exam.examId || exam.id || exam.key || '').trim();
  const existingHistory = await loadPromotionHistory(schoolId);

  // Duplicate execution guard
  const alreadyCompleted = existingHistory.find(
    (op) => op.examId === examId && (op.status === POST_EXAM_STATUSES.COMPLETED || op.status === POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS)
  );
  if (alreadyCompleted) {
    throw new Error(`Post-exam actions for "${preview.examName}" have already been completed (Operation ID: ${alreadyCompleted.operationId}). Reverse the previous operation before running again.`);
  }

  const timestamp = new Date().toISOString();
  const { nextClasses, studentUpdates, historyEntries, skipped } = applyPostExamPlanToClasses({
    classes,
    preview,
    actorId,
    actorName,
    timestamp,
  });

  const finalStatus = skipped.length > 0
    ? POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS
    : POST_EXAM_STATUSES.COMPLETED;

  const operationRecord = {
    operationId: preview.operationId,
    operationType: inferOperationType({
      actionTypes: {
        rankPromotionEnabled: preview.rankPromotionEnabled,
        classPromotionEnabled: preview.classPromotionEnabled,
      },
    }),
    examId,
    examName: preview.examName,
    sourceSession: preview.sourceSession,
    targetSession: preview.targetSession,
    actionTypes: {
      rankPromotionEnabled: preview.rankPromotionEnabled,
      classPromotionEnabled: preview.classPromotionEnabled,
    },
    eligibilityMode: preview.eligibilityMode,
    sourceBranchId: preview.sourceBranchId,
    sourceClassName: preview.sourceClassName,
    targetBranchId: preview.targetRule?.targetBranchId || preview.sourceBranchId,
    targetClassName: preview.targetRule?.isGraduating ? 'Graduated' : (preview.targetRule?.targetClassName || preview.sourceClassName),
    summary: {
      ...preview.summary,
      appliedCount: studentUpdates.length,
      skippedCount: skipped.length,
    },
    entries: historyEntries,
    skipped,
    status: finalStatus,
    initiatedBy: actorName,
    initiatedById: actorId,
    timestamp,
    reversedAt: null,
    reversedBy: null,
  };

  // Mark exam as processing first so concurrent tabs detect in-flight operation
  const updatedExam = {
    ...exam,
    postExamActions: {
      ...(exam.postExamActions || {}),
      rankPromotionEnabled: preview.rankPromotionEnabled,
      classPromotionEnabled: preview.classPromotionEnabled,
      eligibilityMode: preview.eligibilityMode,
      targetSession: preview.targetSession,
      status: finalStatus,
      lastOperationId: preview.operationId,
      executedAt: timestamp,
      executedBy: actorName,
      lastSummary: operationRecord.summary,
    },
  };

  // 1. Batch update individual student profile docs (chunks of 450 inside saveBatchDocs)
  if (studentUpdates.length > 0) {
    const batchItems = studentUpdates.map((stu) => ({
      docId: String(stu.studentId || stu.id),
      data: { ...stu, schoolId },
    }));
    await saveBatchDocs(COLLECTIONS.students, batchItems, schoolId);
  }

  // 2. Persist updated teacherPanel classes & rosters
  await persistClassesToPanel({ nextClasses, teachers, teacherRoutines, timeSlots, schoolId });

  // 3. Persist updated exam metadata (historical results & examParticipants remain untouched!)
  await saveExamSession(updatedExam, schoolId);

  // 4. Record audit history
  const nextHistory = [operationRecord, ...existingHistory].slice(0, 100);
  await savePromotionHistory(nextHistory, schoolId);

  return {
    operation: operationRecord,
    exam: updatedExam,
    classes: nextClasses,
    history: nextHistory,
  };
}

/**
 * Safely reverses a previously completed promotion operation.
 * Validates that affected students have not been modified by a newer operation.
 * Never deletes published exam results or marksheets.
 */
export async function rollbackPostExamPromotion({
  operationId,
  exam,
  classes = [],
  teachers = [],
  teacherRoutines = {},
  timeSlots = [],
  schoolId = 'PROGGA_DEFAULT',
  actorName = 'Administrator',
}) {
  const existingHistory = await loadPromotionHistory(schoolId);
  const operation = existingHistory.find((op) => op.operationId === operationId);
  if (!operation) {
    throw new Error(`Promotion operation "${operationId}" was not found in history.`);
  }
  if (operation.status === POST_EXAM_STATUSES.REVERSED) {
    throw new Error(`Operation "${operationId}" has already been reversed.`);
  }

  const timestamp = new Date().toISOString();
  const { nextClasses, restored, conflicts } = reversePostExamPlanOnClasses({
    classes,
    operation,
    actorName,
    timestamp,
  });

  if (restored.length === 0 && conflicts.length > 0) {
    throw new Error(`Cannot reverse operation: ${conflicts[0].reason}`);
  }

  if (restored.length > 0) {
    const batchItems = restored.map((stu) => ({
      docId: String(stu.studentId || stu.id),
      data: { ...stu, schoolId },
    }));
    await saveBatchDocs(COLLECTIONS.students, batchItems, schoolId);
  }

  // Persist updated teacherPanel classes & rosters WITHOUT overwriting existing teachers/routines/timeSlots
  const existingPanel = await getTeacherPanelData(schoolId).catch(() => null);
  await saveTeacherPanelData(
    {
      ...(existingPanel || {}),
      classes: nextClasses,
      teachers: Array.isArray(teachers) && teachers.length > 0 ? teachers : (existingPanel?.teachers || []),
      teacherRoutines: teacherRoutines && Object.keys(teacherRoutines).length > 0 ? teacherRoutines : (existingPanel?.teacherRoutines || {}),
      timeSlots: Array.isArray(timeSlots) && timeSlots.length > 0 ? timeSlots : (existingPanel?.timeSlots || []),
    },
    schoolId
  );

  const updatedHistory = existingHistory.map((op) =>
    op.operationId === operationId
      ? {
          ...op,
          status: POST_EXAM_STATUSES.REVERSED,
          reversedAt: timestamp,
          reversedBy: actorName,
          rollbackRestoredCount: restored.length,
          rollbackConflicts: conflicts,
        }
      : op
  );
  await savePromotionHistory(updatedHistory, schoolId);

  const opType = inferOperationType(operation);
  const currentCfg = exam ? normalizePostExamConfig(exam) : null;
  const updatedExam = exam
    ? {
        ...exam,
        postExamActions: {
          ...(exam.postExamActions || {}),
          rollRearrangement: opType === POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT
            ? {
                ...(currentCfg?.rollRearrangement || {}),
                status: POST_EXAM_STATUSES.REVERSED,
                reversedAt: timestamp,
                reversedBy: actorName,
              }
            : (currentCfg?.rollRearrangement || exam.postExamActions?.rollRearrangement),
          classPromotion: opType === POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION
            ? {
                ...(currentCfg?.classPromotion || {}),
                status: POST_EXAM_STATUSES.REVERSED,
                reversedAt: timestamp,
                reversedBy: actorName,
              }
            : (currentCfg?.classPromotion || exam.postExamActions?.classPromotion),
          ...(opType === POST_EXAM_OPERATION_TYPES.COMBINED
            ? {
                status: POST_EXAM_STATUSES.REVERSED,
                reversedAt: timestamp,
                reversedBy: actorName,
              }
            : {
                reversedAt: timestamp,
                reversedBy: actorName,
              }),
        },
      }
    : null;

  if (updatedExam) {
    await saveExamSession(updatedExam, schoolId);
  }

  return {
    restoredCount: restored.length,
    conflicts,
    classes: nextClasses,
    exam: updatedExam,
    history: updatedHistory,
  };
}
