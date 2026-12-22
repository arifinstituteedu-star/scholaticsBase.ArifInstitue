import { useEffect, useMemo, useRef, useState } from 'react';
import {
  EXAM_SCOPES,
  buildExamDocument,
  cleanSlug,
  extractGroupLabel,
  getClassGroupsWithIds,
  isAllGroupsLabel,
  resolveClassRecord,
  resolveExamScope,
  resolveGroupInfo,
  selectEligibleParticipantsForExam,
} from '../utils/examScope.js';
import { getBranchKeyByClass, SCHOOL_BRANCHES } from '../utils/schoolResolver.js';
import {
  buildExamOptionalSnapshot,
  getClassOptionalSettings,
  getGroupOptionalSubjects,
} from '../api/optionalSubjects.js';
import {
  getEligibleGroupSubjectsForExam,
  resolveSubjectId,
} from '../api/subjectCascadeService.js';
import {
  POST_EXAM_STATUSES,
  POST_EXAM_STATUS_META,
  normalizePostExamConfig,
} from '../utils/postExamPromotion.js';
import useAlert from '../hooks/useAlert.js';
import useConfirm from '../hooks/useConfirm.js';

const DEFAULT_RULE = {
  cqTotal: 70,
  cqPass: 23,
  mcqTotal: 30,
  mcqPass: 10,
  hasMcq: true,
};

const normalizeRuleFromExam = (rule) => {
  if (!rule || typeof rule !== 'object') return { ...DEFAULT_RULE };
  const isCqMcq = rule.cqTotal != null;
  return {
    cqTotal: isCqMcq ? Number(rule.cqTotal ?? 70) : Number(rule.totalMarks ?? 100),
    cqPass: isCqMcq ? Number(rule.cqPass ?? 23) : Number(rule.passMarks ?? 33),
    mcqTotal: isCqMcq ? Number(rule.mcqTotal ?? 30) : 0,
    mcqPass: isCqMcq ? Number(rule.mcqPass ?? 10) : 0,
    hasMcq: isCqMcq ? rule.hasMcq !== false : false,
  };
};

/**
 * Shared Dynamic Exam Creation & Editing Modal.
 * Enforces Single Source of Truth from Group Subject Assignments and supports
 * immediate editing of subjects (Area A: Assigned Exam Subjects | Area B: Available Group Subjects).
 */
