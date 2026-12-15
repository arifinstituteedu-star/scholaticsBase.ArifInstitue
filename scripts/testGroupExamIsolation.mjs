import assert from 'node:assert/strict';
import {
  EXAM_SCOPES,
  PARTICIPANT_STATUS,
  buildExamDocument,
  computeExamStatistics,
  diffExamParticipants,
  doesResultMatchExamScope,
  resolveExamScope,
  resolveScopedExamStudents,
  selectEligibleParticipantsForExam,
  validateResultWriteScope,
} from '../src/utils/examScope.js';
import {
  buildExamOptionalSnapshot,
  isStudentApplicableForSubject,
  buildClassContextKey,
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

// Build realistic Class Nine fixture:
// Science: 52 students, Humanities: 27 students, Business Studies: 20 students (Total: 99 active)
// Plus 1 inactive Science student and 1 deleted Humanities student to test filtering!
function buildClassNineFixture() {
  const students = [];
  for (let i = 1; i <= 52; i++) {
    students.push({
      id: `std-sci-${i}`,
      name: `Science Student ${i}`,
      roll: String(i).padStart(2, '0'),
      group: 'Science',
      groupId: 'grp-science',
      className: 'Class Nine',
      classId: 'class-nine',
      schoolId: 'SCHOOL_99',
      status: 'Active',
    });
  }
  for (let i = 1; i <= 27; i++) {
    students.push({
      id: `std-hum-${i}`,
      name: `Humanities Student ${i}`,
      roll: String(52 + i).padStart(2, '0'),
      group: 'Humanities',
      groupId: 'grp-humanities',
      className: 'Class Nine',
      classId: 'class-nine',
      schoolId: 'SCHOOL_99',
      status: 'Active',
    });
  }
  for (let i = 1; i <= 20; i++) {
    students.push({
      id: `std-bus-${i}`,
      name: `Business Student ${i}`,
      roll: String(79 + i).padStart(2, '0'),
      group: 'Business Studies',
      groupId: 'grp-business',
      className: 'Class Nine',
      classId: 'class-nine',
      schoolId: 'SCHOOL_99',
      status: 'Active',
    });
  }
  // Inactive and deleted students that must NEVER be enrolled
  students.push({
    id: 'std-sci-inactive',
    name: 'Inactive Science Student',
    roll: '100',
    group: 'Science',
    groupId: 'grp-science',
    className: 'Class Nine',
    classId: 'class-nine',
    schoolId: 'SCHOOL_99',
    status: 'Inactive',
  });
  students.push({
    id: 'std-hum-deleted',
    name: 'Deleted Humanities Student',
    roll: '101',
    group: 'Humanities',
    groupId: 'grp-humanities',
    className: 'Class Nine',
    classId: 'class-nine',
    schoolId: 'SCHOOL_99',
    isDeleted: true,
  });

  const classNine = {
    classId: 'class-nine',
    className: 'Class Nine',
    classNum: 9,
    branchId: 'secondary',
    branchKey: 'secondary',
    schoolId: 'SCHOOL_99',
    groups: [
      { id: 'grp-science', name: 'Science' },
      { id: 'grp-humanities', name: 'Humanities' },
      { id: 'grp-business', name: 'Business Studies' },
    ],
    groupSubjects: {
      Science: ['Bangla', 'English', 'Mathematics', 'Physics', 'Chemistry'],
      Humanities: ['Bangla', 'English', 'History', 'Geography', 'Civics'],
      'Business Studies': ['Bangla', 'English', 'Accounting', 'Finance', 'Management'],
    },
    students,
  };

  return [classNine];
}

const classes = buildClassNineFixture();
const classNine = classes[0];

// TEST 1: Create Annual Examination for Science Group -> exactly 52 participants
test('TEST 1: Creating Science Group exam enrolls exactly 52 active Science participants (not 99)', () => {
  const exam = buildExamDocument({
    examName: 'Annual Examination',
    branchId: 'secondary',
    classObj: classNine,
    targetClass: 'Class Nine',
    examScope: EXAM_SCOPES.GROUP,
    groupInput: 'Science',
    explicitGroupId: 'grp-science',
    subjectRules: {
      Physics: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
      Chemistry: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
    },
    schoolId: 'SCHOOL_99',
    actorName: 'Admin',
  });

  assert.equal(exam.examScope, EXAM_SCOPES.GROUP);
  assert.equal(exam.groupId, 'grp-science');
  assert.equal(exam.classId, 'class-nine');
  assert.equal(exam.branchId, 'secondary');
  assert.equal(exam.schoolId, 'SCHOOL_99');

  const participants = selectEligibleParticipantsForExam({ exam, classObj: classNine, schoolId: 'SCHOOL_99' });
  assert.equal(participants.length, 52);
  assert.ok(participants.every((p) => p.groupId === 'grp-science'));
  assert.ok(!participants.some((p) => p.studentId === 'std-sci-inactive'));
  assert.ok(!participants.some((p) => p.studentId === 'std-hum-1'));
  assert.ok(!participants.some((p) => p.studentId === 'std-bus-1'));
});

// TEST 2 & 3: Open Science Exam Results -> Only 52 Science students & stats denominator = 52
test('TEST 2 & 3: Science exam results & statistics show 52 participants (not 99)', () => {
  const exam = buildExamDocument({
    examName: 'Annual Examination',
    branchId: 'secondary',
    classObj: classNine,
    targetClass: 'Class Nine',
    examScope: EXAM_SCOPES.GROUP,
    groupInput: 'Science',
    explicitGroupId: 'grp-science',
    subjectRules: {
      Physics: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
    },
    schoolId: 'SCHOOL_99',
  });
  const participants = selectEligibleParticipantsForExam({ exam, classObj: classNine, schoolId: 'SCHOOL_99' });
  exam.participantCount = participants.length;
  exam.participantsInitialized = true;

  // Inject stray results from Humanities and Business Studies to verify strict isolation
  const strayResults = [
    { examId: exam.examId, studentId: 'std-hum-1', class: 'Class Nine', group: 'Humanities', groupId: 'grp-humanities', subject: 'Physics', marks: 88, schoolId: 'SCHOOL_99' },
    { examId: exam.examId, studentId: 'std-bus-1', class: 'Class Nine', group: 'Business Studies', groupId: 'grp-business', subject: 'Physics', marks: 75, schoolId: 'SCHOOL_99' },
  ];

  const resolution = resolveScopedExamStudents({
    exam,
    classes,
    participants,
    examResults: strayResults,
    schoolId: 'SCHOOL_99',
  });

  assert.equal(resolution.students.length, 52);
  assert.ok(resolution.students.every((s) => s.group === 'Science' && s.groupId === 'grp-science'));

  // No stray result matches
  const participantIds = new Set(participants.map((p) => p.studentId.toLowerCase()));
  const matchedResults = strayResults.filter((r) => doesResultMatchExamScope(r, resolution.scope, participantIds, 'SCHOOL_99'));
  assert.equal(matchedResults.length, 0);

  // Statistics on 52 participants with 0 entered
  const evalList = resolution.students.map((s) => ({ ...s, subjects: [], isComplete: false, status: 'Pending' }));
  const stats = computeExamStatistics(evalList);
  assert.equal(stats.examParticipants, 52);
  assert.equal(stats.passed, 0);
  assert.equal(stats.failed, 0);
  assert.equal(stats.pending, 52);
  assert.equal(stats.resultsEntered, 0);
});

// TEST 4 & 5: Searching for Humanities or Business Studies student in Science exam yields 0
test('TEST 4 & 5: Search within Science exam never returns Humanities or Business Studies students', () => {
  const exam = buildExamDocument({
    examName: 'Annual Examination',
    branchId: 'secondary',
    classObj: classNine,
    targetClass: 'Class Nine',
    examScope: EXAM_SCOPES.GROUP,
    groupInput: 'Science',
    explicitGroupId: 'grp-science',
    subjectRules: { Physics: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true } },
    schoolId: 'SCHOOL_99',
  });
  const participants = selectEligibleParticipantsForExam({ exam, classObj: classNine, schoolId: 'SCHOOL_99' });
  const resolution = resolveScopedExamStudents({ exam, classes, participants, schoolId: 'SCHOOL_99' });

  const humMatches = resolution.students.filter((s) => s.name.includes('Humanities Student'));
  const busMatches = resolution.students.filter((s) => s.name.includes('Business Student'));
  assert.equal(humMatches.length, 0);
  assert.equal(busMatches.length, 0);
});

