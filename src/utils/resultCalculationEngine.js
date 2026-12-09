/**
 * resultCalculationEngine.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Configurable, profile-based, versioned Result Calculation Engine.
 *
 * Supports:
 *  - Profile A: standard_weighted  (Standard Weighted GPA)
 *  - Profile B: optional_bonus     (Optional Subject Bonus GPA)
 *  - Profile C: credit_based       (Credit-Based GPA)
 *
 * Designed to coexist with legacy calculation logic:
 * When optionalSubjectEnabled is false and no calculationProfile is attached,
 * callers continue using the existing calculation path unchanged.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { BANGLADESH_GRADE_SCALE } from './bangladeshGrading.js';

export const ENGINE_VERSION = '2.0.0';

export const DEFAULT_GRADE_SCALE = BANGLADESH_GRADE_SCALE.map((g) => ({
  label: g.grade,
  minPercentage: g.min,
  maxPercentage: g.max,
  gradePoint: g.gradePoint,
  isPass: g.grade !== 'F',
  remarks: g.remarks,
  color: g.color,
}));

export const DEFAULT_CALCULATION_PROFILES = {
  standard_weighted: {
    id: 'standard_weighted',
    name: 'Standard Weighted GPA',
    calculationType: 'standard_weighted',
    version: '1.0.0',
    description: 'Calculates GPA using grade points and configured subject weights.',
    includeOptionalInGpa: true,
    gpaCap: 5.0,
    decimalPrecision: 2,
    roundingMethod: 'round', // 'round' | 'floor' | 'ceil'
    compulsoryFailPolicy: 'fail_overall', // 'fail_overall' | 'allow_with_remark'
    optionalFailPolicy: 'no_effect', // 'no_effect' | 'fail_overall'
    missingResultPolicy: 'pending', // 'pending' | 'ignore' | 'zero'
    absentPolicy: 'fail', // 'fail' | 'zero' | 'exclude'
  },
  optional_bonus: {
    id: 'optional_bonus',
    name: 'Optional Subject Bonus GPA',
    calculationType: 'optional_bonus',
    version: '1.0.0',
    description: 'Computes Base GPA from compulsory subjects and adds eligible optional subject bonus above threshold.',
    bonusThreshold: 2.0,
    bonusMultiplier: 1.0,
    bonusDivisorMode: 'compulsory_count', // 'compulsory_count' | 'fixed_one' | 'custom'
    customBonusDivisor: 1,
    multipleOptionalMethod: 'highest', // 'highest' | 'sum' | 'average' | 'weighted'
    maxBonusSubjects: 1,
    gpaCap: 5.0,
    decimalPrecision: 2,
    roundingMethod: 'round',
    compulsoryFailPolicy: 'fail_overall',
    optionalFailPolicy: 'zero_bonus', // 'zero_bonus' | 'fail_overall'
    missingResultPolicy: 'pending',
    absentPolicy: 'fail',
  },
  credit_based: {
    id: 'credit_based',
    name: 'Credit-Based GPA',
    calculationType: 'credit_based',
    version: '1.0.0',
    description: 'Calculates GPA weighted by subject credit hours.',
    optionalCreditMode: 'included', // 'included' | 'excluded' | 'separate_weight'
    optionalSeparateWeight: 0.5,
    gpaCap: 4.0,
    decimalPrecision: 2,
    roundingMethod: 'round',
    compulsoryFailPolicy: 'fail_overall',
    optionalFailPolicy: 'no_effect',
    missingResultPolicy: 'pending',
    absentPolicy: 'fail',
  },
};

/**
 * Validates a grading scale for overlaps, gaps, and valid bounds.
 * @param {Array} scale
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateGradeScale(scale) {
  const errors = [];
  if (!Array.isArray(scale) || scale.length === 0) {
    return { valid: false, errors: ['Grade scale must contain at least one grade band.'] };
  }

  const sorted = [...scale]
    .map((item, idx) => ({
      idx,
      label: String(item?.label || item?.grade || '').trim(),
      min: Number(item?.minPercentage ?? item?.min),
      max: Number(item?.maxPercentage ?? item?.max),
      gp: Number(item?.gradePoint),
    }))
    .sort((a, b) => a.min - b.min);

  for (const row of sorted) {
    if (!row.label) errors.push(`Band #${row.idx + 1} is missing a grade label.`);
    if (!Number.isFinite(row.min) || !Number.isFinite(row.max)) {
      errors.push(`Grade "${row.label || row.idx + 1}" has invalid percentage bounds.`);
    } else if (row.min > row.max) {
      errors.push(`Grade "${row.label}" has min (${row.min}) > max (${row.max}).`);
    } else if (row.min < 0 || row.max > 100) {
      errors.push(`Grade "${row.label}" percentage must be between 0 and 100.`);
    }
    if (!Number.isFinite(row.gp) || row.gp < 0) {
      errors.push(`Grade "${row.label || row.idx + 1}" has an invalid grade point.`);
    }
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const curr = sorted[i];
    const next = sorted[i + 1];
    if (curr.max >= next.min) {
      errors.push(`Overlap detected between "${curr.label}" (${curr.min}-${curr.max}) and "${next.label}" (${next.min}-${next.max}).`);
    } else if (next.min - curr.max > 1) {
      errors.push(`Gap detected between "${curr.label}" (max ${curr.max}) and "${next.label}" (min ${next.min}).`);
    }
  }

  if (sorted.length > 0 && sorted[0].min > 0) {
    errors.push(`Lowest grade "${sorted[0].label}" should start at 0% (currently ${sorted[0].min}%).`);
  }
  if (sorted.length > 0 && sorted[sorted.length - 1].max < 100) {
    errors.push(`Highest grade "${sorted[sorted.length - 1].label}" should reach 100% (currently ${sorted[sorted.length - 1].max}%).`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Rounds a number according to precision and rounding method.
 */
