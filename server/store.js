/**
 * Data store abstractions.
 *
 * `createStore()` is the in-memory Map store used by tests and ephemeral demos.
 * `createSqliteStore(path)` implements the same minimal collection interface
 * (get / set / delete / entries) backed by SQLite via Node's built-in
 * `node:sqlite` module, so no external native dependency is required.
 *
 * Swapping either into `createApp({ store })` requires no route changes.
 */
const fs = require('fs');
const path = require('path');

const COLLECTION_NAMES = [
  'budgets',
  'expenses',
  'goals',
  'scores',
  'gameSessions',
  'users',
  'authSessions',
];

function createStore() {
  return Object.fromEntries(COLLECTION_NAMES.map((name) => [name, new Map()]));
}

function createSqliteStore(dbPath) {
  let DatabaseSync;
  try {
    ({ DatabaseSync } = require('node:sqlite'));
  } catch (error) {
    throw new Error(
      'SQLite persistence requires Node.js 22.5+ with node:sqlite. Set DB_PATH=memory to use the in-memory store.',
    );
  }

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL');

  const { runMigrations } = require('./db/migrate');
  runMigrations(db);

  function createCollection(table) {
    const select = db.prepare(`SELECT value FROM "${table}" WHERE key = ?`);
    const upsert = db.prepare(
      `INSERT INTO "${table}" (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    );
    const remove = db.prepare(`DELETE FROM "${table}" WHERE key = ?`);
    const selectAll = db.prepare(`SELECT key, value FROM "${table}"`);

    return {
      get(key) {
        const row = select.get(String(key));
        return row ? JSON.parse(row.value) : undefined;
      },
      set(key, value) {
        upsert.run(String(key), JSON.stringify(value));
        return this;
      },
      delete(key) {
        return remove.run(String(key)).changes > 0;
      },
      has(key) {
        return Boolean(select.get(String(key)));
      },
      entries() {
        return selectAll.all().map((row) => [row.key, JSON.parse(row.value)]);
      },
      keys() {
        return selectAll.all().map((row) => row.key);
      },
      values() {
        return selectAll.all().map((row) => JSON.parse(row.value));
      },
      get size() {
        return selectAll.all().length;
      },
    };
  }

  const store = Object.fromEntries(COLLECTION_NAMES.map((name) => [name, createCollection(name)]));
  store.close = () => db.close();
  return store;
}

/** Choose the store for a running server based on config.dbPath. */
function createStoreForConfig(config = {}) {
  if (!config.dbPath) return { store: createStore(), persistent: false };
  try {
    return { store: createSqliteStore(config.dbPath), persistent: true };
  } catch (error) {
    // Falling back to an in-memory store in production would silently discard
    // every user's data on restart, so refuse to start instead.
    if (config.isProduction) {
      throw new Error(
        `SQLite persistence is required in production but failed for "${config.dbPath}": ${error.message}`,
      );
    }
    console.warn(`SQLite unavailable (${error.message}); falling back to in-memory store.`);
    return { store: createStore(), persistent: false };
  }
}

function createId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

module.exports = {
  createStore,
  createSqliteStore,
  createStoreForConfig,
  createId,
  COLLECTION_NAMES,
};
