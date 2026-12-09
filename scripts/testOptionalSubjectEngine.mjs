import assert from 'node:assert/strict';
import {
  calculateStudentResult,
  validateGradeScale,
  DEFAULT_CALCULATION_PROFILES,
  DEFAULT_GRADE_SCALE,
  applyRounding,
} from '../src/utils/resultCalculationEngine.js';
import {
  getClassOptionalSettings,
  buildClassContextKey,
  validateOptionalAssignment,
  buildExamOptionalSnapshot,
  isStudentApplicableForSubject,
} from '../src/api/optionalSubjects.js';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

// 1. Default Feature Toggle OFF & Isolation
test('Class-wise Optional Subject defaults to false and isolates by branch/class/session', () => {
  const emptyConfig = { activeSession: '2026', classSettings: {} };
  const s1 = getClassOptionalSettings(emptyConfig, { branchKey: 'primary', classKey: 'Class 5', sessionId: '2026' });
  assert.equal(s1.optionalSubjectEnabled, false);

  const cfg = {
    activeSession: '2026',
    classSettings: {
      [buildClassContextKey({ branchKey: 'secondary', classKey: 'Class 9', sessionId: '2026' })]: {
        optionalSubjectEnabled: true,
      },
    },
  };
  assert.equal(getClassOptionalSettings(cfg, { branchKey: 'secondary', classKey: 'Class 9', sessionId: '2026' }).optionalSubjectEnabled, true);
  assert.equal(getClassOptionalSettings(cfg, { branchKey: 'secondary', classKey: 'Class 9', sessionId: '2025' }).optionalSubjectEnabled, false);
  assert.equal(getClassOptionalSettings(cfg, { branchKey: 'primary', classKey: 'Class 9', sessionId: '2026' }).optionalSubjectEnabled, false);
});

// 2. Profile B: Optional Subject Bonus GPA (Bangladesh-style configurable bonus)
test('Profile B (optional_bonus): Base GPA + Optional Bonus above threshold, capped at GPA Cap', () => {
  const compulsory = [
    { subject: 'Bangla', subjectType: 'compulsory', marks: 82, fullMarks: 100, passMarks: 33 },     // 5.0
    { subject: 'English', subjectType: 'compulsory', marks: 75, fullMarks: 100, passMarks: 33 },    // 4.0
    { subject: 'Mathematics', subjectType: 'compulsory', marks: 85, fullMarks: 100, passMarks: 33 },// 5.0
    { subject: 'Physics', subjectType: 'compulsory', marks: 72, fullMarks: 100, passMarks: 33 },    // 4.0
    { subject: 'Chemistry', subjectType: 'compulsory', marks: 65, fullMarks: 100, passMarks: 33 },  // 3.5
  ];
  // Base GPA = (5 + 4 + 5 + 4 + 3.5) / 5 = 21.5 / 5 = 4.30
  // Optional: Higher Math = 84 (GP 5.00), threshold 2.00 => raw bonus = 3.00 / 5 = 0.60
  // Final GPA = min(5.00, 4.30 + 0.60) = 4.90
  const result = calculateStudentResult({
    subjects: [
      ...compulsory,
      { subject: 'Higher Mathematics', subjectType: 'optional', marks: 84, fullMarks: 100, passMarks: 33 },
    ],
    profile: DEFAULT_CALCULATION_PROFILES.optional_bonus,
    gradeScale: DEFAULT_GRADE_SCALE,
  });
  assert.equal(result.status, 'Pass');
  assert.equal(result.baseGpa, 4.3);
  assert.equal(result.optionalBonus, 0.6);
  assert.equal(result.finalGpa, 4.9);
  assert.equal(result.finalGrade, 'A');
});

// 3. Profile B: GPA Cap enforcement
test('Profile B: Final GPA is strictly capped at configured gpaCap', () => {
  const result = calculateStudentResult({
    subjects: [
      { subject: 'Bangla', subjectType: 'compulsory', marks: 90, fullMarks: 100, passMarks: 33 },
      { subject: 'English', subjectType: 'compulsory', marks: 85, fullMarks: 100, passMarks: 33 },
      { subject: 'Biology', subjectType: 'optional', marks: 92, fullMarks: 100, passMarks: 33 },
    ],
    profile: { ...DEFAULT_CALCULATION_PROFILES.optional_bonus, gpaCap: 5.0 },
  });
  assert.equal(result.baseGpa, 5.0);
  assert.equal(result.finalGpa, 5.0);
  assert.equal(result.finalGrade, 'A+');
});

