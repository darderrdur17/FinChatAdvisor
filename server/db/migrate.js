/**
 * Versioned SQLite migration runner.
 *
 *   const { runMigrations } = require('./migrate');
 *   runMigrations(db);           // called automatically by createSqliteStore
 *   node server/db/migrate.js [dbPath]
 */
const fs = require('node:fs');
const path = require('node:path');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

function runMigrations(db, dir = MIGRATIONS_DIR) {
  db.exec(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    )`,
  );

  const applied = new Set(
    db
      .prepare('SELECT name FROM schema_migrations')
      .all()
      .map((row) => row.name),
  );
  const files = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.sql'))
    .sort();
  const newlyApplied = [];

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(sql);
      db.prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)').run(
        file,
        new Date().toISOString(),
      );
      db.exec('COMMIT');
      newlyApplied.push(file);
    } catch (error) {
      db.exec('ROLLBACK');
      throw new Error(`Migration ${file} failed: ${error.message}`);
    }
  }

  return newlyApplied;
}

function migrate(dbPath) {
  const { DatabaseSync } = require('node:sqlite');
  if (dbPath !== ':memory:') fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    return runMigrations(db);
  } finally {
    db.close();
  }
}

if (require.main === module) {
  const { loadConfig } = require('../config');
  const target = process.argv[2] || loadConfig().dbPath;
  if (!target) {
    console.error('No DB_PATH configured. Provide a path or set DB_PATH in server/.env.');
    process.exit(1);
  }
  const applied = migrate(target);
  console.log(
    applied.length ? `Applied migrations: ${applied.join(', ')}` : 'Database is up to date.',
  );
}

module.exports = { runMigrations, migrate, MIGRATIONS_DIR };
