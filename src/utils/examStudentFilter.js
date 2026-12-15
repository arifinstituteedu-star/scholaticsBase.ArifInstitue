/**
 * examStudentFilter.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for resolving examination class/group scope,
 * eligible student rosters, and result-record eligibility across:
 *   - Examination creation & editing
 *   - Examination dashboard cards & evaluation KPIs
 *   - Result Entry (dropdown, search, table, mark loading & save guards)
 *   - Tabulation sheets & merit rankings
 *   - Individual marksheets & PDF generation
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { isSameClass } from './schoolResolver.js';
import { normalizeRoll } from './studentRoll.js';

const norm = (value) => String(value ?? '').trim().toLowerCase();

/**
 * Extracts raw group ID and label from a string, group object, student object, or exam object.
 */
export function extractGroupIdentity(input) {
  if (!input) return { rawId: '', rawName: '' };
  if (typeof input === 'string') {
    return { rawId: '', rawName: input.trim() };
  }
  if (typeof input !== 'object') {
    return { rawId: '', rawName: String(input).trim() };
  }

  // Exam-shaped object (including legacy exams where targetGroup/targetGroupId may be omitted)
  if ('targetGroup' in input || 'targetGroupId' in input || 'targetClass' in input || 'examId' in input) {
    const tg = input.targetGroup;
    const rawId = String(
      input.targetGroupId ||
      (typeof tg === 'object' && tg !== null ? (tg.id || tg.groupId || '') : '')
    ).trim();
    const rawName = typeof tg === 'object' && tg !== null
      ? String(tg.name || tg.label || tg.title || tg.id || '').trim()
      : String(tg || '').trim();
    return { rawId, rawName };
  }

  // Student-shaped object (never fall through to student.name)
  if ('group' in input || 'groupId' in input || 'section' in input || 'roll' in input || 'studentId' in input) {
    const g = input.group ?? input.section;
    const rawId = String(
      input.groupId ||
      (typeof g === 'object' && g !== null ? (g.id || g.groupId || '') : '')
    ).trim();
    const rawName = typeof g === 'object' && g !== null
      ? String(g.name || g.label || g.title || g.id || '').trim()
      : String(g || '').trim();
    return { rawId, rawName };
  }

  // Generic group object { id, name, label }
  return {
    rawId: String(input.id || input.groupId || '').trim(),
    rawName: String(input.name || input.label || input.title || input.id || '').trim(),
  };
}

/**
 * Resolves a group reference against a class's configured `groups` array
 * so ID-based and name-based references map to the same canonical identity.
 */
export function resolveClassGroupEntry(classData, groupInput) {
  const { rawId, rawName } = extractGroupIdentity(groupInput);
  const idLower = norm(rawId);
  const nameLower = norm(rawName);

  const configuredGroups = Array.isArray(classData?.groups) ? classData.groups : [];
  for (const entry of configuredGroups) {
    if (!entry) continue;
    if (typeof entry === 'object') {
      const entryId = String(entry.id || entry.groupId || '').trim();
      const entryName = String(entry.name || entry.label || entry.title || entryId).trim();
      const entryIdLower = norm(entryId);
      const entryNameLower = norm(entryName);

      if (idLower && entryIdLower && idLower === entryIdLower) {
        return { id: entryId, name: entryName };
      }
      if (nameLower && entryIdLower && nameLower === entryIdLower) {
        return { id: entryId, name: entryName };
      }
      if (nameLower && entryNameLower && nameLower === entryNameLower) {
        return { id: entryId, name: entryName };
      }
      if (idLower && entryNameLower && idLower === entryNameLower) {
        return { id: entryId, name: entryName };
      }
    } else {
      const entryName = String(entry).trim();
      const entryNameLower = norm(entryName);
      if ((nameLower && entryNameLower === nameLower) || (idLower && entryNameLower === idLower)) {
        return { id: '', name: entryName };
      }
    }
  }

  return { id: rawId, name: rawName };
}

/**
 * Finds the matching class object for an examination by ID, exact name, or normalized class level.
 */
export function findClassForExam(exam, classes = []) {
  if (!exam || !Array.isArray(classes) || classes.length === 0) return null;

  const targetClassId = String(exam.targetClassId || exam.classId || '').trim();
  if (targetClassId) {
    const byId = classes.find(
      (c) => c && (String(c.classId || '').trim() === targetClassId || String(c.id || '').trim() === targetClassId)
    );
    if (byId) return byId;
  }

  const targetClass = norm(exam.targetClass || exam.className || exam.class);
  if (!targetClass) return null;

  const exact = classes.find((c) => c && norm(c.className || c.name) === targetClass);
  if (exact) return exact;

  return classes.find((c) => c && isSameClass(c.className || c.name, exam.targetClass)) || null;
}

/**
 * Determines whether an examination is scoped to a specific group or covers the entire class.
 * Maintains backward compatibility for non-grouped classes and legacy/combined exams.
 */
