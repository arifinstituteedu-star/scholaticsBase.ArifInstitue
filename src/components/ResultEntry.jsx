import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { readUiRouteState, writeUiRouteState } from '../utils/routePersistence.js';
import { buildResultDocId, getStoredResultsFromLocal, saveResultEntry, subscribeToExams, subscribeToExamResults } from '../api/dataSchema.js';
import { startPerfTimer } from '../utils/perfDiagnostics.js';
import { TableSkeleton } from './SkeletonLoader.jsx';
import { getDynamicGradeInfoWithComponents, resolveRuleTotals } from '../utils/bangladeshGrading.js';
import { getSchoolNameByClass, getBranchKeyByClass, SCHOOL_BRANCHES, filterClassesByBranch, sortClasses, getClassSortIndex, getActiveBranchKeys } from '../utils/schoolResolver.js';
import useTranslation from '../hooks/useTranslation.js';
import useConfirm from '../hooks/useConfirm.js';
import { useSchoolProfile } from '../context/SchoolProfileContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useViewMode } from '../context/ViewModeContext.jsx';
import {
  isStudentApplicableForSubject,
  loadOptionalConfig,
  readOptionalConfigLocal,
  subscribeToOptionalConfig,
} from '../api/optionalSubjects.js';
import { getExamActiveSubjects, sanitizeExamAgainstClassSubjects } from '../api/subjectCascade.js';
import { sanitizeExamAgainstOptionalConfig } from '../utils/examSubjectSync.js';
import { loadGroupSubjectsFromFirestore, subscribeToGroupSubjects } from '../api/groupSubjects.js';
import { sortSubjectsByOrder } from '../utils/subjectOrder.js';
import { sortStudentsByRoll, normalizeRoll } from '../utils/studentRoll.js';
import {
  extractGroupIdentity,
  findMatchingStudent,
  getCanonicalStudentId,
  getEligibleStudentsForExam,
  getExamGroupScope,
  isResultEligibleForExam,
  isStudentEligibleForExam,
  isStudentInGroup,
  resolveClassGroupEntry,
} from '../utils/examStudentFilter.js';
import {
  addDecimals,
  sumDecimals,
  divideDecimals,
  formatDecimal,
  isValidDecimalMarkInput,
  toCleanDecimalNumber,
} from '../utils/decimalMath.js';

const BRANCH_ORDER = ['primary', 'secondary', 'college'];
const fallbackSubjects = ['Mathematics', 'Physics', 'English', 'Science', 'History', 'Geography', 'Computer Science'];

const normalizeValue = (value) => String(value || '').trim();
const normalizeKey = (value) => normalizeValue(value).toLowerCase();

const getStoredExamSessions = (schoolId) => {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const key = schoolId ? `progga_exam_sessions_${schoolId}` : 'progga_exam_sessions';
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveStoredExamSessions = (sessions, schoolId) => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const key = schoolId ? `progga_exam_sessions_${schoolId}` : 'progga_exam_sessions';
    const jsonStr = JSON.stringify(sessions);
    window.localStorage.setItem(key, jsonStr);
  } catch (err) {
    console.warn('Error writing exam sessions to localStorage:', err);
  }
};

