import assert from 'node:assert/strict';
import {
  PROMOTION_ELIGIBILITY_MODES,
  buildDefaultProgressionMap,
  buildPostExamPromotionPreview,
  buildRankBasedRollPlan,
  applyPostExamPlanToClasses,
  reversePostExamPlanOnClasses,
  buildProgressionKey,
  resolveEffectiveProgressionMap,
} from '../src/utils/postExamPromotion.js';

const mockClasses = [
  {
    classId: 'class-five',
    className: 'Class Five',
    branchId: 'primary',
    students: [
      { studentId: 's5-1', id: 's5-1', name: 'Amina', roll: '15', group: 'General', status: 'active' },
      { studentId: 's5-2', id: 's5-2', name: 'Babul', roll: '07', group: 'General', status: 'active' },
      { studentId: 's5-3', id: 's5-3', name: 'Champa', roll: '21', group: 'General', status: 'active' },
      { studentId: 's5-4', id: 's5-4', name: 'Dina', roll: '11', group: 'General', status: 'active' },
    ],
  },
  {
    classId: 'class-six',
    className: 'Class Six',
    branchId: 'secondary',
    students: [
      { studentId: 's6-ret', id: 's6-ret', name: 'ExistingSix', roll: '02', group: 'General', status: 'active' },
    ],
  },
  {
    classId: 'class-ten',
    className: 'Class Ten',
    branchId: 'secondary',
    students: [
      { studentId: 's10-1', id: 's10-1', name: 'Farhan', roll: '03', group: 'Science', status: 'active' },
    ],
  },
  {
    classId: 'class-eleven',
    className: 'Class Eleven',
    branchId: 'college',
    students: [],
  },
  {
    classId: 'class-twelve',
    className: 'Class Twelve',
    branchId: 'college',
    students: [
      { studentId: 's12-1', id: 's12-1', name: 'Gazi', roll: '01', group: 'Science', status: 'active' },
    ],
  },
];

const participantsClassFive = [
  { key: 's5-1', studentId: 's5-1', name: 'Amina', roll: '15', group: 'General', isComplete: true, status: 'Pass', averageMarks: 92, averageGpa: 5.0, position: 1, subjects: [] },
  { key: 's5-2', studentId: 's5-2', name: 'Babul', roll: '07', group: 'General', isComplete: true, status: 'Pass', averageMarks: 85, averageGpa: 5.0, position: 2, subjects: [] },
  { key: 's5-3', studentId: 's5-3', name: 'Champa', roll: '21', group: 'General', isComplete: true, status: 'Pass', averageMarks: 85, averageGpa: 5.0, position: 2, subjects: [] },
  { key: 's5-4', studentId: 's5-4', name: 'Dina', roll: '11', group: 'General', isComplete: true, status: 'Fail', averageMarks: 30, averageGpa: 0.0, position: null, subjects: [] },
];

// 1. Dynamic progression map (no hardcoding)
const progMap = buildDefaultProgressionMap(mockClasses);
assert.equal(progMap[buildProgressionKey('primary', 'Class Five')].targetClassName, 'Class Six');
assert.equal(progMap[buildProgressionKey('primary', 'Class Five')].targetBranchId, 'secondary');
assert.equal(progMap[buildProgressionKey('primary', 'Class Five')].isCrossBranch, true);
assert.equal(progMap[buildProgressionKey('secondary', 'Class Ten')].targetClassName, 'Class Eleven');
assert.equal(progMap[buildProgressionKey('secondary', 'Class Ten')].targetBranchId, 'college');
assert.equal(progMap[buildProgressionKey('college', 'Class Twelve')].isGraduating, true);

// 2. Tied ranks produce unique sequential rolls with deterministic tie-breaker (old roll asc)
const { newRollByStudentId, tiedKeys } = buildRankBasedRollPlan({ evaluatedParticipants: participantsClassFive });
assert.equal(newRollByStudentId.get('s5-1').newRoll, '01');
assert.equal(newRollByStudentId.get('s5-2').newRoll, '02'); // roll 07 < roll 21
assert.equal(newRollByStudentId.get('s5-3').newRoll, '03');
assert.equal(newRollByStudentId.has('s5-4'), false); // failed -> no arbitrary roll
assert.equal(tiedKeys.has('s5-2'), true);
assert.equal(tiedKeys.has('s5-3'), true);

// 3. Test A: Both ON detects conflict with existing Class Six roll 02
const examBoth = {
  examId: 'exam-5-final',
  name: 'Class 5 Final 2026',
  targetClass: 'Class Five',
  branchId: 'primary',
  academicSession: '2026',
  postExamActions: { rankPromotionEnabled: true, classPromotionEnabled: true },
};
const previewConflict = buildPostExamPromotionPreview({
  exam: examBoth,
  evaluatedParticipants: participantsClassFive,
  classes: mockClasses,
  eligibilityMode: PROMOTION_ELIGIBILITY_MODES.PASSED_ONLY,
  autoResolveConflicts: false,
});
assert.equal(previewConflict.conflicts.length, 1);
assert.equal(previewConflict.isReadyToExecute, false);

