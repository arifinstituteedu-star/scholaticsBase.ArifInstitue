import assert from 'node:assert/strict';
import {
  POST_EXAM_OPERATION_TYPES,
  PROMOTION_ELIGIBILITY_MODES,
  PROMOTION_ROLL_STRATEGIES,
  applyClassPromotionToClasses,
  applyRollRearrangementToClasses,
  buildClassPromotionPreview,
  buildProgressionKey,
  buildRollRearrangementPreview,
  deriveOperationStatus,
  getDestinationClassGroups,
  inferOperationType,
  normalizePostExamConfig,
  reversePostExamPlanOnClasses,
} from '../src/utils/postExamPromotion.js';

const baseClasses = [
  {
    classId: 'class-eight',
    className: 'Class Eight',
    branchId: 'secondary',
    groups: [],
    students: [
      { studentId: 's8-1', id: 's8-1', name: 'Amina', roll: '25', group: 'General', status: 'active' },
      { studentId: 's8-2', id: 's8-2', name: 'Babul', roll: '12', group: 'General', status: 'active' },
      { studentId: 's8-3', id: 's8-3', name: 'Champa', roll: '18', group: 'General', status: 'active' },
      { studentId: 's8-4', id: 's8-4', name: 'Dina', roll: '05', group: 'General', status: 'active' },
    ],
  },
  {
    classId: 'class-nine',
    className: 'Class Nine',
    branchId: 'secondary',
    groups: [
      { groupId: 'science', groupName: 'Science' },
      { groupId: 'humanities', groupName: 'Humanities' },
      { groupId: 'business-studies', groupName: 'Business Studies' },
    ],
    students: [
      { studentId: 's9-existing', id: 's9-existing', name: 'Existing9', roll: '01', group: 'Science', status: 'active' },
    ],
  },
  {
    classId: 'class-ten',
    className: 'Class Ten',
    branchId: 'secondary',
    groups: [
      { groupId: 'science', groupName: 'Science' },
      { groupId: 'humanities', groupName: 'Humanities' },
      { groupId: 'business-studies', groupName: 'Business Studies' },
    ],
    students: [
      { studentId: 's10-1', id: 's10-1', name: 'Farhan', roll: '10', group: 'Science', status: 'active' },
      { studentId: 's10-2', id: 's10-2', name: 'Gazi', roll: '04', group: 'Humanities', status: 'active' },
      { studentId: 's10-3', id: 's10-3', name: 'Hana', roll: '07', group: 'Business Studies', status: 'active' },
    ],
  },
];

const participantsEight = [
  { key: 's8-1', studentId: 's8-1', name: 'Amina', roll: '25', group: 'General', isComplete: true, status: 'Pass', averageMarks: 95, averageGpa: 5.0, position: 1, subjects: [] },
  { key: 's8-2', studentId: 's8-2', name: 'Babul', roll: '12', group: 'General', isComplete: true, status: 'Pass', averageMarks: 88, averageGpa: 5.0, position: 2, subjects: [] },
  { key: 's8-3', studentId: 's8-3', name: 'Champa', roll: '18', group: 'General', isComplete: true, status: 'Pass', averageMarks: 80, averageGpa: 4.5, position: 3, subjects: [] },
  { key: 's8-4', studentId: 's8-4', name: 'Dina', roll: '05', group: 'General', isComplete: true, status: 'Fail', averageMarks: 32, averageGpa: 0.0, position: null, subjects: [] },
];

// TEST 1: Roll Rearrangement ONLY (even with NO destination mapping)
{
  const examA = {
    examId: 'exam-a',
    name: 'Exam A - Roll Only',
    targetClass: 'Class Eight',
    branchId: 'secondary',
    academicSession: '2026',
    postExamActions: { rollRearrangement: { enabled: true }, classPromotion: { enabled: false } },
  };
  const cfgA = normalizePostExamConfig(examA);
  assert.equal(cfgA.rollRearrangement.enabled, true);
  assert.equal(cfgA.classPromotion.enabled, false);

  const preview = buildRollRearrangementPreview({
    exam: examA,
    evaluatedParticipants: participantsEight,
    classes: baseClasses,
  });
  assert.equal(preview.operationType, POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT);
  assert.equal(preview.blockers.length, 0);
  assert.equal(preview.isReadyToExecute, true);
  assert.equal(preview.summary.eligibleForRoll, 3);
  assert.equal(preview.rows.find((r) => r.studentId === 's8-1').newRoll, '01');
  assert.equal(preview.rows.find((r) => r.studentId === 's8-2').newRoll, '02');
  assert.equal(preview.rows.find((r) => r.studentId === 's8-3').newRoll, '03');
  assert.equal(preview.rows.find((r) => r.studentId === 's8-4').eligibleForRoll, false);

  const applied = applyRollRearrangementToClasses({ classes: baseClasses, preview, actorName: 'Admin' });
  const c8 = applied.nextClasses.find((c) => c.className === 'Class Eight');
  assert.equal(c8.students.length, 4, 'No student should leave Class Eight during Roll Rearrangement');
  assert.equal(c8.students.find((s) => s.studentId === 's8-1').roll, '01');
  assert.equal(c8.students.find((s) => s.studentId === 's8-1').className, undefined);
  assert.equal(applied.historyEntries.every((e) => e.wasPromoted === false), true);
  console.log('TEST 1 PASSED: Roll Rearrangement Only');
}