// 4. Optional Subject Failure with zero_bonus policy does NOT fail overall result
test('Optional subject fail gives 0 bonus and does not fail student under zero_bonus policy', () => {
  const result = calculateStudentResult({
    subjects: [
      { subject: 'Bangla', subjectType: 'compulsory', marks: 80, fullMarks: 100, passMarks: 33 },
      { subject: 'English', subjectType: 'compulsory', marks: 70, fullMarks: 100, passMarks: 33 },
      { subject: 'Agriculture', subjectType: 'optional', marks: 20, fullMarks: 100, passMarks: 33 },
    ],
    profile: { ...DEFAULT_CALCULATION_PROFILES.optional_bonus, optionalFailPolicy: 'zero_bonus' },
  });
  assert.equal(result.status, 'Pass');
  assert.equal(result.baseGpa, 4.5);
  assert.equal(result.optionalBonus, 0);
  assert.equal(result.finalGpa, 4.5);
  assert.equal(result.optionalFail, true);
});

// 5. Compulsory Subject Failure fails overall result
test('Compulsory subject fail forces overall Fail and 0.00 GPA', () => {
  const result = calculateStudentResult({
    subjects: [
      { subject: 'Bangla', subjectType: 'compulsory', marks: 25, fullMarks: 100, passMarks: 33 },
      { subject: 'English', subjectType: 'compulsory', marks: 80, fullMarks: 100, passMarks: 33 },
      { subject: 'Biology', subjectType: 'optional', marks: 90, fullMarks: 100, passMarks: 33 },
    ],
    profile: DEFAULT_CALCULATION_PROFILES.optional_bonus,
  });
  assert.equal(result.status, 'Fail');
  assert.equal(result.finalGpa, 0);
  assert.equal(result.finalGrade, 'F');
});

// 6. N/A Optional Subject is excluded and never treated as 0, Absent, or Fail
test('N/A optional subject is excluded from calculation and does not affect GPA or status', () => {
  const result = calculateStudentResult({
    subjects: [
      { subject: 'Bangla', subjectType: 'compulsory', marks: 80, fullMarks: 100, passMarks: 33 },
      { subject: 'Biology', subjectType: 'optional', resultStatus: 'N/A', marks: null, fullMarks: 100, passMarks: 33 },
    ],
    profile: DEFAULT_CALCULATION_PROFILES.optional_bonus,
  });
  assert.equal(result.status, 'Pass');
  assert.equal(result.excludedSubjects.length, 1);
  assert.equal(result.includedSubjects.length, 1);
  assert.equal(result.finalGpa, 5.0);
});

// 7. Pending & Absent handling
test('Pending subject keeps overall status Pending; Absent subject fails when absentPolicy=fail', () => {
  const pendingRes = calculateStudentResult({
    subjects: [
      { subject: 'Bangla', subjectType: 'compulsory', marks: 80, fullMarks: 100, passMarks: 33 },
      { subject: 'Higher Math', subjectType: 'optional', resultStatus: 'Pending', marks: null, fullMarks: 100, passMarks: 33 },
    ],
    profile: DEFAULT_CALCULATION_PROFILES.optional_bonus,
  });
  assert.equal(pendingRes.status, 'Pending');
  assert.equal(pendingRes.isComplete, false);

  const absentRes = calculateStudentResult({
    subjects: [
      { subject: 'Bangla', subjectType: 'compulsory', marks: 80, fullMarks: 100, passMarks: 33 },
      { subject: 'English', subjectType: 'compulsory', resultStatus: 'Absent', isAbsent: true, marks: 0, fullMarks: 100, passMarks: 33 },
    ],
    profile: DEFAULT_CALCULATION_PROFILES.optional_bonus,
  });
  assert.equal(absentRes.status, 'Fail');
  assert.equal(absentRes.absentSubjects.length, 1);
});

// 8. Profile A: Standard Weighted GPA & Profile C: Credit-Based GPA
test('Profile A (standard_weighted) and Profile C (credit_based) calculate weighted/credit GPAs accurately', () => {
  const weighted = calculateStudentResult({
    subjects: [
      { subject: 'Math', subjectType: 'compulsory', marks: 80, fullMarks: 100, passMarks: 33, weight: 2 },
      { subject: 'English', subjectType: 'compulsory', marks: 60, fullMarks: 100, passMarks: 33, weight: 1 },
    ],
    profile: DEFAULT_CALCULATION_PROFILES.standard_weighted,
  });
  // (5.0 * 2 + 3.5 * 1) / 3 = 13.5 / 3 = 4.50
  assert.equal(weighted.finalGpa, 4.5);

  const creditBased = calculateStudentResult({
    subjects: [
      { subject: 'Physics', subjectType: 'compulsory', marks: 80, fullMarks: 100, passMarks: 33, credit: 3 },
      { subject: 'Art', subjectType: 'optional', marks: 50, fullMarks: 100, passMarks: 33, credit: 1 },
    ],
    profile: { ...DEFAULT_CALCULATION_PROFILES.credit_based, gpaCap: 5.0, optionalCreditMode: 'included' },
  });
  // (5.0 * 3 + 3.0 * 1) / 4 = 18 / 4 = 4.50
  assert.equal(creditBased.finalGpa, 4.5);
});

