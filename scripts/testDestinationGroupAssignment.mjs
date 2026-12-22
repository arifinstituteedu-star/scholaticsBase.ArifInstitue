import assert from 'node:assert/strict';
import {
  GROUP_ASSIGNMENT_MODES,
  POST_EXAM_OPERATION_TYPES,
  PROMOTION_ELIGIBILITY_MODES,
  PROMOTION_ROLL_STRATEGIES,
  applyClassPromotionToClasses,
  applyRollRearrangementToClasses,
  buildClassPromotionPreview,
  buildProgressionKey,
  buildRollRearrangementPreview,
  getDestinationClassGroups,
  reversePostExamPlanOnClasses,
  validateDestinationGroupId,
} from '../src/utils/postExamPromotion.js';

const baseClasses = [
  {
    classId: 'cls-8',
    className: 'Class Eight',
    branchId: 'secondary',
    groups: [],
    students: [
      { studentId: 'st-8-1', id: 'st-8-1', name: 'Amina', roll: '01', group: 'General', groupId: 'general', section: 'General', status: 'active' },
      { studentId: 'st-8-2', id: 'st-8-2', name: 'Babul', roll: '02', group: 'General', groupId: 'general', section: 'General', status: 'active' },
    ],
  },
  {
    classId: 'cls-9',
    className: 'Class Nine',
    branchId: 'secondary',
    groups: [
      { groupId: 'sec-9-sci', groupName: 'Science', isActive: true },
      { groupId: 'sec-9-hum', groupName: 'Humanities', isActive: true },
      { groupId: 'sec-9-bus', groupName: 'Business Studies', isActive: true },
    ],
    students: [
      { studentId: 'st-9-1', id: 'st-9-1', name: 'Karim', roll: '01', group: 'Humanities', groupId: 'sec-9-hum', section: 'Humanities', status: 'active' },
      { studentId: 'st-9-2', id: 'st-9-2', name: 'Lamia', roll: '02', group: 'Science', groupId: 'sec-9-sci', section: 'Science', status: 'active' },
      { studentId: 'st-9-3', id: 'st-9-3', name: 'Mina', roll: '03', group: 'Business Studies', groupId: 'sec-9-bus', section: 'Business Studies', status: 'active' },
    ],
  },
  {
    classId: 'cls-10',
    className: 'Class Ten',
    branchId: 'secondary',
    groups: [
      { groupId: 'sec-10-sci', groupName: 'Science', isActive: true },
      { groupId: 'sec-10-hum', groupName: 'Humanities', isActive: true },
      { groupId: 'sec-10-bus', groupName: 'Business Studies', isActive: true },
      { groupId: 'sec-10-old', groupName: 'Deprecated Group', isActive: false },
    ],
    students: [
      { studentId: 'st-10-ex', id: 'st-10-ex', name: 'Existing Ten', roll: '01', group: 'Science', groupId: 'sec-10-sci', section: 'Science', status: 'active' },
    ],
  },
  {
    classId: 'cls-11-col',
    className: 'Class Eleven',
    branchId: 'college',
    groups: [
      { groupId: 'col-11-sci', groupName: 'Science', isActive: true },
      { groupId: 'col-11-arts', groupName: 'Humanities', isActive: true },
    ],
    students: [],
  },
  {
    classId: 'cls-ungrouped',
    className: 'Class Seven',
    branchId: 'secondary',
    groups: [],
    students: [],
  },
];

const participantsNine = [
  { key: 'st-9-1', studentId: 'st-9-1', name: 'Karim', roll: '01', group: 'Humanities', groupId: 'sec-9-hum', isComplete: true, status: 'Pass', averageMarks: 82, averageGpa: 4.5, position: 2, subjects: [] },
  { key: 'st-9-2', studentId: 'st-9-2', name: 'Lamia', roll: '02', group: 'Science', groupId: 'sec-9-sci', isComplete: true, status: 'Pass', averageMarks: 95, averageGpa: 5.0, position: 1, subjects: [] },
  { key: 'st-9-3', studentId: 'st-9-3', name: 'Mina', roll: '03', group: 'Business Studies', groupId: 'sec-9-bus', isComplete: true, status: 'Pass', averageMarks: 78, averageGpa: 4.0, position: 3, subjects: [] },
];

const examNine = {
  examId: 'exam-9-annual',
  name: 'Class Nine Annual 2026',
  targetClass: 'Class Nine',
  branchId: 'secondary',
  academicSession: '2026',
};