export function applyRounding(value, precision = 2, method = 'round') {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  const factor = Math.pow(10, Math.max(0, Math.min(6, Number(precision) || 0)));
  if (method === 'floor') return Math.floor(num * factor + 1e-9) / factor;
  if (method === 'ceil') return Math.ceil(num * factor - 1e-9) / factor;
  return Math.round((num + Number.EPSILON) * factor) / factor;
}

/**
 * Normalizes a grade scale array to internal shape.
 */
export function normalizeGradeScale(scale) {
  if (!Array.isArray(scale) || scale.length === 0) return DEFAULT_GRADE_SCALE;
  return scale
    .map((item) => ({
      label: String(item.label ?? item.grade ?? '-').trim(),
      minPercentage: Number(item.minPercentage ?? item.min ?? 0),
      maxPercentage: Number(item.maxPercentage ?? item.max ?? 100),
      gradePoint: Number(item.gradePoint ?? 0),
      isPass: item.isPass !== undefined ? Boolean(item.isPass) : String(item.label ?? item.grade ?? '').toUpperCase() !== 'F',
      remarks: item.remarks || (String(item.label ?? item.grade ?? '').toUpperCase() === 'F' ? 'Fail' : 'Pass'),
      color: item.color || (String(item.label ?? item.grade ?? '').toUpperCase() === 'F' ? '#ef4444' : '#2563eb'),
    }))
    .sort((a, b) => b.minPercentage - a.minPercentage);
}

/**
 * Evaluates a single subject entry against subject config and grade scale.
 */