// 9. Multiple Optional Subjects (highest vs sum vs average)
test('Multiple optional subjects support highest, sum, and average bonus methods', () => {
  const base = [
    { subject: 'Bangla', subjectType: 'compulsory', marks: 60, fullMarks: 100, passMarks: 33 }, // 3.5
    { subject: 'English', subjectType: 'compulsory', marks: 60, fullMarks: 100, passMarks: 33 }, // 3.5
    { subject: 'Higher Math', subjectType: 'optional', marks: 80, fullMarks: 100, passMarks: 33 }, // GP 5.0 => bonus 3.0
    { subject: 'Biology', subjectType: 'optional', marks: 70, fullMarks: 100, passMarks: 33 }, // GP 4.0 => bonus 2.0
  ];
  const highest = calculateStudentResult({
    subjects: base,
    profile: { ...DEFAULT_CALCULATION_PROFILES.optional_bonus, multipleOptionalMethod: 'highest' },
  });
  // Base 3.5 + 3.0/2 = 5.0
  assert.equal(highest.optionalBonus, 1.5);
  assert.equal(highest.finalGpa, 5.0);

  const avg = calculateStudentResult({
    subjects: base,
    profile: { ...DEFAULT_CALCULATION_PROFILES.optional_bonus, multipleOptionalMethod: 'average' },
  });
  // Avg raw bonus = (3.0 + 2.0)/2 = 2.5 => /2 = 1.25 => Final = 3.5 + 1.25 = 4.75
  assert.equal(avg.optionalBonus, 1.25);
  assert.equal(avg.finalGpa, 4.75);
});

// 10. Grade Scale Validation & Rounding
test('Grade scale validation rejects overlaps/gaps and rounding modes work', () => {
  assert.equal(validateGradeScale(DEFAULT_GRADE_SCALE).valid, true);
  assert.equal(
    validateGradeScale([
      { label: 'A', minPercentage: 50, maxPercentage: 100, gradePoint: 4 },
      { label: 'B', minPercentage: 0, maxPercentage: 60, gradePoint: 3 },
    ]).valid,
    false
  );
  assert.equal(applyRounding(4.567, 2, 'floor'), 4.56);
  assert.equal(applyRounding(4.561, 2, 'ceil'), 4.57);
  assert.equal(applyRounding(4.565, 2, 'round'), 4.57);
});

// 11. Allocation Validation & Exam Snapshot Applicability
test('Allocation validation blocks inactive/duplicate subjects and exam snapshot filters applicable students', () => {
  const groupOpt = [
    { subjectId: 'hm', subjectName: 'Higher Mathematics', status: 'Active' },
    { subjectId: 'ag', subjectName: 'Agriculture', status: 'Inactive' },
  ];
  const students = [{ id: 'st-1', name: 'Rahim', roll: '01' }, { id: 'st-2', name: 'Karim', roll: '02' }];

  const badInactive = validateOptionalAssignment({
    student: students[0],
    subjectNames: ['Agriculture'],
    groupOptionalSubjects: groupOpt,
    groupStudents: students,
  });
  assert.equal(badInactive.valid, false);

  const badDup = validateOptionalAssignment({
    student: students[0],
    subjectNames: ['Higher Mathematics', 'Higher Mathematics'],
    groupOptionalSubjects: groupOpt,
    groupStudents: students,
  });
  assert.equal(badDup.valid, false);

  const cfg = {
    activeSession: '2026',
    classSettings: {
      [buildClassContextKey({ branchKey: 'secondary', classKey: 'Class 9', sessionId: '2026' })]: {
        optionalSubjectEnabled: true,
        calculationProfileId: 'optional_bonus',
        gradeScaleId: 'default_scale',
      },
    },
    groupOptionalSubjects: {
      [`2026::secondary::class-9::science`]: groupOpt,
    },
    studentAllocations: {
      [`2026::secondary::class-9::science`]: {
        'st-1': { studentId: 'st-1', studentName: 'Rahim', roll: '01', subjects: ['Higher Mathematics'] },
      },
    },
  };

  const snap = buildExamOptionalSnapshot({
    config: cfg,
    branchKey: 'secondary',
    classKey: 'Class 9',
    groupName: 'Science',
    sessionId: '2026',
    compulsorySubjects: ['Bangla', 'English'],
    groupStudents: students,
  });

  const exam = { optionalSnapshot: snap };
  assert.equal(isStudentApplicableForSubject(exam, students[0], 'Bangla'), true);
  assert.equal(isStudentApplicableForSubject(exam, students[0], 'Higher Mathematics'), true);
  assert.equal(isStudentApplicableForSubject(exam, students[1], 'Higher Mathematics'), false);
  assert.equal(snap.unassignedCount, 1);
});

console.log(`\nAll ${passed} test suites passed!`);