// TEST 2: Class Promotion ONLY (no Roll Rearrangement configured)
{
  const examC = {
    examId: 'exam-c',
    name: 'Exam C - Promo Only',
    targetClass: 'Class Eight',
    branchId: 'secondary',
    academicSession: '2026',
    postExamActions: { rollRearrangement: { enabled: false }, classPromotion: { enabled: true } },
  };
  const cfgC = normalizePostExamConfig(examC);
  assert.equal(cfgC.rollRearrangement.enabled, false);
  assert.equal(cfgC.classPromotion.enabled, true);

  const preview = buildClassPromotionPreview({
    exam: examC,
    evaluatedParticipants: participantsEight,
    classes: baseClasses,
    eligibilityMode: PROMOTION_ELIGIBILITY_MODES.PASSED_ONLY,
    rollStrategy: PROMOTION_ROLL_STRATEGIES.KEEP_EXISTING,
    targetSession: '2027',
  });
  assert.equal(preview.operationType, POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION);
  assert.equal(preview.blockers.length, 0);
  assert.equal(preview.isReadyToExecute, true);
  assert.equal(preview.summary.eligibleForPromotion, 3);
  assert.equal(preview.summary.retained, 1);
  // Original rolls preserved when rollStrategy is KEEP_EXISTING
  assert.equal(preview.rows.find((r) => r.studentId === 's8-1').newRoll, '25');
  // Destination groups displayed beneath destination class
  assert.deepEqual(
    preview.destinationGroups.map((g) => g.groupName),
    ['Science', 'Humanities', 'Business Studies']
  );

  const applied = applyClassPromotionToClasses({ classes: baseClasses, preview, actorName: 'Admin' });
  assert.equal(applied.nextClasses.find((c) => c.className === 'Class Eight').students.length, 1);
  assert.equal(applied.nextClasses.find((c) => c.className === 'Class Nine').students.length, 4);
  console.log('TEST 2 PASSED: Class Promotion Only');
}

// TEST 3: Three different examinations have completely independent configs
{
  const examA = { examId: 'A', postExamActions: { rollRearrangement: { enabled: true }, classPromotion: { enabled: false } } };
  const examB = { examId: 'B', postExamActions: { rollRearrangement: { enabled: true }, classPromotion: { enabled: false } } };
  const examC = { examId: 'C', postExamActions: { rollRearrangement: { enabled: false }, classPromotion: { enabled: true } } };
  assert.equal(deriveOperationStatus(examA, POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT), 'ready_for_review');
  assert.equal(deriveOperationStatus(examA, POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION), 'not_configured');
  assert.equal(deriveOperationStatus(examB, POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT), 'ready_for_review');
  assert.equal(deriveOperationStatus(examB, POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION), 'not_configured');
  assert.equal(deriveOperationStatus(examC, POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT), 'not_configured');
  assert.equal(deriveOperationStatus(examC, POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION), 'ready_for_review');
  console.log('TEST 3 PASSED: Three Independent Examinations');
}

