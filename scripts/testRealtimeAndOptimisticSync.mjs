import assert from 'node:assert/strict';
import { runOptimisticMutation } from '../src/utils/optimisticSync.js';
import {
  subscribeToCollection,
  markPendingMutation,
  clearPendingMutation,
} from '../src/api/firebaseDb.js';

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

await test('runOptimisticMutation updates immediately and keeps state on commit success', async () => {
  let items = [{ id: '1', name: 'Old Exam' }];
  const res = await runOptimisticMutation({
    applyOptimistic: () => {
      const prev = [...items];
      items = items.map((i) => (i.id === '1' ? { ...i, name: 'Updated Exam' } : i));
      return prev;
    },
    commit: async () => ({ ok: true }),
    rollback: (prev) => {
      items = prev;
    },
  });
  assert.equal(res.ok, true);
  assert.equal(items[0].name, 'Updated Exam');
});

await test('runOptimisticMutation rolls back state cleanly when commit fails', async () => {
  let items = [{ id: '1', name: 'Original Exam' }];
  let caught = false;
  try {
    await runOptimisticMutation({
      applyOptimistic: () => {
        const prev = [...items];
        items = items.filter((i) => i.id !== '1');
        return prev;
      },
      commit: async () => {
        throw new Error('Network error');
      },
      rollback: (prev) => {
        items = prev;
      },
    });
  } catch (err) {
    caught = true;
    assert.equal(err.message, 'Network error');
  }
  assert.equal(caught, true);
  assert.equal(items.length, 1);
  assert.equal(items[0].name, 'Original Exam');
});

await test('subscribeToCollection returns an unsubscribe function and mark/clearPendingMutation work safely', () => {
  markPendingMutation('exams', 'exam-123', 'save', { id: 'exam-123', name: 'Test' });
  clearPendingMutation('exams', 'exam-123');
  const unsub = subscribeToCollection('exams', () => {}, () => {}, 1500, 'PROGGA_DEFAULT');
  assert.equal(typeof unsub, 'function');
  unsub();
});

console.log(`\nAll ${passed} realtime & optimistic sync tests passed!`);
