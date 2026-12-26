const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { runMigrations, migrate } = require('../db/migrate');
const { backupDatabase } = require('../db/backup');
const { createSqliteStore, COLLECTION_NAMES } = require('../store');

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'fca-dbops-'));
}

test('migrations are idempotent and create every collection table', () => {
  const dbPath = path.join(tempDir(), 'app.sqlite');
  const first = migrate(dbPath);
  assert.deepEqual(first, ['001_initial.sql']);
  const second = migrate(dbPath);
  assert.deepEqual(second, []);

  const db = new DatabaseSync(dbPath);
  try {
    const names = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => row.name);
    for (const table of [...COLLECTION_NAMES, 'schema_migrations']) {
      assert.ok(names.includes(table), `expected table ${table}`);
    }
  } finally {
    db.close();
  }
});

test('runMigrations rejects a broken migration without recording it', () => {
  const dir = tempDir();
  fs.writeFileSync(path.join(dir, '001_bad.sql'), 'CREATE TABLE ok (id TEXT); INVALID SQL;');
  const db = new DatabaseSync(':memory:');
  try {
    assert.throws(() => runMigrations(db, dir), /Migration 001_bad.sql failed/);
    const rows = db.prepare('SELECT name FROM schema_migrations').all();
    assert.equal(rows.length, 0);
  } finally {
    db.close();
  }
});

test('online backup copies data into a valid SQLite file', async () => {
  const dir = tempDir();
  const dbPath = path.join(dir, 'live.sqlite');
  const store = createSqliteStore(dbPath);
  store.budgets.set('alice', { monthlyIncome: 4200 });
  store.close();

  const backupPath = path.join(dir, 'backups', 'copy.sqlite');
  const written = await backupDatabase(dbPath, backupPath);
  assert.equal(written, backupPath);
  assert.ok(fs.existsSync(backupPath));

  const restored = createSqliteStore(backupPath);
  try {
    assert.deepEqual(restored.budgets.get('alice'), { monthlyIncome: 4200 });
  } finally {
    restored.close();
  }
});