// TEST 4: Missing destination mapping blocks Class Promotion ONLY, NEVER Roll Rearrangement
{
  const orphanClasses = [
    {
      classId: 'class-orphan',
      className: 'Class Orphan',
      branchId: 'primary',
      students: [{ studentId: 'so-1', id: 'so-1', name: 'Solo', roll: '09', group: 'General', status: 'active' }],
    },
  ];
  const orphanExam = {
    examId: 'exam-orphan',
    name: 'Orphan Exam',
    targetClass: 'Class Orphan',
    branchId: 'primary',
  };
  const orphanParts = [
    { key: 'so-1', studentId: 'so-1', name: 'Solo', roll: '09', group: 'General', isComplete: true, status: 'Pass', averageMarks: 90, averageGpa: 5, position: 1, subjects: [] },
  ];
  const rollPreview = buildRollRearrangementPreview({
    exam: orphanExam,
    evaluatedParticipants: orphanParts,
    classes: orphanClasses,
  });
  assert.equal(rollPreview.blockers.length, 0);
  assert.equal(rollPreview.isReadyToExecute, true);

  const classPreview = buildClassPromotionPreview({
    exam: orphanExam,
    evaluatedParticipants: orphanParts,
    classes: orphanClasses,
    customProgressionMappings: {
      [buildProgressionKey('primary', 'Class Orphan')]: {
        sourceBranchId: 'primary',
        sourceClassName: 'Class Orphan',
        targetBranchId: 'secondary',
        targetClassName: 'Non Existent Class',
        isGraduating: false,
      },
    },
  });
  assert.equal(classPreview.isReadyToExecute, false);
  assert.ok(classPreview.blockers.length > 0);
  console.log('TEST 4 PASSED: Missing Destination Mapping Never Blocks Roll Rearrangement');
}

// TEST 5: Missing Roll Configuration never blocks Class Promotion
{
  const examNoRoll = { examId: 'exam-no-roll', name: 'No Roll Exam', targetClass: 'Class Eight', branchId: 'secondary' };
  const classPreview = buildClassPromotionPreview({
    exam: examNoRoll,
    evaluatedParticipants: participantsEight,
    classes: baseClasses,
  });
  assert.equal(classPreview.isReadyToExecute, true);
  console.log('TEST 5 PASSED: Missing Roll Config Never Blocks Class Promotion');
}

// TEST 6 & 7: Both Enabled -> Separate Execution Times (Roll First, Class Later)
{
  const examBoth = { examId: 'exam-both', name: 'Annual 2026', targetClass: 'Class Eight', branchId: 'secondary', academicSession: '2026' };
  const rollPrev = buildRollRearrangementPreview({ exam: examBoth, evaluatedParticipants: participantsEight, classes: baseClasses });
  const afterRoll = applyRollRearrangementToClasses({ classes: baseClasses, preview: rollPrev, actorName: 'Admin' });
  assert.equal(afterRoll.nextClasses.find((c) => c.className === 'Class Eight').students.find((s) => s.studentId === 's8-1').roll, '01');

  // Later: run Class Promotion using the updated roster (with rolls already rearranged)
  const updatedParticipants = participantsEight.map((p) => {
    const live = afterRoll.nextClasses.find((c) => c.className === 'Class Eight').students.find((s) => s.studentId === p.studentId);
    return { ...p, roll: live.roll };
  });
  const classPrev = buildClassPromotionPreview({
    exam: examBoth,
    evaluatedParticipants: updatedParticipants,
    classes: afterRoll.nextClasses,
    targetSession: '2027',
  });
  const afterBoth = applyClassPromotionToClasses({ classes: afterRoll.nextClasses, preview: classPrev, actorName: 'Admin' });
  assert.equal(afterBoth.nextClasses.find((c) => c.className === 'Class Nine').students.length, 4);
  console.log('TEST 6 & 7 PASSED: Separate Execution Times (Roll First, Class Later)');
}

// TEST 8: Deferred Execution (Promotion First, Roll Rearrangement Later)
{
  const examDef = { examId: 'exam-def', name: 'Annual Deferred', targetClass: 'Class Eight', branchId: 'secondary', academicSession: '2026' };
  const classPrev = buildClassPromotionPreview({
    exam: examDef,
    evaluatedParticipants: participantsEight,
    classes: baseClasses,
    targetSession: '2027',
  });
  const afterPromo = applyClassPromotionToClasses({ classes: baseClasses, preview: classPrev, actorName: 'Admin' });

  // Now run Roll Rearrangement AFTER students already moved to Class Nine
  const deferredRollPrev = buildRollRearrangementPreview({
    exam: examDef,
    evaluatedParticipants: participantsEight,
    classes: afterPromo.nextClasses,
  });
  assert.equal(deferredRollPrev.hasDeferredMoves, true);
  assert.equal(deferredRollPrev.summary.deferredEnrollmentChanges, 3);
  assert.equal(deferredRollPrev.isReadyToExecute, true);

  const afterDeferredRoll = applyRollRearrangementToClasses({
    classes: afterPromo.nextClasses,
    preview: deferredRollPrev,
    actorName: 'Admin',
  });
  const aminaInNine = afterDeferredRoll.nextClasses.find((c) => c.className === 'Class Nine').students.find((s) => s.studentId === 's8-1');
  assert.equal(aminaInNine.roll, '01');
  assert.equal(aminaInNine.className, 'Class Nine', 'Deferred Roll Rearrangement must NOT move student back to Class Eight');
  console.log('TEST 8 PASSED: Deferred Execution (Promotion First, Roll Later)');
}

