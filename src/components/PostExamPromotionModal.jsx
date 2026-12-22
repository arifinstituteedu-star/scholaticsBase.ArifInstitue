import { useEffect, useMemo, useState } from 'react';
import {
  BRANCH_ORDER,
  GROUP_ASSIGNMENT_MODES,
  POST_EXAM_OPERATION_TYPES,
  POST_EXAM_STATUSES,
  POST_EXAM_STATUS_META,
  PROMOTION_ELIGIBILITY_MODES,
  PROMOTION_ROLL_STRATEGIES,
  buildClassPromotionPreview,
  buildProgressionKey,
  buildRollRearrangementPreview,
  deriveClassPreviewStatus,
  deriveRollPreviewStatus,
  evaluateResultReadiness,
  getDestinationClassGroups,
  inferOperationType,
  normalizePostExamConfig,
  resolveEffectiveProgressionMap,
} from '../utils/postExamPromotion.js';
import {
  executeClassPromotion,
  executeRollRearrangement,
  loadPromotionConfig,
  loadPromotionHistory,
  rollbackPostExamPromotion,
  saveExamOperationConfig,
  savePromotionConfig,
} from '../api/promotionService.js';
import { getBranchKeyByClass, getResolvedBranches, sortClasses } from '../utils/schoolResolver.js';
import { normalizeBranchId } from '../utils/examScope.js';
import useAlert from '../hooks/useAlert.js';
import useConfirm from '../hooks/useConfirm.js';

function StatusBadge({ status }) {
  const meta = POST_EXAM_STATUS_META[status] || POST_EXAM_STATUS_META[POST_EXAM_STATUSES.NOT_CONFIGURED];
  return (
    <span style={{
      padding: '2px 9px',
      borderRadius: 999,
      fontWeight: 800,
      fontSize: 11,
      background: meta.bg,
      color: meta.color,
      border: `1px solid ${meta.border}`,
      whiteSpace: 'nowrap',
    }}>
      {meta.label}
    </span>
  );
}

