const assert = require('assert');

const run = async () => {
  const state = await import('../services/features/tour/state.mjs');

  const memory = new Map();
  const storage = {
    getItem: key => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, value),
  };

  assert.strictEqual(state.CURRENT_TOUR_VERSION, 1);

  const created = state.createTourState('completed', 1, new Date('2026-01-01T00:00:00.000Z'));
  assert.deepStrictEqual(created, {
    version: 1,
    status: 'completed',
    updatedAt: '2026-01-01T00:00:00.000Z',
  });

  assert.strictEqual(state.writeLocalTourState('user-1', created, storage), true);
  assert.deepStrictEqual(state.readLocalTourState('user-1', storage), created);
  assert.strictEqual(state.readLocalTourState('user-2', storage), null);

  assert.strictEqual(
    state.writeLocalTourState('user-1', created, {
      setItem: () => {
        throw new Error('quota');
      },
    }),
    false
  );

  assert.strictEqual(state.parseTourState('not-json'), null);
  assert.strictEqual(state.parseTourState({ version: -1, status: 'completed' }), null);
  assert.strictEqual(state.parseTourState({ version: 1, status: 'done' }), null);
  assert.strictEqual(state.parseTourState({ version: '1', status: 'skipped' }).status, 'skipped');

  assert.strictEqual(state.serverTourVersion({}), 0);
  assert.strictEqual(state.serverTourVersion({ tour_completed_version: 2 }), 2);

  // Legacy user (no tour field) and brand-new user both auto-start.
  assert.strictEqual(state.shouldAutoStart({ serverVersion: 0, localState: null }), true);
  // Completed/skipped on server for the current version does not auto-start.
  assert.strictEqual(
    state.shouldAutoStart({ serverVersion: 1, localState: null }),
    false
  );
  // Local state also prevents auto-start even if server sync failed.
  assert.strictEqual(
    state.shouldAutoStart({ serverVersion: 0, localState: { version: 1, status: 'skipped' } }),
    false
  );
  // A local version newer than the current tour version also stays completed.
  assert.strictEqual(
    state.shouldAutoStart({ serverVersion: 1, localState: { version: 2, status: 'completed' } }),
    false
  );

  // Local state newer than server is pending sync; equal/lower is not.
  assert.strictEqual(
    state.shouldSyncLocalState(0, { version: 1, status: 'completed' }),
    true
  );
  assert.strictEqual(
    state.shouldSyncLocalState(1, { version: 1, status: 'completed' }),
    false
  );
  assert.strictEqual(
    state.shouldSyncLocalState(2, { version: 1, status: 'completed' }),
    false
  );
  assert.strictEqual(state.shouldSyncLocalState(0, null), false);

  console.log('tour state tests passed');
};

run().catch(err => {
  console.error(err);
  process.exit(1);
});