// TEST 6 & 7: Quick Entry / Result Entry write validation rejects non-enrolled / other-group students
test('TEST 6 & 7: Result write scope validation accepts enrolled Science student and blocks Humanities/Business/Other-Branch', () => {
  const exam = buildExamDocument({
    examName: 'Annual Examination',
    branchId: 'secondary',
    classObj: classNine,
    targetClass: 'Class Nine',
    examScope: EXAM_SCOPES.GROUP,
    groupInput: 'Science',
    explicitGroupId: 'grp-science',
    subjectRules: { Physics: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true } },
    schoolId: 'SCHOOL_99',
  });
  const participants = selectEligibleParticipantsForExam({ exam, classObj: classNine, schoolId: 'SCHOOL_99' });

  const validWrite = validateResultWriteScope({
    result: {
      examId: exam.examId,
      studentId: 'std-sci-1',
      name: 'Science Student 1',
      class: 'Class Nine',
      group: 'Science',
      groupId: 'grp-science',
      schoolId: 'SCHOOL_99',
    },
    exam,
    classes,
    participants,
    schoolId: 'SCHOOL_99',
  });
  assert.equal(validWrite.valid, true);

  const humWrite = validateResultWriteScope({
    result: {
      examId: exam.examId,
      studentId: 'std-hum-1',
      name: 'Humanities Student 1',
      class: 'Class Nine',
      group: 'Humanities',
      groupId: 'grp-humanities',
      schoolId: 'SCHOOL_99',
    },
    exam,
    classes,
    participants,
    schoolId: 'SCHOOL_99',
  });
  assert.equal(humWrite.valid, false);

  const crossSchoolWrite = validateResultWriteScope({
    result: {
      examId: exam.examId,
      studentId: 'std-sci-1',
      class: 'Class Nine',
      group: 'Science',
      groupId: 'grp-science',
      schoolId: 'OTHER_SCHOOL',
    },
    exam,
    classes,
    participants,
    schoolId: 'SCHOOL_99',
  });
  assert.equal(crossSchoolWrite.valid, false);
});

