/**
 * postExamPromotion.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure domain engine for Exam-Based Rank Roll Reassignment and
 * Automatic Class / Branch Promotion in ScholasticBase.
 *
 * Architectural Guarantees:
 *  - Uses the authoritative `position` (rank) already computed by ExamResultView.
 *    Does NOT invent a separate ranking algorithm.
 *  - Supports Rank-Based Roll Promotion and Class/Branch Promotion completely
 *    independently (all 4 combinations: ON/ON, ON/OFF, OFF/ON, OFF/OFF).
 *  - Never hardcodes branch or class progressions; derives defaults dynamically
 *    from the school's actual configured classes and accepts admin overrides.
 *  - Guarantees unique sequential roll numbers even on tied ranks using stable
 *    deterministic tie-breakers (rank -> existing roll -> stable studentId).
 *  - Never mutates historical examination results, marksheets, or participants.
 *  - Never deletes student accounts or graduating students.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import {
  getBranchKeyByClass,
  getClassSortIndex,
  getResolvedBranches,
  isSameClass,
  sortClasses,
} from './schoolResolver.js';
import { cleanSlug, extractGroupLabel, getClassGroupsWithIds, isStudentActive, normalizeBranchId, resolveStudentId } from './examScope.js';

export const POST_EXAM_OPERATION_TYPES = Object.freeze({
  ROLL_REARRANGEMENT: 'ROLL_REARRANGEMENT',
  CLASS_PROMOTION: 'CLASS_PROMOTION',
  COMBINED: 'COMBINED',
});

export function inferOperationType(operation) {
  if (!operation || typeof operation !== 'object') return POST_EXAM_OPERATION_TYPES.COMBINED;
  if (
    operation.operationType === POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT ||
    operation.operationType === POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION ||
    operation.operationType === POST_EXAM_OPERATION_TYPES.COMBINED
  ) {
    return operation.operationType;
  }
  const rankOn = Boolean(operation?.actionTypes?.rankPromotionEnabled);
  const classOn = Boolean(operation?.actionTypes?.classPromotionEnabled);
  if (rankOn && !classOn) return POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT;
  if (!rankOn && classOn) return POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION;
  return POST_EXAM_OPERATION_TYPES.COMBINED;
}

export const POST_EXAM_STATUSES = Object.freeze({
  NOT_CONFIGURED: 'not_configured',
  PENDING_RESULTS: 'pending_results',
  PARTIAL_RESULTS_PENDING: 'partial_results_pending',
  RESULTS_READY: 'results_ready',
  CONFLICTS_DETECTED: 'conflicts_detected',
  MAPPING_REQUIRED: 'mapping_required',
  GROUP_MAPPING_REQUIRED: 'group_mapping_required',
  READY_FOR_REVIEW: 'ready_for_review',
  AWAITING_CONFIRMATION: 'awaiting_confirmation',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  COMPLETED_WITH_EXCEPTIONS: 'completed_with_exceptions',
  FAILED: 'failed',
  REVERSED: 'reversed',
});

export const POST_EXAM_STATUS_META = Object.freeze({
  [POST_EXAM_STATUSES.NOT_CONFIGURED]: { label: 'Not Configured', bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' },
  [POST_EXAM_STATUSES.PENDING_RESULTS]: { label: 'Pending Results', bg: '#fef3c7', color: '#92400e', border: '#fcd34d' },
  [POST_EXAM_STATUSES.PARTIAL_RESULTS_PENDING]: { label: 'Partial Results Pending', bg: '#fef3c7', color: '#92400e', border: '#fcd34d' },
  [POST_EXAM_STATUSES.RESULTS_READY]: { label: 'Final Results Ready', bg: '#dcfce7', color: '#166534', border: '#86efac' },
  [POST_EXAM_STATUSES.CONFLICTS_DETECTED]: { label: 'Roll Conflicts Detected', bg: '#fff7ed', color: '#9a3412', border: '#fdba74' },
  [POST_EXAM_STATUSES.MAPPING_REQUIRED]: { label: 'Configuration Required', bg: '#fef2f2', color: '#991b1b', border: '#fca5a5' },
  [POST_EXAM_STATUSES.GROUP_MAPPING_REQUIRED]: { label: 'Group Mapping Required', bg: '#fef2f2', color: '#991b1b', border: '#fca5a5' },
  [POST_EXAM_STATUSES.READY_FOR_REVIEW]: { label: 'Ready for Review', bg: '#dbeafe', color: '#1e40af', border: '#93c5fd' },
  [POST_EXAM_STATUSES.AWAITING_CONFIRMATION]: { label: 'Awaiting Confirmation', bg: '#ede9fe', color: '#5b21b6', border: '#c4b5fd' },
  [POST_EXAM_STATUSES.PROCESSING]: { label: 'Processing', bg: '#e0f2fe', color: '#0369a1', border: '#7dd3fc' },
  [POST_EXAM_STATUSES.COMPLETED]: { label: 'Completed', bg: '#dcfce7', color: '#166534', border: '#86efac' },
  [POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS]: { label: 'Completed with Exceptions', bg: '#ffedd5', color: '#9a3412', border: '#fdba74' },
  [POST_EXAM_STATUSES.FAILED]: { label: 'Failed', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
  [POST_EXAM_STATUSES.REVERSED]: { label: 'Reversed', bg: '#f3e8ff', color: '#6b21a8', border: '#d8b4fe' },
});

export const PROMOTION_ELIGIBILITY_MODES = Object.freeze({
  PASSED_ONLY: 'passed_only',
  ALL_ENROLLED: 'all_enrolled',
  MANUAL: 'manual',
});

export const PROMOTION_ROLL_STRATEGIES = Object.freeze({
  KEEP_EXISTING: 'keep_existing',
  SEQUENTIAL: 'sequential',
});

export const GROUP_ASSIGNMENT_MODES = Object.freeze({
  SINGLE: 'single',
  MAP_BY_SOURCE: 'map_by_source',
});

export const NO_GROUP_VALUE = '__NO_GROUP__';

export const BRANCH_ORDER = ['primary', 'secondary', 'college'];

/**
 * Normalizes a numeric or string roll number for deterministic comparison.
 */
export function parseRollNumber(roll) {
  const raw = String(roll ?? '').trim();
  const num = parseInt(raw, 10);
  return Number.isFinite(num) && String(num) === raw.replace(/^0+/, '') ? num : (Number.isFinite(num) ? num : NaN);
}

/**
 * Formats a sequential integer roll number (e.g. 1 -> "01", 12 -> "12").
 */
export function formatRollNumber(num, padWidth = 2) {
  const n = Math.max(1, parseInt(num, 10) || 1);
  return String(n).padStart(Math.max(2, padWidth), '0');
}

/**
 * Safely normalizes an examination's `postExamActions` configuration object.
 * Supports independent per-operation state for Roll Rearrangement and Class Promotion
 * while remaining 100% backward compatible with legacy exam documents.
 */
export function normalizePostExamConfig(exam) {
  const raw = exam?.postExamActions && typeof exam.postExamActions === 'object' ? exam.postExamActions : {};
  const rawRoll = raw.rollRearrangement && typeof raw.rollRearrangement === 'object' ? raw.rollRearrangement : {};
  const rawClass = raw.classPromotion && typeof raw.classPromotion === 'object' ? raw.classPromotion : {};

  const rankPromotionEnabled = rawRoll.enabled !== undefined
    ? Boolean(rawRoll.enabled)
    : Boolean(raw.rankPromotionEnabled);
  const classPromotionEnabled = rawClass.enabled !== undefined
    ? Boolean(rawClass.enabled)
    : Boolean(raw.classPromotionEnabled);
  const enabled = rankPromotionEnabled || classPromotionEnabled;

  const normalizeOpStatus = (opEnabled, explicitStatus, legacyStatus, legacyMatches) => {
    let st = explicitStatus || (legacyMatches ? legacyStatus : null) || POST_EXAM_STATUSES.NOT_CONFIGURED;
    if (
      !opEnabled &&
      st !== POST_EXAM_STATUSES.COMPLETED &&
      st !== POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS &&
      st !== POST_EXAM_STATUSES.REVERSED
    ) {
      st = POST_EXAM_STATUSES.NOT_CONFIGURED;
    } else if (opEnabled && st === POST_EXAM_STATUSES.NOT_CONFIGURED) {
      st = POST_EXAM_STATUSES.PENDING_RESULTS;
    }
    return st;
  };

  let status = raw.status || POST_EXAM_STATUSES.NOT_CONFIGURED;
  if (!enabled && status !== POST_EXAM_STATUSES.COMPLETED && status !== POST_EXAM_STATUSES.REVERSED) {
    status = POST_EXAM_STATUSES.NOT_CONFIGURED;
  } else if (enabled && status === POST_EXAM_STATUSES.NOT_CONFIGURED) {
    status = POST_EXAM_STATUSES.PENDING_RESULTS;
  }

  const rollPadWidth = Number.isFinite(Number(rawRoll.padWidth ?? raw.rollPadWidth)) && Number(rawRoll.padWidth ?? raw.rollPadWidth) >= 1
    ? Number(rawRoll.padWidth ?? raw.rollPadWidth)
    : 2;

  const eligibilityMode = Object.values(PROMOTION_ELIGIBILITY_MODES).includes(rawClass.eligibilityMode || raw.eligibilityMode)
    ? (rawClass.eligibilityMode || raw.eligibilityMode)
    : PROMOTION_ELIGIBILITY_MODES.PASSED_ONLY;

  const rollStrategy = Object.values(PROMOTION_ROLL_STRATEGIES).includes(rawClass.rollStrategy)
    ? rawClass.rollStrategy
    : PROMOTION_ROLL_STRATEGIES.KEEP_EXISTING;

  const targetSession = rawClass.targetSession || raw.targetSession || '';
  const groupAssignmentMode = Object.values(GROUP_ASSIGNMENT_MODES).includes(rawClass.groupAssignmentMode)
    ? rawClass.groupAssignmentMode
    : GROUP_ASSIGNMENT_MODES.SINGLE;
  const targetGroupId = String(rawClass.targetGroupId || '').trim();
  const groupMappings = rawClass.groupMappings && typeof rawClass.groupMappings === 'object'
    ? { ...rawClass.groupMappings }
    : {};
  const studentGroupOverrides = rawClass.studentGroupOverrides && typeof rawClass.studentGroupOverrides === 'object'
    ? { ...rawClass.studentGroupOverrides }
    : {};

  const rollRearrangement = {
    enabled: rankPromotionEnabled,
    status: normalizeOpStatus(rankPromotionEnabled, rawRoll.status, status, rankPromotionEnabled && !classPromotionEnabled),
    padWidth: rollPadWidth,
    autoResolveConflicts: Boolean(rawRoll.autoResolveConflicts),
    lastOperationId: rawRoll.lastOperationId || null,
    executedAt: rawRoll.executedAt || null,
    executedBy: rawRoll.executedBy || null,
    reversedAt: rawRoll.reversedAt || null,
    reversedBy: rawRoll.reversedBy || null,
    lastSummary: rawRoll.lastSummary || null,
  };

  const classPromotion = {
    enabled: classPromotionEnabled,
    status: normalizeOpStatus(classPromotionEnabled, rawClass.status, status, classPromotionEnabled && !rankPromotionEnabled),
    eligibilityMode,
    targetSession,
    rollStrategy,
    groupAssignmentMode,
    targetGroupId,
    groupMappings,
    studentGroupOverrides,
    autoResolveConflicts: Boolean(rawClass.autoResolveConflicts),
    lastOperationId: rawClass.lastOperationId || null,
    executedAt: rawClass.executedAt || null,
    executedBy: rawClass.executedBy || null,
    reversedAt: rawClass.reversedAt || null,
    reversedBy: rawClass.reversedBy || null,
    lastSummary: rawClass.lastSummary || null,
  };

  return {
    rankPromotionEnabled,
    classPromotionEnabled,
    eligibilityMode,
    rollPadWidth,
    status,
    lastOperationId: raw.lastOperationId || null,
    executedAt: raw.executedAt || null,
    executedBy: raw.executedBy || null,
    reversedAt: raw.reversedAt || null,
    reversedBy: raw.reversedBy || null,
    lastSummary: raw.lastSummary || null,
    targetSession,
    rollRearrangement,
    classPromotion,
  };
}

/**
 * Builds a canonical key for a source branch + class progression rule.
 */
export function buildProgressionKey(branchId, classNameOrId) {
  return `${normalizeBranchId(branchId)}::${cleanSlug(classNameOrId, 'class')}`;
}

/**
 * Dynamically computes the default class/branch progression mapping from the
 * school's actual configured classes (no hardcoded class numbers).
 *
 * Returns an object keyed by `branchId::classSlug`:
 *   {
 *     key, sourceBranchId, sourceClassName, sourceClassId,
 *     targetBranchId, targetClassName, targetClassId,
 *     isCrossBranch, isGraduating, isCustomOverride
 *   }
 */
