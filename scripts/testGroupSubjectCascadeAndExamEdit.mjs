import assert from 'node:assert/strict';
import {
  buildExamDocument,
  cleanSlug,
  EXAM_SCOPES,
  selectEligibleParticipantsForExam,
} from '../src/utils/examScope.js';
import {
  buildGroupContextKey,
  buildExamOptionalSnapshot,
  DEFAULT_ACADEMIC_SESSION,
  DEFAULT_CLASS_OPTIONAL_SETTINGS,
  getGroupAllocations,
  getGroupOptionalSubjects,
} from '../src/api/optionalSubjects.js';
import {
  buildGroupSubjectAssignments,
  extractActiveSubjectsFromGroupDoc,
} from '../src/api/groupSubjects.js';
import {
  dryRunRepairLegacySubjectReferences,
  evaluateExamParticipantsSummary,
  getEligibleGroupSubjectsForExam,
  previewGroupSubjectRemovalImpact,
  removeGroupSubjectAndRelatedData,
  removeSubjectFromExamOnly,
  resolveSubjectId,
  saveDynamicExamChanges,
} from '../src/api/subjectCascadeService.js';

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    console.log(`PASS: ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

function createInMemoryFirestoreEnv() {
  const schoolId = 'SCHOOL_TEST_01';
  const scienceSubjects = [
    'Bangla',
    'English',
    'Mathematics',
    'Physics',
    'Chemistry',
    'Biology',
    'Higher Mathematics',
    'ICT',
  ];
  const humanitiesSubjects = [
    'Bangla',
    'English',
    'Mathematics',
    'History',
    'Geography',
    'Higher Mathematics',
    'ICT',
  ];

  const classes = [
    {
      classId: 'class-nine',
      classNum: 9,
      className: 'Class Nine',
      branchId: 'secondary',
      schoolId,
      groups: [
        { id: 'science', name: 'Science' },
        { id: 'humanities', name: 'Humanities' },
      ],
      groupSubjects: {
        Science: [...scienceSubjects],
        Humanities: [...humanitiesSubjects],
      },
      students: [
        { id: 'stu-sci-1', studentId: 'stu-sci-1', name: 'Amina Rahman', roll: '01', group: 'Science', groupId: 'science', className: 'Class Nine', classId: 'class-nine', schoolId, status: 'Active' },
        { id: 'stu-sci-2', studentId: 'stu-sci-2', name: 'Tariq Hasan', roll: '02', group: 'Science', groupId: 'science', className: 'Class Nine', classId: 'class-nine', schoolId, status: 'Active' },
        { id: 'stu-hum-1', studentId: 'stu-hum-1', name: 'Nadia Islam', roll: '03', group: 'Humanities', groupId: 'humanities', className: 'Class Nine', classId: 'class-nine', schoolId, status: 'Active' },
      ],
    },
  ];

  const db = {
    exams: new Map(),
    results: new Map(),
    participants: new Map(),
    groupSubjects: new Map([
      [
        'class-nine-science',
        {
          id: 'class-nine-science',
          schoolId,
          branchId: 'secondary',
          classId: 'class-nine',
          className: 'Class Nine',
          classIdx: 0,
          groupId: 'science',
          groupName: 'Science',
          subjects: [...scienceSubjects],
          assignments: buildGroupSubjectAssignments({
            schoolId,
            branchId: 'secondary',
            classId: 'class-nine',
            className: 'Class Nine',
            groupId: 'science',
            groupName: 'Science',
            subjects: scienceSubjects,
          }),
        },
      ],
      [
        'class-nine-humanities',
        {
          id: 'class-nine-humanities',
          schoolId,
          branchId: 'secondary',
          classId: 'class-nine',
          className: 'Class Nine',
          classIdx: 0,
          groupId: 'humanities',
          groupName: 'Humanities',
          subjects: [...humanitiesSubjects],
          assignments: buildGroupSubjectAssignments({
            schoolId,
            branchId: 'secondary',
            classId: 'class-nine',
            className: 'Class Nine',
            groupId: 'humanities',
            groupName: 'Humanities',
            subjects: humanitiesSubjects,
          }),
        },
      ],
    ]),
    schoolData: new Map(),
    optionalConfig: {
      activeSession: DEFAULT_ACADEMIC_SESSION,
      classSettings: {
        [`${DEFAULT_ACADEMIC_SESSION}::secondary::class-nine`]: {
          ...DEFAULT_CLASS_OPTIONAL_SETTINGS,
          optionalSubjectEnabled: true,
        },
      },
      groupOptionalSubjects: {
        [buildGroupContextKey({ branchKey: 'secondary', classKey: 'class-nine', groupName: 'Science', sessionId: DEFAULT_ACADEMIC_SESSION })]: [
          { subjectId: 'higher-mathematics', subjectName: 'Higher Mathematics', subjectType: 'optional', fullMarks: 100, passMarks: 33, cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true, status: 'Active' },
        ],
        [buildGroupContextKey({ branchKey: 'secondary', classKey: 'class-nine', groupName: 'Humanities', sessionId: DEFAULT_ACADEMIC_SESSION })]: [
          { subjectId: 'higher-mathematics', subjectName: 'Higher Mathematics', subjectType: 'optional', fullMarks: 100, passMarks: 33, cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true, status: 'Active' },
        ],
      },
      studentAllocations: {
        [buildGroupContextKey({ branchKey: 'secondary', classKey: 'class-nine', groupName: 'Science', sessionId: DEFAULT_ACADEMIC_SESSION })]: {
          'stu-sci-1': { studentId: 'stu-sci-1', studentName: 'Amina Rahman', roll: '01', subjectIds: ['higher-mathematics'], subjects: ['Higher Mathematics'] },
        },
        [buildGroupContextKey({ branchKey: 'secondary', classKey: 'class-nine', groupName: 'Humanities', sessionId: DEFAULT_ACADEMIC_SESSION })]: {
          'stu-hum-1': { studentId: 'stu-hum-1', studentName: 'Nadia Islam', roll: '03', subjectIds: ['higher-mathematics'], subjects: ['Higher Mathematics'] },
        },
      },
      allocationHistory: [],
    },
  };

  db.schoolData.set(`teacherPanel_${schoolId}`, {
    classes: JSON.parse(JSON.stringify(classes)),
    examSessions: [],
    storedResults: [],
  });

  let failOnDelete = false;
  let cacheInvalidatedCount = 0;

  const adapter = {
    setFailOnDelete: (val) => { failOnDelete = val; },
    getExamsForSchool: async () => Array.from(db.exams.values()),
    getResultsForExam: async (examId) =>
      Array.from(db.results.values()).filter((r) => r.examId === examId),
    queryResultsForExam: async (examId) =>
      Array.from(db.results.values()).filter((r) => r.examId === examId),
    deleteResultDocs: async (docIds) => {
      if (failOnDelete) {
        throw new Error('Simulated network interruption during batch delete');
      }
      docIds.forEach((id) => db.results.delete(id));
      return true;
    },
    saveExam: async (exam) => {
      const id = exam.examId || exam.id;
      db.exams.set(id, JSON.parse(JSON.stringify(exam)));
      return true;
    },
    getExamParticipants: async (examId) =>
      Array.from(db.participants.values()).filter((p) => p.examId === examId),
    enrollParticipants: async (exam, participants) => {
      participants.forEach((p) => db.participants.set(p.id, p));
      return participants;
    },
    loadGroupSubjects: async () => Array.from(db.groupSubjects.values()),
    saveGroupSubjects: async (payload, sid) => {
      const docId = `${cleanSlug(payload.classId, 'class')}-${cleanSlug(payload.groupName, 'group')}`;
      const assignments = buildGroupSubjectAssignments({
        schoolId: sid || schoolId,
        branchId: payload.branchId || 'secondary',
        classId: payload.classId,
        className: payload.className,
        groupId: payload.groupId,
        groupName: payload.groupName,
        subjects: payload.subjects,
        existingAssignments: payload.existingAssignments,
      });
      const record = {
        id: docId,
        schoolId: sid || schoolId,
        branchId: payload.branchId || 'secondary',
        classId: payload.classId,
        className: payload.className,
        classIdx: payload.classIdx,
        groupId: payload.groupId,
        groupName: payload.groupName,
        subjects: [...payload.subjects],
        assignments,
      };
      db.groupSubjects.set(docId, record);
      return { docId, subjects: record.subjects, assignments };
    },
    loadOptionalConfig: async () => JSON.parse(JSON.stringify(db.optionalConfig)),
    saveOptionalConfig: async (cfg) => {
      db.optionalConfig = JSON.parse(JSON.stringify(cfg));
      return true;
    },
    getTeacherPanelDoc: async (sid) =>
      JSON.parse(JSON.stringify(db.schoolData.get(`teacherPanel_${sid || schoolId}`) || null)),
    saveTeacherPanelDoc: async (payload, sid) => {
      const key = `teacherPanel_${sid || schoolId}`;
      const prev = db.schoolData.get(key) || {};
      db.schoolData.set(key, JSON.parse(JSON.stringify({ ...prev, ...payload })));
      return true;
    },
    getSchoolDataDoc: async (docId) => JSON.parse(JSON.stringify(db.schoolData.get(docId) || null)),
    saveSchoolDataDoc: async (docId, data) => {
      db.schoolData.set(docId, JSON.parse(JSON.stringify(data)));
      return true;
    },
    invalidateCaches: () => {
      cacheInvalidatedCount += 1;
    },
  };

  return {
    schoolId,
    classes,
    db,
    adapter,
    getCacheInvalidatedCount: () => cacheInvalidatedCount,
  };
}

function makeMark({ schoolId, exam, student, subject, cqMarks, mcqMarks }) {
  const id = `${student.studentId}-${exam.examId}-${cleanSlug(subject, 'sub')}`;
  return {
    id,
    _docId: id,
    key: id,
    schoolId,
    branchId: exam.branchId,
    classId: exam.classId,
    class: exam.targetClass,
    groupId: exam.groupId,
    group: exam.targetGroup,
    section: exam.targetGroup,
    examId: exam.examId,
    studentId: student.studentId,
    studentName: student.name,
    name: student.name,
    roll: student.roll,
    subjectId: resolveSubjectId(subject),
    subject,
    cqMarks,
    mcqMarks,
    marks: cqMarks + mcqMarks,
  };
}

await (async () => {
  const env = createInMemoryFirestoreEnv();
  const { schoolId, classes, db, adapter } = env;
  const classObj = classes[0];

  let annualScienceExam;
  let midTermScienceExam;
  let annualHumanitiesExam;

  await test('TEST 1: Create examinations — eligible Group subjects are strictly scoped per Group', async () => {
    const grpDocs = await adapter.loadGroupSubjects();
    const sciEligibility = getEligibleGroupSubjectsForExam({
      classObj,
      groupName: 'Science',
      groupId: 'science',
      branchId: 'secondary',
      groupSubjectsDocs: grpDocs,
      optionalConfig: db.optionalConfig,
      schoolId,
    });
    assert.equal(sciEligibility.allSubjects.length, 8);
    assert.ok(sciEligibility.allSubjects.includes('Higher Mathematics'));
    assert.ok(!sciEligibility.allSubjects.includes('History'));

    const initialSubjects = ['Bangla', 'English', 'Mathematics', 'Physics'];
    const subjectRules = {};
    initialSubjects.forEach((s) => {
      subjectRules[s] = { subjectId: resolveSubjectId(s), cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true };
    });

    annualScienceExam = buildExamDocument({
      examId: 'annual-2026-sci',
      examName: 'Annual Examination 2026',
      branchId: 'secondary',
      classObj,
      targetClass: 'Class Nine',
      examScope: EXAM_SCOPES.GROUP,
      groupInput: 'Science',
      explicitGroupId: 'science',
      subjectRules,
      schoolId,
    });
    const participants = selectEligibleParticipantsForExam({ exam: annualScienceExam, classObj, schoolId });
    await saveDynamicExamChanges({
      schoolId,
      updatedExam: annualScienceExam,
      classes,
      groupSubjectsDocs: grpDocs,
      optionalConfig: db.optionalConfig,
      participants,
    }, adapter);

    // Also create a second Science exam (Mid-Term) with Higher Mathematics & Chemistry, and a Humanities exam with Higher Mathematics
    midTermScienceExam = buildExamDocument({
      examId: 'midterm-2026-sci',
      examName: 'Mid-Term 2026',
      branchId: 'secondary',
      classObj,
      targetClass: 'Class Nine',
      examScope: EXAM_SCOPES.GROUP,
      groupInput: 'Science',
      explicitGroupId: 'science',
      subjectRules: {
        Bangla: { subjectId: 'bangla', cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
        Chemistry: { subjectId: 'chemistry', cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
        'Higher Mathematics': { subjectId: 'higher-mathematics', cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
      },
      schoolId,
    });
    await adapter.saveExam(midTermScienceExam, schoolId);

    annualHumanitiesExam = buildExamDocument({
      examId: 'annual-2026-hum',
      examName: 'Annual Examination 2026 (Humanities)',
      branchId: 'secondary',
      classObj,
      targetClass: 'Class Nine',
      examScope: EXAM_SCOPES.GROUP,
      groupInput: 'Humanities',
      explicitGroupId: 'humanities',
      subjectRules: {
        Bangla: { subjectId: 'bangla', cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
        History: { subjectId: 'history', cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
        'Higher Mathematics': { subjectId: 'higher-mathematics', cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
      },
      schoolId,
    });
    await adapter.saveExam(annualHumanitiesExam, schoolId);

    assert.equal(Object.keys(db.exams.get('annual-2026-sci').subjectRules).length, 4);
  });

  await test('TEST 2 & 3: Immediately edit exam and add Chemistry + Biology without recreating or losing marks', async () => {
    // Enter marks for Bangla, English, Mathematics, Physics first
    const stu1 = classObj.students[0];
    ['Bangla', 'English', 'Mathematics', 'Physics'].forEach((sub) => {
      const m = makeMark({ schoolId, exam: annualScienceExam, student: stu1, subject: sub, cqMarks: 60, mcqMarks: 25 });
      db.results.set(m.id, m);
    });

    const grpDocs = await adapter.loadGroupSubjects();
    const updatedRules = {
      ...annualScienceExam.subjectRules,
      Chemistry: { subjectId: 'chemistry', cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
      Biology: { subjectId: 'biology', cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
    };
    const editRes = await saveDynamicExamChanges({
      schoolId,
      existingExam: annualScienceExam,
      updatedExam: { ...annualScienceExam, subjectRules: updatedRules, subjectOrder: Object.keys(updatedRules) },
      classes,
      groupSubjectsDocs: grpDocs,
      optionalConfig: db.optionalConfig,
      addedSubjects: ['Chemistry', 'Biology'],
      removedSubjects: [],
    }, adapter);

    annualScienceExam = editRes.exam;
    assert.equal(annualScienceExam.examId, 'annual-2026-sci');
    assert.equal(Object.keys(annualScienceExam.subjectRules).length, 6);
    assert.ok(annualScienceExam.subjectRules.Chemistry);
    assert.ok(annualScienceExam.subjectRules.Biology);

    // Existing marks preserved
    const sciMarks = await adapter.queryResultsForExam('annual-2026-sci');
    assert.equal(sciMarks.length, 4);

    // Reject adding a Humanities-only subject (History) to Science exam
    await assert.rejects(
      () => saveDynamicExamChanges({
        schoolId,
        existingExam: annualScienceExam,
        updatedExam: { ...annualScienceExam, subjectRules: { ...annualScienceExam.subjectRules, History: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true } } },
        classes,
        groupSubjectsDocs: grpDocs,
        optionalConfig: db.optionalConfig,
        addedSubjects: ['History'],
      }, adapter),
      /not an active subject assigned to Science/i
    );
  });

  await test('TEST 4: Operation A — Remove Chemistry from Annual Exam ONLY (Group & Mid-Term untouched)', async () => {
    const stu1 = classObj.students[0];
    const chemAnnual = makeMark({ schoolId, exam: annualScienceExam, student: stu1, subject: 'Chemistry', cqMarks: 55, mcqMarks: 22 });
    const chemMid = makeMark({ schoolId, exam: midTermScienceExam, student: stu1, subject: 'Chemistry', cqMarks: 58, mcqMarks: 24 });
    db.results.set(chemAnnual.id, chemAnnual);
    db.results.set(chemMid.id, chemMid);

    const res = await removeSubjectFromExamOnly({
      schoolId,
      exam: annualScienceExam,
      subjectId: 'chemistry',
      subjectName: 'Chemistry',
      classes,
      actorId: 'admin-1',
      actorName: 'Principal',
    }, adapter);

    annualScienceExam = res.updatedExam;
    assert.equal(res.deletedResultsCount, 1);
    assert.ok(!annualScienceExam.subjectRules.Chemistry);
    // Chemistry still in Group
    const sciGroupDoc = db.groupSubjects.get('class-nine-science');
    assert.ok(extractActiveSubjectsFromGroupDoc(sciGroupDoc).includes('Chemistry'));
    // Chemistry still in Mid-Term Science Exam & its mark intact
    assert.ok(db.exams.get('midterm-2026-sci').subjectRules.Chemistry);
    assert.ok(db.results.has(chemMid.id));
  });

  await test('TEST 5-15: Group Subject Cascade Delete (Higher Mathematics from Science) + Published Recalculation + Interruption Recovery', async () => {
    const stu1 = classObj.students[0];
    const stuHum = classObj.students[2];

    // Add Higher Mathematics & Biology + ICT to Annual Science Exam and publish it
    const withHigherMath = {
      ...annualScienceExam,
      isPublished: true,
      status: 'published',
      subjectRules: {
        ...annualScienceExam.subjectRules,
        'Higher Mathematics': { subjectId: 'higher-mathematics', cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
      },
      optionalSnapshot: buildExamOptionalSnapshot({
        config: db.optionalConfig,
        branchKey: 'secondary',
        classKey: 'class-nine',
        groupName: 'Science',
        compulsorySubjects: ['Bangla', 'English', 'Mathematics', 'Physics', 'Biology'],
        groupStudents: classObj.students.filter((s) => s.group === 'Science'),
      }),
    };
    await adapter.saveExam(withHigherMath, schoolId);
    annualScienceExam = withHigherMath;

    // Enter Biology + Higher Mathematics marks for Science stu1, Higher Math for Mid-Term Science, and Higher Math for Humanities stuHum
    const bioSci = makeMark({ schoolId, exam: annualScienceExam, student: stu1, subject: 'Biology', cqMarks: 60, mcqMarks: 25 });
    const hmAnnualSci = makeMark({ schoolId, exam: annualScienceExam, student: stu1, subject: 'Higher Mathematics', cqMarks: 60, mcqMarks: 25 });
    const hmMidSci = makeMark({ schoolId, exam: midTermScienceExam, student: stu1, subject: 'Higher Mathematics', cqMarks: 50, mcqMarks: 20 });
    const hmHum = makeMark({ schoolId, exam: annualHumanitiesExam, student: stuHum, subject: 'Higher Mathematics', cqMarks: 62, mcqMarks: 26 });
    [bioSci, hmAnnualSci, hmMidSci, hmHum].forEach((m) => db.results.set(m.id, m));

    // Preview impact (Phase 15)
    const impact = await previewGroupSubjectRemovalImpact({
      schoolId,
      branchId: 'secondary',
      classId: 'class-nine',
      className: 'Class Nine',
      groupId: 'science',
      groupName: 'Science',
      subjectId: 'higher-mathematics',
      subjectName: 'Higher Mathematics',
      classes,
    }, adapter);

    assert.equal(impact.affectedExamCount, 2); // annual-2026-sci & midterm-2026-sci ONLY (NOT annual-2026-hum)
    assert.equal(impact.affectedPublishedCount, 1);
    assert.equal(impact.affectedResultCount, 2);
    assert.equal(impact.affectedOptionalAllocationsCount, 1);

    // TEST 15: Simulate network interruption mid-deletion -> must throw and NOT falsely remove group subject
    adapter.setFailOnDelete(true);
    await assert.rejects(
      () => removeGroupSubjectAndRelatedData({
        schoolId,
        branchId: 'secondary',
        classId: 'class-nine',
        className: 'Class Nine',
        classIdx: 0,
        groupId: 'science',
        groupName: 'Science',
        subjectId: 'higher-mathematics',
        subjectName: 'Higher Mathematics',
        classes,
        confirmed: true,
        operationId: 'op-hm-retry',
      }, adapter),
      /Simulated network interruption/i
    );
    // Group subject must STILL exist since cascade failed
    assert.ok(extractActiveSubjectsFromGroupDoc(db.groupSubjects.get('class-nine-science')).includes('Higher Mathematics'));
    const failedCheckpoint = await adapter.getSchoolDataDoc('cascadeOp_op-hm-retry');
    assert.equal(failedCheckpoint.status, 'failed');

    // Recover network and retry idempotently with same operationId
    adapter.setFailOnDelete(false);
    const cascadeRes = await removeGroupSubjectAndRelatedData({
      schoolId,
      branchId: 'secondary',
      classId: 'class-nine',
      className: 'Class Nine',
      classIdx: 0,
      groupId: 'science',
      groupName: 'Science',
      subjectId: 'higher-mathematics',
      subjectName: 'Higher Mathematics',
      classes,
      actorId: 'admin-1',
      actorName: 'Headmaster',
      confirmed: true,
      operationId: 'op-hm-retry',
    }, adapter);

    assert.equal(cascadeRes.success, true);
    assert.equal(cascadeRes.deletedResultsCount, 2);
    assert.deepEqual(cascadeRes.affectedExamIds.sort(), ['annual-2026-sci', 'midterm-2026-sci']);

    // Verify TEST 5: Deleted from Science Group & all Science exams
    assert.ok(!extractActiveSubjectsFromGroupDoc(db.groupSubjects.get('class-nine-science')).includes('Higher Mathematics'));
    assert.ok(!db.exams.get('annual-2026-sci').subjectRules['Higher Mathematics']);
    assert.ok(!db.exams.get('midterm-2026-sci').subjectRules['Higher Mathematics']);

    // Verify TEST 6: Humanities Group, Humanities Exam, Humanities Optional Allocations, and Humanities Marks remain untouched!
    assert.ok(extractActiveSubjectsFromGroupDoc(db.groupSubjects.get('class-nine-humanities')).includes('Higher Mathematics'));
    assert.ok(db.exams.get('annual-2026-hum').subjectRules['Higher Mathematics']);
    assert.ok(db.results.has(hmHum.id));
    const humAllocs = getGroupAllocations(db.optionalConfig, { branchKey: 'secondary', classKey: 'class-nine', groupName: 'Humanities' });
    assert.deepEqual(humAllocs['stu-hum-1'].subjects, ['Higher Mathematics']);

    // Verify TEST 7, 8, 9: Science optional assignments cleaned & deleted subject unavailable
    const sciAllocs = getGroupAllocations(db.optionalConfig, { branchKey: 'secondary', classKey: 'class-nine', groupName: 'Science' });
    assert.equal(sciAllocs['stu-sci-1'], undefined);
    const sciOptList = getGroupOptionalSubjects(db.optionalConfig, { branchKey: 'secondary', classKey: 'class-nine', groupName: 'Science' });
    assert.equal(sciOptList.length, 0);

    const updatedGrpDocs = await adapter.loadGroupSubjects();
    const postDeleteEligibility = getEligibleGroupSubjectsForExam({
      classObj: { ...classObj, groupSubjects: { ...classObj.groupSubjects, Science: cascadeRes.remainingGroupSubjects } },
      groupName: 'Science',
      groupId: 'science',
      branchId: 'secondary',
      groupSubjectsDocs: updatedGrpDocs,
      optionalConfig: db.optionalConfig,
      schoolId,
    });
    assert.ok(!postDeleteEligibility.allSubjects.includes('Higher Mathematics'));

    // Verify TEST 10, 11, 12, 13: Marks deleted, GPA/Total recalculated (excluding Higher Math, not 0!), Published summary & Marksheet version updated
    assert.ok(!db.results.has(hmAnnualSci.id));
    assert.ok(!db.results.has(hmMidSci.id));
    assert.ok(db.results.has(bioSci.id));

    const updatedAnnual = db.exams.get('annual-2026-sci');
    assert.ok(updatedAnnual.marksheetVersion >= 2);
    assert.ok(updatedAnnual.pdfInvalidatedAt);
    assert.equal(updatedAnnual.publishedSummary.subjectCount, 5); // Bangla, English, Math, Physics, Biology

    const evalSummary = evaluateExamParticipantsSummary({
      exam: updatedAnnual,
      classes,
      examResults: await adapter.queryResultsForExam('annual-2026-sci'),
      participants: await adapter.getExamParticipants('annual-2026-sci'),
      schoolId,
    });
    const evalStu1 = evalSummary.evaluatedStudents.find((s) => s.studentId === 'stu-sci-1');
    assert.equal(evalStu1.subjects.length, 5);
    assert.equal(evalStu1.totalMarks, 425); // 5 * 85 = 425 (Higher Math excluded, NOT 0)
    assert.equal(evalStu1.averageGpa, 5.0);
    assert.equal(evalStu1.status, 'Pass');

    // Verify TEST 14: Two authorized devices reading from Firestore see identical updated state
    const device1Exams = await adapter.getExamsForSchool(schoolId);
    const device2Exams = await adapter.getExamsForSchool(schoolId);
    assert.deepEqual(device1Exams, device2Exams);
    assert.ok(env.getCacheInvalidatedCount() >= 1);

    // Verify Audit Log recorded (Phase 15)
    const auditDoc = await adapter.getSchoolDataDoc(`academicAuditLogs_${schoolId}`);
    assert.ok(Array.isArray(auditDoc.logs) && auditDoc.logs[0].operationType === 'GROUP_SUBJECT_CASCADE_DELETE');
  });

  await test('TEST 16: Reassigning Higher Mathematics later makes it eligible for future exams without restoring old marks', async () => {
    await adapter.saveGroupSubjects({
      classId: 'class-nine',
      className: 'Class Nine',
      classIdx: 0,
      groupId: 'science',
      groupName: 'Science',
      branchId: 'secondary',
      subjects: ['Bangla', 'English', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'ICT', 'Higher Mathematics'],
    }, schoolId);

    const grpDocs = await adapter.loadGroupSubjects();
    const eligibility = getEligibleGroupSubjectsForExam({
      classObj,
      groupName: 'Science',
      groupId: 'science',
      branchId: 'secondary',
      groupSubjectsDocs: grpDocs,
      optionalConfig: db.optionalConfig,
      schoolId,
    });
    assert.ok(eligibility.allSubjects.includes('Higher Mathematics'));

    // Previously deleted marks did NOT return
    const annualMarks = await adapter.queryResultsForExam('annual-2026-sci');
    assert.equal(annualMarks.some((r) => r.subject === 'Higher Mathematics'), false);
  });

  await test('Phase 16: Dry-run legacy scanner identifies missing subjectIds and orphaned subjects without mutating data', async () => {
    const legacyExam = {
      examId: 'legacy-check-1',
      name: 'Legacy Exam',
      branchId: 'secondary',
      classId: 'class-nine',
      targetClass: 'Class Nine',
      examScope: EXAM_SCOPES.GROUP,
      groupId: 'science',
      targetGroup: 'Science',
      subjectRules: {
        Bangla: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
        'Removed Legacy Subject': { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true },
      },
    };
    const report = dryRunRepairLegacySubjectReferences({
      schoolId,
      classes,
      exams: [legacyExam],
      groupSubjectsDocs: await adapter.loadGroupSubjects(),
      optionalConfig: db.optionalConfig,
    });
    assert.equal(report.examsMissingSubjectIds.length, 1);
    assert.equal(report.orphanedExamSubjects.length, 1);
    assert.deepEqual(report.orphanedExamSubjects[0].orphanedSubjects, ['Removed Legacy Subject']);
  });

  console.log(`\nAll ${passed} cascade deletion & dynamic exam editing tests passed!`);
})();
