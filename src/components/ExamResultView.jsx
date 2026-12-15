import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { readUiRouteState, writeUiRouteState } from '../utils/routePersistence.js';
import { deleteResultEntry, saveResultEntry, subscribeToResults, subscribeToExams, saveExamSession, deleteExamSession, getStoredResultsFromLocal, subscribeToTeacherPanelData, saveTeacherPanelData, ensureFirebaseAuth } from '../api/dataSchema.js';
import { loadGroupSubjectsFromFirestore, subscribeToGroupSubjects } from '../api/groupSubjects.js';
import { sanitizeExamAgainstClassSubjects, getExamActiveSubjects } from '../api/subjectCascade.js';
import { persistReconciledExams } from '../api/optionalSubjectCascade.js';
import { isResultObsoleteOptionalForExam, sanitizeExamAgainstOptionalConfig, getValidClassGroupSubjects, normalizeBranchKey } from '../utils/examSubjectSync.js';
import { sortSubjectsByOrder, findGroupMapEntry, normalizeSubjectKey } from '../utils/subjectOrder.js';
import {
  buildExamStudentRowKey,
  findClassForExam,
  findMatchingStudent,
  getEligibleStudentsForExam,
  getExamEvaluationSummary,
  getExamGroupScope,
  isResultEligibleForExam,
  isStudentEligibleForExam,
  isStudentInGroup,
  resolveClassGroupEntry,
} from '../utils/examStudentFilter.js';
import { addDecimals, sumDecimals, divideDecimals, toCleanDecimalNumber } from '../utils/decimalMath.js';
import { getBangladeshGradeInfo, getDynamicGradeInfo, getDynamicGradeInfoWithComponents, resolveRuleTotals } from '../utils/bangladeshGrading.js';
import { useSchoolProfile } from '../context/SchoolProfileContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useViewMode } from '../context/ViewModeContext.jsx';
import { getSchoolNameByClass, getBranchKeyByClass, getBranchByClass, getResolvedBranches, SCHOOL_BRANCHES, sortClasses, getActiveBranchKeys } from '../utils/schoolResolver.js';
import useTranslation from '../hooks/useTranslation.js';
import useConfirm from '../hooks/useConfirm.js';
import useAlert from '../hooks/useAlert.js';
import { convertToWebP } from '../utils/imageOptimizer.js';
import PrintContainer from './PrintContainer.jsx';
import { ExamDirectorySkeleton } from './SkeletonLoader.jsx';
import { useDelayedLoading } from '../utils/optimisticSync.js';
import defaultLogo from '../greenfield_logo.webp';
import './ExamResultView.css';
import { calculateStudentResult } from '../utils/resultCalculationEngine.js';
import {
  loadOptionalConfig,
  readOptionalConfigLocal,
  getClassOptionalSettings,
  getGroupOptionalSubjects,
  getGroupAllocations,
  buildExamOptionalSnapshot,
  isStudentApplicableForSubject,
  subscribeToOptionalConfig,
} from '../api/optionalSubjects.js';

/* ─────────────────────────────────────────────────────────────
   Student Results Data with Father's Name
   ───────────────────────────────────────────────────────────── */
const STUDENT_RESULTS_DATA = [];

const BENGALI_CHAR_REGEX = /[\u0980-\u09FF]/;
const containsBengali = (value) => BENGALI_CHAR_REGEX.test(String(value || ''));
const MARKSHEET_SERIF_FONT = "'Times New Roman', Georgia, 'Noto Serif Bengali', 'Merriweather', serif";
const BENGALI_SERIF_FONT = "'Noto Serif Bengali', 'Times New Roman', Georgia, serif";

const getBengaliSafeStyle = (text, baseStyle = {}) => {
  if (!containsBengali(text)) {
    return { fontFamily: MARKSHEET_SERIF_FONT, ...baseStyle };
  }
  const safeWeight = String(baseStyle.fontWeight || '') === '900' ? '800' : baseStyle.fontWeight;
  return {
    ...baseStyle,
    ...(safeWeight !== undefined ? { fontWeight: safeWeight } : {}),
    fontFamily: BENGALI_SERIF_FONT,
    letterSpacing: 'normal',
    wordSpacing: 'normal',
    textTransform: 'none',
    fontSynthesis: 'none',
    lineHeight: baseStyle.lineHeight || 1.35,
  };
};

/**
 * Resolves the exact institution/branch name for a marksheet using:
 * 1. Explicit examSession.branchKey (normalized 'high-school' -> 'secondary')
 * 2. Fallback getBranchKeyByClass(studentClass)
 * 3. Configured branch name in schoolProfile.branchNames, or schoolProfile.schoolName
 */
const resolveMarksheetInstitutionName = (studentClass, examSession, schoolProfile) => {
  const rawBranch = String(examSession?.branchKey || '').trim().toLowerCase();
  const normalizedBranch =
    rawBranch === 'high-school' || rawBranch === 'high_school'
      ? 'secondary'
      : ['primary', 'secondary', 'college'].includes(rawBranch)
        ? rawBranch
        : getBranchKeyByClass(studentClass);

  if (normalizedBranch) {
    const resolved = getResolvedBranches(schoolProfile);
    const branchName = resolved?.[normalizedBranch]?.name;
    if (branchName) return branchName;
  }
  return getSchoolNameByClass(studentClass, schoolProfile) || schoolProfile?.schoolName || '';
};

const ensureBengaliFontsLoaded = async () => {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await Promise.race([
      Promise.all([
        document.fonts.ready,
        document.fonts.load('400 16px "Noto Serif Bengali"').catch(() => []),
        document.fonts.load('700 16px "Noto Serif Bengali"').catch(() => []),
        document.fonts.load('800 24px "Noto Serif Bengali"').catch(() => []),
        document.fonts.load('900 24px "Noto Serif Bengali"').catch(() => []),
      ]),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
    await new Promise((resolve) => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      } else {
        setTimeout(resolve, 32);
      }
    });
  } catch {
    // Non-blocking fallback
  }
};

const extractGroupLabel = (g) => {
  if (!g) return '';
  if (typeof g === 'object') return String(g.name || g.label || g.title || g.id || '').trim();
  return String(g).trim();
};

const normalizeGroupList = (groups) => {
  if (!Array.isArray(groups)) return [];
  const seen = new Set();
  const out = [];
  for (const g of groups) {
    const label = extractGroupLabel(g);
    if (label && !seen.has(label)) {
      seen.add(label);
      out.push(label);
    }
  }
  return out;
};