// TEST 9: Roll Rearrangement Rollback does NOT undo Class Promotion
{
  const examRb = { examId: 'exam-rb', name: 'Rollback Test', targetClass: 'Class Eight', branchId: 'secondary', academicSession: '2026' };
  const classPrev = buildClassPromotionPreview({ exam: examRb, evaluatedParticipants: participantsEight, classes: baseClasses, targetSession: '2027' });
  const afterPromo = applyClassPromotionToClasses({ classes: baseClasses, preview: classPrev, actorName: 'Admin' });
  const rollPrev = buildRollRearrangementPreview({ exam: examRb, evaluatedParticipants: participantsEight, classes: afterPromo.nextClasses });
  const afterRoll = applyRollRearrangementToClasses({ classes: afterPromo.nextClasses, preview: rollPrev, actorName: 'Admin' });

  const rolledBackRoll = reversePostExamPlanOnClasses({
    classes: afterRoll.nextClasses,
    operation: {
      operationId: rollPrev.operationId,
      operationType: POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT,
      entries: afterRoll.historyEntries,
    },
    actorName: 'Admin',
  });
  assert.equal(rolledBackRoll.conflicts.length, 0);
  const aminaStillInNine = rolledBackRoll.nextClasses.find((c) => c.className === 'Class Nine').students.find((s) => s.studentId === 's8-1');
  assert.ok(aminaStillInNine, 'Student must REMAIN promoted in Class Nine after rolling back Roll Rearrangement');
  assert.equal(aminaStillInNine.roll, '25', 'Roll must be restored to pre-rearrangement roll 25');
  console.log('TEST 9 PASSED: Roll Rearrangement Rollback Leaves Class Promotion Intact');
}

// TEST 10: Class Promotion Rollback preserves an independent newer Roll Rearrangement's roll
{
  const examRb2 = { examId: 'exam-rb2', name: 'Promo Rollback Test', targetClass: 'Class Eight', branchId: 'secondary', academicSession: '2026' };
  const classPrev = buildClassPromotionPreview({ exam: examRb2, evaluatedParticipants: participantsEight, classes: baseClasses, targetSession: '2027' });
  const afterPromo = applyClassPromotionToClasses({ classes: baseClasses, preview: classPrev, actorName: 'Admin' });
  const rollPrev = buildRollRearrangementPreview({ exam: examRb2, evaluatedParticipants: participantsEight, classes: afterPromo.nextClasses });
  const afterRoll = applyRollRearrangementToClasses({ classes: afterPromo.nextClasses, preview: rollPrev, actorName: 'Admin' });

  const rolledBackPromo = reversePostExamPlanOnClasses({
    classes: afterRoll.nextClasses,
    operation: {
      operationId: classPrev.operationId,
      operationType: POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION,
      entries: afterPromo.historyEntries,
    },
    actorName: 'Admin',
  });
  assert.equal(rolledBackPromo.conflicts.length, 0);
  const aminaBackInEight = rolledBackPromo.nextClasses.find((c) => c.className === 'Class Eight').students.find((s) => s.studentId === 's8-1');
  assert.ok(aminaBackInEight, 'Student must return to Class Eight after rolling back Class Promotion');
  assert.equal(aminaBackInEight.roll, '01', 'Newer independent Roll Rearrangement roll must be preserved');
  console.log('TEST 10 PASSED: Class Promotion Rollback Preserves Newer Roll Rearrangement');
}

// TEST 11: Multiple Groups (Science, Humanities, Business Studies)
{
  const groups = getDestinationClassGroups(baseClasses, 'secondary', 'Class Nine');
  assert.deepEqual(groups.map((g) => g.groupName), ['Science', 'Humanities', 'Business Studies']);
  console.log('TEST 11 PASSED: Multiple Destination Groups Retrieved Dynamically');
}

// TEST 12: Legacy Operation Type Inference
{
  assert.equal(inferOperationType({ actionTypes: { rankPromotionEnabled: true, classPromotionEnabled: false } }), POST_EXAM_OPERATION_TYPES.ROLL_REARRANGEMENT);
  assert.equal(inferOperationType({ actionTypes: { rankPromotionEnabled: false, classPromotionEnabled: true } }), POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION);
  assert.equal(inferOperationType({ actionTypes: { rankPromotionEnabled: true, classPromotionEnabled: true } }), POST_EXAM_OPERATION_TYPES.COMBINED);
  console.log('TEST 12 PASSED: Legacy Operation Type Inference & Regression');
}

console.log('\nALL 12 INDEPENDENT POST-EXAM OPERATION TESTS PASSED ✅');
