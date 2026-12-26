/**
 * Online SQLite backup using node:sqlite's native backup API.
 *
 *   node server/db/backup.js [dbPath] [destPath]
 *   npm --prefix server run db:backup
 */
const fs = require('node:fs');
const path = require('node:path');

function defaultBackupPath(dbPath, backupDir) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const base = path.basename(dbPath, '.sqlite');
  return path.join(backupDir, `${base}-${stamp}.sqlite`);
}

async function backupDatabase(dbPath, destPath, backupDir) {
  const sqlite = require('node:sqlite');
  const dest = destPath || defaultBackupPath(dbPath, backupDir);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const db = new sqlite.DatabaseSync(dbPath);
  try {
    await sqlite.backup(db, dest);
  } finally {
    db.close();
  }
  return dest;
}

if (require.main === module) {
  const { loadConfig } = require('../config');
  const config = loadConfig();
  const source = process.argv[2] || config.dbPath;
  const dest = process.argv[3] || defaultBackupPath(source, config.backupDir);
  if (!source) {
    console.error('No DB_PATH configured. Provide a path or set DB_PATH in server/.env.');
    process.exit(1);
  }
  backupDatabase(source, dest)
    .then((file) => console.log(`Backup written to ${file}`))
    .catch((error) => {
      console.error(`Backup failed: ${error.message}`);
      process.exit(1);
    });
}

module.exports = { backupDatabase, defaultBackupPath };