// TEST 12 & 13: Humanities (27) and Business Studies (20) exams isolate their own participants
test('TEST 12 & 13: Humanities exam gets 27 participants and Business Studies gets 20 participants', () => {
  const humExam = buildExamDocument({
    examName: 'Annual Examination',
    branchId: 'secondary',
    classObj: classNine,
    targetClass: 'Class Nine',
    examScope: EXAM_SCOPES.GROUP,
    groupInput: 'Humanities',
    explicitGroupId: 'grp-humanities',
    subjectRules: { History: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true } },
    schoolId: 'SCHOOL_99',
  });
  const humParticipants = selectEligibleParticipantsForExam({ exam: humExam, classObj: classNine, schoolId: 'SCHOOL_99' });
  assert.equal(humParticipants.length, 27);
  assert.ok(humParticipants.every((p) => p.groupId === 'grp-humanities'));

  const busExam = buildExamDocument({
    examName: 'Annual Examination',
    branchId: 'secondary',
    classObj: classNine,
    targetClass: 'Class Nine',
    examScope: EXAM_SCOPES.GROUP,
    groupInput: 'Business Studies',
    explicitGroupId: 'grp-business',
    subjectRules: { Accounting: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true } },
    schoolId: 'SCHOOL_99',
  });
  const busParticipants = selectEligibleParticipantsForExam({ exam: busExam, classObj: classNine, schoolId: 'SCHOOL_99' });
  assert.equal(busParticipants.length, 20);
  assert.ok(busParticipants.every((p) => p.groupId === 'grp-business'));
});

// TEST 14 & Phase 12: Missing groupId and Legacy ambiguous exams NEVER silently fall back to all 99 students
test('Missing groupId in GROUP exam and ambiguous legacy exam never return all 99 Class students', () => {
  const brokenGroupExam = {
    examId: 'broken-exam',
    name: 'Broken Exam',
    targetClass: 'Class Nine',
    examScope: EXAM_SCOPES.GROUP,
    groupId: '',
    targetGroup: '',
  };
  const brokenRes = resolveScopedExamStudents({ exam: brokenGroupExam, classes, schoolId: 'SCHOOL_99' });
  assert.equal(brokenRes.scope.isValid, false);
  assert.equal(brokenRes.scope.configError, 'MISSING_GROUP_ID');
  assert.equal(brokenRes.students.length, 0);

  const ambiguousLegacyExam = {
    examId: 'legacy-2024',
    name: 'Legacy Exam 2024',
    targetClass: 'Class Nine',
    targetGroup: 'General', // ambiguous because Class Nine has Science, Humanities, Business Studies
  };
  const historicalResults = [
    { examId: 'legacy-2024', studentId: 'std-sci-1', name: 'Science Student 1', roll: '01', class: 'Class Nine', group: 'Science', subject: 'Physics', marks: 80, schoolId: 'SCHOOL_99' },
  ];
  const legacyRes = resolveScopedExamStudents({
    exam: ambiguousLegacyExam,
    classes,
    examResults: historicalResults,
    schoolId: 'SCHOOL_99',
  });
  assert.equal(legacyRes.scope.examScope, EXAM_SCOPES.LEGACY_AMBIGUOUS);
  assert.equal(legacyRes.scope.requiresReview, true);
  // Preserves the 1 historical student WITHOUT dumping all 99 Class students
  assert.equal(legacyRes.students.length, 1);
  assert.equal(legacyRes.students[0].studentId, 'std-sci-1');
});

