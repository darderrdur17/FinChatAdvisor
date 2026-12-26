require('dotenv').config();
const { loadConfig } = require('./config');
const { createApp } = require('./app');
const { createStoreForConfig } = require('./store');
const { createLogger } = require('./lib/logger');

const config = loadConfig();
const logger = createLogger();
const { store, persistent } = createStoreForConfig(config);
const app = createApp({ config, store, logger });

const server = app.listen(config.port, () => {
  logger.info('server_started', {
    port: config.port,
    environment: config.nodeEnv,
    storage: persistent ? 'sqlite' : 'memory',
    features: {
      ai: Boolean(config.openaiApiKey),
      news: Boolean(config.newsApiKey),
      market: Boolean(config.alphaVantageApiKey),
      authRequired: config.requireAuth,
    },
  });
});

function shutdown(signal) {
  logger.info('server_shutdown', { signal });
  server.close(() => {
    store.close?.();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