// TEST 1: Retrieve active destination groups dynamically (excluding inactive groups)
{
  const groups = getDestinationClassGroups(baseClasses, 'secondary', 'Class Ten');
  assert.deepEqual(groups.map((g) => g.groupId), ['sec-10-sci', 'sec-10-hum', 'sec-10-bus']);
  assert.equal(groups.some((g) => g.groupName === 'Deprecated Group'), false, 'Inactive group must not be returned');
  console.log('TEST 1 PASSED: Dynamic active destination group retrieval');
}

// TEST 2: Single destination group mode persists actual groupId & groupName
{
  const preview = buildClassPromotionPreview({
    exam: examNine,
    evaluatedParticipants: participantsNine,
    classes: baseClasses,
    groupAssignmentMode: GROUP_ASSIGNMENT_MODES.SINGLE,
    targetGroupId: 'sec-10-hum',
    requireGroupSelection: true,
    rollStrategy: PROMOTION_ROLL_STRATEGIES.KEEP_EXISTING,
    targetSession: '2027',
  });
  assert.equal(preview.isReadyToExecute, true);
  assert.equal(preview.blockers.length, 0);
  assert.equal(preview.targetGroupName, 'Humanities');
  assert.ok(preview.rows.every((r) => r.newGroupId === 'sec-10-hum' && r.newGroup === 'Humanities'));

  const applied = applyClassPromotionToClasses({ classes: baseClasses, preview, actorName: 'Admin' });
  const c10 = applied.nextClasses.find((c) => c.classId === 'cls-10');
  const karim = c10.students.find((s) => s.studentId === 'st-9-1');
  const lamia = c10.students.find((s) => s.studentId === 'st-9-2');
  assert.equal(karim.groupId, 'sec-10-hum');
  assert.equal(karim.group, 'Humanities');
  assert.equal(karim.section, 'Humanities');
  assert.equal(karim.classId, 'cls-10');
  assert.equal(lamia.groupId, 'sec-10-hum');
  assert.equal(lamia.group, 'Humanities');
  console.log('TEST 2 PASSED: Single destination group assignment & persistence');
}

// TEST 3: Missing destination group blocks promotion when requireGroupSelection is true
{
  const preview = buildClassPromotionPreview({
    exam: examNine,
    evaluatedParticipants: participantsNine,
    classes: baseClasses,
    groupAssignmentMode: GROUP_ASSIGNMENT_MODES.SINGLE,
    targetGroupId: '',
    requireGroupSelection: true,
  });
  assert.equal(preview.isReadyToExecute, false);
  assert.ok(preview.blockers.length > 0);
  assert.equal(preview.summary.groupConflicts, 3);
  console.log('TEST 3 PASSED: Missing destination group blocked (never silently defaults)');
}

// TEST 4: Cross-class group ID rejected when destination class changes
{
  const check = validateDestinationGroupId(baseClasses, 'college', 'Class Eleven', 'sec-10-sci');
  assert.equal(check.valid, false);
  const preview = buildClassPromotionPreview({
    exam: examNine,
    evaluatedParticipants: participantsNine,
    classes: baseClasses,
    customProgressionMappings: {
      [buildProgressionKey('secondary', 'Class Nine')]: {
        sourceBranchId: 'secondary',
        sourceClassName: 'Class Nine',
        targetBranchId: 'college',
        targetClassName: 'Class Eleven',
        isGraduating: false,
      },
    },
    groupAssignmentMode: GROUP_ASSIGNMENT_MODES.SINGLE,
    targetGroupId: 'sec-10-sci',
    requireGroupSelection: true,
  });
  assert.equal(preview.isReadyToExecute, false);
  assert.ok(preview.blockers.length > 0);
  console.log('TEST 4 PASSED: Invalid/stale group ID from another class rejected');
}

