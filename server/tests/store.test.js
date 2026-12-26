const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../app');
const { loadConfig } = require('../config');
const {
  createStore,
  createSqliteStore,
  createStoreForConfig,
  COLLECTION_NAMES,
} = require('../store');

function tempDbPath() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fca-store-'));
  return path.join(dir, 'nested', 'test.sqlite');
}

test('in-memory store exposes all five collections', () => {
  const store = createStore();
  assert.deepEqual(Object.keys(store).sort(), [...COLLECTION_NAMES].sort());
  for (const name of COLLECTION_NAMES) {
    assert.ok(store[name] instanceof Map, `${name} should be a Map`);
  }
});

test('SQLite store implements the same collection interface and persists across reopen', () => {
  const dbPath = tempDbPath();
  const first = createSqliteStore(dbPath);
  try {
    first.budgets.set('alice', { monthlyIncome: 4000 });
    first.expenses.set('alice', [{ id: 'exp-1', amount: 50 }]);
    first.goals.set('alice', [{ id: 'goal-1', name: 'Emergency' }]);
    first.scores.set('alice', [{ game: 'quiz-quest', score: 80 }]);
    first.gameSessions.set('game-1', { completed: false });

    assert.deepEqual(first.budgets.get('alice'), { monthlyIncome: 4000 });
    assert.equal(first.budgets.has('alice'), true);
    assert.equal(first.budgets.has('bob'), false);
    assert.equal(first.budgets.size, 1);
    assert.deepEqual(first.budgets.keys(), ['alice']);
    assert.deepEqual([...first.budgets.entries()], [['alice', { monthlyIncome: 4000 }]]);
    assert.equal(first.expenses.delete('alice'), true);
    assert.equal(first.expenses.delete('alice'), false);
    first.expenses.set('alice', [{ id: 'exp-2', amount: 75 }]);
  } finally {
    first.close();
  }

  const second = createSqliteStore(dbPath);
  try {
    assert.deepEqual(second.budgets.get('alice'), { monthlyIncome: 4000 });
    assert.deepEqual(second.expenses.get('alice'), [{ id: 'exp-2', amount: 75 }]);
    assert.deepEqual(second.goals.get('alice'), [{ id: 'goal-1', name: 'Emergency' }]);
    assert.deepEqual(second.scores.get('alice'), [{ game: 'quiz-quest', score: 80 }]);
    assert.deepEqual(second.gameSessions.get('game-1'), { completed: false });
  } finally {
    second.close();
  }
});

test('createStoreForConfig selects in-memory when dbPath is empty', () => {
  const result = createStoreForConfig({ dbPath: '' });
  assert.equal(result.persistent, false);
  assert.ok(result.store.budgets instanceof Map);
});

test('API data survives an app restart when backed by SQLite', async () => {
  const dbPath = tempDbPath();
  const config = loadConfig({
    NODE_ENV: 'test',
    OPENAI_API_KEY: '',
    NEWS_API_KEY: '',
    ALPHA_VANTAGE_API_KEY: '',
  });

  const firstStore = createSqliteStore(dbPath);
  const firstApp = createApp({ config, store: firstStore });
  const firstServer = await new Promise((resolve) => {
    const s = firstApp.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port1 = firstServer.address().port;

  try {
    const seed = await fetch(`http://127.0.0.1:${port1}/api/dashboard/sample`, {
      method: 'POST',
      headers: { 'x-user-id': 'persist-user' },
    });
    assert.equal(seed.status, 200);
    const body = await seed.json();
    assert.equal(body.hasBudget, true);
    assert.ok(body.goals.length >= 1);
  } finally {
    await new Promise((resolve) => firstServer.close(resolve));
    firstStore.close();
  }

  const secondStore = createSqliteStore(dbPath);
  const secondApp = createApp({ config, store: secondStore });
  const secondServer = await new Promise((resolve) => {
    const s = secondApp.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port2 = secondServer.address().port;

  try {
    const res = await fetch(`http://127.0.0.1:${port2}/api/dashboard/summary/persist-user`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.hasBudget, true);
    assert.equal(body.totals.monthlyIncome, 5000);
    assert.ok(body.goals.length >= 1);
    assert.ok(body.recentExpenses.length >= 1);
  } finally {
    await new Promise((resolve) => secondServer.close(resolve));
    secondStore.close();
  }
});