export function getExamGroupScope(exam, classData = null) {
  if (!exam) {
    return { isGroupScoped: false, groupId: '', groupName: '', displayLabel: '' };
  }

  const { rawId, rawName } = extractGroupIdentity(exam);
  const idLower = norm(rawId);
  const nameLower = norm(rawName);

  if (!idLower && !nameLower) {
    return { isGroupScoped: false, groupId: '', groupName: '', displayLabel: '' };
  }

  if (!idLower && (nameLower === 'all' || nameLower === 'n/a')) {
    return { isGroupScoped: false, groupId: '', groupName: '', displayLabel: '' };
  }

  // 'General' is the default placeholder for non-grouped classes and legacy quick-preset exams.
  // Only treat it as a strict group filter when the class actually defines multiple groups including 'General'.
  if (!idLower && nameLower === 'general') {
    const configuredGroups = Array.isArray(classData?.groups) ? classData.groups : [];
    const hasNamedGeneralGroup = configuredGroups.some((g) => {
      const resolved = resolveClassGroupEntry(null, g);
      return norm(resolved.name) === 'general';
    });
    const hasOtherGroups = configuredGroups.some((g) => {
      const resolved = resolveClassGroupEntry(null, g);
      return norm(resolved.name) && norm(resolved.name) !== 'general';
    });

    if (!hasNamedGeneralGroup || !hasOtherGroups) {
      return { isGroupScoped: false, groupId: '', groupName: '', displayLabel: '' };
    }
  }

  const resolved = resolveClassGroupEntry(classData, { id: rawId, name: rawName });
  const groupName = resolved.name || rawName || rawId;
  const groupId = resolved.id || rawId;

  return {
    isGroupScoped: Boolean(groupId || groupName),
    groupId,
    groupName,
    displayLabel: groupName || groupId,
  };
}

/**
 * Checks whether a student belongs to a specific group (matching by group ID first, then name).
 */
export function isStudentInGroup(student, groupInput, classData = null) {
  if (!student) return false;
  const target = resolveClassGroupEntry(classData, groupInput);
  const stuGroup = resolveClassGroupEntry(classData, student);

  const targetId = norm(target.id);
  const targetName = norm(target.name);
  const stuId = norm(stuGroup.id);
  const stuName = norm(stuGroup.name);

  if (!targetId && !targetName) return true;
  if (!stuId && !stuName) return false;

  if (targetId && stuId) return targetId === stuId;
  if (targetName && stuName) return targetName === stuName;
  if (targetId && stuName) return targetId === stuName;
  if (targetName && stuId) return targetName === stuId;
  return false;
}

/**
 * Checks whether a student is eligible for the given examination (class + group).
 */
export function isStudentEligibleForExam(student, exam, classData = null) {
  if (!student || !exam) return false;

  const stuClass = student.className || student.class;
  if (stuClass && exam.targetClass && norm(stuClass) !== norm(exam.targetClass) && !isSameClass(stuClass, exam.targetClass)) {
    return false;
  }

  const scope = getExamGroupScope(exam, classData);
  if (!scope.isGroupScoped) return true;

  return isStudentInGroup(student, { id: scope.groupId, name: scope.groupName }, classData);
}

/**
 * Returns the enrolled student roster eligible for an examination.
 */
export function getEligibleStudentsForExam(exam, classes = []) {
  const classData = findClassForExam(exam, classes);
  if (!classData) return [];
  const students = Array.isArray(classData.students) ? classData.students : [];
  const scope = getExamGroupScope(exam, classData);
  if (!scope.isGroupScoped) return students;
  return students.filter((student) => isStudentInGroup(student, { id: scope.groupId, name: scope.groupName }, classData));
}

/**
 * Builds a canonical identifier for a student record.
 */
export function getCanonicalStudentId(student) {
  if (!student) return '';
  const raw = String(student.id || student.studentId || student.userId || '').trim();
  if (raw && raw.toLowerCase() !== 'n/a') return raw;
  const roll = normalizeRoll(student.roll || student.rollNumber || student.roll_no);
  const name = String(student.name || student.studentName || '').trim().toLowerCase().replace(/\s+/g, '-');
  return `${roll || '00'}-${name || 'student'}`;
}

/**
 * Builds a collision-free row key for a student inside exam tabulation/marksheet views.
 */
export function buildExamStudentRowKey(student, className = '') {
  const cls = String(className || student?.className || student?.class || '').trim();
  const grp = extractGroupIdentity(student).rawName || 'nogroup';
  const id = String(student?.id || student?.studentId || student?.userId || '').trim();
  const roll = normalizeRoll(student?.roll || student?.rollNumber || student?.roll_no) || '00';
  const name = String(student?.name || student?.studentName || 'Student').trim();
  if (id && id.toLowerCase() !== 'n/a') {
    return `${cls}::${grp}::${id}`;
  }
  return `${cls}::${grp}::${roll}::${name}`;
}

/**
 * Finds the matching student object for a result record within a candidate student list.
 */