export function buildDefaultProgressionMap(classes = [], schoolProfile = null) {
  const safeClasses = Array.isArray(classes) ? classes.filter((c) => c && c.className) : [];
  const activeBranches = BRANCH_ORDER.filter((bKey) => {
    const resolved = getResolvedBranches(schoolProfile);
    return resolved?.[bKey]?.active !== false;
  });

  // Group configured classes by branch and sort chronologically
  const byBranch = {};
  activeBranches.forEach((b) => { byBranch[b] = []; });
  safeClasses.forEach((cls) => {
    const bKey = normalizeBranchId(cls.branchId || cls.branchKey || getBranchKeyByClass(cls));
    if (!byBranch[bKey]) byBranch[bKey] = [];
    byBranch[bKey].push(cls);
  });

  const orderedBranches = BRANCH_ORDER.filter((b) => Array.isArray(byBranch[b]) && byBranch[b].length > 0);
  const flatSequence = [];
  orderedBranches.forEach((bKey) => {
    const sorted = sortClasses(byBranch[bKey], (c) => c.className || c.name || '');
    sorted.forEach((cls) => {
      flatSequence.push({
        branchId: bKey,
        className: String(cls.className || cls.name || '').trim(),
        classId: String(cls.classId || cls.id || cleanSlug(cls.className || cls.name, 'class')).trim(),
        sortIndex: getClassSortIndex(cls.className || cls.name || ''),
      });
    });
  });

  const map = {};
  flatSequence.forEach((entry, idx) => {
    const key = buildProgressionKey(entry.branchId, entry.className);
    const next = flatSequence[idx + 1] || null;
    if (next) {
      map[key] = {
        key,
        sourceBranchId: entry.branchId,
        sourceClassName: entry.className,
        sourceClassId: entry.classId,
        targetBranchId: next.branchId,
        targetClassName: next.className,
        targetClassId: next.classId,
        isCrossBranch: next.branchId !== entry.branchId,
        isGraduating: false,
        isCustomOverride: false,
      };
    } else {
      map[key] = {
        key,
        sourceBranchId: entry.branchId,
        sourceClassName: entry.className,
        sourceClassId: entry.classId,
        targetBranchId: entry.branchId,
        targetClassName: null,
        targetClassId: null,
        isCrossBranch: false,
        isGraduating: true,
        isCustomOverride: false,
      };
    }
  });

  return map;
}

/**
 * Merges default progression rules with administrator-configured custom overrides.
 */
export function resolveEffectiveProgressionMap(classes = [], customMappings = {}, schoolProfile = null) {
  const defaults = buildDefaultProgressionMap(classes, schoolProfile);
  const merged = { ...defaults };

  if (customMappings && typeof customMappings === 'object') {
    Object.entries(customMappings).forEach(([key, override]) => {
      if (!override || typeof override !== 'object') return;
      const base = defaults[key] || {};
      const sourceBranchId = normalizeBranchId(override.sourceBranchId || base.sourceBranchId);
      const sourceClassName = String(override.sourceClassName || base.sourceClassName || '').trim();
      const isGraduating = Boolean(override.isGraduating);
      const targetBranchId = normalizeBranchId(override.targetBranchId || (isGraduating ? sourceBranchId : base.targetBranchId));
      const targetClassName = isGraduating ? null : (override.targetClassName ? String(override.targetClassName).trim() : null);

      merged[key] = {
        key,
        sourceBranchId,
        sourceClassName,
        sourceClassId: override.sourceClassId || base.sourceClassId || cleanSlug(sourceClassName, 'class'),
        targetBranchId,
        targetClassName,
        targetClassId: isGraduating ? null : (override.targetClassId || cleanSlug(targetClassName || '', 'class')),
        isCrossBranch: !isGraduating && targetBranchId !== sourceBranchId,
        isGraduating,
        isCustomOverride: true,
      };
    });
  }

  return merged;
}

/**
 * Evaluates authoritative examination result readiness across the FULL participant
 * dataset (never paginated) using the same evaluated records displayed by the
 * Tabulation Sheet.
 *
 * Clearly separates:
 *  - Completed valid results (Pass / Fail / Absent-complete)
 *  - Genuinely missing mandatory results
 *  - Rank eligibility and rank availability
 */
export function evaluateResultReadiness(evaluatedParticipants = []) {
  const list = Array.isArray(evaluatedParticipants) ? evaluatedParticipants : [];
  const totalParticipants = list.length;

  let completedResults = 0;
  let validPassed = 0;
  let validFailed = 0;
  let validAbsent = 0;
  let missingResults = 0;
  let rankEligible = 0;
  let rankAvailable = 0;
  let withCalculatedGpa = 0;
  const incompleteParticipants = [];

  list.forEach((p) => {
    if (!p) return;
    const subjects = Array.isArray(p.subjects) ? p.subjects : [];
    const hasAbsent = subjects.some(
      (s) => Boolean(s?.isAbsent) || String(s?.resultStatus || s?.status || '').toLowerCase() === 'absent'
    );
    if (hasAbsent) validAbsent += 1;

    if (p.isComplete) {
      completedResults += 1;
      if (Number.isFinite(Number(p.averageGpa))) withCalculatedGpa += 1;
      if (p.status === 'Pass') {
        validPassed += 1;
        rankEligible += 1;
        if (Number.isFinite(Number(p.position)) && Number(p.position) > 0) {
          rankAvailable += 1;
        }
      } else {
        validFailed += 1;
      }
    } else {
      missingResults += 1;
      const enteredCount = subjects.filter((s) => s && s.resultStatus !== 'Pending').length;
      incompleteParticipants.push({
        studentId: String(p.studentId || p.id || p.key || '').trim(),
        studentName: String(p.name || p.studentName || 'Student').trim(),
        roll: String(p.roll || '').trim(),
        group: extractGroupLabel(p.group || p.section) || 'General',
        enteredSubjects: enteredCount,
        reason: hasAbsent
          ? 'Absent / Incomplete subject entries'
          : enteredCount === 0
            ? 'No subject marks entered'
            : 'Missing mandatory subject marks',
      });
    }
  });

  let status = POST_EXAM_STATUSES.RESULTS_READY;
  let label = 'Final Results Ready';
  if (totalParticipants === 0) {
    status = POST_EXAM_STATUSES.PENDING_RESULTS;
    label = 'No Participants';
  } else if (completedResults === 0) {
    status = POST_EXAM_STATUSES.PENDING_RESULTS;
    label = 'Subject Entry Pending';
  } else if (missingResults > 0) {
    status = POST_EXAM_STATUSES.PARTIAL_RESULTS_PENDING;
    label = `Partial Results (${completedResults}/${totalParticipants} Complete)`;
  }

  return {
    status,
    label,
    isReady: totalParticipants > 0 && completedResults > 0,
    isFullyComplete: totalParticipants > 0 && missingResults === 0,
    totalParticipants,
    completedResults,
    validPassed,
    validFailed,
    validAbsent,
    missingResults,
    withCalculatedGpa,
    rankEligible,
    rankAvailable,
    incompleteParticipants,
  };
}

/**
 * Determines the authoritative post-exam display status for an examination.
 */
export function derivePostExamStatus(exam, examStats = null) {
  const cfg = normalizePostExamConfig(exam);
  if (!cfg.rankPromotionEnabled && !cfg.classPromotionEnabled) {
    return POST_EXAM_STATUSES.NOT_CONFIGURED;
  }
  if (
    cfg.status === POST_EXAM_STATUSES.COMPLETED ||
    cfg.status === POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS ||
    cfg.status === POST_EXAM_STATUSES.PROCESSING ||
    cfg.status === POST_EXAM_STATUSES.REVERSED ||
    cfg.status === POST_EXAM_STATUSES.FAILED
  ) {
    return cfg.status;
  }
  const total = Number(examStats?.examParticipants || 0);
  const entered = Number(examStats?.resultsEntered || 0);
  const completed = Number(examStats?.passed || 0) + Number(examStats?.failed || 0);
  if (total === 0 || (entered === 0 && completed === 0)) {
    return POST_EXAM_STATUSES.PENDING_RESULTS;
  }
  if (completed === 0) {
    return POST_EXAM_STATUSES.PENDING_RESULTS;
  }
  return POST_EXAM_STATUSES.READY_FOR_REVIEW;
}

/**
 * Determines the independent status for a specific operation type (header badges).
 * Uses `passed + failed` (completed authoritative results) rather than treating
 * every single pending/absent participant as blocking the entire exam.
 */
export function deriveOperationStatus(exam, operationType, examStats = null) {
  const cfg = normalizePostExamConfig(exam);
  const opState = operationType === POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT
    ? cfg.rollRearrangement
    : cfg.classPromotion;

  if (!opState.enabled && opState.status !== POST_EXAM_STATUSES.COMPLETED && opState.status !== POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS && opState.status !== POST_EXAM_STATUSES.REVERSED) {
    return POST_EXAM_STATUSES.NOT_CONFIGURED;
  }
  if (
    opState.status === POST_EXAM_STATUSES.COMPLETED ||
    opState.status === POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS ||
    opState.status === POST_EXAM_STATUSES.PROCESSING ||
    opState.status === POST_EXAM_STATUSES.REVERSED ||
    opState.status === POST_EXAM_STATUSES.FAILED
  ) {
    return opState.status;
  }
  if (!examStats) {
    return POST_EXAM_STATUSES.READY_FOR_REVIEW;
  }
  const total = Number(examStats?.examParticipants || 0);
  const entered = Number(examStats?.resultsEntered || 0);
  const completed = Number(examStats?.passed || 0) + Number(examStats?.failed || 0);
  if (total === 0 || (entered === 0 && completed === 0) || completed === 0) {
    return POST_EXAM_STATUSES.PENDING_RESULTS;
  }
  return POST_EXAM_STATUSES.READY_FOR_REVIEW;
}

/**
 * Derives the accurate, non-misleading status badge for the Roll Rearrangement
 * preview card. Strictly separates Roll Conflicts from Pending Results.
 */
export function deriveRollPreviewStatus(rollPreview, { enabled = false, completedOp = null, reversedStatus = null } = {}) {
  if (completedOp) return completedOp.status;
  if (!enabled) {
    return reversedStatus === POST_EXAM_STATUSES.REVERSED
      ? POST_EXAM_STATUSES.REVERSED
      : POST_EXAM_STATUSES.NOT_CONFIGURED;
  }
  if (!rollPreview || Number(rollPreview?.summary?.totalParticipants || 0) === 0) {
    return POST_EXAM_STATUSES.PENDING_RESULTS;
  }
  if (Array.isArray(rollPreview.conflicts) && rollPreview.conflicts.length > 0) {
    return POST_EXAM_STATUSES.CONFLICTS_DETECTED;
  }
  if (rollPreview.isReadyToExecute) {
    return POST_EXAM_STATUSES.READY_FOR_REVIEW;
  }
  if (Number(rollPreview.summary?.eligibleForRoll || 0) === 0) {
    return POST_EXAM_STATUSES.PENDING_RESULTS;
  }
  return POST_EXAM_STATUSES.MAPPING_REQUIRED;
}

/**
 * Derives the accurate, non-misleading status badge for the Class Promotion
 * preview card. Strictly separates Destination Mapping, Group Mapping, and
 * Roll Conflicts from Pending Results.
 */
export function deriveClassPreviewStatus(classPreview, { enabled = false, completedOp = null, reversedStatus = null } = {}) {
  if (completedOp) return completedOp.status;
  if (!enabled) {
    return reversedStatus === POST_EXAM_STATUSES.REVERSED
      ? POST_EXAM_STATUSES.REVERSED
      : POST_EXAM_STATUSES.NOT_CONFIGURED;
  }
  if (!classPreview || Number(classPreview?.summary?.totalParticipants || 0) === 0) {
    return POST_EXAM_STATUSES.PENDING_RESULTS;
  }
  const hasGroupIssue =
    Number(classPreview.summary?.groupConflicts || 0) > 0 ||
    (Array.isArray(classPreview.unresolvedGroupMappings) && classPreview.unresolvedGroupMappings.length > 0);
  if (hasGroupIssue) {
    return POST_EXAM_STATUSES.GROUP_MAPPING_REQUIRED;
  }
  const blockers = Array.isArray(classPreview.blockers) ? classPreview.blockers : [];
  if (!classPreview.targetRule || blockers.some((b) => /progression|destination class|mapping/i.test(String(b || '')))) {
    return POST_EXAM_STATUSES.MAPPING_REQUIRED;
  }
  if (Array.isArray(classPreview.conflicts) && classPreview.conflicts.length > 0) {
    return POST_EXAM_STATUSES.CONFLICTS_DETECTED;
  }
  if (classPreview.isReadyToExecute) {
    return POST_EXAM_STATUSES.READY_FOR_REVIEW;
  }
  const total = Number(classPreview.summary?.totalParticipants || 0);
  const incomplete = Number(classPreview.summary?.incompleteResults || 0);
  if (total > 0 && incomplete >= total) {
    return POST_EXAM_STATUSES.PENDING_RESULTS;
  }
  return POST_EXAM_STATUSES.MAPPING_REQUIRED;
}

/**
 * Returns all configured active groups belonging to a specific class.
 * Never hardcodes group names and respects active/inactive flags when present.
 */