// TEST 5: Multiple source groups mapped independently (including non-matching names)
{
  const preview = buildClassPromotionPreview({
    exam: examNine,
    evaluatedParticipants: participantsNine,
    classes: baseClasses,
    groupAssignmentMode: GROUP_ASSIGNMENT_MODES.MAP_BY_SOURCE,
    groupMappings: {
      'sec-9-hum': 'sec-10-sci', // Cross-mapping Humanities -> Science
      'sec-9-sci': 'sec-10-hum', // Cross-mapping Science -> Humanities
      'sec-9-bus': 'sec-10-bus',
    },
    rollStrategy: PROMOTION_ROLL_STRATEGIES.SEQUENTIAL,
    requireGroupSelection: true,
    targetSession: '2027',
  });
  assert.equal(preview.isReadyToExecute, true, `Unexpected blockers: ${preview.blockers.join('; ')}`);
  const karimRow = preview.rows.find((r) => r.studentId === 'st-9-1');
  const lamiaRow = preview.rows.find((r) => r.studentId === 'st-9-2');
  const minaRow = preview.rows.find((r) => r.studentId === 'st-9-3');
  assert.equal(karimRow.newGroupId, 'sec-10-sci');
  assert.equal(lamiaRow.newGroupId, 'sec-10-hum');
  assert.equal(minaRow.newGroupId, 'sec-10-bus');

  const applied = applyClassPromotionToClasses({ classes: baseClasses, preview, actorName: 'Admin' });
  const c10 = applied.nextClasses.find((c) => c.classId === 'cls-10');
  assert.equal(c10.students.find((s) => s.studentId === 'st-9-1').groupId, 'sec-10-sci');
  assert.equal(c10.students.find((s) => s.studentId === 'st-9-2').groupId, 'sec-10-hum');
  assert.equal(c10.students.find((s) => s.studentId === 'st-9-3').groupId, 'sec-10-bus');
  console.log('TEST 5 PASSED: Source-group-to-destination-group mapping');
}

// TEST 6: Missing one source group mapping blocks promotion
{
  const preview = buildClassPromotionPreview({
    exam: examNine,
    evaluatedParticipants: participantsNine,
    classes: baseClasses,
    groupAssignmentMode: GROUP_ASSIGNMENT_MODES.MAP_BY_SOURCE,
    groupMappings: {
      'sec-9-hum': 'sec-10-hum',
      'sec-9-sci': 'sec-10-sci',
      // sec-9-bus intentionally missing
    },
    requireGroupSelection: true,
  });
  assert.equal(preview.isReadyToExecute, false);
  assert.deepEqual(preview.unresolvedGroupMappings, ['Business Studies']);
  console.log('TEST 6 PASSED: Missing source group mapping detected & blocked');
}

// TEST 7: Individual student override in preview validated & persisted
{
  const preview = buildClassPromotionPreview({
    exam: examNine,
    evaluatedParticipants: participantsNine,
    classes: baseClasses,
    groupAssignmentMode: GROUP_ASSIGNMENT_MODES.SINGLE,
    targetGroupId: 'sec-10-hum',
    studentGroupOverrides: { 'st-9-2': 'sec-10-sci' },
    rollStrategy: PROMOTION_ROLL_STRATEGIES.SEQUENTIAL,
    requireGroupSelection: true,
  });
  assert.equal(preview.isReadyToExecute, true);
  assert.equal(preview.rows.find((r) => r.studentId === 'st-9-2').newGroupId, 'sec-10-sci');
  assert.equal(preview.rows.find((r) => r.studentId === 'st-9-2').isGroupOverridden, true);
  assert.equal(preview.rows.find((r) => r.studentId === 'st-9-1').newGroupId, 'sec-10-hum');
  console.log('TEST 7 PASSED: Per-student destination group override');
}

// TEST 8: Destination class with NO active groups assigns ungrouped cleanly
{
  const preview = buildClassPromotionPreview({
    exam: {
      examId: 'exam-8-to-7',
      name: 'Test Ungrouped',
      targetClass: 'Class Eight',
      branchId: 'secondary',
      academicSession: '2026',
    },
    evaluatedParticipants: [
      { key: 'st-8-1', studentId: 'st-8-1', name: 'Amina', roll: '01', group: 'General', groupId: 'general', isComplete: true, status: 'Pass', averageMarks: 80, averageGpa: 4.5, position: 1, subjects: [] },
    ],
    classes: baseClasses,
    customProgressionMappings: {
      [buildProgressionKey('secondary', 'Class Eight')]: {
        sourceBranchId: 'secondary',
        sourceClassName: 'Class Eight',
        targetBranchId: 'secondary',
        targetClassName: 'Class Seven',
        isGraduating: false,
      },
    },
    requireGroupSelection: true,
  });
  assert.equal(preview.destinationGroups.length, 0);
  assert.equal(preview.isReadyToExecute, true);
  assert.equal(preview.rows[0].newGroupId, '');
  console.log('TEST 8 PASSED: Ungrouped destination class handled cleanly');
}