const ChevronLeft = () => (
  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────
   Status Badge Component
   ───────────────────────────────────────────────────────────── */
const StatusBadge = ({ status }) => {
  const colors = {
    'Pass': { bg: '#dcfce7', text: '#15803d', border: '#86efac' },
    'Fail': { bg: '#fee2e2', text: '#b91c1c', border: '#fca5a5' },
  };
  const style = colors[status] || { bg: '#f1f5f9', text: '#334155', border: '#cbd5e1' };

  return (
    <span style={{
      display: 'inline-block',
      padding: '4px 14px',
      borderRadius: '20px',
      background: style.bg,
      color: style.text,
      fontSize: '12px',
      fontWeight: '700',
      border: `1px solid ${style.border}`,
      letterSpacing: '.02em',
    }}>
      {status}
    </span>
  );
};

/* ─────────────────────────────────────────────────────────────
   Grade Badge Component
   ───────────────────────────────────────────────────────────── */
const GradeBadge = ({ grade }) => {
  const gradeColors = {
    'A+': '#6d28d9',
    'A': '#1d4ed8',
    'A-': '#0369a1',
    'B': '#15803d',
    'C': '#b45309',
    'D': '#c2410c',
    'F': '#b91c1c',
  };

  return (
    <span style={{
      display: 'inline-block',
      padding: '5px 12px',
      borderRadius: '6px',
      background: gradeColors[grade] || '#475569',
      color: '#fff',
      fontSize: '13px',
      fontWeight: '800',
      minWidth: '36px',
      textAlign: 'center',
      letterSpacing: '.04em',
    }}>
      {grade}
    </span>
  );
};

const DEFAULT_SUBJECTS = ['Mathematics', 'English', 'Science'];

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

const normalizeSubjects = (subjects) => Array.isArray(subjects)
  ? [...new Set(subjects.map((subject) => String(subject || '').trim()).filter(Boolean))]
  : [];

const getSubjectResults = (student = {}, className = '', configuredSubjects = DEFAULT_SUBJECTS) => {
  const seed = `${className}-${student?.roll || '00'}-${student?.name || 'student'}`.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const subjects = normalizeSubjects(configuredSubjects);
  const subjectList = subjects.length > 0 ? subjects : DEFAULT_SUBJECTS;

  return subjectList.map((subjectName, index) => {
    const base = 56 + ((index * 4) % 12);
    const marks = Math.min(100, base + (seed % 20) + (subjectName.length % 8));
    const gradeInfo = getBangladeshGradeInfo(marks);

    return {
      subject: subjectName,
      marks,
      status: gradeInfo.status,
      grade: gradeInfo.grade,
      gradePoint: gradeInfo.gradePoint,
      remarks: gradeInfo.remarks,
    };
  });
};

/* ═════════════════════════════════════════════════════════════
   Main Component
   ═════════════════════════════════════════════════════════════ */
export default function ExamResultView({ classes = [], defaultToEntry = false, readOnly = false }) {
  const schoolProfileCtx = useSchoolProfile() || {};
  const schoolProfile = schoolProfileCtx.schoolProfile || schoolProfileCtx.defaultSchoolProfile || {};

  const authCtx = useAuth() || {};
  const user = authCtx.user || null;

  const viewModeCtx = useViewMode() || {};
  const effectiveUser = viewModeCtx.effectiveUser || user;

  const translationCtx = useTranslation() || {};
  const t = translationCtx.t || ((key) => key);

  const confirm = useConfirm();
  const { showAlert } = useAlert();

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

  const safeClasses = useMemo(() => sortClasses(Array.isArray(classes) ? classes : []), [classes]);

  const location = useLocation();
  const navigate = useNavigate();

  const initialPaperSize = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const saved = readUiRouteState(`examView_${activeSchoolId || 'default'}`);
    return (params.get('paper') || saved.paper) === 'a3' ? 'a3' : 'a4';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSchoolId]);

  // Search & Filter States (initialized from current URL query params ONLY when ?exam= is in the URL)
  const [searchClass, setSearchClass] = useState(() => {
    const p = new URLSearchParams(location.search);
    return p.get('exam') ? (p.get('cls') || '') : '';
  });
  const [searchRoll, setSearchRoll] = useState(() => {
    const p = new URLSearchParams(location.search);
    return p.get('exam') ? (p.get('roll') || '') : '';
  });
  const [searchGroup, setSearchGroup] = useState(() => {
    const p = new URLSearchParams(location.search);
    return p.get('exam') ? (p.get('grp') || '') : '';
  });
  const [searchSubject, setSearchSubject] = useState(() => {
    const p = new URLSearchParams(location.search);
    return p.get('exam') ? (p.get('sub') || '') : '';
  });
  const [selectedStudentKey, setSelectedStudentKey] = useState(() => {
    const p = new URLSearchParams(location.search);
    return p.get('exam') ? (p.get('stu') || null) : null;
  });
  const [showEntryForm, setShowEntryForm] = useState(!readOnly && defaultToEntry);
  const [editingResultKey, setEditingResultKey] = useState(null);
  const [editingResultSource, setEditingResultSource] = useState(null);
  const [entryMeta, setEntryMeta] = useState({
    class: '',
    roll: '',
    name: '',
    fatherName: '',
    motherName: '',
    studentId: '',
    group: '',
    profilePic: '',
  });
  const [entryRows, setEntryRows] = useState([
    { id: `${Date.now()}-1`, subject: DEFAULT_SUBJECTS[0], cqMarks: '', mcqMarks: '' },
  ]);
  const [enteredResults, setEnteredResults] = useState([]);
  const [firestoreResults, setFirestoreResults] = useState(() => getStoredResultsFromLocal(activeSchoolId));
  const [groupSubjectsDocs, setGroupSubjectsDocs] = useState([]);
  const groupSubjectsDocsRef = useRef(groupSubjectsDocs);
  useEffect(() => {
    groupSubjectsDocsRef.current = groupSubjectsDocs;
  }, [groupSubjectsDocs]);

  useEffect(() => {
    let active = true;
    loadGroupSubjectsFromFirestore(activeSchoolId).then((docs) => {
      if (active && Array.isArray(docs)) setGroupSubjectsDocs(docs);
    });
    const unsub = subscribeToGroupSubjects(
      (docs) => {
        if (active && Array.isArray(docs)) setGroupSubjectsDocs(docs);
      },
      () => {},
      activeSchoolId
    );
    return () => {
      active = false;
      unsub?.();
    };
  }, [activeSchoolId]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedResultKeys, setSelectedResultKeys] = useState([]);
  const [deletedResultKeys, setDeletedResultKeys] = useState([]);
  const [screenScale, setScreenScale] = useState(1);
  const [isPrintingPdf, setIsPrintingPdf] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (typeof window === 'undefined') return;
      const w = window.innerWidth;
      if (w < 820) {
        const padding = 16;
        const targetW = 794;
        const availableW = Math.max(280, w - padding);
        const scale = Math.max(0.35, Math.min(1.0, availableW / targetW));
        setScreenScale(scale);
      } else {
        setScreenScale(1);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Ref for the tabulation sheet DOM node (used for targeted print)
  const tabulationRef = useRef(null);

  // Exam States
  const [examSessions, setExamSessions] = useState(() => getStoredExamSessions(activeSchoolId));
  const [hasLoadedExamsRemote, setHasLoadedExamsRemote] = useState(false);
  const showExamDirectorySkeleton = useDelayedLoading(!hasLoadedExamsRemote && examSessions.length === 0, 150);
  const [selectedExamSession, setSelectedExamSession] = useState(null);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [tabulationPaperSize, setTabulationPaperSize] = useState(initialPaperSize); // 'a4' | 'a3'
  const [optionalConfig, setOptionalConfig] = useState(() => readOptionalConfigLocal(activeSchoolId));
  const [hasLoadedOptionalConfig, setHasLoadedOptionalConfig] = useState(() => {
    const local = readOptionalConfigLocal(activeSchoolId);
    return Boolean(
      (local?.classSettings && Object.keys(local.classSettings).length > 0) ||
      (local?.groupOptionalSubjects && Object.keys(local.groupOptionalSubjects).length > 0) ||
      (local?.deletedGroupOptionalSubjects && Object.keys(local.deletedGroupOptionalSubjects).length > 0)
    );
  });
  const optionalConfigRef = useRef(optionalConfig);
  const hasLoadedOptionalConfigRef = useRef(hasLoadedOptionalConfig);
  const reconciledSignaturesRef = useRef(new Set());

  useEffect(() => {
    optionalConfigRef.current = optionalConfig;
  }, [optionalConfig]);

  useEffect(() => {
    hasLoadedOptionalConfigRef.current = hasLoadedOptionalConfig;
  }, [hasLoadedOptionalConfig]);

  useEffect(() => {
    let active = true;
    loadOptionalConfig(activeSchoolId).then((cfg) => {
      if (active && cfg) {
        setOptionalConfig(cfg);
        setHasLoadedOptionalConfig(true);
      }
    });
    const unsubRemote = subscribeToOptionalConfig(activeSchoolId, (cfg) => {
      if (active && cfg) {
        setOptionalConfig(cfg);
        setHasLoadedOptionalConfig(true);
      }
    });
    const onCfgUpdate = (e) => {
      if (!e?.detail?.schoolId || e.detail.schoolId === activeSchoolId) {
        setOptionalConfig(e.detail?.config || readOptionalConfigLocal(activeSchoolId));
        setHasLoadedOptionalConfig(true);
      }
    };
    window.addEventListener('schoolOptionalConfigUpdate', onCfgUpdate);
    return () => {
      active = false;
      unsubRemote?.();
      window.removeEventListener('schoolOptionalConfigUpdate', onCfgUpdate);
    };
  }, [activeSchoolId]);

  // Automatically reconcile previously created unpublished exams against current Class/Group & Optional Subject config
  useEffect(() => {
    if (!hasLoadedOptionalConfig || !Array.isArray(examSessions) || examSessions.length === 0) return;

    const examsToPersist = [];
    let anyChanged = false;
    const nextExamsList = examSessions.map((exam) => {
      const eId = String(exam?.examId || exam?.id || exam?.key || '').trim().toLowerCase();
      const eClass = String(exam?.targetClass || '').trim().toLowerCase();
      const examResults = (firestoreResults || []).filter((r) => {
        if (!r) return false;
        const rId = String(r.examId || r.term || 'current').trim().toLowerCase();
        const rClass = String(r.class || r.targetClass || '').trim().toLowerCase();
        return rId === eId && (!eClass || !rClass || rClass === eClass);
      });
      const classClean = sanitizeExamAgainstClassSubjects(exam, safeClasses);
      const { exam: sanitized, changed, removedSubjects } = sanitizeExamAgainstOptionalConfig(
        classClean,
        optionalConfig,
        safeClasses,
        groupSubjectsDocs,
        examResults
      );
      const classCleanChanged = classClean !== exam;
      if (changed || classCleanChanged) {
        anyChanged = true;
        const examKey = String(sanitized?.examId || sanitized?.id || sanitized?.key || '');
        const sig = `${examKey}::${(removedSubjects || []).slice().sort().join(',')}`;
        if (!reconciledSignaturesRef.current.has(sig)) {
          reconciledSignaturesRef.current.add(sig);
          examsToPersist.push(sanitized);
        }
        return sanitized;
      }
      return exam;
    });

    if (!anyChanged) return;

    setExamSessions(nextExamsList);
    saveStoredExamSessions(nextExamsList, activeSchoolId);

    if (selectedExamSession) {
      const selectedId = String(selectedExamSession.examId || selectedExamSession.id || selectedExamSession.key || '');
      const updatedSelected = nextExamsList.find(
        (ex) => String(ex?.examId || ex?.id || ex?.key || '') === selectedId
      );
      if (updatedSelected && updatedSelected !== selectedExamSession) {
        setSelectedExamSession(updatedSelected);
      }
    }

    if (examsToPersist.length > 0) {
      persistReconciledExams({
        schoolId: activeSchoolId,
        examsToPersist,
        nextExamsList,
      }).catch(() => {});
    }
  }, [hasLoadedOptionalConfig, optionalConfig, examSessions, safeClasses, groupSubjectsDocs, firestoreResults, activeSchoolId, selectedExamSession]);
  const [deletedExamKeys, setDeletedExamKeys] = useState(() => {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    try {
      const key = activeSchoolId ? `progga_deleted_exams_${activeSchoolId}` : 'progga_deleted_exams';
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const key = activeSchoolId ? `progga_deleted_exams_${activeSchoolId}` : 'progga_deleted_exams';
      const raw = window.localStorage.getItem(key);
      setDeletedExamKeys(raw ? JSON.parse(raw) : []);
    } catch {
      setDeletedExamKeys([]);
    }
  }, [activeSchoolId]);

  const handleEditExamSessionCard = (e, exam) => {
    if (e) e.stopPropagation();
    if (readOnly) return;
    setEditingExam(exam);
    setShowConfigModal(true);
  };

  const handleDeleteExamSessionCard = async (e, exam) => {
    if (e) e.stopPropagation();
    const examName = exam?.name || 'Exam';
    const targetClass = exam?.targetClass ? ` (${exam.targetClass})` : '';
    const isConfirmed = await confirm({
      title: 'Delete Exam Confirmation',
      message: `Are you sure you want to delete the exam "${examName}"${targetClass}? This will permanently remove the exam configuration and its results.`,
      confirmText: 'OK, Delete',
      cancelText: 'Cancel'
    });
    if (isConfirmed) {
      const targetExamId = exam?.examId || exam?.id || exam?.key;
      const examClass = exam?.targetClass;

      const matchingResults = (firestoreResults || []).filter(
        (r) => (r.examId || 'current') === targetExamId && (!examClass || r.class === examClass)
      );

      let nextExamSessions = [];
      setExamSessions((prev) => {
        nextExamSessions = prev.filter(
          (item) =>
            (item?.examId || item?.id || item?.key) !== targetExamId ||
            (examClass && item?.targetClass !== examClass)
        );
        saveStoredExamSessions(nextExamSessions, activeSchoolId);
        return nextExamSessions;
      });

      let nextResults = [];
      const matchingKeys = new Set(matchingResults.map((r) => r.key || r.id));

      setFirestoreResults((prev) => {
        nextResults = prev.filter((r) => !matchingKeys.has(r.key || r.id));
        try {
          const key = activeSchoolId ? `progga_stored_results_${activeSchoolId}` : 'progga_stored_results';
          if (typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.setItem(key, JSON.stringify(nextResults));
          }
        } catch { }
        return nextResults;
      });

      setEnteredResults((prev) =>
        prev.filter(
          (r) => !((r.examId || 'current') === targetExamId && (!examClass || r.class === examClass))
        )
      );

      const keysToAdd = [
        targetExamId,
        `${targetExamId}::${examClass}`,
        `${examName}::${examClass}`,
      ].filter(Boolean);

      setDeletedExamKeys((prev) => {
        const next = [...new Set([...prev, ...keysToAdd])];
        if (typeof window !== 'undefined' && window.localStorage) {
          const key = activeSchoolId ? `progga_deleted_exams_${activeSchoolId}` : 'progga_deleted_exams';
          window.localStorage.setItem(key, JSON.stringify(next));
        }
        return next;
      });

      // Synchronize deletion to Central TeacherPanel Firestore document (Class-style Realtime Delete Sync!)
      saveTeacherPanelData({ examSessions: nextExamSessions, storedResults: nextResults }, activeSchoolId).catch(() => { });

      // Perform async deletion in background collections
      (async () => {
        if (targetExamId) {
          try {
            await deleteExamSession(targetExamId, activeSchoolId);
          } catch (err) {
            console.warn('Document delete in exams collection failed or missing:', err);
          }
        }

        if (matchingResults.length > 0) {
          try {
            await Promise.all(
              matchingResults.map((r) => deleteResultEntry(r.key || r.id, activeSchoolId))
            );
          } catch (err) {
            console.warn('Deleting result entries failed:', err);
          }
        }
      })();

      if (
        selectedExamSession &&
        ((selectedExamSession?.examId || selectedExamSession?.id || selectedExamSession?.key) === targetExamId &&
          (!examClass || selectedExamSession?.targetClass === examClass))
      ) {
        handleBackToDirectory({ replace: true });
      }
    }
  };

  useEffect(() => {
    // Initial load from local storage
    const initialLocal = getStoredResultsFromLocal(activeSchoolId);
    if (initialLocal.length > 0) {
      setFirestoreResults(initialLocal);
    }

    const unsubscribe = subscribeToResults(
      (snapshot) => {
        if (!snapshot || !snapshot.docs) return;
        setHasLoadedExamsRemote(true);
        const firestoreDocs = snapshot.docs.map((item) => {
          const data = item.data() || {};
          const key = data.resultId || item.id;
          return { key, id: key, resultId: key, ...data };
        });
        const localDocs = getStoredResultsFromLocal(activeSchoolId);
        const map = new Map();
        // Add local docs first
        localDocs.forEach((item) => {
          const key = item?.key || item?.id || item?.resultId;
          if (key) map.set(key, item);
        });
        // Let live Firestore snapshot override local docs with authoritative server data
        firestoreDocs.forEach((item) => {
          const key = item?.key || item?.id || item?.resultId;
          if (key) map.set(key, item);
        });

        const mergedResults = Array.from(map.values());
        setFirestoreResults(mergedResults);

        // Sync local storage with latest merged snapshot
        try {
          const key = activeSchoolId ? `progga_stored_results_${activeSchoolId}` : 'progga_stored_results';
          if (typeof window !== 'undefined' && window.localStorage) {
            window.localStorage.setItem(key, JSON.stringify(mergedResults));
          }
        } catch {
          // ignore storage quota error
        }
      },
      (err) => {
        const code = String(err?.code || '').toLowerCase();
        const msg = String(err?.message || '').toLowerCase();
        if (code !== 'permission-denied' && !msg.includes('permission')) {
          console.warn('Could not subscribe to result entries:', err?.message || err);
        }
        const localDocs = getStoredResultsFromLocal(activeSchoolId);
        if (localDocs.length > 0) setFirestoreResults(localDocs);
      },
      activeSchoolId
    );

    const handleStorageChange = (e) => {
      const storageKey = activeSchoolId ? `progga_stored_results_${activeSchoolId}` : 'progga_stored_results';
      if (e.key === storageKey && e.newValue) {
        try {
          const updatedLocal = JSON.parse(e.newValue);
          if (Array.isArray(updatedLocal)) {
            setFirestoreResults(updatedLocal);
          }
        } catch {
          // ignore
        }
      }
    };
    const handleCustomResultsUpdate = (e) => {
      if (e?.detail?.schoolId && e.detail.schoolId !== activeSchoolId) return;
      const updatedLocal = Array.isArray(e?.detail?.results)
        ? e.detail.results
        : getStoredResultsFromLocal(activeSchoolId);
      setFirestoreResults(updatedLocal);
      setEnteredResults((prev) =>
        (prev || []).filter((r) =>
          updatedLocal.some((u) => (u?.key || u?.id || u?.resultId) === (r?.key || r?.id || r?.resultId))
        )
      );
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('schoolResultsUpdate', handleCustomResultsUpdate);

    const unsubscribeTeacherPanel = subscribeToTeacherPanelData(
      (docSnap) => {
        if (!docSnap || !docSnap.exists()) return;
        const remoteData = docSnap.data();

        if (Array.isArray(remoteData?.examSessions)) {
          const freshExams = remoteData.examSessions
            .filter((exam) => {
              const k = exam?.examId || exam?.id || exam?.key;
              return k && !isExamDeleted(k, exam?.targetClass, exam?.name);
            })
            .map((exam) => {
              const classClean = sanitizeExamAgainstClassSubjects(exam, classes);
              return hasLoadedOptionalConfigRef.current
                ? sanitizeExamAgainstOptionalConfig(classClean, optionalConfigRef.current, classes, groupSubjectsDocsRef.current).exam
                : classClean;
            });

          setExamSessions((prev) => {
            const mergedMap = new Map();
            (prev || []).forEach((item) => {
              const k = String(item?.examId || item?.id || item?.key || '');
              if (k) mergedMap.set(k, item);
            });
            freshExams.forEach((remoteItem) => {
              const k = String(remoteItem?.examId || remoteItem?.id || remoteItem?.key || '');
              if (!k) return;
              const existing = mergedMap.get(k);
              const existingTime = existing?.updatedAt ? Date.parse(existing.updatedAt) : 0;
              const remoteTime = remoteItem?.updatedAt ? Date.parse(remoteItem.updatedAt) : 0;
              if (!existing || remoteTime >= existingTime) {
                mergedMap.set(k, remoteItem);
              }
            });
            const merged = Array.from(mergedMap.values());
            saveStoredExamSessions(merged, activeSchoolId);
            return merged;
          });
        }

        if (Array.isArray(remoteData?.storedResults) && remoteData.storedResults.length > 0) {
          setFirestoreResults((prev) => {
            const map = new Map();
            (prev || []).forEach((r) => {
              const k = r?.key || r?.id || r?.resultId;
              if (k) map.set(k, r);
            });
            remoteData.storedResults.forEach((r) => {
              const k = r?.key || r?.id || r?.resultId;
              if (k) map.set(k, r);
            });
            const merged = Array.from(map.values());
            try {
              const key = activeSchoolId ? `progga_stored_results_${activeSchoolId}` : 'progga_stored_results';
              if (typeof window !== 'undefined' && window.localStorage) {
                window.localStorage.setItem(key, JSON.stringify(merged));
              }
            } catch { }
            return merged;
          });
        }
      },
      () => { },
      activeSchoolId
    );

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
      if (typeof unsubscribeTeacherPanel === 'function') unsubscribeTeacherPanel();
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('schoolResultsUpdate', handleCustomResultsUpdate);
    };
  }, [activeSchoolId]);

  useEffect(() => {
    const unsubscribe = subscribeToExams(
      (snapshot) => {
        if (!snapshot || !snapshot.docs) return;
        setHasLoadedExamsRemote(true);
        const firestoreDocs = snapshot.docs.map((item) => {
          const data = item.data() || {};
          const examId = data.examId || item.id;
          return { key: item.id, id: item.id, examId, ...data };
        });

        const localDocs = getStoredExamSessions(activeSchoolId);
        const map = new Map();
        localDocs.forEach((item) => {
          const id = item?.examId || item?.id || item?.key;
          if (id && !deletedExamKeys.includes(id)) map.set(id, item);
        });

        const activeServerExamIds = new Set();
        firestoreDocs.forEach((item) => {
          const id = item?.examId || item?.id || item?.key;
          if (id && item?.status !== 'deleted') {
            activeServerExamIds.add(id);
            map.set(id, item);
          }
        });

        if (activeServerExamIds.size > 0 && Array.isArray(deletedExamKeys) && deletedExamKeys.length > 0) {
          const hasStaleKeys = deletedExamKeys.some((k) => activeServerExamIds.has(k) || activeServerExamIds.has(k.split('::')[0]));
          if (hasStaleKeys) {
            setDeletedExamKeys((prev) => {
              const next = prev.filter((k) => !activeServerExamIds.has(k) && !activeServerExamIds.has(k.split('::')[0]));
              if (typeof window !== 'undefined' && window.localStorage) {
                const storageKey = activeSchoolId ? `progga_deleted_exams_${activeSchoolId}` : 'progga_deleted_exams';
                window.localStorage.setItem(storageKey, JSON.stringify(next));
              }
              return next;
            });
          }
        }

        const merged = Array.from(map.values()).map((ex) => {
          const classClean = sanitizeExamAgainstClassSubjects(ex, classes);
          return hasLoadedOptionalConfigRef.current
            ? sanitizeExamAgainstOptionalConfig(classClean, optionalConfigRef.current, classes, groupSubjectsDocsRef.current).exam
            : classClean;
        });
        setExamSessions(merged);
        saveStoredExamSessions(merged, activeSchoolId);
      },
      (err) => {
        const code = String(err?.code || '').toLowerCase();
        const msg = String(err?.message || '').toLowerCase();
        if (code !== 'permission-denied' && !msg.includes('permission')) {
          console.warn('Could not subscribe to exam sessions:', err?.message || err);
        }
        const localDocs = getStoredExamSessions(activeSchoolId);
        if (localDocs.length > 0) setExamSessions(localDocs);
      },
      activeSchoolId
    );

    const handleExamStorageChange = (e) => {
      const key = activeSchoolId ? `progga_exam_sessions_${activeSchoolId}` : 'progga_exam_sessions';
      if (e.key === key && e.newValue) {
        try {
          const updated = JSON.parse(e.newValue);
          if (Array.isArray(updated)) setExamSessions(updated);
        } catch {
          // ignore
        }
      }
    };
    const handleCustomExamsUpdate = () => {
      const localDocs = getStoredExamSessions(activeSchoolId);
      if (localDocs.length > 0) setExamSessions(localDocs);
    };

    window.addEventListener('storage', handleExamStorageChange);
    window.addEventListener('schoolExamsUpdate', handleCustomExamsUpdate);

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
      window.removeEventListener('storage', handleExamStorageChange);
      window.removeEventListener('schoolExamsUpdate', handleCustomExamsUpdate);
    };
  }, [activeSchoolId, deletedExamKeys]);


  const prevSyncedUrlExamIdRef = useRef(new URLSearchParams(location.search).get('exam') || '');

  const buildExamDetailSearch = useCallback((exam, overrides = {}) => {
    const examId = String(exam?.examId || exam?.id || exam?.key || '');
    const clsObj = findClassForExam(exam, safeClasses);
    const scope = getExamGroupScope(exam, clsObj);
    const params = new URLSearchParams(location.search);
    if (examId) params.set('exam', examId);
    else params.delete('exam');

    const clsVal = overrides.cls !== undefined ? overrides.cls : (exam?.targetClass || '');
    if (clsVal) params.set('cls', clsVal);
    else params.delete('cls');

    const grpVal = overrides.grp !== undefined ? overrides.grp : (scope.isGroupScoped ? scope.groupName : '');
    if (grpVal) params.set('grp', grpVal);
    else params.delete('grp');

    ['sub', 'roll', 'stu'].forEach((k) => {
      if (overrides[k]) params.set(k, overrides[k]);
      else params.delete(k);
    });

    if (tabulationPaperSize === 'a3') params.set('paper', 'a3');
    else params.delete('paper');

    return params.toString() ? `?${params.toString()}` : '';
  }, [safeClasses, location.search, tabulationPaperSize]);

  const openExamInView = useCallback((exam, { replace = false } = {}) => {
    if (!exam) return;
    const examId = String(exam.examId || exam.id || exam.key || '');
    const clsObj = findClassForExam(exam, safeClasses);
    const scope = getExamGroupScope(exam, clsObj);
    const nextCls = exam.targetClass || '';
    const nextGrp = scope.isGroupScoped ? scope.groupName : '';

    prevSyncedUrlExamIdRef.current = examId;
    setSelectedExamSession(exam);
    setSelectedStudentKey(null);
    setSearchClass(nextCls);
    setSearchGroup(nextGrp);
    setSearchSubject('');
    setSearchRoll('');

    const nextSearch = buildExamDetailSearch(exam, { cls: nextCls, grp: nextGrp });
    const targetUrl = `${location.pathname}${nextSearch}${location.hash || ''}`;
    if (`${location.pathname}${location.search}${location.hash || ''}` !== targetUrl) {
      navigate(targetUrl, { replace });
    }
  }, [safeClasses, buildExamDetailSearch, location.pathname, location.search, location.hash, navigate]);

  const handleBackToDirectory = useCallback(({ replace = false } = {}) => {
    prevSyncedUrlExamIdRef.current = '';
    setSelectedExamSession(null);
    setSelectedStudentKey(null);
    setSearchClass('');
    setSearchGroup('');
    setSearchSubject('');
    setSearchRoll('');
    setShowEntryForm(false);
    setEditingResultKey(null);

    writeUiRouteState(`examView_${activeSchoolId || 'default'}`, {
      examId: null,
      cls: null,
      grp: null,
      sub: null,
      roll: null,
      stu: null,
      paper: tabulationPaperSize !== 'a4' ? tabulationPaperSize : null,
    });

    const params = new URLSearchParams(location.search);
    ['exam', 'cls', 'grp', 'sub', 'roll', 'stu'].forEach((k) => params.delete(k));
    const nextSearch = params.toString() ? `?${params.toString()}` : '';
    const targetUrl = `${location.pathname}${nextSearch}${location.hash || ''}`;
    if (`${location.pathname}${location.search}${location.hash || ''}` !== targetUrl) {
      navigate(targetUrl, { replace });
    }
  }, [activeSchoolId, tabulationPaperSize, location.pathname, location.search, location.hash, navigate]);

  // URL -> State synchronization (URL ?exam= is the single source of truth for open vs directory view)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlExamId = params.get('exam') || '';
    const currentSelectedId = selectedExamSession
      ? String(selectedExamSession.examId || selectedExamSession.id || selectedExamSession.key || '')
      : '';

    if (!urlExamId) {
      prevSyncedUrlExamIdRef.current = '';
      if (selectedExamSession !== null) {
        setSelectedExamSession(null);
        setSelectedStudentKey(null);
        setSearchClass('');
        setSearchGroup('');
        setSearchSubject('');
        setSearchRoll('');
        setShowEntryForm(false);
      }
      return;
    }

    if (!Array.isArray(examSessions) || examSessions.length === 0) {
      return;
    }

    const matched = examSessions.find(
      (ex) => String(ex?.examId || ex?.id || ex?.key || '') === String(urlExamId)
    );

    if (matched) {
      const switchedFromUrl = prevSyncedUrlExamIdRef.current !== urlExamId;
      if (currentSelectedId !== urlExamId || switchedFromUrl) {
        prevSyncedUrlExamIdRef.current = urlExamId;
        const clsObj = findClassForExam(matched, safeClasses);
        const scope = getExamGroupScope(matched, clsObj);
        setSelectedExamSession(matched);
        setSearchClass(params.get('cls') || matched.targetClass || '');
        setSearchGroup(params.get('grp') || (scope.isGroupScoped ? scope.groupName : ''));
        setSearchSubject(params.get('sub') || '');
        setSearchRoll(params.get('roll') || '');
        setSelectedStudentKey(params.get('stu') || null);
      }
    } else if (hasLoadedExamsRemote) {
      handleBackToDirectory({ replace: true });
    }
  }, [location.search, examSessions, hasLoadedExamsRemote, selectedExamSession, safeClasses, handleBackToDirectory]);

  // State -> URL filter sync ONLY when on an exam results route and URL ?exam= matches selectedExamSession
  useEffect(() => {
    const cleanPath = String(location.pathname || '').replace(/\/+$/, '') || '/';
    const isExamResultsRoute = cleanPath === '/' || /\/(results|exam|exam-results|transcripts)$/i.test(cleanPath);
    if (!isExamResultsRoute) return;

    writeUiRouteState(`examView_${activeSchoolId || 'default'}`, {
      paper: tabulationPaperSize !== 'a4' ? tabulationPaperSize : null,
    });

    const params = new URLSearchParams(location.search);
    const urlExamId = params.get('exam') || '';
    const currentSelectedId = selectedExamSession
      ? String(selectedExamSession.examId || selectedExamSession.id || selectedExamSession.key || '')
      : '';

    if (!currentSelectedId || urlExamId !== currentSelectedId) {
      return;
    }

    const desired = {
      cls: searchClass || null,
      grp: searchGroup || null,
      sub: searchSubject || null,
      roll: searchRoll || null,
      stu: selectedStudentKey || null,
      paper: tabulationPaperSize !== 'a4' ? tabulationPaperSize : null,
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
  }, [selectedExamSession, searchClass, searchGroup, searchSubject, searchRoll, selectedStudentKey, tabulationPaperSize, activeSchoolId, location.pathname, location.search, location.hash, navigate]);

  const selectedExamClassObj = useMemo(
    () => findClassForExam(selectedExamSession, safeClasses),
    [selectedExamSession, safeClasses]
  );

  const selectedExamGroupScope = useMemo(
    () => getExamGroupScope(selectedExamSession, selectedExamClassObj),
    [selectedExamSession, selectedExamClassObj]
  );

  // Sync Quick Entry default form metadata when toggling entry form inside an open exam
  useEffect(() => {
    if (selectedExamSession && showEntryForm && !editingResultKey) {
      setEntryMeta(prev => ({
        ...prev,
        class: selectedExamSession.targetClass || prev.class,
        group: selectedExamGroupScope.isGroupScoped ? selectedExamGroupScope.groupName : prev.group,
      }));
    }
  }, [selectedExamSession, selectedExamGroupScope, showEntryForm, editingResultKey]);

  useEffect(() => {
    if (readOnly) {
      setShowEntryForm(false);
      setSelectionMode(false);
      setSelectedResultKeys([]);
    }
  }, [readOnly]);

  const getGradeFromMarks = (marks) => getBangladeshGradeInfo(marks).grade;

  const allowedClassNamesNormalized = useMemo(() =>
    new Set(safeClasses.map(c => String(c?.className || '').trim().toLowerCase()).filter(Boolean)),
    [safeClasses]
  );
  const hasClassScope = allowedClassNamesNormalized.size > 0;
  const isResultInAllowedClass = useCallback((result) => {
    if (!hasClassScope) return true;
    const resClass = String(result?.class || result?.targetClass || '').trim().toLowerCase();
    return allowedClassNamesNormalized.has(resClass);
  }, [hasClassScope, allowedClassNamesNormalized]);

  const classOptions = useMemo(() => sortClasses(safeClasses.map(c => c?.className).filter(Boolean)), [safeClasses]);
  const selectedClassData = safeClasses.find(c => c?.className === entryMeta.class);
  const selectedClassGroups = useMemo(() => normalizeGroupList(selectedClassData?.groups), [selectedClassData]);
  const searchClassObj = safeClasses.find(c => c?.className === searchClass);
  const searchClassGroups = useMemo(() => normalizeGroupList(searchClassObj?.groups), [searchClassObj]);
  const entrySubjectOptions = useMemo(() => {
    if (selectedExamSession) {
      const activeExamSubs = getExamActiveSubjects(selectedExamSession, [], safeClasses, optionalConfig, groupSubjectsDocs);
      if (activeExamSubs.length > 0) {
        return sortSubjectsByOrder(activeExamSubs, {
          classData: selectedClassData,
          groupName: selectedExamGroupScope.isGroupScoped ? selectedExamGroupScope.groupName : entryMeta.group,
          examSession: selectedExamSession,
          groupSubjectsDocs,
        });
      }
    }
    const subjects = getValidClassGroupSubjects(selectedClassData, entryMeta.group || 'All', groupSubjectsDocs, { classes: safeClasses });
    const ordered = sortSubjectsByOrder(subjects, {
      classData: selectedClassData,
      groupName: entryMeta.group,
      examSession: selectedExamSession,
      groupSubjectsDocs,
    });
    return ordered;
  }, [selectedClassData, entryMeta.group, selectedExamSession, selectedExamGroupScope, safeClasses, optionalConfig, groupSubjectsDocs]);

  const handleEntryMetaChange = (field) => (event) => {
    setEntryMeta(prev => ({ ...prev, [field]: event.target.value }));
  };

  const handleClassChange = (event) => {
    const selectedClass = event.target.value;
    const classObject = safeClasses.find(c => c?.className === selectedClass);
    setEntryMeta(prev => ({
      ...prev,
      class: selectedClass,
      group: extractGroupLabel(classObject?.groups?.[0]) || '',
    }));
  };

  const handleRowChange = (rowId, field) => (event) => {
    setEntryRows(prev => prev.map(row => row.id === rowId ? { ...row, [field]: event.target.value } : row));
  };

  const addEntryRow = () => {
    if (readOnly) return;
    setEntryRows(prev => [
      ...prev,
      { id: `${Date.now()}-${prev.length + 1}`, subject: entrySubjectOptions[0] || DEFAULT_SUBJECTS[0], cqMarks: '', mcqMarks: '' },
    ]);
  };

  const cloneEntryRow = (rowId) => {
    if (readOnly) return;
    setEntryRows(prev => {
      const row = prev.find(r => r.id === rowId);
      if (!row) return prev;
      return [
        ...prev,
        { id: `${Date.now()}-${prev.length + 1}`, subject: row.subject, cqMarks: row.cqMarks, mcqMarks: row.mcqMarks },
      ];
    });
  };

  const removeEntryRow = (rowId) => {
    if (readOnly) return;
    setEntryRows(prev => prev.length > 1 ? prev.filter(row => row.id !== rowId) : prev);
  };

  const handleEditResult = (resultKey, source = 'local') => {
    if (readOnly) return;
    const results = (source === 'firestore' ? firestoreResults : enteredResults).filter(isResultInAllowedClass);
    const result = results.find(r => r.key === resultKey);
    if (!result) return;
    setEditingResultKey(resultKey);
    setEditingResultSource(source);
    setEntryMeta({
      class: result.class || '',
      roll: result.roll || '',
      name: result.name || result.studentName || '',
      fatherName: result.fatherName || '',
      motherName: result.motherName || '',
      studentId: result.studentId || '',
      group: extractGroupLabel(result.group || result.section) || '',
      profilePic: result.profilePic || '',
    });
    // Populate cqMarks/mcqMarks if available, otherwise put combined marks in cqMarks (legacy)
    setEntryRows([{
      id: `${Date.now()}-edit`,
      subject: result.subject,
      cqMarks: result.cqMarks != null ? String(result.cqMarks) : String(result.marks ?? ''),
      mcqMarks: result.mcqMarks != null ? String(result.mcqMarks) : '',
    }]);
    setShowEntryForm(true);
  };

  const resetEntryForm = () => {
    setEditingResultKey(null);
    setEditingResultSource(null);
    setEntryMeta({ class: '', roll: '', name: '', fatherName: '', motherName: '', studentId: '', group: '', profilePic: '' });
    setEntryRows([{ id: `${Date.now()}-1`, subject: DEFAULT_SUBJECTS[0], cqMarks: '', mcqMarks: '' }]);
  };

  const handlePhotoUpload = async (event) => {
    if (readOnly) return;
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const optimized = await convertToWebP(file, { maxWidth: 600, maxHeight: 600, quality: 0.8 });
      setEntryMeta(prev => ({ ...prev, profilePic: optimized.dataUrl }));
    } catch (err) {
      console.error('WebP conversion failed, falling back:', err);
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        setEntryMeta(prev => ({ ...prev, profilePic: loadEvent.target.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const getSelectionId = (resultKey, source = 'local') => `${source || 'local'}::${resultKey}`;

  const handleToggleResultSelection = (resultKey, source = 'local') => {
    if (readOnly || !resultKey) return;
    const selectionId = getSelectionId(resultKey, source);
    setSelectedResultKeys(prev => prev.includes(selectionId)
      ? prev.filter(item => item !== selectionId)
      : [...prev, selectionId]
    );
  };

  const handleToggleStudentSelection = (subjects = []) => {
    if (readOnly) return;
    const selectableIds = subjects
      .filter((subject) => subject?.resultKey)
      .map((subject) => getSelectionId(subject.resultKey, subject.resultSource));
    if (selectableIds.length === 0) return;

    setSelectedResultKeys((prev) => {
      const allSelected = selectableIds.every((selectionId) => prev.includes(selectionId));
      if (allSelected) return prev.filter((selectionId) => !selectableIds.includes(selectionId));
      return [...new Set([...prev, ...selectableIds])];
    });
  };

  const isStudentSelected = (subjects = []) => {
    const selectableIds = subjects
      .filter((subject) => subject?.resultKey)
      .map((subject) => getSelectionId(subject.resultKey, subject.resultSource));
    return selectableIds.length > 0 && selectableIds.every((selectionId) => selectedResultKeys.includes(selectionId));
  };

  const handleDeleteSelectedResults = async () => {
    if (readOnly || selectedResultKeys.length === 0) return;
    const count = selectedResultKeys.length;
    const shouldDelete = await confirm({
      title: 'Delete Selected Results?',
      message: `Are you sure you want to delete ${count} selected result ${count === 1 ? 'entry' : 'entries'}?`,
      confirmText: 'OK, Delete',
      cancelText: 'Cancel'
    });
    if (!shouldDelete) return;

    const localKeys = [];
    const firestoreKeys = [];
    const generatedKeys = [];
    selectedResultKeys.forEach((selectionId) => {
      const [source, ...keyParts] = selectionId.split('::');
      const resultKey = keyParts.join('::');
      if (source === 'firestore') {
        firestoreKeys.push(resultKey);
      } else if (source === 'generated') {
        generatedKeys.push(resultKey);
      } else {
        localKeys.push(resultKey);
      }
    });

    // Optimistically update UI local states instantly
    if (localKeys.length > 0) {
      setEnteredResults(prev => prev.filter(result => !localKeys.includes(result.key)));
    }
    if (firestoreKeys.length > 0) {
      const firestoreSet = new Set(firestoreKeys);
      setFirestoreResults(prev => prev.filter(r => !firestoreSet.has(r.key || r.id)));
    }
    if (generatedKeys.length > 0) {
      setDeletedResultKeys(prev => [...new Set([...prev, ...generatedKeys])]);
    }
    setSelectedResultKeys([]);
    setSelectionMode(false);
    setEditingResultKey(null);
    setEditingResultSource(null);

    // Asynchronously delete from Firestore in background
    if (firestoreKeys.length > 0) {
      Promise.all(firestoreKeys.map((resultKey) => deleteResultEntry(resultKey, activeSchoolId))).catch((err) => {
        console.warn('Could not delete selected results from Firestore:', err);
      });
    }
  };

  const handleDeleteResult = async (resultKey, source = 'local') => {
    if (readOnly || !resultKey) return;
    const shouldDelete = await confirm({
      title: 'Delete Result Entry?',
      message: 'Are you sure you want to delete this result entry? This operation cannot be undone.',
      confirmText: 'OK, Delete',
      cancelText: 'Cancel'
    });
    if (!shouldDelete) return;

    // Optimistically update UI local states instantly
    setSelectedResultKeys(prev => prev.filter(item => item !== getSelectionId(resultKey, source)));
    if (editingResultKey === resultKey) {
      resetEntryForm();
      setShowEntryForm(false);
    }

    if (source === 'generated') {
      setDeletedResultKeys(prev => [...new Set([...prev, resultKey])]);
      return;
    }

    if (source === 'firestore') {
      setFirestoreResults(prev => prev.filter(r => (r.key || r.id) !== resultKey));
      deleteResultEntry(resultKey, activeSchoolId).catch(err => {
        console.warn('Could not delete result from Firestore:', err);
      });
      return;
    }

    setEnteredResults(prev => prev.filter(result => result.key !== resultKey));
  };

  const handleAddResult = async (event) => {
    event.preventDefault();
    if (readOnly || !isResultInAllowedClass(entryMeta)) {
      return;
    }
    if (!entryMeta.class.trim() || !entryMeta.roll.trim() || !entryMeta.name.trim()) {
      return;
    }

    if (selectedExamSession && !editingResultKey) {
      const targetClassObj = findClassForExam(selectedExamSession, safeClasses);
      const scope = getExamGroupScope(selectedExamSession, targetClassObj);
      if (scope.isGroupScoped) {
        const effectiveGroup = entryMeta.group || scope.groupName;
        const fakeStu = {
          id: entryMeta.studentId,
          studentId: entryMeta.studentId,
          roll: entryMeta.roll,
          name: entryMeta.name,
          className: entryMeta.class,
          group: effectiveGroup,
        };
        if (!isStudentEligibleForExam(fakeStu, selectedExamSession, targetClassObj)) {
          showAlert(
            `Group "${effectiveGroup}" does not match this examination's assigned group "${scope.displayLabel}".`,
            'Group Mismatch',
            'warning'
          );
          return;
        }
        const classStudents = Array.isArray(targetClassObj?.students) ? targetClassObj.students : [];
        const matchedExisting = findMatchingStudent(
          { studentId: entryMeta.studentId, roll: entryMeta.roll, name: entryMeta.name },
          classStudents
        );
        if (matchedExisting && !isStudentEligibleForExam(matchedExisting, selectedExamSession, targetClassObj)) {
          showAlert(
            `Student "${matchedExisting.name}" (Roll #${matchedExisting.roll}) belongs to "${extractGroupLabel(matchedExisting.group || matchedExisting.section) || 'another group'}", not "${scope.displayLabel}".`,
            'Ineligible Student',
            'warning'
          );
          return;
        }
      }
    }

    // A row is valid when it has a subject and at least a CQ mark (or legacy marks)
    const validRows = entryRows.filter(row =>
      row.subject.trim() && (String(row.cqMarks ?? '').trim() !== '' || String(row.marks ?? '').trim() !== '')
    );
    if (validRows.length === 0) {
      return;
    }

    if (editingResultKey) {
      const row = validRows[0];
      // Resolve rule for this subject from the exam session
      const results = (editingResultSource === 'firestore' ? firestoreResults : enteredResults).filter(isResultInAllowedClass);
      const originalResult = results.find(r => r.key === editingResultKey);
      const examIdToSave = originalResult?.examId || selectedExamSession?.examId || selectedExamSession?.id || selectedExamSession?.key || 'current';
      const examObj = examSessions.find(e => (e.examId || e.id || e.key) === examIdToSave) || selectedExamSession;
      const rule = examObj?.subjectRules?.[row.subject] || { totalMarks: 100, passMarks: 33 };
      const resolved = resolveRuleTotals(rule);

      let cqMarks, mcqMarks, marks;
      if (resolved.hasCqMcq) {
        cqMarks = toCleanDecimalNumber(row.cqMarks ?? 0, 0);
        mcqMarks = resolved.hasMcq ? toCleanDecimalNumber(row.mcqMarks ?? 0, 0) : 0;
        marks = addDecimals(cqMarks, mcqMarks);
      } else {
        // Legacy: cqMarks holds the single combined mark
        marks = toCleanDecimalNumber(row.cqMarks ?? row.marks, NaN);
        if (Number.isNaN(marks)) return;
        cqMarks = marks;
        mcqMarks = 0;
      }

      const gradeInfo = getDynamicGradeInfoWithComponents(cqMarks, mcqMarks, rule);
      const updatedResult = {
        class: entryMeta.class,
        roll: entryMeta.roll,
        name: entryMeta.name,
        studentName: entryMeta.name,
        fatherName: entryMeta.fatherName || 'N/A',
        motherName: entryMeta.motherName || 'N/A',
        studentId: entryMeta.studentId || 'N/A',
        group: entryMeta.group || 'N/A',
        section: entryMeta.group || 'N/A',
        profilePic: entryMeta.profilePic || '',
        subject: row.subject,
        marks,
        cqMarks,
        mcqMarks,
        status: gradeInfo.status,
        grade: gradeInfo.grade,
        gradePoint: gradeInfo.gradePoint,
        remarks: gradeInfo.remarks,
        examId: examIdToSave,
      };

      await saveResultEntry({ ...updatedResult, schoolId: activeSchoolId, key: editingResultKey }, activeSchoolId);
      setEnteredResults(prev => prev.map(result => result.key === editingResultKey ? {
        ...result,
        ...updatedResult,
      } : result));
    } else {
      const examIdToSave = selectedExamSession?.examId || selectedExamSession?.id || selectedExamSession?.key || 'current';
      const cleanStudentId = String(entryMeta.studentId || entryMeta.roll || entryMeta.name || 'stu')
        .trim()
        .toLowerCase()
        .replace(/[^\w\s\u0980-\u09FF-]/g, '')
        .replace(/[\s_]+/g, '-');
      const newRows = validRows.map(row => {
        const rule = selectedExamSession?.subjectRules?.[row.subject] || { totalMarks: 100, passMarks: 33 };
        const resolved = resolveRuleTotals(rule);

        let cqMarks, mcqMarks, marks;
        if (resolved.hasCqMcq) {
          cqMarks = toCleanDecimalNumber(row.cqMarks ?? 0, 0);
          mcqMarks = resolved.hasMcq ? toCleanDecimalNumber(row.mcqMarks ?? 0, 0) : 0;
          marks = addDecimals(cqMarks, mcqMarks);
        } else {
          marks = toCleanDecimalNumber(row.cqMarks ?? row.marks, 0);
          cqMarks = marks;
          mcqMarks = 0;
        }

        const gradeInfo = getDynamicGradeInfoWithComponents(cqMarks, mcqMarks, rule);
        const resultKey = `${cleanStudentId}-${examIdToSave}-${row.subject}`.toLowerCase().replace(/[^\w\s\u0980-\u09FF-]/g, '').replace(/[\s_]+/g, '-').replace(/-+/g, '-');
        const effectiveEntryGroup = selectedExamGroupScope.isGroupScoped
          ? selectedExamGroupScope.groupName
          : (entryMeta.group || 'N/A');
        const effectiveEntryGroupId = selectedExamGroupScope.isGroupScoped
          ? selectedExamGroupScope.groupId
          : (resolveClassGroupEntry(selectedClassData, effectiveEntryGroup).id || '');

        return {
          class: entryMeta.class,
          roll: entryMeta.roll,
          name: entryMeta.name,
          studentName: entryMeta.name,
          fatherName: entryMeta.fatherName || 'N/A',
          motherName: entryMeta.motherName || 'N/A',
          studentId: cleanStudentId,
          group: effectiveEntryGroup,
          section: effectiveEntryGroup,
          ...(effectiveEntryGroupId ? { groupId: effectiveEntryGroupId } : {}),
          profilePic: entryMeta.profilePic || '',
          subject: row.subject,
          marks,
          cqMarks,
          mcqMarks,
          status: gradeInfo.status,
          grade: gradeInfo.grade,
          gradePoint: gradeInfo.gradePoint,
          remarks: gradeInfo.remarks,
          examId: examIdToSave,
          schoolId: activeSchoolId,
          key: resultKey,
        };
      });

      await Promise.all(newRows.map(({ key, ...result }) => saveResultEntry({ ...result, schoolId: activeSchoolId, key }, activeSchoolId)));
      const allUpdatedResults = [...(enteredResults || []), ...(firestoreResults || []), ...newRows];
      saveTeacherPanelData({ storedResults: allUpdatedResults }, activeSchoolId).catch(() => { });
    }

    showAlert('Result saved and verified successfully.', 'Result Saved', 'success');
    resetEntryForm();
    setShowEntryForm(false);
    setEditingResultKey(null);
    setEditingResultSource(null);
    setSelectedStudentKey(null);
  };

  // Get unique classes and prepare sorted data
  const uniqueClasses = useMemo(() => {
    const classNames = (classes || []).map(cls => cls.className).filter(Boolean);
    return [...new Set(classNames)].sort();
  }, [classes]);

  // Helper to check if an exam has been deleted
  const isExamDeleted = useCallback((examId, targetClass, examName) => {
    if (!deletedExamKeys || deletedExamKeys.length === 0) return false;
    const cleanId = String(examId || '').trim();
    const cleanClass = String(targetClass || '').trim();
    const cleanName = String(examName || '').trim();

    const existsInActiveExamSessions = Array.isArray(examSessions) && examSessions.some((e) => {
      const eId = String(e?.examId || e?.id || e?.key || '').trim();
      return eId && eId === cleanId && e?.status !== 'deleted';
    });
    if (existsInActiveExamSessions) return false;

    return (
      (cleanId && deletedExamKeys.includes(cleanId)) ||
      (cleanId && cleanClass && deletedExamKeys.includes(`${cleanId}::${cleanClass}`)) ||
      (cleanName && cleanClass && deletedExamKeys.includes(`${cleanName}::${cleanClass}`))
    );
  }, [deletedExamKeys, examSessions]);

  const allResults = useMemo(() => {
    const map = new Map();
    [...(enteredResults || []), ...(firestoreResults || [])].forEach((r, idx) => {
      if (!r) return;
      const k = r.key || r.id || r.resultId || `${r.examId || 'current'}::${r.studentId || r.roll || idx}::${r.subject || idx}`;
      map.set(String(k), r);
    });
    return Array.from(map.values());
  }, [enteredResults, firestoreResults]);

  // Helper to filter results for an exam card (respecting class, examId, and group eligibility)
  const getEnrolledResultsForExamCard = useCallback((examOrId, targetClass) => {
    if (examOrId && typeof examOrId === 'object') {
      const eligible = getEligibleStudentsForExam(examOrId, safeClasses);
      return (allResults || []).filter((r) =>
        r && isResultInAllowedClass(r) && isResultEligibleForExam(r, examOrId, safeClasses, eligible)
      );
    }

    const targetClassClean = String(targetClass || '').trim().toLowerCase();
    return (allResults || []).filter((r) => {
      if (!r) return false;
      const rClassClean = String(r?.class || '').trim().toLowerCase();
      const rExamClean = String(r?.examId || r?.term || 'current').trim().toLowerCase();
      const targetExamClean = String(examOrId || 'current').trim().toLowerCase();
      return rClassClean === targetClassClean && rExamClean === targetExamClean && isResultInAllowedClass(r);
    });
  }, [allResults, isResultInAllowedClass, safeClasses]);

  // Helper to resolve exams with results
  const uniqueExamIdsInResults = useMemo(() => {
    const ids = new Set();
    allResults.forEach((r) => {
      if (r) ids.add(r.examId || 'current');
    });
    return [...ids];
  }, [allResults]);

  const examsWithResults = useMemo(() => {
    const list = [];

    // 1. Add all configured exam sessions from database
    if (Array.isArray(examSessions)) {
      examSessions.forEach((e) => {
        const examId = e?.examId || e?.id || e?.key;
        if (e && examId) {
          if (!isExamDeleted(examId, e.targetClass, e.name)) {
            list.push({
              ...e,
              examId,
              branchKey: e.branchKey || getBranchKeyByClass(e.targetClass || e),
            });
          }
        }
      });
    }

    // 2. Add legacy exam sessions only if they have results for enrolled students
    if (Array.isArray(uniqueExamIdsInResults)) {
      uniqueExamIdsInResults.forEach((examId) => {
        const matchingResults = allResults.filter(r => (r.examId || 'current') === examId);
        const targetClasses = [...new Set(matchingResults.map(r => r.class).filter(Boolean))];

        targetClasses.forEach((cls) => {
          const name = examId === 'current' ? 'General Term (Legacy)' : examId;
          if (isExamDeleted(examId, cls, name)) return;
          if (list.some((e) => e.examId === examId && String(e.targetClass || '').trim().toLowerCase() === String(cls || '').trim().toLowerCase())) return;

          // Do not include legacy exams if no enrolled students have results in this class
          const enrolledResults = getEnrolledResultsForExamCard(examId, cls);
          if (enrolledResults.length === 0) return;

          list.push({
            examId: examId,
            name: name,
            targetClass: cls,
            branchKey: getBranchKeyByClass(cls),
            subjectRules: {},
            isLegacy: true,
          });
        });
      });
    }
    return list;
  }, [examSessions, uniqueExamIdsInResults, allResults, isExamDeleted, getEnrolledResultsForExamCard]);

  // Group results by student for the selected exam session (strictly scoped to eligible class & group)
  const studentResults = useMemo(() => {
    if (!selectedExamSession) return [];
    const grouped = {};
    let sequence = 0;

    const targetClassData = findClassForExam(selectedExamSession, safeClasses);
    const eligibleStudents = getEligibleStudentsForExam(selectedExamSession, safeClasses);
    const examClassName = selectedExamSession?.targetClass || targetClassData?.className || '';
    const isOptionalMode = Boolean(selectedExamSession?.optionalSnapshot?.optionalSubjectEnabled);

    const addStudent = (student, className) => {
      if (!student) return;
      const key = buildExamStudentRowKey(student, className);
      if (!grouped[key]) {
        sequence += 1;
        const resolvedGroup = resolveClassGroupEntry(targetClassData, student);
        grouped[key] = {
          key,
          class: className,
          roll: student?.roll || '00',
          name: student?.name || 'Student',
          fatherName: student?.fatherName || 'N/A',
          motherName: student?.motherName || 'N/A',
          studentId: student?.id || student?.studentId || 'N/A',
          group: resolvedGroup.name || extractGroupLabel(student?.group || student?.section) || 'N/A',
          ...(resolvedGroup.id || student?.groupId ? { groupId: resolvedGroup.id || student.groupId } : {}),
          profilePic: student?.profilePic || '',
          subjects: [],
          _resultOrder: sequence,
        };
      }
    };

    eligibleStudents.forEach((student) => addStudent(student, examClassName));

    const activeResults = allResults.filter(
      (r) =>
        r &&
        isResultInAllowedClass(r) &&
        isResultEligibleForExam(r, selectedExamSession, safeClasses, eligibleStudents) &&
        !isResultObsoleteOptionalForExam(r, selectedExamSession, optionalConfig, safeClasses, groupSubjectsDocs)
    );

    activeResults.forEach((result) => {
      if (!result) return;
      const resultName = result?.name || result?.studentName || 'Unknown Student';

      const matchingStudent = findMatchingStudent(result, eligibleStudents);
      const targetKey = matchingStudent
        ? buildExamStudentRowKey(matchingStudent, examClassName)
        : buildExamStudentRowKey(
            {
              id: result?.studentId,
              roll: result?.roll,
              name: resultName,
              group: result?.group || result?.section,
              groupId: result?.groupId,
            },
            result?.class || examClassName
          );

      const candidateStudentForOpt = matchingStudent || {
        id: result?.studentId,
        studentId: result?.studentId,
        roll: result?.roll,
        name: resultName,
      };
      if (isOptionalMode && !isStudentApplicableForSubject(selectedExamSession, candidateStudentForOpt, result?.subject)) {
        return;
      }

      if (!grouped[targetKey]) {
        sequence += 1;
        const resolvedResGroup = resolveClassGroupEntry(targetClassData, result);
        grouped[targetKey] = {
          key: targetKey,
          class: result?.class || examClassName,
          roll: result?.roll || '00',
          name: resultName,
          fatherName: result?.fatherName || 'N/A',
          motherName: result?.motherName || 'N/A',
          studentId: result?.studentId || 'N/A',
          group: resolvedResGroup.name || extractGroupLabel(result?.group || result?.section) || 'N/A',
          ...(resolvedResGroup.id || result?.groupId ? { groupId: resolvedResGroup.id || result.groupId } : {}),
          profilePic: result?.profilePic || '',
          subjects: [],
          _resultOrder: sequence,
        };
      }

      const rule = selectedExamSession?.subjectRules?.[result?.subject] || { totalMarks: 100, passMarks: 33 };
      const resolved = resolveRuleTotals(rule);

      const rawCq = result.cqMarks != null && result.cqMarks !== '' ? Number(result.cqMarks) : null;
      const rawMcq = result.mcqMarks != null && result.mcqMarks !== '' ? Number(result.mcqMarks) : null;
      const hasCqMcqData = rawCq != null && Number.isFinite(rawCq);

      const calculatedMarks = hasCqMcqData
        ? addDecimals(rawCq, rawMcq != null && Number.isFinite(rawMcq) ? rawMcq : 0)
        : toCleanDecimalNumber(result.marks ?? 0, 0);

      const gradeInfo = hasCqMcqData || resolved.hasCqMcq
        ? getDynamicGradeInfoWithComponents(
          hasCqMcqData ? rawCq : calculatedMarks,
          rawMcq ?? 0,
          rule
        )
        : getDynamicGradeInfo(calculatedMarks, resolved.totalMarks, resolved.passMarks);

      const subKeyNorm = String(result.subject || '').trim().toLowerCase();
      const existingSubIdx = grouped[targetKey].subjects.findIndex(
        (s) => String(s?.subject || '').trim().toLowerCase() === subKeyNorm
      );
      const subjectEntry = {
        subject: result.subject,
        marks: calculatedMarks,
        cqMarks: rawCq,
        mcqMarks: rawMcq,
        isAbsent: Boolean(result.isAbsent) || String(result.resultStatus || result.status || '').toLowerCase() === 'absent',
        resultStatus: result.resultStatus || (result.isAbsent ? 'Absent' : gradeInfo.status),
        status: gradeInfo.status,
        grade: gradeInfo.grade,
        gradePoint: gradeInfo.gradePoint,
        remarks: gradeInfo.remarks,
        componentStatus: gradeInfo.componentStatus ?? null,
        failReason: gradeInfo.failReason ?? null,
        resultKey: result.key || result.resultId || `${result.studentId}-${result.subject}`,
        resultSource: firestoreResults.some((item) => (item.key || item.resultId) === (result.key || result.resultId)) ? 'firestore' : 'local',
      };

      if (existingSubIdx >= 0) {
        grouped[targetKey].subjects[existingSubIdx] = subjectEntry;
      } else {
        grouped[targetKey].subjects.push(subjectEntry);
      }
    });

    return Object.values(grouped).map((student) => {
      const classObj = (safeClasses || []).find((c) => c && c.className === student.class) || targetClassData;
      return {
        ...student,
        subjects: sortSubjectsByOrder(student.subjects || [], {
          classData: classObj,
          groupName: student.group,
          examSession: selectedExamSession,
          groupSubjectsDocs,
        }),
      };
    });
  }, [safeClasses, allResults, firestoreResults, selectedExamSession, isResultInAllowedClass, optionalConfig, groupSubjectsDocs]);

  // Filter based on search criteria
  const subjectOptions = useMemo(() => {
    const subjects = new Set();
    studentResults.forEach((student) => {
      (student.subjects || []).forEach((subject) => {
        if (subject?.subject) subjects.add(subject.subject);
      });
    });
    const classObj = (classes || []).find((c) => c && c.className === (searchClass || selectedExamSession?.targetClass));
    return sortSubjectsByOrder([...subjects], {
      classData: classObj,
      groupName: searchGroup || selectedExamSession?.targetGroup,
      examSession: selectedExamSession,
      groupSubjectsDocs,
    });
  }, [studentResults, classes, searchClass, searchGroup, selectedExamSession, groupSubjectsDocs]);

  const filteredResults = useMemo(() => {
    const hasClassFilter = Boolean(searchClass);
    const hasGroupFilter = Boolean(searchGroup);

    return studentResults.filter(student => {
      const classMatch = !hasClassFilter || student.class.toLowerCase() === searchClass.toLowerCase();
      const rollMatch = !searchRoll || student.roll === searchRoll;
      const groupMatch = !hasGroupFilter || isStudentInGroup(student, searchGroup, searchClassObj);
      const subjectMatch = !searchSubject || (student.subjects || []).some((subject) => subject?.subject?.toLowerCase().includes(searchSubject.toLowerCase()));
      return classMatch && rollMatch && groupMatch && subjectMatch;
    });
  }, [studentResults, searchClass, searchRoll, searchGroup, searchSubject, searchClassObj]);

  const calculateAverageMarks = (subjects = []) => {
    const marks = (subjects || [])
      .map((subject) => Number(subject?.marks))
      .filter((value) => Number.isFinite(value));

    if (marks.length === 0) return 0;
    return divideDecimals(sumDecimals(marks), marks.length, 2);
  };

  const calculateAverageGpa = (subjects = []) => {
    const rules = selectedExamSession?.subjectRules || {};
    let hasSubjectFail = false;
    const gradePoints = (subjects || [])
      .map((subject) => {
        const rule = rules[subject.subject] || { totalMarks: 100, passMarks: 33 };
        const resolved = resolveRuleTotals(rule);
        const hasCqMcqData = subject.cqMarks != null && Number.isFinite(Number(subject.cqMarks));
        const gradeInfo = hasCqMcqData || resolved.hasCqMcq
          ? getDynamicGradeInfoWithComponents(
            hasCqMcqData ? subject.cqMarks : subject.marks,
            subject.mcqMarks ?? 0,
            rule
          )
          : getDynamicGradeInfo(subject.marks, resolved.totalMarks, resolved.passMarks);

        if (subject.status === 'Fail' || subject.grade === 'F' || gradeInfo.grade === 'F' || gradeInfo.status === 'Fail') {
          hasSubjectFail = true;
        }
        return gradeInfo.gradePoint;
      });

    if (hasSubjectFail) return 0.00;
    if (gradePoints.length === 0) return 0;
    return Math.round((gradePoints.reduce((sum, value) => sum + value, 0) / gradePoints.length) * 100) / 100;
  };

  const getProficiencyFromPercentage = (percentage) => getBangladeshGradeInfo(percentage).remarks;

  // Returns the expected subject list for a student based on validated exam config or class+group config
  const getExpectedSubjects = (student) => {
    const classData = (safeClasses || []).find((c) => c.className === student.class) || findClassForExam(selectedExamSession, safeClasses);
    const studentGroup = String(student.group || '').trim();
    const sortCtx = {
      classData,
      groupName: studentGroup,
      examSession: selectedExamSession,
      groupSubjectsDocs,
    };

    if (selectedExamSession) {
      const reconciled = sanitizeExamAgainstOptionalConfig(
        sanitizeExamAgainstClassSubjects(selectedExamSession, safeClasses),
        optionalConfig,
        safeClasses,
        groupSubjectsDocs,
        student.subjects || []
      ).exam;

      if (reconciled?.optionalSnapshot?.optionalSubjectEnabled) {
        const snap = reconciled.optionalSnapshot;
        const compulsory = (snap.compulsorySubjects || []).map((s) => String(s || '').trim()).filter(Boolean);
        const applicableOptional = (snap.optionalSubjects || [])
          .map((o) => String(o.subjectName || '').trim())
          .filter((subName) => subName && isStudentApplicableForSubject(reconciled, student, subName));
        return sortSubjectsByOrder(Array.from(new Set([...compulsory, ...applicableOptional])), sortCtx);
      }

      if (reconciled?.subjectRules && Object.keys(reconciled.subjectRules).length > 0) {
        return sortSubjectsByOrder(
          Object.keys(reconciled.subjectRules).map((sub) => String(sub || '').trim()).filter(Boolean),
          sortCtx
        );
      }
    }

    const expected = getValidClassGroupSubjects(
      classData,
      studentGroup || 'All',
      groupSubjectsDocs,
      { classes: safeClasses }
    );
    return sortSubjectsByOrder(expected, sortCtx);
  };

  // A student's result is complete only when ALL expected subjects have been entered
  const isResultComplete = (student) => {
    const expected = getExpectedSubjects(student);
    if (expected.length === 0) return student.subjects.length > 0;
    const enteredSubjectNames = new Set(
      (student.subjects || []).map((s) => String(s.subject || '').trim().toLowerCase())
    );
    return expected.every((sub) => enteredSubjectNames.has(sub.toLowerCase()));
  };

  const calculateResultSummary = (subjects = [], complete = true, studentObj = null) => {
    const snap = selectedExamSession?.optionalSnapshot;
    if (snap?.optionalSubjectEnabled) {
      const rules = selectedExamSession?.subjectRules || {};
      const optDefsByName = new Map(
        (snap.optionalSubjects || []).map((o) => [String(o.subjectName || '').trim().toLowerCase(), o])
      );
      const enteredMap = new Map(
        (subjects || []).map((s) => [String(s.subject || '').trim().toLowerCase(), s])
      );
      const expectedList = studentObj
        ? getExpectedSubjects(studentObj)
        : Array.from(new Set([...(snap.compulsorySubjects || []), ...(snap.optionalSubjects || []).map((o) => o.subjectName)]));

      const engineInputs = expectedList.map((subName) => {
        const key = String(subName || '').trim().toLowerCase();
        const optDef = optDefsByName.get(key);
        const isOptional = Boolean(optDef);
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
            subjectType: isOptional ? 'optional' : 'compulsory',
            resultStatus: 'Pending',
            marks: null,
            fullMarks: resolved.totalMarks,
            passMarks: resolved.passMarks,
            credit: optDef?.credit ?? 1,
            weight: optDef?.weight ?? 1,
          };
        }

        const isAbsent = Boolean(entered.isAbsent) || String(entered.status || entered.resultStatus || '').toLowerCase() === 'absent';
        return {
          subject: subName,
          subjectType: isOptional ? 'optional' : 'compulsory',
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
        totalMarks: calc.totalMarks,
        maxMarks: calc.maxMarks,
        percentage: calc.percentage,
        average: calc.includedSubjects.length > 0 ? Math.round((calc.totalMarks / calc.includedSubjects.length) * 10) / 10 : 0,
        averageGrade: calc.finalGrade,
        gradePoint: calc.finalGpa,
        baseGpa: calc.baseGpa,
        optionalBonus: calc.optionalBonus,
        proficiency: calc.status === 'Pending' ? 'Result Pending' : (calc.status === 'Fail' ? 'Fail' : (snap.calculationSnapshot?.name || 'Pass')),
        status: calc.status,
        isOptionalMode: true,
        compulsorySubjects: calc.compulsorySubjects,
        optionalSubjects: calc.optionalSubjects,
      };
    }

    const rules = selectedExamSession?.subjectRules || {};
    let totalMarksObtained = 0;
    let maxConfiguredMarks = 0;
    let totalGradePoint = 0;
    let hasSubjectFail = false;

    // Resolve expected subject list for accurate total max marks calculation
    const expectedSubjectsList = studentObj ? getExpectedSubjects(studentObj) : (selectedExamSession?.subjectRules ? Object.keys(selectedExamSession.subjectRules) : []);
    const countedSubjectKeys = new Set();

    if (expectedSubjectsList.length > 0) {
      expectedSubjectsList.forEach((subName) => {
        const key = String(subName).trim().toLowerCase();
        countedSubjectKeys.add(key);
        const rule = rules[subName] || { totalMarks: 100, passMarks: 33 };
        const resolved = resolveRuleTotals(rule);
        maxConfiguredMarks += resolved.totalMarks;
      });
    }

    subjects.forEach((sub) => {
      const key = String(sub.subject || '').trim().toLowerCase();
      const rule = rules[sub.subject] || { totalMarks: 100, passMarks: 33 };
      const resolved = resolveRuleTotals(rule);
      const marks = Number(sub.marks);
      if (Number.isFinite(marks)) {
        totalMarksObtained = addDecimals(totalMarksObtained, marks);
      }
      if (!countedSubjectKeys.has(key)) {
        countedSubjectKeys.add(key);
        maxConfiguredMarks += resolved.totalMarks;
      }

      // Re-compute with components if the subject has them
      const hasCqMcq = sub.cqMarks != null && Number.isFinite(Number(sub.cqMarks));
      const gradeInfo = hasCqMcq
        ? getDynamicGradeInfoWithComponents(sub.cqMarks, sub.mcqMarks ?? 0, rule)
        : getDynamicGradeInfo(marks, resolved.totalMarks, resolved.passMarks);

      if (gradeInfo.grade === 'F' || gradeInfo.status === 'Fail') {
        hasSubjectFail = true;
      }
      totalGradePoint += gradeInfo.gradePoint;
    });

    if (!complete || subjects.length === 0) {
      const percentage = maxConfiguredMarks > 0 ? (totalMarksObtained / maxConfiguredMarks) * 100 : 0;
      return {
        totalMarks: totalMarksObtained,
        maxMarks: maxConfiguredMarks,
        percentage: Math.round(percentage * 10) / 10,
        average: subjects.length > 0 ? Math.round((totalMarksObtained / subjects.length) * 10) / 10 : 0,
        averageGrade: 'Pending',
        gradePoint: 0.00,
        proficiency: 'Result Pending',
        status: 'Pending',
      };
    }

    const averageGpa = subjects.length > 0 ? totalGradePoint / subjects.length : 0;
    const percentage = maxConfiguredMarks > 0 ? (totalMarksObtained / maxConfiguredMarks) * 100 : 0;
    const averagePercentage = Math.round(percentage * 10) / 10;

    const gradeInfo = getBangladeshGradeInfo(averagePercentage);

    return {
      totalMarks: totalMarksObtained,
      maxMarks: maxConfiguredMarks,
      percentage: averagePercentage,
      average: subjects.length > 0 ? Math.round((totalMarksObtained / subjects.length) * 10) / 10 : 0,
      averageGrade: hasSubjectFail ? 'F' : gradeInfo.grade,
      gradePoint: hasSubjectFail ? 0.00 : Math.round(averageGpa * 100) / 100,
      proficiency: hasSubjectFail ? 'Fail' : gradeInfo.remarks,
      status: hasSubjectFail ? 'Fail' : 'Pass',
    };
  };

  const rankedFilteredResults = useMemo(() => {
    const withFlags = filteredResults.map((student) => {
      const complete = isResultComplete(student);
      const summary = calculateResultSummary(student.subjects, complete, student);
      return {
        ...student,
        averageMarks: complete ? calculateAverageMarks(student.subjects) : 0,
        averageGpa: complete ? (summary.isOptionalMode ? summary.gradePoint : calculateAverageGpa(student.subjects)) : 0,
        baseGpa: summary.baseGpa ?? null,
        optionalBonus: summary.optionalBonus ?? null,
        isComplete: complete,
        status: summary.status,
      };
    });

    // Split student records into two distinct arrays: passedStudents and failedOrIncompleteStudents
    const passedStudents = withFlags.filter((s) => s.isComplete && s.status === 'Pass');
    const failedOrIncompleteStudents = withFlags.filter((s) => !s.isComplete || s.status === 'Fail');

    // Sort ONLY the passedStudents array down in descending order based on their cumulative average marks or GPA scores.
    passedStudents.sort((a, b) => {
      if (b.averageMarks !== a.averageMarks) return b.averageMarks - a.averageMarks;
      if ((a._resultOrder || 0) !== (b._resultOrder || 0)) return (a._resultOrder || 0) - (b._resultOrder || 0);
      return a.name.localeCompare(b.name);
    });

    const ranked = passedStudents.map((student, index) => ({ ...student, position: index + 1 }));
    const unranked = failedOrIncompleteStudents.map((student) => ({ ...student, position: null }));

    return [...ranked, ...unranked];
  }, [filteredResults, classes, selectedExamSession, groupSubjectsDocs, t]);

  const overviewRows = useMemo(() => {
    return rankedFilteredResults.map((student) => {
      const subjectMap = {};
      (student.subjects || []).forEach((subject) => {
        subjectMap[subject.subject] = subject;
      });

      return {
        ...student,
        subjectMap,
        selectableSubjects: student.subjects || [],
      };
    });
  }, [rankedFilteredResults, t]);

  const visibleSubjectColumns = useMemo(() => {
    const subjectsSet = new Set();
    const examResultsFlat = (rankedFilteredResults || []).flatMap((student) =>
      (student.subjects || []).map((subObj) => ({ ...subObj, subject: subObj?.subject }))
    );
    const reconciledExam = selectedExamSession
      ? sanitizeExamAgainstOptionalConfig(
          sanitizeExamAgainstClassSubjects(selectedExamSession, safeClasses),
          optionalConfig,
          safeClasses,
          groupSubjectsDocs,
          examResultsFlat
        ).exam
      : null;

    // 1. If reconciled exam has configured subjectRules, prioritize those exact validated subjects
    if (reconciledExam?.subjectRules && Object.keys(reconciledExam.subjectRules).length > 0) {
      Object.entries(reconciledExam.subjectRules).forEach(([sub, rule]) => {
        if (sub && rule?.included !== false && (!searchSubject || sub.toLowerCase().includes(searchSubject.toLowerCase()))) {
          subjectsSet.add(sub);
        }
      });
    }

    // 2. Add any subjects that already have results recorded in this specific exam session
    (rankedFilteredResults || []).forEach((student) => {
      (student.subjects || []).forEach((subObj) => {
        const subName = subObj?.subject;
        if (!subName) return;
        if (isResultObsoleteOptionalForExam(subObj, reconciledExam || selectedExamSession, optionalConfig, safeClasses, groupSubjectsDocs)) return;
        if (!searchSubject || subName.toLowerCase().includes(searchSubject.toLowerCase())) {
          subjectsSet.add(subName);
        }
      });
    });

    // 3. Fallback ONLY if selectedExamSession has NO subjectRules configured and NO results entered yet
    if (subjectsSet.size === 0 && (reconciledExam || selectedExamSession)?.targetClass) {
      const targetEx = reconciledExam || selectedExamSession;
      const classObj = findClassForExam(targetEx, safeClasses);
      const scope = getExamGroupScope(targetEx, classObj);
      const validFallbackSubs = getValidClassGroupSubjects(
        classObj,
        scope.isGroupScoped ? scope.groupName : 'All',
        groupSubjectsDocs,
        { classes: safeClasses }
      );
      validFallbackSubs.forEach((s) => {
        if (s && (!searchSubject || s.toLowerCase().includes(searchSubject.toLowerCase()))) {
          subjectsSet.add(String(s).trim());
        }
      });
    }

    const targetClassName = searchClass || selectedExamSession?.targetClass || rankedFilteredResults?.[0]?.class || '';
    const targetClassObj = (safeClasses || []).find((c) => c && c.className === targetClassName);
    const targetGroupName = searchGroup || selectedExamSession?.targetGroup || rankedFilteredResults?.[0]?.group || '';
    return sortSubjectsByOrder([...subjectsSet].filter(Boolean), {
      classData: targetClassObj,
      groupName: targetGroupName,
      examSession: reconciledExam || selectedExamSession,
      groupSubjectsDocs,
    });
  }, [selectedExamSession, classes, safeClasses, rankedFilteredResults, searchSubject, searchClass, searchGroup, optionalConfig, groupSubjectsDocs]);

  const handleReset = () => {
    setSearchClass(selectedExamSession?.targetClass || '');
    setSearchRoll('');
    setSearchGroup(selectedExamGroupScope.isGroupScoped ? selectedExamGroupScope.groupName : '');
    setSearchSubject('');
    setSelectedStudentKey(null);
  };

  const computeMarksheetZoom = () => {
    // Usable printable height safety limit for A4 portrait (@ 96 DPI: 287mm = ~1085px)
    const TARGET_H = 1085;

    const el = document.querySelector('.transcript-container');
    if (!el) return 1.0;

    const wasTranscriptMode = document.body.classList.contains('print-mode-transcript');
    document.body.classList.add('print-mode-transcript');

    // Force layout measurement at standard desktop print width
    const prevWidth = el.style.width;
    const prevZoom = el.style.zoom;

    el.style.width = '764px';
    el.style.zoom = '1';

    const measuredH = el.scrollHeight || 900;

    el.style.width = prevWidth;
    el.style.zoom = prevZoom;

    if (!wasTranscriptMode) {
      document.body.classList.remove('print-mode-transcript');
    }

    if (measuredH <= TARGET_H) {
      return 1.0;
    }

    const calculatedZoom = TARGET_H / measuredH;
    return Math.max(0.60, Math.min(1.0, calculatedZoom));
  };

  const _triggerMarksheetPrint = async () => {
    await ensureBengaliFontsLoaded();
    document.body.classList.remove('print-mode-tabulation');
    document.body.classList.add('print-mode-transcript');

    const buildStyleContent = () => [
      '@media print {',
      '  @page { size: A4 portrait !important; margin: 2mm !important; }',
      '  @page portrait-page { size: A4 portrait !important; margin: 2mm !important; }',
      '  html, body {',
      '    width: 100% !important;',
      '    min-width: 100% !important;',
      '    max-width: 100% !important;',
      '    margin: 0 !important;',
      '    padding: 0 !important;',
      '    background: #ffffff !important;',
      '    overflow: visible !important;',
      '  }',
      '  body.print-mode-transcript,',
      '  body.print-mode-transcript #root,',
      '  body.print-mode-transcript .single-marksheet-page-view,',
      '  body.print-mode-transcript .single-marksheet-content-container,',
      '  body.print-mode-transcript .mark-sheet-print-area-wrapper,',
      '  body.print-mode-transcript .print-wrapper-root,',
      '  body.print-mode-transcript .print-container,',
      '  body.print-mode-transcript .print-single-page,',
      '  body.print-mode-transcript [data-print-container="true"] {',
      '    page: portrait-page !important;',
      '    position: static !important;',
      '    top: auto !important;',
      '    left: auto !important;',
      '    right: auto !important;',
      '    bottom: auto !important;',
      '    display: block !important;',
      '    width: 100% !important;',
      '    min-width: 100% !important;',
      '    max-width: 100% !important;',
      '    height: auto !important;',
      '    min-height: 0 !important;',
      '    max-height: none !important;',
      '    zoom: 1 !important;',
      '    margin: 0 !important;',
      '    padding: 0 !important;',
      '    background: #ffffff !important;',
      '    box-shadow: none !important;',
      '    border: none !important;',
      '    transform: none !important;',
      '    overflow: visible !important;',
      '    z-index: auto !important;',
      '  }',
      '  body.print-mode-transcript .single-marksheet-content-container > div {',
      '    width: 100% !important;',
      '    max-width: 100% !important;',
      '  }',
      '  body.print-mode-transcript .mark-sheet-no-print,',
      '  body.print-mode-transcript .mark-sheet-actions,',
      '  body.print-mode-transcript .mark-sheet-screen-only,',
      '  body.print-mode-transcript .print-trigger-bar {',
      '    display: none !important;',
      '    visibility: hidden !important;',
      '    height: 0 !important;',
      '  }',
      '  body.print-mode-transcript .mark-sheet-screen-hidden {',
      '    display: block !important;',
      '    visibility: visible !important;',
      '    width: 100% !important;',
      '    min-width: 100% !important;',
      '    max-width: 100% !important;',
      '    margin: 0 !important;',
      '  }',
      '  .mark-sheet-print-area-wrapper {',
      '    display: block !important;',
      '    width: 100% !important;',
      '    min-width: 100% !important;',
      '    max-width: 100% !important;',
      '    margin: 0 !important;',
      '    padding: 0 !important;',
      '    box-sizing: border-box !important;',
      '  }',
      '  body.print-mode-transcript .transcript-container {',
      '    zoom: 1.0 !important;',
      '    transform: none !important;',
      '    -webkit-transform: none !important;',
      '    width: 100% !important;',
      '    min-width: 100% !important;',
      '    max-width: 100% !important;',
      '    min-height: 291mm !important;',
      '    height: 291mm !important;',
      '    max-height: 291mm !important;',
      '    padding: 18px 24px !important;',
      '    box-sizing: border-box !important;',
      '    margin: 0 auto !important;',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    border: 4px double #1e3a8a !important;',
      '    outline: 2px solid #b91c1c !important;',
      '    outline-offset: -7px !important;',
      '    box-shadow: none !important;',
      '    border-radius: 14px !important;',
      '    background-color: #FFF2F2 !important;',
      '    background: #FFF2F2 !important;',
      '    -webkit-print-color-adjust: exact !important;',
      '    print-color-adjust: exact !important;',
      '    overflow: visible !important;',
      '    page-break-inside: avoid !important;',
      '    break-inside: avoid !important;',
      '  }',
      '  body.print-mode-transcript .transcript-content-body {',
      '    flex: 1 1 auto !important;',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    justify-content: space-between !important;',
      '  }',
      '  body.print-mode-transcript .transcript-info-label {',
      '    font-size: 11.5px !important;',
      '    color: #1e3a8a !important;',
      '    font-weight: 700 !important;',
      '    font-family: "Times New Roman", Georgia, "Noto Serif Bengali", serif !important;',
      '    white-space: nowrap !important;',
      '  }',
      '  body.print-mode-transcript .transcript-info-value {',
      '    font-size: 13px !important;',
      '    color: #0f172a !important;',
      '    font-weight: 800 !important;',
      '    font-family: "Times New Roman", Georgia, "Noto Serif Bengali", serif !important;',
      '    text-align: right !important;',
      '  }',
      '  body.print-mode-transcript .transcript-grading-box {',
      '    width: 190px !important;',
      '    max-width: 190px !important;',
      '    margin: 0 !important;',
      '    order: 2 !important;',
      '  }',
      '  body.print-mode-transcript .transcript-photo-box {',
      '    margin: 0 !important;',
      '    order: 3 !important;',
      '  }',
      '  body.print-mode-transcript .transcript-performance-table {',
      '    width: 100% !important;',
      '    max-width: 100% !important;',
      '    margin: 0 !important;',
      '    table-layout: fixed !important;',
      '  }',
      '  body.print-mode-transcript .transcript-performance-table th {',
      '    background: #1e3a8a !important;',
      '    color: #ffffff !important;',
      '    font-weight: 800 !important;',
      '    font-family: "Times New Roman", Georgia, "Noto Serif Bengali", serif !important;',
      '    padding: 6px 10px !important;',
      '  }',
      '  body.print-mode-transcript .transcript-performance-table td {',
      '    padding: 4.5px 10px !important;',
      '  }',
      '  body.print-mode-transcript .transcript-performance-table th:first-child,',
      '  body.print-mode-transcript .transcript-performance-table td:first-child {',
      '    padding-left: 14px !important;',
      '  }',
      '  body.print-mode-transcript .transcript-performance-table th,',
      '  body.print-mode-transcript .transcript-performance-table td {',
      '    word-break: break-word !important;',
      '    overflow-wrap: break-word !important;',
      '    white-space: normal !important;',
      '    box-sizing: border-box !important;',
      '  }',
      '  body.print-mode-transcript .transcript-table-container {',
      '    overflow: hidden !important;',
      '    width: 100% !important;',
      '    max-width: 100% !important;',
      '    box-sizing: border-box !important;',
      '  }',
      '  body.print-mode-transcript .transcript-summary-grid {',
      '    display: grid !important;',
      '    grid-template-columns: repeat(5, 1fr) !important;',
      '    background: #ffffff !important;',
      '    width: 100% !important;',
      '  }',
      '  body.print-mode-transcript .transcript-summary-cell {',
      '    border-right: 1px solid #cbd5e1 !important;',
      '    background: #ffffff !important;',
      '  }',
      '  body.print-mode-transcript .transcript-summary-cell:last-child {',
      '    border-right: none !important;',
      '    grid-column: auto !important;',
      '  }',
      '  body.print-mode-transcript .bengali-serif-safe {',
      '    font-family: "Noto Serif Bengali", "Times New Roman", Georgia, serif !important;',
      '    letter-spacing: normal !important;',
      '    word-spacing: normal !important;',
      '    text-transform: none !important;',
      '    font-synthesis: none !important;',
      '    line-height: 1.35 !important;',
      '  }',
      '  body.print-mode-transcript .transcript-school-name.bengali-serif-safe {',
      '    font-weight: 800 !important;',
      '  }',
      '  body.print-mode-transcript .transcript-summary-label {',
      '    font-size: 9px !important;',
      '    color: #1e3a8a !important;',
      '    font-weight: 700 !important;',
      '    font-family: "Times New Roman", Georgia, "Noto Serif Bengali", serif !important;',
      '  }',
      '  body.print-mode-transcript .transcript-summary-value {',
      '    font-size: 14px !important;',
      '    color: #0f172a !important;',
      '    font-weight: 800 !important;',
      '    font-family: "Times New Roman", Georgia, "Noto Serif Bengali", serif !important;',
      '  }',
      '}',
    ].join('\n');

    const styleEl = document.createElement('style');
    styleEl.id = 'marksheet-portrait-override';
    styleEl.textContent = buildStyleContent();
    document.head.appendChild(styleEl);

    const cleanup = () => {
      document.body.classList.remove('print-mode-transcript');
      const el = document.getElementById('marksheet-portrait-override');
      if (el) el.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  };

  const handlePrintMarkSheet = async () => {
    if (typeof window === 'undefined') return;
    const element = document.querySelector('.transcript-container');
    await ensureBengaliFontsLoaded();
    if (!element || containsBengali(element.textContent || '')) {
      await _triggerMarksheetPrint();
      return;
    }

    let printWin = null;
    try {
      printWin = window.open('about:blank', '_blank');
      if (printWin) {
        printWin.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>Official PDF Marksheet</title>
            <style>
              body { display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #1e293b; }
              .loader-box { text-align: center; padding: 24px 36px; background: #ffffff; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.08); border: 1px solid #e2e8f0; }
              .spinner { width: 36px; height: 36px; border: 3px solid #cbd5e1; border-top-color: #0284c7; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px; }
              @keyframes spin { to { transform: rotate(360deg); } }
            </style>
          </head>
          <body>
            <div class="loader-box">
              <div class="spinner"></div>
              <h3 style="margin: 0 0 6px; font-size: 17px; font-weight: 700; color: #0f172a;">Preparing High-Resolution PDF...</h3>
              <p style="margin: 0; font-size: 13px; color: #64748b;">Formatting 1-page A4 Bangladesh Board standard transcript.</p>
            </div>
          </body>
          </html>
        `);
      }
    } catch (_) {}

    try {
      setIsPrintingPdf(true);

      // Load html2pdf dynamically if needed
      if (!window.html2pdf) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
          script.onload = resolve;
          script.onerror = reject;
          document.body.appendChild(script);
        });
      }

      if (!window.html2pdf) {
        if (printWin) printWin.close();
        _triggerMarksheetPrint();
        setIsPrintingPdf(false);
        return;
      }

      const studentName = (selectedStudent?.name || 'Student').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_');
      const className = (selectedStudent?.class || 'Class').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_');
      const rollNo = (selectedStudent?.roll || '0').toString().trim();
      const filename = `${studentName}_Official_Marksheet_Class${className}_Roll${rollNo}.pdf`;

      // Save previous inline styles
      const prevZoom      = element.style.zoom;
      const prevWebkitZ   = element.style.WebkitZoom;
      const prevWidth     = element.style.width;
      const prevHeight    = element.style.height;
      const prevMaxHeight = element.style.maxHeight;
      const prevMinHeight = element.style.minHeight;
      const prevMargin    = element.style.margin;
      const prevBoxSizing = element.style.boxSizing;
      const prevOverflow  = element.style.overflow;

      // Force exact desktop PDF layout dimensions (exact same as download PDF Image 2)
      element.style.zoom      = '';
      element.style.WebkitZoom = '';
      element.style.width     = '794px';
      element.style.height    = '1118px';
      element.style.maxHeight = '1118px';
      element.style.minHeight = '1118px';
      element.style.margin    = '0 auto';
      element.style.boxSizing = 'border-box';
      element.style.overflow  = 'hidden';

      // Increased delay to allow full image, logo, and layout reflow (180ms)
      await new Promise(resolve => setTimeout(resolve, 180));

      const desktopOpt = {
        margin: 0,
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          logging: false,
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: { mode: ['avoid-all'] },
      };

      // Compile exact PDF Blob using html2pdf (same generator as download PDF)
      let pdfBlob = null;
      try {
        pdfBlob = await window.html2pdf().set(desktopOpt).from(element).output('blob');
      } catch (e1) {
        pdfBlob = await window.html2pdf().set(desktopOpt).from(element).outputPdf('blob');
      }

      const blobUrl = URL.createObjectURL(pdfBlob);

      // Restore inline element styles immediately after capturing canvas
      element.style.zoom      = prevZoom;
      element.style.WebkitZoom = prevWebkitZ;
      element.style.width     = prevWidth;
      element.style.height    = prevHeight;
      element.style.maxHeight = prevMaxHeight;
      element.style.minHeight = prevMinHeight;
      element.style.margin    = prevMargin;
      element.style.boxSizing = prevBoxSizing;
      element.style.overflow  = prevOverflow;

      if (printWin && !printWin.closed) {
        printWin.document.open();
        printWin.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>${studentName}_Official_Marksheet_PDF</title>
            <style>
              html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #525659; }
              iframe { width: 100%; height: 100%; border: none; }
            </style>
          </head>
          <body>
            <iframe id="pdfViewerFrame" src="${blobUrl}"></iframe>
            <script>
              window.onload = function() {
                var frame = document.getElementById('pdfViewerFrame');
                if (frame) {
                  setTimeout(function() {
                    try {
                      frame.contentWindow.focus();
                      frame.contentWindow.print();
                    } catch(e) {}
                  }, 400);
                }
              };
            </script>
          </body>
          </html>
        `);
        printWin.document.close();
      } else {
        window.open(blobUrl, '_blank');
      }

      setIsPrintingPdf(false);

      setTimeout(() => {
        try { URL.revokeObjectURL(blobUrl); } catch (_) {}
      }, 60000);

    } catch (err) {
      console.warn('html2pdf print error, falling back to window.print():', err);
      if (printWin) printWin.close();
      _triggerMarksheetPrint();
      setIsPrintingPdf(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (typeof window === 'undefined') return;
    const element = document.querySelector('.transcript-container');
    await ensureBengaliFontsLoaded();
    if (!element || containsBengali(element.textContent || '')) {
      await _triggerMarksheetPrint();
      return;
    }

    try {
      const studentName = (selectedStudent?.name || 'Student').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_');
      const className = (selectedStudent?.class || 'Class').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_');
      const rollNo = (selectedStudent?.roll || '0').toString().trim();
      const filename = `${studentName}_Official_Marksheet_Class${className}_Roll${rollNo}.pdf`;

      // Load html2pdf dynamically if needed
      if (!window.html2pdf) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
          script.onload = resolve;
          script.onerror = reject;
          document.body.appendChild(script);
        });
      }
      if (!window.html2pdf) return;

      const isMobile = window.innerWidth < 820;

      if (isMobile) {
        // ── MOBILE: Dedicated Mobile PDF Download capture ──
        const prevZoom = element.style.zoom;
        const prevWebkitZoom = element.style.WebkitZoom;
        const prevWidth = element.style.width;
        const prevHeight = element.style.height;
        const prevMaxHeight = element.style.maxHeight;
        const prevMinHeight = element.style.minHeight;
        const prevMargin = element.style.margin;
        const prevBoxSizing = element.style.boxSizing;
        const prevOverflow = element.style.overflow;

        element.style.zoom = '1';
        element.style.WebkitZoom = '1';
        element.style.width = '794px';
        element.style.height = '1118px';
        element.style.maxHeight = '1118px';
        element.style.minHeight = '1118px';
        element.style.margin = '0 auto';
        element.style.boxSizing = 'border-box';
        element.style.overflow = 'hidden';

        await new Promise(resolve => setTimeout(resolve, 50));

        const mobileOpt = {
          margin: 0,
          filename: filename,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            logging: false,
            scrollY: 0,
            scrollX: 0,
            windowWidth: 794,
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
          pagebreak: { mode: ['avoid-all'] },
        };

        await window.html2pdf().set(mobileOpt).from(element).save();

        element.style.zoom = prevZoom;
        element.style.WebkitZoom = prevWebkitZoom;
        element.style.width = prevWidth;
        element.style.height = prevHeight;
        element.style.maxHeight = prevMaxHeight;
        element.style.minHeight = prevMinHeight;
        element.style.margin = prevMargin;
        element.style.boxSizing = prevBoxSizing;
        element.style.overflow = prevOverflow;

      } else {
        // ── DESKTOP: Reset zoom + A4 width ──
        const prevZoom = element.style.zoom;
        const prevWebkitZ = element.style.WebkitZoom;
        const prevWidth = element.style.width;
        const prevHeight = element.style.height;
        const prevMaxHeight = element.style.maxHeight;
        const prevMinHeight = element.style.minHeight;
        const prevMargin = element.style.margin;
        const prevBoxSizing = element.style.boxSizing;
        const prevOverflow = element.style.overflow;

        element.style.zoom = '';
        element.style.WebkitZoom = '';
        element.style.width = '794px';
        element.style.height = '1118px';
        element.style.maxHeight = '1118px';
        element.style.minHeight = '1118px';
        element.style.margin = '0 auto';
        element.style.boxSizing = 'border-box';
        element.style.overflow = 'hidden';

        await new Promise(resolve => setTimeout(resolve, 50));

        const desktopOpt = {
          margin: 0,
          filename: filename,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            logging: false,
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
          pagebreak: { mode: ['avoid-all'] },
        };

        await window.html2pdf().set(desktopOpt).from(element).save();

        element.style.zoom      = prevZoom;
        element.style.WebkitZoom = prevWebkitZ;
        element.style.width     = prevWidth;
        element.style.height    = prevHeight;
        element.style.maxHeight = prevMaxHeight;
        element.style.minHeight = prevMinHeight;
        element.style.margin    = prevMargin;
        element.style.boxSizing = prevBoxSizing;
        element.style.overflow  = prevOverflow;
      }

    } catch (err) {
      console.warn('html2pdf download error:', err);
    }
  };

  /**
   * handlePrintTabulation
   * Hides all DOM siblings of the tabulation sheet's ancestor chain so only
   * the sheet is in layout — allows multi-page pagination with position:static.
   */
  const handlePrintTabulation = useCallback(async () => {
    if (typeof window === 'undefined') return;
    await ensureBengaliFontsLoaded();
    const sheet = tabulationRef.current;
    if (!sheet) { window.print(); return; }

    // Ensure all images (institution logo) inside tabulation sheet are fully loaded before printing
    const imgs = Array.from(sheet.querySelectorAll('img'));
    if (imgs.length > 0) {
      await Promise.race([
        Promise.all(
          imgs.map((img) =>
            img.complete && img.naturalWidth > 0
              ? Promise.resolve()
              : new Promise((resolve) => {
                  img.addEventListener('load', resolve, { once: true });
                  img.addEventListener('error', resolve, { once: true });
                })
          )
        ),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ]);
    }

    // Adjust colSpan on repeated header row to match ONLY visible print columns (ending at GPA)
    const repeatHeaderTh = sheet.querySelector('.print-header-repeat-row th');
    const prevColSpan = repeatHeaderTh ? repeatHeaderTh.getAttribute('colspan') : null;
    const headRow = sheet.querySelector('.tabulation-table-head-row');
    if (repeatHeaderTh && headRow) {
      const visibleHeadCols = Array.from(headRow.children).filter(
        (th) => !th.classList.contains('mark-sheet-no-print') && !th.classList.contains('tabulation-print-hide-after-gpa')
      ).length;
      if (visibleHeadCols > 0) {
        repeatHeaderTh.setAttribute('colspan', String(visibleHeadCols));
      }
    }

    // Hide .mark-sheet-no-print & .tabulation-print-hide-after-gpa <col> tracks
    const noPrintCols = Array.from(sheet.querySelectorAll('colgroup col.mark-sheet-no-print, colgroup col.tabulation-print-hide-after-gpa')).map((col) => ({
      col,
      display: col.style.display,
      width: col.style.width,
    }));
    noPrintCols.forEach(({ col }) => {
      col.style.display = 'none';
      col.style.width = '0px';
    });

    // Measure actual text widths using loaded Bengali/English fonts to size each column proportionally
    const visibleCols = Array.from(sheet.querySelectorAll('colgroup col')).filter(
      (col) => !col.classList.contains('mark-sheet-no-print') && !col.classList.contains('tabulation-print-hide-after-gpa')
    );
    const prevColWidths = visibleCols.map((col) => ({ col, width: col.style.width }));

    let requiredWidthPx = 0;
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const measureTextPx = (text, fontSpec) => {
        if (!ctx) return String(text || '').length * 7;
        ctx.font = fontSpec;
        return Math.ceil(ctx.measureText(String(text || '')).width);
      };

      const headFont = '800 10px "Noto Serif Bengali", "Times New Roman", system-ui, sans-serif';
      const studentFont = '800 10.67px "Noto Serif Bengali", "Times New Roman", system-ui, sans-serif';
      const cellFont = '700 10px "Noto Serif Bengali", "Times New Roman", system-ui, sans-serif';
      const badgeMinPx = measureTextPx('Pending', '800 9.33px system-ui, sans-serif') + 14;

      const visibleHeadThs = headRow
        ? Array.from(headRow.children).filter(
            (th) => !th.classList.contains('mark-sheet-no-print') && !th.classList.contains('tabulation-print-hide-after-gpa')
          )
        : [];
      const bodyRows = Array.from(sheet.querySelectorAll('tbody tr'));

      const colPxWidths = visibleHeadThs.map((th, colIdx) => {
        const headerText = th.textContent?.trim() || '';
        const isStudentNameCol = colIdx === 1;
        let maxW = measureTextPx(headerText, headFont) + 12;

        if (isStudentNameCol) {
          maxW = Math.max(maxW, 95);
          bodyRows.forEach((tr) => {
            const visibleTds = Array.from(tr.children).filter(
              (td) => !td.classList.contains('mark-sheet-no-print') && !td.classList.contains('tabulation-print-hide-after-gpa')
            );
            const cell = visibleTds[colIdx];
            if (cell) {
              const nameText = cell.textContent?.replace(/^[A-Z0-9]\s*/i, '').trim() || cell.textContent?.trim() || '';
              maxW = Math.max(maxW, measureTextPx(nameText, studentFont) + 14);
            }
          });
        } else if (colIdx >= 5 && colIdx < visibleHeadThs.length - 3) {
          // Subject columns: ensure enough width for complete header AND "Pending" badge
          maxW = Math.max(maxW, badgeMinPx);
        } else {
          bodyRows.forEach((tr) => {
            const visibleTds = Array.from(tr.children).filter(
              (td) => !td.classList.contains('mark-sheet-no-print') && !td.classList.contains('tabulation-print-hide-after-gpa')
            );
            const cell = visibleTds[colIdx];
            if (cell) {
              const txt = cell.textContent?.trim() || '';
              if (txt) maxW = Math.max(maxW, Math.min(90, measureTextPx(txt, cellFont) + 10));
            }
          });
        }
        return maxW;
      });

      if (colPxWidths.length === visibleCols.length && colPxWidths.length > 0) {
        requiredWidthPx = colPxWidths.reduce((s, w) => s + w, 0);
        visibleCols.forEach((col, i) => {
          const pct = ((colPxWidths[i] / requiredWidthPx) * 100).toFixed(2);
          col.style.width = `${pct}%`;
        });
      }
    } catch {
      // Fallback to JSX colgroup percentages
    }

    // Build ancestor list (from sheet up to body)
    const ancestors = [];
    let el = sheet.parentElement;
    while (el && el !== document.body) {
      ancestors.push(el);
      el = el.parentElement;
    }
    const ancestorSet = new Set(ancestors);

    // Save previous styles on ancestors to guarantee 100% full-width and top-0 alignment
    const prevAncestorStyles = ancestors.map(a => ({
      el: a,
      display: a.style.display,
      padding: a.style.padding,
      margin: a.style.margin,
      width: a.style.width,
      maxWidth: a.style.maxWidth,
      minHeight: a.style.minHeight,
      height: a.style.height,
      boxShadow: a.style.boxShadow,
      border: a.style.border,
      alignItems: a.style.alignItems,
      justifyContent: a.style.justifyContent,
    }));

    // Reset ancestors to full width block with 0 padding/margin
    ancestors.forEach(a => {
      a.style.display = 'block';
      a.style.padding = '0';
      a.style.margin = '0';
      a.style.width = '100%';
      a.style.maxWidth = '100%';
      a.style.minHeight = '0';
      a.style.height = 'auto';
      a.style.boxShadow = 'none';
      a.style.border = 'none';
    });

    // Mark siblings at each ancestor level as print-hidden
    const hiddenEls = [];
    ancestors.forEach((ancestor) => {
      Array.from(ancestor.children).forEach((child) => {
        if (!ancestorSet.has(child) && child !== sheet && !sheet.contains(child)) {
          child.dataset.printHidden = 'true';
          hiddenEls.push(child);
        }
      });
    });
    // Also hide direct children of body that are not ancestors
    Array.from(document.body.children).forEach((child) => {
      if (!ancestorSet.has(child) && child !== sheet && !sheet.contains(child)) {
        child.dataset.printHidden = 'true';
        hiddenEls.push(child);
      }
    });

    document.body.classList.remove('print-mode-transcript');
    document.body.classList.add('print-mode-tabulation');

    const A4_PRINTABLE_PX = 1065; // 297mm - 12mm margins - safety buffer
    const autoUpgradeA3 = tabulationPaperSize === 'a4' && requiredWidthPx > A4_PRINTABLE_PX;
    const isA3 = tabulationPaperSize === 'a3' || autoUpgradeA3;
    const pageSizeCss = isA3 ? 'A3 landscape' : 'A4 landscape';
    const pageMarginCss = isA3 ? '6mm 8mm' : '5mm 6mm';

    // Create a targeted print style element for tabulation print
    const printStyleEl = document.createElement('style');
    printStyleEl.id = 'tabulation-print-override';
    printStyleEl.textContent = `
      @media print {
        @page {
          size: ${pageSizeCss} !important;
          margin: ${pageMarginCss} !important;
        }
        html, body {
          width: 100% !important;
          max-width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          overflow: visible !important;
        }
        [data-print-hidden="true"] {
          display: none !important;
          visibility: hidden !important;
          height: 0 !important;
          width: 0 !important;
          margin: 0 !important;
          padding: 0 !important;
          border: none !important;
          overflow: hidden !important;
        }
        .results-tabulation-sheet,
        .results-tabulation-sheet * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }
        .results-tabulation-sheet {
          display: block !important;
          position: static !important;
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          margin: 0 auto !important;
          padding: 0 1.5mm !important;
          box-sizing: border-box !important;
          font-family: 'Noto Serif Bengali', 'Times New Roman', Georgia, system-ui, sans-serif !important;
        }
        .results-tabulation-sheet .tp-table-container {
          border: none !important;
          box-shadow: none !important;
          border-radius: 0 !important;
          padding: 0 !important;
          margin: 0 !important;
          width: 100% !important;
          max-width: 100% !important;
          overflow: visible !important;
          overflow-x: visible !important;
        }
        .results-tabulation-sheet table {
          width: 100% !important;
          max-width: 100% !important;
          min-width: 0 !important;
          border-collapse: collapse !important;
          table-layout: fixed !important;
          margin: 0 !important;
          font-size: var(--print-tab-cell-size) !important;
        }
        .results-tabulation-sheet thead {
          display: table-header-group !important;
        }
        .results-tabulation-sheet tbody tr {
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }
        .results-tabulation-sheet .tabulation-print-hide-after-gpa,
        .results-tabulation-sheet .mark-sheet-no-print {
          display: none !important;
          width: 0 !important;
        }
        .results-tabulation-sheet th,
        .results-tabulation-sheet td,
        .results-tabulation-sheet .tp-cell-nowrap {
          white-space: nowrap !important;
          word-break: keep-all !important;
          overflow-wrap: normal !important;
          hyphens: none !important;
          padding: var(--print-tab-cell-pad) !important;
          font-size: var(--print-tab-cell-size) !important;
          line-height: 1.25 !important;
          letter-spacing: normal !important;
          box-sizing: border-box !important;
        }
        .results-tabulation-sheet td.tp-student-cell {
          font-size: var(--print-tab-student-size) !important;
        }
        .results-tabulation-sheet .tabulation-table-head-row {
          background: linear-gradient(135deg, #1a2e4a, #1e3a8a) !important;
        }
        .results-tabulation-sheet .tabulation-table-head-row th {
          background: #1e3a8a !important;
          background-image: linear-gradient(135deg, #1a2e4a, #1e3a8a) !important;
          font-size: var(--print-tab-th-size) !important;
          padding: 4px 3px !important;
          text-transform: none !important;
          letter-spacing: normal !important;
        }
        .results-tabulation-sheet .tp-avatar-text {
          display: none !important;
        }
        .results-tabulation-sheet .tp-badge-light,
        .results-tabulation-sheet .tp-badge-rank,
        .results-tabulation-sheet .tp-badge-pending,
        .results-tabulation-sheet .grade-badge {
          padding: 1px 5px !important;
          font-size: var(--print-tab-badge-size) !important;
          white-space: nowrap !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          flex-shrink: 0 !important;
        }
        .results-tabulation-sheet .tabulation-score-val {
          font-size: var(--print-tab-cell-size) !important;
        }
        .results-tabulation-sheet .tabulation-cq-mcq {
          font-size: 6.5pt !important;
        }
        .results-tabulation-sheet .print-institution-name {
          font-size: var(--print-tab-inst-size) !important;
          letter-spacing: normal !important;
        }
        .results-tabulation-sheet .print-title {
          font-size: var(--print-tab-exam-size) !important;
          letter-spacing: normal !important;
        }
        .results-tabulation-sheet .print-subtitle {
          font-size: var(--print-tab-meta-size) !important;
        }
      }
    `;
    document.head.appendChild(printStyleEl);

    const cleanup = () => {
      document.body.classList.remove('print-mode-tabulation');
      hiddenEls.forEach((hiddenEl) => delete hiddenEl.dataset.printHidden);
      prevAncestorStyles.forEach(({ el, display, padding, margin, width, maxWidth, minHeight, height, boxShadow, border }) => {
        el.style.display = display;
        el.style.padding = padding;
        el.style.margin = margin;
        el.style.width = width;
        el.style.maxWidth = maxWidth;
        el.style.minHeight = minHeight;
        el.style.height = height;
        el.style.boxShadow = boxShadow;
        el.style.border = border;
      });
      const elOverride = document.getElementById('tabulation-print-override');
      if (elOverride) elOverride.remove();
      if (repeatHeaderTh && prevColSpan !== null) {
        repeatHeaderTh.setAttribute('colspan', prevColSpan);
      }
      noPrintCols.forEach(({ col, display, width }) => {
        col.style.display = display;
        col.style.width = width;
      });
      prevColWidths.forEach(({ col, width }) => {
        col.style.width = width;
      });
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);

    // Wait two animation frames so DOM + fonts are settled before print dialog opens
    requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
  }, [tabulationPaperSize, visibleSubjectColumns.length]);

  const selectedStudent = useMemo(() => {
    const student = rankedFilteredResults.find(student => student.key === selectedStudentKey) || null;
    if (!student) return null;

    const matchedSubjects = (student.subjects || []).filter((subject) => {
      if (!searchSubject) return true;
      return subject?.subject?.toLowerCase().includes(searchSubject.toLowerCase());
    });

    return {
      ...student,
      subjects: matchedSubjects,
    };
  }, [rankedFilteredResults, selectedStudentKey, searchSubject]);

  const highestMarksMap = useMemo(() => {
    const map = {};
    rankedFilteredResults.forEach((student) => {
      (student.subjects || []).forEach((sub) => {
        if (sub && sub.subject && sub.marks != null) {
          const val = Number(sub.marks);
          if (Number.isFinite(val)) {
            if (map[sub.subject] === undefined || val > map[sub.subject]) {
              map[sub.subject] = val;
            }
          }
        }
      });
    });
    return map;
  }, [rankedFilteredResults]);

  const classHighestTotalMarks = useMemo(() => {
    let maxTotal = 0;
    rankedFilteredResults.forEach((student) => {
      const summary = calculateResultSummary(student.subjects || [], student.isComplete, student);
      if (summary && summary.totalMarks > maxTotal) {
        maxTotal = summary.totalMarks;
      }
    });
    return maxTotal > 0 ? maxTotal : null;
  }, [rankedFilteredResults]);

  const renderEntrySection = () => (
    <div className="mark-sheet-no-print" style={{
      background: '#fff',
      padding: '24px',
      borderRadius: '16px',
      marginBottom: '24px',
      border: '1.5px solid #bfdbfe',
      boxShadow: '0 4px 16px rgba(37,99,235,0.08)',
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px',
        paddingBottom: '16px',
        borderBottom: '2px solid #eff6ff',
      }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: '#1a2e4a', letterSpacing: '-.01em' }}>{t('results.enterResult')}</h3>
          <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: '13px', fontWeight: '500' }}>Add marks for multiple subjects in one submission.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowEntryForm(false);
            resetEntryForm();
          }}
          style={{
            padding: '9px 18px',
            fontSize: '13px',
            fontWeight: '700',
            background: '#f1f5f9',
            color: '#475569',
            border: '1.5px solid #e2e8f0',
            borderRadius: '10px',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          ✕ Cancel
        </button>
      </div>

      <div style={{
        background: 'linear-gradient(135deg,#1e3a8a,#2563eb)',
        borderRadius: '14px',
        padding: '18px 20px',
        marginBottom: '20px',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '16px', color: '#fff', fontWeight: '800' }}>{entryMeta.name || 'Student Information'}</h4>
            <p style={{ margin: '5px 0 0', color: '#bfdbfe', fontSize: '13px', fontWeight: '500' }}>
              Roll: <strong style={{ color: '#fff' }}>{entryMeta.roll || 'N/A'}</strong> • Father: <strong style={{ color: '#fff' }}>{entryMeta.fatherName || 'N/A'}</strong> • Group: <strong style={{ color: '#fff' }}>{entryMeta.group || 'N/A'}</strong>
            </p>
          </div>
          <span style={{
            background: 'rgba(255,255,255,0.2)',
            color: '#fff',
            padding: '7px 16px',
            borderRadius: '999px',
            fontSize: '13px',
            fontWeight: '800',
            border: '1px solid rgba(255,255,255,0.3)',
          }}>
            {entryMeta.class || 'Class N/A'}
          </span>
        </div>
      </div>

      <form onSubmit={handleAddResult}>
        <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>Class</label>
            <select
              value={entryMeta.class}
              onChange={handleClassChange}
              disabled={Boolean(selectedExamSession && !editingResultKey)}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #bfdbfe', background: selectedExamSession && !editingResultKey ? '#f1f5f9' : '#f8fafc', color: '#0f172a', fontWeight: '600', cursor: selectedExamSession && !editingResultKey ? 'not-allowed' : 'pointer', outline: 'none' }}
            >
              <option value="">{t('results.selectClassFirst')}</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.rollNumber')}</label>
            <input value={entryMeta.roll} onChange={handleEntryMetaChange('roll')} placeholder={t('results.rollNumber')} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#f8fafc', color: '#0f172a', fontWeight: '600', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.studentName')}</label>
            <input value={entryMeta.name} onChange={handleEntryMetaChange('name')} placeholder={t('results.studentName')} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#f8fafc', color: '#0f172a', fontWeight: '600', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.fatherName')}</label>
            <input value={entryMeta.fatherName} onChange={handleEntryMetaChange('fatherName')} placeholder={t('results.fatherName')} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#f8fafc', color: '#0f172a', fontWeight: '600', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.motherName')}</label>
            <input value={entryMeta.motherName} onChange={handleEntryMetaChange('motherName')} placeholder={t('results.motherName')} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#f8fafc', color: '#0f172a', fontWeight: '600', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.studentId')}</label>
            <input value={entryMeta.studentId} onChange={handleEntryMetaChange('studentId')} placeholder={t('results.studentId')} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#f8fafc', color: '#0f172a', fontWeight: '600', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.photo')}</label>
            <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#f8fafc', color: '#0f172a' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.group')}</label>
            <select
              value={selectedExamGroupScope.isGroupScoped && !editingResultKey ? selectedExamGroupScope.groupName : entryMeta.group}
              onChange={handleEntryMetaChange('group')}
              disabled={Boolean(selectedExamGroupScope.isGroupScoped && !editingResultKey)}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #bfdbfe', background: selectedExamGroupScope.isGroupScoped && !editingResultKey ? '#f1f5f9' : '#f8fafc', color: '#0f172a', fontWeight: '600', cursor: selectedExamGroupScope.isGroupScoped && !editingResultKey ? 'not-allowed' : 'pointer', outline: 'none' }}
            >
              {selectedExamGroupScope.isGroupScoped && !editingResultKey ? (
                <option value={selectedExamGroupScope.groupName}>{selectedExamGroupScope.displayLabel}</option>
              ) : (
                <>
                  <option value="">{t('results.selectGroupFirst')}</option>
                  {selectedClassGroups.map((group) => (
                    <option key={group} value={group}>{group}</option>
                  ))}
                </>
              )}
            </select>
          </div>
        </div>

        <div style={{ marginTop: '24px', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '20px', background: '#f8fafc' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: '#1a2e4a' }}>{t('results.subjectRows')}</h4>
            <button
              type="button"
              onClick={addEntryRow}
              style={{
                padding: '9px 18px',
                fontSize: '13px',
                fontWeight: '700',
                background: 'linear-gradient(135deg,#1d4ed8,#2563eb)',
                color: '#fff',
                border: 'none',
                borderRadius: '10px',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(37,99,235,0.3)',
              }}
            >
              + Add Subject
            </button>
          </div>

          {entryRows.map((row, index) => {
            const rowRule = selectedExamSession?.subjectRules?.[row.subject] || { totalMarks: 100, passMarks: 33 };
            const rowResolved = resolveRuleTotals(rowRule);
            const rowHasCqMcq = rowResolved.hasCqMcq;
            const rowHasMcq = rowResolved.hasMcq;
            const cqMax = rowHasCqMcq ? Number(rowRule.cqTotal) : rowResolved.totalMarks;
            const mcqMax = rowHasCqMcq && rowHasMcq ? Number(rowRule.mcqTotal) : 40;
            const cqV = String(row.cqMarks ?? '');
            const mcqV = String(row.mcqMarks ?? '');
            const liveTotal = rowHasCqMcq
              ? (cqV !== '' || mcqV !== '' ? addDecimals(toCleanDecimalNumber(cqV, 0), toCleanDecimalNumber(mcqV, 0)) : null)
              : (cqV !== '' ? toCleanDecimalNumber(cqV, null) : null);
            const rowCqFail = rowHasCqMcq && cqV !== '' && Number(cqV) < Number(rowRule.cqPass);
            const rowMcqFail = rowHasCqMcq && rowHasMcq && mcqV !== '' && Number(mcqV) < Number(rowRule.mcqPass);

            const isPrimarySession = selectedExamSession?.branchKey === 'primary' || getBranchKeyByClass(selectedExamSession?.targetClass) === 'primary';

            return (
              <div
                key={row.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: rowHasCqMcq
                    ? (rowHasMcq ? '1.6fr 1fr 1fr 0.7fr auto' : '1.6fr 1fr 0.7fr auto')
                    : '1.5fr 1fr auto',
                  gap: '12px',
                  alignItems: 'end',
                  marginBottom: '12px',
                  background: '#fff',
                  padding: '14px',
                  borderRadius: '12px',
                  border: `1px solid ${rowCqFail || rowMcqFail ? '#fca5a5' : '#e2e8f0'}`,
                }}
              >
                {/* Subject selector */}
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>Subject</label>
                  <select value={row.subject} onChange={handleRowChange(row.id, 'subject')} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1.5px solid #bfdbfe', background: '#f0f7ff', color: '#0f172a', fontWeight: '600', cursor: 'pointer' }}>
                    {entrySubjectOptions.map((subject) => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                </div>

                {/* CQ input */}
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', color: rowCqFail ? '#b91c1c' : '#1a2e4a', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>
                    CQ <span style={{ fontWeight: 500, textTransform: 'none' }}>(0–{cqMax})</span>
                    {rowHasCqMcq && <span style={{ color: '#64748b' }}> Pass:{rowRule.cqPass}</span>}
                  </label>
                  <input
                    value={cqV}
                    onChange={handleRowChange(row.id, 'cqMarks')}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    max={cqMax}
                    placeholder={`0–${cqMax}`}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: `1.5px solid ${rowCqFail ? '#fca5a5' : '#e2e8f0'}`,
                      background: rowCqFail ? '#fff5f5' : '#f8fafc',
                      color: '#0f172a',
                      fontWeight: '700',
                    }}
                  />
                </div>

                {/* MCQ / Tutorial input — only when rule has MCQ/Tutorial component */}
                {rowHasCqMcq && rowHasMcq && (
                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', color: rowMcqFail ? '#b91c1c' : '#1a2e4a', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>
                      {isPrimarySession ? 'Tutorial' : 'MCQ'} <span style={{ fontWeight: 500, textTransform: 'none' }}>(0–{mcqMax})</span>
                      <span style={{ color: '#64748b' }}> Pass:{rowRule.mcqPass}</span>
                    </label>
                    <input
                      value={mcqV}
                      onChange={handleRowChange(row.id, 'mcqMarks')}
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      max={mcqMax}
                      placeholder={`0–${mcqMax}`}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: `1.5px solid ${rowMcqFail ? '#fca5a5' : '#e2e8f0'}`,
                        background: rowMcqFail ? '#fff5f5' : '#f8fafc',
                        color: '#0f172a',
                        fontWeight: '700',
                      }}
                    />
                  </div>
                )}

                {/* Live total display */}
                {rowHasCqMcq && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: '2px' }}>
                    <span style={{ fontSize: 10, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Total</span>
                    <span style={{
                      fontSize: 18,
                      fontWeight: 800,
                      color: (rowCqFail || rowMcqFail) ? '#b91c1c' : liveTotal != null ? '#1a2e4a' : '#94a3b8',
                    }}>
                      {liveTotal != null ? liveTotal : '—'}
                    </span>
                    {(rowCqFail || rowMcqFail) && (
                      <span style={{ fontSize: 9, color: '#b91c1c', fontWeight: 800 }}>
                        {rowCqFail && rowMcqFail ? 'BOTH FAIL' : rowCqFail ? 'CQ FAIL' : 'MCQ FAIL'}
                      </span>
                    )}
                  </div>
                )}

                {/* Clone / Remove buttons */}
                <div style={{ display: 'flex', gap: '8px', paddingBottom: '2px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => cloneEntryRow(row.id)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #bfdbfe',
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      cursor: 'pointer',
                      fontWeight: '700',
                      fontSize: '12px',
                    }}
                  >
                    Clone
                  </button>
                  {entryRows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeEntryRow(row.id)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #fecaca',
                        background: '#fff5f5',
                        color: '#b91c1c',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '12px',
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            );
          })}

        </div>

        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button type="button" onClick={() => {
            setShowEntryForm(false);
            resetEntryForm();
          }} style={{ padding: '11px 20px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#fff', color: '#475569', cursor: 'pointer', fontWeight: '600' }}>{t('common.cancel')}</button>
          <button type="submit" style={{ padding: '11px 24px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#1d4ed8,#2563eb)', color: '#fff', cursor: 'pointer', fontWeight: '800', boxShadow: '0 4px 12px rgba(37,99,235,0.3)' }}>{editingResultKey ? t('results.saveChange') : t('results.saveResult')}</button>
        </div>
      </form>
    </div>
  );

  /* ─────────────────────────────────────────────────────────────
     Render: Search Panel
     ───────────────────────────────────────────────────────────── */
  const renderSearchPanel = () => (
    <div className="results-search-panel mark-sheet-no-print" style={{
      background: '#fff',
      padding: '0',
      borderRadius: '16px',
      marginBottom: '20px',
      border: '1.5px solid #e2e8f0',
      overflow: 'hidden',
      boxShadow: '0 4px 14px rgba(15,23,42,0.06)',
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '18px 22px',
        background: 'linear-gradient(135deg, #1e3a8a, #1d4ed8)',
        borderBottom: '1px solid rgba(255,255,255,0.15)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '20px' }}>🔍</span>
          <h3 style={{
            margin: 0,
            fontSize: '16px',
            fontWeight: '800',
            color: '#fff',
            letterSpacing: '-.01em',
          }}>
            {t('results.searchResults')}
          </h3>
        </div>
        <button
          onClick={handleReset}
          style={{
            padding: '7px 16px',
            fontSize: '12px',
            fontWeight: '700',
            background: 'rgba(255,255,255,0.18)',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.3)',
            borderRadius: '8px',
            cursor: 'pointer',
            transition: 'background 0.2s',
          }}
          onMouseEnter={e => e.target.style.background = 'rgba(255,255,255,0.3)'}
          onMouseLeave={e => e.target.style.background = 'rgba(255,255,255,0.18)'}
        >
          ↺ Reset
        </button>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '16px',
        padding: '20px 22px',
      }}>
        {/* Class Search */}
        <div>
          <label style={{
            display: 'block',
            fontSize: '11px',
            fontWeight: '700',
            color: '#1a2e4a',
            marginBottom: '7px',
            textTransform: 'uppercase',
            letterSpacing: '.06em',
          }}>
            {t('results.className')}
          </label>
          <select
            value={searchClass}
            onChange={e => {
              setSearchClass(e.target.value);
              setSearchGroup('');
            }}
            style={{
              width: '100%',
              padding: '11px 14px',
              fontSize: '14px',
              borderRadius: '10px',
              border: '1.5px solid #bfdbfe',
              background: selectedExamSession ? '#f1f5f9' : '#f0f7ff',
              color: '#1a2e4a',
              fontWeight: '600',
              cursor: selectedExamSession ? 'not-allowed' : 'pointer',
              outline: 'none',
            }}
            disabled={!!selectedExamSession}
            onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'; }}
            onBlur={e => { e.target.style.borderColor = '#bfdbfe'; e.target.style.boxShadow = 'none'; }}
          >
            <option value="">{t('common.allClasses')}</option>
            {classOptions.map(cls => (
              <option key={cls} value={cls}>{cls}</option>
            ))}
          </select>
        </div>

        {/* Roll Number Search */}
        <div>
          <label style={{
            display: 'block',
            fontSize: '11px',
            fontWeight: '700',
            color: '#1a2e4a',
            marginBottom: '7px',
            textTransform: 'uppercase',
            letterSpacing: '.06em',
          }}>
            {t('results.rollNumber')}
          </label>
          <input
            type="text"
            placeholder="e.g., 01, 02"
            value={searchRoll}
            onChange={e => setSearchRoll(e.target.value)}
            style={{
              width: '100%',
              padding: '11px 14px',
              fontSize: '14px',
              borderRadius: '10px',
              border: '1.5px solid #e2e8f0',
              background: '#f8fafc',
              color: '#1a2e4a',
              fontWeight: '600',
              outline: 'none',
            }}
            onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'; }}
            onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }}
          />
        </div>

        {/* Group Search */}
        <div>
          <label style={{
            display: 'block',
            fontSize: '11px',
            fontWeight: '700',
            color: '#1a2e4a',
            marginBottom: '7px',
            textTransform: 'uppercase',
            letterSpacing: '.06em',
          }}>
            {t('results.groupSection')}
          </label>
          <select
            value={searchGroup}
            onChange={e => setSearchGroup(e.target.value)}
            style={{
              width: '100%',
              padding: '11px 14px',
              fontSize: '14px',
              borderRadius: '10px',
              border: '1.5px solid #bfdbfe',
              background: (!searchClass || selectedExamGroupScope.isGroupScoped) ? '#f1f5f9' : '#f0f7ff',
              color: '#1a2e4a',
              fontWeight: '600',
              cursor: (!searchClass || selectedExamGroupScope.isGroupScoped) ? 'not-allowed' : 'pointer',
              outline: 'none',
              opacity: !searchClass ? 0.6 : 1,
            }}
            onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'; }}
            onBlur={e => { e.target.style.borderColor = '#bfdbfe'; e.target.style.boxShadow = 'none'; }}
            disabled={!searchClass || selectedExamGroupScope.isGroupScoped}
            title={selectedExamGroupScope.isGroupScoped ? `Locked to ${selectedExamGroupScope.displayLabel} for this examination` : undefined}
          >
            {selectedExamGroupScope.isGroupScoped ? (
              <option value={selectedExamGroupScope.groupName}>{selectedExamGroupScope.displayLabel}</option>
            ) : (
              <>
                <option value="">{t('common.allGroups')}</option>
                {searchClassGroups.map(group => (
                  <option key={group} value={group}>{group}</option>
                ))}
              </>
            )}
          </select>
        </div>

      </div>

      <div style={{
        padding: '12px 22px 16px',
        fontSize: '13px',
        color: '#475569',
        fontWeight: '600',
        borderTop: '1px solid #f1f5f9',
        background: '#f8fafc',
        borderRadius: '0 0 14px 14px',
      }}>
        <span style={{ color: '#1d4ed8', fontWeight: '800' }}>{overviewRows.length}</span>
        {' '}{overviewRows.length === 1 ? 'student' : 'students'}
        {searchClass || searchGroup || searchSubject || searchRoll
          ? ` found${searchClass ? ` in ${searchClass}` : ''}${searchGroup ? ` • ${searchGroup}` : ''}`
          : ' total'}
      </div>
    </div>
  );

  /* ─────────────────────────────────────────────────────────────
     Render: Student List
     ───────────────────────────────────────────────────────────── */
  const renderStudentList = () => {
    const totalColumnCount = (!readOnly && selectionMode ? 1 : 0) + 10 + visibleSubjectColumns.length;
    const activeExamTitle = selectedExamSession?.name || selectedExamSession?.title || selectedExamSession?.examName || 'Academic Result List & Tabulation Sheet';
    const mainSchoolName = schoolProfile?.schoolName || (typeof window !== 'undefined' ? window.localStorage.getItem('schoolName') : '') || 'ScholasticBase';
    const resolvedBranchObj = getBranchByClass(searchClass || '', schoolProfile);
    const resolvedBranchTitle = resolvedBranchObj?.name || selectedExamSession?.branch || (searchClass ? getSchoolNameByClass(searchClass, schoolProfile) : null);
    const schoolLocation = schoolProfile?.location || (typeof window !== 'undefined' ? window.localStorage.getItem('schoolLocation') : '');
    const schoolEiin = schoolProfile?.eiinNumber || (typeof window !== 'undefined' ? window.localStorage.getItem('schoolEiinNumber') : '');
    const schoolLogoUrl = schoolProfile?.logoUrl || schoolProfile?.logo || (typeof window !== 'undefined' ? window.localStorage.getItem('schoolLogo') : null);

    const totalStudentsCount = overviewRows.length;
    const passedStudentsCount = overviewRows.filter(r => r.isComplete && r.status !== 'Fail').length;
    const failedStudentsCount = overviewRows.filter(r => !r.isComplete || r.status === 'Fail').length;
    const passRatePercentage = totalStudentsCount > 0 ? ((passedStudentsCount / totalStudentsCount) * 100).toFixed(1) : '0';
    const gpa5Count = overviewRows.filter(r => r.isComplete && Number(r.averageGpa || 0) >= 5.0).length;

    return (
      <div className="results-tabulation-sheet" ref={tabulationRef}>
        <div className="tp-table-container tp-table-responsive" style={{ borderRadius: '14px', border: '1.5px solid #cbd5e1', overflowX: 'auto', WebkitOverflowScrolling: 'touch', boxShadow: '0 4px 20px rgba(15,23,42,0.07)', background: '#ffffff' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            background: '#fff',
          }}>
            {(() => {
              const subCount = Math.max(1, visibleSubjectColumns.length);
              const namePct = subCount >= 9 ? 11.5 : 14;
              const fixedPct = 3.2 + namePct + 6.0 + 4.0 + 6.3 + 5.2 + 4.8 + 5.2 + 4.3; // SL + Name + Class + Roll + Group + Total + Avg + GPA + Rank
              const subPct = Math.max(3, (100 - fixedPct) / subCount);
              return (
                <colgroup>
                  {!readOnly && selectionMode && <col className="mark-sheet-no-print" style={{ width: '3%' }} />}
                  <col style={{ width: '3.2%' }} />
                  <col style={{ width: `${namePct}%` }} />
                  <col style={{ width: '6%' }} />
                  <col style={{ width: '4%' }} />
                  <col style={{ width: '6.3%' }} />
                  {visibleSubjectColumns.map((sub) => (
                    <col key={sub} style={{ width: `${subPct.toFixed(2)}%` }} />
                  ))}
                  <col style={{ width: '5.2%' }} />
                  <col style={{ width: '4.8%' }} />
                  <col style={{ width: '5.2%' }} />
                  <col className="tabulation-print-hide-after-gpa" style={{ width: '4.3%' }} />
                  <col className="mark-sheet-no-print tabulation-print-hide-after-gpa" style={{ width: '6%' }} />
                </colgroup>
              );
            })()}
            <thead>
              {/* ── Centered Institution, Branch & Exam Header (Repeated on Page 1, Page 2, Page 3...) ── */}
              <tr className="print-header-repeat-row">
                <th colSpan={totalColumnCount} style={{ padding: '6px 10px 8px', border: 'none', background: '#ffffff', fontWeight: 'normal', textAlign: 'center' }}>
                  <div className="print-header-centered" style={{ textAlign: 'center', width: '100%', margin: '0', paddingBottom: '6px' }}>
                    {/* Top Row: School Logo + School Name */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', flexWrap: 'wrap', paddingBottom: '6px', borderBottom: '1.5px solid #0f172a' }}>
                      <img
                        src={schoolLogoUrl || defaultLogo}
                        alt="Institution Logo"
                        loading="eager"
                        decoding="sync"
                        onError={(e) => {
                          if (e.currentTarget.dataset.fallbackApplied) return;
                          e.currentTarget.dataset.fallbackApplied = '1';
                          e.currentTarget.src = defaultLogo;
                        }}
                        style={{ width: '42px', height: '42px', objectFit: 'contain', borderRadius: '6px' }}
                      />
                      <h1
                        className={`print-institution-name ${containsBengali(mainSchoolName) ? 'bengali-serif-safe' : ''}`}
                        style={getBengaliSafeStyle(mainSchoolName, {
                          margin: 0,
                          fontSize: '20pt',
                          fontWeight: 900,
                          color: '#1e3a8a',
                          textTransform: 'uppercase',
                          letterSpacing: '0.8px',
                          fontFamily: "'Cinzel', Georgia, 'Times New Roman', 'Noto Serif Bengali', serif",
                        })}
                      >
                        {mainSchoolName}
                      </h1>
                    </div>

                    {/* Middle Row: Branch Pill Badge + Location + EIIN */}
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '18px', flexWrap: 'wrap', margin: '6px 0 4px', fontSize: '10.5pt', color: '#0f172a', fontWeight: 700 }}>
                      {resolvedBranchTitle && (
                        <span className="print-branch-badge" style={{ background: '#f8fafc', padding: '2px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', color: '#334155', fontSize: '9.5pt', fontWeight: 700 }}>
                          Branch: {resolvedBranchTitle}
                        </span>
                      )}
                      {schoolLocation && <span>📍 {schoolLocation}</span>}
                      {schoolEiin && <span>EIIN: {schoolEiin}</span>}
                    </div>

                    {/* Title: TABULATION SHEET — TEST-1 */}
                    <h2 className="print-title" style={{ margin: '3px 0 2px', fontSize: '13pt', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      {activeExamTitle === 'Academic Result List & Tabulation Sheet' ? activeExamTitle : `TABULATION SHEET — ${activeExamTitle}`}
                    </h2>

                    {/* Subtitle: Class, Group, Subject */}
                    <p className="print-subtitle" style={{ margin: '2px 0 6px', fontSize: '9.5pt', fontWeight: 600, color: '#475569' }}>
                      {searchClass ? `Class: ${searchClass}` : 'All Classes'} {searchGroup ? `· Group: ${searchGroup}` : ''} {searchSubject ? `· Subject: ${searchSubject}` : ''} · Academic Session: 2026-2027
                    </p>

                    {/* Solid bottom divider line right above the table */}
                    <div style={{ width: '100%', height: '2px', background: '#0f172a', margin: '0' }} />
                  </div>
                </th>
              </tr>

              <tr className="tabulation-table-head-row" style={{ background: 'linear-gradient(135deg, #1a2e4a, #1e3a8a)', borderBottom: 'none' }}>
                {!readOnly && selectionMode && <th style={{ padding: '14px 12px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.select')}</th>}
                <th style={{ padding: '14px 10px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap', width: '36px' }}>SL</th>
                <th style={{ padding: '14px 18px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.studentName')}</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.class')}</th>
                <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.roll')}</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.group')}</th>
                {visibleSubjectColumns.map((subject) => (
                  <th key={subject} style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#fde68a', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{subject}</th>
                ))}
                <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.total')}</th>
                <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.avg')}</th>
                <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.gpa')}</th>
                <th className="tabulation-print-hide-after-gpa" style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#fde68a', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.rank')}</th>
                <th className="mark-sheet-no-print tabulation-print-hide-after-gpa" style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.action')}</th>
              </tr>
            </thead>
            <tbody>
              {overviewRows.length === 0 ? (
                <tr>
                  <td colSpan={totalColumnCount} style={{ padding: '56px 16px', textAlign: 'center', color: '#94a3b8', fontSize: '14px', fontWeight: '600' }}>
                    {t('results.noResultFound')}
                  </td>
                </tr>
              ) : (
                overviewRows.map((row, rowIdx) => (
                  <tr
                    key={row.key}
                    onClick={() => !readOnly && selectionMode ? handleToggleStudentSelection(row.selectableSubjects) : setSelectedStudentKey(row.key)}
                    style={{ borderBottom: '1px solid #e2e8f0', background: rowIdx % 2 === 0 ? '#fff' : '#f8fafc', cursor: 'pointer', transition: 'background-color 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor = '#eff6ff'}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor = rowIdx % 2 === 0 ? '#fff' : '#f8fafc'}
                  >
                    {!readOnly && selectionMode && (
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={isStudentSelected(row.selectableSubjects)}
                          onChange={(event) => {
                            event.stopPropagation();
                            handleToggleStudentSelection(row.selectableSubjects);
                          }}
                          onClick={(event) => event.stopPropagation()}
                          style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#2563eb' }}
                        />
                      </td>
                    )}
                    <td className="tp-cell-nowrap tp-cell-center" style={{ padding: '12px 10px', color: '#64748b', fontSize: '12.5px', fontWeight: '700' }}>
                      {String(rowIdx + 1).padStart(2, '0')}
                    </td>
                    <td className="tp-cell-nowrap tp-student-cell" style={{ padding: '12px 18px', color: '#1a2e4a', fontSize: '13.5px', fontWeight: '700' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <span className="tp-avatar-text">{row.name.charAt(0)}</span>
                        {row.name}
                      </span>
                    </td>
                    <td className="tp-cell-nowrap" style={{ padding: '12px 16px', color: '#1a2e4a', fontSize: '13px', fontWeight: '600' }}>
                      <span className="tp-badge-light">{row.class}</span>
                    </td>
                    <td className="tp-cell-nowrap tp-cell-center" style={{ padding: '12px 16px', color: '#1a2e4a', fontSize: '13.5px', fontWeight: '800' }}>{row.roll}</td>
                    <td className="tp-cell-nowrap" style={{ padding: '12px 16px', color: '#475569', fontSize: '13px', fontWeight: '600' }}>{extractGroupLabel(row.group) || '—'}</td>
                    {visibleSubjectColumns.map((subjectName) => {
                      const subject = row.subjectMap[subjectName];
                      if (!subject) {
                        const applicable = isStudentApplicableForSubject(selectedExamSession, row, subjectName);
                        if (!applicable) {
                          return (
                            <td key={subjectName} style={{ padding: '12px 14px', textAlign: 'center' }}>
                              <span style={{ color: '#64748b', fontSize: '11px', fontWeight: '700', background: '#f1f5f9', padding: '3px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>N/A</span>
                            </td>
                          );
                        }
                        return (
                          <td key={subjectName} style={{ padding: '12px 14px', textAlign: 'center' }}>
                            <span style={{ color: '#d97706', fontSize: '11px', fontWeight: '700', background: '#fef3c7', padding: '3px 8px', borderRadius: '6px', border: '1px solid #fcd34d' }}>Pending</span>
                          </td>
                        );
                      }

                      const rule = selectedExamSession?.subjectRules?.[subjectName] || { totalMarks: 100, passMarks: 33 };
                      const resolved = resolveRuleTotals(rule);
                      const hasCqMcqData = subject.cqMarks != null && Number.isFinite(Number(subject.cqMarks));
                      const hasMcq = resolved.hasMcq && subject.mcqMarks != null;
                      const cqFail = subject.componentStatus?.cqStatus === 'Fail' || (hasCqMcqData && Number(subject.cqMarks) < Number(rule.cqPass));
                      const mcqFail = hasMcq && (subject.componentStatus?.mcqStatus === 'Fail' || Number(subject.mcqMarks) < Number(rule.mcqPass));

                      return (
                        <td key={subjectName} style={{ padding: '10px 12px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                            <span className="tabulation-score-val" style={{ fontSize: '14px', fontWeight: '800', color: (cqFail || mcqFail) ? '#b91c1c' : '#1a2e4a' }}>
                              {subject.marks}
                            </span>
                            {hasCqMcqData && (
                              <div className="tabulation-cq-mcq" style={{ fontSize: '10px', color: '#64748b', fontWeight: '600', lineHeight: 1.15 }}>
                                <span style={{ color: cqFail ? '#b91c1c' : '#475569', fontWeight: cqFail ? 700 : 500 }}>
                                  CQ:{subject.cqMarks}
                                </span>
                                {hasMcq && (
                                  <span style={{ color: mcqFail ? '#b91c1c' : '#475569', marginLeft: 4, fontWeight: mcqFail ? 700 : 500 }}>
                                    MCQ:{subject.mcqMarks}
                                  </span>
                                )}
                              </div>
                            )}
                            {(cqFail || mcqFail) && (
                              <span style={{ fontSize: '9px', background: '#fee2e2', color: '#b91c1c', padding: '1px 5px', borderRadius: '4px', fontWeight: '800' }}>
                                {cqFail && mcqFail ? 'CQ+MCQ Fail' : cqFail ? 'CQ Fail' : 'MCQ Fail'}
                              </span>
                            )}
                            <GradeBadge grade={subject.grade} />
                          </div>
                        </td>
                      );
                    })}
                    <td className="tp-cell-nowrap tp-cell-center" style={{ padding: '12px 14px' }}>
                      {row.isComplete ? (
                        <span style={{ fontSize: '14.5px', fontWeight: '800', color: '#1a2e4a' }}>
                          {calculateResultSummary(row.subjects, true, row).totalMarks}
                        </span>
                      ) : (
                        <span className="tp-badge-pending" style={{ background: '#fef3c7', color: '#d97706', border: '1px solid #fcd34d' }}>{t('results.pending')}</span>
                      )}
                    </td>
                    <td className="tp-cell-nowrap tp-cell-center" style={{ padding: '12px 14px' }}>
                      {row.isComplete ? (
                        <span style={{ fontSize: '14px', fontWeight: '800', color: '#2563eb' }}>
                          {row.averageMarks.toFixed(1)}
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontWeight: '700' }}>—</span>
                      )}
                    </td>
                    <td className="tp-cell-nowrap tp-cell-center" style={{ padding: '12px 14px' }}>
                      {row.isComplete ? (
                        row.status === 'Fail' ? (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                            <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#b91c1c' }}>0.00</span>
                            <span className="tp-badge-pending" style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '1px 6px', borderRadius: '8px', fontSize: '9.5px', fontWeight: '800', textTransform: 'uppercase' }}>{t('results.fail')}</span>
                          </div>
                        ) : (
                          <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#15803d' }}>{row.averageGpa.toFixed(2)}</span>
                        )
                      ) : (
                        <span className="tp-badge-pending" style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5' }}>{t('results.fail')}</span>
                      )}
                    </td>
                    <td className="tp-cell-nowrap tp-cell-center tabulation-print-hide-after-gpa" style={{ padding: '12px 14px' }}>
                      {row.position ? (
                        <span className="tp-badge-rank">#{row.position}</span>
                      ) : (
                        <span style={{
                          display: 'inline-block',
                          padding: '3px 8px',
                          borderRadius: '10px',
                          background: '#f1f5f9',
                          color: '#64748b',
                          fontSize: '11px',
                          fontWeight: '700',
                          border: '1px solid #cbd5e1'
                        }}>
                          {t('common.notRanked')}
                        </span>
                      )}
                    </td>
                    <td className="mark-sheet-no-print tabulation-print-hide-after-gpa tp-cell-center" style={{ padding: '12px 14px' }}>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedStudentKey(row.key);
                        }}
                        className="tp-btn-primary"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: '700',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        📥 Download PDF
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ── Academic Summary Statistics Bar (Printed & Screen) ── */}
        <div className="tabulation-summary-stats-card" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '12px 18px',
          background: '#f8fafc',
          border: '1.5px solid #cbd5e1',
          borderTop: 'none',
          borderRadius: '0 0 14px 14px',
          boxShadow: '0 2px 8px rgba(15,23,42,0.04)',
        }}>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '12px', fontWeight: '700', color: '#1e293b' }}>
            <span>📊 Total Students: <strong style={{ color: '#1e3a8a' }}>{totalStudentsCount}</strong></span>
            <span>✅ Passed: <strong style={{ color: '#15803d' }}>{passedStudentsCount}</strong></span>
            <span>❌ Failed: <strong style={{ color: '#b91c1c' }}>{failedStudentsCount}</strong></span>
            <span>📈 Pass Rate: <strong style={{ color: '#2563eb' }}>{passRatePercentage}%</strong></span>
            <span>⭐ GPA 5.00: <strong style={{ color: '#d97706' }}>{gpa5Count}</strong></span>
            <span>🏆 Highest Marks: <strong style={{ color: '#7c3aed' }}>{classHighestTotalMarks || '—'}</strong></span>
          </div>
          <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>
            ScholasticBase • Academic Evaluation Ledger
          </div>
        </div>

        {/* ── Official Institutional Signatures Area (Printed on Tabulation Sheet) ── */}
        <div className="tabulation-signatures-area" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '18px',
          marginTop: '32px',
          paddingTop: '16px',
        }}>
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ borderTop: '1.5px solid #0f172a', width: '85%', maxWidth: '170px', marginBottom: '6px' }} />
            <div style={{ fontSize: '11px', fontWeight: '800', color: '#0f172a' }}>Prepared By / Class Teacher</div>
            <div style={{ fontSize: '9.5px', color: '#64748b', fontWeight: '600' }}>শ্রেণি শিক্ষক / প্রস্তুতকারী</div>
          </div>
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ borderTop: '1.5px solid #0f172a', width: '85%', maxWidth: '170px', marginBottom: '6px' }} />
            <div style={{ fontSize: '11px', fontWeight: '800', color: '#0f172a' }}>Verified By / Scrutinizer</div>
            <div style={{ fontSize: '9.5px', color: '#64748b', fontWeight: '600' }}>যাচাইকারী / নিরীক্ষক</div>
          </div>
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ borderTop: '1.5px solid #0f172a', width: '85%', maxWidth: '170px', marginBottom: '6px' }} />
            <div style={{ fontSize: '11px', fontWeight: '800', color: '#0f172a' }}>Controller of Exams</div>
            <div style={{ fontSize: '9.5px', color: '#64748b', fontWeight: '600' }}>পরীক্ষা নিয়ন্ত্রক</div>
          </div>
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ borderTop: '1.5px solid #0f172a', width: '85%', maxWidth: '170px', marginBottom: '6px' }} />
            <div style={{ fontSize: '11px', fontWeight: '800', color: '#0f172a' }}>Headmaster / Principal</div>
            <div style={{ fontSize: '9.5px', color: '#64748b', fontWeight: '600' }}>প্রধান শিক্ষক / অধ্যক্ষ</div>
          </div>
        </div>

        {/* ── Official Footer Meta ── */}
        <div className="tabulation-footer-note" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '1px solid #cbd5e1',
          marginTop: '16px',
          paddingTop: '6px',
          fontSize: '9.5px',
          color: '#64748b',
          fontWeight: '500',
        }}>
          <span>Official Academic Tabulation Sheet • Valid with institutional seal & signatures</span>
          <span>Date of Publication: {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
        </div>

        {/* ── Screen-Only Bottom Action Toolbar ── */}
        <div className="results-list-actions mark-sheet-no-print" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '10px', padding: '14px 18px', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderTop: '1px solid #e2e8f0', flexWrap: 'wrap', borderRadius: '14px', marginTop: '16px' }}>
          {selectionMode && <span style={{ marginRight: 'auto', color: '#1a2e4a', fontSize: '13px', fontWeight: '700' }}>{selectedResultKeys.length} selected</span>}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <label htmlFor="tabulation-paper-select" style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>
              Paper:
            </label>
            <select
              id="tabulation-paper-select"
              value={tabulationPaperSize}
              onChange={(e) => setTabulationPaperSize(e.target.value)}
              style={{
                padding: '7px 10px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                fontSize: 12.5,
                fontWeight: 700,
                color: '#0f172a',
              }}
            >
              <option value="a4">A4 Landscape (Default)</option>
              <option value="a3">A3 Landscape (Wide)</option>
            </select>
            {visibleSubjectColumns.length >= 8 && tabulationPaperSize === 'a4' && (
              <span style={{ fontSize: 11, fontWeight: 700, color: '#b45309', background: '#fef3c7', padding: '3px 8px', borderRadius: 6 }}>
                Tip: A3 recommended for {visibleSubjectColumns.length} subjects
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handlePrintTabulation}
            style={{ padding: '9px 18px', borderRadius: '9px', border: 'none', background: '#0284c7', color: '#fff', cursor: 'pointer', fontWeight: '700', fontSize: '13px', boxShadow: '0 2px 8px rgba(2,132,199,0.25)' }}
          >
            🖨️ Print Tabulation Sheet
          </button>
          <span style={{ fontSize: '11.5px', color: '#475569', fontWeight: '600' }}>
            💡 Enable &ldquo;Background graphics&rdquo; in Chrome Print to keep all colors in PDF.
          </span>
          {!readOnly && selectionMode && (
            <button
              type="button"
              onClick={handleDeleteSelectedResults}
              disabled={selectedResultKeys.length === 0}
              style={{ padding: '9px 18px', borderRadius: '9px', border: 'none', background: selectedResultKeys.length === 0 ? '#fecaca' : '#dc2626', color: '#fff', cursor: selectedResultKeys.length === 0 ? 'not-allowed' : 'pointer', fontWeight: '700', fontSize: '13px' }}
            >
              {t('results.deleteSelected')}
            </button>
          )}
          {!readOnly && (
            <button
              type="button"
              onClick={() => {
                setSelectionMode(prev => !prev);
                setSelectedResultKeys([]);
              }}
              style={{ padding: '9px 18px', borderRadius: '9px', border: 'none', background: selectionMode ? '#f1f5f9' : 'linear-gradient(135deg,#1d4ed8,#2563eb)', color: selectionMode ? '#334155' : '#fff', cursor: 'pointer', fontWeight: '700', fontSize: '13px', boxShadow: selectionMode ? 'none' : '0 2px 8px rgba(37,99,235,0.25)' }}
            >
              {selectionMode ? 'Cancel' : '☑ Select Results'}
            </button>
          )}
        </div>
      </div>
    );
  };

  /* ─────────────────────────────────────────────────────────────
     Render: Student Result Details
     ───────────────────────────────────────────────────────────── */
  const renderStudentDetails = () => {
    if (!selectedStudent) return null;

    const resultSummary = calculateResultSummary(selectedStudent.subjects, selectedStudent.isComplete, selectedStudent);
    const activeExamName =
      selectedExamSession?.name ||
      selectedExamSession?.title ||
      selectedExamSession?.examName ||
      selectedExamSession?.term ||
      (selectedStudent?.subjects?.[0]?.examId && selectedStudent?.subjects?.[0]?.examId !== 'current'
        ? selectedStudent?.subjects?.[0]?.examId
        : null) ||
      'Annual Examination';

    // Construct complete report card subject list including expected subjects and any extra entered subjects
    const expectedSubjectNames = getExpectedSubjects(selectedStudent);
    const enteredSubjectMap = new Map();
    (selectedStudent.subjects || []).forEach((sub) => {
      if (sub?.subject) {
        enteredSubjectMap.set(String(sub.subject).trim().toLowerCase(), sub);
      }
    });

    const reportCardSubjectList = [];
    const processedSubjectKeys = new Set();

    if (expectedSubjectNames.length > 0) {
      expectedSubjectNames.forEach((expectedSubName) => {
        const key = String(expectedSubName).trim().toLowerCase();
        processedSubjectKeys.add(key);
        const entered = enteredSubjectMap.get(key);
        if (entered) {
          reportCardSubjectList.push({
            ...entered,
            isPending: false,
          });
        } else {
          const rule = selectedExamSession?.subjectRules?.[expectedSubName] || { totalMarks: 100, passMarks: 33 };
          const resolved = resolveRuleTotals(rule);
          reportCardSubjectList.push({
            subject: expectedSubName,
            marks: null,
            cqMarks: null,
            mcqMarks: null,
            status: 'Pending',
            grade: 'Pending',
            gradePoint: 0,
            isPending: true,
            totalMarks: resolved.totalMarks,
          });
        }
      });
    }

    (selectedStudent.subjects || []).forEach((sub) => {
      if (sub?.subject) {
        const key = String(sub.subject).trim().toLowerCase();
        if (!processedSubjectKeys.has(key)) {
          processedSubjectKeys.add(key);
          reportCardSubjectList.push({
            ...sub,
            isPending: false,
          });
        }
      }
    });

    const studentClassObj = (classes || []).find((c) => c && c.className === selectedStudent.class);
    const orderedReportCardSubjectList = sortSubjectsByOrder(reportCardSubjectList, {
      classData: studentClassObj,
      groupName: selectedStudent.group,
      examSession: selectedExamSession,
      groupSubjectsDocs,
    });
    reportCardSubjectList.length = 0;
    reportCardSubjectList.push(...orderedReportCardSubjectList);

    const subjectCount = reportCardSubjectList.length;

    // Pure helper function for dynamic scale calculation (prevents React Rules of Hooks error)
    const getDynamicConfig = (count) => {
      if (count <= 5) {
        return {
          cardPadding: '20px 24px',
          schoolNameFont: '24px',
          headerMargin: '14px',
          dividerMargin: '16px',
          studentSectionMargin: '16px',
          infoPadding: '4px 0',
          infoLabelFont: '11.5px',
          infoValueFont: '13px',
          photoWidth: '110px',
          photoHeight: '130px',
          gradingFont: '10px',
          gradingPadding: '3px 4px',
          tableMargin: '16px',
          tableHeaderPadding: '9px 14px',
          tableHeaderFont: '11.5px',
          tableCellPadding: '9px 14px',
          subjectFont: '13.5px',
          marksFont: '15px',
          highestMarkFont: '13.5px',
          badgePadding: '4px 12px',
          badgeFont: '12.5px',
          grandTotalPadding: '10px 14px',
          grandTotalFont: '13.5px',
          summaryMargin: '24px',
          summaryPadding: '10px',
          summaryValueFont: '15px',
          footerMarginTop: '28px',
          signatureSpacerHeight: '44px',
          signatureLineMargin: '5px',
          signatureLabelFont: '11.5px',
        };
      } else if (count <= 8) {
        return {
          cardPadding: '14px 18px',
          schoolNameFont: '21px',
          headerMargin: '8px',
          dividerMargin: '12px',
          studentSectionMargin: '12px',
          infoPadding: '3px 0',
          infoLabelFont: '10.5px',
          infoValueFont: '11.5px',
          photoWidth: '100px',
          photoHeight: '115px',
          gradingFont: '9.5px',
          gradingPadding: '2px 3px',
          tableMargin: '12px',
          tableHeaderPadding: '7px 12px',
          tableHeaderFont: '10.5px',
          tableCellPadding: '6.5px 12px',
          subjectFont: '12px',
          marksFont: '13.5px',
          highestMarkFont: '12.5px',
          badgePadding: '3px 10px',
          badgeFont: '11.5px',
          grandTotalPadding: '8px 12px',
          grandTotalFont: '12.5px',
          summaryMargin: '18px',
          summaryPadding: '8px',
          summaryValueFont: '14px',
          footerMarginTop: '22px',
          signatureSpacerHeight: '38px',
          signatureLineMargin: '4px',
          signatureLabelFont: '11px',
        };
      } else if (count <= 11) {
        return {
          cardPadding: '20px 24px',
          schoolNameFont: '22px',
          headerMargin: '10px',
          dividerMargin: '14px',
          studentSectionMargin: '14px',
          infoPadding: '3px 0',
          infoLabelFont: '10.5px',
          infoValueFont: '11.5px',
          photoWidth: '100px',
          photoHeight: '118px',
          gradingFont: '9px',
          gradingPadding: '2px 4px',
          tableMargin: '14px',
          tableHeaderPadding: '6px 12px',
          tableHeaderFont: '10.5px',
          tableCellPadding: '5px 12px',
          subjectFont: '11.5px',
          marksFont: '12.5px',
          highestMarkFont: '12px',
          badgePadding: '2px 9px',
          badgeFont: '11px',
          grandTotalPadding: '7px 12px',
          grandTotalFont: '12px',
          summaryMargin: '18px',
          summaryPadding: '8px',
          summaryValueFont: '13.5px',
          footerMarginTop: '20px',
          signatureSpacerHeight: '36px',
          signatureLineMargin: '4px',
          signatureLabelFont: '10.5px',
        };
      } else {
        return {
          cardPadding: '18px 24px',
          schoolNameFont: '21px',
          headerMargin: '8px',
          dividerMargin: '12px',
          studentSectionMargin: '12px',
          infoPadding: '2.5px 0',
          infoLabelFont: '10px',
          infoValueFont: '11px',
          photoWidth: '98px',
          photoHeight: '115px',
          gradingFont: '8.5px',
          gradingPadding: '2px 3px',
          tableMargin: '12px',
          tableHeaderPadding: '5.5px 10px',
          tableHeaderFont: '10px',
          tableCellPadding: '4px 10px',
          subjectFont: '11px',
          marksFont: '12px',
          highestMarkFont: '11.5px',
          badgePadding: '2px 8px',
          badgeFont: '10.5px',
          grandTotalPadding: '6px 10px',
          grandTotalFont: '11.5px',
          summaryMargin: '16px',
          summaryPadding: '7px',
          summaryValueFont: '13px',
          footerMarginTop: '18px',
          signatureSpacerHeight: '32px',
          signatureLineMargin: '4px',
          signatureLabelFont: '10.5px',
        };
      }
    };

    const dynamicConfig = getDynamicConfig(subjectCount);

    const studentInfoRows = [
      { label: 'Student Name', value: selectedStudent.name },
      { label: 'Student ID', value: selectedStudent.studentId || 'N/A' },
      { label: 'Exam Name', value: activeExamName },
      { label: 'Class', value: selectedStudent.class },
      { label: 'Roll Number', value: selectedStudent.roll },
      { label: 'Group / Section', value: extractGroupLabel(selectedStudent.group) || 'N/A' },
      { label: 'Academic Year', value: '2026-2027' },
      { label: "Father's Name", value: selectedStudent.fatherName || 'N/A' },
      { label: "Mother's Name", value: selectedStudent.motherName || 'N/A' },
    ];

    const activeSchoolLogo =
      schoolProfile?.logoUrl ||
      schoolProfile?.logo ||
      (typeof window !== 'undefined' ? window.localStorage.getItem('schoolLogo') : null) ||
      null;

    const activeBrandColor =
      schoolProfile?.themeColor ||
      schoolProfile?.primaryColor ||
      schoolProfile?.brandColor ||
      (typeof window !== 'undefined' ? window.localStorage.getItem('schoolThemeColor') : null) ||
      '#0284c7';

    /* ─────────────────────────────────────────────────────────────
       Professional Marksheet Print & PDF Download Functions
       ───────────────────────────────────────────────────────────── */
    const triggerProfessionalMarksheetPrint = () => {
      if (typeof window !== 'undefined') handlePrintMarkSheet();
    };

    const handleDownloadPdfFile = async () => {
      try {
        if (typeof window === 'undefined') return;

        if (!window.html2pdf) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });
        }

        const element = document.querySelector('.transcript-container');
        await ensureBengaliFontsLoaded();
        if (!element || containsBengali(element.textContent || '')) {
          await _triggerMarksheetPrint();
          return;
        }

        const studentName = (selectedStudent?.name || 'Student').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_');
        const className = (selectedStudent?.class || 'Class').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_');
        const rollNo = (selectedStudent?.roll || '0').toString().trim();
        const filename = `${studentName}_Official_Marksheet_Class${className}_Roll${rollNo}.pdf`;

        const isMobile = window.innerWidth < 820;

        if (isMobile) {
          // ── MOBILE: Dedicated Mobile PDF Download capture (1-page A4, no 2nd blank page) ──
          const prevZoom = element.style.zoom;
          const prevWebkitZoom = element.style.WebkitZoom;
          const prevWidth = element.style.width;
          const prevHeight = element.style.height;
          const prevMaxHeight = element.style.maxHeight;
          const prevMinHeight = element.style.minHeight;
          const prevMargin = element.style.margin;
          const prevBoxSizing = element.style.boxSizing;
          const prevOverflow = element.style.overflow;

          element.style.zoom = '1';
          element.style.WebkitZoom = '1';
          element.style.width = '794px';
          element.style.height = '1118px';
          element.style.maxHeight = '1118px';
          element.style.minHeight = '1118px';
          element.style.margin = '0 auto';
          element.style.boxSizing = 'border-box';
          element.style.overflow = 'hidden';

          await new Promise(resolve => setTimeout(resolve, 50));

          const mobileOpt = {
            margin: 0,
            filename: filename,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: {
              scale: 2,
              useCORS: true,
              allowTaint: true,
              logging: false,
              scrollY: 0,
              scrollX: 0,
              windowWidth: 794,
            },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
            pagebreak: { mode: ['avoid-all'] },
          };

          await window.html2pdf().set(mobileOpt).from(element).save();

          element.style.zoom = prevZoom;
          element.style.WebkitZoom = prevWebkitZoom;
          element.style.width = prevWidth;
          element.style.height = prevHeight;
          element.style.maxHeight = prevMaxHeight;
          element.style.minHeight = prevMinHeight;
          element.style.margin = prevMargin;
          element.style.boxSizing = prevBoxSizing;
          element.style.overflow = prevOverflow;

        } else {
          // ── DESKTOP: Reset zoom + A4 width (1-page A4, no 2nd blank page) ──
          const prevZoom      = element.style.zoom;
          const prevWebkitZ   = element.style.WebkitZoom;
          const prevWidth     = element.style.width;
          const prevHeight    = element.style.height;
          const prevMaxHeight = element.style.maxHeight;
          const prevMinHeight = element.style.minHeight;
          const prevMargin    = element.style.margin;
          const prevBoxSizing = element.style.boxSizing;
          const prevOverflow  = element.style.overflow;

          element.style.zoom      = '';
          element.style.WebkitZoom = '';
          element.style.width     = '794px';
          element.style.height    = '1118px';
          element.style.maxHeight = '1118px';
          element.style.minHeight = '1118px';
          element.style.margin    = '0 auto';
          element.style.boxSizing = 'border-box';
          element.style.overflow  = 'hidden';

          await new Promise(resolve => setTimeout(resolve, 50));

          const desktopOpt = {
            margin: 0,
            filename: filename,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: {
              scale: 2,
              useCORS: true,
              allowTaint: true,
              logging: false,
            },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
            pagebreak: { mode: ['avoid-all'] },
          };

          await window.html2pdf().set(desktopOpt).from(element).save();

          element.style.zoom      = prevZoom;
          element.style.WebkitZoom = prevWebkitZ;
          element.style.width     = prevWidth;
          element.style.height    = prevHeight;
          element.style.maxHeight = prevMaxHeight;
          element.style.minHeight = prevMinHeight;
          element.style.margin    = prevMargin;
          element.style.boxSizing = prevBoxSizing;
          element.style.overflow  = prevOverflow;
        }

      } catch (err) {
        console.warn('html2pdf direct save failed, falling back to window.print():', err);
        triggerProfessionalMarksheetPrint();
      }
    };

    return (
      <div className="mark-sheet-print-area-wrapper">
        {/* Official Certificate Marksheet Layout (Visible On Screen & Formatted For Print) */}
        <div>
          <PrintContainer
            title={`${activeExamName} — Report Card`}
            subtitle={`Class: ${selectedStudent.class} · Roll No: ${selectedStudent.roll}`}
            schoolName={resolveMarksheetInstitutionName(selectedStudent.class, selectedExamSession, schoolProfile)}
            eiinNumber={schoolProfile?.eiinNumber || window.localStorage.getItem('schoolEiinNumber')}
            location={schoolProfile?.location || window.localStorage.getItem('schoolLocation')}
            singlePageFit={true}
            showWatermark={false}
            hideDefaultHeader={true}
            showFooter={false}
            showTriggerButton={false}
          >
            <div
              className="transcript-container marksheet-card"
              style={{
                position: 'relative',
                overflow: 'visible',
                minHeight: '1110px',
                padding: dynamicConfig.cardPadding,
                backgroundColor: '#FFF2F2',
                background: '#FFF2F2',
                fontFamily: "'Times New Roman', Georgia, 'Merriweather', serif",
                color: '#0f172a',
                border: '4px double #1e3a8a',
                outline: '2px solid #b91c1c',
                outlineOffset: '-7px',
                borderRadius: '14px',
                boxShadow: '0 12px 45px rgba(30, 58, 138, 0.12), inset 0 0 0 1px rgba(255, 255, 255, 0.6)',
                display: 'flex',
                flexDirection: 'column',
                boxSizing: 'border-box',
                zoom: screenScale,
                WebkitZoom: screenScale,
              }}
            >
              {/* Background School Logo Watermark Layer */}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                  userSelect: 'none',
                  zIndex: 0,
                }}
              >
                {activeSchoolLogo ? (
                  <img
                    src={activeSchoolLogo}
                    alt="School Watermark"
                    style={{
                      width: '320px',
                      height: '320px',
                      objectFit: 'contain',
                      opacity: 0.07,
                    }}
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                ) : (
                  <div
                    style={{
                      transform: 'rotate(-25deg)',
                      opacity: 0.04,
                      fontSize: '32px',
                      fontWeight: '900',
                      color: '#1e3a8a',
                      textAlign: 'center',
                      lineHeight: '1.8',
                    }}
                  >
                    {resolveMarksheetInstitutionName(selectedStudent.class, selectedExamSession, schoolProfile).toUpperCase()}
                  </div>
                )}
              </div>

              <div
                className="transcript-content-body"
                style={{
                  position: 'relative',
                  zIndex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  flex: 1,
                  width: '100%',
                  boxSizing: 'border-box',
                }}
              >
                {/* Header Section — Centered */}
                <div className="transcript-header-section" style={{ textAlign: 'center', marginBottom: dynamicConfig.headerMargin }}>
                  {(() => {
                    const resolvedInstName = resolveMarksheetInstitutionName(selectedStudent.class, selectedExamSession, schoolProfile);
                    return (
                      <h1
                        className={`transcript-school-name ${containsBengali(resolvedInstName) ? 'bengali-serif-safe' : ''}`}
                        style={getBengaliSafeStyle(resolvedInstName, {
                          margin: 0,
                          fontSize: dynamicConfig.schoolNameFont,
                          fontWeight: '900',
                          color: '#1e3a8a',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          wordBreak: 'break-word',
                          overflowWrap: 'anywhere',
                        })}
                      >
                        {resolvedInstName}
                      </h1>
                    );
                  })()}
                  {(schoolProfile?.location || window.localStorage.getItem('schoolLocation')) && (
                    <p
                      className={`transcript-school-location ${containsBengali(schoolProfile?.location || window.localStorage.getItem('schoolLocation')) ? 'bengali-serif-safe' : ''}`}
                      style={getBengaliSafeStyle(schoolProfile?.location || window.localStorage.getItem('schoolLocation'), {
                        margin: '4px 0 2px',
                        fontSize: '12px',
                        color: '#334155',
                        fontWeight: '600',
                        wordBreak: 'break-word',
                      })}
                    >
                      📍 {schoolProfile?.location || window.localStorage.getItem('schoolLocation')}
                    </p>
                  )}
                  {(schoolProfile?.eiinNumber || window.localStorage.getItem('schoolEiinNumber')) && (
                    <p className="transcript-school-eiin" style={{ margin: '2px 0 4px', fontSize: '12px', fontWeight: '700', color: '#1e293b', fontFamily: MARKSHEET_SERIF_FONT }}>
                      EIIN: {schoolProfile?.eiinNumber || window.localStorage.getItem('schoolEiinNumber')}
                    </p>
                  )}
                  <div
                    className={`transcript-exam-title ${containsBengali(activeExamName) ? 'bengali-serif-safe' : ''}`}
                    style={getBengaliSafeStyle(activeExamName, {
                      fontSize: containsBengali(activeExamName) ? '15.5px' : '14px',
                      fontWeight: '800',
                      color: '#1e3a8a',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      marginTop: '4px',
                      wordBreak: 'break-word',
                      overflowWrap: 'anywhere',
                    })}
                  >
                    {activeExamName}
                  </div>
                  <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#475569', fontWeight: '600', fontFamily: "'Times New Roman', Georgia, serif" }}>
                    Date: {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                </div>

                {/* Horizontal Navy Line */}
                <div style={{ borderBottom: '2px solid #1e3a8a', marginBottom: dynamicConfig.dividerMargin }} />

                {/* Student Details Grid, Grading System & Photo */}
                <div className="transcript-student-section" style={{ marginBottom: dynamicConfig.studentSectionMargin }}>
                  {/* Left Student Info Fields with dotted borders */}
                  <div className="transcript-student-grid">
                    {studentInfoRows.map((info, idx) => (
                      <div key={idx} className="transcript-info-field" style={{ padding: dynamicConfig.infoPadding, borderBottom: '1px dashed #94a3b8' }}>
                        <span className="transcript-info-label" style={{ fontSize: dynamicConfig.infoLabelFont, color: '#1e3a8a', fontWeight: '700', fontFamily: "'Times New Roman', Georgia, serif", letterSpacing: '0.5px' }}>
                          {info.label}
                        </span>
                        <span
                          className={`transcript-info-value ${containsBengali(info.value) ? 'bengali-serif-safe' : ''}`}
                          style={getBengaliSafeStyle(info.value, {
                            fontSize: dynamicConfig.infoValueFont,
                            color: '#0f172a',
                            fontWeight: '800',
                          })}
                        >
                          {info.value}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Middle: Grading System Reference Table */}
                  <div className="transcript-grading-box">
                    <div className="transcript-grading-header">
                      Grading System
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', fontSize: dynamicConfig.gradingFont, fontFamily: "'Times New Roman', Georgia, serif" }}>
                      <thead>
                        <tr style={{ background: '#1e3a8a', borderBottom: '1.5px solid #1e3a8a' }}>
                          <th style={{ padding: dynamicConfig.gradingPadding, color: '#ffffff', fontWeight: '800', fontSize: dynamicConfig.gradingFont, borderRight: '1px solid #ffffff', fontFamily: "'Times New Roman', Georgia, serif" }}>Class Interval</th>
                          <th style={{ padding: dynamicConfig.gradingPadding, color: '#ffffff', fontWeight: '800', fontSize: dynamicConfig.gradingFont, borderRight: '1px solid #ffffff', fontFamily: "'Times New Roman', Georgia, serif" }}>Grade</th>
                          <th style={{ padding: dynamicConfig.gradingPadding, color: '#ffffff', fontWeight: '800', fontSize: dynamicConfig.gradingFont, fontFamily: "'Times New Roman', Georgia, serif" }}>G.P.</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#1e293b', borderRight: '1px solid #cbd5e1' }}>80-100</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '800', color: '#6d28d9', borderRight: '1px solid #cbd5e1' }}>A+</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#0f172a' }}>5.00</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#1e293b', borderRight: '1px solid #cbd5e1' }}>70-79</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '800', color: '#1d4ed8', borderRight: '1px solid #cbd5e1' }}>A</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#0f172a' }}>4.00</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#1e293b', borderRight: '1px solid #cbd5e1' }}>60-69</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '800', color: '#0369a1', borderRight: '1px solid #cbd5e1' }}>A-</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#0f172a' }}>3.5</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#1e293b', borderRight: '1px solid #cbd5e1' }}>50-59</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '800', color: '#15803d', borderRight: '1px solid #cbd5e1' }}>B</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#0f172a' }}>3.00</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#1e293b', borderRight: '1px solid #cbd5e1' }}>40-49</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '800', color: '#b45309', borderRight: '1px solid #cbd5e1' }}>C</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#0f172a' }}>2.00</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#1e293b', borderRight: '1px solid #cbd5e1' }}>33-40</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '800', color: '#c2410c', borderRight: '1px solid #cbd5e1' }}>D</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#0f172a' }}>1.00</td>
                        </tr>
                        <tr>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#1e293b', borderRight: '1px solid #cbd5e1' }}>0-32</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '800', color: '#b91c1c', borderRight: '1px solid #cbd5e1' }}>F</td>
                          <td style={{ padding: dynamicConfig.gradingPadding, fontWeight: '700', color: '#0f172a' }}>0.00</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Right Photo Card */}
                  <div className="transcript-photo-box" style={{ width: dynamicConfig.photoWidth, height: dynamicConfig.photoHeight }}>
                    {selectedStudent.profilePic ? (
                      <img src={selectedStudent.profilePic} alt="Student" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div className="transcript-photo-placeholder" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#0284c7' }}>
                        <svg width="36" height="36" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                        </svg>
                        <span style={{ fontSize: '10px', fontWeight: '800', color: '#64748b', marginTop: '2px', letterSpacing: '0.5px' }}>PHOTO</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Subject Performance Table */}
                <div className="transcript-table-container" style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box', marginBottom: dynamicConfig.tableMargin, border: '1.5px solid #1e3a8a', borderRadius: '8px', overflow: 'hidden', background: '#ffffff', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                  <table className="transcript-performance-table" style={{ width: '100%', maxWidth: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', textAlign: 'left', background: '#ffffff' }}>
                    <colgroup>
                      <col style={{ width: '34%' }} />
                      <col style={{ width: '22%' }} />
                      <col style={{ width: '14%' }} />
                      <col style={{ width: '13%' }} />
                      <col style={{ width: '17%' }} />
                    </colgroup>
                    <thead>
                      <tr style={{ background: '#1e3a8a' }}>
                        <th style={{ padding: dynamicConfig.tableHeaderPadding, color: '#ffffff', background: '#1e3a8a', fontWeight: '800', fontSize: dynamicConfig.tableHeaderFont, textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1.5px solid #1e3a8a', fontFamily: "'Times New Roman', Georgia, serif" }}>SUBJECT</th>
                        <th style={{ padding: dynamicConfig.tableHeaderPadding, color: '#ffffff', background: '#1e3a8a', fontWeight: '800', fontSize: dynamicConfig.tableHeaderFont, textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'center', borderBottom: '1.5px solid #1e3a8a', fontFamily: "'Times New Roman', Georgia, serif" }}>MARKS</th>
                        <th style={{ padding: dynamicConfig.tableHeaderPadding, color: '#ffffff', background: '#1e3a8a', fontWeight: '800', fontSize: dynamicConfig.tableHeaderFont, textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'center', borderBottom: '1.5px solid #1e3a8a', fontFamily: "'Times New Roman', Georgia, serif" }}>HIGHEST</th>
                        <th style={{ padding: dynamicConfig.tableHeaderPadding, color: '#ffffff', background: '#1e3a8a', fontWeight: '800', fontSize: dynamicConfig.tableHeaderFont, textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'center', borderBottom: '1.5px solid #1e3a8a', fontFamily: "'Times New Roman', Georgia, serif" }}>GRADE</th>
                        <th style={{ padding: dynamicConfig.tableHeaderPadding, color: '#ffffff', background: '#1e3a8a', fontWeight: '800', fontSize: dynamicConfig.tableHeaderFont, textTransform: 'uppercase', letterSpacing: '0.5px', textAlign: 'center', borderBottom: '1.5px solid #1e3a8a', fontFamily: "'Times New Roman', Georgia, serif" }}>STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportCardSubjectList.map((subject, idx) => {
                        const rule = selectedExamSession?.subjectRules?.[subject.subject] || { totalMarks: 100, passMarks: 33 };
                        const resolved = resolveRuleTotals(rule);
                        const hasCqMcqData = !subject.isPending && subject.cqMarks != null && Number.isFinite(Number(subject.cqMarks));
                        const hasMcq = resolved.hasMcq && subject.mcqMarks != null;
                        const highestMark = subject.highestMark ?? subject.highestMarks ?? highestMarksMap[subject.subject] ?? (!subject.isPending ? (subject.marks ?? '—') : '—');

                        return (
                          <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                            <td
                              className={containsBengali(subject.subject) ? 'bengali-serif-safe' : ''}
                              style={getBengaliSafeStyle(subject.subject, {
                                padding: dynamicConfig.tableCellPadding,
                                fontSize: dynamicConfig.subjectFont,
                                fontWeight: '700',
                                color: '#0f172a',
                              })}
                            >
                              {subject.subject}
                              {selectedExamSession?.optionalSnapshot?.optionalSubjectEnabled &&
                                (selectedExamSession.optionalSnapshot.optionalSubjects || []).some(
                                  (o) => String(o.subjectName || '').trim().toLowerCase() === String(subject.subject || '').trim().toLowerCase()
                                ) && (
                                  <span style={{
                                    marginLeft: 6,
                                    fontSize: '9.5px',
                                    padding: '1px 6px',
                                    borderRadius: 6,
                                    background: '#e0e7ff',
                                    color: '#3730a3',
                                    fontWeight: 800,
                                    fontFamily: 'system-ui, sans-serif',
                                  }}>
                                    Optional
                                  </span>
                                )}
                            </td>
                            <td style={{ padding: dynamicConfig.tableCellPadding, textAlign: 'center', fontFamily: "'Times New Roman', Georgia, serif" }}>
                              {subject.isPending ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#64748b', fontWeight: '700' }}>
                                  — <span style={{ fontSize: '9.5px', background: '#fffbebe6', color: '#92400e', padding: '1px 6px', borderRadius: '4px', border: '1px solid #f59e0b', fontWeight: '800', fontFamily: "'Times New Roman', Georgia, serif" }}>Pending</span>
                                </span>
                              ) : (
                                <>
                                  <div>
                                    <span style={{ fontSize: dynamicConfig.marksFont, fontWeight: '800', color: '#1d4ed8' }}>{subject.marks}</span>
                                    <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: '600', marginLeft: '2px' }}>/{resolved.totalMarks}</span>
                                  </div>
                                  {hasCqMcqData && (
                                    <div style={{ fontSize: '9.5px', color: '#64748b', fontWeight: '600', marginTop: '1px' }}>
                                      CQ:{subject.cqMarks}/{rule.cqTotal ?? 70}
                                      {hasMcq && ` MCQ:${subject.mcqMarks}/${rule.mcqTotal ?? 30}`}
                                    </div>
                                  )}
                                </>
                              )}
                            </td>
                            <td style={{ padding: dynamicConfig.tableCellPadding, textAlign: 'center' }}>
                              <span style={{ fontSize: dynamicConfig.highestMarkFont, fontWeight: '800', color: '#0f172a' }}>
                                {highestMark}
                              </span>
                            </td>
                            <td style={{ padding: dynamicConfig.tableCellPadding, textAlign: 'center' }}>
                              {subject.isPending ? (
                                <span style={{ display: 'inline-block', padding: '2px 6px', borderRadius: '6px', background: '#f1f5f9', color: '#94a3b8', fontSize: '11px', fontWeight: '700' }}>
                                  —
                                </span>
                              ) : (
                                <span style={{
                                  display: 'inline-block',
                                  padding: dynamicConfig.badgePadding,
                                  borderRadius: '6px',
                                  background: {
                                    'A+': '#6d28d9',
                                    'A': '#1d4ed8',
                                    'A-': '#0369a1',
                                    'B': '#15803d',
                                    'C': '#b45309',
                                    'D': '#c2410c',
                                    'F': '#b91c1c',
                                  }[subject.grade] || '#6d28d9',
                                  color: '#fff',
                                  fontSize: dynamicConfig.badgeFont,
                                  fontWeight: '800',
                                  minWidth: '28px',
                                  textAlign: 'center',
                                }}>
                                  {subject.grade}
                                </span>
                              )}
                            </td>
                            <td style={{ padding: dynamicConfig.tableCellPadding, textAlign: 'center' }}>
                              {subject.isPending ? (
                                <span style={{
                                  display: 'inline-block',
                                  padding: '2px 10px',
                                  borderRadius: '20px',
                                  background: '#fef3c7',
                                  color: '#d97706',
                                  border: '1px solid #fcd34d',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                }}>
                                  Pending
                                </span>
                              ) : (
                                <span style={{
                                  display: 'inline-block',
                                  padding: '2px 10px',
                                  borderRadius: '20px',
                                  background: subject.status === 'Fail' ? '#fee2e2' : '#dcfce7',
                                  color: subject.status === 'Fail' ? '#b91c1c' : '#15803d',
                                  border: subject.status === 'Fail' ? '1px solid #fca5a5' : '1px solid #86efac',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                }}>
                                  {subject.status}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}

                      {/* Grand Total Footer Row */}
                      <tr className="transcript-grand-total-row" style={{ background: '#ffffff', borderTop: '2px solid #0f172a' }}>
                        <td style={{ padding: dynamicConfig.grandTotalPadding, fontWeight: '800', fontSize: dynamicConfig.grandTotalFont, color: '#0f172a' }}>
                          Grand Total
                        </td>
                        <td style={{ padding: dynamicConfig.grandTotalPadding, textAlign: 'center', fontWeight: '800', fontSize: dynamicConfig.grandTotalFont, color: '#0f172a' }}>
                          {resultSummary.totalMarks} <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '500' }}>/{resultSummary.maxMarks}</span>
                        </td>
                        <td style={{ padding: dynamicConfig.grandTotalPadding, textAlign: 'center', fontWeight: '800', fontSize: dynamicConfig.grandTotalFont, color: '#0f172a' }}>
                          {classHighestTotalMarks ?? '—'}
                        </td>
                        <td style={{ padding: dynamicConfig.grandTotalPadding }} />
                        <td style={{ padding: dynamicConfig.grandTotalPadding }} />
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* 5 Summary Metric Cards */}
                <div className="transcript-summary-grid" style={{ marginBottom: dynamicConfig.summaryMargin }}>
                  <div className="transcript-summary-cell" style={{ padding: dynamicConfig.summaryPadding }}>
                    <div className="transcript-summary-label" style={{ color: '#1e3a8a', fontWeight: '700', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      PERCENTAGE
                    </div>
                    <div className="transcript-summary-value" style={{ fontSize: dynamicConfig.summaryValueFont, color: '#0f172a', fontWeight: '800', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      {resultSummary.percentage.toFixed(1)}%
                    </div>
                  </div>

                  <div className="transcript-summary-cell" style={{ padding: dynamicConfig.summaryPadding }}>
                    <div className="transcript-summary-label" style={{ color: '#1e3a8a', fontWeight: '700', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      PROFICIENCY
                    </div>
                    <div className="transcript-summary-value" style={{ fontSize: dynamicConfig.summaryValueFont, color: '#0f172a', fontWeight: '800', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      {!selectedStudent.isComplete ? 'Result Pending' : (resultSummary.status === 'Fail' ? 'Needs Improvement' : (resultSummary.proficiency || 'Outstanding'))}
                    </div>
                  </div>

                  <div className="transcript-summary-cell" style={{ padding: dynamicConfig.summaryPadding }}>
                    <div className="transcript-summary-label" style={{ color: '#1e3a8a', fontWeight: '700', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      {resultSummary.isOptionalMode ? 'FINAL GRADE (GPA)' : 'GRADE (GPA)'}
                    </div>
                    <div className="transcript-summary-value" style={{ fontSize: dynamicConfig.summaryValueFont, color: '#0f172a', fontWeight: '800', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      {!selectedStudent.isComplete ? 'Pending' : (resultSummary.status === 'Fail' ? 'F (0.00)' : `${resultSummary.averageGrade} (${resultSummary.gradePoint.toFixed(2)})`)}
                    </div>
                    {resultSummary.isOptionalMode && selectedStudent.isComplete && (
                      <div style={{ fontSize: '10px', color: '#475569', marginTop: 2, fontWeight: 700 }}>
                        Base: {Number(resultSummary.baseGpa || 0).toFixed(2)} + Bonus: {Number(resultSummary.optionalBonus || 0).toFixed(2)}
                      </div>
                    )}
                  </div>

                  <div className="transcript-summary-cell" style={{ padding: dynamicConfig.summaryPadding }}>
                    <div className="transcript-summary-label" style={{ color: '#1e3a8a', fontWeight: '700', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      CLASS RANK
                    </div>
                    <div className="transcript-summary-value" style={{ fontSize: dynamicConfig.summaryValueFont, color: '#0f172a', fontWeight: '800', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      {!selectedStudent.isComplete ? 'N/A' : (selectedStudent.position ? `#${selectedStudent.position}` : 'N/A')}
                    </div>
                  </div>

                  <div className="transcript-summary-cell" style={{ padding: dynamicConfig.summaryPadding }}>
                    <div className="transcript-summary-label" style={{ color: '#1e3a8a', fontWeight: '700', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      TOTAL STUDENTS
                    </div>
                    <div className="transcript-summary-value" style={{ fontSize: dynamicConfig.summaryValueFont, color: '#0f172a', fontWeight: '800', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      {rankedFilteredResults.length || '—'}
                    </div>
                  </div>
                </div>

                {/* Bottom Signatures Section */}
                <div
                  className="transcript-footer"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 'clamp(6px, 2vw, 24px)',
                    alignItems: 'end',
                    marginTop: dynamicConfig.footerMarginTop,
                    paddingTop: '8px',
                    marginBottom: '4px',
                    width: '100%',
                    boxSizing: 'border-box',
                  }}
                >
                  {/* Column 1: Class Teacher */}
                  <div className="transcript-signature-col" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
                    <div className="transcript-signature-spacer" style={{ height: dynamicConfig.signatureSpacerHeight, minHeight: dynamicConfig.signatureSpacerHeight, width: '100%' }} />
                    <div className="transcript-signature-line" style={{ width: '100%', maxWidth: '180px', borderTop: '1.5px solid #1e3a8a', marginBottom: dynamicConfig.signatureLineMargin }} />
                    <span className="transcript-signature-label" style={{ fontSize: dynamicConfig.signatureLabelFont, fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.3px', textAlign: 'center', wordBreak: 'break-word', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      Class Teacher
                    </span>
                  </div>

                  {/* Column 2: Guardian */}
                  <div className="transcript-signature-col" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
                    <div className="transcript-signature-spacer" style={{ height: dynamicConfig.signatureSpacerHeight, minHeight: dynamicConfig.signatureSpacerHeight, width: '100%' }} />
                    <div className="transcript-signature-line" style={{ width: '100%', maxWidth: '180px', borderTop: '1.5px solid #1e3a8a', marginBottom: dynamicConfig.signatureLineMargin }} />
                    <span className="transcript-signature-label" style={{ fontSize: dynamicConfig.signatureLabelFont, fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.3px', textAlign: 'center', wordBreak: 'break-word', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      Guardian
                    </span>
                  </div>

                  {/* Column 3: Head Teacher */}
                  <div className="transcript-signature-col" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
                    <div className="transcript-signature-spacer" style={{ height: dynamicConfig.signatureSpacerHeight, minHeight: dynamicConfig.signatureSpacerHeight, width: '100%' }} />
                    <div className="transcript-signature-line" style={{ width: '100%', maxWidth: '180px', borderTop: '1.5px solid #1e3a8a', marginBottom: dynamicConfig.signatureLineMargin }} />
                    <span className="transcript-signature-label" style={{ fontSize: dynamicConfig.signatureLabelFont, fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.3px', textAlign: 'center', wordBreak: 'break-word', fontFamily: "'Times New Roman', Georgia, serif" }}>
                      Head Teacher
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </PrintContainer>
        </div>
      </div>
    );
  };

  const renderConfigureExamModal = () => {
    if (!showConfigModal) return null;
    const editExamId = editingExam ? (editingExam.examId || editingExam.id || editingExam.key) : null;
    const editHasResults = editingExam
      ? allResults.some((r) => {
          const rExam = String(r?.examId || r?.term || 'current').trim().toLowerCase();
          const tExam = String(editExamId || '').trim().toLowerCase();
          const rClass = String(r?.class || '').trim().toLowerCase();
          const tClass = String(editingExam?.targetClass || '').trim().toLowerCase();
          return rExam === tExam && (!tClass || rClass === tClass);
        })
      : false;

    return (
      <ConfigureExamModal
        classes={classes}
        optionalConfig={optionalConfig}
        groupSubjectsDocs={groupSubjectsDocs}
        existingResults={allResults}
        initialExam={editingExam}
        hasEnteredResults={editHasResults}
        actorName={user?.name || user?.userId || 'Admin'}
        onClose={() => {
          setShowConfigModal(false);
          setEditingExam(null);
        }}
        onSave={async (savedExam, meta = {}) => {
          const isEdit = meta?.mode === 'edit' && Boolean(editingExam);
          const resolvedId = isEdit ? (editingExam.examId || editingExam.id || editingExam.key) : savedExam.examId;
          const classClean = sanitizeExamAgainstClassSubjects({
            ...(isEdit ? editingExam : {}),
            ...savedExam,
            examId: resolvedId,
            id: resolvedId,
            key: resolvedId,
          }, classes);
          const editResultsForExam = (allResults || []).filter((r) => {
            if (!r) return false;
            const rEx = String(r.examId || r.term || 'current').trim().toLowerCase();
            return rEx === String(resolvedId || '').trim().toLowerCase();
          });
          const finalExam = sanitizeExamAgainstOptionalConfig(
            classClean,
            optionalConfig,
            classes,
            groupSubjectsDocs,
            editResultsForExam
          ).exam;

          try {
            await ensureFirebaseAuth();
            await saveExamSession(finalExam, activeSchoolId);
          } catch (err) {
            console.warn('Firestore write warning (exam saved locally):', err?.message || err);
          }

          const nextExamSessions = isEdit
            ? (() => {
                let replaced = false;
                const mapped = (examSessions || []).map((e) => {
                  if ((e.examId || e.id || e.key) === resolvedId) {
                    replaced = true;
                    return finalExam;
                  }
                  return e;
                });
                return replaced ? mapped : [...mapped, finalExam];
              })()
            : [...(examSessions || []).filter((e) => (e.examId || e.id || e.key) !== resolvedId), finalExam];

          setExamSessions(nextExamSessions);
          saveStoredExamSessions(nextExamSessions, activeSchoolId);
          saveTeacherPanelData({ examSessions: nextExamSessions }, activeSchoolId).catch(() => { });

          if (selectedExamSession && (selectedExamSession.examId || selectedExamSession.id || selectedExamSession.key) === resolvedId) {
            setSelectedExamSession(finalExam);
          }

          if (!isEdit) {
            setDeletedExamKeys((prev) => {
              const next = prev.filter((k) =>
                k !== finalExam.examId &&
                k !== `${finalExam.examId}::${finalExam.targetClass}` &&
                k !== `${finalExam.name}::${finalExam.targetClass}`
              );
              if (typeof window !== 'undefined' && window.localStorage) {
                const storageKey = activeSchoolId ? `progga_deleted_exams_${activeSchoolId}` : 'progga_deleted_exams';
                window.localStorage.setItem(storageKey, JSON.stringify(next));
              }
              return next;
            });
            openExamInView(finalExam, { replace: true });
            showAlert('Exam Session configured successfully!', 'Success', 'success');
          } else {
            if (selectedExamSession && (selectedExamSession.examId || selectedExamSession.id || selectedExamSession.key) === resolvedId) {
              setSelectedExamSession(finalExam);
            }
            showAlert(`Examination "${finalExam.name}" updated successfully!`, 'Examination Updated', 'success');
          }

          setShowConfigModal(false);
          setEditingExam(null);
        }}
      />
    );
  };

  // Branch Filter Tab State
  const [activeBranchTab, setActiveBranchTab] = useState('all');

  const selectedStudentIndex = useMemo(() => {
    if (!selectedStudentKey || !rankedFilteredResults) return -1;
    return rankedFilteredResults.findIndex((s) => s.key === selectedStudentKey);
  }, [selectedStudentKey, rankedFilteredResults]);

  const prevStudent = selectedStudentIndex > 0 ? rankedFilteredResults[selectedStudentIndex - 1] : null;
  const nextStudent = selectedStudentIndex >= 0 && selectedStudentIndex < rankedFilteredResults.length - 1 ? rankedFilteredResults[selectedStudentIndex + 1] : null;

  const handleCreateQuickPreset = async () => {
    const targetClass = classOptions[0] || (classes && classes[0]?.className) || 'Class 10';
    const branchKey = getBranchKeyByClass(targetClass) || 'high-school';
    const examName = 'Annual Examination 2026';
    const activeRules = {
      'Bangla': { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
      'English': { cqTotal: 100, cqPass: 33, mcqTotal: 0, mcqPass: 0, hasMcq: false },
      'Mathematics': { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
      'Science': { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
    };
    const examId = `annual-exam-${branchKey}-${String(targetClass).toLowerCase().replace(/[\s_]+/g, '-')}`;
    const newExam = {
      examId,
      key: examId,
      branchKey,
      name: examName,
      targetClass,
      targetGroup: 'General',
      subjectRules: activeRules,
    };

    try {
      await ensureFirebaseAuth();
      await saveExamSession(newExam, activeSchoolId);
    } catch (err) {
      console.warn('Firestore write warning:', err);
    }

    setExamSessions((prev) => {
      const next = [...prev.filter((e) => (e.examId || e.id || e.key) !== newExam.examId), newExam];
      saveStoredExamSessions(next, activeSchoolId);
      saveTeacherPanelData({ examSessions: next }, activeSchoolId).catch(() => { });
      return next;
    });

    openExamInView(newExam);
    showAlert(`Standard exam configuration "${examName}" created for ${targetClass}!`, 'Exam Configured', 'success');
  };

  const renderExamDirectory = () => {
    const totalExamsCount = examsWithResults.length;
    const allEnrolledStudentsWithResults = new Set();
    examsWithResults.forEach((exam) => {
      const summary = getExamEvaluationSummary(exam, allResults, safeClasses);
      summary.evaluatedStudentKeys.forEach((k) => allEnrolledStudentsWithResults.add(k));
    });

    const activeBranchKeys = getActiveBranchKeys(schoolProfile);
    const filteredBranchKeys = activeBranchTab === 'all'
      ? activeBranchKeys
      : activeBranchKeys.filter((k) => k === activeBranchTab);

    return (
      <div style={{ padding: '4px 0' }} className="erv-animate-fade-in">
        {/* KPI Statistics Ribbon */}
        <div className="erv-kpi-grid">
          <div className="erv-kpi-card">
            <div className="erv-kpi-icon" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
              📊
            </div>
            <div>
              <div className="erv-kpi-label">Active Exams</div>
              <div className="erv-kpi-value">{totalExamsCount}</div>
              <div className="erv-kpi-desc">{examSessions.length} sessions configured</div>
            </div>
          </div>

          <div className="erv-kpi-card">
            <div className="erv-kpi-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
              👥
            </div>
            <div>
              <div className="erv-kpi-label">Students Evaluated</div>
              <div className="erv-kpi-value">{allEnrolledStudentsWithResults.size}</div>
              <div className="erv-kpi-desc">Across all branches</div>
            </div>
          </div>

          <div className="erv-kpi-card">
            <div className="erv-kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              📋
            </div>
            <div>
              <div className="erv-kpi-label">Total Marks Recorded</div>
              <div className="erv-kpi-value">{allResults.length}</div>
              <div className="erv-kpi-desc">Subject evaluation rows</div>
            </div>
          </div>

          <div className="erv-kpi-card">
            <div className="erv-kpi-icon" style={{ background: '#fef3c7', color: '#b45309' }}>
              🎓
            </div>
            <div>
              <div className="erv-kpi-label">Grading System</div>
              <div className="erv-kpi-value">GPA 5.00</div>
              <div className="erv-kpi-desc">Board Standard Scales</div>
            </div>
          </div>
        </div>

        {/* Branch Filter Tabs (When multiple branches exist) */}
        {activeBranchKeys.length > 1 && (
          <div className="erv-tabs-container">
            <button
              type="button"
              className={`erv-tab-pill ${activeBranchTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveBranchTab('all')}
            >
              🏛️ All Branches <span className="erv-tab-badge">{totalExamsCount}</span>
            </button>
            {activeBranchKeys.map((bKey) => {
              const bInfo = SCHOOL_BRANCHES[bKey];
              const bExamsCount = examsWithResults.filter(
                (e) => (e.branchKey || getBranchKeyByClass(e.targetClass || e)) === bKey
              ).length;
              return (
                <button
                  key={bKey}
                  type="button"
                  className={`erv-tab-pill ${activeBranchTab === bKey ? 'active' : ''}`}
                  onClick={() => setActiveBranchTab(bKey)}
                >
                  <span>{bInfo?.emoji || '🏫'}</span>
                  <span>{bInfo?.name || bKey}</span>
                  <span className="erv-tab-badge">{bExamsCount}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Directory Header Bar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>📊</span> Registered Academic Exams Directory
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>
              Select an exam session to view complete tabulations, student rankings, and download official marksheets.
            </p>
          </div>

          {!readOnly && (
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setShowConfigModal(true)}
                className="erv-btn-primary"
              >
                <span>+</span> Configure New Exam
              </button>
            </div>
          )}
        </div>

        {/* Mode A: Initial Skeleton (150ms threshold when no cached exams) | Empty State | Directory */}
        {showExamDirectorySkeleton ? (
          <ExamDirectorySkeleton count={4} />
        ) : examsWithResults.length === 0 ? (
          <div className="erv-onboarding-hub">
            <div className="erv-onboarding-badge">
              🎓 Academic Examination Suite
            </div>
            <h2 className="erv-onboarding-title">
              Welcome to Exam Results &amp; Marksheet Management
            </h2>
            <p className="erv-onboarding-sub">
              Define custom CQ/MCQ grading rules, enter student marks seamlessly, and generate high-resolution official Bangladesh board-standard marksheets with one click.
            </p>

            {/* 3 Step Interactive Workflow Cards */}
            <div className="erv-steps-grid">
              <div className="erv-step-card">
                <div className="erv-step-number">1</div>
                <h4 className="erv-step-title">⚙️ Configure Exam Structure</h4>
                <p className="erv-step-desc">
                  Set exam title (e.g. 1st Term, Half-Yearly, Annual), target class, group, and CQ/MCQ pass-fail marks per subject.
                </p>
              </div>

              <div className="erv-step-card">
                <div className="erv-step-number">2</div>
                <h4 className="erv-step-title">📝 Record Student Marks</h4>
                <p className="erv-step-desc">
                  Enter student marks in bulk or single entries with real-time GPA, total, and Bangladesh letter grade calculations.
                </p>
              </div>

              <div className="erv-step-card">
                <div className="erv-step-number">3</div>
                <h4 className="erv-step-title">📄 Generate Marksheets &amp; PDF</h4>
                <p className="erv-step-desc">
                  Download official A4 portrait marksheets with school watermark seal, class rankings, and printable tabulation sheets.
                </p>
              </div>
            </div>

            {/* Action CTA Buttons */}
            {!readOnly && (
              <div className="erv-onboarding-cta-row">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(true)}
                  className="erv-btn-primary"
                  style={{ padding: '12px 28px', fontSize: '14.5px' }}
                >
                  + Configure Your First Exam
                </button>

                <button
                  type="button"
                  onClick={handleCreateQuickPreset}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 22px',
                    borderRadius: '10px',
                    border: '1.5px solid #bfdbfe',
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    fontWeight: '700',
                    fontSize: '14px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#dbeafe')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#eff6ff')}
                >
                  ⚡ Quick Standard Annual Exam Preset
                </button>
              </div>
            )}
          </div>
        ) : (
          /* ── Branch-grouped directory ── */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            {filteredBranchKeys.map((branchKey) => {
              const branch = SCHOOL_BRANCHES[branchKey] || {
                name: branchKey,
                emoji: '🏫',
                color: '#2563eb',
                gradientFrom: '#1e3a8a',
                gradientTo: '#2563eb',
              };

              const branchExams = examsWithResults.filter(
                (exam) => (exam.branchKey || getBranchKeyByClass(exam.targetClass || exam)) === branchKey
              );

              const branchStudentSet = new Set();
              branchExams.forEach((exam) => {
                const summary = getExamEvaluationSummary(exam, allResults, safeClasses);
                summary.evaluatedStudentKeys.forEach((k) => branchStudentSet.add(k));
              });

              return (
                <div key={branchKey} style={{ background: '#ffffff', borderRadius: '18px', border: '1.5px solid #e2e8f0', padding: '20px', boxShadow: '0 4px 16px rgba(15,23,42,0.04)' }}>
                  {/* Branch Section Header Banner */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    marginBottom: 20,
                    padding: '14px 20px',
                    background: `linear-gradient(135deg, ${branch.gradientFrom}, ${branch.gradientTo})`,
                    borderRadius: 14,
                    boxShadow: '0 4px 14px rgba(37,99,235,0.18)',
                  }}>
                    <span style={{ fontSize: 24, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }}>{branch.emoji}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#ffffff', letterSpacing: '-0.01em' }}>{branch.name}</div>
                      <div style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.85)', marginTop: 2, fontWeight: 600 }}>
                        {branchExams.length} Active Exam Session{branchExams.length !== 1 ? 's' : ''}
                        {' · '}{branchStudentSet.size} Student Result Record{branchStudentSet.size !== 1 ? 's' : ''}
                      </div>
                    </div>
                    {branchExams.length === 0 && (
                      <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)', fontWeight: 700, background: 'rgba(0,0,0,0.15)', padding: '4px 10px', borderRadius: '20px' }}>
                        No results yet
                      </span>
                    )}
                  </div>

                  {/* Exam cards for this branch */}
                  {branchExams.length === 0 ? (
                    <div style={{ background: '#f8fafc', padding: '28px 24px', borderRadius: 14, border: '1.5px dashed #cbd5e1', textAlign: 'center', fontSize: 13.5, color: '#64748b', fontWeight: 600 }}>
                      No exam results have been entered for this institution yet. Click &quot;+ Configure New Exam&quot; to begin.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '18px' }}>
                      {branchExams.map((exam) => {
                        const evalSummary = getExamEvaluationSummary(exam, allResults, safeClasses);
                        const {
                          groupScope,
                          eligibleResults: resultsForExam,
                          evaluatedCount,
                          totalEligible: enrolledTotal,
                          evalPercent,
                        } = evalSummary;
                        const evaluatedSubjects = getExamActiveSubjects(exam, resultsForExam, safeClasses, optionalConfig, groupSubjectsDocs);

                        return (
                          <div
                            key={`${exam.examId}-${exam.targetClass}-${groupScope.displayLabel || 'all'}`}
                            onClick={() => openExamInView(exam)}
                            className="erv-exam-card"
                          >
                            <div>
                              <div className="erv-card-top-row">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                  <span className="erv-class-tag" style={{
                                    background: `${branch.color}15`,
                                    color: branch.color,
                                    border: `1px solid ${branch.color}35`,
                                  }}>
                                    {exam.targetClass}
                                  </span>
                                  {groupScope.isGroupScoped && (
                                    <span style={{
                                      fontSize: '11px',
                                      fontWeight: '700',
                                      padding: '3px 8px',
                                      borderRadius: '6px',
                                      background: '#eef2ff',
                                      color: '#4338ca',
                                      border: '1px solid #c7d2fe',
                                    }}>
                                      {groupScope.displayLabel}
                                    </span>
                                  )}
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  {exam.isLegacy && (
                                    <span style={{ fontSize: '11px', background: '#f1f5f9', color: '#64748b', fontWeight: '700', padding: '3px 8px', borderRadius: '6px' }}>Legacy</span>
                                  )}
                                  {!readOnly && (
                                    <>
                                      <button
                                        type="button"
                                        title="Edit Examination"
                                        aria-label={`Edit ${exam.name || 'Examination'}`}
                                        onClick={(e) => handleEditExamSessionCard(e, exam)}
                                        style={{
                                          background: '#eff6ff',
                                          color: '#2563eb',
                                          border: '1px solid #bfdbfe',
                                          borderRadius: '8px',
                                          padding: '4px 8px',
                                          fontSize: '11.5px',
                                          fontWeight: '700',
                                          cursor: 'pointer',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '3px',
                                          transition: 'all 0.2s ease',
                                        }}
                                      >
                                        ✏️
                                      </button>
                                      <button
                                        type="button"
                                        title="Delete Examination"
                                        aria-label={`Delete ${exam.name || 'Examination'}`}
                                        onClick={(e) => handleDeleteExamSessionCard(e, exam)}
                                        style={{
                                          background: '#fee2e2',
                                          color: '#dc2626',
                                          border: '1px solid #fca5a5',
                                          borderRadius: '8px',
                                          padding: '4px 8px',
                                          fontSize: '11.5px',
                                          fontWeight: '700',
                                          cursor: 'pointer',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '3px',
                                          transition: 'all 0.2s ease',
                                        }}
                                      >
                                        🗑️
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>

                              <h4 className="erv-exam-title">
                                📝 {exam.name}
                              </h4>

                              {/* Progress & Evaluation stats */}
                              <div className="erv-metrics-box">
                                <div className="erv-metric-item">
                                  <span>Students Evaluated:</span>
                                  <strong>{evaluatedCount} {enrolledTotal > 0 || groupScope.isGroupScoped ? `of ${enrolledTotal}` : ''}</strong>
                                </div>
                                {enrolledTotal > 0 && (
                                  <div className="erv-progress-bar">
                                    <div
                                      className="erv-progress-fill"
                                      style={{
                                        width: `${evalPercent}%`,
                                        background: evalPercent === 100 ? 'linear-gradient(90deg, #10b981, #059669)' : 'linear-gradient(90deg, #3b82f6, #6366f1)',
                                      }}
                                    />
                                  </div>
                                )}
                                <div className="erv-metric-item" style={{ marginTop: '4px' }}>
                                  <span>Subjects Evaluated:</span>
                                  <strong>{evaluatedSubjects.length} subject{evaluatedSubjects.length !== 1 ? 's' : ''}</strong>
                                </div>
                              </div>
                            </div>

                            <div className="erv-card-action-btn">
                              <span>View Tabulation &amp; Marksheets</span>
                              <span style={{ fontSize: '16px', fontWeight: 800 }}>→</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Active Configurations Manager Table */}
        {!readOnly && (
          <div style={{ marginTop: '40px', background: '#ffffff', borderRadius: '18px', border: '1.5px solid #e2e8f0', padding: '24px', boxShadow: '0 4px 16px rgba(15,23,42,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>⚙️</span> Active Exam Configurations Matrix
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>
                  Manage configured subject pass rules and marks breakdown (CQ / MCQ / Tutorial).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConfigModal(true)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid #bfdbfe',
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  fontSize: '12.5px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                + Add Configuration
              </button>
            </div>

            {examSessions.length === 0 ? (
              <div style={{ background: '#f8fafc', padding: '28px', borderRadius: '14px', border: '1.5px dashed #cbd5e1', textAlign: 'center' }}>
                <p style={{ margin: 0, fontSize: '13.5px', color: '#64748b', fontWeight: '600' }}>
                  No active exam configurations yet. Click &quot;+ Configure New Exam&quot; to define subject pass rules.
                </p>
              </div>
            ) : (
              <div className="tp-table-container tp-table-responsive" style={{ borderRadius: '12px', border: '1.5px solid #e2e8f0', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1.5px solid #e2e8f0' }}>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '.05em' }}>Exam Name</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '.05em' }}>Target Class</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '.05em' }}>Configured Subject Rules</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '.05em' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {examSessions.map((exam) => (
                      <tr key={exam.examId || exam.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 16px', fontSize: '13.5px', fontWeight: '700', color: '#1e293b' }}>{exam.name}</td>
                        <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{ background: '#f1f5f9', padding: '3px 8px', borderRadius: '6px', fontWeight: '700' }}>
                              {exam.targetClass}
                            </span>
                            {(() => {
                              const scope = getExamGroupScope(exam, findClassForExam(exam, safeClasses));
                              return scope.isGroupScoped ? (
                                <span style={{ background: '#eef2ff', color: '#4338ca', border: '1px solid #c7d2fe', padding: '2px 7px', borderRadius: '6px', fontSize: '11px', fontWeight: '700' }}>
                                  {scope.displayLabel}
                                </span>
                              ) : null;
                            })()}
                          </div>
                        </td>
                        <td style={{ padding: '12px 16px', fontSize: '12px', color: '#64748b' }}>
                          {Object.keys(exam.subjectRules || {}).length > 0 ? (
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              {Object.entries(exam.subjectRules).map(([sub, rule]) => {
                                const isCqMcq = rule.cqTotal != null;
                                const hasMcq = isCqMcq && rule.hasMcq !== false && rule.mcqTotal > 0;
                                const isPrimaryExam = exam.branchKey === 'primary' || getBranchKeyByClass(exam.targetClass) === 'primary';
                                return (
                                  <span key={sub} style={{ background: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '600' }}>
                                    {sub}{' '}
                                    {isCqMcq ? (
                                      <span style={{ color: '#475569' }}>
                                        CQ:{rule.cqTotal}/p{rule.cqPass}
                                        {hasMcq ? ` ${isPrimaryExam ? 'Tut' : 'MCQ'}:${rule.mcqTotal}/p${rule.mcqPass}` : ' (CQ only)'}
                                      </span>
                                    ) : (
                                      <span style={{ color: '#475569' }}>({rule.totalMarks}/{rule.passMarks})</span>
                                    )}
                                  </span>
                                );
                              })}
                            </div>
                          ) : (
                            <span style={{ fontStyle: 'italic', color: '#94a3b8' }}>None configured (uses default 100/33 rules)</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                            <button
                              type="button"
                              onClick={(e) => handleEditExamSessionCard(e, exam)}
                              title="Edit Examination"
                              style={{
                                background: '#eff6ff',
                                border: '1px solid #bfdbfe',
                                borderRadius: '6px',
                                padding: '4px 10px',
                                color: '#2563eb',
                                fontWeight: '700',
                                cursor: 'pointer',
                                fontSize: '12px',
                              }}
                            >
                              ✏️ Edit
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteExamSessionCard(e, exam)}
                              title="Delete Examination"
                              style={{
                                background: '#fee2e2',
                                border: '1px solid #fca5a5',
                                borderRadius: '6px',
                                padding: '4px 10px',
                                color: '#dc2626',
                                fontWeight: '700',
                                cursor: 'pointer',
                                fontSize: '12px',
                              }}
                            >
                              🗑️ Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  /* ─────────────────────────────────────────────────────────────
     Render: Single Student Marksheet View
     ───────────────────────────────────────────────────────────── */
  if (selectedStudent) {
    const activeExamName =
      selectedExamSession?.name ||
      selectedExamSession?.title ||
      selectedExamSession?.examName ||
      selectedExamSession?.term ||
      (selectedStudent?.subjects?.[0]?.examId && selectedStudent?.subjects?.[0]?.examId !== 'current'
        ? selectedStudent?.subjects?.[0]?.examId
        : null) ||
      'Annual Examination';

    return (
      <div
        className="single-marksheet-page-view"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 999999,
          backgroundColor: '#f8fafc',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Top Sticky Action Bar for Single Marksheet Page View */}
        <div
          className="mark-sheet-no-print transcript-top-header"
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 100,
            background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #1d4ed8 100%)',
            padding: '14px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)',
            color: '#ffffff',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div className="transcript-top-header-left" style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setSelectedStudentKey(null)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: 'rgba(255, 255, 255, 0.18)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                borderRadius: '10px',
                padding: '8px 16px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '13.5px',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.28)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.18)')}
            >
              ← Back to Results List
            </button>

            {/* Student Prev/Next Navigator Controls */}
            {rankedFilteredResults.length > 1 && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(0,0,0,0.2)', padding: '4px 8px', borderRadius: '10px' }}>
                <button
                  type="button"
                  disabled={!prevStudent}
                  onClick={() => prevStudent && setSelectedStudentKey(prevStudent.key)}
                  style={{
                    background: prevStudent ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.05)',
                    color: prevStudent ? '#fff' : 'rgba(255,255,255,0.4)',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '4px 10px',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: prevStudent ? 'pointer' : 'not-allowed',
                  }}
                  title={prevStudent ? `Previous: ${prevStudent.name}` : 'First Student'}
                >
                  ⬅ Prev
                </button>

                <span style={{ fontSize: '12px', color: '#93c5fd', fontWeight: '700', padding: '0 4px' }}>
                  {selectedStudentIndex + 1} of {rankedFilteredResults.length}
                </span>

                <button
                  type="button"
                  disabled={!nextStudent}
                  onClick={() => nextStudent && setSelectedStudentKey(nextStudent.key)}
                  style={{
                    background: nextStudent ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.05)',
                    color: nextStudent ? '#fff' : 'rgba(255,255,255,0.4)',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '4px 10px',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: nextStudent ? 'pointer' : 'not-allowed',
                  }}
                  title={nextStudent ? `Next: ${nextStudent.name}` : 'Last Student'}
                >
                  Next ➡
                </button>
              </div>
            )}

            <div style={{ minWidth: 0 }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.01em', wordBreak: 'break-word' }}>
                📄 {selectedStudent.name} — Academic Marksheet
              </h3>
              <span style={{ fontSize: '12px', color: '#93c5fd', fontWeight: '600', wordBreak: 'break-word', display: 'block' }}>
                Class: {selectedStudent.class} | Roll: {selectedStudent.roll} | Exam: {activeExamName}
              </span>
            </div>
          </div>

          <div className="transcript-top-header-right" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleDownloadPdf}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '9px 18px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '13.5px',
                boxShadow: '0 4px 14px rgba(16,185,129,0.4)',
              }}
            >
              📥 Download PDF
            </button>
            <button
              type="button"
              className="mark-sheet-desktop-only-btn"
              onClick={handlePrintMarkSheet}
              disabled={isPrintingPdf}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: isPrintingPdf ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 255, 255, 0.18)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                borderRadius: '10px',
                padding: '9px 16px',
                cursor: isPrintingPdf ? 'wait' : 'pointer',
                fontWeight: '700',
                fontSize: '13.5px',
                transition: 'all 0.2s ease',
                opacity: isPrintingPdf ? 0.8 : 1,
              }}
              onMouseEnter={(e) => { if (!isPrintingPdf) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.28)'; }}
              onMouseLeave={(e) => { if (!isPrintingPdf) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.18)'; }}
            >
              {isPrintingPdf ? '⏳ Preparing PDF...' : '🖨️ Print Marksheet'}
            </button>
          </div>
        </div>

        {/* Standalone Marksheet Content Container */}
        <div
          className="single-marksheet-content-container"
          style={{
            flex: 1,
            padding: '28px 16px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
          }}
        >
          <div style={{ width: '100%', maxWidth: '900px' }}>
            {renderStudentDetails()}
          </div>
        </div>
      </div>
    );
  }

  /* ─────────────────────────────────────────────────────────────
     Main Root Return (Exam Directory vs Selected Exam Tabulation)
     ───────────────────────────────────────────────────────────── */
  return (
    <div className={selectedStudent ? 'mark-sheet-mode' : 'results-list-mode'} style={{ padding: '16px 0 40px' }}>
      {/* Top Hero Banner */}
      <div className="erv-hero-banner mark-sheet-no-print">
        <div className="erv-hero-content">
          <div className="erv-hero-title-area">
            <div className="erv-hero-icon-badge">
              📋
            </div>
            <div>
              <h2 className="erv-hero-title">
                Academic Results &amp; Marksheet Center
              </h2>
              <p className="erv-hero-subtitle">
                Comprehensive evaluation management, automated GPA calculation, and board-standard transcripts.
              </p>
            </div>
          </div>

          <div className="erv-hero-actions">
            {!readOnly && !showEntryForm && (
              <button
                type="button"
                className="erv-btn-primary mark-sheet-no-print"
                onClick={() => {
                  if (!selectedExamSession && examsWithResults.length > 0) {
                    openExamInView(examsWithResults[0]);
                  }
                  setShowEntryForm(true);
                }}
              >
                <span>+</span> Quick Entry
              </button>
            )}

            {!readOnly && (
              <button
                type="button"
                className="erv-btn-secondary mark-sheet-no-print"
                onClick={() => setShowConfigModal(true)}
              >
                <span>⚙️</span> Configure Exam
              </button>
            )}

            <button
              type="button"
              className="erv-btn-secondary mark-sheet-no-print"
              onClick={handleDownloadPdf}
            >
              <span>📄</span> Marksheets PDF
            </button>
          </div>
        </div>
      </div>

      {renderConfigureExamModal()}

      {!selectedExamSession ? (
        renderExamDirectory()
      ) : (
        <div className="erv-animate-fade-in">
          {/* Active Exam Breadcrumbs / Navigation Ribbon */}
          <div className="erv-tabulation-bar mark-sheet-no-print">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleBackToDirectory()}
                style={{
                  background: '#1d4ed8',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '8px 16px',
                  cursor: 'pointer',
                  fontWeight: '700',
                  fontSize: '13px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 8px rgba(29,78,216,0.25)',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#1e40af')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#1d4ed8')}
              >
                ← Back to Directory
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '15px', fontWeight: '800', color: '#1e3a8a' }}>
                  Viewing Results: <strong style={{ color: '#0f172a' }}>{selectedExamSession.name}</strong>
                </span>
                <span style={{
                  background: '#1e40af',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: '800',
                  padding: '3px 10px',
                  borderRadius: '20px',
                  textTransform: 'uppercase',
                }}>
                  {selectedExamSession.targetClass}
                </span>
                {selectedExamGroupScope.isGroupScoped && (
                  <span style={{
                    background: '#eef2ff',
                    color: '#4338ca',
                    border: '1px solid #c7d2fe',
                    fontSize: '12px',
                    fontWeight: '800',
                    padding: '3px 10px',
                    borderRadius: '20px',
                  }}>
                    {selectedExamGroupScope.displayLabel}
                  </span>
                )}
              </div>
            </div>

            {/* Quick KPI summary chips + Result Preview & Publishing */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ background: '#ffffff', border: '1px solid #bfdbfe', padding: '5px 12px', borderRadius: '8px', fontSize: '12.5px', fontWeight: '700', color: '#1e3a8a' }}>
                👥 {rankedFilteredResults.length} Students
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #bbf7d0', padding: '5px 12px', borderRadius: '8px', fontSize: '12.5px', fontWeight: '700', color: '#15803d' }}>
                ✅ {rankedFilteredResults.filter((s) => s.status === 'Pass').length} Passed
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #fde68a', padding: '5px 12px', borderRadius: '8px', fontSize: '12.5px', fontWeight: '700', color: '#b45309' }}>
                ⏳ {rankedFilteredResults.filter((s) => !s.isComplete).length} Pending
              </div>
              {selectedExamSession?.optionalSnapshot?.optionalSubjectEnabled && (
                <div style={{ background: '#eef2ff', border: '1px solid #c7d2fe', padding: '5px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', color: '#3730a3' }}>
                  🎯 {selectedExamSession.optionalSnapshot.calculationSnapshot?.name || 'Optional Engine'}
                </div>
              )}
              {selectedExamSession?.isPublished && (
                <span style={{ background: '#dcfce7', color: '#166534', border: '1px solid #86efac', fontSize: '12px', fontWeight: '800', padding: '5px 12px', borderRadius: '8px' }}>
                  🔒 Published
                </span>
              )}
              {!readOnly && selectedExamSession?.optionalSnapshot?.optionalSubjectEnabled && !selectedExamSession?.isPublished && (
                <button
                  type="button"
                  onClick={async () => {
                    const clsObj = findClassForExam(selectedExamSession, safeClasses);
                    const scope = getExamGroupScope(selectedExamSession, clsObj);
                    const grp = scope.isGroupScoped ? scope.groupName : (selectedExamSession.targetGroup || 'General');
                    const grpStudents = getEligibleStudentsForExam(selectedExamSession, safeClasses);
                    const ok = await confirm({
                      title: 'Refresh Assignment Snapshot?',
                      message: 'This will update the exam snapshot with the latest group optional subject assignments before publishing.',
                      confirmText: 'Refresh Snapshot',
                      cancelText: 'Cancel',
                    });
                    if (!ok) return;
                    const liveCompulsorySubs = getValidClassGroupSubjects(
                      clsObj,
                      scope.isGroupScoped ? scope.groupName : 'All',
                      groupSubjectsDocs,
                      { classes: safeClasses }
                    );
                    const refreshed = buildExamOptionalSnapshot({
                      config: optionalConfig,
                      branchKey: normalizeBranchKey(selectedExamSession.branchKey, selectedExamSession.targetClass),
                      classKey: clsObj?.classId || clsObj?.className || selectedExamSession.targetClass,
                      groupName: grp,
                      sessionId: selectedExamSession.optionalSnapshot.sessionId,
                      compulsorySubjects: liveCompulsorySubs,
                      groupStudents: grpStudents,
                    });
                    refreshed.snapshotVersion = (selectedExamSession.optionalSnapshot.snapshotVersion || 1) + 1;
                    refreshed.auditHistory = [
                      { action: 'snapshot_refreshed', timestamp: new Date().toISOString(), details: 'Admin refreshed assignment snapshot.' },
                      ...(selectedExamSession.optionalSnapshot.auditHistory || []),
                    ];
                    const allowedRefreshKeys = new Set([
                      ...liveCompulsorySubs.map(normalizeSubjectKey),
                      ...(refreshed.optionalSubjects || []).map((o) => normalizeSubjectKey(o.subjectName)),
                    ]);
                    const nextRules = {};
                    Object.entries(selectedExamSession.subjectRules || {}).forEach(([subName, rule]) => {
                      if (allowedRefreshKeys.has(normalizeSubjectKey(subName))) {
                        nextRules[subName] = rule;
                      }
                    });
                    (refreshed.optionalSubjects || []).forEach((opt) => {
                      if (!nextRules[opt.subjectName]) {
                        nextRules[opt.subjectName] = {
                          cqTotal: opt.cqTotal ?? 70,
                          cqPass: opt.cqPass ?? 23,
                          mcqTotal: opt.mcqTotal ?? 30,
                          mcqPass: opt.mcqPass ?? 10,
                          hasMcq: opt.hasMcq !== false,
                        };
                      }
                    });
                    const rawUpdated = { ...selectedExamSession, subjectRules: nextRules, optionalSnapshot: refreshed };
                    const updatedExam = sanitizeExamAgainstOptionalConfig(
                      rawUpdated,
                      optionalConfig,
                      safeClasses,
                      groupSubjectsDocs
                    ).exam;
                    await saveExamSession(updatedExam, activeSchoolId).catch(() => {});
                    setExamSessions((prev) => {
                      const next = prev.map((ex) => ((ex.examId || ex.id) === (updatedExam.examId || updatedExam.id) ? updatedExam : ex));
                      saveStoredExamSessions(next, activeSchoolId);
                      return next;
                    });
                    setSelectedExamSession(updatedExam);
                    showAlert('Exam assignment snapshot refreshed.', 'Snapshot Updated', 'success');
                  }}
                  style={{
                    background: '#ffffff',
                    border: '1.5px solid #6366f1',
                    color: '#4338ca',
                    padding: '5px 12px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  🔄 Refresh Snapshot
                </button>
              )}
              {!readOnly && (
                <button
                  type="button"
                  onClick={async () => {
                    const nextPublished = !selectedExamSession.isPublished;
                    const ok = await confirm({
                      title: nextPublished ? 'Publish Exam Results?' : 'Unlock Published Results?',
                      message: nextPublished
                        ? 'Publishing freezes the calculation and assignment snapshot so later configuration changes cannot alter these results.'
                        : 'Unlocking allows authorized administrators to make controlled corrections.',
                      confirmText: nextPublished ? 'Publish Results' : 'Unlock Results',
                      cancelText: 'Cancel',
                    });
                    if (!ok) return;
                    const updatedExam = {
                      ...selectedExamSession,
                      isPublished: nextPublished,
                      publishedAt: nextPublished ? new Date().toISOString() : selectedExamSession.publishedAt,
                      publishedBy: nextPublished ? (user?.name || user?.userId || 'Admin') : selectedExamSession.publishedBy,
                    };
                    await saveExamSession(updatedExam, activeSchoolId).catch(() => {});
                    setExamSessions((prev) => {
                      const next = prev.map((ex) => ((ex.examId || ex.id) === (updatedExam.examId || updatedExam.id) ? updatedExam : ex));
                      saveStoredExamSessions(next, activeSchoolId);
                      return next;
                    });
                    setSelectedExamSession(updatedExam);
                    showAlert(nextPublished ? 'Results published and locked.' : 'Results unlocked for correction.', 'Success', 'success');
                  }}
                  style={{
                    background: selectedExamSession.isPublished ? '#f1f5f9' : '#16a34a',
                    border: selectedExamSession.isPublished ? '1px solid #cbd5e1' : 'none',
                    color: selectedExamSession.isPublished ? '#334155' : '#ffffff',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  {selectedExamSession.isPublished ? '🔓 Unlock Results' : '📢 Publish Results'}
                </button>
              )}
              {selectedExamSession.isLegacy && (
                <span style={{ background: '#e2e8f0', color: '#475569', fontSize: '11px', fontWeight: '800', padding: '4px 8px', borderRadius: '6px' }}>Legacy Result Set</span>
              )}
            </div>
          </div>

          {!readOnly && showEntryForm && renderEntrySection()}
          {renderSearchPanel()}

          <div style={{
            background: 'transparent',
            borderRadius: '16px',
            overflow: 'visible',
          }}>
            {selectedStudent ? renderStudentDetails() : renderStudentList()}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   ConfigureExamModal Component
   ───────────────────────────────────────────────────────────── */
function ConfigureExamModal({
  classes = [],
  optionalConfig = null,
  groupSubjectsDocs = [],
  existingResults = [],
  initialExam = null,
  hasEnteredResults = false,
  actorName = 'Administrator',
  onClose,
  onSave,
}) {
  const { showAlert } = useAlert();
  const confirm = useConfirm();
  const isEditMode = Boolean(initialExam);
  const isPublished = Boolean(initialExam?.isPublished);
  const lockStructuralScope = isEditMode && (hasEnteredResults || isPublished);
  const lockSubjectRules = isEditMode && isPublished;

  const initialBranch = initialExam
    ? normalizeBranchKey(initialExam.branchKey, initialExam.targetClass)
    : 'primary';

  const initialExamResults = useMemo(() => {
    if (!initialExam) return [];
    const eId = String(initialExam.examId || initialExam.id || initialExam.key || '').trim().toLowerCase();
    const eClass = String(initialExam.targetClass || '').trim().toLowerCase();
    return (existingResults || []).filter((r) => {
      if (!r) return false;
      const rId = String(r.examId || r.term || 'current').trim().toLowerCase();
      const rClass = String(r.class || r.targetClass || '').trim().toLowerCase();
      return rId === eId && (!eClass || !rClass || rClass === eClass);
    });
  }, [initialExam, existingResults]);

  const sanitizedInitialExam = useMemo(() => {
    if (!initialExam) return null;
    const classClean = sanitizeExamAgainstClassSubjects(initialExam, classes);
    return sanitizeExamAgainstOptionalConfig(
      classClean,
      optionalConfig,
      classes,
      groupSubjectsDocs,
      initialExamResults
    ).exam;
  }, [initialExam, classes, optionalConfig, groupSubjectsDocs, initialExamResults]);

  const [selectedBranch, setSelectedBranch] = useState(initialBranch);
  const [name, setName] = useState(initialExam?.name || initialExam?.title || '');
  const [targetGroup, setTargetGroup] = useState(initialExam?.targetGroup || 'All');
  const [customSubjects, setCustomSubjects] = useState(() => {
    if (!isEditMode || !initialExam) return [];
    const classClean = sanitizeExamAgainstClassSubjects(initialExam, classes);
    const eId = String(initialExam.examId || initialExam.id || initialExam.key || '').trim().toLowerCase();
    const eClass = String(initialExam.targetClass || '').trim().toLowerCase();
    const enteredKeys = new Set(
      (existingResults || [])
        .filter((r) => {
          if (!r) return false;
          const rId = String(r.examId || r.term || 'current').trim().toLowerCase();
          const rClass = String(r.class || r.targetClass || '').trim().toLowerCase();
          return rId === eId && (!eClass || !rClass || rClass === eClass);
        })
        .map((r) => normalizeSubjectKey(r.subject))
        .filter(Boolean)
    );
    const optClean = sanitizeExamAgainstOptionalConfig(
      classClean,
      optionalConfig,
      classes,
      groupSubjectsDocs,
      Array.from(enteredKeys).map((s) => ({ subject: s }))
    ).exam;
    if (!optClean?.subjectRules) return [];
    return Object.keys(optClean.subjectRules).filter((sub) => enteredKeys.has(normalizeSubjectKey(sub)));
  });
  const [newSubjectInput, setNewSubjectInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter classOptions dynamically based on selectedBranch
  const filteredClassOptions = useMemo(() => {
    const list = classes
      .map(c => c.className)
      .filter(Boolean)
      .filter(className => getBranchKeyByClass(className) === selectedBranch);
    if (isEditMode && initialExam?.targetClass && !list.includes(initialExam.targetClass) && selectedBranch === initialBranch) {
      return [initialExam.targetClass, ...list];
    }
    return list;
  }, [classes, selectedBranch, isEditMode, initialExam, initialBranch]);

  const [targetClass, setTargetClass] = useState(initialExam?.targetClass || '');

  // Automatically select the first available class when filteredClassOptions changes (skip overwriting prefilled edit class)
  useEffect(() => {
    if (isEditMode && targetClass && filteredClassOptions.includes(targetClass)) {
      return;
    }
    if (filteredClassOptions.length > 0) {
      setTargetClass(filteredClassOptions[0]);
    } else if (!isEditMode) {
      setTargetClass('');
    }
  }, [filteredClassOptions, isEditMode, targetClass]);

  const classObj = useMemo(() => {
    return (classes || []).find(c => c.className === targetClass) || null;
  }, [classes, targetClass]);

  const availableGroups = useMemo(() => {
    if (!classObj) return [];
    const grpSet = new Set();
    if (Array.isArray(classObj.groups) && classObj.groups.length > 0) {
      classObj.groups.forEach(g => {
        const label = extractGroupLabel(g);
        if (label) grpSet.add(label);
      });
    }
    if (classObj.groupSubjects) {
      Object.keys(classObj.groupSubjects).forEach(g => g && grpSet.add(String(g).trim()));
    }
    return Array.from(grpSet);
  }, [classObj]);

  useEffect(() => {
    if (isEditMode && targetGroup) {
      return;
    }
    if (availableGroups.length > 0) {
      if (!targetGroup || (targetGroup !== 'All' && !availableGroups.includes(targetGroup))) {
        setTargetGroup(availableGroups[0]);
      }
    } else {
      setTargetGroup('General');
    }
    setCustomSubjects([]);
  }, [targetClass, availableGroups, isEditMode, targetGroup]);

  // Extract actual currently valid assigned subjects for targetClass & targetGroup
  const assignedSubjects = useMemo(() => {
    if (!targetClass || !classObj) return [];
    const uniqueAssigned = getValidClassGroupSubjects(
      classObj,
      targetGroup || 'All',
      groupSubjectsDocs,
      { classes }
    );
    return sortSubjectsByOrder(uniqueAssigned, {
      classData: classObj,
      groupName: targetGroup,
      examSession: initialExam,
      groupSubjectsDocs,
    });
  }, [targetClass, targetGroup, classObj, classes, initialExam, groupSubjectsDocs]);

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

  const resolvedTargetGroup = useMemo(
    () => resolveClassGroupEntry(classObj, targetGroup),
    [classObj, targetGroup]
  );

  const groupStudentsForOpt = useMemo(() => {
    if (!classObj) return [];
    const examLike = {
      targetClass: classObj.className || targetClass,
      targetClassId: classObj.classId || '',
      targetGroup: extractGroupLabel(targetGroup) || 'General',
      targetGroupId: resolvedTargetGroup.id || '',
    };
    return getEligibleStudentsForExam(examLike, [classObj]);
  }, [classObj, targetClass, targetGroup, resolvedTargetGroup]);

  const optPreviewStats = useMemo(() => {
    if (!classOptSettings.optionalSubjectEnabled) return null;
    return buildExamOptionalSnapshot({
      config: optionalConfig,
      branchKey: selectedBranch,
      classKey: classKeyForOpt,
      groupName: extractGroupLabel(targetGroup) || 'General',
      sessionId: optionalConfig?.activeSession,
      compulsorySubjects: assignedSubjects,
      groupStudents: groupStudentsForOpt,
    });
  }, [classOptSettings.optionalSubjectEnabled, optionalConfig, selectedBranch, classKeyForOpt, targetGroup, assignedSubjects, groupStudentsForOpt]);

  const modalSubjects = useMemo(() => {
    const optNames = groupOptSubjects.map((o) => o.subjectName);
    return Array.from(new Set([...assignedSubjects, ...optNames, ...customSubjects]));
  }, [assignedSubjects, groupOptSubjects, customSubjects]);

  const buildInitialRulesMap = () => {
    const sourceRules = sanitizedInitialExam?.subjectRules;
    if (!sourceRules) return {};
    const map = {};
    Object.entries(sourceRules).forEach(([sub, r]) => {
      if (!sub || !r) return;
      const isCqMcq = r.cqTotal != null;
      map[sub] = {
        included: true,
        cqTotal: isCqMcq ? Number(r.cqTotal ?? 70) : Number(r.totalMarks ?? 100),
        cqPass: isCqMcq ? Number(r.cqPass ?? 23) : Number(r.passMarks ?? 33),
        mcqTotal: isCqMcq ? Number(r.mcqTotal ?? 30) : 0,
        mcqPass: isCqMcq ? Number(r.mcqPass ?? 10) : 0,
        hasMcq: isCqMcq ? r.hasMcq !== false : false,
      };
    });
    return map;
  };

  const [rules, setRules] = useState(buildInitialRulesMap);

  useEffect(() => {
    setRules(prev => {
      const updated = {};
      const existingRuleKeys = sanitizedInitialExam?.subjectRules ? Object.keys(sanitizedInitialExam.subjectRules) : null;
      (modalSubjects || []).forEach(sub => {
        if (sub) {
          if (prev[sub]) {
            updated[sub] = prev[sub];
          } else if (isEditMode && existingRuleKeys) {
            // In edit mode, subjects not saved in initialExam.subjectRules start unchecked
            updated[sub] = {
              included: existingRuleKeys.includes(sub),
              cqTotal: 70,
              cqPass: 23,
              mcqTotal: 30,
              mcqPass: 10,
              hasMcq: true,
            };
          } else {
            updated[sub] = {
              included: true,
              cqTotal: 70,
              cqPass: 23,
              mcqTotal: 30,
              mcqPass: 10,
              hasMcq: true,
            };
          }
        }
      });
      return updated;
    });
  }, [modalSubjects, isEditMode, initialExam]);

  const isDirty = useMemo(() => {
    if (!isEditMode) {
      return Boolean(name.trim() || customSubjects.length > 0);
    }
    const origName = String(initialExam?.name || initialExam?.title || '').trim();
    if (name.trim() !== origName) return true;
    if (selectedBranch !== initialBranch) return true;
    if (targetClass !== (initialExam?.targetClass || '')) return true;
    if ((extractGroupLabel(targetGroup) || 'General') !== (extractGroupLabel(initialExam?.targetGroup) || 'General')) return true;

    const origRules = buildInitialRulesMap();
    const currentActiveKeys = Object.keys(rules).filter((k) => rules[k]?.included !== false);
    const origKeys = Object.keys(origRules);
    if (currentActiveKeys.length !== origKeys.length) return true;
    for (const k of currentActiveKeys) {
      const a = rules[k];
      const b = origRules[k];
      if (!b) return true;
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
  }, [isEditMode, initialExam, name, selectedBranch, initialBranch, targetClass, targetGroup, rules, customSubjects]);

  const handleRequestClose = async () => {
    if (isSubmitting) return;
    if (isDirty) {
      const discard = await confirm({
        title: 'Discard Unsaved Changes?',
        message: 'You have unsaved changes. Are you sure you want to close without saving?',
        confirmText: 'Discard Changes',
        cancelText: 'Keep Editing',
      });
      if (!discard) return;
    }
    onClose();
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleRequestClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleRuleChange = (subject, field, value) => {
    const coerced = field === 'hasMcq' || field === 'included'
      ? value === '1' || value === true
      : (parseInt(value, 10) || 0);

    setRules(prev => ({
      ...prev,
      [subject]: {
        ...(prev[subject] || { included: true, cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true }),
        [field]: coerced,
      },
    }));
  };

  const handleAddCustomSubject = (e) => {
    e.preventDefault();
    const trimmed = newSubjectInput.trim();
    if (!trimmed) return;
    if (modalSubjects.map(s => s.toLowerCase()).includes(trimmed.toLowerCase())) {
      showAlert(`Subject "${trimmed}" is already in the list.`, 'Duplicate Subject', 'warning');
      return;
    }
    setCustomSubjects(prev => [...prev, trimmed]);
    setRules(prev => ({
      ...prev,
      [trimmed]: { included: true, cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
    }));
    setNewSubjectInput('');
  };

  const handleRemoveCustomSubject = (sub) => {
    setCustomSubjects(prev => prev.filter(s => s !== sub));
    setRules(prev => {
      const next = { ...prev };
      delete next[sub];
      return next;
    });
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

    const isPrimaryBranch = selectedBranch === 'primary';
    const activeRules = {};

    if (lockSubjectRules && sanitizedInitialExam?.subjectRules) {
      Object.assign(activeRules, sanitizedInitialExam.subjectRules);
    } else {
      for (const [sub, rule] of Object.entries(rules)) {
        if (rule && rule.included !== false) {
          if (Number(rule.cqPass) > Number(rule.cqTotal)) {
            showAlert(`"${sub}": CQ Pass marks (${rule.cqPass}) cannot exceed CQ Total (${rule.cqTotal}).`, 'Validation Error', 'warning');
            return;
          }
          if (rule.hasMcq && Number(rule.mcqPass) > Number(rule.mcqTotal)) {
            showAlert(`"${sub}": ${isPrimaryBranch ? 'Tutorial' : 'MCQ'} Pass marks (${rule.mcqPass}) cannot exceed ${isPrimaryBranch ? 'Tutorial' : 'MCQ'} Total (${rule.mcqTotal}).`, 'Validation Error', 'warning');
            return;
          }
          activeRules[sub] = {
            cqTotal: Number(rule.cqTotal) || 0,
            cqPass: Number(rule.cqPass) || 0,
            mcqTotal: rule.hasMcq ? (Number(rule.mcqTotal) || 0) : 0,
            mcqPass: rule.hasMcq ? (Number(rule.mcqPass) || 0) : 0,
            hasMcq: rule.hasMcq !== false,
          };
        }
      }
    }

    if (Object.keys(activeRules).length === 0) {
      showAlert('Please select or add at least one active subject for this exam.', 'Validation Error', 'warning');
      return;
    }

    // Validate subject eligibility against current Class/Group & Optional Subject configuration
    if (!lockSubjectRules) {
      const validEligibilitySet = new Set([
        ...assignedSubjects.map((s) => normalizeSubjectKey(s)),
        ...groupOptSubjects.map((o) => normalizeSubjectKey(o.subjectName)),
        ...customSubjects.map((s) => normalizeSubjectKey(s)),
      ]);
      if (validEligibilitySet.size > 0) {
        const invalidSubs = Object.keys(activeRules).filter(
          (subName) => !validEligibilitySet.has(normalizeSubjectKey(subName))
        );
        if (invalidSubs.length > 0) {
          showAlert(
            `The following subject(s) are not assigned to "${targetClass}" (${targetGroup}): ${invalidSubs.join(', ')}.`,
            'Invalid Exam Subject',
            'warning'
          );
          return;
        }
      }
    }

    if (isEditMode && hasEnteredResults && !isPublished) {
      const origRulesJson = JSON.stringify(initialExam?.subjectRules || {});
      const nextRulesJson = JSON.stringify(activeRules);
      if (origRulesJson !== nextRulesJson) {
        const proceedRisky = await confirm({
          title: 'Confirm Subject Rule Update',
          message: 'Student marks have already been entered for this examination. Updating subject marks or pass thresholds will affect how results are graded. Continue?',
          confirmText: 'Save Changes',
          cancelText: 'Cancel',
        });
        if (!proceedRisky) return;
      }
    }

    const sanitizeForId = (str) => {
      return String(str || '')
        .toLowerCase()
        .replace(/[^\w\s\u0980-\u09FF-]/g, '')
        .replace(/[\s_]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');
    };

    const examId = isEditMode
      ? (initialExam.examId || initialExam.id || initialExam.key)
      : `${sanitizeForId(name)}-${selectedBranch}-${sanitizeForId(targetClass)}${targetGroup ? `-${sanitizeForId(targetGroup)}` : ''}`;

    const optNamesSet = new Set(groupOptSubjects.map((o) => o.subjectName.toLowerCase()));
    const compulsoryForSnap = Object.keys(activeRules).filter((s) => !optNamesSet.has(s.toLowerCase()));

    let optionalSnapshot = sanitizedInitialExam?.optionalSnapshot || { optionalSubjectEnabled: false };
    if (!isEditMode || (!hasEnteredResults && !isPublished)) {
      if (classOptSettings.optionalSubjectEnabled) {
        if (optPreviewStats?.unassignedCount > 0 && classOptSettings.allocationPolicy?.allowUnassignedExamCreation === false) {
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
          groupName: extractGroupLabel(targetGroup) || 'General',
          sessionId: optionalConfig?.activeSession,
          compulsorySubjects: compulsoryForSnap,
          groupStudents: groupStudentsForOpt,
        });
      } else if (!isEditMode) {
        optionalSnapshot = { optionalSubjectEnabled: false };
      }
    }

    const now = new Date().toISOString();
    const auditEntry = isEditMode
      ? {
          action: 'exam_updated',
          timestamp: now,
          updatedBy: actorName,
          previousName: initialExam?.name || '',
          newName: name.trim(),
        }
      : {
          action: 'exam_created',
          timestamp: now,
          createdBy: actorName,
          name: name.trim(),
        };

    const orderedActiveSubjects = sortSubjectsByOrder(Object.keys(activeRules), {
      classData: classObj,
      groupName: targetGroup,
      examSession: initialExam,
    });

    setIsSubmitting(true);
    try {
      await onSave(
        {
          examId,
          branchKey: selectedBranch,
          name: name.trim(),
          targetClass,
          ...(classObj?.classId ? { targetClassId: classObj.classId } : {}),
          targetGroup: resolvedTargetGroup.name || extractGroupLabel(targetGroup) || 'General',
          ...(resolvedTargetGroup.id ? { targetGroupId: resolvedTargetGroup.id } : {}),
          subjectRules: activeRules,
          subjectOrder: orderedActiveSubjects,
          optionalSnapshot,
          updatedAt: now,
          updatedBy: actorName,
          auditHistory: [auditEntry, ...(Array.isArray(initialExam?.auditHistory) ? initialExam.auditHistory : [])].slice(0, 50),
        },
        { mode: isEditMode ? 'edit' : 'create' }
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="tp-modal-overlay" onClick={handleRequestClose}>
      <div className="tp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '780px' }}>
        <div className="tp-modal-header" style={{ borderBottomColor: isEditMode ? '#2563eb' : '#8b5cf6' }}>
          <h3 className="tp-modal-title">{isEditMode ? '✏️ Edit Examination' : '⚙️ Configure New Exam Session'}</h3>
          <button type="button" className="tp-modal-close" onClick={handleRequestClose}>✕</button>
        </div>
        <form className="tp-modal-body" onSubmit={handleSubmit}>
          {isEditMode && (isPublished || hasEnteredResults) && (
            <div
              style={{
                marginBottom: 14,
                padding: '10px 14px',
                borderRadius: 10,
                background: isPublished ? '#f0fdf4' : '#fffbeb',
                border: isPublished ? '1px solid #86efac' : '1px solid #fde68a',
                color: isPublished ? '#166534' : '#92400e',
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              {isPublished
                ? '🔒 Published Examination: Structural scope and subject marks rules are locked to protect published results. You can safely update the Examination Name.'
                : '⚠️ Results Already Entered: Branch, Class, and Group are locked to protect existing student marks. Editing subject rules will require confirmation.'}
            </div>
          )}

          <div className="tp-form-group" style={{ marginBottom: '16px' }}>
            <label className="tp-form-label">Institution Branch / Track *</label>
            <select
              className="tp-form-input"
              value={selectedBranch}
              disabled={lockStructuralScope}
              onChange={e => setSelectedBranch(e.target.value)}
              style={{ width: '100%', opacity: lockStructuralScope ? 0.65 : 1, cursor: lockStructuralScope ? 'not-allowed' : 'pointer' }}
            >
              {Object.keys(SCHOOL_BRANCHES || {}).map(key => (
                <option key={key} value={key}>
                  {SCHOOL_BRANCHES[key]?.emoji || '🏫'} {SCHOOL_BRANCHES[key]?.name || key}
                </option>
              ))}
            </select>
          </div>

          <div className="tp-form-grid" style={{ gap: '16px' }}>
            <div className="tp-form-group">
              <label className="tp-form-label">Exam Name *</label>
              <input
                className="tp-form-input"
                type="text"
                placeholder="e.g., 1st Term Exam"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>
            <div className="tp-form-group">
              <label className="tp-form-label">Target Class *</label>
              <select
                className="tp-form-input"
                value={targetClass}
                disabled={lockStructuralScope}
                onChange={e => setTargetClass(e.target.value)}
                required
                style={{ opacity: lockStructuralScope ? 0.65 : 1, cursor: lockStructuralScope ? 'not-allowed' : 'pointer' }}
              >
                {filteredClassOptions.length > 0 ? (
                  filteredClassOptions.map(cls => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))
                ) : (
                  <option value="" disabled>No classes configured in this branch</option>
                )}
              </select>
            </div>
          </div>

          {/* Group / Track Selection */}
          <div className="tp-form-group" style={{ marginTop: '16px' }}>
            <label className="tp-form-label">Target Group / Section *</label>
            <select
              className="tp-form-input"
              value={targetGroup}
              disabled={lockStructuralScope}
              onChange={e => setTargetGroup(e.target.value)}
              style={{ width: '100%', opacity: lockStructuralScope ? 0.65 : 1, cursor: lockStructuralScope ? 'not-allowed' : 'pointer' }}
            >
              {availableGroups.length > 0 ? (
                <>
                  <option value="All">All Groups (Combined)</option>
                  {availableGroups.map(grp => (
                    <option key={grp} value={grp}>{grp}</option>
                  ))}
                </>
              ) : (
                <option value="General">General</option>
              )}
            </select>
          </div>

          {/* Optional Subject Snapshot Preview (only when enabled for this class) */}
          {classOptSettings.optionalSubjectEnabled && optPreviewStats && (
            <div style={{
              marginTop: 16,
              padding: '12px 14px',
              borderRadius: 12,
              background: '#eef2ff',
              border: '1.5px solid #a5b4fc',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <strong style={{ fontSize: 13, color: '#312e81' }}>
                  🎯 Optional Subject Snapshot Active ({optPreviewStats.calculationSnapshot?.name})
                </strong>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#4338ca' }}>
                  {groupStudentsForOpt.length} Students in {targetGroup}
                </span>
              </div>
              {groupOptSubjects.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                  {groupOptSubjects.map((opt) => (
                    <span
                      key={opt.subjectId}
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: '#ffffff',
                        border: '1px solid #c7d2fe',
                        color: '#3730a3',
                      }}
                    >
                      {opt.subjectName} — {optPreviewStats.subjectCounts?.[opt.subjectName] || 0} applicable student{(optPreviewStats.subjectCounts?.[opt.subjectName] || 0) !== 1 ? 's' : ''}
                    </span>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: 12, color: '#475569' }}>
                  No active optional subjects configured in {targetGroup}.
                </div>
              )}
              {optPreviewStats.unassignedCount > 0 && (
                <div style={{
                  marginTop: 6,
                  padding: '6px 10px',
                  borderRadius: 8,
                  background: '#fef3c7',
                  border: '1px solid #fcd34d',
                  color: '#92400e',
                  fontSize: 12,
                  fontWeight: 700,
                }}>
                  ⚠️ {optPreviewStats.unassignedCount} student(s) in {targetGroup} have no optional subject assigned.
                </div>
              )}
            </div>
          )}

          {/* ── Assigned Class Subjects Grid ───────────────────────────── */}
          <div style={{ marginTop: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 10 }}>
              <div>
                <h4 style={{ margin: '0 0 4px', fontSize: '14px', color: '#1a2e4a', fontWeight: '800' }}>
                  📚 Class Assigned Subjects ({assignedSubjects.length} Found)
                </h4>
                <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                  Showing assigned subjects for <strong>{targetClass || 'Selected Class'}</strong> {targetGroup && targetGroup !== 'All' ? `(${targetGroup})` : ''}.
                </p>
              </div>
              <div style={{ fontSize: 11, color: '#64748b', textAlign: 'right', lineHeight: 1.6 }}>
                <div><span style={{ color: '#2563eb', fontWeight: 700 }}>CQ</span> = Creative Questions</div>
                <div><span style={{ color: '#7c3aed', fontWeight: 700 }}>{selectedBranch === 'primary' ? 'Tutorial' : 'MCQ'}</span> = {selectedBranch === 'primary' ? 'Tutorial Marks' : 'Multiple Choice Qs'}</div>
              </div>
            </div>

            {/* If no assigned subjects found for this class/group */}
            {assignedSubjects.length === 0 && (
              <div style={{
                background: '#fffbebf0',
                border: '1.5px dashed #fcd34d',
                borderRadius: '10px',
                padding: '14px 16px',
                marginBottom: '14px',
                fontSize: '13px',
                color: '#92400e',
              }}>
                <strong>⚠️ No subjects assigned to {targetClass || 'this class'} ({targetGroup || 'General'}) yet.</strong>
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#b45309' }}>
                  Please assign subjects for this class/group in <strong>Class / Subject Management</strong>, or add subjects manually using the input below.
                </p>
              </div>
            )}

            {/* Quick Add Custom Subject input */}
            {!lockSubjectRules && (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <input
                type="text"
                className="tp-form-input"
                placeholder="+ Add extra subject name (e.g. Higher Math)"
                value={newSubjectInput}
                onChange={e => setNewSubjectInput(e.target.value)}
                style={{ flex: 1, fontSize: '13px' }}
              />
              <button
                type="button"
                onClick={handleAddCustomSubject}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#2563eb',
                  color: '#fff',
                  fontWeight: '700',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Add Subject
              </button>
            </div>
            )}

            {/* Subject Grid Table */}
            <div style={{ maxHeight: '300px', overflowY: 'auto', overflowX: 'auto', WebkitOverflowScrolling: 'touch', border: '1px solid #e2e8f0', borderRadius: '10px', background: '#f8fafc', pointerEvents: lockSubjectRules ? 'none' : 'auto', opacity: lockSubjectRules ? 0.65 : 1 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#eff6ff', borderBottom: '1.5px solid #bfdbfe' }}>
                    <th style={{ padding: '10px 10px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#1d4ed8', width: 45 }}>Use</th>
                    <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#1d4ed8', textTransform: 'uppercase', minWidth: 120 }}>Subject Name</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#2563eb', textTransform: 'uppercase', width: 90 }}>CQ Total</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#2563eb', textTransform: 'uppercase', width: 90 }}>CQ Pass</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#7c3aed', textTransform: 'uppercase', width: 80 }}>{selectedBranch === 'primary' ? 'Tutorial?' : 'MCQ?'}</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#7c3aed', textTransform: 'uppercase', width: 90 }}>{selectedBranch === 'primary' ? 'Tutorial Total' : 'MCQ Total'}</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#7c3aed', textTransform: 'uppercase', width: 90 }}>{selectedBranch === 'primary' ? 'Tutorial Pass' : 'MCQ Pass'}</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', width: 75 }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {modalSubjects.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: '30px 14px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: '600' }}>
                        No subjects available for this class. Add a subject above to proceed.
                      </td>
                    </tr>
                  ) : (
                    modalSubjects.map(sub => {
                      const rule = rules[sub] || { included: true, cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true };
                      const isIncluded = rule.included !== false;
                      const hasMcq = rule.hasMcq !== false;
                      const combined = Number(rule.cqTotal || 0) + (hasMcq ? Number(rule.mcqTotal || 0) : 0);
                      const isCustom = customSubjects.includes(sub);
                      const inputStyle = { width: '70px', padding: '5px 6px', borderRadius: '6px', border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: '700', fontSize: 13 };

                      return (
                        <tr key={sub} style={{ borderBottom: '1px solid #e2e8f0', opacity: isIncluded ? 1 : 0.45, background: isIncluded ? '#fff' : '#f1f5f9' }}>
                          {/* Include Checkbox */}
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={isIncluded}
                              onChange={e => handleRuleChange(sub, 'included', e.target.checked)}
                              style={{ width: 17, height: 17, cursor: 'pointer', accentColor: '#1d4ed8' }}
                            />
                          </td>

                          {/* Subject Name */}
                          <td style={{ padding: '10px 14px', fontWeight: '600', color: '#1e293b' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              {sub}
                              {isCustom && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCustomSubject(sub)}
                                  style={{ border: 'none', background: '#fee2e2', color: '#dc2626', borderRadius: '50%', width: 18, height: 18, fontSize: 11, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}
                                  title="Remove Subject"
                                >
                                  ✕
                                </button>
                              )}
                            </span>
                          </td>

                          {/* CQ Total */}
                          <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                            <input
                              type="number" min="1" max="500"
                              disabled={!isIncluded}
                              style={inputStyle}
                              value={rule.cqTotal ?? 70}
                              onChange={e => handleRuleChange(sub, 'cqTotal', e.target.value)}
                              required={isIncluded}
                            />
                          </td>

                          {/* CQ Pass */}
                          <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                            <input
                              type="number" min="0" max={rule.cqTotal ?? 70}
                              disabled={!isIncluded}
                              style={{ ...inputStyle, borderColor: isIncluded && Number(rule.cqPass) > Number(rule.cqTotal) ? '#fca5a5' : '#cbd5e1' }}
                              value={rule.cqPass ?? 23}
                              onChange={e => handleRuleChange(sub, 'cqPass', e.target.value)}
                              required={isIncluded}
                            />
                          </td>

                          {/* MCQ toggle */}
                          <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: isIncluded ? 'pointer' : 'not-allowed' }}>
                              <input
                                type="checkbox"
                                disabled={!isIncluded}
                                checked={hasMcq}
                                onChange={e => handleRuleChange(sub, 'hasMcq', e.target.checked ? '1' : '0')}
                                style={{ width: 16, height: 16, accentColor: '#7c3aed', cursor: isIncluded ? 'pointer' : 'not-allowed' }}
                              />
                              <span style={{ fontSize: 11, color: hasMcq && isIncluded ? '#7c3aed' : '#94a3b8', fontWeight: 700 }}>{hasMcq ? 'ON' : 'OFF'}</span>
                            </label>
                          </td>

                          {/* MCQ Total */}
                          <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                            <input
                              type="number" min="0" max="500"
                              disabled={!isIncluded || !hasMcq}
                              style={{ ...inputStyle, opacity: isIncluded && hasMcq ? 1 : 0.35, cursor: isIncluded && hasMcq ? 'auto' : 'not-allowed' }}
                              value={rule.mcqTotal ?? 30}
                              onChange={e => handleRuleChange(sub, 'mcqTotal', e.target.value)}
                            />
                          </td>

                          {/* MCQ Pass */}
                          <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                            <input
                              type="number" min="0" max={rule.mcqTotal ?? 30}
                              disabled={!isIncluded || !hasMcq}
                              style={{ ...inputStyle, opacity: isIncluded && hasMcq ? 1 : 0.35, cursor: isIncluded && hasMcq ? 'auto' : 'not-allowed', borderColor: isIncluded && hasMcq && Number(rule.mcqPass) > Number(rule.mcqTotal) ? '#fca5a5' : '#cbd5e1' }}
                              value={rule.mcqPass ?? 10}
                              onChange={e => handleRuleChange(sub, 'mcqPass', e.target.value)}
                            />
                          </td>

                          {/* Combined (read-only) */}
                          <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                            <span style={{ fontWeight: 800, color: '#1a2e4a', fontSize: 14 }}>{combined}</span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="tp-modal-footer" style={{ marginTop: '24px' }}>
            <button type="button" className="tp-modal-cancel-btn" onClick={handleRequestClose} disabled={isSubmitting}>Cancel</button>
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