export function getDestinationClassGroups(classes = [], branchId, classNameOrId) {
  if (!classNameOrId) return [];
  const normBranch = normalizeBranchId(branchId);
  const keyLower = String(classNameOrId).trim().toLowerCase();
  const clsObj = (classes || []).find((c) => {
    if (!c) return false;
    if (normalizeBranchId(c.branchId || c.branchKey || getBranchKeyByClass(c)) !== normBranch) return false;
    const cId = String(c.classId || c.id || '').trim().toLowerCase();
    if (cId && cId === keyLower) return true;
    return isSameClass(c.className || c.name, classNameOrId);
  });
  if (!clsObj) return [];
  // Filter out explicitly inactive groups if raw objects carry isActive/active flags
  const inactiveIds = new Set();
  const inactiveNames = new Set();
  if (Array.isArray(clsObj.groups)) {
    clsObj.groups.forEach((raw) => {
      if (raw && typeof raw === 'object' && (raw.isActive === false || raw.active === false || raw.status === 'inactive')) {
        const id = String(raw.groupId || raw.id || '').trim().toLowerCase();
        const name = extractGroupLabel(raw).toLowerCase();
        if (id) inactiveIds.add(id);
        if (name) inactiveNames.add(name);
      }
    });
  }
  return getClassGroupsWithIds(clsObj).filter(
    (g) => !inactiveIds.has(g.groupId.toLowerCase()) && !inactiveNames.has(g.groupName.toLowerCase())
  );
}

/**
 * Strictly validates that a destination group ID genuinely belongs to the
 * specified branch + destination class and is active.
 * Never trusts group names as primary identifiers.
 */
export function validateDestinationGroupId(classes = [], branchId, classNameOrId, groupId) {
  const cleanGroupId = String(groupId || '').trim();
  const activeGroups = getDestinationClassGroups(classes, branchId, classNameOrId);
  if (!cleanGroupId || cleanGroupId === NO_GROUP_VALUE) {
    if (activeGroups.length === 0) {
      return { valid: true, group: null, groupId: '', groupName: '', isUngrouped: true };
    }
    return { valid: false, group: null, reason: 'A valid destination group must be selected for this class.' };
  }
  const matched = activeGroups.find((g) => g.groupId.toLowerCase() === cleanGroupId.toLowerCase());
  if (!matched) {
    return {
      valid: false,
      group: null,
      reason: `Group ID "${cleanGroupId}" does not belong to destination class "${classNameOrId}" in branch "${normalizeBranchId(branchId)}".`,
    };
  }
  return { valid: true, group: matched, groupId: matched.groupId, groupName: matched.groupName, isUngrouped: false };
}

/**
 * Extracts distinct source groups represented by the given participant cohort.
 */
export function extractSourceGroupsFromParticipants(evaluatedParticipants = [], sourceClassObj = null) {
  const configured = sourceClassObj ? getClassGroupsWithIds(sourceClassObj) : [];
  const byKey = new Map();
  (evaluatedParticipants || []).forEach((p) => {
    if (!p) return;
    const rawLabel = extractGroupLabel(p.group || p.section) || 'General';
    const rawId = String(p.groupId || '').trim();
    const matched = configured.find(
      (g) => (rawId && g.groupId.toLowerCase() === rawId.toLowerCase()) || g.groupName.toLowerCase() === rawLabel.toLowerCase()
    );
    const groupId = matched ? matched.groupId : (rawId || cleanSlug(rawLabel, 'general'));
    const groupName = matched ? matched.groupName : rawLabel;
    const groupKey = groupId.toLowerCase();
    if (!byKey.has(groupKey)) {
      byKey.set(groupKey, { groupKey, groupId, groupName, studentCount: 0, passedCount: 0 });
    }
    const entry = byKey.get(groupKey);
    entry.studentCount += 1;
    if (p.isComplete && p.status === 'Pass') entry.passedCount += 1;
  });
  return Array.from(byKey.values());
}

/**
 * Determines a student's exam outcome label for promotion eligibility display.
 */
export function classifyStudentOutcome(participant) {
  if (!participant) return { outcome: 'incomplete', label: 'Incomplete', hasAbsent: false };
  const subjects = Array.isArray(participant.subjects) ? participant.subjects : [];
  const hasAbsent = subjects.some(
    (s) => Boolean(s?.isAbsent) || String(s?.resultStatus || s?.status || '').toLowerCase() === 'absent'
  );
  const hasWithheld = Boolean(participant.withheld) || String(participant.status || '').toLowerCase() === 'withheld';

  if (hasWithheld) return { outcome: 'withheld', label: 'Withheld', hasAbsent };
  if (!participant.isComplete) {
    if (hasAbsent && subjects.every((s) => s?.resultStatus === 'Absent' || s?.resultStatus === 'Pending')) {
      return { outcome: 'absent', label: 'Absent', hasAbsent: true };
    }
    return { outcome: 'pending', label: 'Pending', hasAbsent };
  }
  if (participant.status === 'Pass') {
    return { outcome: 'passed', label: 'Passed', hasAbsent };
  }
  if (hasAbsent) {
    return { outcome: 'absent', label: 'Absent / Failed', hasAbsent: true };
  }
  return { outcome: 'failed', label: 'Failed', hasAbsent: false };
}

/**
 * Detects tied ranks among evaluated participants using their authoritative
 * `position` / `averageMarks` values already produced by ExamResultView.
 */
export function detectTiedRanks(evaluatedParticipants = []) {
  const byMarks = new Map();
  evaluatedParticipants.forEach((p) => {
    if (!p || !p.isComplete || p.status !== 'Pass' || !p.position) return;
    const key = Number(p.averageMarks ?? 0).toFixed(4);
    if (!byMarks.has(key)) byMarks.set(key, []);
    byMarks.get(key).push(p);
  });

  const tiedKeys = new Set();
  byMarks.forEach((list) => {
    if (list.length > 1) {
      list.forEach((p) => tiedKeys.add(String(p.key || p.studentId || '')));
    }
  });
  return tiedKeys;
}

/**
 * Builds deterministic unique sequential roll assignments from the authoritative
 * rank values (`position`) already computed by ExamResultView.
 *
 * Tie-breaker order:
 *  1. Existing authoritative `position` ascending
 *  2. Existing numeric `roll` ascending
 *  3. Stable `studentId` lexicographically
 */
export function buildRankBasedRollPlan({
  evaluatedParticipants = [],
  padWidth = 2,
  reservedRolls = new Set(),
}) {
  const tiedKeys = detectTiedRanks(evaluatedParticipants);
  const rankedPool = evaluatedParticipants.filter((p) => p && p.isComplete && p.status === 'Pass' && Number.isFinite(Number(p.position)));

  rankedPool.sort((a, b) => {
    const posDiff = Number(a.position) - Number(b.position);
    if (posDiff !== 0) return posDiff;

    const ra = parseRollNumber(a.roll);
    const rb = parseRollNumber(b.roll);
    if (!Number.isNaN(ra) && !Number.isNaN(rb) && ra !== rb) return ra - rb;
    const rollCmp = String(a.roll || '').localeCompare(String(b.roll || ''), undefined, { numeric: true });
    if (rollCmp !== 0) return rollCmp;

    return String(a.studentId || a.key || '').localeCompare(String(b.studentId || b.key || ''));
  });

  const newRollByStudentId = new Map();
  const usedRolls = new Set(Array.from(reservedRolls || []).map((r) => String(r).trim().toUpperCase()));
  let cursor = 1;

  rankedPool.forEach((p) => {
    const sid = String(p.studentId || p.id || p.key || '').trim();
    if (!sid) return;
    while (usedRolls.has(formatRollNumber(cursor, padWidth).toUpperCase()) || usedRolls.has(String(cursor))) {
      cursor += 1;
    }
    const nextRoll = formatRollNumber(cursor, padWidth);
    usedRolls.add(nextRoll.toUpperCase());
    newRollByStudentId.set(sid.toLowerCase(), {
      newRoll: nextRoll,
      rank: Number(p.position),
      isTied: tiedKeys.has(String(p.key || p.studentId || '')),
    });
    cursor += 1;
  });

  return { newRollByStudentId, tiedKeys };
}

/**
 * Generates a unique roll number that does not collide with any occupied roll set.
 */
function pickNextFreeRoll(usedSet, padWidth = 2, startAt = 1) {
  let cursor = Math.max(1, startAt);
  while (true) {
    const candidate = formatRollNumber(cursor, padWidth);
    const rawStr = String(cursor);
    if (!usedSet.has(candidate.toUpperCase()) && !usedSet.has(rawStr.toUpperCase())) {
      return candidate;
    }
    cursor += 1;
  }
}

/**
 * Pure helper: locates a student across all classes (used for deferred roll rearrangement
 * after a student may have been promoted to a different class).
 */
function locateStudentAcrossClasses(classes = [], studentId, oldRoll = '', oldName = '') {
  const targetId = String(studentId || '').trim().toLowerCase();
  const tRoll = String(oldRoll || '').trim().toLowerCase();
  const tName = String(oldName || '').trim().toLowerCase();

  for (let cIdx = 0; cIdx < classes.length; cIdx += 1) {
    const cls = classes[cIdx];
    if (!cls || !Array.isArray(cls.students)) continue;
    const byId = cls.students.findIndex((s) => {
      const sId = String(s.studentId || s.id || s.userId || '').trim().toLowerCase();
      return sId && sId === targetId;
    });
    if (byId >= 0) return { classIndex: cIdx, studentIndex: byId, cls, student: cls.students[byId] };
  }

  if (tRoll && tName) {
    for (let cIdx = 0; cIdx < classes.length; cIdx += 1) {
      const cls = classes[cIdx];
      if (!cls || !Array.isArray(cls.students)) continue;
      const byFallback = cls.students.findIndex(
        (s) =>
          String(s.roll || '').trim().toLowerCase() === tRoll &&
          String(s.name || s.studentName || '').trim().toLowerCase() === tName
      );
      if (byFallback >= 0) return { classIndex: cIdx, studentIndex: byFallback, cls, student: cls.students[byFallback] };
    }
  }
  return null;
}

/**
 * INDEPENDENT OPERATION 1: Build Roll Rearrangement Preview.
 *
 * Architectural Guarantees:
 *  - NEVER requires or checks Destination Class Mapping / Promotion Rules.
 *  - NEVER changes class_id, branch_id, group_id, section_id, or academic enrollment.
 *  - Supports deferred execution: if students were already promoted to another class,
 *    revalidates their current enrollment and explicitly flags `enrollmentChanged`.
 */
