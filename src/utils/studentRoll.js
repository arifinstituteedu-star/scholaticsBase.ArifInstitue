/**
 * Shared Manual Student Roll Number Utilities for ScholasticBase
 *
 * Rules:
 * - Roll numbers are strictly manual and permanent.
 * - Never derive roll numbers from array index, list length, or document count.
 * - Never renumber remaining students when a student is deleted.
 * - Sorting only affects display order and never modifies saved roll values.
 */

export const normalizeRoll = (roll) => String(roll ?? '').trim();

export const extractStudentGroup = (studentOrGroup) => {
  const g = typeof studentOrGroup === 'object' && studentOrGroup !== null && 'group' in studentOrGroup
    ? studentOrGroup.group
    : studentOrGroup;
  if (typeof g === 'object' && g !== null) {
    return String(g.name || g.id || g.label || '').trim();
  }
  return String(g || '').trim();
};

/**
 * Checks if a roll number already exists among active students in the same Class/Group.
 * Ignores `excludeStudentId` (for edit mode) and compares case-insensitively after trimming.
 */
export const findDuplicateRollStudent = (
  students = [],
  roll,
  { groupName = null, excludeStudentId = null } = {}
) => {
  const cleanRoll = normalizeRoll(roll).toLowerCase();
  if (!cleanRoll) return null;
  const cleanGroup = groupName != null ? String(groupName).trim().toLowerCase() : null;
  const cleanExcludeId = excludeStudentId != null ? String(excludeStudentId) : null;

  return (Array.isArray(students) ? students : []).find((s) => {
    if (!s) return false;
    if (cleanExcludeId && String(s.id) === cleanExcludeId) return false;
    if (cleanGroup !== null) {
      const stGroup = extractStudentGroup(s).toLowerCase();
      if (stGroup !== cleanGroup) return false;
    }
    const existingRoll = normalizeRoll(s.roll || s.rollNumber || s.roll_no).toLowerCase();
    return existingRoll === cleanRoll;
  }) || null;
};

/**
 * Natural numeric-aware comparator for student Roll Numbers.
 * Purely numeric rolls sort numerically (3, 8, 25, 50, 100).
 * Alphanumeric rolls sort naturally without mutating stored values.
 */
export const compareRolls = (a, b) => {
  const rollA = normalizeRoll(typeof a === 'object' && a !== null ? (a.roll ?? a.rollNumber ?? a.roll_no) : a);
  const rollB = normalizeRoll(typeof b === 'object' && b !== null ? (b.roll ?? b.rollNumber ?? b.roll_no) : b);

  const numA = /^\d+$/.test(rollA) ? Number(rollA) : null;
  const numB = /^\d+$/.test(rollB) ? Number(rollB) : null;

  if (numA !== null && numB !== null) {
    if (numA !== numB) return numA - numB;
    return rollA.localeCompare(rollB);
  }
  if (numA !== null) return -1;
  if (numB !== null) return 1;

  return rollA.localeCompare(rollB, undefined, { numeric: true, sensitivity: 'base' });
};

/**
 * Returns a new array of students sorted by their saved Roll Number (does not mutate input or roll values).
 */
export const sortStudentsByRoll = (students = []) => {
  if (!Array.isArray(students)) return [];
  return [...students].sort((a, b) => {
    const cmp = compareRolls(a, b);
    if (cmp !== 0) return cmp;
    return String(a?.name || '').localeCompare(String(b?.name || ''));
  });
};
