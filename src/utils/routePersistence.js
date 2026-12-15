/**
 * routePersistence.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Shared URL route parsers, builders, role-authorization helpers, and safe
 * non-sensitive UI selection state persistence across browser reloads.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const ROUTE_STATE_PREFIX = 'scholasticbase_ui_route_state::';

const extractFirstSegment = (pathname, basePrefix) => {
  const cleanPath = String(pathname || '').replace(/\/+$/, '');
  const cleanBase = String(basePrefix || '').replace(/\/+$/, '');
  if (!cleanPath.toLowerCase().startsWith(cleanBase.toLowerCase())) return '';
  const rest = cleanPath.slice(cleanBase.length).replace(/^\/+/, '');
  return rest.split('/')[0]?.toLowerCase() || '';
};

// ── Teacher Panel (/teacher/...) ──────────────────────────────────────────────
const TEACHER_SLUG_TO_STATE = {
  '': { nav: 'home', section: null },
  home: { nav: 'home', section: null },
  'student-info': { nav: 'home', section: 'students' },
  students: { nav: 'home', section: 'students' },
  teachers: { nav: 'home', section: 'teachers' },
  results: { nav: 'home', section: 'exam' },
  exam: { nav: 'home', section: 'exam' },
  'exam-results': { nav: 'home', section: 'exam' },
  'result-entry': { nav: 'home', section: 'result-entry' },
  'class-routine': { nav: 'home', section: 'routine' },
  routine: { nav: 'home', section: 'routine' },
  notice: { nav: 'notice', section: null },
  notices: { nav: 'notice', section: null },
  fees: { nav: 'home', section: 'fees' },
  fee: { nav: 'home', section: 'fees' },
  profile: { nav: 'profile', section: null },
};

const TEACHER_SECTION_TO_SLUG = {
  students: 'student-info',
  teachers: 'teachers',
  exam: 'results',
  'result-entry': 'result-entry',
  routine: 'class-routine',
  fees: 'fees',
  notice: 'notice',
};

export function parseTeacherRoute(pathname) {
  const seg = extractFirstSegment(pathname, '/teacher');
  return TEACHER_SLUG_TO_STATE[seg] || { nav: 'home', section: null };
}

export function buildTeacherPath(nav = 'home', section = null) {
  if (nav === 'notice' || section === 'notice') return '/teacher/notice';
  if (nav === 'fee' || nav === 'fees' || section === 'fees') return '/teacher/fees';
  if (nav === 'profile') return '/teacher/profile';
  if (section && TEACHER_SECTION_TO_SLUG[section]) {
    return `/teacher/${TEACHER_SECTION_TO_SLUG[section]}`;
  }
  return '/teacher';
}

// ── Principal Dashboard (/principal/...) ──────────────────────────────────────
const PRINCIPAL_SLUG_TO_SECTION = {
  '': 'directories',
  directories: 'directories',
  'student-directories': 'directories',
  'result-entry': 'result_entry',
  result_entry: 'result_entry',
  transcripts: 'transcripts',
  results: 'transcripts',
  notices: 'notices',
  notice: 'notices',
  'fee-approvals': 'fee_approvals',
  fee_approvals: 'fee_approvals',
  'user-management': 'user_management',
  user_management: 'user_management',
};

const PRINCIPAL_SECTION_TO_SLUG = {
  directories: '',
  result_entry: 'result-entry',
  transcripts: 'transcripts',
  notices: 'notices',
  fee_approvals: 'fee-approvals',
  user_management: 'user-management',
};

export function parsePrincipalRoute(pathname) {
  const seg = extractFirstSegment(pathname, '/principal');
  return PRINCIPAL_SLUG_TO_SECTION[seg] || 'directories';
}

export function buildPrincipalPath(section = 'directories') {
  const slug = PRINCIPAL_SECTION_TO_SLUG[section];
  return slug ? `/principal/${slug}` : '/principal';
}

// ── Admin Dashboard (/admin/...) ──────────────────────────────────────────────
const ADMIN_VALID_TABS = new Set([
  'overview',
  'accounts',
  'teachers',
  'students',
  'exams',
  'notices',
  'fees',
  'profile',
]);

export function parseAdminRoute(pathname) {
  const seg = extractFirstSegment(pathname, '/admin');
  return ADMIN_VALID_TABS.has(seg) ? seg : 'overview';
}

export function buildAdminPath(tab = 'overview') {
  if (!tab || tab === 'overview' || !ADMIN_VALID_TABS.has(tab)) return '/admin';
  return `/admin/${tab}`;
}

// ── Student Portal (/student/...) ─────────────────────────────────────────────
const STUDENT_SLUG_TO_STATE = {
  '': { tab: 'home', section: null },
  home: { tab: 'home', section: null },
  'student-info': { tab: 'home', section: 'student_info' },
  student_info: { tab: 'home', section: 'student_info' },
  teachers: { tab: 'home', section: 'teachers_directory' },
  teachers_directory: { tab: 'home', section: 'teachers_directory' },
  results: { tab: 'home', section: 'exam_result' },
  exam_result: { tab: 'home', section: 'exam_result' },
  'class-routine': { tab: 'home', section: 'class_routine' },
  class_routine: { tab: 'home', section: 'class_routine' },
  fees: { tab: 'home', section: 'fee_management' },
  fee_management: { tab: 'home', section: 'fee_management' },
  notice: { tab: 'notice', section: null },
  calendar: { tab: 'calendar', section: null },
  messages: { tab: 'messages', section: null },
  profile: { tab: 'profile', section: null },
};

const STUDENT_SECTION_TO_SLUG = {
  student_info: 'student-info',
  teachers_directory: 'teachers',
  exam_result: 'results',
  class_routine: 'class-routine',
  fee_management: 'fees',
};

export function parseStudentRoute(pathname) {
  const seg = extractFirstSegment(pathname, '/student');
  return STUDENT_SLUG_TO_STATE[seg] || { tab: 'home', section: null };
}

export function buildStudentPath(tab = 'home', section = null) {
  if (tab && tab !== 'home' && ['notice', 'calendar', 'messages', 'profile'].includes(tab)) {
    return `/student/${tab}`;
  }
  if (section && STUDENT_SECTION_TO_SLUG[section]) {
    return `/student/${STUDENT_SECTION_TO_SLUG[section]}`;
  }
  return '/student';
}

// ── Role Authorization Helpers ────────────────────────────────────────────────
export function getDefaultHomeForUser(user) {
  if (!user) return '/login';
  if (user.isSuperAdmin) return '/admin';
  const role = String(user.role || '').trim().toLowerCase();
  if (['admin', 'teacher', 'student', 'principal'].includes(role)) {
    return `/${role}`;
  }
  return '/login';
}

export function canUserAccessPath(user, pathname) {
  if (!user || !pathname) return false;
  const clean = String(pathname).trim().toLowerCase();
  const role = String(user.role || '').trim().toLowerCase();
  if (user.isSuperAdmin || role === 'admin') {
    return (
      clean.startsWith('/admin') ||
      clean.startsWith('/teacher') ||
      clean.startsWith('/student') ||
      clean.startsWith('/principal')
    );
  }
  if (role === 'principal') {
    return (
      clean.startsWith('/principal') ||
      clean.startsWith('/teacher') ||
      clean.startsWith('/student')
    );
  }
  if (role === 'teacher') return clean.startsWith('/teacher');
  if (role === 'student') return clean.startsWith('/student');
  return false;
}

// ── Non-Sensitive UI Selection Persistence (scoped sessionStorage) ────────────
export function readUiRouteState(scopeKey) {
  if (typeof window === 'undefined' || !window.sessionStorage || !scopeKey) return {};
  try {
    const raw = window.sessionStorage.getItem(`${ROUTE_STATE_PREFIX}${scopeKey}`);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function writeUiRouteState(scopeKey, patch) {
  if (typeof window === 'undefined' || !window.sessionStorage || !scopeKey || !patch) return;
  try {
    const prev = readUiRouteState(scopeKey);
    const next = { ...prev, ...patch };
    Object.keys(next).forEach((k) => {
      if (next[k] === undefined || next[k] === null || next[k] === '') {
        delete next[k];
      }
    });
    window.sessionStorage.setItem(`${ROUTE_STATE_PREFIX}${scopeKey}`, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function clearAllUiRouteState() {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    const keysToRemove = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(ROUTE_STATE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.sessionStorage.removeItem(k));
  } catch {
    // ignore
  }
}