export function buildRollRearrangementPreview({
  exam,
  evaluatedParticipants = [],
  classes = [],
  schoolProfile = null,
  sourceSession = '',
  padWidth = 2,
  autoResolveConflicts = false,
}) {
  const examId = String(exam?.examId || exam?.id || exam?.key || '').trim();
  const examName = String(exam?.examName || exam?.name || 'Examination').trim();
  const sourceClassName = String(exam?.targetClass || '').trim();
  const sourceBranchId = normalizeBranchId(exam?.branchId || exam?.branchKey || getBranchKeyByClass(sourceClassName));
  const resolvedBranches = getResolvedBranches(schoolProfile);
  const effectiveSourceSession = String(sourceSession || exam?.academicSession || exam?.sessionId || new Date().getFullYear()).trim();

  const blockers = [];
  if (!examId) {
    blockers.push('Valid examination is required for Roll Rearrangement.');
  }
  if (!Array.isArray(evaluatedParticipants) || evaluatedParticipants.length === 0) {
    blockers.push('No examination participants or results are available for Roll Rearrangement.');
  }

  const { newRollByStudentId, tiedKeys } = buildRankBasedRollPlan({
    evaluatedParticipants,
    padWidth,
  });

  const rows = [];
  const conflicts = [];
  let deferredEnrollmentChanges = 0;

  evaluatedParticipants.forEach((p) => {
    const studentId = String(p.studentId || p.id || resolveStudentId(p, exam?.classId, p.groupId)).trim();
    const sidLower = studentId.toLowerCase();
    const oldRollFromResult = String(p.roll || '').trim();
    const oldGroup = extractGroupLabel(p.group || p.section) || 'General';
    const outcomeInfo = classifyStudentOutcome(p);
    const rankEntry = newRollByStudentId.get(sidLower) || null;
    const isTied = Boolean(rankEntry?.isTied || tiedKeys.has(String(p.key || p.studentId || '')));

    // Locate student's CURRENT live enrollment
    const located = locateStudentAcrossClasses(classes, studentId, oldRollFromResult, p.name || p.studentName);
    const currentBranchId = located
      ? normalizeBranchId(located.cls.branchId || located.cls.branchKey || getBranchKeyByClass(located.cls))
      : sourceBranchId;
    const currentClassName = located ? String(located.cls.className || located.cls.name || '').trim() : sourceClassName;
    const currentGroup = located ? (extractGroupLabel(located.student.group || located.student.section) || oldGroup) : oldGroup;
    const currentRoll = located ? String(located.student.roll ?? oldRollFromResult).trim() : oldRollFromResult;
    const enrollmentChanged = Boolean(
      located && (currentBranchId !== sourceBranchId || !isSameClass(currentClassName, sourceClassName))
    );
    if (enrollmentChanged) deferredEnrollmentChanges += 1;

    const groupSlug = cleanSlug(currentGroup, 'general');
    const eligibleForRoll = Boolean(rankEntry) && Boolean(located || (classes || []).length === 0);
    const proposedNewRoll = eligibleForRoll ? rankEntry.newRoll : currentRoll;

    let statusLabel = 'Unchanged';
    if (!located && (classes || []).length > 0) {
      statusLabel = 'Not Found in Roster';
    } else if (eligibleForRoll && enrollmentChanged) {
      statusLabel = proposedNewRoll === currentRoll ? 'Already Matches (Moved)' : 'Deferred Roll Update';
    } else if (eligibleForRoll) {
      statusLabel = proposedNewRoll === currentRoll ? 'Unchanged (Same Roll)' : 'Roll Update';
    } else if (outcomeInfo.outcome === 'pending' || outcomeInfo.outcome === 'absent' || outcomeInfo.outcome === 'withheld') {
      statusLabel = outcomeInfo.label;
    } else {
      statusLabel = `Unchanged (${outcomeInfo.label})`;
    }

    rows.push({
      studentId,
      studentName: String(p.name || p.studentName || 'Student').trim(),
      oldBranchId: sourceBranchId,
      oldBranchName: resolvedBranches?.[sourceBranchId]?.name || sourceBranchId,
      oldClassName: sourceClassName,
      currentBranchId,
      currentBranchName: resolvedBranches?.[currentBranchId]?.name || currentBranchId,
      currentClassName,
      currentGroup,
      oldGroup,
      groupSlug,
      oldRoll: currentRoll,
      examRoll: oldRollFromResult,
      rank: rankEntry?.rank ?? (Number.isFinite(Number(p.position)) ? Number(p.position) : null),
      isTied,
      averageMarks: Number(p.averageMarks ?? 0),
      averageGpa: Number(p.averageGpa ?? 0),
      outcome: outcomeInfo.outcome,
      outcomeLabel: outcomeInfo.label,
      eligibleForRoll,
      eligibleForPromotion: false,
      proposedNewRoll,
      newRoll: proposedNewRoll,
      enrollmentChanged,
      missingFromRoster: Boolean(!located && (classes || []).length > 0),
      hasConflict: false,
      conflictReason: '',
      statusLabel,
    });
  });

  // Collision detection within each student's CURRENT class + group scope
  const nonUpdatingByScope = new Map(); // `${branch}::${class}::${groupSlug}` -> Set<rollUpper>
  const scopeKeyFor = (r) => `${r.currentBranchId}::${cleanSlug(r.currentClassName, 'class')}::${r.groupSlug || '__all__'}`;

  rows.forEach((r) => {
    if (r.eligibleForRoll || r.missingFromRoster) return;
    const sKey = scopeKeyFor(r);
    if (!nonUpdatingByScope.has(sKey)) nonUpdatingByScope.set(sKey, new Set());
    if (r.oldRoll) nonUpdatingByScope.get(sKey).add(r.oldRoll.toUpperCase());
  });

  // Also include existing roster students NOT in this exam who reside in the same current class + group
  const participantIds = new Set(rows.map((r) => r.studentId.toLowerCase()));
  (classes || []).forEach((cls) => {
    if (!cls || !Array.isArray(cls.students)) return;
    const bId = normalizeBranchId(cls.branchId || cls.branchKey || getBranchKeyByClass(cls));
    const cName = String(cls.className || cls.name || '').trim();
    cls.students.forEach((st) => {
      if (!isStudentActive(st)) return;
      const stId = String(st.studentId || st.id || '').trim().toLowerCase();
      if (participantIds.has(stId)) return;
      const gSlug = cleanSlug(extractGroupLabel(st.group || st.section), 'general');
      const sKey = `${bId}::${cleanSlug(cName, 'class')}::${gSlug || '__all__'}`;
      if (!nonUpdatingByScope.has(sKey)) nonUpdatingByScope.set(sKey, new Set());
      if (st.roll) nonUpdatingByScope.get(sKey).add(String(st.roll).trim().toUpperCase());
    });
  });

  rows.forEach((r) => {
    if (!r.eligibleForRoll) return;
    const sKey = scopeKeyFor(r);
    const occSet = nonUpdatingByScope.get(sKey);
    const normRoll = String(r.newRoll || '').trim().toUpperCase();
    if (occSet && normRoll && occSet.has(normRoll)) {
      r.hasConflict = true;
      r.conflictReason = `New roll "${r.newRoll}" conflicts with an existing student roll in ${r.currentClassName} (${r.currentGroup}).`;
    }
  });

  if (autoResolveConflicts) {
    const usedByScope = new Map();
    nonUpdatingByScope.forEach((set, sKey) => usedByScope.set(sKey, new Set(set)));
    rows.forEach((r) => {
      if (!r.eligibleForRoll || r.hasConflict) return;
      const sKey = scopeKeyFor(r);
      if (!usedByScope.has(sKey)) usedByScope.set(sKey, new Set());
      usedByScope.get(sKey).add(String(r.newRoll || '').trim().toUpperCase());
    });
    rows.forEach((r) => {
      if (!r.hasConflict) return;
      const sKey = scopeKeyFor(r);
      if (!usedByScope.has(sKey)) usedByScope.set(sKey, new Set());
      const pool = usedByScope.get(sKey);
      const resolvedRoll = pickNextFreeRoll(pool, padWidth, 1);
      pool.add(resolvedRoll.toUpperCase());
      r.newRoll = resolvedRoll;
      r.hasConflict = false;
      r.conflictResolvedAutomatically = true;
      r.conflictReason = `Auto-resolved collision → assigned Roll ${resolvedRoll}`;
    });
  }

  rows.forEach((r) => {
    if (r.hasConflict) {
      conflicts.push({
        studentId: r.studentId,
        studentName: r.studentName,
        roll: r.newRoll,
        targetClass: r.currentClassName,
        group: r.currentGroup,
        reason: r.conflictReason,
      });
    }
  });

  rows.sort((a, b) => {
    const ra = a.rank ?? 999999;
    const rb = b.rank ?? 999999;
    if (ra !== rb) return ra - rb;
    const oa = parseRollNumber(a.oldRoll);
    const ob = parseRollNumber(b.oldRoll);
    if (!Number.isNaN(oa) && !Number.isNaN(ob) && oa !== ob) return oa - ob;
    return a.studentName.localeCompare(b.studentName);
  });

  const summary = {
    totalParticipants: rows.length,
    eligibleForRoll: rows.filter((r) => r.eligibleForRoll).length,
    changingRolls: rows.filter((r) => r.eligibleForRoll && r.newRoll !== r.oldRoll).length,
    unchanged: rows.filter((r) => !r.eligibleForRoll || r.newRoll === r.oldRoll).length,
    deferredEnrollmentChanges,
    missingFromRoster: rows.filter((r) => r.missingFromRoster).length,
    conflictingRolls: conflicts.length,
    missingRanks: rows.filter((r) => r.rank === null).length,
    tiedRanks: rows.filter((r) => r.isTied).length,
    incompleteResults: rows.filter((r) => r.outcome === 'pending' || r.outcome === 'absent' || r.outcome === 'withheld').length,
  };

  const operationId = `roll_${cleanSlug(examId, 'exam')}_${Date.now()}`;

  return {
    operationId,
    operationType: POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT,
    examId,
    examName,
    sourceSession: effectiveSourceSession,
    targetSession: effectiveSourceSession,
    rankPromotionEnabled: true,
    classPromotionEnabled: false,
    padWidth,
    autoResolveConflicts,
    sourceBranchId,
    sourceClassName,
    hasDeferredMoves: deferredEnrollmentChanges > 0,
    rows,
    summary,
    conflicts,
    blockers,
    isReadyToExecute: blockers.length === 0 && conflicts.length === 0 && summary.eligibleForRoll > 0,
  };
}

/**
 * INDEPENDENT OPERATION 2: Build Class Promotion Preview.
 *
 * Architectural Guarantees:
 *  - NEVER requires independent Rank-Based Roll Rearrangement to be enabled or configured.
 *  - Destination class mapping is validated ONLY here.
 *  - Displays all active destination groups beneath the selected destination class.
 *  - Preserves existing promotion eligibility policies, retention, and graduation handling.
 */