const ResultEntry = ({
  classes = [],
  currentTeacherProfile = null,
  currentTeacherAssignments = [],
  readOnly = false,
  isLoadingClasses = false,
  classLoadError = null,
  onRetryLoad = null,
  sharedOptionalConfig = null,
  sharedGroupSubjectsDocs = null,
}) => {
  const safeClasses = Array.isArray(classes) ? classes : [];
  const classOptions = useMemo(() => sortClasses(safeClasses.filter((cls) => cls?.className)), [safeClasses]);
  const confirm = useConfirm();
  const { t } = useTranslation();
  const perfReadyLoggedRef = useRef(false);

  const schoolProfileCtx = useSchoolProfile() || {};
  const schoolProfile = schoolProfileCtx.schoolProfile || schoolProfileCtx.defaultSchoolProfile || {};
  const authCtx = useAuth() || {};
  const user = authCtx.user || null;
  const viewModeCtx = useViewMode() || {};
  const effectiveUser = viewModeCtx.effectiveUser || user;

  const activeSchoolId = schoolProfile?.schoolId
    || schoolProfile?.schoolCode
    || schoolProfile?.eiinNumber
    || effectiveUser?.schoolId
    || effectiveUser?.schoolCode
    || effectiveUser?.eiinNumber
    || user?.schoolId
    || user?.schoolCode
    || user?.eiinNumber
    || (Array.isArray(classes) && classes.find((c) => c?.schoolId)?.schoolId)
    || (typeof window !== 'undefined' && window.localStorage
        ? (window.localStorage.getItem('schoolId') || window.localStorage.getItem('schoolCode') || window.localStorage.getItem('schoolEiinNumber'))
        : '')
    || '';

  const location = useLocation();
  const navigate = useNavigate();

  // Determine initial branch
  const defaultBranch = useMemo(() => {
    for (const key of BRANCH_ORDER) {
      if (filterClassesByBranch(classOptions, key).length > 0) return key;
    }
    return BRANCH_ORDER[0];
  }, [classOptions]);

  const initialPersistedRe = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const saved = readUiRouteState(`resultEntry_${activeSchoolId || 'default'}`);
    return {
      branch: params.get('reBranch') || saved.branch || '',
      cls: params.get('reClass') || saved.cls || '',
      exam: params.get('reExam') || saved.exam || '',
      group: params.get('reGroup') || saved.group || '',
      subject: params.get('reSubject') || saved.subject || '',
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSchoolId]);

  const initialBranchFromRe = useMemo(() => {
    if (BRANCH_ORDER.includes(initialPersistedRe.branch)) return initialPersistedRe.branch;
    if (initialPersistedRe.cls) {
      const inferred = getBranchKeyByClass(initialPersistedRe.cls);
      if (BRANCH_ORDER.includes(inferred)) return inferred;
    }
    return defaultBranch;
  }, [initialPersistedRe.branch, initialPersistedRe.cls, defaultBranch]);

  const [selectedBranch, setSelectedBranch] = useState(initialBranchFromRe);
  const [selectedClass, setSelectedClass] = useState(() => initialPersistedRe.cls || '');
  const [selectedSection, setSelectedSection] = useState(() => initialPersistedRe.group || '');
  const [selectedSubject, setSelectedSubject] = useState(() => initialPersistedRe.subject || '');
  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState('info'); // 'info' | 'success' | 'error'
  const [isSaving, setIsSaving] = useState(false);
  const [examSessions, setExamSessions] = useState(() => getStoredExamSessions(activeSchoolId));
  const [hasLoadedExams, setHasLoadedExams] = useState(() => getStoredExamSessions(activeSchoolId).length > 0);
  const [selectedExamId, setSelectedExamId] = useState(() => initialPersistedRe.exam || '');
  const [firestoreResults, setFirestoreResults] = useState(() => getStoredResultsFromLocal(activeSchoolId));
  const [resultsLoading, setResultsLoading] = useState(false);
  const [localOptionalConfig, setLocalOptionalConfig] = useState(() => readOptionalConfigLocal(activeSchoolId));
  const [localGroupSubjectsDocs, setLocalGroupSubjectsDocs] = useState([]);
  const optionalConfig = sharedOptionalConfig !== null ? sharedOptionalConfig : localOptionalConfig;
  const groupSubjectsDocs = sharedGroupSubjectsDocs !== null ? sharedGroupSubjectsDocs : localGroupSubjectsDocs;
  const [viewLayout, setViewLayout] = useState('auto'); // 'auto' | 'cards' | 'table'
  const dirtyStudentKeysRef = useRef(new Set());
  const lastRosterContextRef = useRef('');
  const optionalConfigRef = useRef(optionalConfig);
  const groupSubjectsDocsRef = useRef(groupSubjectsDocs);

  useEffect(() => {
    optionalConfigRef.current = optionalConfig;
  }, [optionalConfig]);

  useEffect(() => {
    groupSubjectsDocsRef.current = groupSubjectsDocs;
  }, [groupSubjectsDocs]);

  useEffect(() => {
    if (classOptions.length > 0 && !perfReadyLoggedRef.current) {
      perfReadyLoggedRef.current = true;
      const timer = startPerfTimer('ResultEntry.classesReady');
      timer({ docCount: classOptions.length });
    }
  }, [classOptions.length]);

  useEffect(() => {
    if (sharedGroupSubjectsDocs !== null) return undefined;
    let active = true;
    loadGroupSubjectsFromFirestore(activeSchoolId).then((docs) => {
      if (active && Array.isArray(docs)) setLocalGroupSubjectsDocs(docs);
    });
    const unsub = subscribeToGroupSubjects(
      (docs) => {
        if (active && Array.isArray(docs)) setLocalGroupSubjectsDocs(docs);
      },
      () => {},
      activeSchoolId
    );
    return () => {
      active = false;
      unsub?.();
    };
  }, [activeSchoolId, sharedGroupSubjectsDocs]);

  // Subscribe to Optional Subject config updates ONLY when not already provided by parent
  useEffect(() => {
    if (sharedOptionalConfig !== null) return undefined;
    let active = true;
    loadOptionalConfig(activeSchoolId).then((cfg) => {
      if (active && cfg) setLocalOptionalConfig(cfg);
    });
    const unsubOpt = subscribeToOptionalConfig(activeSchoolId, (cfg) => {
      if (active && cfg) setLocalOptionalConfig(cfg);
    });
    const onCfgUpdate = (e) => {
      if (!e?.detail?.schoolId || e.detail.schoolId === activeSchoolId) {
        setLocalOptionalConfig(e.detail?.config || readOptionalConfigLocal(activeSchoolId));
      }
    };
    window.addEventListener('schoolOptionalConfigUpdate', onCfgUpdate);
    return () => {
      active = false;
      unsubOpt?.();
      window.removeEventListener('schoolOptionalConfigUpdate', onCfgUpdate);
    };
  }, [activeSchoolId, sharedOptionalConfig]);

  // Targeted single-exam Results listener (queries ONLY where examId == selectedExamId instead of entire collection!)
  useEffect(() => {
    const initialLocal = getStoredResultsFromLocal(activeSchoolId);
    if (initialLocal.length > 0) {
      setFirestoreResults(initialLocal);
    }

    const handleCustomResultsUpdate = (e) => {
      if (e?.detail?.schoolId && e.detail.schoolId !== activeSchoolId) return;
      const updatedLocal = Array.isArray(e?.detail?.results)
        ? e.detail.results
        : getStoredResultsFromLocal(activeSchoolId);
      setFirestoreResults(updatedLocal);
    };
    window.addEventListener('schoolResultsUpdate', handleCustomResultsUpdate);

    if (!selectedExamId) {
      setResultsLoading(false);
      return () => {
        window.removeEventListener('schoolResultsUpdate', handleCustomResultsUpdate);
      };
    }

    setResultsLoading(true);
    const unsubscribe = subscribeToExamResults(
      selectedExamId,
      (snapshot) => {
        setResultsLoading(false);
        if (!snapshot || !snapshot.docs) return;
        const firestoreDocs = snapshot.docs.map((item) => {
          const data = item.data() || {};
          const key = data.resultId || item.id;
          return { key, id: key, resultId: key, ...data };
        });
        const localDocs = getStoredResultsFromLocal(activeSchoolId);
        const map = new Map();
        localDocs.forEach((item) => {
          const key = item?.key || item?.id || item?.resultId;
          if (key) map.set(key, item);
        });
        firestoreDocs.forEach((item) => {
          const key = item?.key || item?.id || item?.resultId;
          if (key) map.set(key, item);
        });
        setFirestoreResults(Array.from(map.values()));
      },
      () => {
        setResultsLoading(false);
        const localDocs = getStoredResultsFromLocal(activeSchoolId);
        if (localDocs.length > 0) setFirestoreResults(localDocs);
      },
      activeSchoolId
    );

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
      window.removeEventListener('schoolResultsUpdate', handleCustomResultsUpdate);
    };
  }, [activeSchoolId, selectedExamId]);

  // Subscribe to Exam Sessions
  useEffect(() => {
    const sanitizeItem = (item) => {
      const classClean = sanitizeExamAgainstClassSubjects(item, safeClasses);
      return sanitizeExamAgainstOptionalConfig(
        classClean,
        optionalConfigRef.current,
        safeClasses,
        groupSubjectsDocsRef.current
      ).exam;
    };

    const unsubscribe = subscribeToExams(
      (snapshot) => {
        if (!snapshot || !snapshot.docs) return;
        const firestoreDocs = snapshot.docs.map((item) => ({ key: item.id, examId: item.data().examId || item.id, ...item.data() }));
        const localDocs = getStoredExamSessions(activeSchoolId);
        const map = new Map();
        [...localDocs, ...firestoreDocs].forEach((item) => {
          const id = item?.examId || item?.id || item?.key;
          if (id && item?.status !== 'deleted') {
            map.set(id, sanitizeItem({ ...map.get(id), ...item }));
          }
        });
        const merged = Array.from(map.values());
        setExamSessions(merged);
        setHasLoadedExams(true);
        saveStoredExamSessions(merged, activeSchoolId);
      },
      (err) => {
        console.warn('Could not subscribe to exam sessions in ResultEntry:', err);
        setHasLoadedExams(true);
      },
      activeSchoolId
    );

    const handleCustomExamsUpdate = () => {
      const localDocs = getStoredExamSessions(activeSchoolId);
      if (Array.isArray(localDocs)) {
        setExamSessions(localDocs.filter((it) => it && it.status !== 'deleted').map(sanitizeItem));
      }
    };
    window.addEventListener('schoolExamsUpdate', handleCustomExamsUpdate);

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
      window.removeEventListener('schoolExamsUpdate', handleCustomExamsUpdate);
    };
  }, [activeSchoolId, safeClasses]);

  const classExamSessions = useMemo(() => {
    if (!selectedClass) return examSessions;
    const targetNorm = String(selectedClass || '').trim().toLowerCase();
    const targetSortIdx = getClassSortIndex(selectedClass);
    return examSessions.filter((exam) => {
      if (!exam.targetClass) return true;
      const examNorm = String(exam.targetClass || '').trim().toLowerCase();
      if (examNorm === targetNorm) return true;
      const examSortIdx = getClassSortIndex(exam.targetClass);
      if (examSortIdx !== 99999 && targetSortIdx !== 99999 && examSortIdx === targetSortIdx) return true;
      return false;
    });
  }, [examSessions, selectedClass]);

  const filteredExamSessions = useMemo(() => {
    // When no exam is selected and a specific group is chosen, filter exams to that group (Scenario B: Group-first)
    if (!selectedExamId && selectedSection) {
      const targetClassObj = safeClasses.find((cls) => cls?.className === selectedClass) || null;
      return classExamSessions.filter((exam) => {
        const scope = getExamGroupScope(exam, targetClassObj);
        if (!scope.isGroupScoped) return true;
        const targetGroup = resolveClassGroupEntry(targetClassObj, selectedSection);
        const examIdLower = normalizeKey(scope.groupId);
        const targetIdLower = normalizeKey(targetGroup.id);
        if (examIdLower && targetIdLower) return examIdLower === targetIdLower;
        return normalizeKey(scope.groupName || scope.displayLabel) === normalizeKey(targetGroup.name || selectedSection);
      });
    }
    return classExamSessions;
  }, [classExamSessions, selectedExamId, selectedSection, safeClasses, selectedClass]);

  useEffect(() => {
    if (!hasLoadedExams && classExamSessions.length === 0) return;
    if (selectedExamId && !classExamSessions.some((exam) => (exam.examId || exam.key || exam.id) === selectedExamId)) {
      setSelectedExamId('');
    }
  }, [classExamSessions, selectedExamId, hasLoadedExams]);

  const selectedExam = useMemo(() => {
    if (!selectedExamId) return null;
    const raw = classExamSessions.find((exam) => (exam.examId || exam.key || exam.id) === selectedExamId) || null;
    if (!raw) return null;
    return sanitizeExamAgainstOptionalConfig(raw, optionalConfig, safeClasses, groupSubjectsDocs).exam;
  }, [classExamSessions, selectedExamId, optionalConfig, safeClasses, groupSubjectsDocs]);

  const currentSubjectRule = useMemo(() => {
    if (!selectedExam || !selectedExam.subjectRules) return { totalMarks: 100, passMarks: 33 };
    return selectedExam.subjectRules[selectedSubject] || { totalMarks: 100, passMarks: 33 };
  }, [selectedExam, selectedSubject]);

  const resolvedRule = useMemo(() => resolveRuleTotals(currentSubjectRule), [currentSubjectRule]);
  const hasCqMcqRule = resolvedRule.hasCqMcq;
  const hasMcqComponent = resolvedRule.hasMcq;

  const getGradeForTable = (cqMarks, mcqMarks) => {
    const cqVal = String(cqMarks ?? '');
    const mcqVal = String(mcqMarks ?? '');
    if (cqVal === '' && mcqVal === '') return '-';
    if (cqVal === '.') return '-';
    if (!hasCqMcqRule) {
      const total = addDecimals(cqVal !== '' ? toCleanDecimalNumber(cqVal) : 0, mcqVal !== '' && mcqVal !== '.' ? toCleanDecimalNumber(mcqVal) : 0);
      return getDynamicGradeInfoWithComponents(total, 0, { totalMarks: resolvedRule.totalMarks, passMarks: resolvedRule.passMarks }).grade;
    }
    if (cqVal === '') return '-';
    const safeCq = toCleanDecimalNumber(cqVal);
    const safeMcq = mcqVal !== '' && mcqVal !== '.' ? toCleanDecimalNumber(mcqVal) : 0;
    return getDynamicGradeInfoWithComponents(safeCq, safeMcq, currentSubjectRule).grade;
  };

  const teacherAccess = useMemo(() => {
    const normalized = Array.isArray(currentTeacherAssignments) ? currentTeacherAssignments : [];
    const classNames = new Set();
    const groupMap = {};
    const subjectMap = {};
    let hasClassTeacherScope = false;

    normalized.forEach((assignment) => {
      if (!assignment) return;
      const scope = normalizeValue(assignment.scope);
      let className = normalizeValue(assignment.className);
      const classIdx = Number.isFinite(Number(assignment.classIdx)) ? Number(assignment.classIdx) : null;
      const groupName = normalizeValue(assignment.groupName);
      const subject = normalizeValue(assignment.subject);

      if (!className && classIdx !== null && classes[classIdx]) {
        className = normalizeValue(classes[classIdx].className);
      }

      if (!className) return;
      const classKey = normalizeKey(className);
      const groupKey = normalizeKey(groupName);
      const subjectKey = normalizeKey(subject);

      if (scope === 'classTeacher') {
        hasClassTeacherScope = true;
        classNames.add(classKey);
        return;
      }

      classNames.add(classKey);

      if (groupKey) {
        groupMap[classKey] = groupMap[classKey] || new Set();
        groupMap[classKey].add(groupName);
      }
      if (subjectKey) {
        subjectMap[classKey] = subjectMap[classKey] || new Set();
        subjectMap[classKey].add(subject);
      }
      if (groupKey && subjectKey) {
        const groupSubjectKey = `${classKey}||${groupKey}`;
        subjectMap[groupSubjectKey] = subjectMap[groupSubjectKey] || new Set();
        subjectMap[groupSubjectKey].add(subject);
      }
    });

    return {
      classNames,
      groupMap,
      subjectMap,
      hasClassTeacherScope,
    };
  }, [classes, currentTeacherAssignments]);

  const hasTeacherRestrictions = useMemo(() => {
    return Array.isArray(currentTeacherAssignments) && currentTeacherAssignments.length > 0;
  }, [currentTeacherAssignments]);

  const allowedClassOptions = useMemo(() => {
    if (!hasTeacherRestrictions || teacherAccess.classNames.size === 0) {
      return classOptions;
    }
    const allowed = classOptions.filter((cls) => teacherAccess.classNames.has(normalizeKey(cls.className)));
    return allowed.length > 0 ? allowed : classOptions;
  }, [classOptions, hasTeacherRestrictions, teacherAccess.classNames]);

  const branchFilteredClassOptions = useMemo(() => {
    const branchClasses = filterClassesByBranch(allowedClassOptions, selectedBranch);
    return branchClasses.length > 0 ? branchClasses : allowedClassOptions;
  }, [allowedClassOptions, selectedBranch]);

  const selectedClassData = useMemo(
    () => branchFilteredClassOptions.find((cls) => cls.className === selectedClass) || branchFilteredClassOptions[0] || null,
    [branchFilteredClassOptions, selectedClass]
  );

  const isPrimaryBranch = selectedBranch === 'primary' || getBranchKeyByClass(selectedClass) === 'primary';

  const effectiveReadOnly = useMemo(() => {
    if (!readOnly) return false;
    const assignments = Array.isArray(currentTeacherAssignments) ? currentTeacherAssignments : [];
    if (assignments.length === 0) return true;

    const hasMatchingAssignment = assignments.some((assignment) => {
      if (!assignment) return false;
      if (normalizeValue(assignment.scope) === 'classTeacher') {
        let assignedClassName = normalizeValue(assignment.className);
        const classIdx = Number.isFinite(Number(assignment.classIdx)) ? Number(assignment.classIdx) : null;
        if (!assignedClassName && classIdx !== null && classes[classIdx]) {
          assignedClassName = normalizeValue(classes[classIdx].className);
        }
        return normalizeKey(assignedClassName) === normalizeKey(selectedClassData?.className);
      }

      const assignedGroupName = normalizeValue(assignment.groupName);
      const assignedSubject = normalizeValue(assignment.subject);
      if (!assignedGroupName || !assignedSubject) return false;

      let assignedClassName = normalizeValue(assignment.className);
      const classIdx = Number.isFinite(Number(assignment.classIdx)) ? Number(assignment.classIdx) : null;
      if (!assignedClassName && classIdx !== null && classes[classIdx]) {
        assignedClassName = normalizeValue(classes[classIdx].className);
      }
      if (!assignedClassName) return false;

      const classMatch = normalizeKey(assignedClassName) === normalizeKey(selectedClassData?.className);
      const groupMatch = normalizeKey(assignedGroupName) === normalizeKey(selectedSection);
      const subjectMatch = normalizeKey(assignedSubject) === normalizeKey(selectedSubject);

      return classMatch && groupMatch && subjectMatch;
    });

    return !hasMatchingAssignment;
  }, [readOnly, currentTeacherAssignments, classes, selectedClassData, selectedSection, selectedSubject]);

  const rawGroupOptions = selectedClassData?.groups || [];
  const groupOptions = useMemo(() => {
    return (Array.isArray(rawGroupOptions) ? rawGroupOptions : [])
      .map((g) => (typeof g === 'object' && g !== null ? g.name || g.id || '' : String(g || '')))
      .filter(Boolean);
  }, [rawGroupOptions]);

  // Resolve exam's authoritative target group (by ID first, then name)
  const examGroupScope = useMemo(
    () => getExamGroupScope(selectedExam, selectedClassData),
    [selectedExam, selectedClassData]
  );

  const resolvedExamGroup = useMemo(() => {
    if (!selectedExam || !examGroupScope.isGroupScoped) return '';
    const resolved = resolveClassGroupEntry(selectedClassData, {
      id: examGroupScope.groupId,
      name: examGroupScope.groupName,
    });
    const targetName = resolved.name || examGroupScope.groupName || examGroupScope.groupId;
    const matched = groupOptions.find((g) => normalizeKey(g) === normalizeKey(targetName));
    return matched || targetName;
  }, [selectedExam, examGroupScope, selectedClassData, groupOptions]);

  const isGroupLockedByExam = Boolean(selectedExam && examGroupScope.isGroupScoped && resolvedExamGroup);

  // Authoritative subject list: strictly derived from the selected exam's configured & valid subjects
  const subjectOptions = useMemo(() => {
    if (!selectedExam) return [];
    const examSubjects = getExamActiveSubjects(selectedExam, [], safeClasses, optionalConfig, groupSubjectsDocs);
    return sortSubjectsByOrder(examSubjects, {
      classData: selectedClassData,
      groupName: selectedSection,
      examSession: selectedExam,
      groupSubjectsDocs,
    });
  }, [selectedExam, safeClasses, selectedClassData, selectedSection, optionalConfig, groupSubjectsDocs]);

  const isSelectedSubjectOptional = useMemo(() => {
    if (!selectedExam?.optionalSnapshot?.optionalSubjectEnabled) return false;
    const subClean = normalizeKey(selectedSubject);
    return (selectedExam.optionalSnapshot.optionalSubjects || []).some(
      (o) => normalizeKey(o.subjectName) === subClean
    );
  }, [selectedExam, selectedSubject]);

  const isClassAllowed = useMemo(() => {
    if (!hasTeacherRestrictions || teacherAccess.classNames.size === 0) return true;
    return teacherAccess.classNames.has(normalizeKey(selectedClassData?.className));
  }, [hasTeacherRestrictions, teacherAccess.classNames, selectedClassData]);

  const allowedGroupOptions = useMemo(() => {
    const selectedClassKey = normalizeKey(selectedClassData?.className);
    if (!hasTeacherRestrictions || teacherAccess.groupMap[selectedClassKey]?.size === 0) {
      return groupOptions;
    }
    const allowed = groupOptions.filter((groupName) => {
      const allowedGroups = Array.from(teacherAccess.groupMap[selectedClassKey] || new Set());
      return allowedGroups.some((assignedGroup) => normalizeKey(assignedGroup) === normalizeKey(groupName));
    });
    return allowed.length > 0 ? allowed : groupOptions;
  }, [hasTeacherRestrictions, groupOptions, selectedClassData, teacherAccess.groupMap]);

  const allowedSubjectOptions = useMemo(() => {
    if (!selectedExam || subjectOptions.length === 0) return [];
    const selectedClassKey = normalizeKey(selectedClassData?.className);
    if (!hasTeacherRestrictions || teacherAccess.subjectMap[selectedClassKey]?.size === 0) {
      return subjectOptions;
    }
    const classAssigned = teacherAccess.subjectMap[selectedClassKey] || new Set();
    const groupKey = `${selectedClassKey}||${normalizeKey(selectedSection)}`;
    const groupAssigned = teacherAccess.subjectMap[groupKey] || new Set();
    const assignedSet = groupAssigned.size > 0 ? groupAssigned : classAssigned;
    if (assignedSet.size === 0) return subjectOptions;

    const assignedNorm = new Set(Array.from(assignedSet).map((s) => normalizeKey(s)));
    return subjectOptions.filter((sub) => assignedNorm.has(normalizeKey(sub)));
  }, [selectedExam, hasTeacherRestrictions, selectedClassData, selectedSection, subjectOptions, teacherAccess.subjectMap]);

  useEffect(() => {
    const firstInBranch = branchFilteredClassOptions[0];
    if (firstInBranch && (!selectedClass || !branchFilteredClassOptions.some((cls) => cls.className === selectedClass))) {
      setSelectedClass(firstInBranch.className);
    }
  }, [selectedBranch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (safeClasses.length === 0) return;
    if (!branchFilteredClassOptions.length) {
      setSelectedClass('');
      return;
    }
    if (!selectedClass || !branchFilteredClassOptions.some((cls) => cls.className === selectedClass)) {
      setSelectedClass(branchFilteredClassOptions[0].className);
    }
  }, [safeClasses.length, branchFilteredClassOptions, selectedClass]);

  useEffect(() => {
    if (!selectedExam && !hasLoadedExams) return;
    if (!allowedSubjectOptions.length) {
      if (selectedExam) setSelectedSubject('');
      return;
    }
    if (!selectedSubject || !allowedSubjectOptions.includes(selectedSubject)) {
      setSelectedSubject(allowedSubjectOptions[0]);
    }
  }, [allowedSubjectOptions, selectedSubject, selectedExam, hasLoadedExams]);

  // Persist & sync Result Entry selections to URL search params + scoped sessionStorage
  useEffect(() => {
    const cleanPath = String(location.pathname || '').replace(/\/+$/, '') || '/';
    const isResultEntryRoute = cleanPath === '/' || /\/result[-_]?entry$/i.test(cleanPath);
    if (!isResultEntryRoute) return;

    writeUiRouteState(`resultEntry_${activeSchoolId || 'default'}`, {
      branch: selectedBranch || null,
      cls: selectedClass || null,
      exam: selectedExamId || null,
      group: selectedSection || null,
      subject: selectedSubject || null,
    });
    const params = new URLSearchParams(location.search);
    const desired = {
      reBranch: selectedBranch || null,
      reClass: selectedClass || null,
      reExam: selectedExamId || null,
      reGroup: selectedSection || null,
      reSubject: selectedSubject || null,
    };
    let changed = false;
    Object.entries(desired).forEach(([k, v]) => {
      const cur = params.get(k);
      if (!v && cur !== null) {
        params.delete(k);
        changed = true;
      } else if (v && cur !== String(v)) {
        params.set(k, String(v));
        changed = true;
      }
    });
    if (changed) {
      const nextSearch = params.toString() ? `?${params.toString()}` : '';
      navigate(`${location.pathname}${nextSearch}${location.hash || ''}`, { replace: true });
    }
  }, [selectedBranch, selectedClass, selectedExamId, selectedSection, selectedSubject, activeSchoolId, location.pathname, location.search, location.hash, navigate]);

  // Synchronize Group automatically when an Exam with a specific targetGroup is selected (Scenario A)
  useEffect(() => {
    if (!selectedClassData) return;
    if (isGroupLockedByExam && resolvedExamGroup) {
      if (normalizeKey(selectedSection) !== normalizeKey(resolvedExamGroup)) {
        setSelectedSection(resolvedExamGroup);
      }
      return;
    }
    const firstGroup = allowedGroupOptions[0] || '';
    if (!selectedSection || !allowedGroupOptions.includes(selectedSection)) {
      setSelectedSection(firstGroup);
    }
  }, [selectedClassData, isGroupLockedByExam, resolvedExamGroup, allowedGroupOptions, selectedSection]);

  const buildEligibleRoster = useMemo(() => {
    return () => {
      if (!selectedClassData) return [];

      let baseStudents = [];
      if (selectedExam && examGroupScope.isGroupScoped) {
        baseStudents = getEligibleStudentsForExam(selectedExam, safeClasses);
      } else if (groupOptions.length > 0 && selectedSection) {
        baseStudents = (selectedClassData.students || []).filter((student) =>
          isStudentInGroup(student, selectedSection, selectedClassData)
        );
      } else {
        baseStudents = Array.isArray(selectedClassData.students) ? selectedClassData.students : [];
      }

      const applicableStudents = baseStudents.filter((student) =>
        isStudentApplicableForSubject(selectedExam, student, selectedSubject)
      );

      return sortStudentsByRoll(applicableStudents).map((student) => ({
        ...student,
        _rowKey: getCanonicalStudentId(student),
      }));
    };
  }, [selectedClassData, selectedExam, examGroupScope, safeClasses, groupOptions.length, selectedSection, selectedSubject]);

  useEffect(() => {
    const contextKey = `${selectedExamId}::${selectedClass}::${selectedSection}::${selectedSubject}`;
    const isContextChanged = lastRosterContextRef.current !== contextKey;
    if (isContextChanged) {
      dirtyStudentKeysRef.current = new Set();
      lastRosterContextRef.current = contextKey;
      setFeedback('');
    }

    const sortedRoster = buildEligibleRoster();
    const subjectKey = normalizeKey(selectedSubject);
    const examResultsForSubject = (selectedExam && subjectKey)
      ? (firestoreResults || []).filter(
          (r) =>
            r &&
            normalizeKey(r.subject) === subjectKey &&
            isResultEligibleForExam(r, selectedExam, safeClasses, sortedRoster)
        )
      : [];

    // Pre-index results by canonical studentId and roll::name for O(1) lookup per student
    const resultsByStudentId = new Map();
    const resultsByRoll = new Map();
    for (let i = 0; i < examResultsForSubject.length; i += 1) {
      const r = examResultsForSubject[i];
      const rid = String(r.studentId || '').trim();
      if (rid && !resultsByStudentId.has(rid)) resultsByStudentId.set(rid, r);
      const rRoll = normalizeRoll(r.roll);
      if (rRoll && !resultsByRoll.has(rRoll)) resultsByRoll.set(rRoll, r);
    }

    setStudents((prevStudents) => {
      const prevByKey = new Map((prevStudents || []).map((s) => [s._rowKey || getCanonicalStudentId(s), s]));

      return sortedRoster.map((student) => {
        const rowKey = student._rowKey;
        if (!isContextChanged && dirtyStudentKeysRef.current.has(rowKey) && prevByKey.has(rowKey)) {
          const existingDraft = prevByKey.get(rowKey);
          return {
            ...student,
            marks: existingDraft.marks ?? '',
            cqMarks: existingDraft.cqMarks ?? '',
            mcqMarks: existingDraft.mcqMarks ?? '',
            isAbsent: Boolean(existingDraft.isAbsent),
          };
        }

        const sid = String(student.id || student.studentId || '').trim();
        let matchedResult = (sid && resultsByStudentId.get(sid)) || null;
        if (!matchedResult) {
          const sRoll = normalizeRoll(student.roll);
          const candidate = sRoll ? resultsByRoll.get(sRoll) : null;
          if (candidate && findMatchingStudent(candidate, [student])) {
            matchedResult = candidate;
          } else if (examResultsForSubject.length > 0 && examResultsForSubject.length <= 200) {
            matchedResult = examResultsForSubject.find((r) => Boolean(findMatchingStudent(r, [student]))) || null;
          }
        }

        if (!matchedResult) {
          return { ...student, marks: '', cqMarks: '', mcqMarks: '', isAbsent: false };
        }

        const isAbs = Boolean(matchedResult.isAbsent) ||
          normalizeKey(matchedResult.resultStatus || matchedResult.status) === 'absent';

        if (isAbs) {
          return {
            ...student,
            cqMarks: '0',
            mcqMarks: hasMcqComponent ? '0' : '',
            marks: '0',
            isAbsent: true,
          };
        }

        if (hasCqMcqRule) {
          const cqStr = matchedResult.cqMarks != null && matchedResult.cqMarks !== ''
            ? String(matchedResult.cqMarks)
            : (matchedResult.marks != null && matchedResult.marks !== '' ? String(matchedResult.marks) : '');
          const mcqStr = hasMcqComponent && matchedResult.mcqMarks != null && matchedResult.mcqMarks !== ''
            ? String(matchedResult.mcqMarks)
            : '';
          return {
            ...student,
            cqMarks: cqStr,
            mcqMarks: mcqStr,
            marks: '',
            isAbsent: false,
          };
        }

        const singleStr = matchedResult.marks != null && matchedResult.marks !== ''
          ? String(matchedResult.marks)
          : (matchedResult.cqMarks != null && matchedResult.cqMarks !== '' ? String(matchedResult.cqMarks) : '');
        return {
          ...student,
          cqMarks: singleStr,
          mcqMarks: '',
          marks: singleStr,
          isAbsent: false,
        };
      });
    });
  }, [buildEligibleRoster, firestoreResults, selectedExamId, selectedClass, selectedSection, selectedSubject, selectedExam, safeClasses, hasCqMcqRule, hasMcqComponent]);

  const handleExamSessionChange = (newExamId) => {
    setSelectedExamId(newExamId);
    setSearchQuery('');
    setFeedback('');
    if (!newExamId) return;
    const nextExam = classExamSessions.find((ex) => (ex.examId || ex.key || ex.id) === newExamId);
    if (nextExam) {
      const nextScope = getExamGroupScope(nextExam, selectedClassData);
      if (nextScope.isGroupScoped) {
        const matched = groupOptions.find((g) => normalizeKey(g) === normalizeKey(nextScope.groupName)) || nextScope.groupName;
        setSelectedSection(matched);
      }
      const nextSubjects = getExamActiveSubjects(nextExam, [], safeClasses, optionalConfig, groupSubjectsDocs);
      setSelectedSubject(nextSubjects[0] || '');
    }
  };

  const handleGroupSelectionChange = (newGroup) => {
    if (isGroupLockedByExam) {
      setFeedback(`Group is locked to "${resolvedExamGroup}" by the selected exam. Clear or switch the Exam Session to select another group.`);
      setFeedbackType('error');
      return;
    }
    setSelectedSection(newGroup);
    setFeedback('');
  };

  // Handlers for individual scores (keyed by canonical student row key)
  const matchesRow = (s, targetKey) => (s._rowKey || getCanonicalStudentId(s)) === targetKey;

  const handleCqChange = (rowKey, value) => {
    const maxCq = hasCqMcqRule ? Number(currentSubjectRule.cqTotal) : resolvedRule.totalMarks;
    if (!isValidDecimalMarkInput(value, maxCq)) return;
    dirtyStudentKeysRef.current.add(rowKey);
    setStudents((prev) =>
      prev.map((s) => matchesRow(s, rowKey) ? { ...s, cqMarks: value, marks: '', isAbsent: false } : s)
    );
    setFeedback('');
  };

  const handleMcqChange = (rowKey, value) => {
    const maxMcq = hasCqMcqRule && hasMcqComponent ? Number(currentSubjectRule.mcqTotal) : 0;
    if (!isValidDecimalMarkInput(value, maxMcq)) return;
    dirtyStudentKeysRef.current.add(rowKey);
    setStudents((prev) =>
      prev.map((s) => matchesRow(s, rowKey) ? { ...s, mcqMarks: value, marks: '', isAbsent: false } : s)
    );
    setFeedback('');
  };

  const handleMarksChange = (rowKey, value) => {
    if (!isValidDecimalMarkInput(value, resolvedRule.totalMarks)) return;
    dirtyStudentKeysRef.current.add(rowKey);
    setStudents((prev) =>
      prev.map((s) => matchesRow(s, rowKey) ? { ...s, cqMarks: value, mcqMarks: '', marks: value, isAbsent: false } : s)
    );
    setFeedback('');
  };

  // Batch Quick Actions
  const handleQuickFillMaxCQ = () => {
    const maxCq = hasCqMcqRule ? String(currentSubjectRule.cqTotal) : String(resolvedRule.totalMarks);
    setStudents((prev) =>
      prev.map((s) => {
        if (s.cqMarks === '') {
          dirtyStudentKeysRef.current.add(s._rowKey || getCanonicalStudentId(s));
          return { ...s, cqMarks: maxCq };
        }
        return s;
      })
    );
    setFeedback(`Filled empty CQ marks with maximum score (${maxCq}).`);
    setFeedbackType('info');
  };

  const handleQuickFillMaxMCQ = () => {
    if (!hasCqMcqRule || !hasMcqComponent) return;
    const maxMcq = String(currentSubjectRule.mcqTotal);
    setStudents((prev) =>
      prev.map((s) => {
        if (s.mcqMarks === '') {
          dirtyStudentKeysRef.current.add(s._rowKey || getCanonicalStudentId(s));
          return { ...s, mcqMarks: maxMcq };
        }
        return s;
      })
    );
    setFeedback(`Filled empty MCQ marks with maximum score (${maxMcq}).`);
    setFeedbackType('info');
  };

  const handleSetStudentAbsent = (rowKey) => {
    dirtyStudentKeysRef.current.add(rowKey);
    setStudents((prev) =>
      prev.map((s) => (matchesRow(s, rowKey) ? { ...s, cqMarks: '0', mcqMarks: hasMcqComponent ? '0' : '', isAbsent: true } : s))
    );
  };

  const handleSetStudentMax = (rowKey) => {
    const maxCq = hasCqMcqRule ? String(currentSubjectRule.cqTotal) : String(resolvedRule.totalMarks);
    const maxMcq = hasCqMcqRule && hasMcqComponent ? String(currentSubjectRule.mcqTotal) : '';
    dirtyStudentKeysRef.current.add(rowKey);
    setStudents((prev) =>
      prev.map((s) => (matchesRow(s, rowKey) ? { ...s, cqMarks: maxCq, mcqMarks: maxMcq, isAbsent: false } : s))
    );
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (effectiveReadOnly) {
      setFeedback('Read-only teacher login cannot save result changes.');
      setFeedbackType('error');
      return;
    }
    if (!selectedExamId || !selectedExam) {
      setFeedback('Error: Please select a configured Exam Session first.');
      setFeedbackType('error');
      return;
    }
    if (isGroupLockedByExam && normalizeKey(selectedSection) !== normalizeKey(resolvedExamGroup)) {
      setFeedback(`Invalid group "${selectedSection}" for exam "${selectedExam.name}". Expected "${resolvedExamGroup}".`);
      setFeedbackType('error');
      return;
    }
    if (!selectedSubject || !subjectOptions.some((s) => normalizeKey(s) === normalizeKey(selectedSubject))) {
      setFeedback(`Subject "${selectedSubject || 'None'}" is not configured in "${selectedExam.name}".`);
      setFeedbackType('error');
      return;
    }
    if (!isClassAllowed) {
      setFeedback('You are not assigned to this class. Please choose your assigned class.');
      setFeedbackType('error');
      return;
    }
    if (allowedGroupOptions.length > 0 && !allowedGroupOptions.includes(selectedSection)) {
      setFeedback('You are not assigned to this group. Please choose your assigned group.');
      setFeedbackType('error');
      return;
    }
    if (!allowedSubjectOptions.includes(selectedSubject)) {
      setFeedback('You are not assigned to this subject. Please choose your assigned subject.');
      setFeedbackType('error');
      return;
    }

    const filledStudents = students.filter((student) => {
      if (!isStudentEligibleForExam(student, selectedExam, selectedClassData)) return false;
      if (!isStudentApplicableForSubject(selectedExam, student, selectedSubject)) return false;
      if (hasCqMcqRule) return String(student.cqMarks ?? '') !== '';
      return String(student.cqMarks ?? student.marks ?? '') !== '';
    });

    if (filledStudents.length === 0) {
      setFeedback('Please enter at least one mark before submitting.');
      setFeedbackType('error');
      return;
    }

    const count = filledStudents.length;
    const shouldSave = await confirm({
      title: 'Save Results Confirmation',
      message: `Are you sure you want to save marks for ${count} student${count > 1 ? 's' : ''} in ${selectedClass} (${selectedSubject})?`,
      confirmText: '✓ Yes, Save Marks',
      cancelText: 'Cancel'
    });
    if (!shouldSave) {
      setFeedback('Save cancelled.');
      setFeedbackType('info');
      return;
    }

    setIsSaving(true);
    setFeedback('Saving and verifying results in database...');
    setFeedbackType('info');

    try {
      const savedPayloads = filledStudents.map((student) => {
        let cqMarks, mcqMarks, marks;
        if (hasCqMcqRule) {
          cqMarks  = String(student.cqMarks ?? '') !== '' ? toCleanDecimalNumber(student.cqMarks, 0) : 0;
          mcqMarks = hasMcqComponent ? (String(student.mcqMarks ?? '') !== '' ? toCleanDecimalNumber(student.mcqMarks, 0) : 0) : 0;
          marks    = addDecimals(cqMarks, mcqMarks);
        } else {
          marks    = toCleanDecimalNumber(student.cqMarks ?? student.marks ?? 0, 0);
          cqMarks  = marks;
          mcqMarks = 0;
        }

        const gradeInfo = student.isAbsent
          ? { grade: 'F', gradePoint: 0.0, status: 'Absent', remarks: 'Absent' }
          : getDynamicGradeInfoWithComponents(cqMarks, mcqMarks, currentSubjectRule);

        const stuGroupInfo = resolveClassGroupEntry(selectedClassData, student);
        const effectiveGroup = examGroupScope.isGroupScoped
          ? examGroupScope.groupName
          : (selectedSection || stuGroupInfo.name || extractGroupIdentity(student).rawName || 'General');
        const effectiveGroupId = examGroupScope.isGroupScoped
          ? examGroupScope.groupId
          : (stuGroupInfo.id || resolveClassGroupEntry(selectedClassData, effectiveGroup).id || '');

        const studentId = student.id || student.studentId || `${selectedClass}-${effectiveGroup}-${student.roll}`.replace(/\s+/g, '-');
        const resultId  = buildResultDocId({ studentId, subject: selectedSubject, examId: selectedExamId });

        return {
          id: resultId,
          resultId,
          studentId,
          studentName: student.name,
          name: student.name,
          fatherName: student.fatherName || 'N/A',
          motherName: student.motherName || 'N/A',
          profilePic: student.profilePic || '',
          roll: student.roll,
          class: selectedClass,
          section: effectiveGroup,
          group: effectiveGroup,
          ...(effectiveGroupId ? { groupId: effectiveGroupId } : {}),
          subject: selectedSubject,
          marks,
          cqMarks,
          mcqMarks,
          isAbsent: Boolean(student.isAbsent),
          resultStatus: student.isAbsent ? 'Absent' : 'Entered',
          subjectType: isSelectedSubjectOptional ? 'optional' : 'compulsory',
          grade: gradeInfo.grade,
          gradePoint: gradeInfo.gradePoint,
          status: gradeInfo.status,
          remarks: gradeInfo.remarks,
          examId: selectedExamId,
          schoolId: activeSchoolId,
          key: resultId,
        };
      });

      await Promise.all(savedPayloads.map((payload) => saveResultEntry(payload, activeSchoolId)));

      dirtyStudentKeysRef.current = new Set();
      setFirestoreResults((prev) => {
        const map = new Map((prev || []).map((r) => [r?.key || r?.id || r?.resultId, r]));
        savedPayloads.forEach((p) => map.set(p.key, p));
        return Array.from(map.values());
      });

      setFeedback(`✅ Successfully saved and published marks for ${filledStudents.length} student${filledStudents.length > 1 ? 's' : ''}!`);
      setFeedbackType('success');
    } catch (err) {
      console.warn('Could not save results to Firestore:', err);
      setFeedback('❌ Could not verify database save. Please check your network and permissions.');
      setFeedbackType('error');
    } finally {
      setIsSaving(false);
    }
  };

  // Keyboard navigation
  const handleMarksKeyDown = (event, index, field) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();

    if (hasCqMcqRule && hasMcqComponent && field === 'cq') {
      const mcqInput = document.querySelector(`[data-mcq-input="${index}"]`);
      if (mcqInput) { mcqInput.focus(); mcqInput.select?.(); return; }
    }

    const nextCq = document.querySelector(`[data-cq-input="${index + 1}"]`);
    if (nextCq) {
      nextCq.focus();
      nextCq.select?.();
      nextCq.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    handleSubmit();
  };

  const handleReset = () => {
    dirtyStudentKeysRef.current = new Set();
    const sortedRoster = buildEligibleRoster().map((student) => ({
      ...student,
      marks: '',
      cqMarks: '',
      mcqMarks: '',
      isAbsent: false,
    }));
    setStudents(sortedRoster);
    setFeedback('Marks cleared.');
    setFeedbackType('info');
  };

  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase().trim();
    return students.filter(
      (s) =>
        String(s.roll || '').includes(q) ||
        String(s.name || '').toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const enteredCount = students.filter((s) =>
    hasCqMcqRule ? String(s.cqMarks ?? '') !== '' : String(s.cqMarks ?? s.marks ?? '') !== ''
  ).length;

  const totalStudentsCount = students.length;
  const progressPercent = totalStudentsCount > 0 ? Math.round((enteredCount / totalStudentsCount) * 100) : 0;

  const averageMarks = sumDecimals(
    students
      .filter((s) => hasCqMcqRule ? String(s.cqMarks ?? '') !== '' : String(s.cqMarks ?? s.marks ?? '') !== '')
      .map((s) => {
        const cq  = toCleanDecimalNumber(s.cqMarks ?? 0, 0);
        const mcq = toCleanDecimalNumber(s.mcqMarks ?? 0, 0);
        return addDecimals(cq, hasMcqComponent ? mcq : 0);
      })
  );

  if (classOptions.length === 0) {
    if (classLoadError) {
      return (
        <div className="re-page-container">
          <div className="re-card">
            <div className="re-header">
              <div>
                <p className="re-meta">Result Entry</p>
                <h2 className="re-title">
                  {classLoadError.isPermissionError ? 'Permission Denied' : 'Unable to Load Class Data'}
                </h2>
              </div>
              {typeof onRetryLoad === 'function' && (
                <button
                  type="button"
                  onClick={onRetryLoad}
                  style={{
                    background: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '9px 18px',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Retry Connection
                </button>
              )}
            </div>
            <p className="re-feedback re-feedback-error">
              {classLoadError.isPermissionError
                ? 'You do not have permission to access class configuration in Firebase Firestore.'
                : (classLoadError.message || 'Could not reach Firebase Firestore. Please check your connection and try again.')}
            </p>
          </div>
        </div>
      );
    }

    if (isLoadingClasses) {
      return (
        <div className="re-page-container">
          <div className="re-card">
            <div className="re-header">
              <div>
                <p className="re-meta">Result Entry</p>
                <h2 className="re-title">Loading Class, Group &amp; Exam Data...</h2>
              </div>
            </div>
            <p className="re-feedback re-feedback-info" style={{ marginBottom: 16 }}>
              Fetching school classes, groups, subjects, and examinations from Firebase...
            </p>
            <TableSkeleton rows={6} cols={5} />
          </div>
        </div>
      );
    }

    return (
      <div className="re-page-container">
        <div className="re-card">
          <div className="re-header">
            <div>
              <p className="re-meta">Result Entry</p>
              <h2 className="re-title">No Class Data Available</h2>
            </div>
            {typeof onRetryLoad === 'function' && (
              <button
                type="button"
                onClick={onRetryLoad}
                style={{
                  background: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '8px 16px',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                Refresh Data
              </button>
            )}
          </div>
          <p className="re-feedback re-feedback-info">Please add class data first or refresh the page.</p>
        </div>
      </div>
    );
  }

  if (!selectedClassData) {
    return (
      <div className="re-page-container">
        <div className="re-card">
          <div className="re-header">
            <div>
              <p className="re-meta">Result Entry</p>
              <h2 className="re-title">No Class Selected</h2>
            </div>
          </div>
          <p className="re-feedback re-feedback-info">The selected class is not available for result entry.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="re-page-container">
      {/* ── Modern App Bar & Header ── */}
      <div className="re-card">
        <div className="re-header">
          <div className="re-header-info">
            <div className="re-badge-row">
              <span className={`re-status-badge ${effectiveReadOnly ? 're-badge-readonly' : 're-badge-live'}`}>
                {effectiveReadOnly ? `🔒 ${t('common.readOnly')}` : `🟢 ${t('common.live')}`}
              </span>
              {selectedClassData && getSchoolNameByClass(selectedClassData.className) && (
                <span className="re-institution-chip">
                  <span>{SCHOOL_BRANCHES[getBranchKeyByClass(selectedClassData.className)]?.emoji || '🏛️'}</span>
                  <span>{getSchoolNameByClass(selectedClassData.className)}</span>
                </span>
              )}
              {resultsLoading && (
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#2563eb', background: '#eff6ff', border: '1px solid #bfdbfe', padding: '2px 8px', borderRadius: 999 }}>
                  Syncing exam marks...
                </span>
              )}
            </div>
            <h1 className="re-title">
              {effectiveReadOnly ? t('results.resultView') : t('results.resultEntry')}
            </h1>
            <p className="re-subtitle">
              {t('results.teacherResultEntry')} • Fast touch-friendly student score grading
            </p>
          </div>
        </div>

        {/* ── Branch Pills Selection ── */}
        <div className="re-branch-pills-row">
          {getActiveBranchKeys(schoolProfile).map((branchKey) => {
            const branch = SCHOOL_BRANCHES[branchKey];
            const hasClasses = filterClassesByBranch(allowedClassOptions, branchKey).length > 0;
            if (!hasClasses) return null;
            const isActive = selectedBranch === branchKey;
            return (
              <button
                key={branchKey}
                type="button"
                onClick={() => setSelectedBranch(branchKey)}
                className={`re-branch-pill-btn ${isActive ? 'active' : ''}`}
                style={{
                  '--branch-color': branch.color,
                  '--branch-grad': branch.gradientTo || branch.color,
                }}
              >
                <span className="re-branch-emoji">{branch.emoji}</span>
                <span>{branch.shortName}</span>
              </button>
            );
          })}
        </div>

        {/* ── Filter Controls Grid ── */}
        <div className="re-controls-grid">
          <div className="re-form-group">
            <label className="re-label">
              <span>🏫 {t('results.class')}</span>
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="re-select"
            >
              {branchFilteredClassOptions.map((cls) => (
                <option key={cls.className} value={cls.className}>{cls.className}</option>
              ))}
            </select>
          </div>

          <div className="re-form-group">
            <label className="re-label">
              <span>📝 {t('results.examSession')} *</span>
            </label>
            <select
              value={selectedExamId}
              onChange={(e) => handleExamSessionChange(e.target.value)}
              className={`re-select ${!selectedExamId ? 're-select-warning' : ''}`}
              required
            >
              {filteredExamSessions.length === 0 ? (
                <option value="">{t('results.noExamConfigured')}</option>
              ) : (
                <>
                  <option value="">-- Select Exam Session --</option>
                  {filteredExamSessions.map((exam) => {
                    const idVal = exam.examId || exam.key || exam.id;
                    return (
                      <option key={idVal} value={idVal}>
                        {exam.name}
                      </option>
                    );
                  })}
                </>
              )}
            </select>
          </div>

          <div className="re-form-group">
            <label className="re-label">
              <span>👥 {t('results.group')}</span>
            </label>
            <select
              value={selectedSection}
              onChange={(e) => handleGroupSelectionChange(e.target.value)}
              disabled={isGroupLockedByExam}
              title={isGroupLockedByExam ? `Group locked to "${resolvedExamGroup}" by selected exam` : undefined}
              className="re-select"
            >
              {isGroupLockedByExam ? (
                <option value={resolvedExamGroup}>{resolvedExamGroup}</option>
              ) : allowedGroupOptions.length > 0 ? (
                allowedGroupOptions.map((group) => (
                  <option key={group} value={group}>{group}</option>
                ))
              ) : (
                <option value="">All Students (No Groups)</option>
              )}
            </select>
          </div>

          <div className="re-form-group">
            <label className="re-label">
              <span>📚 {t('results.subject')}</span>
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              disabled={!selectedExamId || allowedSubjectOptions.length === 0}
              className="re-select"
            >
              {!selectedExamId ? (
                <option value="">-- Select Exam First --</option>
              ) : allowedSubjectOptions.length === 0 ? (
                <option value="">No Subjects Configured</option>
              ) : (
                allowedSubjectOptions.map((subject) => (
                  <option key={subject} value={subject}>{subject}</option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* ── Missing Exam Session / Empty Exam Subjects Alert ── */}
        {filteredExamSessions.length === 0 && (
          <div className="re-warning-banner">
            <span style={{ fontSize: '20px' }}>⚠️</span>
            <div>
              <strong>No Exam Session configured for {selectedClass}{selectedSection ? ` (${selectedSection})` : ''}.</strong>
              <div>Please configure an exam session with rules in the "Results" tab to grade student marks.</div>
            </div>
          </div>
        )}
        {selectedExam && allowedSubjectOptions.length === 0 && (
          <div className="re-warning-banner">
            <span style={{ fontSize: '20px' }}>⚠️</span>
            <div>
              <strong>No active subjects configured for "{selectedExam.name}".</strong>
              <div>Please add or configure subjects for this exam in the "Results" tab before entering marks.</div>
            </div>
          </div>
        )}

        {/* ── Optional Subject Applicability Banner ── */}
        {isSelectedSubjectOptional && (
          <div style={{
            padding: '10px 14px',
            borderRadius: 12,
            background: '#eef2ff',
            border: '1px solid #a5b4fc',
            color: '#312e81',
            fontSize: 13,
            fontWeight: 600,
            marginBottom: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
          }}>
            <span>
              🎯 <strong>Optional Subject Mode:</strong> Showing only the <strong>{students.length}</strong> applicable student{students.length !== 1 ? 's' : ''} assigned to <strong>{selectedSubject}</strong>. Non-assigned students are marked N/A and excluded.
            </span>
          </div>
        )}

        {/* ── Progress & Rules Dashboard Card ── */}
        <div className="re-dashboard-strip">
          <div className="re-kpi-item">
            <span className="re-kpi-label">Progress</span>
            <div className="re-kpi-val-row">
              <span className="re-kpi-val">{enteredCount} / {totalStudentsCount}</span>
              <span className="re-kpi-badge">{progressPercent}%</span>
            </div>
            <div className="re-progress-bar-bg">
              <div className="re-progress-bar-fill" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>

          <div className="re-kpi-item">
            <span className="re-kpi-label">Subject Rules</span>
            <span className="re-kpi-val-rule">
              {hasCqMcqRule ? (
                <>CQ: <strong>{currentSubjectRule.cqTotal}</strong> (Pass: {currentSubjectRule.cqPass}) {hasMcqComponent && <>• {isPrimaryBranch ? 'Tut' : 'MCQ'}: <strong>{currentSubjectRule.mcqTotal}</strong> (Pass: {currentSubjectRule.mcqPass})</>}</>
              ) : (
                <>Total: <strong>{resolvedRule.totalMarks}</strong> (Pass: {resolvedRule.passMarks})</>
              )}
            </span>
          </div>

          <div className="re-kpi-item">
            <span className="re-kpi-label">Class Average</span>
            <span className="re-kpi-val">
              {enteredCount ? formatDecimal(divideDecimals(averageMarks, enteredCount, 2)) : '0.0'} <span style={{ fontSize: '12px', color: '#64748b' }}>pts</span>
            </span>
          </div>
        </div>

        {/* ── Search & Quick Fill Action Bar ── */}
        <div className="re-toolbar-row">
          <div className="re-search-box">
            <span className="re-search-icon">🔍</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student by name or roll..."
              className="re-search-input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="re-search-clear"
              >
                ✕
              </button>
            )}
          </div>

          <div className="re-quick-actions">
            {!effectiveReadOnly && (
              <>
                <button
                  type="button"
                  onClick={handleQuickFillMaxCQ}
                  className="re-btn-quick"
                  title="Fill all empty students with full CQ marks"
                >
                  ⚡ Max CQ
                </button>
                {hasCqMcqRule && hasMcqComponent && (
                  <button
                    type="button"
                    onClick={handleQuickFillMaxMCQ}
                    className="re-btn-quick"
                    title="Fill all empty students with full MCQ/Tutorial marks"
                  >
                    ⚡ Max {isPrimaryBranch ? 'Tut' : 'MCQ'}
                  </button>
                )}
              </>
            )}
            <div className="re-layout-toggle">
              <button
                type="button"
                onClick={() => setViewLayout(viewLayout === 'cards' ? 'table' : 'cards')}
                className="re-btn-toggle"
                title="Toggle Card / Table View"
              >
                {viewLayout === 'cards' ? '📊 Table View' : '📱 Card View'}
              </button>
            </div>
          </div>
        </div>

        {/* ── Feedback Notification ── */}
        {feedback && (
          <div className={`re-feedback re-feedback-${feedbackType}`}>
            {feedback}
          </div>
        )}

        {/* ── Main Student Grading Form ── */}
        <form onSubmit={handleSubmit} className="re-form">
          {/* Mobile Card Layout (Visible on mobile or when card layout toggled) */}
          <div className={`re-cards-container ${viewLayout === 'table' ? 're-hide-cards' : ''}`}>
            {filteredStudents.length === 0 ? (
              <div className="re-empty-state">
                <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔍</div>
                <div style={{ fontWeight: 700, color: '#1e293b' }}>No students found</div>
                <div style={{ fontSize: '13px', color: '#64748b' }}>Try adjusting your search query or group filter.</div>
              </div>
            ) : (
              filteredStudents.map((student, index) => {
                const cqVal = student.cqMarks ?? '';
                const mcqVal = student.mcqMarks ?? '';
                const totalDisplay = hasCqMcqRule
                  ? (cqVal !== '' || mcqVal !== '' ? addDecimals(toCleanDecimalNumber(cqVal, 0), toCleanDecimalNumber(mcqVal, 0)) : '')
                  : (student.marks ?? '');
                const gradeDisplay = getGradeForTable(cqVal, mcqVal);
                const cqFail = hasCqMcqRule && cqVal !== '' && Number(cqVal) < Number(currentSubjectRule.cqPass);
                const mcqFail = hasCqMcqRule && hasMcqComponent && mcqVal !== '' && Number(mcqVal) < Number(currentSubjectRule.mcqPass);
                const isPassed = gradeDisplay !== '-' && gradeDisplay !== 'F';
                const isComplete = hasCqMcqRule ? (hasMcqComponent ? cqVal !== '' && mcqVal !== '' : cqVal !== '') : cqVal !== '';

                const rowKey = student._rowKey || getCanonicalStudentId(student);
                return (
                  <div
                    key={rowKey}
                    className={`re-student-card ${isComplete ? (isPassed ? 're-card-passed' : 're-card-failed') : ''}`}
                  >
                    <div className="re-card-header">
                      <div className="re-student-meta">
                        <div className="re-student-roll">#{normalizeRoll(student.roll) || 'N/A'}</div>
                        <div className="re-student-name-box">
                          <span className="re-student-name">{student.name}</span>
                          <span className="re-student-sub">{selectedClass} {selectedSection ? `• ${selectedSection}` : ''}</span>
                        </div>
                      </div>
                      <div className="re-card-grade-badge">
                        {gradeDisplay !== '-' ? (
                          <span className={`re-grade-pill ${gradeDisplay === 'F' ? 'fail' : 'pass'}`}>
                            {gradeDisplay}
                          </span>
                        ) : (
                          <span className="re-grade-pill pending">Pending</span>
                        )}
                      </div>
                    </div>

                    <div className="re-card-inputs-row">
                      {/* CQ Input */}
                      <div className="re-card-input-field">
                        <div className="re-input-header">
                          <span>CQ Marks</span>
                          <span className="re-input-max">Max: {hasCqMcqRule ? currentSubjectRule.cqTotal : resolvedRule.totalMarks}</span>
                        </div>
                        <div className="re-touch-input-wrapper">
                          <input
                            type="number"
                            inputMode="decimal"
                            step="any"
                            value={cqVal}
                            onChange={(e) => hasCqMcqRule ? handleCqChange(rowKey, e.target.value) : handleMarksChange(rowKey, e.target.value)}
                            onKeyDown={(e) => handleMarksKeyDown(e, index, 'cq')}
                            disabled={effectiveReadOnly || !selectedExamId}
                            data-cq-input={index}
                            placeholder="0"
                            className={`re-touch-input ${cqFail ? 're-input-fail' : ''}`}
                            min="0"
                            max={hasCqMcqRule ? currentSubjectRule.cqTotal : resolvedRule.totalMarks}
                          />
                          {!effectiveReadOnly && selectedExamId && (
                            <button
                              type="button"
                              onClick={() => hasCqMcqRule ? handleCqChange(rowKey, String(currentSubjectRule.cqTotal)) : handleMarksChange(rowKey, String(resolvedRule.totalMarks))}
                              className="re-input-btn-quick"
                              title="Full Marks"
                            >
                              Max
                            </button>
                          )}
                        </div>
                        {cqFail && <span className="re-fail-hint">Below pass mark ({currentSubjectRule.cqPass})</span>}
                      </div>

                      {/* MCQ / Tutorial Input */}
                      {hasCqMcqRule && hasMcqComponent && (
                        <div className="re-card-input-field">
                          <div className="re-input-header">
                            <span>{isPrimaryBranch ? 'Tutorial' : 'MCQ'}</span>
                            <span className="re-input-max">Max: {currentSubjectRule.mcqTotal}</span>
                          </div>
                          <div className="re-touch-input-wrapper">
                            <input
                              type="number"
                              inputMode="decimal"
                              step="any"
                              value={mcqVal}
                              onChange={(e) => handleMcqChange(rowKey, e.target.value)}
                              onKeyDown={(e) => handleMarksKeyDown(e, index, 'mcq')}
                              disabled={effectiveReadOnly || !selectedExamId}
                              data-mcq-input={index}
                              placeholder="0"
                              className={`re-touch-input ${mcqFail ? 're-input-fail' : ''}`}
                              min="0"
                              max={currentSubjectRule.mcqTotal}
                            />
                            {!effectiveReadOnly && selectedExamId && (
                              <button
                                type="button"
                                onClick={() => handleMcqChange(rowKey, String(currentSubjectRule.mcqTotal))}
                                className="re-input-btn-quick"
                                title="Full Marks"
                              >
                                Max
                              </button>
                            )}
                          </div>
                          {mcqFail && <span className="re-fail-hint">Below pass mark ({currentSubjectRule.mcqPass})</span>}
                        </div>
                      )}
                    </div>

                    <div className="re-card-footer">
                      <div className="re-total-preview">
                        <span className="re-total-label">Total Score:</span>
                        <strong className="re-total-val" style={{ color: (cqFail || mcqFail) ? '#b91c1c' : '#1e3a8a' }}>
                          {totalDisplay !== '' ? `${totalDisplay} / ${resolvedRule.totalMarks}` : '—'}
                        </strong>
                      </div>
                      {!effectiveReadOnly && selectedExamId && (
                        <div className="re-card-shortcuts">
                          <button
                            type="button"
                            onClick={() => handleSetStudentAbsent(rowKey)}
                            className="re-card-shortcut-btn"
                          >
                            Mark Absent (0)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetStudentMax(rowKey)}
                            className="re-card-shortcut-btn highlight"
                          >
                            Full Marks
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Spreadsheet Table View (Visible on desktop or when table layout toggled) */}
          <div className={`re-table-wrapper ${viewLayout === 'cards' ? 're-hide-table' : ''}`}>
            <table className="re-table">
              <thead>
                <tr>
                  <th style={{ width: '60px', textAlign: 'center' }}>SL / Roll</th>
                  <th>{t('results.studentName')}</th>
                  {hasCqMcqRule ? (
                    <>
                      <th style={{ textAlign: 'center', width: '130px' }}>
                        CQ Marks
                        <span className="re-th-sub">(Max: {currentSubjectRule.cqTotal})</span>
                      </th>
                      {hasMcqComponent && (
                        <th style={{ textAlign: 'center', width: '130px' }}>
                          {isPrimaryBranch ? 'Tutorial' : 'MCQ'}
                          <span className="re-th-sub">(Max: {currentSubjectRule.mcqTotal})</span>
                        </th>
                      )}
                      <th style={{ textAlign: 'center', width: '110px' }}>
                        Total
                        <span className="re-th-sub">(Max: {resolvedRule.totalMarks})</span>
                      </th>
                    </>
                  ) : (
                    <th style={{ textAlign: 'center', width: '140px' }}>
                      {t('results.marks')}
                      <span className="re-th-sub">(Max: {resolvedRule.totalMarks})</span>
                    </th>
                  )}
                  <th style={{ textAlign: 'center', width: '90px' }}>{t('results.grade')}</th>
                  {!effectiveReadOnly && <th style={{ textAlign: 'center', width: '120px' }}>Quick Fill</th>}
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={hasCqMcqRule ? (hasMcqComponent ? 6 : 5) : 5} className="re-empty-td">
                      {t('results.noStudentsFound')}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student, index) => {
                    const cqVal = student.cqMarks ?? '';
                    const mcqVal = student.mcqMarks ?? '';
                    const totalDisplay = hasCqMcqRule
                      ? (cqVal !== '' || mcqVal !== '' ? addDecimals(toCleanDecimalNumber(cqVal, 0), toCleanDecimalNumber(mcqVal, 0)) : '')
                      : '';
                    const gradeDisplay = getGradeForTable(cqVal, mcqVal);
                    const cqFail = hasCqMcqRule && cqVal !== '' && Number(cqVal) < Number(currentSubjectRule.cqPass);
                    const mcqFail = hasCqMcqRule && hasMcqComponent && mcqVal !== '' && Number(mcqVal) < Number(currentSubjectRule.mcqPass);

                    const rowKey = student._rowKey || getCanonicalStudentId(student);

                    return (
                      <tr key={rowKey} className={index % 2 === 0 ? 're-tr-even' : 're-tr-odd'}>
                        <td style={{ textAlign: 'center', fontWeight: 700, color: '#64748b' }}>
                          #{normalizeRoll(student.roll) || 'N/A'}
                        </td>
                        <td style={{ fontWeight: 700, color: '#1e293b' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <span className="re-avatar-circle">{student.name.charAt(0)}</span>
                            {student.name}
                          </span>
                        </td>
                        {hasCqMcqRule ? (
                          <>
                            <td style={{ textAlign: 'center' }}>
                              <input
                                type="number"
                                inputMode="decimal"
                                step="any"
                                value={cqVal}
                                onChange={(e) => handleCqChange(rowKey, e.target.value)}
                                onKeyDown={(e) => handleMarksKeyDown(e, index, 'cq')}
                                disabled={effectiveReadOnly || !selectedExamId}
                                data-cq-input={index}
                                placeholder={String(currentSubjectRule.cqTotal)}
                                className={`re-table-input ${cqFail ? 're-input-fail' : ''}`}
                                min="0"
                                max={currentSubjectRule.cqTotal}
                              />
                            </td>
                            {hasMcqComponent && (
                              <td style={{ textAlign: 'center' }}>
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  step="any"
                                  value={mcqVal}
                                  onChange={(e) => handleMcqChange(rowKey, e.target.value)}
                                  onKeyDown={(e) => handleMarksKeyDown(e, index, 'mcq')}
                                  disabled={effectiveReadOnly || !selectedExamId}
                                  data-mcq-input={index}
                                  placeholder={String(currentSubjectRule.mcqTotal)}
                                  className={`re-table-input ${mcqFail ? 're-input-fail' : ''}`}
                                  min="0"
                                  max={currentSubjectRule.mcqTotal}
                                />
                              </td>
                            )}
                            <td style={{ textAlign: 'center' }}>
                              <span style={{
                                fontWeight: 800,
                                fontSize: '15px',
                                color: (cqFail || mcqFail) ? '#b91c1c' : totalDisplay !== '' ? '#1e3a8a' : '#94a3b8',
                              }}>
                                {totalDisplay !== '' ? totalDisplay : '—'}
                              </span>
                              {(cqFail || mcqFail) && (
                                <div style={{ fontSize: '10px', color: '#b91c1c', fontWeight: 700, marginTop: '2px' }}>
                                  {cqFail && mcqFail ? 'CQ+MCQ Fail' : cqFail ? 'CQ Fail' : 'MCQ Fail'}
                                </div>
                              )}
                            </td>
                          </>
                        ) : (
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="any"
                              value={cqVal}
                              onChange={(e) => handleMarksChange(rowKey, e.target.value)}
                              onKeyDown={(e) => handleMarksKeyDown(e, index, 'cq')}
                              disabled={effectiveReadOnly || !selectedExamId}
                              data-cq-input={index}
                              placeholder={`Max: ${resolvedRule.totalMarks}`}
                              className="re-table-input"
                              min="0"
                              max={resolvedRule.totalMarks}
                            />
                          </td>
                        )}
                        <td style={{ textAlign: 'center' }}>
                          <span className={`re-grade-pill ${gradeDisplay === 'F' ? 'fail' : gradeDisplay === '-' ? 'pending' : 'pass'}`}>
                            {gradeDisplay}
                          </span>
                        </td>
                        {!effectiveReadOnly && (
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleSetStudentMax(rowKey)}
                              className="re-table-quick-btn"
                              title="Set Max Marks"
                            >
                              Max
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetStudentAbsent(rowKey)}
                              className="re-table-quick-btn absent"
                              title="Set Absent (0)"
                            >
                              Abs
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* ── Sticky Bottom Floating Action Bar ── */}
          {!effectiveReadOnly && (
            <div className="re-sticky-action-bar">
              <div className="re-sticky-info">
                <div className="re-sticky-count-row">
                  <span className="re-sticky-badge">
                    📝 {enteredCount} / {totalStudentsCount}
                  </span>
                  <span className="re-sticky-progress-text">
                    {progressPercent}% Done
                  </span>
                </div>
                <span className="re-sticky-sub">
                  {selectedClass} • {selectedSubject}
                </span>
              </div>
              <div className="re-sticky-buttons">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isSaving}
                  className="re-btn-secondary"
                  title="Clear all entered marks"
                >
                  {t('common.reset')}
                </button>
                <button
                  type="submit"
                  disabled={isSaving || enteredCount === 0 || !selectedExamId}
                  className="re-btn-primary"
                >
                  {isSaving ? '⏳ Saving...' : `✓ Save (${enteredCount})`}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default ResultEntry;