// TEST 9: Roll collision detection scoped by DESTINATION group (not source group)
{
  // Existing Ten student has roll '01' in Science (sec-10-sci).
  // Karim has roll '01' in Humanities (sec-9-hum).
  // Promoting Karim to Science with KEEP_EXISTING MUST detect collision on Roll '01'.
  const preview = buildClassPromotionPreview({
    exam: examNine,
    evaluatedParticipants: [participantsNine[0]], // Karim, roll '01', Humanities
    classes: baseClasses,
    groupAssignmentMode: GROUP_ASSIGNMENT_MODES.SINGLE,
    targetGroupId: 'sec-10-sci',
    rollStrategy: PROMOTION_ROLL_STRATEGIES.KEEP_EXISTING,
    requireGroupSelection: true,
  });
  assert.equal(preview.conflicts.length, 1);
  assert.equal(preview.isReadyToExecute, false);

  // Promoting Karim to Humanities (no roll '01' there) MUST NOT conflict!
  const previewNoConflict = buildClassPromotionPreview({
    exam: examNine,
    evaluatedParticipants: [participantsNine[0]],
    classes: baseClasses,
    groupAssignmentMode: GROUP_ASSIGNMENT_MODES.SINGLE,
    targetGroupId: 'sec-10-hum',
    rollStrategy: PROMOTION_ROLL_STRATEGIES.KEEP_EXISTING,
    requireGroupSelection: true,
  });
  assert.equal(previewNoConflict.conflicts.length, 0);
  assert.equal(previewNoConflict.isReadyToExecute, true);
  console.log('TEST 9 PASSED: Roll collision detection scoped by destination group');
}

// TEST 10: History records old/new groupId & groupName; rollback restores original group
{
  const preview = buildClassPromotionPreview({
    exam: examNine,
    evaluatedParticipants: participantsNine,
    classes: baseClasses,
    groupAssignmentMode: GROUP_ASSIGNMENT_MODES.SINGLE,
    targetGroupId: 'sec-10-sci',
    rollStrategy: PROMOTION_ROLL_STRATEGIES.SEQUENTIAL,
    requireGroupSelection: true,
    targetSession: '2027',
  });
  const applied = applyClassPromotionToClasses({ classes: baseClasses, preview, actorName: 'Admin' });
  const karimHist = applied.historyEntries.find((e) => e.studentId === 'st-9-1');
  assert.equal(karimHist.oldGroupId, 'sec-9-hum');
  assert.equal(karimHist.oldGroup, 'Humanities');
  assert.equal(karimHist.newGroupId, 'sec-10-sci');
  assert.equal(karimHist.newGroup, 'Science');

  const rolledBack = reversePostExamPlanOnClasses({
    classes: applied.nextClasses,
    operation: {
      operationId: preview.operationId,
      operationType: POST_EXAM_OPERATION_TYPES.CLASS_PROMOTION,
      entries: applied.historyEntries,
    },
    actorName: 'Admin',
  });
  assert.equal(rolledBack.conflicts.length, 0);
  const c9 = rolledBack.nextClasses.find((c) => c.classId === 'cls-9');
  const karimRestored = c9.students.find((s) => s.studentId === 'st-9-1');
  assert.ok(karimRestored, 'Karim must return to Class Nine');
  assert.equal(karimRestored.groupId, 'sec-9-hum');
  assert.equal(karimRestored.group, 'Humanities');
  assert.equal(karimRestored.section, 'Humanities');
  assert.equal(karimRestored.classId, 'cls-9');
  console.log('TEST 10 PASSED: Promotion history & rollback preserve/restore group assignments');
}

// TEST 11: Independent Roll Rearrangement requires NO group config & leaves groups untouched
{
  const rollPreview = buildRollRearrangementPreview({
    exam: examNine,
    evaluatedParticipants: participantsNine,
    classes: baseClasses,
  });
  assert.equal(rollPreview.isReadyToExecute, true);
  const applied = applyRollRearrangementToClasses({ classes: baseClasses, preview: rollPreview, actorName: 'Admin' });
  const c9 = applied.nextClasses.find((c) => c.classId === 'cls-9');
  assert.equal(c9.students.find((s) => s.studentId === 'st-9-1').groupId, 'sec-9-hum');
  assert.equal(c9.students.find((s) => s.studentId === 'st-9-2').groupId, 'sec-9-sci');
  assert.equal(c9.students.find((s) => s.studentId === 'st-9-3').groupId, 'sec-9-bus');
  console.log('TEST 11 PASSED: Independent Roll Rearrangement unaffected by group assignment');
}

console.log('\nALL 11 DESTINATION GROUP ASSIGNMENT TESTS PASSED ✅');