export function buildClassPromotionPreview({
  exam,
  evaluatedParticipants = [],
  classes = [],
  customProgressionMappings = {},
  schoolProfile = null,
  eligibilityMode = PROMOTION_ELIGIBILITY_MODES.PASSED_ONLY,
  manualSelectionIds = null,
  targetSession = '',
  sourceSession = '',
  rollStrategy = PROMOTION_ROLL_STRATEGIES.KEEP_EXISTING,
  groupAssignmentMode = GROUP_ASSIGNMENT_MODES.SINGLE,
  targetGroupId = '',
  groupMappings = {},
  studentGroupOverrides = {},
  requireGroupSelection = false,
  autoResolveConflicts = false,
  padWidth = 2,
}) {
  const cfg = normalizePostExamConfig(exam);
  const examId = String(exam?.examId || exam?.id || exam?.key || '').trim();
  const examName = String(exam?.examName || exam?.name || 'Examination').trim();
  const sourceClassName = String(exam?.targetClass || '').trim();
  const sourceBranchId = normalizeBranchId(exam?.branchId || exam?.branchKey || getBranchKeyByClass(sourceClassName));
  const resolvedBranches = getResolvedBranches(schoolProfile);

  const sourceClassObj = (classes || []).find(
    (c) =>
      c &&
      normalizeBranchId(c.branchId || c.branchKey || getBranchKeyByClass(c)) === sourceBranchId &&
      isSameClass(c.className || c.name, sourceClassName)
  ) || null;
  const sourceClassId = sourceClassObj
    ? String(sourceClassObj.classId || sourceClassObj.id || cleanSlug(sourceClassName, 'class')).trim()
    : cleanSlug(sourceClassName, 'class');

  const progressionMap = resolveEffectiveProgressionMap(classes, customProgressionMappings, schoolProfile);
  const progressionKey = buildProgressionKey(sourceBranchId, sourceClassName);
  const targetRule = progressionMap[progressionKey] || null;

  const blockers = [];
  if (!examId) {
    blockers.push('Valid examination is required for Class Promotion.');
  }
  if (!targetRule) {
    blockers.push(`No progression mapping is configured for ${resolvedBranches?.[sourceBranchId]?.name || sourceBranchId} — ${sourceClassName}. Please configure a destination class before promoting.`);
  }
  const destClassObj = targetRule && !targetRule.isGraduating
    ? (classes || []).find(
        (c) =>
          normalizeBranchId(c.branchId || c.branchKey || getBranchKeyByClass(c)) === targetRule.targetBranchId &&
          isSameClass(c.className || c.name, targetRule.targetClassName)
      )
    : null;
  const destClassId = destClassObj
    ? String(destClassObj.classId || destClassObj.id || cleanSlug(targetRule.targetClassName, 'class')).trim()
    : (targetRule && !targetRule.isGraduating ? cleanSlug(targetRule.targetClassName, 'class') : null);
  if (targetRule && !targetRule.isGraduating && !destClassObj) {
    blockers.push(`Destination class "${targetRule.targetClassName}" (${resolvedBranches?.[targetRule.targetBranchId]?.name || targetRule.targetBranchId}) does not exist in your class configuration.`);
  }

  const destinationGroups = destClassObj
    ? getDestinationClassGroups(classes, targetRule.targetBranchId, targetRule.targetClassName)
    : [];
  const destGroupById = new Map(destinationGroups.map((g) => [g.groupId.toLowerCase(), g]));
  const destHasGroups = destinationGroups.length > 0;

  const normalizedMode = Object.values(GROUP_ASSIGNMENT_MODES).includes(groupAssignmentMode)
    ? groupAssignmentMode
    : GROUP_ASSIGNMENT_MODES.SINGLE;
  const cleanTargetGroupId = String(targetGroupId || '').trim();
  const safeGroupMappings = groupMappings && typeof groupMappings === 'object' ? groupMappings : {};
  const safeStudentOverrides = studentGroupOverrides && typeof studentGroupOverrides === 'object' ? studentGroupOverrides : {};

  // Build normalized lookup maps for source group mappings & per-student overrides
  const normalizedGroupMappings = {};
  Object.entries(safeGroupMappings).forEach(([k, v]) => {
    const cleanKey = String(k || '').trim().toLowerCase();
    if (cleanKey) normalizedGroupMappings[cleanKey] = String(v || '').trim();
  });
  const normalizedStudentOverrides = {};
  Object.entries(safeStudentOverrides).forEach(([k, v]) => {
    const cleanKey = String(k || '').trim().toLowerCase();
    if (cleanKey) normalizedStudentOverrides[cleanKey] = String(v || '').trim();
  });

  // Extract actual source groups from cohort
  const sourceGroups = extractSourceGroupsFromParticipants(evaluatedParticipants, sourceClassObj);

  const effectiveSourceSession = String(sourceSession || exam?.academicSession || exam?.sessionId || new Date().getFullYear()).trim();
  const effectiveTargetSession = String(
    targetSession || cfg.classPromotion.targetSession || (Number.isFinite(parseInt(effectiveSourceSession, 10)) ? String(parseInt(effectiveSourceSession, 10) + 1) : effectiveSourceSession)
  ).trim();

  // Validate SINGLE mode destination group ID if provided
  if (destClassObj && destHasGroups && normalizedMode === GROUP_ASSIGNMENT_MODES.SINGLE && cleanTargetGroupId && cleanTargetGroupId !== NO_GROUP_VALUE) {
    if (!destGroupById.has(cleanTargetGroupId.toLowerCase())) {
      blockers.push(`Selected destination group ("${cleanTargetGroupId}") does not belong to ${targetRule.targetClassName}. Please choose a valid group for this destination class.`);
    }
  }

  const destOccupiedByGroup = new Map();
  const addOccupied = (groupSlug, rollVal) => {
    const gKey = groupSlug || '__all__';
    if (!destOccupiedByGroup.has(gKey)) destOccupiedByGroup.set(gKey, new Set());
    const clean = String(rollVal || '').trim().toUpperCase();
    if (clean) destOccupiedByGroup.get(gKey).add(clean);
  };
  if (destClassObj && Array.isArray(destClassObj.students)) {
    destClassObj.students.forEach((st) => {
      if (!isStudentActive(st)) return;
      const gSlug = cleanSlug(st.groupId || extractGroupLabel(st.group || st.section), 'general');
      addOccupied(gSlug, st.roll);
    });
  }

  const manualSet = manualSelectionIds instanceof Set
    ? manualSelectionIds
    : Array.isArray(manualSelectionIds)
      ? new Set(manualSelectionIds.map((id) => String(id).trim().toLowerCase()))
      : null;

  const sourceConfiguredGroups = sourceClassObj ? getClassGroupsWithIds(sourceClassObj) : [];

  const rows = [];
  const conflicts = [];
  const unresolvedGroupMappings = new Set();
  const invalidGroupAssignments = [];
  const sequentialCursorByGroup = new Map();

  evaluatedParticipants.forEach((p) => {
    const studentId = String(p.studentId || p.id || resolveStudentId(p, exam?.classId, p.groupId)).trim();
    const sidLower = studentId.toLowerCase();
    const oldRoll = String(p.roll || '').trim();
    const rawOldGroup = extractGroupLabel(p.group || p.section) || 'General';
    const rawOldGroupId = String(p.groupId || '').trim();
    const matchedSrcGroup = sourceConfiguredGroups.find(
      (g) => (rawOldGroupId && g.groupId.toLowerCase() === rawOldGroupId.toLowerCase()) || g.groupName.toLowerCase() === rawOldGroup.toLowerCase()
    );
    const oldGroup = matchedSrcGroup ? matchedSrcGroup.groupName : rawOldGroup;
    const oldGroupId = matchedSrcGroup ? matchedSrcGroup.groupId : (rawOldGroupId || cleanSlug(oldGroup, 'general'));
    const oldGroupKey = oldGroupId.toLowerCase();
    const groupSlug = cleanSlug(oldGroupId || oldGroup, 'general');
    const outcomeInfo = classifyStudentOutcome(p);

    let eligibleForPromotion = false;
    let promotionReason = '';
    if (eligibilityMode === PROMOTION_ELIGIBILITY_MODES.ALL_ENROLLED) {
      eligibleForPromotion = true;
      promotionReason = 'All enrolled mode';
    } else if (eligibilityMode === PROMOTION_ELIGIBILITY_MODES.MANUAL) {
      eligibleForPromotion = Boolean(manualSet && manualSet.has(sidLower));
      promotionReason = eligibleForPromotion ? 'Manually selected' : 'Not selected';
    } else {
      eligibleForPromotion = outcomeInfo.outcome === 'passed';
      promotionReason = eligibleForPromotion
        ? 'Passed examination'
        : `Retained (${outcomeInfo.label})`;
    }

    let newBranchId = sourceBranchId;
    let newClassName = sourceClassName;
    let newClassId = sourceClassId;
    let newGroupId = oldGroupId;
    let newGroup = oldGroup;
    let isGroupOverridden = false;
    let hasGroupConflict = false;
    let groupConflictReason = '';
    let isCrossBranch = false;
    let isGraduating = false;
    let proposedNewRoll = oldRoll;

    if (eligibleForPromotion && targetRule) {
      if (targetRule.isGraduating) {
        isGraduating = true;
        newBranchId = sourceBranchId;
        newClassName = 'Graduated';
        newClassId = sourceClassId;
      } else {
        newBranchId = targetRule.targetBranchId;
        newClassName = targetRule.targetClassName;
        newClassId = destClassId;
        isCrossBranch = Boolean(targetRule.isCrossBranch);

        // Resolve destination group ID (never silently pick the first available group!)
        if (!destHasGroups) {
          // Destination class has no active groups configured -> ungrouped assignment
          newGroupId = '';
          newGroup = 'No Group / Unassigned';
        } else {
          const overrideGid = normalizedStudentOverrides[sidLower] || '';
          let candidateGid = '';
          if (overrideGid) {
            candidateGid = overrideGid;
            isGroupOverridden = true;
          } else if (normalizedMode === GROUP_ASSIGNMENT_MODES.MAP_BY_SOURCE) {
            candidateGid = normalizedGroupMappings[oldGroupKey] || '';
          } else {
            candidateGid = cleanTargetGroupId;
          }

          if (!candidateGid || candidateGid === NO_GROUP_VALUE) {
            newGroupId = '';
            newGroup = requireGroupSelection ? '' : oldGroup;
            if (requireGroupSelection) {
              hasGroupConflict = true;
              groupConflictReason = normalizedMode === GROUP_ASSIGNMENT_MODES.MAP_BY_SOURCE
                ? `No destination group mapped for source group "${oldGroup}".`
                : `No destination group selected for ${newClassName}.`;
              unresolvedGroupMappings.add(oldGroup);
            }
          } else {
            const matchedDest = destGroupById.get(candidateGid.toLowerCase());
            if (matchedDest) {
              newGroupId = matchedDest.groupId;
              newGroup = matchedDest.groupName;
            } else {
              newGroupId = candidateGid;
              newGroup = candidateGid;
              hasGroupConflict = true;
              groupConflictReason = `Destination group "${candidateGid}" is invalid for ${newClassName}.`;
              invalidGroupAssignments.push({
                studentId,
                studentName: String(p.name || p.studentName || 'Student').trim(),
                groupId: candidateGid,
                reason: groupConflictReason,
              });
            }
          }
        }

        const effectiveDestGroupSlug = cleanSlug(newGroupId || newGroup || 'general', 'general');
        if (rollStrategy === PROMOTION_ROLL_STRATEGIES.SEQUENTIAL) {
          const gKey = effectiveDestGroupSlug || '__all__';
          if (!sequentialCursorByGroup.has(gKey)) sequentialCursorByGroup.set(gKey, 1);
          const pool = new Set(destOccupiedByGroup.get(gKey) || []);
          const nextRoll = pickNextFreeRoll(pool, padWidth, sequentialCursorByGroup.get(gKey));
          proposedNewRoll = nextRoll;
          sequentialCursorByGroup.set(gKey, parseRollNumber(nextRoll) + 1);
          addOccupied(gKey, nextRoll);
        }
      }
    }

    const newGroupSlug = cleanSlug(newGroupId || newGroup || 'general', 'general');

    rows.push({
      studentId,
      studentName: String(p.name || p.studentName || 'Student').trim(),
      oldBranchId: sourceBranchId,
      oldBranchName: resolvedBranches?.[sourceBranchId]?.name || sourceBranchId,
      oldClassId: sourceClassId,
      oldClassName: sourceClassName,
      oldGroup,
      oldGroupId,
      oldGroupKey,
      groupSlug,
      oldRoll,
      rank: Number.isFinite(Number(p.position)) ? Number(p.position) : null,
      averageMarks: Number(p.averageMarks ?? 0),
      averageGpa: Number(p.averageGpa ?? 0),
      outcome: outcomeInfo.outcome,
      outcomeLabel: outcomeInfo.label,
      eligibleForRoll: false,
      eligibleForPromotion,
      promotionReason,
      proposedNewRoll,
      newRoll: proposedNewRoll,
      newBranchId,
      newBranchName: isGraduating ? 'Alumni / Completed' : (resolvedBranches?.[newBranchId]?.name || newBranchId),
      newClassId,
      newClassName,
      newGroup,
      newGroupId,
      newGroupSlug,
      isGroupOverridden,
      hasGroupConflict,
      groupConflictReason,
      isCrossBranch,
      isGraduating,
      hasConflict: false,
      conflictReason: '',
      statusLabel: hasGroupConflict
        ? 'Group Unassigned'
        : isGraduating
          ? 'Graduating'
          : eligibleForPromotion
            ? (isCrossBranch ? 'Cross-Branch Promote' : 'Promote')
            : (outcomeInfo.outcome === 'pending' || outcomeInfo.outcome === 'absent' || outcomeInfo.outcome === 'withheld')
              ? outcomeInfo.label
              : 'Retained',
    });
  });

  // Add clear group-mapping blockers
  if (destClassObj && destHasGroups && requireGroupSelection) {
    if (unresolvedGroupMappings.size > 0) {
      if (normalizedMode === GROUP_ASSIGNMENT_MODES.MAP_BY_SOURCE) {
        blockers.push(`Missing destination group mapping for source group(s): ${Array.from(unresolvedGroupMappings).join(', ')}.`);
      } else {
        blockers.push(`Please select a destination group for ${targetRule.targetClassName} before executing promotion.`);
      }
    }
  }
  if (invalidGroupAssignments.length > 0) {
    blockers.push(`${invalidGroupAssignments.length} student(s) have an invalid destination group assignment for ${targetRule?.targetClassName || 'destination class'}.`);
  }

  // Collision detection inside destination class scoped by DESTINATION GROUP
  if (rollStrategy !== PROMOTION_ROLL_STRATEGIES.SEQUENTIAL) {
    const assignedDestRollsByGroup = new Map();
    rows.forEach((row) => {
      if (!row.eligibleForPromotion || row.isGraduating) return;
      const gKey = row.newGroupSlug || '__all__';
      const occSet = destOccupiedByGroup.get(gKey) || new Set();
      const normRoll = String(row.newRoll || '').trim().toUpperCase();
      if (normRoll && occSet.has(normRoll)) {
        row.hasConflict = true;
        row.conflictReason = `Roll "${row.newRoll}" already exists in destination class ${row.newClassName} (${row.newGroup || 'Unassigned'}).`;
      }
      if (!assignedDestRollsByGroup.has(gKey)) assignedDestRollsByGroup.set(gKey, new Map());
      if (normRoll) {
        if (!assignedDestRollsByGroup.get(gKey).has(normRoll)) assignedDestRollsByGroup.get(gKey).set(normRoll, []);
        assignedDestRollsByGroup.get(gKey).get(normRoll).push({ studentId: row.studentId, name: row.studentName });
      }
    });

    assignedDestRollsByGroup.forEach((rollMap) => {
      rollMap.forEach((entries, rollUpper) => {
        if (entries.length > 1) {
          entries.forEach((e) => {
            const targetRow = rows.find((r) => r.studentId === e.studentId);
            if (targetRow) {
              targetRow.hasConflict = true;
              targetRow.conflictReason = `Duplicate roll "${rollUpper}" among promoted students in ${targetRow.newClassName} (${targetRow.newGroup || 'Unassigned'}).`;
            }
          });
        }
      });
    });
  }

  if (autoResolveConflicts) {
    const usedByDestGroup = new Map();
    destOccupiedByGroup.forEach((set, gKey) => usedByDestGroup.set(gKey, new Set(set)));
    rows.forEach((r) => {
      if (!r.hasConflict && r.eligibleForPromotion && !r.isGraduating) {
        const gKey = r.newGroupSlug || '__all__';
        if (!usedByDestGroup.has(gKey)) usedByDestGroup.set(gKey, new Set());
        usedByDestGroup.get(gKey).add(String(r.newRoll || '').trim().toUpperCase());
      }
    });
    rows.forEach((r) => {
      if (!r.hasConflict) return;
      const gKey = r.newGroupSlug || '__all__';
      if (!usedByDestGroup.has(gKey)) usedByDestGroup.set(gKey, new Set());
      const pool = usedByDestGroup.get(gKey);
      const resolvedRoll = pickNextFreeRoll(pool, padWidth, 1);
      pool.add(resolvedRoll.toUpperCase());
      r.newRoll = resolvedRoll;
      r.hasConflict = false;
      r.conflictResolvedAutomatically = true;
      r.conflictReason = `Auto-resolved collision → assigned Roll ${resolvedRoll}`;
    });
  }

  rows.forEach((r) => {
    if (r.hasConflict) {
      conflicts.push({
        studentId: r.studentId,
        studentName: r.studentName,
        roll: r.newRoll,
        targetClass: r.newClassName,
        group: r.newGroup || r.oldGroup,
        groupId: r.newGroupId || '',
        reason: r.conflictReason,
      });
    }
  });

  rows.sort((a, b) => {
    const oa = parseRollNumber(a.oldRoll);
    const ob = parseRollNumber(b.oldRoll);
    if (!Number.isNaN(oa) && !Number.isNaN(ob) && oa !== ob) return oa - ob;
    return a.studentName.localeCompare(b.studentName);
  });

  const summary = {
    totalParticipants: rows.length,
    eligibleForPromotion: rows.filter((r) => r.eligibleForPromotion && !r.isGraduating).length,
    graduating: rows.filter((r) => r.isGraduating).length,
    retained: rows.filter((r) => !r.eligibleForPromotion).length,
    crossingBranches: rows.filter((r) => r.isCrossBranch).length,
    conflictingRolls: conflicts.length,
    groupConflicts: rows.filter((r) => r.hasGroupConflict).length,
    incompleteResults: rows.filter((r) => r.outcome === 'pending' || r.outcome === 'absent' || r.outcome === 'withheld').length,
  };

  const operationId = `classpromo_${cleanSlug(examId, 'exam')}_${Date.now()}`;

  return {
    operationId,
    operationType: POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION,
    examId,
    examName,
    sourceSession: effectiveSourceSession,
    targetSession: effectiveTargetSession,
    rankPromotionEnabled: false,
    classPromotionEnabled: true,
    eligibilityMode,
    rollStrategy,
    groupAssignmentMode: normalizedMode,
    targetGroupId: cleanTargetGroupId,
    targetGroupName: destGroupById.get(cleanTargetGroupId.toLowerCase())?.groupName || '',
    groupMappings: { ...normalizedGroupMappings },
    studentGroupOverrides: { ...normalizedStudentOverrides },
    requireGroupSelection,
    unresolvedGroupMappings: Array.from(unresolvedGroupMappings),
    autoResolveConflicts,
    sourceBranchId,
    sourceClassId,
    sourceClassName,
    sourceGroups,
    targetRule,
    destinationGroups,
    rows,
    summary,
    conflicts,
    blockers,
    isReadyToExecute: blockers.length === 0 && conflicts.length === 0 && (summary.eligibleForPromotion > 0 || summary.graduating > 0),
  };
}