export default function ExamConfigModal({
  classes = [],
  groupSubjectsDocs = [],
  optionalConfig = null,
  initialExam = null,
  existingResultsForExam = [],
  hasEnteredResults = false,
  schoolId = 'PROGGA_DEFAULT',
  actorId = 'admin',
  actorName = 'Administrator',
  onClose,
  onSave,
}) {
  const { showAlert } = useAlert();
  const confirm = useConfirm();
  const isEditMode = Boolean(initialExam);
  const isPublished = Boolean(initialExam?.isPublished || initialExam?.status === 'published');
  const lockStructuralScope = isEditMode && (hasEnteredResults || isPublished);

  const initialBranch = initialExam
    ? (initialExam.branchId || initialExam.branchKey || getBranchKeyByClass(initialExam.targetClass) || 'primary')
    : 'primary';

  const initialScopeInfo = useMemo(
    () => (initialExam ? resolveExamScope(initialExam, classes) : null),
    [initialExam, classes]
  );

  const [selectedBranch, setSelectedBranch] = useState(initialBranch);
  const [name, setName] = useState(initialExam?.name || initialExam?.title || '');
  const [examDate, setExamDate] = useState(initialExam?.date || '');
  const initialPostExam = useMemo(() => normalizePostExamConfig(initialExam), [initialExam]);
  const [rankPromotionEnabled, setRankPromotionEnabled] = useState(initialPostExam.rankPromotionEnabled);
  const [classPromotionEnabled, setClassPromotionEnabled] = useState(initialPostExam.classPromotionEnabled);
  const [examScope, setExamScope] = useState(() => {
    if (initialScopeInfo?.examScope === EXAM_SCOPES.CLASS) return EXAM_SCOPES.CLASS;
    return EXAM_SCOPES.GROUP;
  });
  const [targetGroup, setTargetGroup] = useState(() => {
    if (initialScopeInfo?.examScope === EXAM_SCOPES.CLASS) return 'All Groups';
    if (initialScopeInfo?.groupName && !isAllGroupsLabel(initialScopeInfo.groupName)) return initialScopeInfo.groupName;
    return initialExam?.targetGroup && !isAllGroupsLabel(initialExam.targetGroup) ? initialExam.targetGroup : '';
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredClassOptions = useMemo(() => {
    const list = (classes || [])
      .map((c) => c?.className)
      .filter(Boolean)
      .filter((className) => getBranchKeyByClass(className) === selectedBranch);
    if (isEditMode && initialExam?.targetClass && !list.includes(initialExam.targetClass) && selectedBranch === initialBranch) {
      return [initialExam.targetClass, ...list];
    }
    return list;
  }, [classes, selectedBranch, isEditMode, initialExam, initialBranch]);

  const [targetClass, setTargetClass] = useState(initialExam?.targetClass || '');

  useEffect(() => {
    if (targetClass && filteredClassOptions.includes(targetClass)) return;
    if (filteredClassOptions.length > 0) {
      setTargetClass(filteredClassOptions[0]);
    } else if (!isEditMode) {
      setTargetClass('');
    }
  }, [filteredClassOptions, isEditMode, targetClass]);

  const classObj = useMemo(
    () => resolveClassRecord(classes, targetClass),
    [classes, targetClass]
  );

  const availableGroupObjs = useMemo(() => getClassGroupsWithIds(classObj), [classObj]);
  const availableGroups = useMemo(() => availableGroupObjs.map((g) => g.groupName), [availableGroupObjs]);

  const selectedGroupObj = useMemo(() => {
    if (examScope === EXAM_SCOPES.CLASS) return { groupId: null, groupName: 'All Groups' };
    return resolveGroupInfo(classObj, targetGroup);
  }, [examScope, classObj, targetGroup]);

  useEffect(() => {
    if (examScope === EXAM_SCOPES.CLASS) return;
    if (availableGroups.length > 0) {
      if (!targetGroup || isAllGroupsLabel(targetGroup) || !availableGroups.includes(targetGroup)) {
        setTargetGroup(availableGroups[0]);
      }
    } else if (!targetGroup) {
      setTargetGroup('General');
    }
  }, [targetClass, availableGroups, targetGroup, examScope]);

  // Authoritative Group Subject Eligibility (Single Source of Truth)
  const eligibility = useMemo(() => {
    const effectiveScope = availableGroups.length > 0 ? examScope : EXAM_SCOPES.CLASS;
    const draftExam = {
      examId: initialExam?.examId || 'draft',
      branchId: selectedBranch,
      classId: classObj?.classId || classObj?.id || targetClass,
      targetClass,
      examScope: effectiveScope,
      groupId: effectiveScope === EXAM_SCOPES.GROUP ? selectedGroupObj?.groupId : null,
      targetGroup: effectiveScope === EXAM_SCOPES.GROUP ? selectedGroupObj?.groupName : 'All Groups',
    };
    return getEligibleGroupSubjectsForExam({
      exam: draftExam,
      classObj,
      groupName: effectiveScope === EXAM_SCOPES.GROUP ? (selectedGroupObj?.groupName || targetGroup) : '',
      groupId: effectiveScope === EXAM_SCOPES.GROUP ? selectedGroupObj?.groupId : '',
      branchId: selectedBranch,
      groupSubjectsDocs,
      optionalConfig,
      schoolId,
    });
  }, [
    availableGroups.length,
    examScope,
    initialExam?.examId,
    selectedBranch,
    classObj,
    targetClass,
    selectedGroupObj,
    targetGroup,
    groupSubjectsDocs,
    optionalConfig,
    schoolId,
  ]);

  const eligibleNormalSet = useMemo(
    () => new Set((eligibility.normalSubjects || []).map((s) => cleanSlug(s, ''))),
    [eligibility.normalSubjects]
  );
  const eligibleOptionalSet = useMemo(
    () => new Set((eligibility.optionalSubjects || []).map((s) => cleanSlug(s, ''))),
    [eligibility.optionalSubjects]
  );
  const allEligibleSlugSet = useMemo(
    () => new Set((eligibility.allSubjects || []).map((s) => cleanSlug(s, ''))),
    [eligibility.allSubjects]
  );

  // Area A state: ordered list of currently assigned exam subjects + their rules
  const [assignedOrder, setAssignedOrder] = useState(() => {
    if (isEditMode && initialExam?.subjectRules) {
      const ruleKeys = Object.keys(initialExam.subjectRules);
      if (Array.isArray(initialExam.subjectOrder) && initialExam.subjectOrder.length > 0) {
        const ordered = initialExam.subjectOrder.filter((s) => ruleKeys.includes(s));
        const remaining = ruleKeys.filter((s) => !ordered.includes(s));
        return [...ordered, ...remaining];
      }
      return ruleKeys;
    }
    return [];
  });

  const [rules, setRules] = useState(() => {
    if (isEditMode && initialExam?.subjectRules) {
      const map = {};
      Object.entries(initialExam.subjectRules).forEach(([sub, r]) => {
        if (sub && r) map[sub] = normalizeRuleFromExam(r);
      });
      return map;
    }
    return {};
  });

  // In Create mode, pre-populate Area A with the Group's active subjects when class/group changes
  useEffect(() => {
    if (isEditMode) return;
    const nextSubs = eligibility.allSubjects || [];
    setAssignedOrder(nextSubs);
    setRules((prev) => {
      const next = {};
      nextSubs.forEach((sub) => {
        const optDef = (eligibility.optionalSubjectDefs || []).find(
          (o) => cleanSlug(o.subjectName, '') === cleanSlug(sub, '')
        );
        next[sub] = prev[sub] || (optDef ? {
          cqTotal: Number(optDef.cqTotal ?? 70),
          cqPass: Number(optDef.cqPass ?? 23),
          mcqTotal: optDef.hasMcq === false ? 0 : Number(optDef.mcqTotal ?? 30),
          mcqPass: optDef.hasMcq === false ? 0 : Number(optDef.mcqPass ?? 10),
          hasMcq: optDef.hasMcq !== false,
        } : { ...DEFAULT_RULE });
      });
      return next;
    });
  }, [isEditMode, eligibility.allSubjects, eligibility.optionalSubjectDefs]);

  // Area B: Available Group Subjects not yet assigned in Area A
  const availableToAddSubjects = useMemo(() => {
    const assignedSlugs = new Set(assignedOrder.map((s) => cleanSlug(s, '')));
    return (eligibility.allSubjects || []).filter((sub) => !assignedSlugs.has(cleanSlug(sub, '')));
  }, [eligibility.allSubjects, assignedOrder]);

  // Compute diff vs initialExam for Edit mode
  const subjectDiff = useMemo(() => {
    if (!isEditMode) {
      return { added: assignedOrder, removed: [], kept: [] };
    }
    const origKeys = Object.keys(initialExam?.subjectRules || {});
    const origSlugs = new Set(origKeys.map((s) => cleanSlug(s, '')));
    const currSlugs = new Set(assignedOrder.map((s) => cleanSlug(s, '')));

    const added = assignedOrder.filter((s) => !origSlugs.has(cleanSlug(s, '')));
    const removed = origKeys.filter((s) => !currSlugs.has(cleanSlug(s, '')));
    const kept = assignedOrder.filter((s) => origSlugs.has(cleanSlug(s, '')));
    return { added, removed, kept };
  }, [isEditMode, initialExam, assignedOrder]);

  // Count existing marks affected by any removed subjects (Case B / Case C protection)
  const marksAffectedByRemoval = useMemo(() => {
    if (!isEditMode || subjectDiff.removed.length === 0) return { count: 0, bySubject: {} };
    const removedSlugs = new Set(subjectDiff.removed.map((s) => cleanSlug(s, '')));
    const bySubject = {};
    let count = 0;
    (existingResultsForExam || []).forEach((r) => {
      if (!r?.subject) return;
      const slug = cleanSlug(r.subjectId || r.subject, '');
      if (removedSlugs.has(slug)) {
        count += 1;
        bySubject[r.subject] = (bySubject[r.subject] || 0) + 1;
      }
    });
    return { count, bySubject };
  }, [isEditMode, subjectDiff.removed, existingResultsForExam]);

  const eligibleParticipantsPreview = useMemo(() => {
    if (!classObj || !targetClass) return [];
    const effectiveScope = availableGroups.length > 0 ? examScope : EXAM_SCOPES.CLASS;
    if (effectiveScope === EXAM_SCOPES.GROUP && (!selectedGroupObj?.groupId || isAllGroupsLabel(targetGroup))) {
      return [];
    }
    const draftExam = {
      examId: initialExam?.examId || 'preview',
      name: name || 'Preview',
      branchId: selectedBranch,
      classId: classObj.classId || classObj.id || targetClass,
      targetClass,
      examScope: effectiveScope,
      groupId: effectiveScope === EXAM_SCOPES.GROUP ? selectedGroupObj.groupId : null,
      targetGroup: effectiveScope === EXAM_SCOPES.GROUP ? selectedGroupObj.groupName : 'All Groups',
    };
    return selectEligibleParticipantsForExam({ exam: draftExam, classObj, schoolId });
  }, [classObj, targetClass, availableGroups.length, examScope, selectedGroupObj, targetGroup, initialExam?.examId, name, selectedBranch, schoolId]);

  const classKeyForOpt = classObj?.classId || classObj?.className || targetClass;
  const classOptSettings = useMemo(() => {
    if (!optionalConfig || !targetClass) return { optionalSubjectEnabled: false };
    return getClassOptionalSettings(optionalConfig, {
      branchKey: selectedBranch,
      classKey: classKeyForOpt,
      sessionId: optionalConfig?.activeSession,
    });
  }, [optionalConfig, selectedBranch, classKeyForOpt, targetClass]);

  const groupOptSubjects = useMemo(() => {
    if (!classOptSettings.optionalSubjectEnabled || !targetGroup) return [];
    return getGroupOptionalSubjects(optionalConfig, {
      branchKey: selectedBranch,
      classKey: classKeyForOpt,
      groupName: extractGroupLabel(targetGroup) || 'General',
      sessionId: optionalConfig?.activeSession,
    }).filter((s) => s.status !== 'Inactive');
  }, [classOptSettings.optionalSubjectEnabled, optionalConfig, selectedBranch, classKeyForOpt, targetGroup]);

  const groupStudentsForOpt = useMemo(() => {
    if (!classObj) return [];
    const grp = extractGroupLabel(targetGroup);
    return (classObj.students || []).filter((s) => {
      if (!grp || grp === 'All' || isAllGroupsLabel(grp)) return true;
      return extractGroupLabel(s.group || s.section).toLowerCase() === grp.toLowerCase();
    });
  }, [classObj, targetGroup]);

  const optPreviewStats = useMemo(() => {
    if (!classOptSettings.optionalSubjectEnabled) return null;
    const compulsory = assignedOrder.filter((s) => !eligibleOptionalSet.has(cleanSlug(s, '')));
    return buildExamOptionalSnapshot({
      config: optionalConfig,
      branchKey: selectedBranch,
      classKey: classKeyForOpt,
      groupName: extractGroupLabel(targetGroup) || 'General',
      sessionId: optionalConfig?.activeSession,
      compulsorySubjects: compulsory,
      groupStudents: groupStudentsForOpt,
    });
  }, [classOptSettings.optionalSubjectEnabled, optionalConfig, selectedBranch, classKeyForOpt, targetGroup, assignedOrder, eligibleOptionalSet, groupStudentsForOpt]);

  const isDirty = useMemo(() => {
    if (!isEditMode) {
      return Boolean(name.trim() || examDate || assignedOrder.length > 0);
    }
    const origName = String(initialExam?.name || initialExam?.title || '').trim();
    if (name.trim() !== origName) return true;
    if (String(examDate || '') !== String(initialExam?.date || '')) return true;
    if (selectedBranch !== initialBranch) return true;
    if (targetClass !== (initialExam?.targetClass || '')) return true;
    if (examScope !== (initialExam?.examScope || (isAllGroupsLabel(initialExam?.targetGroup) ? EXAM_SCOPES.CLASS : EXAM_SCOPES.GROUP))) return true;
    if ((extractGroupLabel(targetGroup) || 'General') !== (extractGroupLabel(initialExam?.targetGroup) || 'General')) return true;
    if (rankPromotionEnabled !== initialPostExam.rankPromotionEnabled) return true;
    if (classPromotionEnabled !== initialPostExam.classPromotionEnabled) return true;
    if (subjectDiff.added.length > 0 || subjectDiff.removed.length > 0) return true;

    const origOrder = Array.isArray(initialExam?.subjectOrder)
      ? initialExam.subjectOrder
      : Object.keys(initialExam?.subjectRules || {});
    if (JSON.stringify(assignedOrder) !== JSON.stringify(origOrder)) return true;

    const origRules = initialExam?.subjectRules || {};
    for (const sub of assignedOrder) {
      const a = rules[sub];
      const b = normalizeRuleFromExam(origRules[sub]);
      if (!a) return true;
      if (
        Number(a.cqTotal) !== Number(b.cqTotal) ||
        Number(a.cqPass) !== Number(b.cqPass) ||
        Boolean(a.hasMcq) !== Boolean(b.hasMcq) ||
        Number(a.mcqTotal) !== Number(b.mcqTotal) ||
        Number(a.mcqPass) !== Number(b.mcqPass)
      ) {
        return true;
      }
    }
    return false;
  }, [isEditMode, initialExam, name, examDate, selectedBranch, initialBranch, targetClass, examScope, targetGroup, rankPromotionEnabled, classPromotionEnabled, initialPostExam, subjectDiff, assignedOrder, rules]);

  const handleRequestClose = async () => {
    if (isSubmitting) return;
    if (isDirty) {
      const discard = await confirm({
        title: 'Discard Unsaved Changes?',
        message: 'You have unsaved changes to this examination. Discard and close?',
        confirmText: 'Discard Changes',
        cancelText: 'Keep Editing',
      });
      if (!discard) return;
    }
    onClose();
  };

  const handleRequestCloseRef = useRef(handleRequestClose);
  handleRequestCloseRef.current = handleRequestClose;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleRequestCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAddSubjectToExam = (subjectName) => {
    const cleanName = String(subjectName || '').trim();
    if (!cleanName) return;
    const slug = cleanSlug(cleanName, '');
    if (assignedOrder.some((s) => cleanSlug(s, '') === slug)) return;

    const optDef = (eligibility.optionalSubjectDefs || []).find(
      (o) => cleanSlug(o.subjectName, '') === slug
    );
    setAssignedOrder((prev) => [...prev, cleanName]);
    setRules((prev) => ({
      ...prev,
      [cleanName]: optDef
        ? {
            cqTotal: Number(optDef.cqTotal ?? 70),
            cqPass: Number(optDef.cqPass ?? 23),
            mcqTotal: optDef.hasMcq === false ? 0 : Number(optDef.mcqTotal ?? 30),
            mcqPass: optDef.hasMcq === false ? 0 : Number(optDef.mcqPass ?? 10),
            hasMcq: optDef.hasMcq !== false,
          }
        : { ...DEFAULT_RULE },
    }));
  };

  const handleAddAllEligible = () => {
    availableToAddSubjects.forEach((sub) => handleAddSubjectToExam(sub));
  };

  const handleRemoveSubjectFromExam = async (subjectName) => {
    if (assignedOrder.length <= 1) {
      showAlert('An examination must keep at least one assigned subject. Add another subject before removing this one.', 'Cannot Remove Last Subject', 'warning');
      return;
    }
    // Warn immediately if removing a subject that already has marks entered
    const existingCount = (existingResultsForExam || []).filter(
      (r) => cleanSlug(r?.subjectId || r?.subject, '') === cleanSlug(subjectName, '')
    ).length;

    if (existingCount > 0) {
      const ok = await confirm({
        title: `Remove "${subjectName}" from Exam?`,
        message: `"${subjectName}" already has ${existingCount} student mark record${existingCount !== 1 ? 's' : ''} in this examination. Removing it when you save will delete those marks for this exam only and recalculate student totals/GPAs. Its Group Subject Assignment will remain intact.`,
        confirmText: 'Remove from Exam',
        cancelText: 'Keep Subject',
      });
      if (!ok) return;
    }

    setAssignedOrder((prev) => prev.filter((s) => s !== subjectName));
    setRules((prev) => {
      const next = { ...prev };
      delete next[subjectName];
      return next;
    });
  };

  const handleMoveSubject = (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= assignedOrder.length) return;
    setAssignedOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const handleRuleChange = (subject, field, value) => {
    const coerced = field === 'hasMcq'
      ? (value === '1' || value === true)
      : (parseInt(value, 10) || 0);

    setRules((prev) => ({
      ...prev,
      [subject]: {
        ...(prev[subject] || DEFAULT_RULE),
        [field]: coerced,
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (isEditMode && !isDirty) {
      onClose();
      return;
    }

    if (!name.trim()) {
      showAlert('Please enter an exam name.', 'Validation Error', 'warning');
      return;
    }
    if (!targetClass) {
      showAlert('Please select a target class.', 'Validation Error', 'warning');
      return;
    }
    if (assignedOrder.length === 0) {
      showAlert('Please assign at least one eligible Group subject to this examination.', 'Validation Error', 'warning');
      return;
    }

    const isPrimaryBranch = selectedBranch === 'primary';
    const activeRules = {};

    for (const sub of assignedOrder) {
      const rule = rules[sub] || DEFAULT_RULE;
      if (Number(rule.cqPass) > Number(rule.cqTotal)) {
        showAlert(`"${sub}": CQ Pass marks (${rule.cqPass}) cannot exceed CQ Total (${rule.cqTotal}).`, 'Validation Error', 'warning');
        return;
      }
      if (rule.hasMcq && Number(rule.mcqPass) > Number(rule.mcqTotal)) {
        showAlert(`"${sub}": ${isPrimaryBranch ? 'Tutorial' : 'MCQ'} Pass marks (${rule.mcqPass}) cannot exceed ${isPrimaryBranch ? 'Tutorial' : 'MCQ'} Total (${rule.mcqTotal}).`, 'Validation Error', 'warning');
        return;
      }
      activeRules[sub] = {
        subjectId: resolveSubjectId(sub),
        cqTotal: Number(rule.cqTotal) || 0,
        cqPass: Number(rule.cqPass) || 0,
        mcqTotal: rule.hasMcq ? (Number(rule.mcqTotal) || 0) : 0,
        mcqPass: rule.hasMcq ? (Number(rule.mcqPass) || 0) : 0,
        hasMcq: rule.hasMcq !== false,
      };
    }

    // Phase 10 Case C: Results Already Published
    const rulesOrSubjectsChanged =
      subjectDiff.added.length > 0 ||
      subjectDiff.removed.length > 0 ||
      JSON.stringify(activeRules) !== JSON.stringify(initialExam?.subjectRules || {});

    if (isEditMode && isPublished && rulesOrSubjectsChanged) {
      const proceedPublished = await confirm({
        title: 'Confirm Published Examination Update',
        message:
          `This examination is already PUBLISHED. Saving these changes will:` +
          `\n• Add ${subjectDiff.added.length} subject(s), remove ${subjectDiff.removed.length} subject(s)` +
          (marksAffectedByRemoval.count > 0 ? `\n• Delete ${marksAffectedByRemoval.count} mark record(s) for removed subject(s)` : '') +
          `\n• Recalculate published results, GPAs, and invalidate previous Marksheet PDFs` +
          `\n• Record an administrative audit log event\n\nUnrelated subject marks will be preserved. Proceed?`,
        confirmText: 'Update Published Exam',
        cancelText: 'Cancel',
      });
      if (!proceedPublished) return;
    } else if (isEditMode && hasEnteredResults && !isPublished && rulesOrSubjectsChanged) {
      // Phase 10 Case B: Some Marks Already Entered
      const proceedPartial = await confirm({
        title: 'Confirm Examination Subject Update',
        message:
          `Marks have already been entered for this examination.` +
          (subjectDiff.removed.length > 0
            ? `\n• Removing [${subjectDiff.removed.join(', ')}] will delete ${marksAffectedByRemoval.count} mark record(s) for those subject(s) in this exam only and recalculate affected student GPAs/totals.`
            : '') +
          (subjectDiff.added.length > 0
            ? `\n• Adding [${subjectDiff.added.join(', ')}] will make them available in Quick Entry and Result Entry without affecting existing marks.`
            : '') +
          `\n\nContinue?`,
        confirmText: 'Save Changes',
        cancelText: 'Cancel',
      });
      if (!proceedPartial) return;
    }

    const effectiveScope = availableGroups.length > 0 ? examScope : EXAM_SCOPES.CLASS;
    if (effectiveScope === EXAM_SCOPES.GROUP && (!selectedGroupObj?.groupId || isAllGroupsLabel(targetGroup))) {
      showAlert('Please select a valid target Group for this Group-specific examination.', 'Validation Error', 'warning');
      return;
    }

    const compulsoryForSnap = assignedOrder.filter((s) => !eligibleOptionalSet.has(cleanSlug(s, '')));
    let optionalSnapshot = initialExam?.optionalSnapshot || { optionalSubjectEnabled: false };

    if (classOptSettings.optionalSubjectEnabled) {
      if (!isEditMode && optPreviewStats?.unassignedCount > 0 && classOptSettings.allocationPolicy?.allowUnassignedExamCreation === false) {
        showAlert(
          `${optPreviewStats.unassignedCount} student(s) in ${targetGroup} have no optional subject assigned. Assign optional subjects before saving this exam.`,
          'Incomplete Optional Allocation',
          'warning'
        );
        return;
      }
      optionalSnapshot = buildExamOptionalSnapshot({
        config: optionalConfig,
        branchKey: selectedBranch,
        classKey: classKeyForOpt,
        groupName: effectiveScope === EXAM_SCOPES.CLASS ? 'All Groups' : (selectedGroupObj?.groupName || extractGroupLabel(targetGroup) || 'General'),
        sessionId: optionalConfig?.activeSession,
        compulsorySubjects: compulsoryForSnap,
        groupStudents: groupStudentsForOpt,
      });
      if (isEditMode && initialExam?.optionalSnapshot?.snapshotVersion) {
        optionalSnapshot.snapshotVersion = Number(initialExam.optionalSnapshot.snapshotVersion) + 1;
      }
    } else if (!isEditMode) {
      optionalSnapshot = { optionalSubjectEnabled: false };
    }

    const now = new Date().toISOString();
    const auditEntry = isEditMode
      ? {
          action: 'exam_updated',
          timestamp: now,
          updatedBy: actorName,
          addedSubjects: subjectDiff.added,
          removedSubjects: subjectDiff.removed,
          previousName: initialExam?.name || '',
          newName: name.trim(),
        }
      : {
          action: 'exam_created',
          timestamp: now,
          createdBy: actorName,
          name: name.trim(),
        };

    const builtExam = buildExamDocument({
      examId: isEditMode ? (initialExam.examId || initialExam.id || initialExam.key) : undefined,
      examName: name.trim(),
      branchId: selectedBranch,
      classObj,
      targetClass,
      examScope: effectiveScope,
      groupInput: effectiveScope === EXAM_SCOPES.GROUP ? (selectedGroupObj?.groupName || targetGroup) : null,
      explicitGroupId: effectiveScope === EXAM_SCOPES.GROUP ? selectedGroupObj?.groupId : null,
      subjectRules: activeRules,
      optionalSnapshot,
      schoolId,
      actorName,
      existingExam: isEditMode ? initialExam : null,
      extraFields: {
        ...(examDate ? { date: examDate } : { date: '' }),
        subjectOrder: [...assignedOrder],
        postExamActions: {
          ...initialPostExam,
          rankPromotionEnabled,
          classPromotionEnabled,
          rollRearrangement: {
            ...initialPostExam.rollRearrangement,
            enabled: rankPromotionEnabled,
            status:
              initialPostExam.rollRearrangement.status === POST_EXAM_STATUSES.COMPLETED ||
              initialPostExam.rollRearrangement.status === POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS ||
              initialPostExam.rollRearrangement.status === POST_EXAM_STATUSES.PROCESSING ||
              initialPostExam.rollRearrangement.status === POST_EXAM_STATUSES.REVERSED
                ? initialPostExam.rollRearrangement.status
                : (rankPromotionEnabled ? POST_EXAM_STATUSES.PENDING_RESULTS : POST_EXAM_STATUSES.NOT_CONFIGURED),
          },
          classPromotion: {
            ...initialPostExam.classPromotion,
            enabled: classPromotionEnabled,
            status:
              initialPostExam.classPromotion.status === POST_EXAM_STATUSES.COMPLETED ||
              initialPostExam.classPromotion.status === POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS ||
              initialPostExam.classPromotion.status === POST_EXAM_STATUSES.PROCESSING ||
              initialPostExam.classPromotion.status === POST_EXAM_STATUSES.REVERSED
                ? initialPostExam.classPromotion.status
                : (classPromotionEnabled ? POST_EXAM_STATUSES.PENDING_RESULTS : POST_EXAM_STATUSES.NOT_CONFIGURED),
          },
          status:
            initialPostExam.status === POST_EXAM_STATUSES.COMPLETED ||
            initialPostExam.status === POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS ||
            initialPostExam.status === POST_EXAM_STATUSES.PROCESSING ||
            initialPostExam.status === POST_EXAM_STATUSES.REVERSED
              ? initialPostExam.status
              : (rankPromotionEnabled || classPromotionEnabled
                ? POST_EXAM_STATUSES.PENDING_RESULTS
                : POST_EXAM_STATUSES.NOT_CONFIGURED),
        },
        auditHistory: [auditEntry, ...(Array.isArray(initialExam?.auditHistory) ? initialExam.auditHistory : [])].slice(0, 50),
      },
    });
    const participants = selectEligibleParticipantsForExam({ exam: builtExam, classObj, schoolId });
    builtExam.participantCount = participants.length;

    setIsSubmitting(true);
    try {
      await onSave(builtExam, {
        mode: isEditMode ? 'edit' : 'create',
        participants,
        addedSubjects: subjectDiff.added,
        removedSubjects: subjectDiff.removed,
        actorId,
        actorName,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="tp-modal-overlay" onClick={handleRequestClose}>
      <div className="tp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '860px', width: '95%' }}>
        <div className="tp-modal-header" style={{ borderBottomColor: isEditMode ? '#2563eb' : '#8b5cf6' }}>
          <div>
            <h3 className="tp-modal-title" style={{ margin: 0 }}>
              {isEditMode ? '✏️ Edit Examination & Subjects' : '⚙️ Configure New Exam Session'}
            </h3>
            {isEditMode && (
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: 2, fontWeight: 600 }}>
                Status: {isPublished ? '🔒 Published' : '🟢 Active'} · Marksheet v{initialExam?.marksheetVersion || 1}
              </div>
            )}
          </div>
          <button type="button" className="tp-modal-close" onClick={handleRequestClose}>✕</button>
        </div>

        <form className="tp-modal-body" onSubmit={handleSubmit}>
          {isEditMode && (isPublished || hasEnteredResults) && (
            <div
              style={{
                marginBottom: 14,
                padding: '10px 14px',
                borderRadius: 10,
                background: isPublished ? '#fef3c7' : '#eff6ff',
                border: isPublished ? '1px solid #f59e0b' : '1px solid #93c5fd',
                color: isPublished ? '#92400e' : '#1e3a8a',
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              {isPublished
                ? '⚠️ Published Examination: You can add or remove eligible Group subjects. Saving subject changes will require confirmation, recalculate published results, bump Marksheet version, and log an audit event.'
                : 'ℹ️ Marks Already Entered: Branch, Class, and Group are locked. Adding eligible Group subjects preserves all existing marks; removing a subject will ask confirmation before deleting its exam marks.'}
            </div>
          )}

          {/* ── EXAM INFORMATION ── */}
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, marginBottom: 16 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 10 }}>
              Exam Information
            </div>

            <div className="tp-form-grid" style={{ gap: '12px' }}>
              <div className="tp-form-group">
                <label className="tp-form-label">Exam Name *</label>
                <input
                  className="tp-form-input"
                  type="text"
                  placeholder="e.g., Annual Examination 2026"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="tp-form-group">
                <label className="tp-form-label">Institution Branch / Track *</label>
                <select
                  className="tp-form-input"
                  value={selectedBranch}
                  disabled={lockStructuralScope}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  style={{ opacity: lockStructuralScope ? 0.65 : 1, cursor: lockStructuralScope ? 'not-allowed' : 'pointer' }}
                >
                  {Object.keys(SCHOOL_BRANCHES || {}).map((key) => (
                    <option key={key} value={key}>
                      {SCHOOL_BRANCHES[key]?.emoji || '🏫'} {SCHOOL_BRANCHES[key]?.name || key}
                    </option>
                  ))}
                </select>
              </div>

              <div className="tp-form-group">
                <label className="tp-form-label">Target Class *</label>
                <select
                  className="tp-form-input"
                  value={targetClass}
                  disabled={lockStructuralScope}
                  onChange={(e) => setTargetClass(e.target.value)}
                  required
                  style={{ opacity: lockStructuralScope ? 0.65 : 1, cursor: lockStructuralScope ? 'not-allowed' : 'pointer' }}
                >
                  {filteredClassOptions.length > 0 ? (
                    filteredClassOptions.map((cls) => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))
                  ) : (
                    <option value="" disabled>No classes configured in this branch</option>
                  )}
                </select>
              </div>

              <div className="tp-form-group">
                <label className="tp-form-label">Exam Date (Optional)</label>
                <input
                  className="tp-form-input"
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                />
              </div>

              {availableGroups.length > 0 && (
                <>
                  <div className="tp-form-group">
                    <label className="tp-form-label">Examination Scope *</label>
                    <select
                      className="tp-form-input"
                      value={examScope}
                      disabled={lockStructuralScope}
                      onChange={(e) => {
                        const nextScope = e.target.value;
                        setExamScope(nextScope);
                        if (nextScope === EXAM_SCOPES.GROUP && (!targetGroup || isAllGroupsLabel(targetGroup))) {
                          setTargetGroup(availableGroups[0] || 'General');
                        }
                      }}
                      style={{ opacity: lockStructuralScope ? 0.65 : 1, cursor: lockStructuralScope ? 'not-allowed' : 'pointer' }}
                    >
                      <option value={EXAM_SCOPES.GROUP}>Group-Specific Exam (Single Group Only)</option>
                      <option value={EXAM_SCOPES.CLASS}>Class-Wide Exam (All Groups Combined)</option>
                    </select>
                  </div>

                  {examScope === EXAM_SCOPES.GROUP && (
                    <div className="tp-form-group">
                      <label className="tp-form-label">Target Group *</label>
                      <select
                        className="tp-form-input"
                        value={targetGroup}
                        disabled={lockStructuralScope}
                        onChange={(e) => setTargetGroup(e.target.value)}
                        required
                        style={{ opacity: lockStructuralScope ? 0.65 : 1, cursor: lockStructuralScope ? 'not-allowed' : 'pointer' }}
                      >
                        {availableGroupObjs.map((grp) => (
                          <option key={grp.groupId} value={grp.groupName}>{grp.groupName}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}
            </div>

            <div style={{
              marginTop: 12,
              padding: '8px 12px',
              borderRadius: 8,
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#1e3a8a',
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
            }}>
              <span>
                👥 Eligible Participants: <strong>{eligibleParticipantsPreview.length}</strong> active student{eligibleParticipantsPreview.length !== 1 ? 's' : ''}
                {availableGroups.length > 0 && examScope === EXAM_SCOPES.GROUP && selectedGroupObj?.groupName
                  ? ` (${selectedGroupObj.groupName} Group only)`
                  : ' (All active students in class)'}
              </span>
              {classOptSettings.optionalSubjectEnabled && optPreviewStats && (
                <span>🎯 Optional Engine Active ({groupOptSubjects.length} optional subject{groupOptSubjects.length !== 1 ? 's' : ''})</span>
              )}
            </div>
          </div>

          {/* ── POST-EXAM ACADEMIC ACTIONS ── */}
          <div style={{
            background: '#f8fafc',
            border: '1.5px solid #e2e8f0',
            borderRadius: 12,
            padding: 14,
            marginBottom: 16,
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 10,
            }}>
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '.06em' }}>
                  POST-EXAM ACADEMIC ACTIONS
                </div>
                <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                  Both options work independently. No student roll, class, or branch changes happen when saving this exam — changes run only after results are finalized, previewed, and confirmed.
                </div>
              </div>
              {isEditMode && (() => {
                const stMeta = POST_EXAM_STATUS_META[initialPostExam.status] || POST_EXAM_STATUS_META[POST_EXAM_STATUSES.NOT_CONFIGURED];
                return (
                  <span style={{
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '3px 10px',
                    borderRadius: 999,
                    background: stMeta.bg,
                    color: stMeta.color,
                    border: `1px solid ${stMeta.border}`,
                  }}>
                    Status: {stMeta.label}
                  </span>
                );
              })()}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
              <label
                title="When enabled, after marks entry and ranking are finalized, the administrator can preview and apply new sequential roll numbers based on each eligible student's final examination rank."
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '12px',
                  borderRadius: 10,
                  background: rankPromotionEnabled ? '#eff6ff' : '#ffffff',
                  border: `1.5px solid ${rankPromotionEnabled ? '#3b82f6' : '#cbd5e1'}`,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <input
                  type="checkbox"
                  checked={rankPromotionEnabled}
                  onChange={(e) => setRankPromotionEnabled(e.target.checked)}
                  style={{ width: 17, height: 17, marginTop: 2, accentColor: '#2563eb', cursor: 'pointer', flexShrink: 0 }}
                />
                <span>
                  <span style={{ display: 'block', fontSize: 13, fontWeight: 800, color: '#0f172a' }}>
                    Enable Rank-Based Roll Rearrangement
                  </span>
                  <span style={{ display: 'block', fontSize: 11.5, color: '#475569', marginTop: 3, lineHeight: 1.4 }}>
                    Reassign student roll numbers according to examination rank while keeping students in their existing class. Independent of Class Promotion — no destination mapping required.
                  </span>
                </span>
              </label>

              <label
                title="When enabled, after marks entry and final results are ready, the administrator can preview and promote eligible students to the next academic class and branch (Primary → High School → College) according to progression rules."
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '12px',
                  borderRadius: 10,
                  background: classPromotionEnabled ? '#f0fdf4' : '#ffffff',
                  border: `1.5px solid ${classPromotionEnabled ? '#16a34a' : '#cbd5e1'}`,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <input
                  type="checkbox"
                  checked={classPromotionEnabled}
                  onChange={(e) => setClassPromotionEnabled(e.target.checked)}
                  style={{ width: 17, height: 17, marginTop: 2, accentColor: '#16a34a', cursor: 'pointer', flexShrink: 0 }}
                />
                <span>
                  <span style={{ display: 'block', fontSize: 13, fontWeight: 800, color: '#0f172a' }}>
                    Enable Class Promotion
                  </span>
                  <span style={{ display: 'block', fontSize: 11.5, color: '#475569', marginTop: 3, lineHeight: 1.4 }}>
                    Promote eligible students to the next academic class and branch according to progression rules. Independent of Roll Rearrangement.
                  </span>
                </span>
              </label>
            </div>
          </div>

          {/* ── SUBJECT MANAGEMENT: AREA A & AREA B ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* AREA A: Currently Assigned Exam Subjects */}
            <div style={{ border: '1.5px solid #bfdbfe', borderRadius: 12, overflow: 'hidden', background: '#ffffff' }}>
              <div style={{
                padding: '10px 14px',
                background: '#eff6ff',
                borderBottom: '1px solid #bfdbfe',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 800, color: '#1e3a8a' }}>
                    A. Currently Assigned Exam Subjects ({assignedOrder.length})
                  </h4>
                  <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#475569' }}>
                    Edit full/pass marks, reorder subjects, or remove a subject from this exam only.
                  </p>
                </div>
                <div style={{ fontSize: 11, color: '#475569', fontWeight: 600 }}>
                  CQ = Creative · {selectedBranch === 'primary' ? 'Tut = Tutorial' : 'MCQ = Multiple Choice'}
                </div>
              </div>

              <div style={{ maxHeight: '280px', overflowY: 'auto', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '8px 8px', textAlign: 'center', fontSize: 10.5, fontWeight: 700, color: '#475569', width: 64 }}>Order</th>
                      <th style={{ padding: '8px 10px', textAlign: 'left', fontSize: 10.5, fontWeight: 700, color: '#1e3a8a' }}>Subject</th>
                      <th style={{ padding: '8px 6px', textAlign: 'center', fontSize: 10.5, fontWeight: 700, color: '#2563eb', width: 78 }}>CQ Total</th>
                      <th style={{ padding: '8px 6px', textAlign: 'center', fontSize: 10.5, fontWeight: 700, color: '#2563eb', width: 74 }}>CQ Pass</th>
                      <th style={{ padding: '8px 6px', textAlign: 'center', fontSize: 10.5, fontWeight: 700, color: '#7c3aed', width: 66 }}>{selectedBranch === 'primary' ? 'Tut?' : 'MCQ?'}</th>
                      <th style={{ padding: '8px 6px', textAlign: 'center', fontSize: 10.5, fontWeight: 700, color: '#7c3aed', width: 78 }}>{selectedBranch === 'primary' ? 'Tut Total' : 'MCQ Total'}</th>
                      <th style={{ padding: '8px 6px', textAlign: 'center', fontSize: 10.5, fontWeight: 700, color: '#7c3aed', width: 74 }}>{selectedBranch === 'primary' ? 'Tut Pass' : 'MCQ Pass'}</th>
                      <th style={{ padding: '8px 6px', textAlign: 'center', fontSize: 10.5, fontWeight: 700, color: '#475569', width: 58 }}>Total</th>
                      <th style={{ padding: '8px 8px', textAlign: 'center', fontSize: 10.5, fontWeight: 700, color: '#dc2626', width: 82 }}>Remove</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignedOrder.length === 0 ? (
                      <tr>
                        <td colSpan={9} style={{ padding: '24px 14px', textAlign: 'center', color: '#64748b', fontSize: 12.5, fontWeight: 600 }}>
                          No subjects currently assigned to this exam. Add eligible Group subjects from Section B below.
                        </td>
                      </tr>
                    ) : (
                      assignedOrder.map((sub, idx) => {
                        const rule = rules[sub] || DEFAULT_RULE;
                        const hasMcq = rule.hasMcq !== false;
                        const combined = Number(rule.cqTotal || 0) + (hasMcq ? Number(rule.mcqTotal || 0) : 0);
                        const subSlug = cleanSlug(sub, '');
                        const isOpt = eligibleOptionalSet.has(subSlug);
                        const isOrphaned = !allEligibleSlugSet.has(subSlug) && !eligibleNormalSet.has(subSlug);
                        const inputStyle = {
                          width: '62px',
                          padding: '4px 5px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          textAlign: 'center',
                          fontWeight: 700,
                          fontSize: 12.5,
                        };

                        return (
                          <tr key={sub} style={{ borderBottom: '1px solid #f1f5f9', background: '#ffffff' }}>
                            <td style={{ padding: '6px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveSubject(idx, -1)}
                                title="Move Up"
                                style={{ border: '1px solid #cbd5e1', background: '#f8fafc', borderRadius: 4, padding: '2px 5px', cursor: idx === 0 ? 'not-allowed' : 'pointer', opacity: idx === 0 ? 0.4 : 1, marginRight: 3, fontSize: 11 }}
                              >↑</button>
                              <button
                                type="button"
                                disabled={idx === assignedOrder.length - 1}
                                onClick={() => handleMoveSubject(idx, 1)}
                                title="Move Down"
                                style={{ border: '1px solid #cbd5e1', background: '#f8fafc', borderRadius: 4, padding: '2px 5px', cursor: idx === assignedOrder.length - 1 ? 'not-allowed' : 'pointer', opacity: idx === assignedOrder.length - 1 ? 0.4 : 1, fontSize: 11 }}
                              >↓</button>
                            </td>
                            <td style={{ padding: '8px 10px', fontWeight: 700, color: '#0f172a' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span>{sub}</span>
                                {isOpt && (
                                  <span style={{ fontSize: 10, fontWeight: 800, padding: '1px 6px', borderRadius: 999, background: '#eef2ff', color: '#4338ca', border: '1px solid #c7d2fe' }}>
                                    Optional
                                  </span>
                                )}
                                {isOrphaned && (
                                  <span style={{ fontSize: 10, fontWeight: 800, padding: '1px 6px', borderRadius: 999, background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' }}>
                                    Not in Group
                                  </span>
                                )}
                              </div>
                            </td>
                            <td style={{ padding: '6px', textAlign: 'center' }}>
                              <input
                                type="number" min="1" max="500"
                                style={inputStyle}
                                value={rule.cqTotal ?? 70}
                                onChange={(e) => handleRuleChange(sub, 'cqTotal', e.target.value)}
                                required
                              />
                            </td>
                            <td style={{ padding: '6px', textAlign: 'center' }}>
                              <input
                                type="number" min="0" max={rule.cqTotal ?? 70}
                                style={{ ...inputStyle, borderColor: Number(rule.cqPass) > Number(rule.cqTotal) ? '#fca5a5' : '#cbd5e1' }}
                                value={rule.cqPass ?? 23}
                                onChange={(e) => handleRuleChange(sub, 'cqPass', e.target.value)}
                                required
                              />
                            </td>
                            <td style={{ padding: '6px', textAlign: 'center' }}>
                              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                                <input
                                  type="checkbox"
                                  checked={hasMcq}
                                  onChange={(e) => handleRuleChange(sub, 'hasMcq', e.target.checked ? '1' : '0')}
                                  style={{ width: 15, height: 15, accentColor: '#7c3aed' }}
                                />
                                <span style={{ fontSize: 10.5, fontWeight: 700, color: hasMcq ? '#7c3aed' : '#94a3b8' }}>{hasMcq ? 'ON' : 'OFF'}</span>
                              </label>
                            </td>
                            <td style={{ padding: '6px', textAlign: 'center' }}>
                              <input
                                type="number" min="0" max="500"
                                disabled={!hasMcq}
                                style={{ ...inputStyle, opacity: hasMcq ? 1 : 0.35 }}
                                value={rule.mcqTotal ?? 30}
                                onChange={(e) => handleRuleChange(sub, 'mcqTotal', e.target.value)}
                              />
                            </td>
                            <td style={{ padding: '6px', textAlign: 'center' }}>
                              <input
                                type="number" min="0" max={rule.mcqTotal ?? 30}
                                disabled={!hasMcq}
                                style={{ ...inputStyle, opacity: hasMcq ? 1 : 0.35, borderColor: hasMcq && Number(rule.mcqPass) > Number(rule.mcqTotal) ? '#fca5a5' : '#cbd5e1' }}
                                value={rule.mcqPass ?? 10}
                                onChange={(e) => handleRuleChange(sub, 'mcqPass', e.target.value)}
                              />
                            </td>
                            <td style={{ padding: '6px', textAlign: 'center', fontWeight: 800, color: '#0f172a' }}>
                              {combined}
                            </td>
                            <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                              <button
                                type="button"
                                onClick={() => handleRemoveSubjectFromExam(sub)}
                                title={`Remove ${sub} from this exam only (keeps Group Assignment)`}
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: 6,
                                  border: '1px solid #fecaca',
                                  background: '#fef2f2',
                                  color: '#dc2626',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* AREA B: Available Group Subjects */}
            <div style={{ border: '1.5px solid #bbf7d0', borderRadius: 12, overflow: 'hidden', background: '#ffffff' }}>
              <div style={{
                padding: '10px 14px',
                background: '#f0fdf4',
                borderBottom: '1px solid #bbf7d0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 800, color: '#166534' }}>
                    B. Available Group Subjects ({availableToAddSubjects.length} Ready to Add)
                  </h4>
                  <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#475569' }}>
                    Active subjects assigned to <strong>{targetClass || 'Class'}</strong>{examScope === EXAM_SCOPES.GROUP && selectedGroupObj?.groupName ? ` — ${selectedGroupObj.groupName}` : ''}. Other groups, deleted, and inactive subjects are excluded.
                  </p>
                </div>
                {availableToAddSubjects.length > 0 && (
                  <button
                    type="button"
                    onClick={handleAddAllEligible}
                    style={{
                      padding: '5px 12px',
                      borderRadius: 8,
                      border: '1px solid #86efac',
                      background: '#dcfce7',
                      color: '#166534',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    + Add All ({availableToAddSubjects.length})
                  </button>
                )}
              </div>

              <div style={{ padding: '12px 14px' }}>
                {eligibility.allSubjects.length === 0 ? (
                  <div style={{ padding: '10px 12px', borderRadius: 8, background: '#fffbeb', border: '1px dashed #fcd34d', color: '#92400e', fontSize: 12.5, fontWeight: 600 }}>
                    No active subjects are assigned to {targetClass || 'this class'} ({selectedGroupObj?.groupName || 'Group'}). Assign subjects in <strong>Teacher Panel → Class &amp; Group → Subjects</strong> first.
                  </div>
                ) : availableToAddSubjects.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: '#15803d', fontWeight: 600 }}>
                    ✓ All {eligibility.allSubjects.length} active Group subjects are already assigned to this examination.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {availableToAddSubjects.map((sub) => {
                      const isOpt = eligibleOptionalSet.has(cleanSlug(sub, ''));
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => handleAddSubjectToExam(sub)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '6px 12px',
                            borderRadius: 999,
                            border: '1px solid #86efac',
                            background: '#ffffff',
                            color: '#166534',
                            fontSize: 12.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                          }}
                        >
                          <span>+ {sub}</span>
                          {isOpt && (
                            <span style={{ fontSize: 10, padding: '1px 5px', borderRadius: 6, background: '#eef2ff', color: '#4338ca' }}>
                              Optional
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="tp-modal-footer" style={{ marginTop: 20 }}>
            <button type="button" className="tp-modal-cancel-btn" onClick={handleRequestClose} disabled={isSubmitting}>
              Cancel
            </button>
            <button
              type="submit"
              className="tp-modal-submit-btn"
              disabled={isSubmitting}
              style={{ background: isEditMode ? '#2563eb' : '#8b5cf6', opacity: isSubmitting ? 0.7 : 1 }}
            >
              {isSubmitting ? 'Saving...' : (isEditMode ? 'Save Changes' : 'Create Exam Session')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
