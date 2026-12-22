import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { isFirebaseActive } from '../api/firebaseDb.js';
import {
  deleteResultEntry,
  saveResultEntry,
  getAllResults,
  subscribeToExams,
  saveExamSession,
  deleteExamSession,
  getStoredResultsFromLocal,
  subscribeToTeacherPanelData,
  saveTeacherPanelData,
  ensureFirebaseAuth,
  enrollExamParticipants,
  subscribeToExamParticipants,
  subscribeToExamResults,
  syncExamParticipants,
  deleteExamParticipantsForExam,
  validateAndSaveResultEntry,
  getStoredExamParticipantsFromLocal,
} from '../api/dataSchema.js';
import {
  EXAM_SCOPES,
  buildExamDocument,
  cleanSlug,
  computeExamStatistics,
  doesExamIdMatch,
  doesResultMatchExamScope,
  extractResultExamId,
  getClassGroupsWithIds,
  isAllGroupsLabel,
  resolveClassRecord,
  resolveExamScope,
  resolveGroupInfo,
  resolveScopedExamStudents,
  selectEligibleParticipantsForExam,
} from '../utils/examScope.js';
import { getBangladeshGradeInfo, getDynamicGradeInfo, getDynamicGradeInfoWithComponents, resolveRuleTotals } from '../utils/bangladeshGrading.js';
import { useSchoolProfile } from '../context/SchoolProfileContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useViewMode } from '../context/ViewModeContext.jsx';
import { getSchoolNameByClass, getBranchKeyByClass, getBranchByClass, getResolvedBranches, SCHOOL_BRANCHES, sortClasses, getActiveBranchKeys, isSameClass } from '../utils/schoolResolver.js';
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
import ExamConfigModal from './ExamConfigModal.jsx';
import PostExamPromotionModal from './PostExamPromotionModal.jsx';
import {
  POST_EXAM_OPERATION_TYPES,
  POST_EXAM_STATUSES,
  POST_EXAM_STATUS_META,
  deriveOperationStatus,
  derivePostExamStatus,
  normalizePostExamConfig,
} from '../utils/postExamPromotion.js';
import { loadGroupSubjectsFromFirestore, subscribeToGroupSubjects } from '../api/groupSubjects.js';
import { saveDynamicExamChanges, doesSubjectMatch, resolveSubjectId, getEligibleGroupSubjectsForExam } from '../api/subjectCascadeService.js';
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
export default function ExamResultView({
  classes = [],
  defaultToEntry = false,
  readOnly = false,
  currentTeacherAssignments = [],
  basePath = '',
  examIdParam = undefined,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const rawRouteExamId = examIdParam !== undefined ? examIdParam : params?.examId;
  const activeUrlExamId = useMemo(() => {
    if (!rawRouteExamId) return '';
    try {
      return decodeURIComponent(String(rawRouteExamId)).trim();
    } catch {
      return String(rawRouteExamId).trim();
    }
  }, [rawRouteExamId]);

  const resolvedBasePath = useMemo(() => {
    if (basePath) return basePath.replace(/\/+$/, '');
    const path = String(location?.pathname || '').replace(/\/+$/, '');
    if (activeUrlExamId) {
      const encoded = encodeURIComponent(activeUrlExamId);
      if (path.endsWith(`/${encoded}`)) return path.slice(0, -(encoded.length + 1)) || '/teacher/results';
      if (path.endsWith(`/${activeUrlExamId}`)) return path.slice(0, -(activeUrlExamId.length + 1)) || '/teacher/results';
    }
    return path || '/teacher/results';
  }, [basePath, location?.pathname, activeUrlExamId]);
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

  // Search & Filter States
  const [searchClass, setSearchClass] = useState('');
  const [searchRoll, setSearchRoll] = useState('');
  const [searchName, setSearchName] = useState('');
  const [searchGroup, setSearchGroup] = useState('');
  const [searchSubject, setSearchSubject] = useState('');
  const [sortBy, setSortBy] = useState('roll'); // 'roll' | 'name' | 'total' | 'gpa' | 'rank'
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 820 ? 25 : 50));
  const [selectedStudentKey, setSelectedStudentKey] = useState(null);
  const [showEntryForm, setShowEntryForm] = useState(!readOnly && defaultToEntry);
  const [selectedQuickParticipantId, setSelectedQuickParticipantId] = useState('');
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
  const [hasLoadedExamsRemote, setHasLoadedExamsRemote] = useState(() => !isFirebaseActive);
  const [hasLoadedExamsCollection, setHasLoadedExamsCollection] = useState(() => !isFirebaseActive);
  const showExamDirectorySkeleton = useDelayedLoading(!hasLoadedExamsRemote && examSessions.length === 0, 150);
  const [examParticipants, setExamParticipants] = useState([]);
  const [examScopedResults, setExamScopedResults] = useState([]);
  const [isLoadingExamData, setIsLoadingExamData] = useState(false);
  const [examDataError, setExamDataError] = useState('');
  const [examDataReloadTick, setExamDataReloadTick] = useState(0);
  const [isSyncingParticipants, setIsSyncingParticipants] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [promotionModalTab, setPromotionModalTab] = useState('preview');
  const [tabulationPaperSize, setTabulationPaperSize] = useState('a4'); // 'a4' | 'a3'
  const [optionalConfig, setOptionalConfig] = useState(() => readOptionalConfigLocal(activeSchoolId));
  const [groupSubjectsDocs, setGroupSubjectsDocs] = useState([]);
  const hasAuthoritativeExamsRef = useRef(false);
  const selectedExamSessionRef = useRef(null);
  const examDataRequestSeqRef = useRef(0);
  const prevUrlExamIdRef = useRef(activeUrlExamId);

  const resetTemporaryExamState = useCallback((preserveEntryForm = false) => {
    setSelectedStudentKey(null);
    setSearchRoll('');
    setSearchName('');
    setSearchSubject('');
    setCurrentPage(1);
    setSelectedQuickParticipantId('');
    setEditingResultKey(null);
    setEditingResultSource(null);
    setSelectionMode(false);
    setSelectedResultKeys([]);
    if (!preserveEntryForm) {
      setShowEntryForm(!readOnly && defaultToEntry);
    }
  }, [readOnly, defaultToEntry]);

  // Synchronize temporary page context whenever the URL :examId changes
  useEffect(() => {
    const prevId = prevUrlExamIdRef.current;
    if (prevId !== activeUrlExamId) {
      prevUrlExamIdRef.current = activeUrlExamId;
      const shouldOpenEntry = Boolean(location?.state?.openEntryForm && !readOnly);
      resetTemporaryExamState(shouldOpenEntry);
      if (shouldOpenEntry) {
        setShowEntryForm(true);
      }
      if (!activeUrlExamId) {
        setExamParticipants([]);
        setExamScopedResults([]);
        setIsLoadingExamData(false);
        setExamDataError('');
      }
    }
  }, [activeUrlExamId, location?.state, readOnly, resetTemporaryExamState]);

  const setSelectedExamSession = useCallback((examOrNull, navOptions = {}) => {
    const id = examOrNull ? String(examOrNull.examId || examOrNull.id || examOrNull.key || '').trim() : '';
    if (id) {
      if (id !== activeUrlExamId) {
        resetTemporaryExamState(Boolean(navOptions.openEntryForm));
        navigate(`${resolvedBasePath}/${encodeURIComponent(id)}`, {
          state: navOptions.openEntryForm ? { openEntryForm: true } : undefined,
        });
      } else if (navOptions.openEntryForm && !readOnly) {
        setShowEntryForm(true);
      }
    } else {
      resetTemporaryExamState(false);
      setExamParticipants([]);
      setExamScopedResults([]);
      setIsLoadingExamData(false);
      setExamDataError('');
      setShowConfigModal(false);
      setEditingExam(null);
      if (activeUrlExamId || location.pathname !== resolvedBasePath) {
        navigate(resolvedBasePath);
      }
    }
  }, [activeUrlExamId, location.pathname, navigate, readOnly, resolvedBasePath, resetTemporaryExamState]);

  useEffect(() => {
    let active = true;
    loadOptionalConfig(activeSchoolId).then((cfg) => {
      if (active && cfg) setOptionalConfig(cfg);
    });
    const unsubRemote = subscribeToOptionalConfig(activeSchoolId, (cfg) => {
      if (active && cfg) setOptionalConfig(cfg);
    });
    const onCfgUpdate = (e) => {
      if (!e?.detail?.schoolId || e.detail.schoolId === activeSchoolId) {
        setOptionalConfig(e.detail?.config || readOptionalConfigLocal(activeSchoolId));
      }
    };
    window.addEventListener('schoolOptionalConfigUpdate', onCfgUpdate);

    loadGroupSubjectsFromFirestore(activeSchoolId).then((docs) => {
      if (active && Array.isArray(docs)) setGroupSubjectsDocs(docs);
    });
    const unsubGroupSubs = subscribeToGroupSubjects(
      activeSchoolId,
      (docs) => {
        if (active && Array.isArray(docs)) setGroupSubjectsDocs(docs);
      },
      () => {}
    );

    const onResultsPurged = (e) => {
      const detail = e?.detail || {};
      if (detail.schoolId && activeSchoolId && detail.schoolId !== activeSchoolId) return;
      const examIdSet = new Set((detail.affectedExamIds || []).map((id) => String(id).trim().toLowerCase()));
      const subId = detail.subjectId || '';
      const subName = detail.subjectName || '';
      const keepResult = (r) => {
        if (!r) return false;
        const rExam = String(r.examId || r.term || 'current').trim().toLowerCase();
        if (examIdSet.size > 0 && !examIdSet.has(rExam)) return true;
        return !doesSubjectMatch(r.subjectId || r.subject, subId, subName);
      };
      setEnteredResults((prev) => prev.filter(keepResult));
      setFirestoreResults((prev) => prev.filter(keepResult));
      setExamScopedResults((prev) => prev.filter(keepResult));
    };
    window.addEventListener('schoolResultsPurged', onResultsPurged);

    return () => {
      active = false;
      unsubRemote?.();
      unsubGroupSubs?.();
      window.removeEventListener('schoolOptionalConfigUpdate', onCfgUpdate);
      window.removeEventListener('schoolResultsPurged', onResultsPurged);
    };
  }, [activeSchoolId]);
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

  const deletedExamKeysRef = useRef(deletedExamKeys);
  deletedExamKeysRef.current = deletedExamKeys;

  const isExamDeletedWithKeys = useCallback((examId, targetClass, examName, keysList, activeSessionsList) => {
    if (!keysList || keysList.length === 0) return false;
    const cleanId = String(examId || '').trim();
    const cleanClass = String(targetClass || '').trim();
    const cleanName = String(examName || '').trim();

    const existsInActiveExamSessions = Array.isArray(activeSessionsList) && activeSessionsList.some((e) => {
      const eId = String(e?.examId || e?.id || e?.key || '').trim();
      return eId && eId === cleanId && e?.status !== 'deleted';
    });
    if (existsInActiveExamSessions) return false;

    return (
      (cleanId && keysList.includes(cleanId)) ||
      (cleanId && cleanClass && keysList.includes(`${cleanId}::${cleanClass}`)) ||
      (cleanName && cleanClass && keysList.includes(`${cleanName}::${cleanClass}`))
    );
  }, []);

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
          try {
            await deleteExamParticipantsForExam(targetExamId, activeSchoolId);
          } catch (err) {
            console.warn('Participant delete failed:', err);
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
        activeUrlExamId &&
        targetExamId === activeUrlExamId
      ) {
        setSelectedExamSession(null);
      }
    }
  };

  useEffect(() => {
    let active = true;
    // Reset school-scoped results immediately when school changes to avoid cross-school data flash
    const initialLocal = getStoredResultsFromLocal(activeSchoolId);
    setFirestoreResults(Array.isArray(initialLocal) ? initialLocal : []);

    const stripHeavyCacheFields = (docs) =>
      (Array.isArray(docs) ? docs : []).map((d) => {
        if (!d || typeof d !== 'object') return d;
        const pic = d.profilePic;
        if (typeof pic === 'string' && pic.length > 256) {
          const { profilePic: _ignored, ...rest } = d;
          return rest;
        }
        return d;
      });

    // Replace permanent full-collection `results` onSnapshot with targeted one-time fetch on mount/directory
    // to prevent retaining all exams' documents & large Base64 strings permanently in mobile WebView heap.
    Promise.resolve(getAllResults(activeSchoolId, { throwOnError: true }))
      .then((docs) => {
        if (!active) return;
        setHasLoadedExamsRemote(true);
        const normalizedDocs = (Array.isArray(docs) ? docs : []).map((data) => {
          const key = data?.resultId || data?.id || data?.key || `${data?.studentId || ''}-${data?.subject || ''}`;
          return { key, id: key, resultId: key, ...data };
        });

        setFirestoreResults((prev) => {
          // Merge any teacherPanel legacy docs if not already in authoritative `results` collection
          const map = new Map();
          normalizedDocs.forEach((doc) => {
            const k = String(doc.key || doc.id || doc.resultId || '');
            if (k) map.set(k, doc);
          });
          (Array.isArray(prev) ? prev : []).forEach((doc) => {
            if (!doc) return;
            const k = String(doc.key || doc.id || doc.resultId || '');
            if (k && !map.has(k) && doc._fromTeacherPanel) {
              map.set(k, doc);
            }
          });
          const next = Array.from(map.values());
          try {
            const legacyKey = activeSchoolId ? `progga_stored_results_${activeSchoolId}` : 'progga_stored_results';
            const primaryKey = `scholasticbase_results_${activeSchoolId || 'PROGGA_DEFAULT'}`;
            if (typeof window !== 'undefined' && window.localStorage) {
              const serialized = JSON.stringify(stripHeavyCacheFields(next));
              if (serialized.length <= 2 * 1024 * 1024) {
                window.localStorage.setItem(primaryKey, serialized);
                window.localStorage.setItem(legacyKey, serialized);
              }
            }
          } catch {
            // ignore storage quota error
          }
          return next;
        });
      })
      .catch((err) => {
        if (!active) return;
        const code = String(err?.code || '').toLowerCase();
        const msg = String(err?.message || '').toLowerCase();
        if (code !== 'permission-denied' && !msg.includes('permission')) {
          console.warn('Could not load result entries:', err?.message || err);
        }
        const localDocs = getStoredResultsFromLocal(activeSchoolId);
        if (localDocs.length > 0) setFirestoreResults(localDocs);
        setHasLoadedExamsRemote(true);
      });

    const handleStorageChange = (e) => {
      if (!active) return;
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
    window.addEventListener('storage', handleStorageChange);

    const unsubscribeTeacherPanel = subscribeToTeacherPanelData(
      (docSnap) => {
        if (!active || !docSnap || !docSnap.exists()) return;
        const remoteData = docSnap.data();

        if (Array.isArray(remoteData?.examSessions)) {
          const keysSnapshot = deletedExamKeysRef.current;
          const freshExams = remoteData.examSessions.filter((exam) => {
            const k = exam?.examId || exam?.id || exam?.key;
            return k && !isExamDeletedWithKeys(k, exam?.targetClass, exam?.name, keysSnapshot, []);
          });
          setExamSessions((prev) => {
            const map = new Map();
            // When authoritative `exams` collection has loaded, keep newer records by updatedAt
            const baseList = hasAuthoritativeExamsRef.current ? prev : [];
            freshExams.forEach((ex) => {
              const id = ex?.examId || ex?.id || ex?.key;
              if (id) map.set(id, ex);
            });
            baseList.forEach((ex) => {
              const id = ex?.examId || ex?.id || ex?.key;
              if (!id) return;
              const existing = map.get(id);
              if (!existing || String(ex.updatedAt || '') >= String(existing.updatedAt || '')) {
                map.set(id, ex);
              }
            });
            const merged = Array.from(map.values());
            saveStoredExamSessions(merged, activeSchoolId);
            return merged;
          });
        }

        if (Array.isArray(remoteData?.storedResults) && remoteData.storedResults.length > 0) {
          setFirestoreResults((prev) => {
            const map = new Map();
            remoteData.storedResults.forEach((r) => {
              if (!r) return;
              const k = String(r.key || r.id || r.resultId || `${extractResultExamId(r)}-${r.studentId || ''}-${r.subject || ''}`);
              if (k) map.set(k, { ...r, _fromTeacherPanel: true });
            });
            (Array.isArray(prev) ? prev : []).forEach((r) => {
              if (!r) return;
              const k = String(r.key || r.id || r.resultId || `${extractResultExamId(r)}-${r.studentId || ''}-${r.subject || ''}`);
              if (k) map.set(k, r);
            });
            return Array.from(map.values());
          });
        }
      },
      () => { },
      activeSchoolId
    );

    return () => {
      active = false;
      if (typeof unsubscribeTeacherPanel === 'function') unsubscribeTeacherPanel();
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [activeSchoolId, isExamDeletedWithKeys]);

  useEffect(() => {
    let active = true;
    hasAuthoritativeExamsRef.current = false;
    setHasLoadedExamsCollection(!isFirebaseActive);
    setExamSessions(getStoredExamSessions(activeSchoolId));

    const unsubscribe = subscribeToExams(
      (snapshot) => {
        if (!active || !snapshot || !snapshot.docs) return;
        hasAuthoritativeExamsRef.current = true;
        setHasLoadedExamsRemote(true);
        setHasLoadedExamsCollection(true);
        const firestoreDocs = snapshot.docs.map((item) => {
          const data = item.data() || {};
          const examId = data.examId || item.id;
          return { key: item.id, id: item.id, examId, ...data };
        });

        const map = new Map();
        const activeServerExamIds = new Set();
        firestoreDocs.forEach((item) => {
          const id = item?.examId || item?.id || item?.key;
          if (id && item?.status !== 'deleted') {
            activeServerExamIds.add(id);
            map.set(id, item);
          }
        });

        const currentDeletedKeys = deletedExamKeysRef.current;
        if (activeServerExamIds.size > 0 && Array.isArray(currentDeletedKeys) && currentDeletedKeys.length > 0) {
          const hasStaleKeys = currentDeletedKeys.some((k) => activeServerExamIds.has(k) || activeServerExamIds.has(k.split('::')[0]));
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

        const merged = Array.from(map.values());
        setExamSessions(merged);
        saveStoredExamSessions(merged, activeSchoolId);
      },
      (err) => {
        if (!active) return;
        const code = String(err?.code || '').toLowerCase();
        const msg = String(err?.message || '').toLowerCase();
        if (code !== 'permission-denied' && !msg.includes('permission')) {
          console.warn('Could not subscribe to exam sessions:', err?.message || err);
        }
        const localDocs = getStoredExamSessions(activeSchoolId);
        if (localDocs.length > 0) setExamSessions(localDocs);
        setHasLoadedExamsCollection(true);
      },
      activeSchoolId
    );

    const handleExamStorageChange = (e) => {
      if (!active) return;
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
      if (!active) return;
      const localDocs = getStoredExamSessions(activeSchoolId);
      if (localDocs.length > 0) setExamSessions(localDocs);
    };

    window.addEventListener('storage', handleExamStorageChange);
    window.addEventListener('schoolExamsUpdate', handleCustomExamsUpdate);

    return () => {
      active = false;
      if (typeof unsubscribe === 'function') unsubscribe();
      window.removeEventListener('storage', handleExamStorageChange);
      window.removeEventListener('schoolExamsUpdate', handleCustomExamsUpdate);
    };
  }, [activeSchoolId]);

  const safeClasses = useMemo(() => sortClasses(Array.isArray(classes) ? classes : []), [classes]);
  const allowedClassNamesNormalized = useMemo(() =>
    new Set(safeClasses.map(c => String(c?.className || '').trim().toLowerCase()).filter(Boolean)),
    [safeClasses]
  );
  const hasClassScope = allowedClassNamesNormalized.size > 0;
  const isResultInAllowedClass = useCallback((result) => {
    if (!hasClassScope) return true;
    const resClass = String(result?.class || result?.targetClass || result?.className || '').trim();
    if (!resClass) return false;
    if (allowedClassNamesNormalized.has(resClass.toLowerCase())) return true;
    return safeClasses.some((c) => isSameClass(c?.className, resClass));
  }, [hasClassScope, allowedClassNamesNormalized, safeClasses]);

  // Helper to check if an exam has been deleted
  const isExamDeleted = useCallback((examId, targetClass, examName) => {
    return isExamDeletedWithKeys(examId, targetClass, examName, deletedExamKeys, examSessions);
  }, [deletedExamKeys, examSessions, isExamDeletedWithKeys]);

  const allResults = useMemo(() => {
    return [...(enteredResults || []), ...(firestoreResults || [])];
  }, [enteredResults, firestoreResults]);

  // Helper to filter results for an exam card (respecting exam group/scope)
  const getEnrolledResultsForExamCard = useCallback((examOrId, targetClass) => {
    const isExamObj = typeof examOrId === 'object' && examOrId !== null;
    const examId = isExamObj ? (examOrId.examId || examOrId.id || examOrId.key) : examOrId;
    const scope = isExamObj
      ? resolveExamScope(examOrId, classes)
      : resolveExamScope({ examId, targetClass, targetGroup: 'All', examScope: 'CLASS' }, classes);

    return (allResults || []).filter((r) => {
      if (!r || !isResultInAllowedClass(r)) return false;
      return doesResultMatchExamScope(r, scope, null, activeSchoolId);
    });
  }, [allResults, classes, activeSchoolId, isResultInAllowedClass]);

  const teacherAssignmentScope = useMemo(() => {
    const list = Array.isArray(currentTeacherAssignments) ? currentTeacherAssignments : [];
    if (list.length === 0) return { restricted: false, classTeachers: new Set(), groupKeys: new Set() };
    const classTeachers = new Set();
    const groupKeys = new Set();
    list.forEach((a) => {
      if (!a) return;
      let cName = String(a.className || '').trim();
      if (!cName && a.classIdx != null && classes[Number(a.classIdx)]) {
        cName = String(classes[Number(a.classIdx)].className || '').trim();
      }
      if (!cName) return;
      const cSlug = cleanSlug(cName, '');
      if (a.scope === 'classTeacher') {
        classTeachers.add(cSlug);
      } else if (a.groupName) {
        groupKeys.add(`${cSlug}::${cleanSlug(a.groupName, '')}`);
      } else {
        classTeachers.add(cSlug);
      }
    });
    return { restricted: true, classTeachers, groupKeys };
  }, [currentTeacherAssignments, classes]);

  const isExamAllowedForTeacher = useCallback((exam) => {
    if (!teacherAssignmentScope.restricted) return true;
    const scope = resolveExamScope(exam, classes);
    const cSlug = cleanSlug(scope.className || exam?.targetClass, '');
    if (teacherAssignmentScope.classTeachers.has(cSlug)) return true;
    if (scope.examScope === EXAM_SCOPES.GROUP && scope.groupName) {
      return teacherAssignmentScope.groupKeys.has(`${cSlug}::${cleanSlug(scope.groupName, '')}`);
    }
    if (scope.examScope === EXAM_SCOPES.CLASS) {
      return Array.from(teacherAssignmentScope.groupKeys).some((k) => k.startsWith(`${cSlug}::`));
    }
    return false;
  }, [teacherAssignmentScope, classes]);

  const uniqueExamIdsInResults = useMemo(() => {
    const ids = new Set();
    allResults.forEach((r) => {
      if (r) ids.add(extractResultExamId(r) || 'current');
    });
    return [...ids];
  }, [allResults]);

  const unfilteredExamsWithResults = useMemo(() => {
    const list = [];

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

    if (Array.isArray(uniqueExamIdsInResults)) {
      uniqueExamIdsInResults.forEach((examId) => {
        const matchingResults = allResults.filter((r) => (extractResultExamId(r) || 'current') === examId);
        const targetClasses = [...new Set(matchingResults.map((r) => r.class || r.targetClass || r.className).filter(Boolean))];

        targetClasses.forEach((cls) => {
          const name = examId === 'current' ? 'General Term (Legacy)' : examId;
          if (isExamDeleted(examId, cls, name)) return;
          if (list.some((e) => doesExamIdMatch({ examId }, e) && isSameClass(e.targetClass, cls))) return;

          const enrolledResults = getEnrolledResultsForExamCard(examId, cls);
          if (enrolledResults.length === 0) return;

          list.push({
            examId,
            name,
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

  const examsWithResults = useMemo(() => {
    return unfilteredExamsWithResults.filter((candidate) => isExamAllowedForTeacher(candidate));
  }, [unfilteredExamsWithResults, isExamAllowedForTeacher]);

  // URL is the single source of truth for the currently opened examination
  const selectedExamSession = useMemo(() => {
    if (!activeUrlExamId) return null;
    return examsWithResults.find(
      (e) => String(e?.examId || e?.id || e?.key || '').trim() === activeUrlExamId
    ) || null;
  }, [activeUrlExamId, examsWithResults]);

  const rawExamForUrl = useMemo(() => {
    if (!activeUrlExamId) return null;
    return unfilteredExamsWithResults.find(
      (e) => String(e?.examId || e?.id || e?.key || '').trim() === activeUrlExamId
    ) || null;
  }, [activeUrlExamId, unfilteredExamsWithResults]);

  const examRouteStatus = useMemo(() => {
    if (!activeUrlExamId) return 'directory';
    if (selectedExamSession) return 'ready';
    if (rawExamForUrl && !isExamAllowedForTeacher(rawExamForUrl)) return 'forbidden';
    if (!hasLoadedExamsCollection) return 'loading';
    return 'not_found';
  }, [activeUrlExamId, selectedExamSession, rawExamForUrl, isExamAllowedForTeacher, hasLoadedExamsCollection]);

  const activeExamId = useMemo(() => {
    if (!selectedExamSession) return '';
    return String(selectedExamSession.examId || selectedExamSession.id || selectedExamSession.key || '').trim();
  }, [selectedExamSession]);

  const activeExamScope = useMemo(() => {
    if (!selectedExamSession) return null;
    return resolveExamScope(selectedExamSession, classes);
  }, [selectedExamSession, classes]);

  useEffect(() => {
    selectedExamSessionRef.current = selectedExamSession;
  }, [selectedExamSession]);

  // Subscribe to targeted exam participants & results ONLY for the authorized selected exam
  useEffect(() => {
    const requestSeq = ++examDataRequestSeqRef.current;
    let active = true;

    if (!activeExamId || examRouteStatus !== 'ready') {
      setExamParticipants([]);
      setExamScopedResults([]);
      setIsLoadingExamData(false);
      setExamDataError('');
      return () => {
        active = false;
      };
    }

    // Clear previous exam results immediately so Exam A data never flashes on Exam B
    setExamScopedResults([]);
    setExamDataError('');
    setIsLoadingExamData(Boolean(isFirebaseActive));

    const cachedParticipants = getStoredExamParticipantsFromLocal(activeExamId, activeSchoolId);
    setExamParticipants(cachedParticipants.length > 0 ? cachedParticipants : []);

    let participantsLoaded = !isFirebaseActive;
    let resultsLoaded = !isFirebaseActive;
    const maybeClearLoading = () => {
      if (active && requestSeq === examDataRequestSeqRef.current && participantsLoaded && resultsLoaded) {
        setIsLoadingExamData(false);
      }
    };

    const unsubParticipants = subscribeToExamParticipants(
      activeExamId,
      (docs) => {
        if (!active || requestSeq !== examDataRequestSeqRef.current) return;
        participantsLoaded = true;
        setExamParticipants(Array.isArray(docs) ? docs : []);
        maybeClearLoading();
      },
      (err) => {
        if (!active || requestSeq !== examDataRequestSeqRef.current) return;
        console.warn('Could not subscribe to exam participants:', err);
        participantsLoaded = true;
        const code = String(err?.code || '').toLowerCase();
        if (code.includes('permission')) {
          setExamDataError('Permission denied while loading exam participants.');
        } else {
          setExamDataError('Unable to load examination participants. Please try again.');
        }
        maybeClearLoading();
      },
      activeSchoolId
    );

    const unsubExamRes = subscribeToExamResults(
      selectedExamSessionRef.current || activeExamId,
      (snap) => {
        if (!active || requestSeq !== examDataRequestSeqRef.current || !snap?.docs) return;
        resultsLoaded = true;
        const docs = snap.docs.map((item) => {
          const data = item.data() || {};
          const key = data.resultId || item.id;
          return { key, id: key, resultId: key, ...data };
        });
        setExamScopedResults(docs);
        setExamDataError('');
        maybeClearLoading();
      },
      (err) => {
        if (!active || requestSeq !== examDataRequestSeqRef.current) return;
        console.warn('Could not subscribe to exam results:', err);
        resultsLoaded = true;
        const code = String(err?.code || '').toLowerCase();
        if (code.includes('permission')) {
          setExamDataError('Permission denied while loading exam results.');
        } else {
          setExamDataError('Unable to load examination results (Unable to reach Firestore right now). Please try again.');
        }
        maybeClearLoading();
      },
      activeSchoolId
    );

    return () => {
      active = false;
      if (typeof unsubParticipants === 'function') unsubParticipants();
      if (typeof unsubExamRes === 'function') unsubExamRes();
    };
  }, [activeExamId, activeSchoolId, examRouteStatus, examDataReloadTick]);

  // Preset search class, locked group, and entry form meta when selecting exam session
  useEffect(() => {
    if (selectedExamSession && activeExamScope) {
      setSearchClass(activeExamScope.className || selectedExamSession.targetClass || '');
      if (activeExamScope.examScope === EXAM_SCOPES.GROUP && activeExamScope.isValid) {
        setSearchGroup(activeExamScope.groupName);
      } else {
        setSearchGroup('');
      }
      if (showEntryForm && !editingResultKey) {
        setEntryMeta(prev => ({
          ...prev,
          class: activeExamScope.className || selectedExamSession.targetClass || '',
          group: activeExamScope.examScope === EXAM_SCOPES.GROUP ? activeExamScope.groupName : prev.group,
        }));
      }
    } else if (!selectedExamSession) {
      setSearchClass('');
      setSearchGroup('');
    }
  }, [selectedExamSession, activeExamScope, showEntryForm, editingResultKey]);

  useEffect(() => {
    if (readOnly) {
      setShowEntryForm(false);
      setSelectionMode(false);
      setSelectedResultKeys([]);
    }
  }, [readOnly]);

  const getGradeFromMarks = (marks) => getBangladeshGradeInfo(marks).grade;

  const classOptions = useMemo(() => sortClasses(safeClasses.map(c => c?.className).filter(Boolean)), [safeClasses]);
  const selectedClassData = safeClasses.find(c => c?.className === entryMeta.class);
  const selectedClassGroups = useMemo(() => normalizeGroupList(selectedClassData?.groups), [selectedClassData]);
  const searchClassObj = safeClasses.find(c => c?.className === searchClass);
  const searchClassGroups = useMemo(() => normalizeGroupList(searchClassObj?.groups), [searchClassObj]);
  const entrySubjectOptions = useMemo(() => {
    if (selectedExamSession?.subjectRules && Object.keys(selectedExamSession.subjectRules).length > 0) {
      const ordered = Array.isArray(selectedExamSession.subjectOrder) && selectedExamSession.subjectOrder.length > 0
        ? selectedExamSession.subjectOrder.filter((s) => selectedExamSession.subjectRules[s])
        : [];
      const ruleSubjects = normalizeSubjects([...ordered, ...Object.keys(selectedExamSession.subjectRules)]);
      if (selectedExamSession?.optionalSnapshot?.optionalSubjectEnabled && entryMeta.studentId) {
        return ruleSubjects.filter((sub) =>
          isStudentApplicableForSubject(selectedExamSession, {
            id: entryMeta.studentId,
            studentId: entryMeta.studentId,
            roll: entryMeta.roll,
            name: entryMeta.name,
          }, sub)
        );
      }
      return ruleSubjects;
    }

    if (selectedExamSession) {
      const eligibility = getEligibleGroupSubjectsForExam({
        exam: selectedExamSession,
        classObj: selectedClassData,
        groupName: activeExamScope?.examScope === EXAM_SCOPES.GROUP ? activeExamScope.groupName : entryMeta.group,
        groupId: activeExamScope?.examScope === EXAM_SCOPES.GROUP ? activeExamScope.groupId : '',
        branchId: activeExamScope?.branchId,
        groupSubjectsDocs,
        optionalConfig,
        schoolId: activeSchoolId,
      });
      if (eligibility.allSubjects.length > 0) {
        return eligibility.allSubjects;
      }
    }

    const groupKey = activeExamScope?.examScope === EXAM_SCOPES.GROUP
      ? activeExamScope.groupName
      : entryMeta.group;
    const groupSubjects = (groupKey && selectedClassData?.groupSubjects?.[groupKey]) || [];
    if (activeExamScope?.examScope === EXAM_SCOPES.GROUP) {
      return normalizeSubjects(groupSubjects);
    }
    const classSubjects = Object.values(selectedClassData?.groupSubjects || {}).flat();
    const subjects = normalizeSubjects(groupSubjects.length > 0 ? groupSubjects : classSubjects);
    return subjects.length > 0 ? subjects : DEFAULT_SUBJECTS;
  }, [selectedExamSession, activeExamScope, selectedClassData, groupSubjectsDocs, optionalConfig, activeSchoolId, entryMeta.group, entryMeta.studentId, entryMeta.roll, entryMeta.name]);

  useEffect(() => {
    if (entrySubjectOptions.length === 0) return;
    setEntryRows((prev) => {
      let changed = false;
      const next = prev.map((row) => {
        if (row.subject && entrySubjectOptions.includes(row.subject)) return row;
        changed = true;
        return { ...row, subject: entrySubjectOptions[0] };
      });
      return changed ? next : prev;
    });
  }, [entrySubjectOptions]);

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
      setExamScopedResults(prev => prev.filter(r => !firestoreSet.has(r.key || r.id || r.resultId)));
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
      setExamScopedResults(prev => prev.filter(r => (r.key || r.id || r.resultId) !== resultKey));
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
      showAlert('Please select an enrolled participant before saving marks.', 'Missing Student', 'warning');
      return;
    }

    // A row is valid when it has a subject and at least a CQ mark (or legacy marks)
    const validRows = entryRows.filter(row =>
      row.subject.trim() && (String(row.cqMarks ?? '').trim() !== '' || String(row.marks ?? '').trim() !== '')
    );
    if (validRows.length === 0) {
      return;
    }

    try {
      if (editingResultKey) {
        const row = validRows[0];
        const results = (editingResultSource === 'firestore' ? firestoreResults : enteredResults).filter(isResultInAllowedClass);
        const originalResult = results.find(r => r.key === editingResultKey);
        const examIdToSave = originalResult?.examId || selectedExamSession?.examId || selectedExamSession?.id || selectedExamSession?.key || 'current';
        const examObj = examSessions.find(e => (e.examId || e.id || e.key) === examIdToSave) || selectedExamSession;
        const rule = examObj?.subjectRules?.[row.subject] || { totalMarks: 100, passMarks: 33 };
        const resolved = resolveRuleTotals(rule);

        let cqMarks, mcqMarks, marks;
        if (resolved.hasCqMcq) {
          cqMarks = Number(row.cqMarks ?? 0);
          mcqMarks = resolved.hasMcq ? Number(row.mcqMarks ?? 0) : 0;
          marks = cqMarks + mcqMarks;
        } else {
          marks = parseInt(row.cqMarks ?? row.marks, 10);
          if (Number.isNaN(marks)) return;
          cqMarks = marks;
          mcqMarks = 0;
        }

        const gradeInfo = getDynamicGradeInfoWithComponents(cqMarks, mcqMarks, rule);
        const groupInfo = resolveGroupInfo(selectedClassData, entryMeta.group);
        const updatedResult = {
          class: entryMeta.class,
          roll: entryMeta.roll,
          name: entryMeta.name,
          studentName: entryMeta.name,
          fatherName: entryMeta.fatherName || 'N/A',
          motherName: entryMeta.motherName || 'N/A',
          studentId: entryMeta.studentId || 'N/A',
          group: groupInfo.groupName || entryMeta.group || 'N/A',
          groupId: groupInfo.groupId || '',
          section: groupInfo.groupName || entryMeta.group || 'N/A',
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
          key: editingResultKey,
        };

        if (examObj) {
          await validateAndSaveResultEntry({
            result: updatedResult,
            exam: examObj,
            classes,
            participants: examParticipants,
            schoolId: activeSchoolId,
          });
        } else {
          await saveResultEntry(updatedResult, activeSchoolId);
        }
        const savedTimestamp = new Date().toISOString();
        const savedResult = {
          ...updatedResult,
          id: editingResultKey,
          resultId: editingResultKey,
          updatedAt: savedTimestamp,
        };
        setEnteredResults(prev => prev.map(result => result.key === editingResultKey ? {
          ...result,
          ...savedResult,
        } : result));
        setFirestoreResults(prev => {
          const exists = prev.some(r => (r.key || r.id || r.resultId) === editingResultKey);
          return exists
            ? prev.map(r => (r.key || r.id || r.resultId) === editingResultKey ? { ...r, ...savedResult } : r)
            : [savedResult, ...prev];
        });
        setExamScopedResults(prev => {
          const exists = prev.some(r => (r.key || r.id || r.resultId) === editingResultKey);
          return exists
            ? prev.map(r => (r.key || r.id || r.resultId) === editingResultKey ? { ...r, ...savedResult } : r)
            : [savedResult, ...prev];
        });
      } else {
        const examIdToSave = selectedExamSession?.examId || selectedExamSession?.id || selectedExamSession?.key || 'current';
        const consistentStudentId = String(entryMeta.studentId || '').trim() || cleanSlug(`${entryMeta.class}-${entryMeta.roll}-${entryMeta.name}`, 'stu');
        const groupInfo = resolveGroupInfo(selectedClassData, entryMeta.group);

        const newRows = validRows.map(row => {
          const rule = selectedExamSession?.subjectRules?.[row.subject] || { totalMarks: 100, passMarks: 33 };
          const resolved = resolveRuleTotals(rule);

          let cqMarks, mcqMarks, marks;
          if (resolved.hasCqMcq) {
            cqMarks = Number(row.cqMarks ?? 0);
            mcqMarks = resolved.hasMcq ? Number(row.mcqMarks ?? 0) : 0;
            marks = cqMarks + mcqMarks;
          } else {
            marks = parseInt(row.cqMarks ?? row.marks, 10);
            cqMarks = Number.isNaN(marks) ? 0 : marks;
            mcqMarks = 0;
            marks = Number.isNaN(marks) ? 0 : marks;
          }

          const gradeInfo = getDynamicGradeInfoWithComponents(cqMarks, mcqMarks, rule);
          const resultKey = `${cleanSlug(consistentStudentId, 'stu')}-${cleanSlug(examIdToSave, 'exam')}-${cleanSlug(row.subject, 'sub')}`;
          return {
            class: entryMeta.class,
            roll: entryMeta.roll,
            name: entryMeta.name,
            studentName: entryMeta.name,
            fatherName: entryMeta.fatherName || 'N/A',
            motherName: entryMeta.motherName || 'N/A',
            studentId: consistentStudentId,
            group: groupInfo.groupName || entryMeta.group || 'N/A',
            groupId: groupInfo.groupId || '',
            section: groupInfo.groupName || entryMeta.group || 'N/A',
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

        await Promise.all(
          newRows.map(({ key, ...result }) =>
            selectedExamSession
              ? validateAndSaveResultEntry({
                  result: { ...result, key },
                  exam: selectedExamSession,
                  classes,
                  participants: examParticipants,
                  schoolId: activeSchoolId,
                })
              : saveResultEntry({ ...result, schoolId: activeSchoolId, key }, activeSchoolId)
          )
        );
        const savedTimestamp = new Date().toISOString();
        const normalizedNewRows = newRows.map((row) => ({
          ...row,
          id: row.key,
          resultId: row.key,
          updatedAt: savedTimestamp,
        }));
        const upsertRows = (prevList) => {
          const map = new Map();
          (Array.isArray(prevList) ? prevList : []).forEach((item) => {
            if (!item) return;
            const k = item.key || item.id || item.resultId;
            if (k) map.set(k, item);
          });
          normalizedNewRows.forEach((row) => map.set(row.key, row));
          return Array.from(map.values());
        };
        setEnteredResults(upsertRows);
        setFirestoreResults(upsertRows);
        setExamScopedResults(upsertRows);
        const allUpdatedResults = [...(enteredResults || []), ...(firestoreResults || []), ...normalizedNewRows];
        saveTeacherPanelData({ storedResults: allUpdatedResults }, activeSchoolId).catch(() => { });
      }
    } catch (err) {
      showAlert(err?.message || 'Could not save result due to scope validation.', 'Validation Error', 'error');
      return;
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

  // Combine global results cache with targeted exam-scoped Firestore results
  const mergedResultsForActiveExam = useMemo(() => {
    if (!activeExamId) return [];
    const examMatcher = selectedExamSession || activeExamId;
    const map = new Map();
    const putRecord = (r) => {
      if (!r) return;
      const k = r.key || r.id || r.resultId || `${r.studentId || r.roll || ''}-${r.subject || ''}`;
      const existing = map.get(k);
      if (!existing || String(r.updatedAt || '') >= String(existing.updatedAt || '')) {
        map.set(k, r);
      }
    };
    (allResults || []).forEach((r) => {
      if (!r || !doesExamIdMatch(r, examMatcher)) return;
      putRecord(r);
    });
    (examScopedResults || []).forEach((r) => {
      if (!r) return;
      putRecord(r);
    });
    return Array.from(map.values());
  }, [activeExamId, selectedExamSession, allResults, examScopedResults]);

  // Authoritative Group/Participant-Isolated Student List for the selected exam session
  const scopedExamResolution = useMemo(() => {
    if (!selectedExamSession) {
      return { scope: null, participantsSource: 'none', students: [] };
    }
    return resolveScopedExamStudents({
      exam: selectedExamSession,
      classes,
      participants: examParticipants,
      examResults: mergedResultsForActiveExam,
      schoolId: activeSchoolId,
    });
  }, [selectedExamSession, classes, examParticipants, mergedResultsForActiveExam, activeSchoolId]);

  const studentResults = useMemo(() => {
    if (!selectedExamSession || !scopedExamResolution?.scope) return [];
    const scope = scopedExamResolution.scope;
    const scopedStudents = scopedExamResolution.students || [];
    if (scopedStudents.length === 0) return [];

    const grouped = {};
    const byStudentId = new Map();
    const byRollName = new Map();
    const byRollCounts = new Map();
    const byUniqueRoll = new Map();
    const participantIdsSet = new Set();
    const rollNameSet = new Set();

    scopedStudents.forEach((student, idx) => {
      const sId = String(student.studentId || student.id || '').trim();
      const rollNorm = String(student.roll || '').trim().toLowerCase();
      const nameNorm = String(student.name || '').trim().toLowerCase();
      const key = `${student.class || scope.className}::${sId || `${student.roll}-${student.name}`}`;
      const row = {
        key,
        class: student.class || scope.className || '',
        classId: student.classId || scope.classId || '',
        roll: student.roll || '00',
        name: student.name || 'Student',
        fatherName: student.fatherName || 'N/A',
        motherName: student.motherName || 'N/A',
        studentId: sId || 'N/A',
        group: student.group || scope.groupName || 'N/A',
        groupId: student.groupId || scope.groupId || '',
        profilePic: student.profilePic || '',
        subjects: [],
        _resultOrder: idx + 1,
        _fromLegacyResult: Boolean(student._fromLegacyResult),
      };
      grouped[key] = row;
      if (sId) {
        const lowerId = sId.toLowerCase();
        byStudentId.set(lowerId, key);
        participantIdsSet.add(lowerId);
      }
      if (rollNorm) {
        byRollCounts.set(rollNorm, (byRollCounts.get(rollNorm) || 0) + 1);
        if (!byUniqueRoll.has(rollNorm)) byUniqueRoll.set(rollNorm, key);
      }
      const rnKey = `${rollNorm}::${nameNorm}`;
      byRollName.set(rnKey, key);
      if (rollNorm && nameNorm) {
        rollNameSet.add(rnKey);
      }
    });

    const uniqueRollSet = new Set();
    byRollCounts.forEach((count, rollNorm) => {
      if (count !== 1) {
        byUniqueRoll.delete(rollNorm);
      } else {
        uniqueRollSet.add(rollNorm);
      }
    });

    const isLegacyOrUninitializedExam =
      scopedExamResolution.participantsSource !== 'examParticipants' &&
      !selectedExamSession?.participantsInitialized;

    const enforceParticipantSet =
      scopedExamResolution.participantsSource === 'examParticipants' ||
      scopedExamResolution.participantsSource === 'derived_group_roster'
        ? participantIdsSet
        : null;

    const participantMatchInfo = {
      allowLegacyFallback: isLegacyOrUninitializedExam,
      rollNameSet,
      uniqueRollSet,
    };

    const configuredSubjectKeys = selectedExamSession?.subjectRules
      ? Object.keys(selectedExamSession.subjectRules).filter(Boolean)
      : [];
    const configuredSlugSet = new Set(configuredSubjectKeys.map((s) => cleanSlug(s, '')));

    const validResults = mergedResultsForActiveExam.filter((r) => {
      if (!doesResultMatchExamScope(r, scope, enforceParticipantSet, activeSchoolId, participantMatchInfo) || !isResultInAllowedClass(r)) {
        return false;
      }
      if (configuredSlugSet.size > 0 && !selectedExamSession?.isLegacy && selectedExamSession?.participantsInitialized) {
        return configuredSlugSet.has(cleanSlug(r.subjectId || r.subject, ''));
      }
      return true;
    });

    const seenResultKeys = new Set();
    validResults.forEach((result) => {
      if (!result) return;
      const rId = String(result.studentId || '').trim().toLowerCase();
      const rName = String(result.name || result.studentName || '').trim().toLowerCase();
      const rRoll = String(result.roll || '').trim().toLowerCase();

      const targetKey =
        (rId && byStudentId.get(rId)) ||
        byRollName.get(`${rRoll}::${rName}`) ||
        (isLegacyOrUninitializedExam && rRoll ? byUniqueRoll.get(rRoll) : null) ||
        null;

      // Never add non-enrolled students from stray results
      if (!targetKey || !grouped[targetKey]) return;

      const dedupSubKey = `${targetKey}::${String(result.subject || '').trim().toLowerCase()}`;
      if (seenResultKeys.has(dedupSubKey)) return;
      seenResultKeys.add(dedupSubKey);

      const rule = selectedExamSession?.subjectRules?.[result?.subject] || { totalMarks: 100, passMarks: 33 };
      const resolved = resolveRuleTotals(rule);

      const rawCq = result.cqMarks != null && result.cqMarks !== '' ? Number(result.cqMarks) : null;
      const rawMcq = result.mcqMarks != null && result.mcqMarks !== '' ? Number(result.mcqMarks) : null;
      const hasCqMcqData = rawCq != null && Number.isFinite(rawCq);

      const calculatedMarks = hasCqMcqData
        ? (rawCq + (rawMcq != null && Number.isFinite(rawMcq) ? rawMcq : 0))
        : Number(result.marks ?? 0);

      const gradeInfo = hasCqMcqData || resolved.hasCqMcq
        ? getDynamicGradeInfoWithComponents(
          hasCqMcqData ? rawCq : calculatedMarks,
          rawMcq ?? 0,
          rule
        )
        : getDynamicGradeInfo(calculatedMarks, resolved.totalMarks, resolved.passMarks);

      grouped[targetKey].subjects.push({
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
      });
    });

    return Object.values(grouped);
  }, [selectedExamSession, scopedExamResolution, mergedResultsForActiveExam, activeSchoolId, isResultInAllowedClass, firestoreResults]);

  // Filter based on search criteria (strictly within the exam's enrolled participants)
  const subjectOptions = useMemo(() => {
    const subjects = new Set();
    if (selectedExamSession?.subjectRules) {
      Object.keys(selectedExamSession.subjectRules).forEach((s) => s && subjects.add(s));
    }
    studentResults.forEach((student) => {
      (student.subjects || []).forEach((subject) => {
        if (subject?.subject) subjects.add(subject.subject);
      });
    });
    return [...subjects].sort();
  }, [selectedExamSession, studentResults]);

  const filteredResults = useMemo(() => {
    const isGroupExam = activeExamScope?.examScope === EXAM_SCOPES.GROUP && activeExamScope?.isValid;
    const lockedGroupLower = isGroupExam ? activeExamScope.groupName.toLowerCase() : '';
    const hasClassFilter = Boolean(searchClass);
    const hasGroupFilter = isGroupExam ? true : (Boolean(searchGroup) && !isAllGroupsLabel(searchGroup));
    const qRoll = String(searchRoll || '').trim().toLowerCase();
    const qName = String(searchName || '').trim().toLowerCase();

    return studentResults.filter((student) => {
      const classMatch = !hasClassFilter || isSameClass(student.class, searchClass);
      const rollMatch = !qRoll || String(student.roll || '').trim().toLowerCase().includes(qRoll);
      const nameMatch = !qName || String(student.name || '').toLowerCase().includes(qName) || String(student.roll || '').toLowerCase().includes(qName);
      const targetGrp = isGroupExam ? lockedGroupLower : String(searchGroup || '').trim().toLowerCase();
      const studentGrpLower = extractGroupLabel(student.group).toLowerCase();
      const isNeutralLegacyGroup = !studentGrpLower || studentGrpLower === 'n/a' || studentGrpLower === 'general';
      const groupMatch = !hasGroupFilter
        || studentGrpLower === targetGrp
        || (isGroupExam && isNeutralLegacyGroup && student._fromLegacyResult);
      const subjectMatch = !searchSubject || (student.subjects || []).some((subject) => subject?.subject?.toLowerCase().includes(searchSubject.toLowerCase()));
      return classMatch && rollMatch && nameMatch && groupMatch && subjectMatch;
    });
  }, [studentResults, activeExamScope, searchClass, searchRoll, searchName, searchGroup, searchSubject]);

  const calculateAverageMarks = (subjects = []) => {
    const marks = (subjects || [])
      .map((subject) => Number(subject?.marks))
      .filter((value) => Number.isFinite(value));

    if (marks.length === 0) return 0;
    return Math.round((marks.reduce((sum, value) => sum + value, 0) / marks.length) * 10) / 10;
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

  // Returns the expected subject list for a student based on their exam config or class+group config
  const getExpectedSubjects = (student) => {
    if (selectedExamSession?.optionalSnapshot?.optionalSubjectEnabled) {
      const snap = selectedExamSession.optionalSnapshot;
      const compulsory = (snap.compulsorySubjects || []).map((s) => String(s || '').trim()).filter(Boolean);
      const applicableOptional = (snap.optionalSubjects || [])
        .map((o) => String(o.subjectName || '').trim())
        .filter((subName) => subName && isStudentApplicableForSubject(selectedExamSession, student, subName));
      return Array.from(new Set([...compulsory, ...applicableOptional]));
    }

    if (selectedExamSession?.subjectRules && Object.keys(selectedExamSession.subjectRules).length > 0) {
      return Object.keys(selectedExamSession.subjectRules).map((sub) => String(sub || '').trim()).filter(Boolean);
    }

    const classData = resolveClassRecord(classes, student.class);
    if (!classData || !classData.groupSubjects) return [];

    const studentGroup = activeExamScope?.examScope === EXAM_SCOPES.GROUP && activeExamScope?.isValid
      ? activeExamScope.groupName
      : String(student.group || '').trim();
    let expected = [];
    if (studentGroup && classData.groupSubjects[studentGroup]) {
      expected = classData.groupSubjects[studentGroup] || [];
    } else if (activeExamScope?.examScope !== EXAM_SCOPES.GROUP) {
      const groups = Object.keys(classData.groupSubjects);
      if (groups.length === 1) {
        expected = classData.groupSubjects[groups[0]] || [];
      } else {
        const allSubjects = Object.values(classData.groupSubjects).flat();
        expected = [...new Set(allSubjects)];
      }
    }
    return expected.map((sub) => String(sub || '').trim()).filter(Boolean);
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
        totalMarksObtained += marks;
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

  // Evaluate & rank ALL enrolled participants of the active exam once (for accurate statistics & rank)
  const allEvaluatedParticipants = useMemo(() => {
    const withFlags = studentResults.map((student) => {
      const complete = isResultComplete(student);
      const summary = calculateResultSummary(student.subjects, complete, student);
      return {
        ...student,
        totalMarks: summary.totalMarks ?? 0,
        averageMarks: complete ? calculateAverageMarks(student.subjects) : 0,
        averageGpa: complete ? (summary.isOptionalMode ? summary.gradePoint : calculateAverageGpa(student.subjects)) : 0,
        baseGpa: summary.baseGpa ?? null,
        optionalBonus: summary.optionalBonus ?? null,
        isComplete: complete,
        status: summary.status,
      };
    });

    const passedStudents = withFlags.filter((s) => s.isComplete && s.status === 'Pass');
    const failedOrIncompleteStudents = withFlags.filter((s) => !s.isComplete || s.status === 'Fail');

    passedStudents.sort((a, b) => {
      if (b.averageMarks !== a.averageMarks) return b.averageMarks - a.averageMarks;
      if ((a._resultOrder || 0) !== (b._resultOrder || 0)) return (a._resultOrder || 0) - (b._resultOrder || 0);
      return a.name.localeCompare(b.name);
    });

    const rankByKey = new Map();
    passedStudents.forEach((student, index) => {
      rankByKey.set(student.key, index + 1);
    });

    return withFlags.map((student) => ({
      ...student,
      position: rankByKey.get(student.key) ?? null,
    }));
  }, [studentResults, classes, selectedExamSession]);

  // Exam-level statistics derived strictly from enrolled participants (never full Class when Group-scoped)
  const examStats = useMemo(() => computeExamStatistics(allEvaluatedParticipants), [allEvaluatedParticipants]);

  // Filter & sort within the evaluated participant list
  const rankedFilteredResults = useMemo(() => {
    const allowedKeys = new Set(filteredResults.map((s) => s.key));
    const filteredEvaluated = allEvaluatedParticipants.filter((s) => allowedKeys.has(s.key));

    const sorted = [...filteredEvaluated];
    sorted.sort((a, b) => {
      if (sortBy === 'name') {
        return String(a.name || '').localeCompare(String(b.name || ''));
      }
      if (sortBy === 'total') {
        if ((b.totalMarks || 0) !== (a.totalMarks || 0)) return (b.totalMarks || 0) - (a.totalMarks || 0);
      } else if (sortBy === 'gpa') {
        if ((b.averageGpa || 0) !== (a.averageGpa || 0)) return (b.averageGpa || 0) - (a.averageGpa || 0);
      } else if (sortBy === 'rank') {
        const posA = a.position ?? 999999;
        const posB = b.position ?? 999999;
        if (posA !== posB) return posA - posB;
      }
      // Default: sort by roll ascending
      const ra = parseInt(a.roll, 10);
      const rb = parseInt(b.roll, 10);
      if (!Number.isNaN(ra) && !Number.isNaN(rb) && ra !== rb) return ra - rb;
      return String(a.roll || '').localeCompare(String(b.roll || ''), undefined, { numeric: true });
    });

    return sorted;
  }, [allEvaluatedParticipants, filteredResults, sortBy]);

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
  }, [rankedFilteredResults]);

  const totalPages = useMemo(() => {
    if (pageSize <= 0 || overviewRows.length === 0) return 1;
    return Math.max(1, Math.ceil(overviewRows.length / pageSize));
  }, [overviewRows.length, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [currentPage, totalPages]);

  const paginatedOverviewRows = useMemo(() => {
    if (pageSize <= 0) return overviewRows;
    const startIdx = (currentPage - 1) * pageSize;
    return overviewRows.slice(startIdx, startIdx + pageSize);
  }, [overviewRows, currentPage, pageSize]);

  const visibleSubjectColumns = useMemo(() => {
    const subjectsSet = new Set();

    const seenSlugs = new Set();
    const addSubjectCol = (subName) => {
      const clean = String(subName || '').trim();
      if (!clean) return;
      if (searchSubject && !clean.toLowerCase().includes(searchSubject.toLowerCase())) return;
      const slug = cleanSlug(clean, '');
      if (slug && seenSlugs.has(slug)) return;
      if (slug) seenSlugs.add(slug);
      subjectsSet.add(clean);
    };

    // 1. If selectedExamSession has configured subjectRules, display those subjects in configured order
    const hasConfiguredRules = selectedExamSession?.subjectRules && Object.keys(selectedExamSession.subjectRules).length > 0;
    if (hasConfiguredRules) {
      const ordered = Array.isArray(selectedExamSession.subjectOrder) && selectedExamSession.subjectOrder.length > 0
        ? selectedExamSession.subjectOrder.filter((s) => selectedExamSession.subjectRules[s])
        : [];
      const allKeys = [...new Set([...ordered, ...Object.keys(selectedExamSession.subjectRules)])];
      allKeys.forEach(addSubjectCol);
      // For legacy / uninitialized exams, also include any historical subjects present in loaded results
      if (selectedExamSession?.isLegacy || !selectedExamSession?.participantsInitialized) {
        (rankedFilteredResults || []).forEach((student) => {
          (student.subjects || []).forEach((subObj) => addSubjectCol(subObj?.subject));
        });
      }
      return [...subjectsSet].filter(Boolean);
    }

    // 2. Fallback for legacy exams without subjectRules: subjects present in results or group configuration
    (rankedFilteredResults || []).forEach((student) => {
      (student.subjects || []).forEach((subObj) => {
        const subName = subObj?.subject;
        if (subName && (!searchSubject || subName.toLowerCase().includes(searchSubject.toLowerCase()))) {
          subjectsSet.add(subName);
        }
      });
    });

    if (subjectsSet.size === 0 && selectedExamSession?.targetClass) {
      const classObj = resolveClassRecord(classes, selectedExamSession.classId || selectedExamSession.targetClass);
      if (classObj?.groupSubjects) {
        if (activeExamScope?.examScope === EXAM_SCOPES.GROUP && activeExamScope?.groupName) {
          const grpList = classObj.groupSubjects[activeExamScope.groupName] || [];
          grpList.forEach((s) => {
            if (s && (!searchSubject || s.toLowerCase().includes(searchSubject.toLowerCase()))) {
              subjectsSet.add(String(s).trim());
            }
          });
        } else if (activeExamScope?.examScope === EXAM_SCOPES.CLASS) {
          Object.values(classObj.groupSubjects).forEach((subList) => {
            if (Array.isArray(subList)) {
              subList.forEach((s) => {
                if (s && (!searchSubject || s.toLowerCase().includes(searchSubject.toLowerCase()))) {
                  subjectsSet.add(String(s).trim());
                }
              });
            }
          });
        }
      }
      if (subjectsSet.size === 0 && Array.isArray(classObj?.subjects)) {
        classObj.subjects.forEach((s) => {
          if (s && (!searchSubject || s.toLowerCase().includes(searchSubject.toLowerCase()))) {
            subjectsSet.add(String(s).trim());
          }
        });
      }
    }

    return [...subjectsSet].filter(Boolean);
  }, [selectedExamSession, activeExamScope, classes, rankedFilteredResults, searchSubject]);

  const handleReset = () => {
    if (selectedExamSession && activeExamScope) {
      setSearchClass(activeExamScope.className || selectedExamSession.targetClass || '');
      setSearchGroup(activeExamScope.examScope === EXAM_SCOPES.GROUP ? activeExamScope.groupName : '');
    } else {
      setSearchClass('');
      setSearchGroup('');
    }
    setSearchRoll('');
    setSearchName('');
    setSearchSubject('');
    setCurrentPage(1);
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
    // In Electron Desktop, always use the native vector print pipeline (supports Bengali ligatures,
    // proper A4 portrait CSS, zero popup/blob-iframe bugs, and guaranteed afterprint cleanup).
    if (window.electronAPI?.isElectron || !element || containsBengali(element.textContent || '')) {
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

      const isLowMemDevice = window.innerWidth < 820;
      const desktopOpt = {
        margin: 0,
        filename: filename,
        image: { type: 'jpeg', quality: isLowMemDevice ? 0.9 : 0.98 },
        html2canvas: {
          scale: isLowMemDevice ? 1.5 : 2,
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

    // In Electron Desktop, use native vector printToPDF + Windows Save As dialog
    // so Bengali fonts, borders, colors, and A4 portrait layout match print output crisply.
    if (window.electronAPI?.savePDF) {
      const studentName = (selectedStudent?.name || 'Student').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_');
      const className = (selectedStudent?.class || 'Class').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_');
      const rollNo = (selectedStudent?.roll || '0').toString().trim();
      const filename = `${studentName}_Official_Marksheet_Class${className}_Roll${rollNo}.pdf`;

      document.body.classList.remove('print-mode-tabulation');
      document.body.classList.add('print-mode-transcript');
      const styleEl = document.createElement('style');
      styleEl.id = 'marksheet-portrait-override-pdf';
      styleEl.textContent = `
        @media print {
          @page { size: A4 portrait !important; margin: 2mm !important; }
          @page portrait-page { size: A4 portrait !important; margin: 2mm !important; }
          body.print-mode-transcript .mark-sheet-no-print,
          body.print-mode-transcript .mark-sheet-actions,
          body.print-mode-transcript .mark-sheet-screen-only,
          body.print-mode-transcript .print-trigger-bar {
            display: none !important;
            visibility: hidden !important;
            height: 0 !important;
          }
          body.print-mode-transcript .mark-sheet-screen-hidden {
            display: block !important;
            visibility: visible !important;
            width: 100% !important;
          }
          body.print-mode-transcript .transcript-container {
            zoom: 1.0 !important;
            transform: none !important;
            width: 100% !important;
            min-height: 291mm !important;
            height: 291mm !important;
            max-height: 291mm !important;
            box-sizing: border-box !important;
            margin: 0 auto !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `;
      document.head.appendChild(styleEl);
      try {
        setIsPrintingPdf(true);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const res = await window.electronAPI.savePDF({
          filename,
          dialogTitle: 'Save Student Marksheet as PDF',
          pageSize: 'A4',
          landscape: false,
          printBackground: true,
          preferCSSPageSize: true,
          margins: { top: 0.08, bottom: 0.08, left: 0.08, right: 0.08 },
        });
        if (res?.cancelled) {
          return;
        }
        if (res && !res.ok) {
          console.error('[Electron PDF] Failed to save marksheet PDF:', res.reason);
          showAlert(res.reason || 'Could not save the marksheet PDF. Please try again.', 'Save PDF Failed', 'error');
        }
      } catch (err) {
        console.error('[Electron PDF] Unexpected error saving marksheet PDF:', err);
        showAlert(err?.message || 'An unexpected error occurred while saving the marksheet PDF.', 'Save PDF Failed', 'error');
      } finally {
        document.body.classList.remove('print-mode-transcript');
        const el = document.getElementById('marksheet-portrait-override-pdf');
        if (el) el.remove();
        setIsPrintingPdf(false);
      }
      return;
    }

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
          image: { type: 'jpeg', quality: 0.9 },
          html2canvas: {
            scale: 1.5,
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

  const [isPrintingTabulation, setIsPrintingTabulation] = useState(false);
  const [isSavingTabulationPdf, setIsSavingTabulationPdf] = useState(false);
  const [showSavePdfMenu, setShowSavePdfMenu] = useState(false);
  const [tabulationPdfFeedback, setTabulationPdfFeedback] = useState(null);
  const savePdfMenuRef = useRef(null);

  useEffect(() => {
    if (!showSavePdfMenu) return undefined;
    const handleOutsideClick = (e) => {
      if (savePdfMenuRef.current && !savePdfMenuRef.current.contains(e.target)) {
        setShowSavePdfMenu(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setShowSavePdfMenu(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showSavePdfMenu]);

  /**
   * prepareTabulationPrint
   * Shared DOM preparation used by both Print Tabulation Sheet and Save PDF
   * so both produce the exact same full printable document.
   */
  const prepareTabulationPrint = useCallback(async ({ includeNamedPageOverride = false } = {}) => {
    if (typeof window === 'undefined') return null;
    setIsPrintingTabulation(true);
    await new Promise((r) => setTimeout(r, 60));
    await ensureBengaliFontsLoaded();
    const sheet = tabulationRef.current;
    if (!sheet) {
      return null;
    }

    // Ensure all images (institution logo) inside tabulation sheet are fully loaded before printing/PDF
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
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
    }

    // Adjust colSpan on repeated header row to match ONLY visible print columns (including RANK, excluding ACTION/select)
    const repeatHeaderTh = sheet.querySelector('.print-header-repeat-row th');
    const prevColSpan = repeatHeaderTh ? repeatHeaderTh.getAttribute('colspan') : null;
    const headRow = sheet.querySelector('.tabulation-table-head-row');
    if (repeatHeaderTh && headRow) {
      const visibleHeadCols = Array.from(headRow.children).filter(
        (th) => !th.classList.contains('mark-sheet-no-print') && th.dataset.colRole !== 'action' && th.dataset.colRole !== 'select'
      ).length;
      if (visibleHeadCols > 0) {
        repeatHeaderTh.setAttribute('colspan', String(visibleHeadCols));
      }
    }

    // Hide screen-only .mark-sheet-no-print (ACTION & selection checkbox) <col> tracks
    const noPrintCols = Array.from(sheet.querySelectorAll('colgroup col.mark-sheet-no-print, colgroup col[data-col-role="action"], colgroup col[data-col-role="select"]')).map((col) => ({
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
      (col) => !col.classList.contains('mark-sheet-no-print') && col.dataset.colRole !== 'action' && col.dataset.colRole !== 'select'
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
      const rankMinPx = measureTextPx('RANK', headFont) + 14;

      const visibleHeadThs = headRow
        ? Array.from(headRow.children).filter(
            (th) => !th.classList.contains('mark-sheet-no-print') && th.dataset.colRole !== 'action' && th.dataset.colRole !== 'select'
          )
        : [];
      const bodyRows = Array.from(sheet.querySelectorAll('tbody tr'));

      const colPxWidths = visibleHeadThs.map((th, colIdx) => {
        const colRole = th.dataset.colRole || '';
        const headerText = th.textContent?.trim() || '';
        const isStudentNameCol = colRole === 'student-name' || colIdx === 1;
        let maxW = measureTextPx(headerText, headFont) + 12;

        if (isStudentNameCol) {
          maxW = Math.max(maxW, 95);
          bodyRows.forEach((tr) => {
            const visibleTds = Array.from(tr.children).filter(
              (td) => !td.classList.contains('mark-sheet-no-print') && td.dataset.colRole !== 'action' && td.dataset.colRole !== 'select'
            );
            const cell = visibleTds[colIdx];
            if (cell) {
              const nameText = cell.textContent?.replace(/^[A-Z0-9]\s*/i, '').trim() || cell.textContent?.trim() || '';
              maxW = Math.max(maxW, measureTextPx(nameText, studentFont) + 14);
            }
          });
        } else if (colRole === 'subject' || (!colRole && colIdx >= 5 && colIdx < visibleHeadThs.length - 4)) {
          // Subject columns: ensure enough width for complete header AND "Pending" badge
          maxW = Math.max(maxW, badgeMinPx);
        } else if (colRole === 'rank') {
          maxW = Math.max(maxW, rankMinPx);
          bodyRows.forEach((tr) => {
            const visibleTds = Array.from(tr.children).filter(
              (td) => !td.classList.contains('mark-sheet-no-print') && td.dataset.colRole !== 'action' && td.dataset.colRole !== 'select'
            );
            const cell = visibleTds[colIdx];
            if (cell) {
              const txt = cell.textContent?.trim() || '';
              if (txt) maxW = Math.max(maxW, Math.min(72, measureTextPx(txt, cellFont) + 14));
            }
          });
        } else {
          bodyRows.forEach((tr) => {
            const visibleTds = Array.from(tr.children).filter(
              (td) => !td.classList.contains('mark-sheet-no-print') && td.dataset.colRole !== 'action' && td.dataset.colRole !== 'select'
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

    // Create a targeted print style element for tabulation print / PDF
    const existingOverride = document.getElementById('tabulation-print-override');
    if (existingOverride) existingOverride.remove();

    const printStyleEl = document.createElement('style');
    printStyleEl.id = 'tabulation-print-override';
    printStyleEl.textContent = `
      @media print {
        @page {
          size: ${pageSizeCss} !important;
          margin: ${pageMarginCss} !important;
        }
        ${includeNamedPageOverride ? `
        @page tabulation-landscape {
          size: ${pageSizeCss} !important;
          margin: ${pageMarginCss} !important;
        }
        ` : ''}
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
        .results-tabulation-sheet .mark-sheet-no-print,
        .results-tabulation-sheet [data-col-role="action"],
        .results-tabulation-sheet [data-col-role="select"] {
          display: none !important;
          width: 0 !important;
        }
        .results-tabulation-sheet [data-col-role="rank"] {
          display: table-cell !important;
          visibility: visible !important;
          text-align: center !important;
          vertical-align: middle !important;
        }
        .results-tabulation-sheet col[data-col-role="rank"] {
          display: table-column !important;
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
        .results-tabulation-sheet .tp-badge-rank {
          background: #d97706 !important;
          background-image: linear-gradient(135deg, #d97706, #f59e0b) !important;
          color: #ffffff !important;
          border: 1px solid #b45309 !important;
          border-radius: 5px !important;
          padding: 1px 6px !important;
          font-size: var(--print-tab-badge-size) !important;
          font-weight: 800 !important;
          white-space: nowrap !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          flex-shrink: 0 !important;
        }
        .results-tabulation-sheet .tabulation-not-ranked-badge {
          background: #f1f5f9 !important;
          color: #475569 !important;
          border: 1px solid #94a3b8 !important;
          border-radius: 5px !important;
          padding: 1px 5px !important;
          font-size: 6.5pt !important;
          font-weight: 700 !important;
          white-space: nowrap !important;
          display: inline-block !important;
        }
        .results-tabulation-sheet .tp-badge-light,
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
      setIsPrintingTabulation(false);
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
    };

    // Wait two animation frames so DOM + fonts are settled
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const marginsMm = isA3
      ? { top: 6, bottom: 6, left: 8, right: 8 }
      : { top: 5, bottom: 5, left: 6, right: 6 };

    return { cleanup, isA3, pageSize: isA3 ? 'A3' : 'A4', pageSizeCss, pageMarginCss, marginsMm };
  }, [tabulationPaperSize, visibleSubjectColumns.length]);

  /**
   * handlePrintTabulation
   * Preserves the existing native print workflow unchanged.
   */
  const handlePrintTabulation = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const prepared = await prepareTabulationPrint({ includeNamedPageOverride: false });
    if (!prepared) {
      setIsPrintingTabulation(false);
      window.print();
      return;
    }

    const onAfterPrint = () => {
      prepared.cleanup();
      window.removeEventListener('afterprint', onAfterPrint);
    };
    window.addEventListener('afterprint', onAfterPrint);
    window.print();
  }, [prepareTabulationPrint]);

  /**
   * buildTabulationPdfFilename
   * Generates a meaningful, sanitized Windows PDF filename dynamically.
   */
  const buildTabulationPdfFilename = useCallback(() => {
    const rawClass = searchClass || selectedExamSession?.targetClass || '';
    const rawGroup = activeExamScope?.examScope === EXAM_SCOPES.CLASS
      ? ''
      : (activeExamScope?.groupName || searchGroup || '');
    const rawExam = selectedExamSession?.name || selectedExamSession?.title || selectedExamSession?.examName || 'Exam';
    const currentYear = String(new Date().getFullYear());

    const parts = ['Tabulation_Sheet'];
    if (rawClass) parts.push(`Class_${rawClass}`);
    if (rawGroup && !isAllGroupsLabel(rawGroup)) parts.push(rawGroup);
    if (rawExam) parts.push(rawExam);
    if (!rawExam.includes(currentYear) && !/\b20\d{2}\b/.test(rawExam)) {
      parts.push(currentYear);
    }

    const sanitized = parts
      .join('_')
      .replace(/[<>:"/\\|?*\x00-\x1F]+/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^[._]+|[._]+$/g, '')
      .slice(0, 160);

    return `${sanitized || 'Tabulation_Sheet'}.pdf`;
  }, [searchClass, searchGroup, activeExamScope, selectedExamSession]);

  /**
   * handleSaveTabulationPDF
   * Generates a PDF of the exact printable Tabulation Sheet via Electron's printToPDF()
   * and opens the native Windows Save As dialog immediately (defaulting to Downloads),
   * or saves directly to Downloads when mode === 'downloads'.
   */
  const handleSaveTabulationPDF = useCallback(async (mode = 'custom') => {
    if (typeof window === 'undefined') return;
    if (isSavingTabulationPdf || isPrintingTabulation) return;

    setShowSavePdfMenu(false);
    setTabulationPdfFeedback(null);

    const hasElectronPdf =
      typeof window.electronAPI?.saveTabulationPDFToDownloads === 'function' &&
      typeof window.electronAPI?.saveTabulationPDFCustom === 'function';

    // Non-Electron web fallback: open browser print-to-PDF workflow
    if (!hasElectronPdf) {
      await handlePrintTabulation();
      return;
    }

    setIsSavingTabulationPdf(true);
    let prepared = null;
    try {
      prepared = await prepareTabulationPrint({ includeNamedPageOverride: true });
      if (!prepared) {
        throw new Error('Tabulation sheet content is not ready to export.');
      }

      const filename = buildTabulationPdfFilename();
      const options = {
        filename,
        dialogTitle: 'Save Tabulation Sheet as PDF',
        pageSize: prepared.pageSize,
        landscape: true,
        printBackground: true,
        preferCSSPageSize: true,
        marginsMm: prepared.marginsMm,
      };

      const result = mode === 'custom'
        ? await window.electronAPI.saveTabulationPDFCustom(options)
        : await window.electronAPI.saveTabulationPDFToDownloads(options);

      if (result?.cancelled) {
        return;
      }

      if (result?.ok) {
        setTabulationPdfFeedback({
          type: 'success',
          fileName: result.fileName || filename,
          filePath: result.filePath || '',
          message: mode === 'downloads'
            ? `Saved to Downloads: ${result.fileName || filename}`
            : `Saved PDF: ${result.fileName || filename}`,
        });
      } else {
        const errMsg = result?.reason || 'Could not save the PDF file. Please try again.';
        setTabulationPdfFeedback({ type: 'error', message: errMsg });
        showAlert(errMsg, 'Save PDF Failed', 'error');
      }
    } catch (err) {
      const errMsg = err?.message || 'An unexpected error occurred while generating the PDF.';
      setTabulationPdfFeedback({ type: 'error', message: errMsg });
      showAlert(errMsg, 'Save PDF Failed', 'error');
    } finally {
      if (prepared && typeof prepared.cleanup === 'function') {
        prepared.cleanup();
      } else {
        setIsPrintingTabulation(false);
      }
      setIsSavingTabulationPdf(false);
    }
  }, [
    isSavingTabulationPdf,
    isPrintingTabulation,
    prepareTabulationPrint,
    buildTabulationPdfFilename,
    handlePrintTabulation,
    showAlert,
  ]);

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
    const dataset = rankedFilteredResults.length > 0 ? rankedFilteredResults : (enteredResults || []);
    dataset.forEach((student) => {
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
  }, [rankedFilteredResults, enteredResults]);

  const classHighestTotalMarks = useMemo(() => {
    const dataset = rankedFilteredResults.length > 0 ? rankedFilteredResults : (enteredResults || []);
    let maxTotal = 0;
    dataset.forEach((student) => {
      const summary = calculateResultSummary(student.subjects || [], student.isComplete);
      if (summary && summary.totalMarks > maxTotal) {
        maxTotal = summary.totalMarks;
      }
    });
    return maxTotal > 0 ? maxTotal : null;
  }, [rankedFilteredResults, enteredResults]);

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
        {selectedExamSession && (
          <div style={{ marginBottom: '16px', padding: '14px 16px', borderRadius: '12px', background: '#eff6ff', border: '1.5px solid #bfdbfe' }}>
            <label style={{ display: 'block', marginBottom: '7px', color: '#1e3a8a', fontSize: '12px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '.05em' }}>
              Select Enrolled Participant * ({studentResults.length} in {activeExamScope?.examScope === EXAM_SCOPES.GROUP ? activeExamScope.groupName : (activeExamScope?.className || 'Exam')})
            </label>
            <select
              value={selectedQuickParticipantId}
              disabled={Boolean(editingResultKey)}
              onChange={(e) => {
                const chosenId = e.target.value;
                setSelectedQuickParticipantId(chosenId);
                const found = studentResults.find((s) => String(s.studentId || s.key) === chosenId);
                if (found) {
                  setEntryMeta({
                    class: found.class || selectedExamSession.targetClass || '',
                    roll: found.roll || '',
                    name: found.name || '',
                    fatherName: found.fatherName || '',
                    motherName: found.motherName || '',
                    studentId: found.studentId || '',
                    group: extractGroupLabel(found.group) || '',
                    profilePic: found.profilePic || '',
                  });
                }
              }}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #93c5fd', background: '#ffffff', color: '#0f172a', fontWeight: '700', cursor: editingResultKey ? 'not-allowed' : 'pointer' }}
            >
              <option value="">-- Choose Enrolled Participant (Roll - Name) --</option>
              {studentResults.map((stu) => {
                const val = String(stu.studentId || stu.key);
                return (
                  <option key={stu.key} value={val}>
                    Roll {stu.roll} — {stu.name} ({extractGroupLabel(stu.group)})
                  </option>
                );
              })}
            </select>
          </div>
        )}
        <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>Class</label>
            <select value={entryMeta.class} onChange={handleClassChange} disabled={Boolean(selectedExamSession)} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #bfdbfe', background: selectedExamSession ? '#f1f5f9' : '#f8fafc', color: '#0f172a', fontWeight: '600', cursor: selectedExamSession ? 'not-allowed' : 'pointer', outline: 'none' }}>
              <option value="">{t('results.selectClassFirst')}</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.rollNumber')}</label>
            <input value={entryMeta.roll} onChange={handleEntryMetaChange('roll')} readOnly={Boolean(selectedExamSession)} placeholder={t('results.rollNumber')} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: selectedExamSession ? '#f1f5f9' : '#f8fafc', color: '#0f172a', fontWeight: '600', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.studentName')}</label>
            <input value={entryMeta.name} onChange={handleEntryMetaChange('name')} readOnly={Boolean(selectedExamSession)} placeholder={t('results.studentName')} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: selectedExamSession ? '#f1f5f9' : '#f8fafc', color: '#0f172a', fontWeight: '600', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.fatherName')}</label>
            <input value={entryMeta.fatherName} onChange={handleEntryMetaChange('fatherName')} readOnly={Boolean(selectedExamSession)} placeholder={t('results.fatherName')} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: selectedExamSession ? '#f1f5f9' : '#f8fafc', color: '#0f172a', fontWeight: '600', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.motherName')}</label>
            <input value={entryMeta.motherName} onChange={handleEntryMetaChange('motherName')} readOnly={Boolean(selectedExamSession)} placeholder={t('results.motherName')} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: selectedExamSession ? '#f1f5f9' : '#f8fafc', color: '#0f172a', fontWeight: '600', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.studentId')}</label>
            <input value={entryMeta.studentId} onChange={handleEntryMetaChange('studentId')} readOnly={Boolean(selectedExamSession)} placeholder={t('results.studentId')} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: selectedExamSession ? '#f1f5f9' : '#f8fafc', color: '#0f172a', fontWeight: '600', outline: 'none' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.photo')}</label>
            <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #e2e8f0', background: '#f8fafc', color: '#0f172a' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: '#1a2e4a', fontSize: '11.5px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em' }}>{t('results.group')}</label>
            <select value={entryMeta.group} onChange={handleEntryMetaChange('group')} disabled={Boolean(selectedExamSession && activeExamScope?.examScope === EXAM_SCOPES.GROUP)} style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #bfdbfe', background: (selectedExamSession && activeExamScope?.examScope === EXAM_SCOPES.GROUP) ? '#f1f5f9' : '#f8fafc', color: '#0f172a', fontWeight: '600', cursor: (selectedExamSession && activeExamScope?.examScope === EXAM_SCOPES.GROUP) ? 'not-allowed' : 'pointer', outline: 'none' }}>
              <option value="">{t('results.selectGroupFirst')}</option>
              {selectedClassGroups.map((group) => (
                <option key={group} value={group}>{group}</option>
              ))}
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
              ? (cqV !== '' || mcqV !== '' ? Number(cqV || 0) + Number(mcqV || 0) : null)
              : (cqV !== '' ? Number(cqV) : null);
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
  const renderSearchPanel = () => {
    const isGroupLocked = Boolean(selectedExamSession && activeExamScope?.examScope === EXAM_SCOPES.GROUP && activeExamScope?.isValid);
    const displayedGroupValue = isGroupLocked ? activeExamScope.groupName : searchGroup;

    return (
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
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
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
            >
              <option value="">{t('common.allClasses')}</option>
              {classOptions.map(cls => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>

          {/* Participant Name or Roll Search */}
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
              Participant Name / Roll
            </label>
            <input
              type="text"
              placeholder="Search name or roll (e.g., 01, Ayesha)"
              value={searchName}
              onChange={e => {
                setSearchName(e.target.value);
                setCurrentPage(1);
              }}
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

          {/* Group Search — Locked to Exam Group for GROUP-scope exams */}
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
              {t('results.groupSection')} {isGroupLocked ? '🔒' : ''}
            </label>
            <select
              value={displayedGroupValue}
              onChange={e => {
                if (!isGroupLocked) {
                  setSearchGroup(e.target.value);
                  setCurrentPage(1);
                }
              }}
              style={{
                width: '100%',
                padding: '11px 14px',
                fontSize: '14px',
                borderRadius: '10px',
                border: '1.5px solid #bfdbfe',
                background: (isGroupLocked || !searchClass) ? '#f1f5f9' : '#f0f7ff',
                color: '#1a2e4a',
                fontWeight: '700',
                cursor: (isGroupLocked || !searchClass) ? 'not-allowed' : 'pointer',
                outline: 'none',
                opacity: !searchClass ? 0.6 : 1,
              }}
              disabled={isGroupLocked || !searchClass}
            >
              {isGroupLocked ? (
                <option value={activeExamScope.groupName}>{activeExamScope.groupName} (Exam Group)</option>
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

          {/* Sort By */}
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
              Sort Participants
            </label>
            <select
              value={sortBy}
              onChange={e => { setSortBy(e.target.value); setCurrentPage(1); }}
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
                cursor: 'pointer',
              }}
            >
              <option value="roll">Roll Number (Asc)</option>
              <option value="name">Student Name (A–Z)</option>
              <option value="total">Total Marks (High–Low)</option>
              <option value="gpa">GPA (High–Low)</option>
              <option value="rank">Merit Rank</option>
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
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}>
          <div>
            <span style={{ color: '#1d4ed8', fontWeight: '800' }}>{overviewRows.length}</span>
            {' '}{overviewRows.length === 1 ? 'participant' : 'participants'}
            {searchName || searchRoll || searchSubject || (!isGroupLocked && searchGroup)
              ? ` matching filter (of ${examStats.examParticipants} in exam)`
              : ` enrolled in this examination`}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
            <span>Show:</span>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
              style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: '700', color: '#0f172a' }}
            >
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
              <option value={0}>All ({overviewRows.length})</option>
            </select>
          </div>
        </div>
      </div>
    );
  };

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

    const rowsToRender = isPrintingTabulation ? overviewRows : paginatedOverviewRows;
    const listStats = computeExamStatistics(overviewRows);
    const totalStudentsCount = listStats.examParticipants;
    const passedStudentsCount = listStats.passed;
    const failedStudentsCount = listStats.failed;
    const pendingStudentsCount = listStats.pending;
    const absentStudentsCount = listStats.absent;
    const passRatePercentage = listStats.passRate;
    const gpa5Count = listStats.gpa5;
    const displayGroupSubtitle = activeExamScope?.examScope === EXAM_SCOPES.CLASS
      ? 'All Groups'
      : (activeExamScope?.groupName || searchGroup || '');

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
                  {!readOnly && selectionMode && <col className="mark-sheet-no-print" data-col-role="select" style={{ width: '3%' }} />}
                  <col data-col-role="sl" style={{ width: '3.2%' }} />
                  <col data-col-role="student-name" style={{ width: `${namePct}%` }} />
                  <col data-col-role="class" style={{ width: '6%' }} />
                  <col data-col-role="roll" style={{ width: '4%' }} />
                  <col data-col-role="group" style={{ width: '6.3%' }} />
                  {visibleSubjectColumns.map((sub) => (
                    <col key={sub} data-col-role="subject" style={{ width: `${subPct.toFixed(2)}%` }} />
                  ))}
                  <col data-col-role="total" style={{ width: '5.2%' }} />
                  <col data-col-role="average" style={{ width: '4.8%' }} />
                  <col data-col-role="gpa" style={{ width: '5.2%' }} />
                  <col data-col-role="rank" style={{ width: '4.3%' }} />
                  <col className="mark-sheet-no-print" data-col-role="action" style={{ width: '6%' }} />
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
                      {searchClass ? `Class: ${searchClass}` : 'All Classes'} {displayGroupSubtitle ? `· Group: ${displayGroupSubtitle}` : ''} {searchSubject ? `· Subject: ${searchSubject}` : ''} · Academic Session: 2026-2027
                    </p>

                    {/* Solid bottom divider line right above the table */}
                    <div style={{ width: '100%', height: '2px', background: '#0f172a', margin: '0' }} />
                  </div>
                </th>
              </tr>

              <tr className="tabulation-table-head-row" style={{ background: 'linear-gradient(135deg, #1a2e4a, #1e3a8a)', borderBottom: 'none' }}>
                {!readOnly && selectionMode && <th className="mark-sheet-no-print" data-col-role="select" style={{ padding: '14px 12px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.select')}</th>}
                <th data-col-role="sl" style={{ padding: '14px 10px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap', width: '36px' }}>SL</th>
                <th data-col-role="student-name" style={{ padding: '14px 18px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.studentName')}</th>
                <th data-col-role="class" style={{ padding: '14px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.class')}</th>
                <th data-col-role="roll" style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.roll')}</th>
                <th data-col-role="group" style={{ padding: '14px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.group')}</th>
                {visibleSubjectColumns.map((subject) => (
                  <th key={subject} data-col-role="subject" style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#fde68a', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{subject}</th>
                ))}
                <th data-col-role="total" style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.total')}</th>
                <th data-col-role="average" style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.avg')}</th>
                <th data-col-role="gpa" style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.gpa')}</th>
                <th data-col-role="rank" style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#fde68a', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.rank')}</th>
                <th className="mark-sheet-no-print" data-col-role="action" style={{ padding: '14px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{t('results.action')}</th>
              </tr>
            </thead>
            <tbody>
              {rowsToRender.length === 0 ? (
                <tr>
                  <td colSpan={totalColumnCount} style={{ padding: '48px 16px', textAlign: 'center', color: '#64748b', fontSize: '14px', fontWeight: '600' }}>
                    {isLoadingExamData ? (
                      <span>⏳ Loading examination results...</span>
                    ) : examDataError ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                        <span style={{ color: '#b91c1c' }}>⚠️ {examDataError}</span>
                        <button
                          type="button"
                          onClick={() => setExamDataReloadTick((tick) => tick + 1)}
                          style={{
                            padding: '6px 14px',
                            borderRadius: '8px',
                            border: '1px solid #fca5a5',
                            background: '#fef2f2',
                            color: '#b91c1c',
                            fontWeight: '700',
                            fontSize: '12.5px',
                            cursor: 'pointer',
                          }}
                        >
                          Retry
                        </button>
                      </div>
                    ) : activeExamScope && !activeExamScope.isValid ? (
                      <span style={{ color: '#b91c1c' }}>⚠️ {activeExamScope.configErrorMessage || 'This examination has an invalid class or group configuration.'}</span>
                    ) : studentResults.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                        <span>{t('results.noResultFound')}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchRoll('');
                            setSearchName('');
                            setSearchSubject('');
                            if (activeExamScope?.examScope !== EXAM_SCOPES.GROUP) {
                              setSearchGroup('');
                            }
                          }}
                          style={{
                            padding: '6px 14px',
                            borderRadius: '8px',
                            border: '1px solid #bfdbfe',
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            fontWeight: '700',
                            fontSize: '12.5px',
                            cursor: 'pointer',
                          }}
                        >
                          Clear Search Filters
                        </button>
                      </div>
                    ) : (
                      <span>📭 No results have been recorded yet for this examination.</span>
                    )}
                  </td>
                </tr>
              ) : (
                rowsToRender.map((row, rowIdx) => (
                  <tr
                    key={row.key}
                    onClick={() => !readOnly && selectionMode ? handleToggleStudentSelection(row.selectableSubjects) : setSelectedStudentKey(row.key)}
                    style={{ borderBottom: '1px solid #e2e8f0', background: rowIdx % 2 === 0 ? '#fff' : '#f8fafc', cursor: 'pointer', transition: 'background-color 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor = '#eff6ff'}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor = rowIdx % 2 === 0 ? '#fff' : '#f8fafc'}
                  >
                    {!readOnly && selectionMode && (
                      <td className="mark-sheet-no-print" data-col-role="select" style={{ padding: '12px 14px', textAlign: 'center' }}>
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
                      {String((isPrintingTabulation || pageSize <= 0 ? 0 : (currentPage - 1) * pageSize) + rowIdx + 1).padStart(2, '0')}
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
                          {row.totalMarks}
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
                    <td data-col-role="rank" className="tp-cell-nowrap tp-cell-center" style={{ padding: '12px 14px' }}>
                      {row.position ? (
                        <span className="tp-badge-rank">#{row.position}</span>
                      ) : (
                        <span
                          className="tabulation-not-ranked-badge"
                          style={{
                            display: 'inline-block',
                            padding: '3px 8px',
                            borderRadius: '10px',
                            background: '#f1f5f9',
                            color: '#64748b',
                            fontSize: '11px',
                            fontWeight: '700',
                            border: '1px solid #cbd5e1'
                          }}
                        >
                          {t('common.notRanked')}
                        </span>
                      )}
                    </td>
                    <td data-col-role="action" className="mark-sheet-no-print tp-cell-center" style={{ padding: '12px 14px' }}>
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
            <span>📊 Exam Participants: <strong style={{ color: '#1e3a8a' }}>{totalStudentsCount}</strong></span>
            <span>📝 Entered: <strong style={{ color: '#0369a1' }}>{listStats.resultsEntered}</strong></span>
            <span>✅ Passed: <strong style={{ color: '#15803d' }}>{passedStudentsCount}</strong></span>
            <span>❌ Failed: <strong style={{ color: '#b91c1c' }}>{failedStudentsCount}</strong></span>
            <span>⏳ Pending: <strong style={{ color: '#b45309' }}>{pendingStudentsCount}</strong></span>
            {absentStudentsCount > 0 && <span>🚫 Absent: <strong style={{ color: '#7f1d1d' }}>{absentStudentsCount}</strong></span>}
            <span>📈 Pass Rate: <strong style={{ color: '#2563eb' }}>{passRatePercentage}%</strong></span>
            <span>⭐ GPA 5.00: <strong style={{ color: '#d97706' }}>{gpa5Count}</strong></span>
            <span>🏆 Highest Marks: <strong style={{ color: '#7c3aed' }}>{classHighestTotalMarks || '—'}</strong></span>
          </div>
          <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>
            ScholasticBase • Academic Evaluation Ledger
          </div>
        </div>

        {/* Pagination Bar (Screen Only) */}
        {pageSize > 0 && totalPages > 1 && (
          <div className="mark-sheet-no-print" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 18px',
            marginTop: '12px',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            fontSize: '13px',
            fontWeight: '700',
            color: '#334155',
          }}>
            <span>
              Page {currentPage} of {totalPages} ({overviewRows.length} participants)
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: currentPage <= 1 ? '#f8fafc' : '#fff', cursor: currentPage <= 1 ? 'not-allowed' : 'pointer', fontWeight: '700' }}
              >
                ← Prev
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: currentPage >= totalPages ? '#f8fafc' : '#fff', cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer', fontWeight: '700' }}
              >
                Next →
              </button>
            </div>
          </div>
        )}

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

        {/* ── Screen-Only Save PDF Feedback Banner ── */}
        {tabulationPdfFeedback && (
          <div
            className="mark-sheet-no-print"
            role={tabulationPdfFeedback.type === 'error' ? 'alert' : 'status'}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              padding: '10px 16px',
              marginTop: '12px',
              borderRadius: '10px',
              border: tabulationPdfFeedback.type === 'success' ? '1.5px solid #86efac' : '1.5px solid #fca5a5',
              background: tabulationPdfFeedback.type === 'success' ? '#f0fdf4' : '#fef2f2',
              color: tabulationPdfFeedback.type === 'success' ? '#166534' : '#991b1b',
              fontSize: '13px',
              fontWeight: '700',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span>{tabulationPdfFeedback.type === 'success' ? '✅' : '⚠️'}</span>
              <span>{tabulationPdfFeedback.message}</span>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              {tabulationPdfFeedback.type === 'success' && tabulationPdfFeedback.filePath && window.electronAPI?.openSavedPDFFolder && (
                <button
                  type="button"
                  onClick={() => window.electronAPI.openSavedPDFFolder(tabulationPdfFeedback.filePath)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '7px',
                    border: '1px solid #16a34a',
                    background: '#ffffff',
                    color: '#15803d',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '700',
                  }}
                >
                  Open Folder
                </button>
              )}
              <button
                type="button"
                onClick={() => setTabulationPdfFeedback(null)}
                aria-label="Dismiss notification"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'inherit',
                  cursor: 'pointer',
                  fontSize: '15px',
                  fontWeight: '800',
                  padding: '2px 6px',
                  lineHeight: 1,
                }}
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* ── Screen-Only Bottom Action Toolbar ── */}
        <div className="results-list-actions mark-sheet-no-print" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '10px', padding: '14px 18px', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderTop: '1px solid #e2e8f0', flexWrap: 'wrap', borderRadius: '14px', marginTop: '16px' }}>
          {selectionMode && <span style={{ marginRight: 'auto', color: '#1a2e4a', fontSize: '13px', fontWeight: '700' }}>{selectedResultKeys.length} selected</span>}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <label htmlFor="tabulation-paper-select" style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>
              Paper:
            </label>
            <select
              id="tabulation-paper-select"
              value={tabulationPaperSize}
              onChange={(e) => setTabulationPaperSize(e.target.value)}
              disabled={isSavingTabulationPdf}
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
            disabled={isSavingTabulationPdf}
            style={{ padding: '9px 18px', borderRadius: '9px', border: 'none', background: '#0284c7', color: '#fff', cursor: isSavingTabulationPdf ? 'not-allowed' : 'pointer', opacity: isSavingTabulationPdf ? 0.65 : 1, fontWeight: '700', fontSize: '13px', boxShadow: '0 2px 8px rgba(2,132,199,0.25)', whiteSpace: 'nowrap' }}
          >
            🖨️ Print Tabulation Sheet
          </button>

          {/* ── Dedicated Save PDF Split Button (Native Save As dialog default + Quick Downloads option) ── */}
          <div ref={savePdfMenuRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'stretch' }}>
            <button
              type="button"
              onClick={() => handleSaveTabulationPDF('custom')}
              disabled={isSavingTabulationPdf || isPrintingTabulation}
              title="Choose where to save the Tabulation Sheet PDF"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 16px',
                borderRadius: '9px 0 0 9px',
                border: 'none',
                background: isSavingTabulationPdf ? '#047857' : '#059669',
                color: '#ffffff',
                cursor: (isSavingTabulationPdf || isPrintingTabulation) ? 'not-allowed' : 'pointer',
                opacity: (isSavingTabulationPdf || isPrintingTabulation) ? 0.8 : 1,
                fontWeight: '700',
                fontSize: '13px',
                boxShadow: '0 2px 8px rgba(5,150,105,0.28)',
                whiteSpace: 'nowrap',
              }}
            >
              {isSavingTabulationPdf ? (
                <span aria-hidden="true" style={{ fontSize: '13px' }}>⏳</span>
              ) : (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              )}
              <span>{isSavingTabulationPdf ? 'Generating PDF...' : 'Save PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSavePdfMenu((prev) => !prev)}
              disabled={isSavingTabulationPdf || isPrintingTabulation}
              aria-label="More Save PDF options"
              aria-haspopup="menu"
              aria-expanded={showSavePdfMenu}
              title="More save options"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '9px 10px',
                borderRadius: '0 9px 9px 0',
                border: 'none',
                borderLeft: '1px solid rgba(255,255,255,0.32)',
                background: isSavingTabulationPdf ? '#065f46' : '#047857',
                color: '#ffffff',
                cursor: (isSavingTabulationPdf || isPrintingTabulation) ? 'not-allowed' : 'pointer',
                opacity: (isSavingTabulationPdf || isPrintingTabulation) ? 0.8 : 1,
                fontWeight: '700',
                fontSize: '11px',
                boxShadow: '0 2px 8px rgba(5,150,105,0.28)',
              }}
            >
              ▾
            </button>
            {showSavePdfMenu && (
              <div
                role="menu"
                style={{
                  position: 'absolute',
                  bottom: 'calc(100% + 6px)',
                  right: 0,
                  minWidth: '215px',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  boxShadow: '0 10px 25px rgba(15,23,42,0.16)',
                  padding: '5px',
                  zIndex: 60,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleSaveTabulationPDF('custom')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '7px',
                    border: 'none',
                    background: 'transparent',
                    color: '#0f172a',
                    fontSize: '12.5px',
                    fontWeight: '700',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#eff6ff'; e.currentTarget.style.color = '#1e40af'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#0f172a'; }}
                >
                  <span>📁</span>
                  <span>Choose Save Location...</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleSaveTabulationPDF('downloads')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '7px',
                    border: 'none',
                    background: 'transparent',
                    color: '#0f172a',
                    fontSize: '12.5px',
                    fontWeight: '700',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#ecfdf5'; e.currentTarget.style.color = '#065f46'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#0f172a'; }}
                >
                  <span>📥</span>
                  <span>Save to Downloads</span>
                </button>
              </div>
            )}
          </div>

          {!window.electronAPI?.isElectron && (
            <span style={{ fontSize: '11.5px', color: '#475569', fontWeight: '600' }}>
              💡 Enable &ldquo;Background graphics&rdquo; in Chrome Print to keep all colors in PDF.
            </span>
          )}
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
    } else {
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
    }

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
                      {allEvaluatedParticipants.length || rankedFilteredResults.length || '—'}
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
    const editExamResults = editingExam
      ? allResults.filter((r) => {
          const rExam = String(r?.examId || r?.term || 'current').trim().toLowerCase();
          const tExam = String(editExamId || '').trim().toLowerCase();
          const rClass = String(r?.class || '').trim().toLowerCase();
          const tClass = String(editingExam?.targetClass || '').trim().toLowerCase();
          return rExam === tExam && (!tClass || rClass === tClass);
        })
      : [];
    const editHasResults = editExamResults.length > 0;

    return (
      <ExamConfigModal
        classes={classes}
        groupSubjectsDocs={groupSubjectsDocs}
        optionalConfig={optionalConfig}
        initialExam={editingExam}
        existingResultsForExam={editExamResults}
        hasEnteredResults={editHasResults}
        schoolId={activeSchoolId || 'PROGGA_DEFAULT'}
        actorId={user?.userId || user?.id || 'admin'}
        actorName={user?.name || user?.userId || 'Administrator'}
        onClose={() => {
          setShowConfigModal(false);
          setEditingExam(null);
        }}
        onSave={async (savedExam, meta = {}) => {
          const isEdit = meta?.mode === 'edit' && Boolean(editingExam);
          const resolvedId = isEdit ? (editingExam.examId || editingExam.id || editingExam.key) : savedExam.examId;
          const participantsToEnroll = Array.isArray(meta?.participants) ? meta.participants : [];
          const candidateExam = {
            ...(isEdit ? editingExam : {}),
            ...savedExam,
            examId: resolvedId,
            id: resolvedId,
            key: resolvedId,
            schoolId: activeSchoolId || savedExam.schoolId || 'PROGGA_DEFAULT',
            ...(participantsToEnroll.length > 0 || !isEdit
              ? { participantCount: participantsToEnroll.length, participantsInitialized: true }
              : {}),
          };

          let persistedExam = candidateExam;
          try {
            await ensureFirebaseAuth();
            const res = await saveDynamicExamChanges({
              schoolId: activeSchoolId || 'PROGGA_DEFAULT',
              existingExam: isEdit ? editingExam : null,
              updatedExam: candidateExam,
              classes,
              groupSubjectsDocs,
              optionalConfig,
              removedSubjects: meta?.removedSubjects || [],
              addedSubjects: meta?.addedSubjects || [],
              participants: participantsToEnroll,
              actorId: meta?.actorId || user?.userId || 'admin',
              actorName: meta?.actorName || user?.name || user?.userId || 'Administrator',
            });
            persistedExam = res.exam || candidateExam;
            if (!isEdit || !editHasResults) {
              setExamParticipants(participantsToEnroll);
            }
          } catch (err) {
            showAlert(
              err?.message || 'Could not save examination changes to Firebase. Please verify permissions and network.',
              'Exam Save Error',
              'error'
            );
            return;
          }

          const removedSlugs = new Set((meta?.removedSubjects || []).map((s) => cleanSlug(s, '')));
          if (isEdit && removedSlugs.size > 0) {
            const keepResult = (r) => {
              if (!r) return false;
              const rExam = String(r.examId || r.term || 'current').trim().toLowerCase();
              if (rExam !== String(resolvedId).trim().toLowerCase()) return true;
              return !removedSlugs.has(cleanSlug(r.subjectId || r.subject, ''));
            };
            setEnteredResults((prev) => prev.filter(keepResult));
            setFirestoreResults((prev) => prev.filter(keepResult));
            setExamScopedResults((prev) => prev.filter(keepResult));
          }

          setExamSessions((prev) => {
            let next;
            if (isEdit) {
              let replaced = false;
              next = prev.map((e) => {
                if ((e.examId || e.id || e.key) === resolvedId) {
                  replaced = true;
                  return persistedExam;
                }
                return e;
              });
              if (!replaced) next = [...prev, persistedExam];
            } else {
              next = [...prev.filter((e) => (e.examId || e.id || e.key) !== resolvedId), persistedExam];
            }
            saveStoredExamSessions(next, activeSchoolId);
            return next;
          });

          if (!isEdit) {
            setDeletedExamKeys((prev) => {
              const next = prev.filter((k) =>
                k !== persistedExam.examId &&
                k !== `${persistedExam.examId}::${persistedExam.targetClass}` &&
                k !== `${persistedExam.name}::${persistedExam.targetClass}`
              );
              if (typeof window !== 'undefined' && window.localStorage) {
                const storageKey = activeSchoolId ? `progga_deleted_exams_${activeSchoolId}` : 'progga_deleted_exams';
                window.localStorage.setItem(storageKey, JSON.stringify(next));
              }
              return next;
            });
            setSelectedExamSession(persistedExam);
            showAlert('Exam Session configured successfully!', 'Success', 'success');
          } else {
            showAlert(`Examination "${persistedExam.name}" updated successfully!`, 'Examination Updated', 'success');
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
    const classObj = resolveClassRecord(classes, targetClass);
    const classGroups = getClassGroupsWithIds(classObj);
    const firstGroup = classGroups[0] || null;
    const branchId = getBranchKeyByClass(targetClass) || 'secondary';
    const examName = 'Annual Examination 2026';
    const activeRules = {
      'Bangla': { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
      'English': { cqTotal: 100, cqPass: 33, mcqTotal: 0, mcqPass: 0, hasMcq: false },
      'Mathematics': { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
      'Science': { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
    };

    const newExam = buildExamDocument({
      examName,
      branchId,
      classObj,
      targetClass,
      examScope: firstGroup ? EXAM_SCOPES.GROUP : EXAM_SCOPES.CLASS,
      groupInput: firstGroup ? firstGroup.groupName : null,
      explicitGroupId: firstGroup ? firstGroup.groupId : null,
      subjectRules: activeRules,
      schoolId: activeSchoolId || 'PROGGA_DEFAULT',
      actorName: user?.name || user?.userId || 'Admin',
    });
    const participants = selectEligibleParticipantsForExam({ exam: newExam, classObj, schoolId: activeSchoolId });
    newExam.participantCount = participants.length;

    try {
      await ensureFirebaseAuth();
      await saveExamSession(newExam, activeSchoolId);
      await enrollExamParticipants(newExam, participants, activeSchoolId);
    } catch (err) {
      console.warn('Firestore write warning:', err);
    }

    setExamSessions((prev) => {
      const next = [...prev.filter((e) => (e.examId || e.id || e.key) !== newExam.examId), newExam];
      saveStoredExamSessions(next, activeSchoolId);
      saveTeacherPanelData({ examSessions: next }, activeSchoolId).catch(() => { });
      return next;
    });

    setExamParticipants(participants);
    setSelectedExamSession(newExam);
    showAlert(`Standard exam configuration "${examName}" created for ${targetClass}${firstGroup ? ` (${firstGroup.groupName})` : ''}!`, 'Exam Configured', 'success');
  };

  const renderExamDirectory = () => {
    const totalExamsCount = examsWithResults.length;
    const allEnrolledStudentsWithResults = new Set();
    allResults.forEach((r) => {
      if (r && r.roll && r.name) {
        allEnrolledStudentsWithResults.add(`${r.class}-${r.roll}-${r.name}`);
      }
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
                const enrolledRes = getEnrolledResultsForExamCard(exam, exam.targetClass);
                enrolledRes.forEach((r) => branchStudentSet.add(`${r.class}-${r.roll}-${r.name || r.studentName}`));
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
                        const cardScope = resolveExamScope(exam, classes);
                        const resultsForExam = getEnrolledResultsForExamCard(exam, exam.targetClass);
                        const uniqueStudents = new Set(resultsForExam.map((r) => r.studentId || `${r.class}-${r.roll}-${r.name || r.studentName}`));
                        const evaluatedSubjects = [...new Set(resultsForExam.map((r) => r.subject))];

                        const classData = resolveClassRecord(classes, exam.classId || exam.targetClass);
                        const cachedParticipants = getStoredExamParticipantsFromLocal(exam.examId, activeSchoolId);
                        const eligibleCount = cachedParticipants.length > 0
                          ? cachedParticipants.length
                          : (Number.isFinite(Number(exam.participantCount)) && Number(exam.participantCount) > 0 && exam.participantsInitialized
                            ? Number(exam.participantCount)
                            : (cardScope.isValid ? selectEligibleParticipantsForExam({ exam, classObj: classData, schoolId: activeSchoolId }).length : uniqueStudents.size));
                        const enrolledTotal = eligibleCount || uniqueStudents.size || 0;
                        const evalPercent = enrolledTotal > 0 ? Math.min(100, Math.round((uniqueStudents.size / enrolledTotal) * 100)) : 0;
                        const groupBadgeText = cardScope.examScope === EXAM_SCOPES.CLASS
                          ? 'All Groups'
                          : cardScope.examScope === EXAM_SCOPES.LEGACY_AMBIGUOUS
                            ? 'Review Scope'
                            : (cardScope.groupName || exam.targetGroup || 'Group');

                        return (
                          <div
                            key={`${exam.examId}-${exam.targetClass}-${cardScope.groupId || cardScope.examScope}`}
                            onClick={() => setSelectedExamSession(exam)}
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
                                  <span style={{
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    background: cardScope.requiresReview ? '#fef3c7' : '#eff6ff',
                                    color: cardScope.requiresReview ? '#92400e' : '#1d4ed8',
                                    border: `1px solid ${cardScope.requiresReview ? '#fcd34d' : '#bfdbfe'}`,
                                  }}>
                                    {groupBadgeText}
                                  </span>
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
                                  <strong>{uniqueStudents.size} {enrolledTotal > 0 ? `of ${enrolledTotal}` : ''}</strong>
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
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '.05em' }}>Target Class &amp; Group</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '.05em' }}>Configured Subject Rules</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '.05em' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {examSessions.map((exam) => {
                      const rowScope = resolveExamScope(exam, classes);
                      const rowGroupLabel = rowScope.examScope === EXAM_SCOPES.CLASS
                        ? 'All Groups'
                        : (rowScope.groupName || exam.targetGroup || 'Group');
                      return (
                      <tr key={exam.examId || exam.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 16px', fontSize: '13.5px', fontWeight: '700', color: '#1e293b' }}>{exam.name}</td>
                        <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{ background: '#f1f5f9', padding: '3px 8px', borderRadius: '6px', fontWeight: '700' }}>
                              {exam.targetClass}
                            </span>
                            <span style={{ background: rowScope.requiresReview ? '#fef3c7' : '#eff6ff', color: rowScope.requiresReview ? '#92400e' : '#1d4ed8', padding: '3px 8px', borderRadius: '6px', fontSize: '11.5px', fontWeight: '700' }}>
                              {rowGroupLabel}
                            </span>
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
                      );
                    })}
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
                    setSelectedExamSession(examsWithResults[0], { openEntryForm: true });
                    return;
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
              onClick={() => {
                if (selectedStudent) {
                  handleDownloadPdf();
                  return;
                }
                if (!selectedExamSession) {
                  showAlert('Please open an examination first to generate marksheet PDFs for its participants.', 'Select Examination', 'info');
                  return;
                }
                if (!overviewRows || overviewRows.length === 0) {
                  showAlert('No enrolled participants available in this examination.', 'No Participants', 'warning');
                  return;
                }
                if (typeof window === 'undefined') return;
                const examTitle = selectedExamSession.name || selectedExamSession.examName || 'Examination';
                const scopeGroup = activeExamScope?.examScope === EXAM_SCOPES.CLASS ? 'All Groups' : (activeExamScope?.groupName || selectedExamSession.targetGroup || '');
                const instName = resolveMarksheetInstitutionName(selectedExamSession.targetClass, selectedExamSession, schoolProfile);
                const escapeHtml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
                const pagesHtml = overviewRows.map((stu) => {
                  const summary = calculateResultSummary(stu.subjects, stu.isComplete, stu);
                  const expectedSubs = getExpectedSubjects(stu);
                  const subMap = stu.subjectMap || {};
                  const subList = expectedSubs.length > 0
                    ? expectedSubs.map((sName) => subMap[sName] || { subject: sName, marks: '—', grade: 'Pending', status: 'Pending', isPending: true })
                    : (stu.subjects || []);
                  const rowsHtml = subList.map((s) => `
                    <tr>
                      <td style="padding:6px 10px;border:1px solid #cbd5e1;font-weight:700;">${escapeHtml(s.subject)}</td>
                      <td style="padding:6px 10px;border:1px solid #cbd5e1;text-align:center;">${s.isPending ? 'Pending' : escapeHtml(s.marks)}</td>
                      <td style="padding:6px 10px;border:1px solid #cbd5e1;text-align:center;font-weight:700;">${escapeHtml(s.grade || '—')}</td>
                      <td style="padding:6px 10px;border:1px solid #cbd5e1;text-align:center;">${escapeHtml(s.status || 'Pending')}</td>
                    </tr>
                  `).join('');
                  return `
                    <div class="batch-marksheet-page" style="page-break-after:always;padding:24px;border:3px double #1e3a8a;border-radius:12px;margin-bottom:20px;background:#fff;">
                      <div style="text-align:center;border-bottom:2px solid #1e3a8a;padding-bottom:10px;margin-bottom:14px;">
                        <h1 style="margin:0;font-size:20px;color:#1e3a8a;">${escapeHtml(instName)}</h1>
                        <div style="font-size:14px;font-weight:800;margin-top:4px;">${escapeHtml(examTitle)} — Academic Marksheet</div>
                        <div style="font-size:12px;color:#475569;">Class: ${escapeHtml(stu.class)} | Group: ${escapeHtml(stu.group)}</div>
                      </div>
                      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;font-size:13px;">
                        <div><strong>Student Name:</strong> ${escapeHtml(stu.name)}</div>
                        <div><strong>Roll Number:</strong> ${escapeHtml(stu.roll)}</div>
                        <div><strong>Student ID:</strong> ${escapeHtml(stu.studentId)}</div>
                        <div><strong>Group:</strong> ${escapeHtml(stu.group)}</div>
                        <div><strong>Father's Name:</strong> ${escapeHtml(stu.fatherName)}</div>
                        <div><strong>Mother's Name:</strong> ${escapeHtml(stu.motherName)}</div>
                      </div>
                      <table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:14px;">
                        <thead>
                          <tr style="background:#1e3a8a;color:#fff;">
                            <th style="padding:7px 10px;text-align:left;border:1px solid #1e3a8a;">Subject</th>
                            <th style="padding:7px 10px;text-align:center;border:1px solid #1e3a8a;">Marks</th>
                            <th style="padding:7px 10px;text-align:center;border:1px solid #1e3a8a;">Grade</th>
                            <th style="padding:7px 10px;text-align:center;border:1px solid #1e3a8a;">Status</th>
                          </tr>
                        </thead>
                        <tbody>${rowsHtml}</tbody>
                      </table>
                      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;font-size:12px;background:#f8fafc;padding:10px;border:1px solid #cbd5e1;border-radius:8px;text-align:center;">
                        <div><strong>Total Marks</strong><div>${escapeHtml(summary.totalMarks)} / ${escapeHtml(summary.maxMarks)}</div></div>
                        <div><strong>GPA (Grade)</strong><div>${stu.isComplete ? `${Number(summary.gradePoint || 0).toFixed(2)} (${escapeHtml(summary.averageGrade)})` : 'Pending'}</div></div>
                        <div><strong>Rank</strong><div>${stu.position ? `#${stu.position}` : 'N/A'}</div></div>
                        <div><strong>Participants</strong><div>${allEvaluatedParticipants.length}</div></div>
                      </div>
                    </div>
                  `;
                }).join('');
                const batchHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(examTitle)} - ${escapeHtml(scopeGroup)} Marksheets</title><style>@font-face{font-family:'Noto Serif Bengali';src:url('/fonts/NotoSerifBengali-Regular.ttf') format('truetype');font-weight:400;unicode-range:U+0980-09FF,U+200C-200D,U+25CC;}@font-face{font-family:'Noto Serif Bengali';src:url('/fonts/NotoSerifBengali-Bold.ttf') format('truetype');font-weight:700;unicode-range:U+0980-09FF,U+200C-200D,U+25CC;}@page{size:A4 portrait;margin:10mm;}body{font-family:'Times New Roman',Georgia,'Noto Serif Bengali',serif;margin:0;padding:12px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}.batch-marksheet-page:last-child{page-break-after:auto;}@media print{.no-print{display:none!important;}body{padding:0;}}</style></head><body><div class="no-print" style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;margin-bottom:16px;font-family:system-ui,sans-serif;"><strong>${escapeHtml(examTitle)} (${escapeHtml(selectedExamSession.targetClass)} · ${escapeHtml(scopeGroup)}) — ${overviewRows.length} Marksheets</strong><div style="display:flex;gap:8px;"><button onclick="if(window.electronAPI&&window.electronAPI.savePDF){window.electronAPI.savePDF({filename:'${escapeHtml(examTitle)}_Marksheets.pdf',pageSize:'A4',landscape:false});}else{window.print();}" style="background:#0f766e;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700;cursor:pointer;">💾 Save PDF</button><button onclick="if(window.electronAPI&&window.electronAPI.print){window.electronAPI.print({printBackground:true,pageSize:'A4',landscape:false});}else{window.print();}" style="background:#1d4ed8;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700;cursor:pointer;">🖨️ Print All</button></div></div>${pagesHtml}</body></html>`;
                if (window.electronAPI?.printHtmlWindow) {
                  window.electronAPI.printHtmlWindow(batchHtml, `${examTitle} - ${scopeGroup} Marksheets`);
                } else {
                  const win = window.open('', '_blank');
                  if (win) {
                    win.document.write(batchHtml);
                    win.document.close();
                  }
                }
              }}
            >
              <span>📄</span> Marksheets PDF
            </button>
          </div>
        </div>
      </div>

      {renderConfigureExamModal()}

      {examRouteStatus === 'directory' && renderExamDirectory()}

      {examRouteStatus === 'loading' && (
        <div className="erv-animate-fade-in" style={{ padding: '12px 0' }}>
          <div style={{ marginBottom: 16 }}>
            <button
              type="button"
              onClick={() => setSelectedExamSession(null)}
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
              }}
            >
              ← Back to Exam Directory
            </button>
          </div>
          <ExamDirectorySkeleton />
        </div>
      )}

      {(examRouteStatus === 'not_found' || examRouteStatus === 'forbidden') && (
        <div
          className="erv-animate-fade-in"
          role="alert"
          style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: `1.5px solid ${examRouteStatus === 'forbidden' ? '#fca5a5' : '#e2e8f0'}`,
            padding: '40px 24px',
            textAlign: 'center',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div style={{ fontSize: '40px', marginBottom: '10px' }}>
            {examRouteStatus === 'forbidden' ? '🔒' : '📭'}
          </div>
          <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
            {examRouteStatus === 'forbidden'
              ? 'Access Denied to Examination'
              : 'Examination Not Found or Unavailable'}
          </h3>
          <p style={{ margin: '0 0 20px', fontSize: '14px', color: '#64748b', maxWidth: '480px', marginInline: 'auto' }}>
            {examRouteStatus === 'forbidden'
              ? 'You do not have permission to view this examination or its student results.'
              : 'This examination may have been deleted or the URL is invalid.'}
          </p>
          <button
            type="button"
            onClick={() => setSelectedExamSession(null)}
            style={{
              background: '#1d4ed8',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '10px 20px',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '13.5px',
            }}
          >
            ← Back to Exam Directory
          </button>
        </div>
      )}

      {examRouteStatus === 'ready' && selectedExamSession && (
        <div className="erv-animate-fade-in">
          {/* Active Exam Breadcrumbs / Navigation Ribbon */}
          <div className="erv-tabulation-bar mark-sheet-no-print">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  setSelectedExamSession(null);
                }}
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
                ← Back to Exam Directory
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
                <span style={{
                  background: activeExamScope?.requiresReview ? '#fef3c7' : '#dbeafe',
                  color: activeExamScope?.requiresReview ? '#92400e' : '#1e3a8a',
                  border: `1px solid ${activeExamScope?.requiresReview ? '#fcd34d' : '#93c5fd'}`,
                  fontSize: '12px',
                  fontWeight: '800',
                  padding: '3px 10px',
                  borderRadius: '20px',
                }}>
                  {activeExamScope?.examScope === EXAM_SCOPES.CLASS
                    ? 'All Groups'
                    : (activeExamScope?.groupName || selectedExamSession.targetGroup || 'Group')}
                </span>
              </div>
            </div>

            {/* Quick KPI summary chips + Result Preview & Publishing */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ background: '#ffffff', border: '1px solid #bfdbfe', padding: '5px 12px', borderRadius: '8px', fontSize: '12.5px', fontWeight: '700', color: '#1e3a8a' }}>
                👥 {examStats.examParticipants} Students
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #bae6fd', padding: '5px 12px', borderRadius: '8px', fontSize: '12.5px', fontWeight: '700', color: '#0369a1' }}>
                📝 {examStats.resultsEntered} Entered
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #bbf7d0', padding: '5px 12px', borderRadius: '8px', fontSize: '12.5px', fontWeight: '700', color: '#15803d' }}>
                ✅ {examStats.passed} Passed
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #fecaca', padding: '5px 12px', borderRadius: '8px', fontSize: '12.5px', fontWeight: '700', color: '#b91c1c' }}>
                ❌ {examStats.failed} Failed
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #fde68a', padding: '5px 12px', borderRadius: '8px', fontSize: '12.5px', fontWeight: '700', color: '#b45309' }}>
                ⏳ {examStats.pending} Pending
              </div>
              {examStats.absent > 0 && (
                <div style={{ background: '#ffffff', border: '1px solid #fca5a5', padding: '5px 12px', borderRadius: '8px', fontSize: '12.5px', fontWeight: '700', color: '#991b1b' }}>
                  🚫 {examStats.absent} Absent
                </div>
              )}
              {selectedExamSession?.optionalSnapshot?.optionalSubjectEnabled && (
                <div style={{ background: '#eef2ff', border: '1px solid #c7d2fe', padding: '5px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', color: '#3730a3' }}>
                  🎯 {selectedExamSession.optionalSnapshot.calculationSnapshot?.name || 'Optional Engine'}
                </div>
              )}
              {selectedExamSession?.isPublished && (
                <span style={{ background: '#dcfce7', color: '#166534', border: '1px solid #86efac', fontSize: '12px', fontWeight: '800', padding: '5px 12px', borderRadius: '8px' }}>
                  🔒 Published (v{selectedExamSession.marksheetVersion || 1})
                </span>
              )}
              {(() => {
                const postCfg = normalizePostExamConfig(selectedExamSession);
                const rollSt = deriveOperationStatus(selectedExamSession, POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT, examStats);
                const classSt = deriveOperationStatus(selectedExamSession, POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION, examStats);
                const rollMeta = POST_EXAM_STATUS_META[rollSt] || POST_EXAM_STATUS_META[POST_EXAM_STATUSES.NOT_CONFIGURED];
                const classMeta = POST_EXAM_STATUS_META[classSt] || POST_EXAM_STATUS_META[POST_EXAM_STATUSES.NOT_CONFIGURED];
                const callerRole = String(effectiveUser?.role || user?.role || '').toLowerCase();
                const canRunPromotion = !readOnly && Boolean(
                  effectiveUser?.isSuperAdmin ||
                  user?.isSuperAdmin ||
                  ['admin', 'superadmin', 'principal', 'headmaster'].includes(callerRole)
                );
                if (!canRunPromotion && !postCfg.rankPromotionEnabled && !postCfg.classPromotionEnabled) return null;
                return (
                  <>
                    {(postCfg.rankPromotionEnabled || rollSt === POST_EXAM_STATUSES.COMPLETED || rollSt === POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS) && (
                      <span
                        title={`Roll Rearrangement: ${rollMeta.label}`}
                        style={{
                          background: rollMeta.bg,
                          color: rollMeta.color,
                          border: `1px solid ${rollMeta.border}`,
                          fontSize: '11px',
                          fontWeight: '800',
                          padding: '4px 9px',
                          borderRadius: '8px',
                        }}
                      >
                        🔢 Roll: {rollMeta.label}
                      </span>
                    )}
                    {(postCfg.classPromotionEnabled || classSt === POST_EXAM_STATUSES.COMPLETED || classSt === POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS) && (
                      <span
                        title={`Class Promotion: ${classMeta.label}`}
                        style={{
                          background: classMeta.bg,
                          color: classMeta.color,
                          border: `1px solid ${classMeta.border}`,
                          fontSize: '11px',
                          fontWeight: '800',
                          padding: '4px 9px',
                          borderRadius: '8px',
                        }}
                      >
                        🎓 Promo: {classMeta.label}
                      </span>
                    )}
                    {canRunPromotion && (
                      <button
                        type="button"
                        onClick={() => {
                          setPromotionModalTab('actions');
                          setShowPromotionModal(true);
                        }}
                        style={{
                          background: '#eff6ff',
                          border: '1.5px solid #3b82f6',
                          color: '#1d4ed8',
                          padding: '5px 12px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: '700',
                          cursor: 'pointer',
                        }}
                      >
                        Post-Exam Actions
                      </button>
                    )}
                  </>
                );
              })()}
              {!readOnly && (
                <button
                  type="button"
                  onClick={(e) => handleEditExamSessionCard(e, selectedExamSession)}
                  style={{
                    background: '#eff6ff',
                    border: '1.5px solid #93c5fd',
                    color: '#1d4ed8',
                    padding: '5px 12px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  ✏️ Edit Subjects / Exam
                </button>
              )}
              {!readOnly && activeExamScope?.isValid && !selectedExamSession?.isPublished && (
                <button
                  type="button"
                  disabled={isSyncingParticipants}
                  onClick={async () => {
                    const clsObj = resolveClassRecord(classes, selectedExamSession.classId || selectedExamSession.targetClass);
                    if (!clsObj) return;
                    setIsSyncingParticipants(true);
                    try {
                      let syncRes = await syncExamParticipants({
                        exam: selectedExamSession,
                        classObj: clsObj,
                        existingParticipants: examParticipants,
                        examResults: mergedResultsForActiveExam,
                        schoolId: activeSchoolId,
                        forceConfirm: false,
                      });
                      if (syncRes.requiresConfirmation) {
                        const proceed = await confirm({
                          title: 'Confirm Participant List Sync',
                          message: `Marks already exist (${syncRes.diff.existingMarksCount} entries). Syncing will add ${syncRes.diff.toAdd.length} student(s) and mark ${syncRes.diff.toRemove.length} removed student(s) as withdrawn while preserving historical marks. Continue?`,
                          confirmText: 'Sync Participants',
                          cancelText: 'Cancel',
                        });
                        if (!proceed) return;
                        syncRes = await syncExamParticipants({
                          exam: selectedExamSession,
                          classObj: clsObj,
                          existingParticipants: examParticipants,
                          examResults: mergedResultsForActiveExam,
                          schoolId: activeSchoolId,
                          forceConfirm: true,
                        });
                      }
                      setExamParticipants(syncRes.participants);
                      const updatedExam = {
                        ...selectedExamSession,
                        participantCount: syncRes.participants.length,
                        participantsInitialized: true,
                        updatedAt: new Date().toISOString(),
                      };
                      await saveExamSession(updatedExam, activeSchoolId).catch(() => {});
                      setExamSessions((prev) => {
                        const next = prev.map((ex) => ((ex.examId || ex.id) === (updatedExam.examId || updatedExam.id) ? updatedExam : ex));
                        saveStoredExamSessions(next, activeSchoolId);
                        return next;
                      });
                      showAlert(
                        `Participants synced: ${syncRes.participants.length} enrolled (${syncRes.diff.toAdd.length} added, ${syncRes.diff.toRemove.length} withdrawn).`,
                        'Participants Synced',
                        'success'
                      );
                    } catch (err) {
                      showAlert(err?.message || 'Could not sync exam participants.', 'Sync Error', 'error');
                    } finally {
                      setIsSyncingParticipants(false);
                    }
                  }}
                  style={{
                    background: '#ffffff',
                    border: '1.5px solid #0284c7',
                    color: '#0369a1',
                    padding: '5px 12px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: isSyncingParticipants ? 'wait' : 'pointer',
                  }}
                >
                  {isSyncingParticipants ? '⏳ Syncing...' : '🔄 Sync Participants'}
                </button>
              )}
              {!readOnly && selectedExamSession?.optionalSnapshot?.optionalSubjectEnabled && !selectedExamSession?.isPublished && (
                <button
                  type="button"
                  onClick={async () => {
                    const clsObj = (classes || []).find((c) => c.className === selectedExamSession.targetClass);
                    const grp = selectedExamSession.targetGroup || 'General';
                    const grpStudents = (clsObj?.students || []).filter((s) => {
                      const sg = extractGroupLabel(s.group || s.section);
                      return !grp || grp === 'All' || sg.toLowerCase() === grp.toLowerCase();
                    });
                    const ok = await confirm({
                      title: 'Refresh Assignment Snapshot?',
                      message: 'This will update the exam snapshot with the latest group optional subject assignments before publishing.',
                      confirmText: 'Refresh Snapshot',
                      cancelText: 'Cancel',
                    });
                    if (!ok) return;
                    const refreshed = buildExamOptionalSnapshot({
                      config: optionalConfig,
                      branchKey: selectedExamSession.branchKey || getBranchKeyByClass(selectedExamSession.targetClass) || 'secondary',
                      classKey: clsObj?.classId || clsObj?.className || selectedExamSession.targetClass,
                      groupName: grp,
                      sessionId: selectedExamSession.optionalSnapshot.sessionId,
                      compulsorySubjects: selectedExamSession.optionalSnapshot.compulsorySubjects || [],
                      groupStudents: grpStudents,
                    });
                    refreshed.snapshotVersion = (selectedExamSession.optionalSnapshot.snapshotVersion || 1) + 1;
                    refreshed.auditHistory = [
                      { action: 'snapshot_refreshed', timestamp: new Date().toISOString(), details: 'Admin refreshed assignment snapshot.' },
                      ...(selectedExamSession.optionalSnapshot.auditHistory || []),
                    ];
                    const nextRules = { ...(selectedExamSession.subjectRules || {}) };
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
                    const updatedExam = { ...selectedExamSession, subjectRules: nextRules, optionalSnapshot: refreshed };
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
                      status: nextPublished ? 'published' : 'active',
                      publishedAt: nextPublished ? new Date().toISOString() : selectedExamSession.publishedAt,
                      publishedBy: nextPublished ? (user?.name || user?.userId || 'Admin') : selectedExamSession.publishedBy,
                      ...(nextPublished ? {
                        publishedSummary: {
                          ...examStats,
                          examScope: activeExamScope?.examScope || EXAM_SCOPES.GROUP,
                          groupId: activeExamScope?.groupId || null,
                          groupName: activeExamScope?.groupName || selectedExamSession.targetGroup || '',
                          publishedAt: new Date().toISOString(),
                        },
                      } : {}),
                    };
                    await saveExamSession(updatedExam, activeSchoolId).catch(() => {});
                    setExamSessions((prev) => {
                      const next = prev.map((ex) => ((ex.examId || ex.id) === (updatedExam.examId || updatedExam.id) ? updatedExam : ex));
                      saveStoredExamSessions(next, activeSchoolId);
                      return next;
                    });
                    setSelectedExamSession(updatedExam);
                    showAlert(nextPublished ? 'Results published and locked.' : 'Results unlocked for correction.', 'Success', 'success');
                    if (nextPublished) {
                      const postCfg = normalizePostExamConfig(updatedExam);
                      const callerRole = String(effectiveUser?.role || user?.role || '').toLowerCase();
                      const isAdminLike = Boolean(
                        effectiveUser?.isSuperAdmin ||
                        user?.isSuperAdmin ||
                        ['admin', 'superadmin', 'principal', 'headmaster'].includes(callerRole)
                      );
                      if (
                        isAdminLike &&
                        (postCfg.rankPromotionEnabled || postCfg.classPromotionEnabled) &&
                        postCfg.status !== POST_EXAM_STATUSES.COMPLETED &&
                        postCfg.status !== POST_EXAM_STATUSES.COMPLETED_WITH_EXCEPTIONS
                      ) {
                        const openPreview = await confirm({
                          title: 'Review Post-Exam Academic Actions?',
                          message: 'This examination has Rank/Class Promotion enabled. Would you like to open the Post-Exam Actions Preview now to review and confirm student changes?',
                          confirmText: 'Open Preview',
                          cancelText: 'Later',
                        });
                        if (openPreview) {
                          setPromotionModalTab('actions');
                          setShowPromotionModal(true);
                        }
                      }
                    }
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

          {isLoadingExamData && (
            <div className="mark-sheet-no-print" style={{
              marginBottom: '12px',
              padding: '10px 14px',
              borderRadius: '10px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#1e40af',
              fontSize: '13px',
              fontWeight: 600,
            }}>
              ⏳ Synchronizing live examination records from Firestore...
            </div>
          )}

          {examDataError && (
            <div className="mark-sheet-no-print" role="alert" style={{
              marginBottom: '12px',
              padding: '10px 14px',
              borderRadius: '10px',
              background: '#fef2f2',
              border: '1px solid #fca5a5',
              color: '#991b1b',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}>
              <span>⚠️ {examDataError}</span>
              <button
                type="button"
                onClick={() => setExamDataReloadTick((tick) => tick + 1)}
                style={{
                  padding: '4px 12px',
                  borderRadius: '7px',
                  border: '1px solid #fca5a5',
                  background: '#ffffff',
                  color: '#991b1b',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Retry
              </button>
            </div>
          )}

          {/* Configuration Error / Legacy Scope Review Banner */}
          {activeExamScope && !activeExamScope.isValid && (
            <div className="mark-sheet-no-print" style={{
              marginBottom: '16px',
              padding: '14px 18px',
              borderRadius: '14px',
              background: activeExamScope.examScope === EXAM_SCOPES.LEGACY_AMBIGUOUS ? '#fffbeb' : '#fef2f2',
              border: `1.5px solid ${activeExamScope.examScope === EXAM_SCOPES.LEGACY_AMBIGUOUS ? '#fcd34d' : '#fca5a5'}`,
              color: activeExamScope.examScope === EXAM_SCOPES.LEGACY_AMBIGUOUS ? '#92400e' : '#991b1b',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}>
              <div>
                <div style={{ fontWeight: '800', fontSize: '14px', marginBottom: '3px' }}>
                  {activeExamScope.examScope === EXAM_SCOPES.LEGACY_AMBIGUOUS
                    ? '⚠️ Legacy Examination Requires Scope Review'
                    : '🚫 Invalid or Missing Group Configuration'}
                </div>
                <div style={{ fontSize: '13px', fontWeight: '600' }}>
                  {activeExamScope.configErrorMessage}
                </div>
              </div>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingExam(selectedExamSession);
                    setShowConfigModal(true);
                  }}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#1d4ed8',
                    color: '#fff',
                    fontWeight: '700',
                    fontSize: '12.5px',
                    cursor: 'pointer',
                  }}
                >
                  ⚙️ Assign Exam Scope
                </button>
              )}
            </div>
          )}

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

      {showPromotionModal && selectedExamSession && (
        <PostExamPromotionModal
          exam={selectedExamSession}
          evaluatedParticipants={allEvaluatedParticipants}
          classes={classes}
          schoolProfile={schoolProfile}
          schoolId={activeSchoolId || 'PROGGA_DEFAULT'}
          actorId={user?.userId || user?.id || 'admin'}
          actorName={user?.name || user?.userId || 'Administrator'}
          initialTab={promotionModalTab}
          onClose={() => setShowPromotionModal(false)}
          onCompleted={(result) => {
            if (result?.exam) {
              setExamSessions((prev) => {
                const targetId = result.exam.examId || result.exam.id;
                const next = prev.map((ex) => ((ex.examId || ex.id) === targetId ? result.exam : ex));
                saveStoredExamSessions(next, activeSchoolId);
                return next;
              });
              setSelectedExamSession(result.exam);
            }
          }}
        />
      )}
    </div>
  );
}