/**
 * Pure transformation for INDEPENDENT ROLL REARRANGEMENT.
 * Strictly updates ONLY `roll` in the student's current class.
 * Never changes className, branchId, group, section, or academicSession.
 */
export function applyRollRearrangementToClasses({
  classes = [],
  preview,
  actorId = 'admin',
  actorName = 'Administrator',
  timestamp = new Date().toISOString(),
}) {
  const nextClasses = (classes || []).map((c) => ({
    ...c,
    students: Array.isArray(c.students) ? c.students.map((s) => ({ ...s })) : [],
  }));

  const studentUpdates = [];
  const historyEntries = [];
  const skipped = [];

  (preview?.rows || []).forEach((row) => {
    if (!row.eligibleForRoll) {
      skipped.push({ studentId: row.studentId, studentName: row.studentName, reason: row.statusLabel || 'Not eligible for roll update' });
      return;
    }

    const located = locateStudentAcrossClasses(nextClasses, row.studentId, row.oldRoll, row.studentName);
    if (!located) {
      skipped.push({ studentId: row.studentId, studentName: row.studentName, reason: 'Student record not found in any class roster.' });
      return;
    }

    const { classIndex, studentIndex, cls, student: originalStudent } = located;
    const currentBranchId = normalizeBranchId(cls.branchId || cls.branchKey || getBranchKeyByClass(cls));
    const currentClassName = String(cls.className || cls.name || '').trim();
    const prevRoll = String(originalStudent.roll ?? row.oldRoll ?? '').trim();

    const enrollmentRecord = {
      operationId: preview.operationId,
      operationType: POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT,
      examId: preview.examId,
      examName: preview.examName,
      fromSession: originalStudent.academicSession || preview.sourceSession,
      toSession: originalStudent.academicSession || preview.sourceSession,
      fromBranchId: currentBranchId,
      fromClassName: currentClassName,
      fromRoll: prevRoll,
      toBranchId: currentBranchId,
      toClassName: currentClassName,
      toRoll: row.newRoll,
      rank: row.rank,
      actionType: 'roll_rearrangement',
      changedAt: timestamp,
      changedBy: actorName,
    };

    const existingHistory = Array.isArray(originalStudent.enrollmentHistory) ? originalStudent.enrollmentHistory : [];

    // STRICT: Only update roll number and roll-rearrangement metadata.
    const updatedStudent = {
      ...originalStudent,
      studentId: originalStudent.studentId || originalStudent.id || row.studentId,
      id: originalStudent.id || originalStudent.studentId || row.studentId,
      roll: row.newRoll,
      lastRollRearrangementOperationId: preview.operationId,
      lastRollRearrangementExamId: preview.examId,
      enrollmentHistory: [enrollmentRecord, ...existingHistory].slice(0, 30),
      updatedAt: timestamp,
    };

    nextClasses[classIndex].students[studentIndex] = updatedStudent;
    studentUpdates.push(updatedStudent);

    historyEntries.push({
      operationId: preview.operationId,
      operationType: POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT,
      examId: preview.examId,
      academicSession: originalStudent.academicSession || preview.sourceSession,
      studentId: updatedStudent.studentId,
      studentName: updatedStudent.name || row.studentName,
      oldBranch: currentBranchId,
      newBranch: currentBranchId,
      oldClass: currentClassName,
      newClass: currentClassName,
      oldGroup: row.currentGroup || row.oldGroup,
      oldRoll: prevRoll,
      newRoll: row.newRoll,
      oldStatus: originalStudent.status || 'active',
      newStatus: updatedStudent.status || 'active',
      finalRank: row.rank,
      wasPromoted: false,
      wasGraduated: false,
      wasRollRearranged: true,
      timestamp,
      initiatedBy: actorName,
      initiatedById: actorId,
    });
  });

  nextClasses.forEach((cls) => {
    if (Array.isArray(cls.students)) {
      cls.students.sort((a, b) => {
        const ra = parseRollNumber(a.roll);
        const rb = parseRollNumber(b.roll);
        if (!Number.isNaN(ra) && !Number.isNaN(rb) && ra !== rb) return ra - rb;
        return String(a.roll || '').localeCompare(String(b.roll || ''), undefined, { numeric: true });
      });
    }
  });

  return { nextClasses, studentUpdates, historyEntries, skipped };
}

/**
 * Pure transformation for INDEPENDENT CLASS PROMOTION.
 * Moves eligible students to destination class/branch/session (or marks graduating).
 * Never triggers independent rank-based roll rearrangement.
 */
export function applyClassPromotionToClasses({
  classes = [],
  preview,
  actorId = 'admin',
  actorName = 'Administrator',
  timestamp = new Date().toISOString(),
}) {
  const res = applyPostExamPlanToClasses({
    classes,
    preview,
    actorId,
    actorName,
    timestamp,
  });

  // Annotate class-promotion-specific tracking fields without altering existing guarantees
  const opId = preview?.operationId;
  const exId = preview?.examId;
  res.studentUpdates.forEach((stu) => {
    stu.lastClassPromotionOperationId = opId;
    stu.lastClassPromotionExamId = exId;
  });
  res.nextClasses.forEach((cls) => {
    if (!Array.isArray(cls.students)) return;
    cls.students.forEach((stu) => {
      if (stu.lastPromotionOperationId === opId) {
        stu.lastClassPromotionOperationId = opId;
        stu.lastClassPromotionExamId = exId;
      }
    });
  });
  res.historyEntries.forEach((entry) => {
    entry.operationType = POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION;
  });
  return res;
}

/**
 * Builds the complete Post-Exam Academic Action Preview (Steps 1–9).
 * Kept intact for backward compatibility with existing callers.
 *
 * Returns:
 *   {
 *     operationId, examId, examName, sourceSession, targetSession,
 *     rankPromotionEnabled, classPromotionEnabled, eligibilityMode,
 *     sourceBranchId, sourceClassName, targetRule,
 *     rows, summary, conflicts, blockers, isReadyToExecute
 *   }
 */