export default function PostExamPromotionModal({
  exam,
  evaluatedParticipants = [],
  classes = [],
  teachers = [],
  teacherRoutines = {},
  timeSlots = [],
  schoolProfile = null,
  schoolId = 'PROGGA_DEFAULT',
  actorId = 'admin',
  actorName = 'Administrator',
  initialTab = 'actions',
  onClose,
  onCompleted,
}) {
  const { showAlert } = useAlert();
  const confirm = useConfirm();

  const postCfg = useMemo(() => normalizePostExamConfig(exam), [exam]);
  const resolvedBranches = useMemo(() => getResolvedBranches(schoolProfile), [schoolProfile]);

  const normalizedInitialTab = initialTab === 'history' ? 'history' : 'actions';
  const [activeTab, setActiveTab] = useState(normalizedInitialTab);

  // Independent operation toggles
  const [rollEnabled, setRollEnabled] = useState(postCfg.rollRearrangement.enabled);
  const [classEnabled, setClassEnabled] = useState(postCfg.classPromotion.enabled);

  // Independent Roll Rearrangement configuration
  const [rollPadWidth, setRollPadWidth] = useState(postCfg.rollRearrangement.padWidth || 2);
  const [rollAutoResolve, setRollAutoResolve] = useState(Boolean(postCfg.rollRearrangement.autoResolveConflicts));
  const [rollConfirmChecked, setRollConfirmChecked] = useState(false);

  // Independent Class Promotion configuration
  const [eligibilityMode, setEligibilityMode] = useState(
    postCfg.classPromotion.eligibilityMode || PROMOTION_ELIGIBILITY_MODES.PASSED_ONLY
  );
  const [manualSelectedIds, setManualSelectedIds] = useState(() => new Set());
  const [targetSession, setTargetSession] = useState(() => {
    if (postCfg.classPromotion.targetSession) return postCfg.classPromotion.targetSession;
    const baseYear = parseInt(String(exam?.academicSession || new Date().getFullYear()), 10);
    return Number.isFinite(baseYear) ? String(baseYear + 1) : String(new Date().getFullYear() + 1);
  });
  const [rollStrategy, setRollStrategy] = useState(
    postCfg.classPromotion.rollStrategy || PROMOTION_ROLL_STRATEGIES.KEEP_EXISTING
  );
  const [classAutoResolve, setClassAutoResolve] = useState(Boolean(postCfg.classPromotion.autoResolveConflicts));
  const [classConfirmChecked, setClassConfirmChecked] = useState(false);

  // Destination Group Assignment state (Class Promotion ONLY)
  const [groupAssignmentMode, setGroupAssignmentMode] = useState(
    postCfg.classPromotion.groupAssignmentMode || GROUP_ASSIGNMENT_MODES.SINGLE
  );
  const [targetGroupId, setTargetGroupId] = useState(postCfg.classPromotion.targetGroupId || '');
  const [groupMappings, setGroupMappings] = useState(() => postCfg.classPromotion.groupMappings || {});
  const [studentGroupOverrides, setStudentGroupOverrides] = useState(() => postCfg.classPromotion.studentGroupOverrides || {});

  const [showMappingEditor, setShowMappingEditor] = useState(false);
  const [showResultDiagnostics, setShowResultDiagnostics] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeAction, setActiveAction] = useState(null); // 'roll' | 'class' | null

  const [promotionConfig, setPromotionConfig] = useState({ customMappings: {} });
  const [history, setHistory] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [expandedHistoryId, setExpandedHistoryId] = useState(null);

  // Sync toggles when exam changes (prevent stale state across examinations)
  useEffect(() => {
    setRollEnabled(postCfg.rollRearrangement.enabled);
    setClassEnabled(postCfg.classPromotion.enabled);
    setRollPadWidth(postCfg.rollRearrangement.padWidth || 2);
    setRollAutoResolve(Boolean(postCfg.rollRearrangement.autoResolveConflicts));
    setRollConfirmChecked(false);
    setEligibilityMode(postCfg.classPromotion.eligibilityMode || PROMOTION_ELIGIBILITY_MODES.PASSED_ONLY);
    setRollStrategy(postCfg.classPromotion.rollStrategy || PROMOTION_ROLL_STRATEGIES.KEEP_EXISTING);
    setClassAutoResolve(Boolean(postCfg.classPromotion.autoResolveConflicts));
    setClassConfirmChecked(false);
    setGroupAssignmentMode(postCfg.classPromotion.groupAssignmentMode || GROUP_ASSIGNMENT_MODES.SINGLE);
    setTargetGroupId(postCfg.classPromotion.targetGroupId || '');
    setGroupMappings(postCfg.classPromotion.groupMappings || {});
    setStudentGroupOverrides(postCfg.classPromotion.studentGroupOverrides || {});
    setShowResultDiagnostics(false);
  }, [exam?.examId, exam?.id]);

  useEffect(() => {
    let cancelled = false;
    setLoadingMeta(true);
    Promise.all([
      loadPromotionConfig(schoolId),
      loadPromotionHistory(schoolId),
    ])
      .then(([cfg, hist]) => {
        if (cancelled) return;
        setPromotionConfig(cfg || { customMappings: {} });
        setHistory(Array.isArray(hist) ? hist : []);
      })
      .finally(() => {
        if (!cancelled) setLoadingMeta(false);
      });
    return () => { cancelled = true; };
  }, [schoolId]);

  const effectiveMap = useMemo(
    () => resolveEffectiveProgressionMap(classes, promotionConfig?.customMappings || {}, schoolProfile),
    [classes, promotionConfig, schoolProfile]
  );

  const sourceBranchId = normalizeBranchId(exam?.branchId || exam?.branchKey || getBranchKeyByClass(exam?.targetClass));
  const sourceClassName = String(exam?.targetClass || '').trim();
  const sourceProgressionKey = buildProgressionKey(sourceBranchId, sourceClassName);
  const activeRule = effectiveMap[sourceProgressionKey] || null;

  // Dynamic destination groups for the currently selected destination branch + class
  const destIdentityKey = activeRule && !activeRule.isGraduating
    ? `${activeRule.targetBranchId}::${activeRule.targetClassName}`
    : '';
  const availableDestinationGroups = useMemo(() => {
    if (!activeRule || activeRule.isGraduating || !activeRule.targetClassName) return [];
    return getDestinationClassGroups(classes, activeRule.targetBranchId, activeRule.targetClassName);
  }, [classes, activeRule?.targetBranchId, activeRule?.targetClassName, activeRule?.isGraduating]);

  // Invalidate any stale group selections if the destination class or its groups change
  useEffect(() => {
    if (!destIdentityKey) return;
    const validIds = new Set(availableDestinationGroups.map((g) => g.groupId.toLowerCase()));
    if (targetGroupId && !validIds.has(String(targetGroupId).trim().toLowerCase())) {
      setTargetGroupId('');
      setClassConfirmChecked(false);
    }
    setGroupMappings((prev) => {
      let changed = false;
      const next = {};
      Object.entries(prev || {}).forEach(([srcKey, destGid]) => {
        if (destGid && validIds.has(String(destGid).trim().toLowerCase())) {
          next[srcKey] = destGid;
        } else if (destGid) {
          changed = true;
        }
      });
      return changed ? next : prev;
    });
    setStudentGroupOverrides((prev) => {
      let changed = false;
      const next = {};
      Object.entries(prev || {}).forEach(([stuKey, destGid]) => {
        if (destGid && validIds.has(String(destGid).trim().toLowerCase())) {
          next[stuKey] = destGid;
        } else if (destGid) {
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [destIdentityKey, availableDestinationGroups]);

  // Initialize manual selection with passed students whenever participants load
  useEffect(() => {
    if (manualSelectedIds.size > 0) return;
    const passed = new Set();
    evaluatedParticipants.forEach((p) => {
      if (p?.isComplete && p?.status === 'Pass') {
        passed.add(String(p.studentId || p.id || '').trim().toLowerCase());
      }
    });
    if (passed.size > 0) setManualSelectedIds(passed);
  }, [evaluatedParticipants, manualSelectedIds.size]);

  // Independent Preview 1: Roll Rearrangement (NEVER depends on destination mapping!)
  const rollPreview = useMemo(() => {
    return buildRollRearrangementPreview({
      exam,
      evaluatedParticipants,
      classes,
      schoolProfile,
      padWidth: Number(rollPadWidth) || 2,
      autoResolveConflicts: rollAutoResolve,
    });
  }, [exam, evaluatedParticipants, classes, schoolProfile, rollPadWidth, rollAutoResolve]);

  // Independent Preview 2: Class Promotion (NEVER depends on Roll Rearrangement!)
  const classPreview = useMemo(() => {
    return buildClassPromotionPreview({
      exam,
      evaluatedParticipants,
      classes,
      customProgressionMappings: promotionConfig?.customMappings || {},
      schoolProfile,
      eligibilityMode,
      manualSelectionIds: manualSelectedIds,
      targetSession,
      rollStrategy,
      groupAssignmentMode,
      targetGroupId,
      groupMappings,
      studentGroupOverrides,
      requireGroupSelection: true,
      autoResolveConflicts: classAutoResolve,
      padWidth: Number(rollPadWidth) || 2,
    });
  }, [
    exam,
    evaluatedParticipants,
    classes,
    promotionConfig,
    schoolProfile,
    eligibilityMode,
    manualSelectedIds,
    targetSession,
    rollStrategy,
    groupAssignmentMode,
    targetGroupId,
    groupMappings,
    studentGroupOverrides,
    classAutoResolve,
    rollPadWidth,
  ]);

  const examId = String(exam?.examId || exam?.id || exam?.key || '').trim();
  const examHistory = useMemo(
    () => history.filter((op) => op.examId === examId),
    [history, examId]
  );

  const rollHistory = useMemo(
    () => examHistory.filter((op) => {
      const t = inferOperationType(op);
      return t === POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT || t === POST_EXAM_OPERATION_TYPES.COMBINED;
    }),
    [examHistory]
  );

  const classHistory = useMemo(
    () => examHistory.filter((op) => {
      const t = inferOperationType(op);
      return t === POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION || t === POST_EXAM_OPERATION_TYPES.COMBINED;
    }),
    [examHistory]
  );

  const completedRollOp = useMemo(
    () => rollHistory.find((op) => op.status === POST_EXAM_STATUSES.COMPLETED || op.status === POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS) || null,
    [rollHistory]
  );

  const completedClassOp = useMemo(
    () => classHistory.find((op) => op.status === POST_EXAM_STATUSES.COMPLETED || op.status === POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS) || null,
    [classHistory]
  );

  const resultReadiness = useMemo(
    () => evaluateResultReadiness(evaluatedParticipants),
    [evaluatedParticipants]
  );

  const rollStatus = deriveRollPreviewStatus(rollPreview, {
    enabled: rollEnabled,
    completedOp: completedRollOp,
    reversedStatus: postCfg.rollRearrangement.status,
  });

  const classStatus = deriveClassPreviewStatus(classPreview, {
    enabled: classEnabled,
    completedOp: completedClassOp,
    reversedStatus: postCfg.classPromotion.status,
  });

  const allClassOptions = useMemo(() => {
    const options = [];
    BRANCH_ORDER.forEach((bKey) => {
      const bClasses = sortClasses(
        (classes || []).filter((c) => normalizeBranchId(c.branchId || c.branchKey || getBranchKeyByClass(c)) === bKey),
        (c) => c.className || c.name || ''
      );
      bClasses.forEach((c) => {
        options.push({
          branchId: bKey,
          branchName: resolvedBranches?.[bKey]?.name || bKey,
          className: c.className || c.name,
          classId: c.classId || c.id || c.className,
          value: `${bKey}::${c.className || c.name}`,
        });
      });
    });
    return options;
  }, [classes, resolvedBranches]);

  const persistToggle = async (type, nextEnabled) => {
    if (type === 'roll') {
      setRollEnabled(nextEnabled);
      setRollConfirmChecked(false);
    } else {
      setClassEnabled(nextEnabled);
      setClassConfirmChecked(false);
    }
    try {
      const updated = await saveExamOperationConfig({
        exam,
        patch: type === 'roll'
          ? { rollRearrangement: { enabled: nextEnabled, padWidth: Number(rollPadWidth) || 2, autoResolveConflicts: rollAutoResolve } }
          : { classPromotion: { enabled: nextEnabled, eligibilityMode, targetSession, rollStrategy, autoResolveConflicts: classAutoResolve } },
        schoolId,
      });
      if (typeof onCompleted === 'function') {
        onCompleted({ exam: updated });
      }
    } catch (err) {
      showAlert(err?.message || 'Could not save operation preference.', 'Save Warning', 'warning');
    }
  };

  const handleUpdateRuleOverride = async (destValue) => {
    const isGraduating = destValue === '__GRADUATED__';
    let nextRule;
    if (isGraduating) {
      nextRule = {
        sourceBranchId,
        sourceClassName,
        isGraduating: true,
        targetBranchId: sourceBranchId,
        targetClassName: null,
      };
    } else {
      const [tBranch, tClass] = destValue.split('::');
      nextRule = {
        sourceBranchId,
        sourceClassName,
        isGraduating: false,
        targetBranchId: tBranch,
        targetClassName: tClass,
      };
    }
    const nextConfig = {
      ...promotionConfig,
      customMappings: {
        ...(promotionConfig?.customMappings || {}),
        [sourceProgressionKey]: nextRule,
      },
    };
    // Immediately invalidate previous destination group selections when destination class/branch changes
    setTargetGroupId('');
    setGroupMappings({});
    setStudentGroupOverrides({});
    setClassConfirmChecked(false);
    setPromotionConfig(nextConfig);
    try {
      await savePromotionConfig(nextConfig, schoolId);
      showAlert('Destination class mapping saved. Please select destination group(s) if configured.', 'Mapping Updated', 'success');
    } catch (err) {
      showAlert(err?.message || 'Could not save mapping override.', 'Save Error', 'error');
    }
  };

  const handleResetRuleOverride = async () => {
    const nextMappings = { ...(promotionConfig?.customMappings || {}) };
    delete nextMappings[sourceProgressionKey];
    const nextConfig = { ...promotionConfig, customMappings: nextMappings };
    setTargetGroupId('');
    setGroupMappings({});
    setStudentGroupOverrides({});
    setClassConfirmChecked(false);
    setPromotionConfig(nextConfig);
    try {
      await savePromotionConfig(nextConfig, schoolId);
    } catch {}
  };

  const handleSourceGroupMappingChange = (sourceGroupKey, nextDestGroupId) => {
    setGroupMappings((prev) => ({
      ...(prev || {}),
      [String(sourceGroupKey || '').trim().toLowerCase()]: nextDestGroupId,
    }));
    setClassConfirmChecked(false);
  };

  const handleStudentGroupOverrideChange = (studentId, nextDestGroupId) => {
    const key = String(studentId || '').trim().toLowerCase();
    setStudentGroupOverrides((prev) => {
      const next = { ...(prev || {}) };
      if (!nextDestGroupId) {
        delete next[key];
      } else {
        next[key] = nextDestGroupId;
      }
      return next;
    });
    setClassConfirmChecked(false);
  };

  const toggleManualStudent = (studentId) => {
    const key = String(studentId || '').trim().toLowerCase();
    setManualSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Independent Execution 1: Roll Rearrangement
  const handleExecuteRoll = async () => {
    if (!rollConfirmChecked || !rollPreview.isReadyToExecute || isProcessing || completedRollOp) return;

    const deferredNote = rollPreview.hasDeferredMoves
      ? `\n\n⚠️ Note: ${rollPreview.summary.deferredEnrollmentChanges} student(s) have already moved to another class. Their roll numbers will be updated in their CURRENT enrolled class without reverting their promotion.`
      : '';

    const ok = await confirm({
      title: 'Confirm Roll Rearrangement',
      message:
        `You are about to update student roll numbers based on examination rank for "${rollPreview.examName}".\n\n` +
        `• Eligible for Roll Update: ${rollPreview.summary.eligibleForRoll}\n` +
        `• Changing Roll Number: ${rollPreview.summary.changingRolls}\n` +
        `• Unchanged: ${rollPreview.summary.unchanged}\n\n` +
        `Class, branch, group, section, and examination results will NOT be changed.` +
        deferredNote,
      confirmText: 'Apply Roll Changes',
      cancelText: 'Cancel',
    });
    if (!ok) return;

    setIsProcessing(true);
    setActiveAction('roll');
    try {
      const result = await executeRollRearrangement({
        exam,
        preview: rollPreview,
        classes,
        teachers,
        teacherRoutines,
        timeSlots,
        schoolId,
        actorId,
        actorName,
      });
      setHistory(result.history || []);
      setRollConfirmChecked(false);
      showAlert(
        `Roll Rearrangement completed (${result.operation.summary.appliedCount} student roll record(s) updated).`,
        'Roll Rearrangement Completed',
        'success'
      );
      if (typeof onCompleted === 'function') {
        onCompleted(result);
      }
    } catch (err) {
      showAlert(err?.message || 'Failed to execute Roll Rearrangement.', 'Execution Error', 'error');
    } finally {
      setIsProcessing(false);
      setActiveAction(null);
    }
  };

  // Independent Execution 2: Class Promotion
  const handleExecuteClass = async () => {
    if (!classConfirmChecked || !classPreview.isReadyToExecute || isProcessing || completedClassOp) return;

    const destLabel = classPreview.targetRule?.isGraduating
      ? 'Graduated / Completed status'
      : `${resolvedBranches?.[classPreview.targetRule?.targetBranchId]?.name || classPreview.targetRule?.targetBranchId} — ${classPreview.targetRule?.targetClassName}`;

    const groupSummaryLine = classPreview.targetRule?.isGraduating
      ? ''
      : classPreview.destinationGroups?.length === 0
        ? '\n• Destination Group: No Group / Unassigned'
        : classPreview.groupAssignmentMode === GROUP_ASSIGNMENT_MODES.MAP_BY_SOURCE
          ? `\n• Destination Group: Mapped by source group (${Object.keys(classPreview.groupMappings || {}).length} mapping(s))`
          : `\n• Destination Group: ${classPreview.targetGroupName || 'Selected Group'}`;

    const ok = await confirm({
      title: 'Confirm Class Promotion',
      message:
        `You are about to promote eligible students from "${classPreview.examName}" to ${destLabel} (Session ${classPreview.targetSession}).\n\n` +
        `• Eligible for Promotion: ${classPreview.summary.eligibleForPromotion}\n` +
        `• Graduating: ${classPreview.summary.graduating}\n` +
        `• Retained / Unchanged: ${classPreview.summary.retained}` +
        groupSummaryLine +
        `\n\nIndependent rank-based roll rearrangement will NOT be triggered. Historical examination results remain preserved.`,
      confirmText: 'Apply Class Promotion',
      cancelText: 'Cancel',
    });
    if (!ok) return;

    setIsProcessing(true);
    setActiveAction('class');
    try {
      const result = await executeClassPromotion({
        exam,
        preview: classPreview,
        classes,
        teachers,
        teacherRoutines,
        timeSlots,
        schoolId,
        actorId,
        actorName,
      });
      setHistory(result.history || []);
      setClassConfirmChecked(false);
      showAlert(
        `Class Promotion completed (${result.operation.summary.appliedCount} student record(s) promoted).`,
        'Class Promotion Completed',
        'success'
      );
      if (typeof onCompleted === 'function') {
        onCompleted(result);
      }
    } catch (err) {
      showAlert(err?.message || 'Failed to execute Class Promotion.', 'Execution Error', 'error');
    } finally {
      setIsProcessing(false);
      setActiveAction(null);
    }
  };

  const handleRollback = async (operation) => {
    const opType = inferOperationType(operation);
    const label = opType === POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT
      ? 'Roll Rearrangement'
      : opType === POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION
        ? 'Class Promotion'
        : 'Combined Promotion';

    const ok = await confirm({
      title: `Rollback ${label}?`,
      message:
        opType === POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT
          ? `This will restore the previous roll numbers for ${operation.entries?.length || 0} student(s) without undoing any Class Promotion.`
          : `This will reverse the class/branch promotion for ${operation.entries?.length || 0} student(s) without undoing any unrelated Roll Rearrangement.`,
      confirmText: 'Reverse Operation',
      cancelText: 'Cancel',
    });
    if (!ok) return;

    setIsProcessing(true);
    try {
      const result = await rollbackPostExamPromotion({
        operationId: operation.operationId,
        exam,
        classes,
        teachers,
        teacherRoutines,
        timeSlots,
        schoolId,
        actorName,
      });
      setHistory(result.history || []);
      showAlert(
        `Rollback complete. Restored ${result.restoredCount} student(s)` +
        (result.conflicts?.length ? ` (${result.conflicts.length} skipped due to newer changes).` : '.'),
        'Rollback Complete',
        'success'
      );
      if (typeof onCompleted === 'function') {
        onCompleted(result);
      }
    } catch (err) {
      showAlert(err?.message || 'Could not reverse this operation.', 'Rollback Error', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const bothPending = rollEnabled && classEnabled && !completedRollOp && !completedClassOp;

  const renderHistoryList = (ops, emptyText) => {
    if (ops.length === 0) {
      return (
        <div style={{ padding: 20, textAlign: 'center', color: '#64748b', fontSize: 12.5, background: '#f8fafc', borderRadius: 10, border: '1px dashed #cbd5e1' }}>
          {emptyText}
        </div>
      );
    }
    return ops.map((op) => {
      const opType = inferOperationType(op);
      const isExpanded = expandedHistoryId === op.operationId;
      return (
        <div key={op.operationId} style={{ border: '1px solid #cbd5e1', borderRadius: 10, padding: 12, background: '#ffffff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span>
                  {opType === POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT
                    ? '🔢 Roll Rearrangement'
                    : opType === POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION
                      ? '🎓 Class Promotion'
                      : '⚙️ Combined Operation (Legacy)'}
                </span>
                <code style={{ fontSize: 11, color: '#475569', background: '#f1f5f9', padding: '1px 6px', borderRadius: 4 }}>{op.operationId}</code>
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 3 }}>
                {new Date(op.timestamp).toLocaleString()} · By <strong>{op.initiatedBy}</strong>
                {opType === POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION ? ` · Session ${op.sourceSession} → ${op.targetSession}` : ` · Session ${op.sourceSession}`}
              </div>
              <div style={{ fontSize: 11.5, color: '#334155', marginTop: 4 }}>
                Updated: <strong>{op.entries?.length || 0}</strong> student(s)
                {op.targetClassName && opType !== POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT
                  ? ` · Destination: ${op.targetClassName}${op.targetGroupName ? ` → ${op.targetGroupName}` : op.groupAssignmentMode === GROUP_ASSIGNMENT_MODES.MAP_BY_SOURCE ? ' (Group Mapped)' : ''}`
                  : ''}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <StatusBadge status={op.status} />
              <button
                type="button"
                onClick={() => setExpandedHistoryId(isExpanded ? null : op.operationId)}
                style={{
                  padding: '4px 10px', borderRadius: 7, border: '1px solid #cbd5e1',
                  background: '#f8fafc', color: '#334155', fontSize: 11.5, fontWeight: 700, cursor: 'pointer',
                }}
              >
                {isExpanded ? 'Hide Details' : 'View Details'}
              </button>
              {(op.status === POST_EXAM_STATUSES.COMPLETED || op.status === POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS) && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleRollback(op)}
                  style={{
                    padding: '4px 10px', borderRadius: 7, border: '1px solid #fca5a5',
                    background: '#fef2f2', color: '#b91c1c', fontSize: 11.5, fontWeight: 700, cursor: 'pointer',
                  }}
                >
                  ↩ Rollback
                </button>
              )}
            </div>
          </div>

          {op.status === POST_EXAM_STATUSES.REVERSED && op.reversedAt && (
            <div style={{ marginTop: 8, fontSize: 11.5, color: '#6b21a8', fontWeight: 600 }}>
              Reversed on {new Date(op.reversedAt).toLocaleString()} by {op.reversedBy} ({op.rollbackRestoredCount ?? 0} restored).
            </div>
          )}

          {isExpanded && Array.isArray(op.entries) && op.entries.length > 0 && (
            <div style={{ marginTop: 10, border: '1px solid #e2e8f0', borderRadius: 8, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                    <th style={{ padding: '6px 8px' }}>Student</th>
                    <th style={{ padding: '6px 8px' }}>Old Roll</th>
                    <th style={{ padding: '6px 8px' }}>New Roll</th>
                    <th style={{ padding: '6px 8px' }}>Previous Class / Group</th>
                    <th style={{ padding: '6px 8px' }}>New Class / Group</th>
                    <th style={{ padding: '6px 8px' }}>Rank</th>
                  </tr>
                </thead>
                <tbody>
                  {op.entries.map((entry, idx) => (
                    <tr key={`${entry.studentId}_${idx}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '5px 8px', fontWeight: 600 }}>{entry.studentName} ({entry.studentId})</td>
                      <td style={{ padding: '5px 8px' }}>{entry.oldRoll || '—'}</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#1d4ed8' }}>{entry.newRoll || '—'}</td>
                      <td style={{ padding: '5px 8px' }}>
                        {entry.oldClass}{entry.oldGroup ? ` → ${entry.oldGroup}` : ''}
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 600, color: entry.wasPromoted ? '#166534' : '#475569' }}>
                        {entry.newClass}{entry.newGroup ? ` → ${entry.newGroup}` : entry.wasPromoted ? ' → No Group' : ''}
                      </td>
                      <td style={{ padding: '5px 8px' }}>{entry.finalRank ? `#${entry.finalRank}` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="tp-modal-overlay" onClick={() => !isProcessing && onClose()}>
      <div
        className="tp-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '1180px', width: '96%', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}
      >
        {/* Header */}
        <div className="tp-modal-header" style={{ borderBottomColor: '#2563eb' }}>
          <div>
            <h3 className="tp-modal-title" style={{ margin: 0 }}>
              Post-Exam Academic Actions — {exam?.name || exam?.examName}
            </h3>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 3, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span>
                {resolvedBranches?.[sourceBranchId]?.name || sourceBranchId} | {sourceClassName}
                {exam?.targetGroup && exam.targetGroup !== 'All Groups' ? ` | ${exam.targetGroup}` : ''}
                {exam?.academicSession ? ` | Session ${exam.academicSession}` : ''}
              </span>
            </div>
          </div>
          <button type="button" className="tp-modal-close" onClick={() => !isProcessing && onClose()}>✕</button>
        </div>

        {/* Navigation Tabs */}
        <div style={{
          display: 'flex',
          gap: 8,
          padding: '10px 20px',
          borderBottom: '1px solid #e2e8f0',
          background: '#f8fafc',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
        }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => setActiveTab('actions')}
              style={{
                padding: '6px 14px',
                borderRadius: 8,
                border: `1px solid ${activeTab === 'actions' ? '#2563eb' : '#cbd5e1'}`,
                background: activeTab === 'actions' ? '#2563eb' : '#ffffff',
                color: activeTab === 'actions' ? '#ffffff' : '#334155',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Operations &amp; Preview ({evaluatedParticipants.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              style={{
                padding: '6px 14px',
                borderRadius: 8,
                border: `1px solid ${activeTab === 'history' ? '#2563eb' : '#cbd5e1'}`,
                background: activeTab === 'history' ? '#2563eb' : '#ffffff',
                color: activeTab === 'history' ? '#ffffff' : '#334155',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              History &amp; Rollback ({examHistory.length})
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 11.5 }}>
            <span style={{ color: '#475569', fontWeight: 700 }}>Results:</span>
            <StatusBadge status={resultReadiness.status} />
            <span style={{ color: '#475569', fontWeight: 700, marginLeft: 4 }}>Roll:</span>
            <StatusBadge status={rollStatus} />
            <span style={{ color: '#475569', fontWeight: 700, marginLeft: 4 }}>Promotion:</span>
            <StatusBadge status={classStatus} />
          </div>
        </div>

        {/* Body */}
        <div className="tp-modal-body" style={{ overflowY: 'auto', flex: 1, padding: '16px 20px' }}>
          {activeTab === 'actions' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* ── RESULT READINESS DIAGNOSTICS (FULL PARTICIPANT DATASET) ── */}
              <div style={{
                border: `1px solid ${resultReadiness.isFullyComplete ? '#86efac' : resultReadiness.isReady ? '#fcd34d' : '#fca5a5'}`,
                borderRadius: 10,
                background: resultReadiness.isFullyComplete ? '#f0fdf4' : resultReadiness.isReady ? '#fffbeb' : '#fef2f2',
                padding: '10px 14px',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12.5 }}>
                    <span style={{ fontWeight: 800, color: '#0f172a' }}>Result Readiness:</span>
                    <StatusBadge status={resultReadiness.status} />
                    <span style={{ color: '#334155', fontWeight: 600 }}>
                      {resultReadiness.completedResults}/{resultReadiness.totalParticipants} complete · {resultReadiness.rankAvailable} ranked
                      {resultReadiness.validFailed > 0 ? ` · ${resultReadiness.validFailed} failed` : ''}
                      {resultReadiness.validAbsent > 0 ? ` · ${resultReadiness.validAbsent} absent` : ''}
                      {resultReadiness.missingResults > 0 ? ` · ${resultReadiness.missingResults} incomplete` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowResultDiagnostics((v) => !v)}
                    style={{
                      padding: '3px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#334155',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {showResultDiagnostics ? 'Hide Details' : 'Result Details'}
                  </button>
                </div>

                {showResultDiagnostics && (
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(15,23,42,0.1)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: 8, marginBottom: resultReadiness.incompleteParticipants.length > 0 ? 10 : 0 }}>
                      {[
                        { label: 'Total Participants', val: resultReadiness.totalParticipants },
                        { label: 'Completed Results', val: resultReadiness.completedResults },
                        { label: 'Valid Passed', val: resultReadiness.validPassed },
                        { label: 'Valid Failed', val: resultReadiness.validFailed },
                        { label: 'Valid Absent', val: resultReadiness.validAbsent },
                        { label: 'Missing Mandatory', val: resultReadiness.missingResults },
                        { label: 'Rank-Eligible', val: resultReadiness.rankEligible },
                        { label: 'Rank Available', val: resultReadiness.rankAvailable },
                      ].map((item) => (
                        <div key={item.label} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 7, padding: '6px 9px' }}>
                          <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{item.label}</div>
                          <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>{item.val}</div>
                        </div>
                      ))}
                    </div>

                    {resultReadiness.incompleteParticipants.length > 0 && (
                      <div style={{ background: '#ffffff', border: '1px solid #fde68a', borderRadius: 7, padding: '8px 10px', maxHeight: 150, overflowY: 'auto' }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: '#92400e', marginBottom: 4 }}>
                          Incomplete Mandatory Results ({resultReadiness.incompleteParticipants.length}):
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: '#334155' }}>
                          {resultReadiness.incompleteParticipants.map((ip) => (
                            <div key={ip.studentId}>
                              <strong>{ip.studentName}</strong> (Roll {ip.roll || '—'}, {ip.group}) — {ip.reason}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {bothPending && (
                <div style={{
                  padding: '10px 14px', borderRadius: 10, background: '#eff6ff',
                  border: '1px solid #bfdbfe', color: '#1e3a8a', fontSize: 12, fontWeight: 700,
                }}>
                  Two independent post-exam operations are selected. Each operation has its own validation, preview, execution button, and rollback history — you can run either one now and the other later.
                </div>
              )}

              {/* ── CARD 1: ROLL REARRANGEMENT ── */}
              <section style={{
                border: `1.5px solid ${rollEnabled ? '#3b82f6' : '#cbd5e1'}`,
                borderRadius: 12,
                background: '#ffffff',
                overflow: 'hidden',
              }}>
                <div style={{
                  padding: '14px 16px',
                  background: rollEnabled ? '#eff6ff' : '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 12,
                  flexWrap: 'wrap',
                }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span style={{ fontSize: 20, lineHeight: 1 }}>🔢</span>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>
                          Roll Rearrangement
                        </h4>
                        <StatusBadge status={rollStatus} />
                      </div>
                      <p style={{ margin: '3px 0 0', fontSize: 12, color: '#475569' }}>
                        Reassign student roll numbers based on examination merit/rank while keeping students in their existing academic class. Destination mapping is NOT required.
                      </p>
                    </div>
                  </div>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 800, color: '#1e40af', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={rollEnabled}
                      onChange={(e) => persistToggle('roll', e.target.checked)}
                      style={{ width: 17, height: 17, accentColor: '#2563eb' }}
                    />
                    {rollEnabled ? 'Enabled' : 'Enable Roll Rearrangement'}
                  </label>
                </div>

                {rollEnabled && (
                  <div style={{ padding: '14px 16px' }}>
                    {completedRollOp && (
                      <div style={{
                        padding: '10px 12px', borderRadius: 8, marginBottom: 12,
                        background: '#dcfce7', border: '1px solid #86efac', color: '#166534', fontSize: 12, fontWeight: 700,
                      }}>
                        ✓ Roll Rearrangement already executed (<code>{completedRollOp.operationId}</code>). To re-run, reverse it from the <strong>History &amp; Rollback</strong> tab. This does NOT block Class Promotion.
                      </div>
                    )}

                    {/* Roll Settings */}
                    <div style={{
                      display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end',
                      padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', marginBottom: 12,
                    }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#475569', marginBottom: 4 }}>
                          ROLL NUMBER ZERO-PADDING
                        </label>
                        <select
                          className="tp-form-input"
                          value={rollPadWidth}
                          onChange={(e) => setRollPadWidth(Number(e.target.value))}
                          style={{ minWidth: 140 }}
                        >
                          <option value={2}>2 digits (01, 02, ...)</option>
                          <option value={3}>3 digits (001, 002, ...)</option>
                          <option value={4}>4 digits (0001, 0002, ...)</option>
                        </select>
                      </div>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: '#334155', cursor: 'pointer', paddingBottom: 6 }}>
                        <input
                          type="checkbox"
                          checked={rollAutoResolve}
                          onChange={(e) => setRollAutoResolve(e.target.checked)}
                          style={{ width: 15, height: 15, accentColor: '#2563eb' }}
                        />
                        Auto-resolve roll conflicts with non-moving students
                      </label>
                    </div>

                    {/* Roll KPIs */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8, marginBottom: 12 }}>
                      {[
                        { label: 'Participants', val: rollPreview.summary.totalParticipants, color: '#0f172a', bg: '#f8fafc' },
                        { label: 'Eligible', val: rollPreview.summary.eligibleForRoll, color: '#1d4ed8', bg: '#eff6ff' },
                        { label: 'Changing Roll', val: rollPreview.summary.changingRolls, color: '#15803d', bg: '#f0fdf4' },
                        { label: 'Unchanged', val: rollPreview.summary.unchanged, color: '#475569', bg: '#f1f5f9' },
                        { label: 'Tied Ranks', val: rollPreview.summary.tiedRanks, color: '#a16207', bg: '#fefce8' },
                        { label: 'Conflicts', val: rollPreview.summary.conflictingRolls, color: rollPreview.summary.conflictingRolls > 0 ? '#b91c1c' : '#15803d', bg: rollPreview.summary.conflictingRolls > 0 ? '#fef2f2' : '#f0fdf4' },
                      ].map((k) => (
                        <div key={k.label} style={{ padding: '7px 10px', borderRadius: 8, background: k.bg, border: '1px solid #e2e8f0' }}>
                          <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{k.label}</div>
                          <div style={{ fontSize: 16, fontWeight: 800, color: k.color }}>{k.val}</div>
                        </div>
                      ))}
                    </div>

                    {rollPreview.hasDeferredMoves && (
                      <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fefce8', border: '1px solid #fde047', color: '#854d0e', fontSize: 12, fontWeight: 600, marginBottom: 10 }}>
                        ℹ️ <strong>Deferred Execution Notice:</strong> {rollPreview.summary.deferredEnrollmentChanges} student(s) are currently enrolled in a different class (e.g., already promoted). Roll Rearrangement will safely update only their roll number in their current class without altering their class enrollment.
                      </div>
                    )}

                    {rollPreview.blockers.length > 0 && (
                      <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', fontSize: 12, fontWeight: 600, marginBottom: 10 }}>
                        <strong>Roll Rearrangement Blocked:</strong>
                        <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                          {rollPreview.blockers.map((b, i) => <li key={i}>{b}</li>)}
                        </ul>
                      </div>
                    )}

                    {rollPreview.conflicts.length > 0 && (
                      <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fff7ed', border: '1px solid #fdba74', color: '#9a3412', fontSize: 12, fontWeight: 600, marginBottom: 10 }}>
                        ⚠️ <strong>{rollPreview.conflicts.length} Roll Conflict(s) Detected.</strong> Enable &quot;Auto-resolve roll conflicts&quot; above or resolve duplicates manually.
                      </div>
                    )}

                    {/* Roll Preview Table */}
                    <div style={{ border: '1px solid #cbd5e1', borderRadius: 8, overflowX: 'auto', maxHeight: 290, overflowY: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                        <thead>
                          <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1', textAlign: 'left', position: 'sticky', top: 0 }}>
                            <th style={{ padding: '7px 10px' }}>Student</th>
                            <th style={{ padding: '7px 8px' }}>Current Class / Group</th>
                            <th style={{ padding: '7px 8px', textAlign: 'center' }}>Old Roll</th>
                            <th style={{ padding: '7px 8px', textAlign: 'center' }}>Exam Rank</th>
                            <th style={{ padding: '7px 8px', textAlign: 'center' }}>New Roll</th>
                            <th style={{ padding: '7px 8px' }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {loadingMeta ? (
                            <tr><td colSpan={6} style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>Loading roll preview...</td></tr>
                          ) : rollPreview.rows.length === 0 ? (
                            <tr><td colSpan={6} style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>No participants found.</td></tr>
                          ) : (
                            rollPreview.rows.map((row) => (
                              <tr key={`roll_${row.studentId}`} style={{ borderBottom: '1px solid #f1f5f9', background: row.hasConflict ? '#fef2f2' : '#ffffff' }}>
                                <td style={{ padding: '6px 10px' }}>
                                  <div style={{ fontWeight: 700, color: '#0f172a' }}>{row.studentName}</div>
                                  <div style={{ fontSize: 10.5, color: '#64748b' }}>{row.studentId}</div>
                                </td>
                                <td style={{ padding: '6px 8px', color: '#475569' }}>
                                  <div>{row.currentClassName} ({row.currentGroup})</div>
                                  <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{row.currentBranchName}</div>
                                </td>
                                <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 700 }}>{row.oldRoll || '—'}</td>
                                <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800, color: row.rank ? '#1e40af' : '#94a3b8' }}>
                                  {row.rank ? `#${row.rank}` : '—'}
                                  {row.isTied && (
                                    <span style={{ marginLeft: 4, fontSize: 9.5, padding: '1px 4px', borderRadius: 4, background: '#fef08a', color: '#854d0e' }}>Tie</span>
                                  )}
                                </td>
                                <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800, color: row.eligibleForRoll && row.newRoll !== row.oldRoll ? '#1d4ed8' : '#475569' }}>
                                  {row.newRoll || '—'}
                                </td>
                                <td style={{ padding: '6px 8px', fontSize: 11.5 }}>
                                  {row.hasConflict ? (
                                    <span style={{ color: '#b91c1c', fontWeight: 700 }}>⚠️ {row.conflictReason}</span>
                                  ) : (
                                    <span style={{ color: row.enrollmentChanged ? '#854d0e' : '#334155', fontWeight: 600 }}>{row.statusLabel}</span>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {!completedRollOp && (
                      <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, fontWeight: 700, color: '#0f172a' }}>
                          <input
                            type="checkbox"
                            checked={rollConfirmChecked}
                            onChange={(e) => setRollConfirmChecked(e.target.checked)}
                            style={{ width: 16, height: 16, accentColor: '#2563eb' }}
                          />
                          Confirm roll-only update (class, branch, group &amp; exam results stay unchanged).
                        </label>
                        <button
                          type="button"
                          disabled={!rollConfirmChecked || !rollPreview.isReadyToExecute || isProcessing}
                          onClick={handleExecuteRoll}
                          style={{
                            padding: '8px 16px',
                            borderRadius: 8,
                            border: 'none',
                            background: '#2563eb',
                            color: '#ffffff',
                            fontSize: 12.5,
                            fontWeight: 800,
                            opacity: (!rollConfirmChecked || !rollPreview.isReadyToExecute || isProcessing) ? 0.5 : 1,
                            cursor: (!rollConfirmChecked || !rollPreview.isReadyToExecute || isProcessing) ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {isProcessing && activeAction === 'roll' ? 'Updating Rolls...' : 'Execute Roll Rearrangement'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* ── CARD 2: CLASS PROMOTION ── */}
              <section style={{
                border: `1.5px solid ${classEnabled ? '#16a34a' : '#cbd5e1'}`,
                borderRadius: 12,
                background: '#ffffff',
                overflow: 'hidden',
              }}>
                <div style={{
                  padding: '14px 16px',
                  background: classEnabled ? '#f0fdf4' : '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 12,
                  flexWrap: 'wrap',
                }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span style={{ fontSize: 20, lineHeight: 1 }}>🎓</span>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>
                          Class Promotion
                        </h4>
                        <StatusBadge status={classStatus} />
                      </div>
                      <p style={{ margin: '3px 0 0', fontSize: 12, color: '#475569' }}>
                        Move eligible students to their next academic class, institution, or branch. Independent Roll Rearrangement is NOT required.
                      </p>
                    </div>
                  </div>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 800, color: '#166534', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={classEnabled}
                      onChange={(e) => persistToggle('class', e.target.checked)}
                      style={{ width: 17, height: 17, accentColor: '#16a34a' }}
                    />
                    {classEnabled ? 'Enabled' : 'Enable Class Promotion'}
                  </label>
                </div>

                {classEnabled && (
                  <div style={{ padding: '14px 16px' }}>
                    {completedClassOp && (
                      <div style={{
                        padding: '10px 12px', borderRadius: 8, marginBottom: 12,
                        background: '#dcfce7', border: '1px solid #86efac', color: '#166534', fontSize: 12, fontWeight: 700,
                      }}>
                        ✓ Class Promotion already executed (<code>{completedClassOp.operationId}</code>). To re-run, reverse it from the <strong>History &amp; Rollback</strong> tab. This does NOT block Roll Rearrangement.
                      </div>
                    )}

                    {/* Class Promotion Settings */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                      gap: 12,
                      padding: 12,
                      borderRadius: 8,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      marginBottom: 12,
                    }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#475569', marginBottom: 4 }}>
                          PROMOTION ELIGIBILITY POLICY
                        </label>
                        <select
                          className="tp-form-input"
                          value={eligibilityMode}
                          onChange={(e) => setEligibilityMode(e.target.value)}
                        >
                          <option value={PROMOTION_ELIGIBILITY_MODES.PASSED_ONLY}>Promote Passed Students Only</option>
                          <option value={PROMOTION_ELIGIBILITY_MODES.ALL_ENROLLED}>Promote All Enrolled Students</option>
                          <option value={PROMOTION_ELIGIBILITY_MODES.MANUAL}>Manually Select Students</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#475569', marginBottom: 4 }}>
                          TARGET ACADEMIC SESSION
                        </label>
                        <input
                          className="tp-form-input"
                          type="text"
                          value={targetSession}
                          onChange={(e) => setTargetSession(e.target.value)}
                          placeholder="e.g., 2027"
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#475569', marginBottom: 4 }}>
                          DESTINATION ROLL HANDLING
                        </label>
                        <select
                          className="tp-form-input"
                          value={rollStrategy}
                          onChange={(e) => setRollStrategy(e.target.value)}
                        >
                          <option value={PROMOTION_ROLL_STRATEGIES.KEEP_EXISTING}>Keep Existing Roll Numbers</option>
                          <option value={PROMOTION_ROLL_STRATEGIES.SEQUENTIAL}>Generate Sequential Rolls</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#475569', marginBottom: 4 }}>
                          DESTINATION
                        </label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>
                            {activeRule?.isGraduating
                              ? '🎓 Graduated (Final Class)'
                              : activeRule?.targetClassName
                                ? `${resolvedBranches?.[activeRule.targetBranchId]?.name || activeRule.targetBranchId} → ${activeRule.targetClassName}`
                                : 'Not Mapped'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowMappingEditor((v) => !v)}
                            style={{
                              padding: '3px 8px', borderRadius: 6, border: '1px solid #cbd5e1',
                              background: '#ffffff', fontSize: 11, fontWeight: 700, cursor: 'pointer', color: '#16a34a',
                            }}
                          >
                            {showMappingEditor ? 'Hide' : 'Edit'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Destination Group Assignment (Class Promotion ONLY) */}
                    {activeRule && !activeRule.isGraduating && activeRule.targetClassName && (
                      <div style={{
                        padding: 12,
                        borderRadius: 8,
                        background: '#f8fafc',
                        border: `1px solid ${classPreview.summary.groupConflicts > 0 ? '#fca5a5' : '#bbf7d0'}`,
                        marginBottom: 12,
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: availableDestinationGroups.length > 0 ? 10 : 0 }}>
                          <div>
                            <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#14532d', textTransform: 'uppercase' }}>
                              DESTINATION GROUP
                            </label>
                            <div style={{ fontSize: 11.5, color: '#475569', marginTop: 2 }}>
                              For <strong>{resolvedBranches?.[activeRule.targetBranchId]?.name || activeRule.targetBranchId} → {activeRule.targetClassName}</strong>
                            </div>
                          </div>

                          {availableDestinationGroups.length > 0 && (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setGroupAssignmentMode(GROUP_ASSIGNMENT_MODES.SINGLE);
                                  setClassConfirmChecked(false);
                                }}
                                style={{
                                  padding: '5px 10px',
                                  borderRadius: 7,
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  border: `1px solid ${groupAssignmentMode === GROUP_ASSIGNMENT_MODES.SINGLE ? '#16a34a' : '#cbd5e1'}`,
                                  background: groupAssignmentMode === GROUP_ASSIGNMENT_MODES.SINGLE ? '#16a34a' : '#ffffff',
                                  color: groupAssignmentMode === GROUP_ASSIGNMENT_MODES.SINGLE ? '#ffffff' : '#334155',
                                }}
                              >
                                Assign all to one group
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setGroupAssignmentMode(GROUP_ASSIGNMENT_MODES.MAP_BY_SOURCE);
                                  setClassConfirmChecked(false);
                                }}
                                style={{
                                  padding: '5px 10px',
                                  borderRadius: 7,
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  border: `1px solid ${groupAssignmentMode === GROUP_ASSIGNMENT_MODES.MAP_BY_SOURCE ? '#16a34a' : '#cbd5e1'}`,
                                  background: groupAssignmentMode === GROUP_ASSIGNMENT_MODES.MAP_BY_SOURCE ? '#16a34a' : '#ffffff',
                                  color: groupAssignmentMode === GROUP_ASSIGNMENT_MODES.MAP_BY_SOURCE ? '#ffffff' : '#334155',
                                }}
                              >
                                Map source groups individually
                              </button>
                            </div>
                          )}
                        </div>

                        {availableDestinationGroups.length === 0 ? (
                          <div style={{
                            marginTop: 8,
                            padding: '8px 10px',
                            borderRadius: 7,
                            background: '#ffffff',
                            border: '1px dashed #cbd5e1',
                            fontSize: 12,
                            color: '#475569',
                          }}>
                            No groups are configured for this destination class. Promoted students will be saved as <strong>No Group / Unassigned</strong>.
                          </div>
                        ) : groupAssignmentMode === GROUP_ASSIGNMENT_MODES.SINGLE ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <select
                              aria-label="Select Destination Group"
                              className="tp-form-input"
                              style={{ minWidth: 240, maxWidth: '100%' }}
                              value={targetGroupId}
                              onChange={(e) => {
                                setTargetGroupId(e.target.value);
                                setClassConfirmChecked(false);
                              }}
                            >
                              <option value="">Select Destination Group...</option>
                              {availableDestinationGroups.map((g) => (
                                <option key={g.groupId} value={g.groupId}>
                                  {g.groupName}
                                </option>
                              ))}
                            </select>
                            {!targetGroupId && (
                              <span style={{ fontSize: 11.5, color: '#b91c1c', fontWeight: 700 }}>
                                * Required before executing promotion
                              </span>
                            )}
                          </div>
                        ) : (
                          <div style={{ border: '1px solid #cbd5e1', borderRadius: 8, overflowX: 'auto', background: '#ffffff' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                              <thead>
                                <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1', textAlign: 'left' }}>
                                  <th style={{ padding: '7px 10px' }}>Source Group</th>
                                  <th style={{ padding: '7px 10px', textAlign: 'center', width: 90 }}>Students</th>
                                  <th style={{ padding: '7px 10px' }}>Destination Group ({activeRule.targetClassName})</th>
                                </tr>
                              </thead>
                              <tbody>
                                {(classPreview.sourceGroups || []).length === 0 ? (
                                  <tr>
                                    <td colSpan={3} style={{ padding: 12, textAlign: 'center', color: '#64748b' }}>
                                      No source groups found in the current cohort.
                                    </td>
                                  </tr>
                                ) : (
                                  (classPreview.sourceGroups || []).map((sg) => {
                                    const selectedDestGid = groupMappings[sg.groupKey] || '';
                                    const isMissing = !selectedDestGid;
                                    return (
                                      <tr key={sg.groupKey} style={{ borderBottom: '1px solid #f1f5f9', background: isMissing ? '#fef2f2' : '#ffffff' }}>
                                        <td style={{ padding: '7px 10px', fontWeight: 700, color: '#0f172a' }}>{sg.groupName}</td>
                                        <td style={{ padding: '7px 10px', textAlign: 'center', color: '#475569' }}>{sg.studentCount}</td>
                                        <td style={{ padding: '6px 10px' }}>
                                          <select
                                            aria-label={`Destination group for ${sg.groupName}`}
                                            className="tp-form-input"
                                            style={{ minWidth: 210, maxWidth: '100%', borderColor: isMissing ? '#f87171' : undefined }}
                                            value={selectedDestGid}
                                            onChange={(e) => handleSourceGroupMappingChange(sg.groupKey, e.target.value)}
                                          >
                                            <option value="">Select Destination Group...</option>
                                            {availableDestinationGroups.map((g) => (
                                              <option key={g.groupId} value={g.groupId}>
                                                {g.groupName}
                                              </option>
                                            ))}
                                          </select>
                                        </td>
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}

                    <div style={{ marginBottom: 12 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: '#334155', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={classAutoResolve}
                          onChange={(e) => setClassAutoResolve(e.target.checked)}
                          style={{ width: 15, height: 15, accentColor: '#16a34a' }}
                        />
                        Auto-resolve destination roll collisions
                      </label>
                    </div>

                    {/* Mapping Override Editor */}
                    {showMappingEditor && (
                      <div style={{ padding: 12, borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0', marginBottom: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#14532d' }}>
                            Destination for <strong>{resolvedBranches?.[sourceBranchId]?.name || sourceBranchId} — {sourceClassName}</strong>:
                          </div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                            <select
                              className="tp-form-input"
                              style={{ minWidth: 240 }}
                              value={
                                activeRule?.isGraduating
                                  ? '__GRADUATED__'
                                  : activeRule?.targetClassName
                                    ? `${activeRule.targetBranchId}::${activeRule.targetClassName}`
                                    : ''
                              }
                              onChange={(e) => handleUpdateRuleOverride(e.target.value)}
                            >
                              <option value="" disabled>Select Destination Class...</option>
                              {allClassOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.branchName} — {opt.className}
                                </option>
                              ))}
                              <option value="__GRADUATED__">🎓 Graduated / Completed Final Class</option>
                            </select>
                            {activeRule?.isCustomOverride && (
                              <button
                                type="button"
                                onClick={handleResetRuleOverride}
                                style={{
                                  padding: '6px 10px', borderRadius: 6, border: '1px solid #86efac',
                                  background: '#ffffff', color: '#14532d', fontSize: 11.5, fontWeight: 700, cursor: 'pointer',
                                }}
                              >
                                Reset Default
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Class Promotion KPIs */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8, marginBottom: 12 }}>
                      {[
                        { label: 'Participants', val: classPreview.summary.totalParticipants, color: '#0f172a', bg: '#f8fafc' },
                        { label: 'Promotions', val: classPreview.summary.eligibleForPromotion, color: '#15803d', bg: '#f0fdf4' },
                        { label: 'Cross-Branch', val: classPreview.summary.crossingBranches, color: '#6d28d9', bg: '#f5f3ff' },
                        { label: 'Graduating', val: classPreview.summary.graduating, color: '#0369a1', bg: '#e0f2fe' },
                        { label: 'Retained', val: classPreview.summary.retained, color: '#92400e', bg: '#fffbeb' },
                        { label: 'Conflicts', val: classPreview.summary.conflictingRolls, color: classPreview.summary.conflictingRolls > 0 ? '#b91c1c' : '#15803d', bg: classPreview.summary.conflictingRolls > 0 ? '#fef2f2' : '#f0fdf4' },
                      ].map((k) => (
                        <div key={k.label} style={{ padding: '7px 10px', borderRadius: 8, background: k.bg, border: '1px solid #e2e8f0' }}>
                          <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{k.label}</div>
                          <div style={{ fontSize: 16, fontWeight: 800, color: k.color }}>{k.val}</div>
                        </div>
                      ))}
                    </div>

                    {classPreview.blockers.length > 0 && (
                      <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', fontSize: 12, fontWeight: 600, marginBottom: 10 }}>
                        <strong>Class Promotion Blocked:</strong>
                        <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                          {classPreview.blockers.map((b, i) => <li key={i}>{b}</li>)}
                        </ul>
                        <div style={{ marginTop: 4, fontSize: 11.5, fontWeight: 400 }}>
                          This error affects only Class Promotion. Roll Rearrangement remains fully independent and usable.
                        </div>
                      </div>
                    )}

                    {classPreview.conflicts.length > 0 && (
                      <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fff7ed', border: '1px solid #fdba74', color: '#9a3412', fontSize: 12, fontWeight: 600, marginBottom: 10 }}>
                        ⚠️ <strong>{classPreview.conflicts.length} Destination Roll Conflict(s) Detected.</strong> Enable &quot;Auto-resolve destination roll collisions&quot; or switch roll handling to &quot;Generate Sequential Rolls&quot;.
                      </div>
                    )}

                    {/* Class Promotion Preview Table */}
                    <div style={{ border: '1px solid #cbd5e1', borderRadius: 8, overflowX: 'auto', maxHeight: 290, overflowY: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                        <thead>
                          <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1', textAlign: 'left', position: 'sticky', top: 0 }}>
                            {eligibilityMode === PROMOTION_ELIGIBILITY_MODES.MANUAL && (
                              <th style={{ padding: '7px 8px', textAlign: 'center', width: 40 }}>Sel</th>
                            )}
                            <th style={{ padding: '7px 10px' }}>Student</th>
                            <th style={{ padding: '7px 8px' }}>Current Class / Group</th>
                            <th style={{ padding: '7px 8px', textAlign: 'center' }}>Old Roll</th>
                            <th style={{ padding: '7px 8px', textAlign: 'center' }}>Dest. Roll</th>
                            <th style={{ padding: '7px 8px' }}>Destination Class</th>
                            <th style={{ padding: '7px 8px' }}>Destination Group</th>
                            <th style={{ padding: '7px 8px' }}>Outcome</th>
                            <th style={{ padding: '7px 8px' }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {loadingMeta ? (
                            <tr><td colSpan={9} style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>Loading promotion preview...</td></tr>
                          ) : classPreview.rows.length === 0 ? (
                            <tr><td colSpan={9} style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>No participants found.</td></tr>
                          ) : (
                            classPreview.rows.map((row) => (
                              <tr key={`class_${row.studentId}`} style={{ borderBottom: '1px solid #f1f5f9', background: (row.hasConflict || row.hasGroupConflict) ? '#fef2f2' : row.isCrossBranch ? '#faf5ff' : '#ffffff' }}>
                                {eligibilityMode === PROMOTION_ELIGIBILITY_MODES.MANUAL && (
                                  <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                                    <input
                                      type="checkbox"
                                      checked={manualSelectedIds.has(row.studentId.toLowerCase())}
                                      onChange={() => toggleManualStudent(row.studentId)}
                                    />
                                  </td>
                                )}
                                <td style={{ padding: '6px 10px' }}>
                                  <div style={{ fontWeight: 700, color: '#0f172a' }}>{row.studentName}</div>
                                  <div style={{ fontSize: 10.5, color: '#64748b' }}>{row.studentId}</div>
                                </td>
                                <td style={{ padding: '6px 8px', color: '#475569' }}>
                                  <div>{row.oldClassName}</div>
                                  <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>{row.oldGroup} · {row.oldBranchName}</div>
                                </td>
                                <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 700 }}>{row.oldRoll || '—'}</td>
                                <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800, color: row.eligibleForPromotion ? '#15803d' : '#475569' }}>
                                  {row.newRoll || '—'}
                                  {row.conflictResolvedAutomatically && (
                                    <div style={{ fontSize: 9.5, color: '#15803d', fontWeight: 700 }}>Auto-fixed</div>
                                  )}
                                </td>
                                <td style={{ padding: '6px 8px', fontWeight: row.eligibleForPromotion ? 700 : 400, color: row.eligibleForPromotion ? '#166534' : '#64748b' }}>
                                  <div>{row.newClassName}</div>
                                  <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{row.newBranchName}</div>
                                </td>
                                <td style={{ padding: '6px 8px' }}>
                                  {row.eligibleForPromotion && !row.isGraduating && availableDestinationGroups.length > 0 ? (
                                    <select
                                      aria-label={`Destination group override for ${row.studentName}`}
                                      value={studentGroupOverrides[row.studentId.toLowerCase()] || row.newGroupId || ''}
                                      onChange={(e) => handleStudentGroupOverrideChange(row.studentId, e.target.value)}
                                      style={{
                                        fontSize: 11.5,
                                        padding: '3px 6px',
                                        borderRadius: 6,
                                        border: `1px solid ${row.hasGroupConflict ? '#f87171' : row.isGroupOverridden ? '#2563eb' : '#cbd5e1'}`,
                                        background: row.hasGroupConflict ? '#fef2f2' : row.isGroupOverridden ? '#eff6ff' : '#ffffff',
                                        color: '#0f172a',
                                        fontWeight: 600,
                                        minWidth: 120,
                                      }}
                                    >
                                      <option value="">{row.newGroupId ? 'Use Default' : 'Select...'}</option>
                                      {availableDestinationGroups.map((g) => (
                                        <option key={g.groupId} value={g.groupId}>{g.groupName}</option>
                                      ))}
                                    </select>
                                  ) : (
                                    <span style={{ fontSize: 11.5, color: row.eligibleForPromotion ? '#334155' : '#94a3b8' }}>
                                      {row.isGraduating ? '—' : row.newGroup || 'No Group'}
                                    </span>
                                  )}
                                </td>
                                <td style={{ padding: '6px 8px' }}>
                                  <span style={{
                                    fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 999,
                                    background: row.outcome === 'passed' ? '#dcfce7' : row.outcome === 'failed' ? '#fee2e2' : '#fef3c7',
                                    color: row.outcome === 'passed' ? '#166534' : row.outcome === 'failed' ? '#991b1b' : '#92400e',
                                  }}>
                                    {row.outcomeLabel}
                                  </span>
                                </td>
                                <td style={{ padding: '6px 8px', fontSize: 11.5 }}>
                                  {row.hasGroupConflict ? (
                                    <span style={{ color: '#b91c1c', fontWeight: 700 }}>⚠️ {row.groupConflictReason}</span>
                                  ) : row.hasConflict ? (
                                    <span style={{ color: '#b91c1c', fontWeight: 700 }}>⚠️ {row.conflictReason}</span>
                                  ) : (
                                    <span style={{ color: '#334155', fontWeight: 600 }}>{row.statusLabel}</span>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {!completedClassOp && (
                      <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, fontWeight: 700, color: '#0f172a' }}>
                          <input
                            type="checkbox"
                            checked={classConfirmChecked}
                            onChange={(e) => setClassConfirmChecked(e.target.checked)}
                            style={{ width: 16, height: 16, accentColor: '#16a34a' }}
                          />
                          Confirm class promotion (independent Roll Rearrangement will NOT run automatically).
                        </label>
                        <button
                          type="button"
                          disabled={!classConfirmChecked || !classPreview.isReadyToExecute || isProcessing}
                          onClick={handleExecuteClass}
                          style={{
                            padding: '8px 16px',
                            borderRadius: 8,
                            border: 'none',
                            background: '#16a34a',
                            color: '#ffffff',
                            fontSize: 12.5,
                            fontWeight: 800,
                            opacity: (!classConfirmChecked || !classPreview.isReadyToExecute || isProcessing) ? 0.5 : 1,
                            cursor: (!classConfirmChecked || !classPreview.isReadyToExecute || isProcessing) ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {isProcessing && activeAction === 'class' ? 'Promoting Students...' : 'Execute Class Promotion'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          ) : (
            /* Separate History & Rollback Tab */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#1e3a8a' }}>
                    1. Roll Rearrangement History ({rollHistory.length})
                  </h4>
                  <StatusBadge status={rollStatus} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {renderHistoryList(rollHistory, 'No Roll Rearrangement operations have been executed for this examination yet.')}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#166534' }}>
                    2. Class Promotion History ({classHistory.length})
                  </h4>
                  <StatusBadge status={classStatus} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {renderHistoryList(classHistory, 'No Class Promotion operations have been executed for this examination yet.')}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="tp-modal-footer" style={{ borderTop: '1px solid #e2e8f0', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>
            Historical examination results, marksheets, and GPA remain permanently preserved.
          </span>
          <button type="button" className="tp-modal-cancel-btn" onClick={onClose} disabled={isProcessing}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