export function evaluateSubjectResult(subjectInput, gradeScale = DEFAULT_GRADE_SCALE, profile = DEFAULT_CALCULATION_PROFILES.optional_bonus) {
  const scale = normalizeGradeScale(gradeScale);
  const fullMarks = Number(subjectInput?.fullMarks ?? 100) || 100;
  const passMarks = Number(subjectInput?.passMarks ?? 33);
  const statusRaw = String(subjectInput?.resultStatus || subjectInput?.status || '').trim();
  const isAbsent = Boolean(subjectInput?.isAbsent) || statusRaw.toLowerCase() === 'absent';
  const isNA = statusRaw.toUpperCase() === 'N/A';
  const isPending = !isAbsent && !isNA && (
    statusRaw.toLowerCase() === 'pending' ||
    subjectInput?.marks === '' ||
    subjectInput?.marks === null ||
    subjectInput?.marks === undefined ||
    !Number.isFinite(Number(subjectInput?.marks))
  );

  if (isNA) {
    return {
      subject: subjectInput.subject,
      subjectType: subjectInput.subjectType || 'optional',
      applicable: false,
      resultStatus: 'N/A',
      marks: null,
      fullMarks,
      passMarks,
      percentage: null,
      grade: 'N/A',
      gradePoint: null,
      passed: null,
      credit: Number(subjectInput.credit ?? 1) || 1,
      weight: Number(subjectInput.weight ?? 1) || 1,
    };
  }

  if (isPending) {
    return {
      subject: subjectInput.subject,
      subjectType: subjectInput.subjectType || 'compulsory',
      applicable: true,
      resultStatus: 'Pending',
      marks: null,
      fullMarks,
      passMarks,
      percentage: null,
      grade: 'Pending',
      gradePoint: 0,
      passed: null,
      credit: Number(subjectInput.credit ?? 1) || 1,
      weight: Number(subjectInput.weight ?? 1) || 1,
    };
  }

  if (isAbsent) {
    const absentPolicy = profile?.absentPolicy || 'fail';
    const failBand = scale.find((b) => !b.isPass) || { label: 'F', gradePoint: 0, remarks: 'Fail', color: '#ef4444' };
    return {
      subject: subjectInput.subject,
      subjectType: subjectInput.subjectType || 'compulsory',
      applicable: true,
      resultStatus: 'Absent',
      marks: 0,
      fullMarks,
      passMarks,
      percentage: 0,
      grade: absentPolicy === 'exclude' ? 'ABS' : failBand.label,
      gradePoint: 0,
      passed: absentPolicy === 'exclude' ? null : false,
      isAbsent: true,
      credit: Number(subjectInput.credit ?? 1) || 1,
      weight: Number(subjectInput.weight ?? 1) || 1,
      remarks: 'Absent',
      color: '#ef4444',
    };
  }

  const marks = Math.max(0, Math.min(fullMarks, Number(subjectInput.marks)));
  const percentage = fullMarks > 0 ? Math.max(0, Math.min(100, (marks / fullMarks) * 100)) : 0;

  // Check component pass if CQ/MCQ provided
  const hasCqMcq = subjectInput.hasCqMcq && Number.isFinite(Number(subjectInput.cqMarks));
  let componentFail = false;
  if (hasCqMcq) {
    const cq = Number(subjectInput.cqMarks);
    const cqPass = Number(subjectInput.cqPass ?? 0);
    if (cq < cqPass) componentFail = true;
    if (subjectInput.hasMcq && Number.isFinite(Number(subjectInput.mcqMarks))) {
      const mcq = Number(subjectInput.mcqMarks);
      const mcqPass = Number(subjectInput.mcqPass ?? 0);
      if (mcq < mcqPass) componentFail = true;
    }
  }

  const belowPassMarks = Number.isFinite(passMarks) && marks < passMarks;
  const failBand = scale.find((b) => !b.isPass) || { label: 'F', gradePoint: 0, isPass: false, remarks: 'Fail', color: '#ef4444' };

  if (belowPassMarks || componentFail) {
    return {
      subject: subjectInput.subject,
      subjectType: subjectInput.subjectType || 'compulsory',
      applicable: true,
      resultStatus: subjectInput.verified ? 'Verified' : 'Entered',
      marks,
      cqMarks: subjectInput.cqMarks ?? null,
      mcqMarks: subjectInput.mcqMarks ?? null,
      fullMarks,
      passMarks,
      percentage: applyRounding(percentage, 1, 'round'),
      grade: failBand.label,
      gradePoint: failBand.gradePoint,
      passed: false,
      credit: Number(subjectInput.credit ?? 1) || 1,
      weight: Number(subjectInput.weight ?? 1) || 1,
      remarks: failBand.remarks || 'Fail',
      color: failBand.color || '#ef4444',
    };
  }

  // Match band (supports fractional percentage thresholds cleanly)
  let matched = scale.find((b) => percentage >= b.minPercentage && percentage <= b.maxPercentage);
  if (!matched) {
    // Fallback for fractional gap between integer bands (e.g., 79.5 between 79 and 80)
    matched = scale.find((b) => Math.floor(percentage) >= b.minPercentage && Math.floor(percentage) <= b.maxPercentage)
      || scale[scale.length - 1];
  }

  // If student passed passMarks but landed in fail band, bump to lowest passing grade
  if (matched && !matched.isPass) {
    const lowestPass = [...scale].reverse().find((b) => b.isPass);
    if (lowestPass) matched = lowestPass;
  }

  return {
    subject: subjectInput.subject,
    subjectType: subjectInput.subjectType || 'compulsory',
    applicable: true,
    resultStatus: subjectInput.verified ? 'Verified' : 'Entered',
    marks,
    cqMarks: subjectInput.cqMarks ?? null,
    mcqMarks: subjectInput.mcqMarks ?? null,
    fullMarks,
    passMarks,
    percentage: applyRounding(percentage, 1, 'round'),
    grade: matched.label,
    gradePoint: matched.gradePoint,
    passed: true,
    credit: Number(subjectInput.credit ?? 1) || 1,
    weight: Number(subjectInput.weight ?? 1) || 1,
    remarks: matched.remarks || 'Pass',
    color: matched.color || '#16a34a',
  };
}