export function buildPostExamPromotionPreview({
  exam,
  evaluatedParticipants = [],
  classes = [],
  customProgressionMappings = {},
  schoolProfile = null,
  rankPromotionEnabledOverride = null,
  classPromotionEnabledOverride = null,
  eligibilityMode = PROMOTION_ELIGIBILITY_MODES.PASSED_ONLY,
  manualSelectionIds = null,
  targetSession = '',
  sourceSession = '',
  autoResolveConflicts = false,
  padWidth = 2,
}) {
  const cfg = normalizePostExamConfig(exam);
  const rankEnabled = rankPromotionEnabledOverride !== null ? Boolean(rankPromotionEnabledOverride) : cfg.rankPromotionEnabled;
  const classEnabled = classPromotionEnabledOverride !== null ? Boolean(classPromotionEnabledOverride) : cfg.classPromotionEnabled;

  const examId = String(exam?.examId || exam?.id || exam?.key || '').trim();
  const examName = String(exam?.examName || exam?.name || 'Examination').trim();
  const sourceClassName = String(exam?.targetClass || '').trim();
  const sourceBranchId = normalizeBranchId(exam?.branchId || exam?.branchKey || getBranchKeyByClass(sourceClassName));
  const resolvedBranches = getResolvedBranches(schoolProfile);

  const progressionMap = resolveEffectiveProgressionMap(classes, customProgressionMappings, schoolProfile);
  const progressionKey = buildProgressionKey(sourceBranchId, sourceClassName);
  const targetRule = progressionMap[progressionKey] || null;

  const blockers = [];
  if (!rankEnabled && !classEnabled) {
    blockers.push('Neither Rank-Based Roll Promotion nor Class Promotion is enabled.');
  }
  if (classEnabled && !targetRule) {
    blockers.push(`No progression mapping is configured for ${resolvedBranches?.[sourceBranchId]?.name || sourceBranchId} — ${sourceClassName}. Please configure a destination class before promoting.`);
  }
  if (classEnabled && targetRule && !targetRule.isGraduating) {
    const destExists = (classes || []).some(
      (c) =>
        normalizeBranchId(c.branchId || c.branchKey || getBranchKeyByClass(c)) === targetRule.targetBranchId &&
        isSameClass(c.className || c.name, targetRule.targetClassName)
    );
    if (!destExists) {
      blockers.push(`Destination class "${targetRule.targetClassName}" (${resolvedBranches?.[targetRule.targetBranchId]?.name || targetRule.targetBranchId}) does not exist in your class configuration.`);
    }
  }

  const effectiveSourceSession = String(sourceSession || exam?.academicSession || exam?.sessionId || new Date().getFullYear()).trim();
  const effectiveTargetSession = String(
    targetSession || cfg.targetSession || (Number.isFinite(parseInt(effectiveSourceSession, 10)) ? String(parseInt(effectiveSourceSession, 10) + 1) : effectiveSourceSession)
  ).trim();

  // Step 1 & 2: Compute rank-based roll assignments using authoritative `position`
  const { newRollByStudentId, tiedKeys } = buildRankBasedRollPlan({
    evaluatedParticipants,
    padWidth,
  });

  // Identify existing active students in the destination class (for collision detection)
  const destClassObj = classEnabled && targetRule && !targetRule.isGraduating
    ? (classes || []).find(
        (c) =>
          normalizeBranchId(c.branchId || c.branchKey || getBranchKeyByClass(c)) === targetRule.targetBranchId &&
          isSameClass(c.className || c.name, targetRule.targetClassName)
      )
    : null;

  const destOccupiedByGroup = new Map(); // groupSlug -> Set<rollUpper>
  const addOccupied = (groupSlug, rollVal) => {
    const gKey = groupSlug || '__all__';
    if (!destOccupiedByGroup.has(gKey)) destOccupiedByGroup.set(gKey, new Set());
    const clean = String(rollVal || '').trim().toUpperCase();
    if (clean) destOccupiedByGroup.get(gKey).add(clean);
  };

  if (destClassObj && Array.isArray(destClassObj.students)) {
    destClassObj.students.forEach((st) => {
      if (!isStudentActive(st)) return;
      const gSlug = cleanSlug(extractGroupLabel(st.group || st.section), 'general');
      addOccupied(gSlug, st.roll);
    });
  }

  // Also track rolls occupied by non-moving (retained) students in the source class when Rank Promotion is ON without Class Promotion
  const manualSet = manualSelectionIds instanceof Set
    ? manualSelectionIds
    : Array.isArray(manualSelectionIds)
      ? new Set(manualSelectionIds.map((id) => String(id).trim().toLowerCase()))
      : null;

  const rows = [];
  const conflicts = [];

  const assignedDestRollsByGroup = new Map();
  const trackAssignedDest = (groupSlug, rollVal, studentId, name) => {
    const gKey = groupSlug || '__all__';
    if (!assignedDestRollsByGroup.has(gKey)) assignedDestRollsByGroup.set(gKey, new Map());
    const clean = String(rollVal || '').trim().toUpperCase();
    if (!clean) return;
    if (!assignedDestRollsByGroup.get(gKey).has(clean)) {
      assignedDestRollsByGroup.get(gKey).set(clean, []);
    }
    assignedDestRollsByGroup.get(gKey).get(clean).push({ studentId, name });
  };

  evaluatedParticipants.forEach((p) => {
    const studentId = String(p.studentId || p.id || resolveStudentId(p, exam?.classId, p.groupId)).trim();
    const sidLower = studentId.toLowerCase();
    const oldRoll = String(p.roll || '').trim();
    const oldGroup = extractGroupLabel(p.group || p.section) || 'General';
    const groupSlug = cleanSlug(oldGroup, 'general');
    const outcomeInfo = classifyStudentOutcome(p);
    const rankEntry = newRollByStudentId.get(sidLower) || null;
    const isTied = Boolean(rankEntry?.isTied || tiedKeys.has(String(p.key || p.studentId || '')));

    // Determine promotion eligibility
    let eligibleForPromotion = false;
    let promotionReason = '';
    if (!classEnabled) {
      eligibleForPromotion = false;
      promotionReason = 'Class promotion disabled';
    } else if (eligibilityMode === PROMOTION_ELIGIBILITY_MODES.ALL_ENROLLED) {
      eligibleForPromotion = true;
      promotionReason = 'All enrolled mode';
    } else if (eligibilityMode === PROMOTION_ELIGIBILITY_MODES.MANUAL) {
      eligibleForPromotion = Boolean(manualSet && manualSet.has(sidLower));
      promotionReason = eligibleForPromotion ? 'Manually selected' : 'Not selected';
    } else {
      eligibleForPromotion = outcomeInfo.outcome === 'passed';
      promotionReason = eligibleForPromotion
        ? 'Passed examination'
        : `Retained (${outcomeInfo.label})`;
    }

    // Determine roll reassignment eligibility
    const eligibleForRoll = rankEnabled && Boolean(rankEntry);
    const proposedNewRoll = eligibleForRoll ? rankEntry.newRoll : oldRoll;

    // Determine destination branch/class
    let newBranchId = sourceBranchId;
    let newClassName = sourceClassName;
    let isCrossBranch = false;
    let isGraduating = false;

    if (eligibleForPromotion && targetRule) {
      if (targetRule.isGraduating) {
        isGraduating = true;
        newBranchId = sourceBranchId;
        newClassName = 'Graduated';
      } else {
        newBranchId = targetRule.targetBranchId;
        newClassName = targetRule.targetClassName;
        isCrossBranch = Boolean(targetRule.isCrossBranch);
      }
    }

    rows.push({
      studentId,
      studentName: String(p.name || p.studentName || 'Student').trim(),
      oldBranchId: sourceBranchId,
      oldBranchName: resolvedBranches?.[sourceBranchId]?.name || sourceBranchId,
      oldClassName: sourceClassName,
      oldGroup,
      groupSlug,
      oldRoll,
      rank: rankEntry?.rank ?? (Number.isFinite(Number(p.position)) ? Number(p.position) : null),
      isTied,
      averageMarks: Number(p.averageMarks ?? 0),
      averageGpa: Number(p.averageGpa ?? 0),
      outcome: outcomeInfo.outcome,
      outcomeLabel: outcomeInfo.label,
      eligibleForRoll,
      eligibleForPromotion,
      promotionReason,
      proposedNewRoll,
      newRoll: proposedNewRoll,
      newBranchId,
      newBranchName: isGraduating ? 'Alumni / Completed' : (resolvedBranches?.[newBranchId]?.name || newBranchId),
      newClassName,
      isCrossBranch,
      isGraduating,
      hasConflict: false,
      conflictReason: '',
      statusLabel: isGraduating
        ? 'Graduating'
        : eligibleForPromotion && eligibleForRoll
          ? (isCrossBranch ? 'Rank + Cross-Branch Promote' : 'Rank + Promote')
          : eligibleForPromotion
            ? (isCrossBranch ? 'Cross-Branch Promote' : 'Promote')
            : eligibleForRoll
              ? 'Roll Update Only'
              : (outcomeInfo.outcome === 'pending' || outcomeInfo.outcome === 'absent' || outcomeInfo.outcome === 'withheld')
                ? outcomeInfo.label
                : 'Retained',
    });
  });

  // Step 3 & 8: Collision Detection for destination class & same-class updates
  const movingToDestIds = new Set(rows.filter((r) => r.eligibleForPromotion && !r.isGraduating).map((r) => r.studentId.toLowerCase()));

  // Track occupied rolls inside the destination roster (existing dest students + promoted students)
  rows.forEach((row) => {
    if (!row.eligibleForPromotion || row.isGraduating) return;
    const gKey = row.groupSlug || '__all__';
    const occSet = destOccupiedByGroup.get(gKey) || new Set();
    const normRoll = String(row.newRoll || '').trim().toUpperCase();
    if (normRoll && occSet.has(normRoll)) {
      row.hasConflict = true;
      row.conflictReason = `Roll "${row.newRoll}" already exists in destination class ${row.newClassName} (${row.oldGroup}).`;
    }
    trackAssignedDest(gKey, row.newRoll, row.studentId, row.studentName);
  });

  // Detect collisions between two promoted students targeting the same group with the same roll
  assignedDestRollsByGroup.forEach((rollMap, gKey) => {
    rollMap.forEach((entries, rollUpper) => {
      if (entries.length > 1) {
        entries.forEach((e) => {
          const targetRow = rows.find((r) => r.studentId === e.studentId);
          if (targetRow) {
            targetRow.hasConflict = true;
            targetRow.conflictReason = `Duplicate roll "${rollUpper}" among promoted students in ${targetRow.newClassName} (${targetRow.oldGroup}).`;
          }
        });
      }
    });
  });

  // Detect collisions for Rank-Only students vs retained students who keep their old roll
  if (rankEnabled) {
    const sourceStayingRows = rows.filter((r) => !r.eligibleForPromotion);
    const stayingByGroup = new Map();
    sourceStayingRows.forEach((r) => {
      if (r.eligibleForRoll) return; // these already got unique sequential rolls
      const gKey = r.groupSlug || '__all__';
      if (!stayingByGroup.has(gKey)) stayingByGroup.set(gKey, new Set());
      if (r.oldRoll) stayingByGroup.get(gKey).add(r.oldRoll.toUpperCase());
    });

    rows.forEach((r) => {
      if (!r.eligibleForRoll || r.eligibleForPromotion) return;
      const gKey = r.groupSlug || '__all__';
      const stayingSet = stayingByGroup.get(gKey);
      if (stayingSet && stayingSet.has(String(r.newRoll || '').trim().toUpperCase())) {
        r.hasConflict = true;
        r.conflictReason = `New roll "${r.newRoll}" conflicts with retained student roll in ${r.oldClassName} (${r.oldGroup}).`;
      }
    });
  }

  // Optional deterministic auto-resolution when admin toggles it on
  if (autoResolveConflicts) {
    const usedByDestGroup = new Map();
    destOccupiedByGroup.forEach((set, gKey) => usedByDestGroup.set(gKey, new Set(set)));
    rows.forEach((r) => {
      if (!r.hasConflict) {
        if (r.eligibleForPromotion && !r.isGraduating) {
          const gKey = r.groupSlug || '__all__';
          if (!usedByDestGroup.has(gKey)) usedByDestGroup.set(gKey, new Set());
          usedByDestGroup.get(gKey).add(String(r.newRoll || '').trim().toUpperCase());
        }
      }
    });

    rows.forEach((r) => {
      if (!r.hasConflict) return;
      const gKey = r.groupSlug || '__all__';
      if (!usedByDestGroup.has(gKey)) usedByDestGroup.set(gKey, new Set());
      const pool = usedByDestGroup.get(gKey);
      if (!r.eligibleForPromotion) {
        // include staying rolls in pool
        rows.filter((x) => !x.eligibleForPromotion && x.groupSlug === r.groupSlug && x.studentId !== r.studentId)
          .forEach((x) => pool.add(String(x.newRoll || x.oldRoll || '').trim().toUpperCase()));
      }
      const resolvedRoll = pickNextFreeRoll(pool, padWidth, 1);
      pool.add(resolvedRoll.toUpperCase());
      r.newRoll = resolvedRoll;
      r.hasConflict = false;
      r.conflictResolvedAutomatically = true;
      r.conflictReason = `Auto-resolved collision → assigned Roll ${resolvedRoll}`;
    });
  }

  rows.forEach((r) => {
    if (r.hasConflict) {
      conflicts.push({
        studentId: r.studentId,
        studentName: r.studentName,
        roll: r.newRoll,
        targetClass: r.newClassName,
        group: r.oldGroup,
        reason: r.conflictReason,
      });
    }
  });

  // Sort preview rows by rank (asc), then old roll (asc)
  rows.sort((a, b) => {
    const ra = a.rank ?? 999999;
    const rb = b.rank ?? 999999;
    if (ra !== rb) return ra - rb;
    const oa = parseRollNumber(a.oldRoll);
    const ob = parseRollNumber(b.oldRoll);
    if (!Number.isNaN(oa) && !Number.isNaN(ob) && oa !== ob) return oa - ob;
    return a.studentName.localeCompare(b.studentName);
  });

  const summary = {
    totalParticipants: rows.length,
    eligibleForRoll: rows.filter((r) => r.eligibleForRoll).length,
    eligibleForPromotion: rows.filter((r) => r.eligibleForPromotion && !r.isGraduating).length,
    graduating: rows.filter((r) => r.isGraduating).length,
    notEligible: rows.filter((r) => !r.eligibleForRoll && !r.eligibleForPromotion).length,
    retained: rows.filter((r) => classEnabled && !r.eligibleForPromotion).length,
    crossingBranches: rows.filter((r) => r.isCrossBranch).length,
    conflictingRolls: conflicts.length,
    missingRanks: rows.filter((r) => r.rank === null).length,
    tiedRanks: rows.filter((r) => r.isTied).length,
    incompleteResults: rows.filter((r) => r.outcome === 'pending' || r.outcome === 'absent' || r.outcome === 'withheld').length,
    existingDestinationCount: movingToDestIds.size,
  };

  const operationId = `promo_${cleanSlug(examId, 'exam')}_${Date.now()}`;

  return {
    operationId,
    examId,
    examName,
    sourceSession: effectiveSourceSession,
    targetSession: effectiveTargetSession,
    rankPromotionEnabled: rankEnabled,
    classPromotionEnabled: classEnabled,
    eligibilityMode,
    sourceBranchId,
    sourceClassName,
    targetRule,
    rows,
    summary,
    conflicts,
    blockers,
    isReadyToExecute: blockers.length === 0 && conflicts.length === 0 && (summary.eligibleForRoll > 0 || summary.eligibleForPromotion > 0 || summary.graduating > 0),
  };
}

/**
 * Pure transformation: applies a confirmed promotion preview to the `classes` array.
 * Returns `{ nextClasses, studentUpdates, historyEntries, skipped }`.
 *
 * Guarantees:
 *  - Stable `studentId` / `id` / user associations are preserved.
 *  - Appends `enrollmentHistory` entry on each updated student.
 *  - Graduating students remain in their final class with `status: 'graduated'` (never deleted).
 */