// Phase 5: Statistics accuracy (Pass + Fail + Pending === Exam Participants, Absent tracked)
test('Statistics calculation enforces Pass + Fail + Pending === Exam Participants and tracks Absent', () => {
  const stats = computeExamStatistics([
    { isComplete: true, status: 'Pass', averageGpa: 5.0, subjects: [{ subject: 'Physics', marks: 85, resultStatus: 'Entered' }] },
    { isComplete: true, status: 'Fail', averageGpa: 0, subjects: [{ subject: 'Physics', marks: 20, resultStatus: 'Entered' }] },
    { isComplete: true, status: 'Fail', averageGpa: 0, subjects: [{ subject: 'Physics', marks: 0, isAbsent: true, resultStatus: 'Absent' }] },
    { isComplete: false, status: 'Pending', averageGpa: 0, subjects: [] },
  ]);
  assert.equal(stats.examParticipants, 4);
  assert.equal(stats.resultsEntered, 3);
  assert.equal(stats.passed, 1);
  assert.equal(stats.failed, 2);
  assert.equal(stats.pending, 1);
  assert.equal(stats.absent, 1);
  assert.equal(stats.passed + stats.failed + stats.pending, stats.examParticipants);
});

// Phase 3: Participant synchronization policy requires confirmation when marks exist
test('Participant sync policy requires explicit confirmation when marks already exist', () => {
  const exam = buildExamDocument({
    examName: 'Mid Term',
    branchId: 'secondary',
    classObj: classNine,
    targetClass: 'Class Nine',
    examScope: EXAM_SCOPES.GROUP,
    groupInput: 'Science',
    explicitGroupId: 'grp-science',
    subjectRules: { Physics: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true } },
    schoolId: 'SCHOOL_99',
  });
  const initialParticipants = selectEligibleParticipantsForExam({ exam, classObj: classNine, schoolId: 'SCHOOL_99' });

  // Suppose student 1 moved to Humanities after marks were entered for them
  const updatedParticipants = initialParticipants.slice(1);
  const existingMarks = [{ examId: exam.examId, studentId: 'std-sci-1', subject: 'Physics', marks: 75 }];

  const diff = diffExamParticipants({
    existingParticipants: initialParticipants,
    currentEligibleParticipants: updatedParticipants,
    examResults: existingMarks,
  });

  assert.equal(diff.hasChanges, true);
  assert.equal(diff.hasExistingMarks, true);
  assert.equal(diff.toRemove.length, 1);
  assert.equal(diff.affectedWithMarks.length, 1);
});

// Phase 8: Deleted/Inactive optional subjects do not appear in newly generated exams
test('Deleted or inactive optional subjects are excluded from newly generated exam snapshots', () => {
  const cfg = {
    activeSession: '2026',
    classSettings: {
      [buildClassContextKey({ branchKey: 'secondary', classKey: 'Class Nine', sessionId: '2026' })]: {
        optionalSubjectEnabled: true,
        calculationProfileId: 'optional_bonus',
      },
    },
    groupOptionalSubjects: {
      '2026::secondary::class-nine::science': [
        { subjectId: 'hm', subjectName: 'Higher Math', status: 'Active' },
        { subjectId: 'ag', subjectName: 'Agriculture', status: 'Inactive' },
      ],
    },
    studentAllocations: {
      '2026::secondary::class-nine::science': {
        'std-sci-1': { studentId: 'std-sci-1', subjects: ['Higher Math', 'Agriculture', 'Deleted Subject'] },
      },
    },
  };

  const snap = buildExamOptionalSnapshot({
    config: cfg,
    branchKey: 'secondary',
    classKey: 'Class Nine',
    groupName: 'Science',
    sessionId: '2026',
    compulsorySubjects: ['Bangla', 'English'],
    groupStudents: classNine.students.filter((s) => s.groupId === 'grp-science' && s.status === 'Active'),
  });

  assert.equal(snap.optionalSubjects.length, 1);
  assert.equal(snap.optionalSubjects[0].subjectName, 'Higher Math');
  assert.equal(isStudentApplicableForSubject({ optionalSnapshot: snap }, { id: 'std-sci-1' }, 'Higher Math'), true);
  assert.equal(isStudentApplicableForSubject({ optionalSnapshot: snap }, { id: 'std-sci-1' }, 'Agriculture'), false);
  assert.equal(isStudentApplicableForSubject({ optionalSnapshot: snap }, { id: 'std-sci-1' }, 'Deleted Subject'), false);
  assert.equal(isStudentApplicableForSubject({ optionalSnapshot: snap }, { id: 'std-sci-2' }, 'Higher Math'), false);
});

console.log(`\nAll ${passed} group-wise exam isolation tests passed!`);