export function findMatchingStudent(result, students = []) {
  if (!result || !Array.isArray(students) || students.length === 0) return null;

  const rId = norm(result.studentId);
  if (rId && rId !== 'n/a') {
    const byId = students.find((s) => {
      if (!s) return false;
      const sId = norm(s.id || s.studentId || s.userId);
      return sId && sId === rId;
    });
    if (byId) return byId;
  }

  const rRoll = normalizeRoll(result.roll).toLowerCase();
  const rRollNum = /^\d+$/.test(rRoll) ? parseInt(rRoll, 10) : NaN;
  const rName = norm(result.name || result.studentName);

  return students.find((s) => {
    if (!s) return false;
    const sRoll = normalizeRoll(s.roll || s.rollNumber || s.roll_no).toLowerCase();
    const sRollNum = /^\d+$/.test(sRoll) ? parseInt(sRoll, 10) : NaN;
    const rollMatch = Boolean(sRoll && rRoll && (sRoll === rRoll || (!isNaN(sRollNum) && !isNaN(rRollNum) && sRollNum === rRollNum)));

    const sName = norm(s.name || s.studentName);
    const nameMatch = Boolean(sName && rName && sName === rName);

    if (rollMatch && nameMatch) return true;
    if (rollMatch && (!rName || !sName)) return true;
    if (nameMatch && (!rRoll || !sRoll)) return true;
    return false;
  }) || null;
}

/**
 * Checks whether a saved result record matches the exam's class, examId, and group eligibility.
 */
export function isResultEligibleForExam(result, exam, classes = [], precomputedEligibleStudents = null) {
  if (!result || !exam) return false;

  const examId = norm(exam.examId || exam.id || exam.key || 'current');
  const resExamId = norm(result.examId || result.term || 'current');
  if (resExamId !== examId) return false;

  const examClass = norm(exam.targetClass);
  const resClass = norm(result.class || result.targetClass);
  if (examClass && resClass !== examClass && !isSameClass(result.class || result.targetClass, exam.targetClass)) {
    return false;
  }

  const classData = findClassForExam(exam, classes);
  const scope = getExamGroupScope(exam, classData);
  if (!scope.isGroupScoped) return true;

  // Reject immediately if the result carries an explicit non-matching group tag
  const resGroupIdentity = extractGroupIdentity(result);
  const resGroupNameLower = norm(resGroupIdentity.rawName);
  const resGroupIdLower = norm(resGroupIdentity.rawId);
  const hasExplicitResultGroup = Boolean(
    resGroupIdLower ||
    (resGroupNameLower && resGroupNameLower !== 'n/a' && resGroupNameLower !== 'all')
  );

  if (hasExplicitResultGroup && !isStudentInGroup(result, { id: scope.groupId, name: scope.groupName }, classData)) {
    return false;
  }

  const classStudents = Array.isArray(classData?.students) ? classData.students : [];
  if (classStudents.length > 0) {
    const eligibleStudents = Array.isArray(precomputedEligibleStudents)
      ? precomputedEligibleStudents
      : getEligibleStudentsForExam(exam, classes);

    if (eligibleStudents.length === 0) {
      return false;
    }

    const matchedEligible = findMatchingStudent(result, eligibleStudents);
    return Boolean(matchedEligible);
  }

  return true;
}

/**
 * Computes accurate group-scoped evaluation counts and eligible results for an exam card.
 */
export function getExamEvaluationSummary(exam, allResults = [], classes = []) {
  const classData = findClassForExam(exam, classes);
  const groupScope = getExamGroupScope(exam, classData);
  const eligibleStudents = getEligibleStudentsForExam(exam, classes);

  const eligibleResults = (Array.isArray(allResults) ? allResults : []).filter((r) =>
    isResultEligibleForExam(r, exam, classes, eligibleStudents)
  );

  const evaluatedStudentKeys = new Set();
  eligibleResults.forEach((r) => {
    const matchedStudent = findMatchingStudent(r, eligibleStudents);
    if (matchedStudent) {
      evaluatedStudentKeys.add(buildExamStudentRowKey(matchedStudent, exam?.targetClass || classData?.className));
    } else {
      const rName = String(r.name || r.studentName || '').trim();
      const rRoll = normalizeRoll(r.roll);
      if (rRoll || rName) {
        evaluatedStudentKeys.add(`${norm(r.class)}::${norm(r.group || r.section)}::${rRoll}::${norm(rName)}`);
      }
    }
  });

  const evaluatedCount = evaluatedStudentKeys.size;
  const hasClassRoster = Boolean(classData && Array.isArray(classData.students));

  let totalEligible = 0;
  if (groupScope.isGroupScoped) {
    totalEligible = hasClassRoster ? eligibleStudents.length : evaluatedCount;
  } else {
    totalEligible = (classData?.students?.length || 0) || evaluatedCount || 0;
  }

  const evalPercent = totalEligible > 0
    ? Math.min(100, Math.round((evaluatedCount / totalEligible) * 100))
    : 0;

  return {
    classData,
    groupScope,
    eligibleStudents,
    eligibleResults,
    evaluatedStudentKeys,
    evaluatedCount,
    totalEligible,
    evalPercent,
  };
}