export function applyPostExamPlanToClasses({
  classes = [],
  preview,
  actorId = 'admin',
  actorName = 'Administrator',
  timestamp = new Date().toISOString(),
}) {
  const nextClasses = (classes || []).map((c) => ({
    ...c,
    students: Array.isArray(c.students) ? c.students.map((s) => ({ ...s })) : [],
  }));

  const studentUpdates = [];
  const historyEntries = [];
  const skipped = [];

  const findClassIndex = (branchId, className) =>
    nextClasses.findIndex(
      (c) =>
        normalizeBranchId(c.branchId || c.branchKey || getBranchKeyByClass(c)) === normalizeBranchId(branchId) &&
        isSameClass(c.className || c.name, className)
    );

  const findStudentInClass = (clsObj, row) => {
    if (!clsObj || !Array.isArray(clsObj.students)) return -1;
    const targetId = String(row.studentId || '').trim().toLowerCase();
    const byId = clsObj.students.findIndex((s) => {
      const sId = String(s.studentId || s.id || s.userId || '').trim().toLowerCase();
      return sId && sId === targetId;
    });
    if (byId >= 0) return byId;

    // Fallback by roll + name
    const tRoll = String(row.oldRoll || '').trim().toLowerCase();
    const tName = String(row.studentName || '').trim().toLowerCase();
    return clsObj.students.findIndex(
      (s) =>
        String(s.roll || '').trim().toLowerCase() === tRoll &&
        String(s.name || s.studentName || '').trim().toLowerCase() === tName
    );
  };

  (preview?.rows || []).forEach((row) => {
    if (!row.eligibleForRoll && !row.eligibleForPromotion) {
      skipped.push({ studentId: row.studentId, studentName: row.studentName, reason: row.promotionReason || 'No change' });
      return;
    }

    const srcIdx = findClassIndex(row.oldBranchId, row.oldClassName);
    if (srcIdx < 0) {
      skipped.push({ studentId: row.studentId, studentName: row.studentName, reason: `Source class "${row.oldClassName}" not found.` });
      return;
    }

    const srcClass = nextClasses[srcIdx];
    const stuIdx = findStudentInClass(srcClass, row);
    if (stuIdx < 0) {
      skipped.push({ studentId: row.studentId, studentName: row.studentName, reason: `Student record not found in ${row.oldClassName}.` });
      return;
    }

    const originalStudent = srcClass.students[stuIdx];
    const origClassId = String(srcClass.classId || srcClass.id || row.oldClassId || cleanSlug(row.oldClassName, 'class')).trim();
    const origGroupLabel = extractGroupLabel(originalStudent.group || originalStudent.section) || row.oldGroup || 'General';
    const origGroupId = String(originalStudent.groupId || row.oldGroupId || cleanSlug(origGroupLabel, 'general')).trim();
    const origSection = originalStudent.section !== undefined ? String(originalStudent.section || '') : undefined;

    let destClassObj = null;
    let destClassId = origClassId;
    let resolvedNewGroupLabel = origGroupLabel;
    let resolvedNewGroupId = origGroupId;
    let resolvedNewSection = origSection;

    if (row.eligibleForPromotion && !row.isGraduating) {
      const destIdx = findClassIndex(row.newBranchId, row.newClassName);
      if (destIdx < 0) {
        skipped.push({ studentId: row.studentId, studentName: row.studentName, reason: `Destination class "${row.newClassName}" not found.` });
        return;
      }
      destClassObj = nextClasses[destIdx];
      destClassId = String(destClassObj.classId || destClassObj.id || row.newClassId || cleanSlug(row.newClassName, 'class')).trim();

      // Independent server/engine validation of destination group ID against the destination class
      const destActiveGroups = getDestinationClassGroups(nextClasses, row.newBranchId, row.newClassName);
      if (destActiveGroups.length > 0) {
        if (row.newGroupId) {
          const matchedDestGroup = destActiveGroups.find(
            (g) => g.groupId.toLowerCase() === String(row.newGroupId).trim().toLowerCase()
          );
          if (!matchedDestGroup) {
            skipped.push({
              studentId: row.studentId,
              studentName: row.studentName,
              reason: `Destination group "${row.newGroupId}" does not belong to class "${row.newClassName}".`,
            });
            return;
          }
          resolvedNewGroupId = matchedDestGroup.groupId;
          resolvedNewGroupLabel = matchedDestGroup.groupName;
          resolvedNewSection = origSection !== undefined ? matchedDestGroup.groupName : undefined;
        } else if (preview?.requireGroupSelection) {
          skipped.push({
            studentId: row.studentId,
            studentName: row.studentName,
            reason: `Missing required destination group assignment for class "${row.newClassName}".`,
          });
          return;
        } else {
          // Legacy caller without group selection: preserve existing student group
          resolvedNewGroupId = origGroupId;
          resolvedNewGroupLabel = origGroupLabel;
          resolvedNewSection = origSection;
        }
      } else {
        // Destination class has no active groups configured
        resolvedNewGroupId = '';
        resolvedNewGroupLabel = '';
        resolvedNewSection = origSection !== undefined ? '' : undefined;
      }
    }

    const enrollmentRecord = {
      operationId: preview.operationId,
      examId: preview.examId,
      examName: preview.examName,
      fromSession: preview.sourceSession,
      toSession: preview.targetSession,
      fromBranchId: row.oldBranchId,
      fromClassId: origClassId,
      fromClassName: row.oldClassName,
      fromGroup: origGroupLabel,
      fromGroupId: origGroupId,
      fromRoll: originalStudent.roll || row.oldRoll,
      toBranchId: row.newBranchId,
      toClassId: row.isGraduating ? origClassId : destClassId,
      toClassName: row.isGraduating ? row.oldClassName : row.newClassName,
      toGroup: row.isGraduating ? origGroupLabel : resolvedNewGroupLabel,
      toGroupId: row.isGraduating ? origGroupId : resolvedNewGroupId,
      toRoll: row.newRoll,
      rank: row.rank,
      actionType: row.isGraduating
        ? 'graduated'
        : row.eligibleForPromotion && row.eligibleForRoll
          ? 'rank_and_class'
          : row.eligibleForPromotion
            ? 'class_only'
            : 'rank_only',
      changedAt: timestamp,
      changedBy: actorName,
    };

    const existingHistory = Array.isArray(originalStudent.enrollmentHistory) ? originalStudent.enrollmentHistory : [];

    const isMoving = Boolean(row.eligibleForPromotion && !row.isGraduating);
    const updatedStudent = {
      ...originalStudent,
      studentId: originalStudent.studentId || originalStudent.id || row.studentId,
      id: originalStudent.id || originalStudent.studentId || row.studentId,
      roll: row.eligibleForRoll ? row.newRoll : (row.newRoll || originalStudent.roll),
      className: isMoving ? row.newClassName : (originalStudent.className || row.oldClassName),
      class: isMoving ? row.newClassName : (originalStudent.class || originalStudent.className || row.oldClassName),
      classId: isMoving ? destClassId : (originalStudent.classId || origClassId),
      branchId: isMoving ? row.newBranchId : (originalStudent.branchId || row.oldBranchId),
      group: isMoving ? resolvedNewGroupLabel : (originalStudent.group ?? origGroupLabel),
      groupId: isMoving ? resolvedNewGroupId : (originalStudent.groupId ?? origGroupId),
      ...(resolvedNewSection !== undefined ? { section: isMoving ? resolvedNewSection : originalStudent.section } : {}),
      academicSession: row.eligibleForPromotion ? preview.targetSession : (originalStudent.academicSession || preview.sourceSession),
      ...(row.isGraduating ? { status: 'graduated', graduatedAt: timestamp, graduatedFromExamId: preview.examId } : {}),
      lastPromotionOperationId: preview.operationId,
      lastPromotionExamId: preview.examId,
      enrollmentHistory: [enrollmentRecord, ...existingHistory].slice(0, 30),
      updatedAt: timestamp,
    };

    if (isMoving) {
      const destIdx = findClassIndex(row.newBranchId, row.newClassName);
      // Remove from source class roster and add to destination class roster
      srcClass.students.splice(stuIdx, 1);
      if (!Array.isArray(nextClasses[destIdx].students)) {
        nextClasses[destIdx].students = [];
      }
      nextClasses[destIdx].students.push(updatedStudent);
    } else {
      // Update in place (Rank-only or Graduating)
      srcClass.students[stuIdx] = updatedStudent;
    }

    studentUpdates.push(updatedStudent);
    historyEntries.push({
      operationId: preview.operationId,
      examId: preview.examId,
      academicSession: preview.targetSession,
      studentId: updatedStudent.studentId,
      studentName: updatedStudent.name || row.studentName,
      oldBranch: row.oldBranchId,
      newBranch: row.isGraduating ? row.oldBranchId : row.newBranchId,
      oldClassId: origClassId,
      newClassId: row.isGraduating ? origClassId : destClassId,
      oldClass: row.oldClassName,
      newClass: row.isGraduating ? row.oldClassName : row.newClassName,
      oldGroup: origGroupLabel,
      oldGroupId: origGroupId,
      newGroup: row.isGraduating ? origGroupLabel : resolvedNewGroupLabel,
      newGroupId: row.isGraduating ? origGroupId : resolvedNewGroupId,
      ...(origSection !== undefined ? { oldSection: origSection, newSection: isMoving ? resolvedNewSection : origSection } : {}),
      oldRoll: originalStudent.roll || row.oldRoll,
      newRoll: updatedStudent.roll,
      oldStatus: originalStudent.status || 'active',
      newStatus: updatedStudent.status || 'active',
      finalRank: row.rank,
      wasPromoted: isMoving,
      wasGraduated: Boolean(row.isGraduating),
      isGroupOverridden: Boolean(row.isGroupOverridden),
      timestamp,
      initiatedBy: actorName,
      initiatedById: actorId,
    });
  });

  // Sort each affected class's student roster by numeric roll ascending
  nextClasses.forEach((cls) => {
    if (Array.isArray(cls.students)) {
      cls.students.sort((a, b) => {
        const ra = parseRollNumber(a.roll);
        const rb = parseRollNumber(b.roll);
        if (!Number.isNaN(ra) && !Number.isNaN(rb) && ra !== rb) return ra - rb;
        return String(a.roll || '').localeCompare(String(b.roll || ''), undefined, { numeric: true });
      });
    }
  });

  return { nextClasses, studentUpdates, historyEntries, skipped };
}

/**
 * Pure rollback transformation: restores students from a completed operation
 * independently without undoing unrelated operations of the other type.
 *
 * - Rolling back a ROLL_REARRANGEMENT restores ONLY roll numbers (even if the
 *   student was later promoted to another class).
 * - Rolling back a CLASS_PROMOTION restores class/branch/session/status, and
 *   restores roll ONLY if no newer Roll Rearrangement modified the student's roll.
 */
export function reversePostExamPlanOnClasses({
  classes = [],
  operation,
  actorName = 'Administrator',
  timestamp = new Date().toISOString(),
}) {
  const nextClasses = (classes || []).map((c) => ({
    ...c,
    students: Array.isArray(c.students) ? c.students.map((s) => ({ ...s })) : [],
  }));

  const restored = [];
  const conflicts = [];
  const entries = Array.isArray(operation?.entries) ? operation.entries : [];
  const opType = inferOperationType(operation);

  const findClassIndex = (branchId, className) =>
    nextClasses.findIndex(
      (c) =>
        normalizeBranchId(c.branchId || c.branchKey || getBranchKeyByClass(c)) === normalizeBranchId(branchId) &&
        isSameClass(c.className || c.name, className)
    );

  entries.forEach((entry) => {
    if (opType === POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT) {
      // Find student wherever they currently reside (supports rollback even after a subsequent Class Promotion)
      const located = locateStudentAcrossClasses(nextClasses, entry.studentId, entry.newRoll, entry.studentName);
      if (!located) {
        conflicts.push({
          studentId: entry.studentId,
          studentName: entry.studentName,
          reason: 'Student no longer present in any class roster.',
        });
        return;
      }
      const { classIndex, studentIndex, student: currentStudent } = located;
      if (
        currentStudent.lastRollRearrangementOperationId &&
        currentStudent.lastRollRearrangementOperationId !== operation.operationId
      ) {
        conflicts.push({
          studentId: entry.studentId,
          studentName: entry.studentName,
          reason: `Student roll was subsequently modified by another roll rearrangement (${currentStudent.lastRollRearrangementOperationId}).`,
        });
        return;
      }
      const restoredStudent = {
        ...currentStudent,
        roll: entry.oldRoll,
        lastRollRearrangementOperationId: null,
        lastReversedRollOperationId: operation.operationId,
        updatedAt: timestamp,
        enrollmentHistory: [
          {
            operationId: `rev_${operation.operationId}`,
            operationType: POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT,
            actionType: 'rollback_roll',
            reversedOperationId: operation.operationId,
            fromClassName: located.cls.className || located.cls.name,
            fromRoll: currentStudent.roll,
            toClassName: located.cls.className || located.cls.name,
            toRoll: entry.oldRoll,
            changedAt: timestamp,
            changedBy: actorName,
          },
          ...(Array.isArray(currentStudent.enrollmentHistory) ? currentStudent.enrollmentHistory : []),
        ].slice(0, 30),
      };
      nextClasses[classIndex].students[studentIndex] = restoredStudent;
      restored.push(restoredStudent);
      return;
    }

    // CLASS_PROMOTION or legacy COMBINED rollback
    const currIdx = findClassIndex(entry.newBranch, entry.newClass);
    const origIdx = findClassIndex(entry.oldBranch, entry.oldClass);
    if (currIdx < 0 || origIdx < 0) {
      conflicts.push({
        studentId: entry.studentId,
        studentName: entry.studentName,
        reason: 'Source or destination class no longer exists.',
      });
      return;
    }

    const currClass = nextClasses[currIdx];
    const stuIdx = currClass.students.findIndex(
      (s) => String(s.studentId || s.id || '').trim().toLowerCase() === String(entry.studentId || '').trim().toLowerCase()
    );
    if (stuIdx < 0) {
      conflicts.push({
        studentId: entry.studentId,
        studentName: entry.studentName,
        reason: `Student no longer present in ${entry.newClass}.`,
      });
      return;
    }

    const currentStudent = currClass.students[stuIdx];
    const trackedPromoOp = currentStudent.lastClassPromotionOperationId || currentStudent.lastPromotionOperationId;
    if (trackedPromoOp && trackedPromoOp !== operation.operationId) {
      conflicts.push({
        studentId: entry.studentId,
        studentName: entry.studentName,
        reason: `Student was subsequently modified by another operation (${trackedPromoOp}).`,
      });
      return;
    }

    // Preserve a roll number changed by an independent Roll Rearrangement that ran after this promotion
    const hasNewerIndependentRoll =
      opType === POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION &&
      currentStudent.lastRollRearrangementOperationId &&
      currentStudent.lastRollRearrangementOperationId !== operation.operationId;

    const restoredStudent = {
      ...currentStudent,
      roll: hasNewerIndependentRoll ? currentStudent.roll : entry.oldRoll,
      className: entry.oldClass,
      class: entry.oldClass,
      ...(entry.oldClassId ? { classId: entry.oldClassId } : {}),
      branchId: entry.oldBranch,
      ...(entry.oldGroup !== undefined ? { group: entry.oldGroup } : {}),
      ...(entry.oldGroupId !== undefined ? { groupId: entry.oldGroupId } : {}),
      ...(entry.oldSection !== undefined ? { section: entry.oldSection } : {}),
      status: entry.oldStatus || 'active',
      lastClassPromotionOperationId: null,
      lastPromotionOperationId: null,
      lastReversedOperationId: operation.operationId,
      updatedAt: timestamp,
      enrollmentHistory: [
        {
          operationId: `rev_${operation.operationId}`,
          operationType: opType,
          actionType: 'rollback',
          reversedOperationId: operation.operationId,
          fromClassName: entry.newClass,
          fromGroup: entry.newGroup ?? currentStudent.group,
          fromGroupId: entry.newGroupId ?? currentStudent.groupId,
          fromRoll: currentStudent.roll,
          toClassName: entry.oldClass,
          toGroup: entry.oldGroup ?? currentStudent.group,
          toGroupId: entry.oldGroupId ?? currentStudent.groupId,
          toRoll: hasNewerIndependentRoll ? currentStudent.roll : entry.oldRoll,
          changedAt: timestamp,
          changedBy: actorName,
        },
        ...(Array.isArray(currentStudent.enrollmentHistory) ? currentStudent.enrollmentHistory : []),
      ].slice(0, 30),
    };

    if (entry.wasPromoted && currIdx !== origIdx) {
      currClass.students.splice(stuIdx, 1);
      nextClasses[origIdx].students.push(restoredStudent);
    } else {
      currClass.students[stuIdx] = restoredStudent;
    }

    restored.push(restoredStudent);
  });

  nextClasses.forEach((cls) => {
    if (Array.isArray(cls.students)) {
      cls.students.sort((a, b) => {
        const ra = parseRollNumber(a.roll);
        const rb = parseRollNumber(b.roll);
        if (!Number.isNaN(ra) && !Number.isNaN(rb) && ra !== rb) return ra - rb;
        return String(a.roll || '').localeCompare(String(b.roll || ''), undefined, { numeric: true });
      });
    }
  });

  return { nextClasses, restored, conflicts };
}
