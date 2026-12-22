/**
 * testExamResultsReliability.mjs
 * Regression tests for intermittent exam results display, race conditions,
 * error handling, participant recovery, and Bengali group isolation.
 */
import assert from 'node:assert/strict';
import {
  EXAM_SCOPES,
  buildExamDocument,
  computeExamStatistics,
  doesResultMatchExamScope,
  resolveScopedExamStudents,
  selectEligibleParticipantsForExam,
} from '../src/utils/examScope.js';

const passedTests = [];
function test(name, fn) {
  fn();
  passedTests.push(name);
  console.log(`PASS: ${name}`);
}

const classNine = {
  classId: 'class-nine',
  className: 'Nine',
  branchId: 'secondary',
  groups: [
    { groupId: 'grp-science', groupName: 'বিজ্ঞান' },
    { groupId: 'grp-humanities', groupName: 'মানবিক' },
    { groupId: 'grp-business', groupName: 'ব্যবসায় শিক্ষা' },
  ],
  groupSubjects: {
    'বিজ্ঞান': ['বাংলা', 'ইংরেজি', 'পদার্থবিজ্ঞান'],
    'মানবিক': ['বাংলা', 'ইংরেজি', 'ইতিহাস'],
    'ব্যবসায় শিক্ষা': ['বাংলা', 'ইংরেজি', 'হিসাববিজ্ঞান'],
  },
  students: [
    { studentId: 'hum-1', roll: '1', name: 'রহিম', className: 'Nine', classId: 'class-nine', group: 'মানবিক', groupId: 'grp-humanities', status: 'active' },
    { studentId: 'hum-2', roll: '2', name: 'করিম', className: 'Nine', classId: 'class-nine', group: 'মানবিক', groupId: 'grp-humanities', status: 'active' },
    { studentId: 'hum-3', roll: '3', name: 'সালমা', className: 'Nine', classId: 'class-nine', group: 'মানবিক', groupId: 'grp-humanities', status: 'active' },
    { studentId: 'sci-1', roll: '1', name: 'তানভীর', className: 'Nine', classId: 'class-nine', group: 'বিজ্ঞান', groupId: 'grp-science', status: 'active' },
    { studentId: 'bus-1', roll: '1', name: 'নাদিয়া', className: 'Nine', classId: 'class-nine', group: 'ব্যবসায় শিক্ষা', groupId: 'grp-business', status: 'active' },
  ],
};

// Test 1: Bengali Humanities exam ("বার্ষিক পরীক্ষা (মানবিক)") with missing/interrupted examParticipants docs
test('TEST 1: Exam with participantsInitialized=true and missing participant docs still recovers scoped students & saved results', () => {
  const exam = buildExamDocument({
    examName: 'বার্ষিক পরীক্ষা (মানবিক)',
    branchId: 'secondary',
    classObj: classNine,
    targetClass: 'Nine',
    examScope: EXAM_SCOPES.GROUP,
    groupInput: 'মানবিক',
    explicitGroupId: 'grp-humanities',
    subjectRules: {
      'বাংলা': { totalMarks: 100, passMarks: 33 },
      'ইতিহাস': { totalMarks: 100, passMarks: 33 },
    },
    participantCount: 3,
    participantsInitialized: true,
    schoolId: 'SCHOOL_TEST',
  });

  const savedResults = [
    { id: 'r1', examId: exam.examId, studentId: 'hum-1', roll: '1', name: 'রহিম', class: 'Nine', classId: 'class-nine', group: 'মানবিক', groupId: 'grp-humanities', subject: 'বাংলা', marks: 78, schoolId: 'SCHOOL_TEST' },
    { id: 'r2', examId: exam.examId, studentId: 'hum-2', roll: '2', name: 'করিম', class: 'Nine', classId: 'class-nine', group: 'মানবিক', groupId: 'grp-humanities', subject: 'বাংলা', marks: 64, schoolId: 'SCHOOL_TEST' },
    // Stray Science result must NOT leak into Humanities exam
    { id: 'r3', examId: exam.examId, studentId: 'sci-1', roll: '1', name: 'তানভীর', class: 'Nine', classId: 'class-nine', group: 'বিজ্ঞান', groupId: 'grp-science', subject: 'বাংলা', marks: 91, schoolId: 'SCHOOL_TEST' },
  ];

  // Simulate participants arriving empty while results already exist
  const res = resolveScopedExamStudents({
    exam,
    classes: [classNine],
    participants: [],
    examResults: savedResults,
    schoolId: 'SCHOOL_TEST',
  });

  assert.equal(res.students.length, 3, 'Should recover all 3 Humanities students instead of 0');
  assert.ok(res.students.every((s) => s.group === 'মানবিক' && s.groupId === 'grp-humanities'));
  assert.ok(!res.students.some((s) => s.studentId === 'sci-1'), 'Science student must not leak');
  assert.ok(!res.students.some((s) => s.studentId === 'bus-1'), 'Business student must not leak');

  const participantIds = new Set(res.students.map((s) => s.studentId.toLowerCase()));
  const matched = savedResults.filter((r) => doesResultMatchExamScope(r, res.scope, participantIds, 'SCHOOL_TEST'));
  assert.equal(matched.length, 2);
});

// Test 2: Explicitly initialized exam with 0 participants and 0 results stays empty
test('TEST 2: Exam explicitly initialized with participantCount=0 and 0 results stays genuinely empty', () => {
  const emptyExam = buildExamDocument({
    examName: 'খালি পরীক্ষা',
    branchId: 'secondary',
    classObj: classNine,
    targetClass: 'Nine',
    examScope: EXAM_SCOPES.GROUP,
    groupInput: 'মানবিক',
    explicitGroupId: 'grp-humanities',
    participantCount: 0,
    participantsInitialized: true,
    schoolId: 'SCHOOL_TEST',
  });

  const res = resolveScopedExamStudents({
    exam: emptyExam,
    classes: [classNine],
    participants: [],
    examResults: [],
    schoolId: 'SCHOOL_TEST',
  });

  assert.equal(res.students.length, 0);
  const stats = computeExamStatistics([]);
  assert.equal(stats.examParticipants, 0);
  assert.equal(stats.resultsEntered, 0);
});

// Test 3: Participant examId slug/casing match and group slug match
test('TEST 3: Participants with slugified Bengali groupId/examId still resolve cleanly', () => {
  const exam = buildExamDocument({
    examName: 'বার্ষিক পরীক্ষা (মানবিক)',
    branchId: 'secondary',
    classObj: classNine,
    targetClass: 'Nine',
    examScope: EXAM_SCOPES.GROUP,
    groupInput: 'মানবিক',
    explicitGroupId: 'grp-humanities',
    participantCount: 3,
    participantsInitialized: true,
    schoolId: 'SCHOOL_TEST',
  });

  const participants = selectEligibleParticipantsForExam({ exam, classObj: classNine, schoolId: 'SCHOOL_TEST' }).map((p) => ({
    ...p,
    examId: exam.examId.toUpperCase(),
    groupId: 'মানবিক',
    groupName: 'মানবিক',
  }));

  const res = resolveScopedExamStudents({
    exam,
    classes: [classNine],
    participants,
    examResults: [],
    schoolId: 'SCHOOL_TEST',
  });

  assert.equal(res.participantsSource, 'examParticipants');
  assert.equal(res.students.length, 3);
});

console.log(`\nAll ${passedTests.length} exam results reliability regression tests passed!`);