/**
 * Calculates the complete result for a student given their subject entries,
 * calculation profile, and grading scale.
 *
 * @param {Object} params
 * @param {Array} params.subjects - Array of subject input objects (compulsory + applicable optional; N/A optional may also be passed)
 * @param {Object} params.profile - Calculation profile object
 * @param {Array} params.gradeScale - Grade scale array
 * @returns {Object} Full transparent calculation result
 */
export function calculateStudentResult({
  subjects = [],
  profile = DEFAULT_CALCULATION_PROFILES.optional_bonus,
  gradeScale = DEFAULT_GRADE_SCALE,
}) {
  const effectiveProfile = { ...DEFAULT_CALCULATION_PROFILES.optional_bonus, ...(profile || {}) };
  const scale = normalizeGradeScale(gradeScale);
  const precision = effectiveProfile.decimalPrecision ?? 2;
  const rounding = effectiveProfile.roundingMethod || 'round';
  const gpaCap = Number(effectiveProfile.gpaCap ?? 5.0);

  const evaluated = (subjects || []).map((s) => evaluateSubjectResult(s, scale, effectiveProfile));

  const applicableSubjects = evaluated.filter((s) => s.applicable && s.resultStatus !== 'N/A');
  const excludedSubjects = evaluated.filter((s) => !s.applicable || s.resultStatus === 'N/A');

  const compulsorySubjects = applicableSubjects.filter((s) => s.subjectType !== 'optional');
  const optionalSubjects = applicableSubjects.filter((s) => s.subjectType === 'optional');

  const pendingSubjects = applicableSubjects.filter((s) => s.resultStatus === 'Pending');
  const absentSubjects = applicableSubjects.filter((s) => s.resultStatus === 'Absent');

  const missingPolicy = effectiveProfile.missingResultPolicy || 'pending';
  if (pendingSubjects.length > 0 && missingPolicy === 'pending') {
    const enteredMarks = applicableSubjects
      .filter((s) => s.marks !== null)
      .reduce((sum, s) => sum + s.marks, 0);
    const maxMarks = applicableSubjects.reduce((sum, s) => sum + s.fullMarks, 0);
    return {
      status: 'Pending',
      isComplete: false,
      baseGpa: 0,
      optionalBonus: 0,
      finalGpa: 0,
      finalGrade: 'Pending',
      totalMarks: enteredMarks,
      maxMarks,
      percentage: maxMarks > 0 ? applyRounding((enteredMarks / maxMarks) * 100, 1, rounding) : 0,
      compulsorySubjects,
      optionalSubjects,
      includedSubjects: applicableSubjects,
      excludedSubjects,
      pendingSubjects,
      absentSubjects,
      calculationType: effectiveProfile.calculationType,
      profileId: effectiveProfile.id,
      profileVersion: effectiveProfile.version || '1.0.0',
      engineVersion: ENGINE_VERSION,
    };
  }

  // Filter out excluded absent subjects if absentPolicy === 'exclude'
  const activeCompulsory = compulsorySubjects.filter((s) => {
    if (s.resultStatus === 'Pending' && missingPolicy === 'ignore') return false;
    if (s.resultStatus === 'Absent' && effectiveProfile.absentPolicy === 'exclude') return false;
    return true;
  });

  const activeOptional = optionalSubjects.filter((s) => {
    if (s.resultStatus === 'Pending' && missingPolicy === 'ignore') return false;
    if (s.resultStatus === 'Absent' && effectiveProfile.absentPolicy === 'exclude') return false;
    return true;
  });

  const compulsoryFail = activeCompulsory.some((s) => s.passed === false);
  const optionalFail = activeOptional.some((s) => s.passed === false);

  let baseGpa = 0;
  let optionalBonus = 0;
  let finalGpa = 0;

  if (effectiveProfile.calculationType === 'standard_weighted') {
    const pool = effectiveProfile.includeOptionalInGpa
      ? [...activeCompulsory, ...activeOptional]
      : activeCompulsory;
    const totalWeight = pool.reduce((sum, s) => sum + (Number(s.weight) || 1), 0);
    const weightedSum = pool.reduce((sum, s) => sum + s.gradePoint * (Number(s.weight) || 1), 0);
    baseGpa = totalWeight > 0 ? weightedSum / totalWeight : 0;
    finalGpa = Math.min(gpaCap, baseGpa);
  } else if (effectiveProfile.calculationType === 'credit_based') {
    const mode = effectiveProfile.optionalCreditMode || 'included';
    let pool = [...activeCompulsory];
    if (mode === 'included') {
      pool = [...activeCompulsory, ...activeOptional];
    } else if (mode === 'separate_weight') {
      const optW = Number(effectiveProfile.optionalSeparateWeight ?? 0.5);
      pool = [
        ...activeCompulsory,
        ...activeOptional.map((s) => ({ ...s, credit: (Number(s.credit) || 1) * optW })),
      ];
    }
    const totalCredits = pool.reduce((sum, s) => sum + (Number(s.credit) || 1), 0);
    const creditSum = pool.reduce((sum, s) => sum + s.gradePoint * (Number(s.credit) || 1), 0);
    baseGpa = totalCredits > 0 ? creditSum / totalCredits : 0;
    finalGpa = Math.min(gpaCap, baseGpa);
  } else {
    // PROFILE B: optional_bonus (default)
    const totalWeight = activeCompulsory.reduce((sum, s) => sum + (Number(s.weight) || 1), 0);
    const weightedSum = activeCompulsory.reduce((sum, s) => sum + s.gradePoint * (Number(s.weight) || 1), 0);
    baseGpa = totalWeight > 0 ? weightedSum / totalWeight : 0;

    const threshold = Number(effectiveProfile.bonusThreshold ?? 2.0);
    const multiplier = Number(effectiveProfile.bonusMultiplier ?? 1.0);
    const eligibleBonuses = activeOptional
      .filter((s) => s.passed !== false || effectiveProfile.optionalFailPolicy === 'allow_bonus')
      .map((s) => ({
        bonus: Math.max(0, s.gradePoint - threshold) * multiplier,
        weight: Number(s.weight) || 1,
      }));

    let rawBonus = 0;
    if (eligibleBonuses.length > 0) {
      const method = effectiveProfile.multipleOptionalMethod || 'highest';
      if (method === 'sum') {
        rawBonus = eligibleBonuses.reduce((sum, b) => sum + b.bonus, 0);
      } else if (method === 'average') {
        rawBonus = eligibleBonuses.reduce((sum, b) => sum + b.bonus, 0) / eligibleBonuses.length;
      } else if (method === 'weighted') {
        const wSum = eligibleBonuses.reduce((sum, b) => sum + b.weight, 0);
        rawBonus = wSum > 0 ? eligibleBonuses.reduce((sum, b) => sum + b.bonus * b.weight, 0) / wSum : 0;
      } else {
        // 'highest'
        rawBonus = Math.max(...eligibleBonuses.map((b) => b.bonus));
      }
    }

    const divisorMode = effectiveProfile.bonusDivisorMode || 'compulsory_count';
    const divisor = divisorMode === 'fixed_one'
      ? 1
      : divisorMode === 'custom'
        ? Math.max(1, Number(effectiveProfile.customBonusDivisor) || 1)
        : Math.max(1, activeCompulsory.length);

    optionalBonus = rawBonus / divisor;
    finalGpa = Math.min(gpaCap, baseGpa + optionalBonus);
  }

  // Pass / Fail policy enforcement
  const failedByCompulsory = compulsoryFail && effectiveProfile.compulsoryFailPolicy !== 'allow_with_remark';
  const failedByOptional = optionalFail && effectiveProfile.optionalFailPolicy === 'fail_overall';
  const overallFailed = failedByCompulsory || failedByOptional;

  if (overallFailed) {
    finalGpa = 0;
  }

  const roundedBaseGpa = applyRounding(Math.min(gpaCap, baseGpa), precision, rounding);
  const roundedBonus = applyRounding(optionalBonus, precision, rounding);
  const roundedFinalGpa = overallFailed ? 0 : applyRounding(finalGpa, precision, rounding);

  const totalMarks = [...activeCompulsory, ...activeOptional].reduce((sum, s) => sum + (Number(s.marks) || 0), 0);
  const maxMarks = [...activeCompulsory, ...activeOptional].reduce((sum, s) => sum + (Number(s.fullMarks) || 0), 0);
  const percentage = maxMarks > 0 ? applyRounding((totalMarks / maxMarks) * 100, 1, rounding) : 0;

  // Determine final letter grade from GPA or percentage
  let finalGrade = 'F';
  if (!overallFailed) {
    const matchedByGp = [...scale]
      .filter((b) => b.isPass)
      .sort((a, b) => b.gradePoint - a.gradePoint)
      .find((b) => roundedFinalGpa >= b.gradePoint);
    finalGrade = matchedByGp ? matchedByGp.label : (scale.find((b) => b.isPass)?.label || 'D');
  }

  return {
    status: overallFailed ? 'Fail' : 'Pass',
    isComplete: true,
    baseGpa: roundedBaseGpa,
    optionalBonus: roundedBonus,
    finalGpa: roundedFinalGpa,
    finalGrade,
    totalMarks,
    maxMarks,
    percentage,
    compulsorySubjects,
    optionalSubjects,
    includedSubjects: [...activeCompulsory, ...activeOptional],
    excludedSubjects,
    pendingSubjects,
    absentSubjects,
    compulsoryFail,
    optionalFail,
    calculationType: effectiveProfile.calculationType,
    profileId: effectiveProfile.id,
    profileName: effectiveProfile.name,
    profileVersion: effectiveProfile.version || '1.0.0',
    engineVersion: ENGINE_VERSION,
  };
}