// With auto-resolve enabled -> zero conflicts & ready to execute
const previewBoth = buildPostExamPromotionPreview({
  exam: examBoth,
  evaluatedParticipants: participantsClassFive,
  classes: mockClasses,
  eligibilityMode: PROMOTION_ELIGIBILITY_MODES.PASSED_ONLY,
  autoResolveConflicts: true,
});
assert.equal(previewBoth.conflicts.length, 0);
assert.equal(previewBoth.isReadyToExecute, true);
assert.equal(previewBoth.summary.eligibleForRoll, 3);
assert.equal(previewBoth.summary.eligibleForPromotion, 3);
assert.equal(previewBoth.summary.retained, 1);
assert.equal(previewBoth.summary.crossingBranches, 3);

// Apply Test A
const appliedA = applyPostExamPlanToClasses({ classes: mockClasses, preview: previewBoth, actorName: 'Admin' });
const classFiveAfter = appliedA.nextClasses.find((c) => c.className === 'Class Five');
const classSixAfter = appliedA.nextClasses.find((c) => c.className === 'Class Six');
assert.equal(classFiveAfter.students.length, 1); // Dina retained
assert.equal(classFiveAfter.students[0].studentId, 's5-4');
assert.equal(classSixAfter.students.length, 4); // 1 existing + 3 promoted
const rollsInSix = classSixAfter.students.map((s) => s.roll);
assert.equal(new Set(rollsInSix).size, rollsInSix.length, 'Destination rolls must be unique');

// Rollback Test A
const rolledBack = reversePostExamPlanOnClasses({
  classes: appliedA.nextClasses,
  operation: { operationId: previewBoth.operationId, entries: appliedA.historyEntries },
  actorName: 'Admin',
});
assert.equal(rolledBack.conflicts.length, 0);
assert.equal(rolledBack.restored.length, 3);
assert.equal(rolledBack.nextClasses.find((c) => c.className === 'Class Five').students.length, 4);
assert.equal(rolledBack.nextClasses.find((c) => c.className === 'Class Six').students.length, 1);

// 4. Test B: Rank ONLY keeps students in original class & branch
const examRankOnly = { ...examBoth, postExamActions: { rankPromotionEnabled: true, classPromotionEnabled: false } };
const previewB = buildPostExamPromotionPreview({
  exam: examRankOnly,
  evaluatedParticipants: participantsClassFive,
  classes: mockClasses,
});
assert.equal(previewB.summary.eligibleForRoll, 3);
assert.equal(previewB.summary.eligibleForPromotion, 0);
const appliedB = applyPostExamPlanToClasses({ classes: mockClasses, preview: previewB });
assert.equal(appliedB.nextClasses.find((c) => c.className === 'Class Five').students.length, 4);
assert.equal(appliedB.nextClasses.find((c) => c.className === 'Class Five').students.find((s) => s.studentId === 's5-1').roll, '01');

// 5. Test C: Class ONLY preserves original rolls
const examClassOnly = { ...examBoth, postExamActions: { rankPromotionEnabled: false, classPromotionEnabled: true } };
const previewC = buildPostExamPromotionPreview({
  exam: examClassOnly,
  evaluatedParticipants: participantsClassFive,
  classes: mockClasses,
});
assert.equal(previewC.summary.eligibleForRoll, 0);
assert.equal(previewC.summary.eligibleForPromotion, 3);
assert.equal(previewC.rows.find((r) => r.studentId === 's5-1').newRoll, '15');

// 6. Test D: Both OFF blocks execution
const examOff = { ...examBoth, postExamActions: { rankPromotionEnabled: false, classPromotionEnabled: false } };
const previewD = buildPostExamPromotionPreview({ exam: examOff, evaluatedParticipants: participantsClassFive, classes: mockClasses });
assert.equal(previewD.isReadyToExecute, false);
assert.ok(previewD.blockers.length > 0);

// 7. Test E: Final College class graduates without deletion
const exam12 = {
  examId: 'exam-12-final',
  name: 'HSC Final 2026',
  targetClass: 'Class Twelve',
  branchId: 'college',
  postExamActions: { rankPromotionEnabled: false, classPromotionEnabled: true },
};
const preview12 = buildPostExamPromotionPreview({
  exam: exam12,
  evaluatedParticipants: [{ key: 's12-1', studentId: 's12-1', name: 'Gazi', roll: '01', group: 'Science', isComplete: true, status: 'Pass', averageMarks: 88, averageGpa: 5.0, position: 1, subjects: [] }],
  classes: mockClasses,
});
assert.equal(preview12.summary.graduating, 1);
const applied12 = applyPostExamPlanToClasses({ classes: mockClasses, preview: preview12 });
const gazi = applied12.nextClasses.find((c) => c.className === 'Class Twelve').students[0];
assert.equal(gazi.status, 'graduated');

// 8. Test custom override mapping
const overridden = resolveEffectiveProgressionMap(mockClasses, {
  [buildProgressionKey('primary', 'Class Five')]: {
    sourceBranchId: 'primary',
    sourceClassName: 'Class Five',
    targetBranchId: 'secondary',
    targetClassName: 'Class Ten',
    isGraduating: false,
  },
});
assert.equal(overridden[buildProgressionKey('primary', 'Class Five')].targetClassName, 'Class Ten');
assert.equal(overridden[buildProgressionKey('primary', 'Class Five')].isCustomOverride, true);

console.log('ALL POST-EXAM PROMOTION TESTS PASSED ✅');
