/**
 * Centralised environment configuration.
 * Keeping every process.env read in one place makes the rest of the
 * codebase easy to test (pass a config object instead of mutating env).
 */
const path = require('path');

function parseOrigins(value) {
  return String(value || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';

  const defaultDevOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:19006',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:19006',
  ];

  // DB_PATH=memory opts out of SQLite (useful for ephemeral demos and tests).
  const dbPath =
    env.DB_PATH === 'memory'
      ? ''
      : env.DB_PATH || path.join(__dirname, 'data', 'finchatadvisor.sqlite');

  return {
    nodeEnv,
    isProduction,
    port: Number(env.PORT) || 5001,
    // Comma separated list, e.g. "https://app.example.com,https://www.example.com"
    clientOrigins: isProduction
      ? parseOrigins(env.CLIENT_URL)
      : [...defaultDevOrigins, ...parseOrigins(env.CLIENT_URL)],
    openaiApiKey: env.OPENAI_API_KEY || '',
    openaiModel: env.OPENAI_MODEL || 'gpt-4o-mini',
    newsApiKey: env.NEWS_API_KEY || '',
    alphaVantageApiKey: env.ALPHA_VANTAGE_API_KEY || '',
    requestLimit: env.RATE_LIMIT_MAX ? Number(env.RATE_LIMIT_MAX) : 300,
    authRequestLimit: env.AUTH_RATE_LIMIT_MAX ? Number(env.AUTH_RATE_LIMIT_MAX) : 20,
    errorReportLimit: env.ERROR_REPORT_LIMIT_MAX ? Number(env.ERROR_REPORT_LIMIT_MAX) : 60,
    dbPath,
    backupDir: env.DB_BACKUP_DIR || path.join(__dirname, 'data', 'backups'),
    requireAuth: env.REQUIRE_AUTH === 'true' || isProduction,
    isTest: nodeEnv === 'test',
  };
}

module.exports = { loadConfig };
