const crypto = require('node:crypto');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { loadConfig } = require('./config');
const { createHttpClient } = require('./lib/httpClient');
const { createLogger } = require('./lib/logger');
const { createStore } = require('./store');
const { createChatRouter } = require('./routes/chat');
const { createNewsRouter } = require('./routes/news');
const { createGamesRouter } = require('./routes/games');
const { createDashboardRouter } = require('./routes/dashboard');
const { createAuthRouter } = require('./routes/auth');
const { createErrorRouter } = require('./routes/errors');
const { attachAuth, requireAuth } = require('./lib/auth');
const newsService = require('./services/news');

const LOCAL_HOSTNAMES = ['localhost', '127.0.0.1', 'exp.host'];

function isPrivateLan(hostname) {
  return (
    /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
  );
}

function buildCorsOptions(config) {
  return {
    origin(origin, callback) {
      // Native apps, curl and server-to-server calls send no Origin header.
      if (!origin) return callback(null, true);
      if (config.clientOrigins.includes(origin)) return callback(null, true);
      if (!config.isProduction) {
        try {
          const { hostname } = new URL(origin);
          if (LOCAL_HOSTNAMES.includes(hostname) || isPrivateLan(hostname))
            return callback(null, true);
        } catch (error) {
          // fall through: treat as disallowed
        }
      }
      return callback(null, false);
    },
    credentials: true,
  };
}

function createChatCompletion(config) {
  if (!config.openaiApiKey) return null;
  // Required lazily so offline installs/tests never construct a client.
  const OpenAI = require('openai');
  const client = new OpenAI({ apiKey: config.openaiApiKey, timeout: 20000, maxRetries: 1 });
  // After an auth/quota error, skip the network for a few minutes so chat
  // stays snappy in offline mode instead of waiting on every request.
  let cooldownUntil = 0;

  return async (messages) => {
    if (Date.now() < cooldownUntil) return null;
    try {
      const completion = await client.chat.completions.create({
        model: config.openaiModel,
        messages,
        max_tokens: 500,
        temperature: 0.7,
        presence_penalty: 0.1,
        frequency_penalty: 0.1,
      });
      return completion.choices?.[0]?.message?.content || null;
    } catch (error) {
      if ([401, 403, 429].includes(error.status)) cooldownUntil = Date.now() + 5 * 60 * 1000;
      throw error;
    }
  };
}

/**
 * Build the Express app. Dependencies are injectable so tests can use a fake
 * clock, fake HTTP client and fake AI completion.
 */
function createApp(options = {}) {
  const config = options.config || loadConfig();
  const store = options.store || createStore();
  const http = options.http || createHttpClient();
  const clock = options.now || (() => new Date());
  const random = options.random || Math.random;
  const getCompletion =
    'chatCompletion' in options ? options.chatCompletion : createChatCompletion(config);
  const logger = options.logger || createLogger({ now: clock });

  let marketContextCache = null;
  const getMarketContext = async () => {
    const current = Date.now();
    if (marketContextCache && current - marketContextCache.timestamp < 5 * 60 * 1000) {
      return marketContextCache.data;
    }
    const [market, financial] = await Promise.all([
      newsService.fetchMarketData({ apiKey: config.alphaVantageApiKey, http }),
      newsService.fetchFinancialNews({ apiKey: config.newsApiKey, http, now: current }),
    ]);
    const data = { ...market, articles: financial.articles.slice(0, 3) };
    marketContextCache = { timestamp: current, data };
    return data;
  };

  const app = express();
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: config.isProduction ? undefined : false,
      crossOriginEmbedderPolicy: config.isProduction ? undefined : false,
    }),
  );
  app.use(cors(buildCorsOptions(config)));

  if (!config.isTest) {
    app.use(
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: config.requestLimit,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many requests from this IP, please try again later.' },
        skip: () => config.nodeEnv === 'development',
      }),
    );

    // Credential endpoints get a tighter budget so password guessing is slow.
    const credentialLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: config.authRequestLimit,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many sign-in attempts from this IP, please try again later.' },
      skip: () => config.nodeEnv === 'development',
    });
    app.use('/api/auth', (req, res, next) => {
      if (req.method === 'POST' && (req.path === '/login' || req.path === '/register')) {
        return credentialLimiter(req, res, next);
      }
      return next();
    });

    // Crash reports are public, so cap how often one client can write to the log.
    app.use(
      '/api/errors',
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: config.errorReportLimit,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many error reports from this IP, please try again later.' },
        skip: () => config.nodeEnv === 'development',
      }),
    );
  }
  app.use((req, res, next) => {
    const incoming = req.headers['x-request-id'];
    req.id =
      typeof incoming === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(incoming)
        ? incoming
        : crypto.randomUUID();
    res.setHeader('X-Request-Id', req.id);
    const log = logger.child({ requestId: req.id });
    req.log = log;
    if (!config.isTest) {
      const started = Date.now();
      res.on('finish', () => {
        log.info('http_request', {
          method: req.method,
          path: req.path,
          status: res.statusCode,
          durationMs: Date.now() - started,
        });
      });
    }
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/health', (req, res) => {
    res.json({
      status: 'OK',
      timestamp: new Date(clock()).toISOString(),
      service: 'FinChatAdvisor API',
      environment: config.nodeEnv,
      features: {
        ai: Boolean(config.openaiApiKey),
        news: Boolean(config.newsApiKey),
        market: Boolean(config.alphaVantageApiKey),
        authRequired: config.requireAuth,
      },
    });
  });

  app.use('/api', attachAuth({ store, now: clock }));
  app.use('/api/auth', createAuthRouter({ store, now: clock }));
  app.use('/api/errors', createErrorRouter());

  if (config.requireAuth) {
    app.use(['/api/chat', '/api/games', '/api/dashboard'], requireAuth());
  }

  app.use('/api/chat', createChatRouter({ getCompletion, getMarketContext }));
  app.use('/api/news', createNewsRouter({ config, http, now: () => new Date(clock()).getTime() }));
  app.use('/api/games', createGamesRouter({ store, now: clock, random }));
  app.use('/api/dashboard', createDashboardRouter({ store, now: clock }));

  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // Central error handler: every thrown HttpError becomes a consistent JSON body.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
    const status = err.status || 500;
    if (status >= 500) (req.log || logger).error('unhandled_error', { error: err });
    return res.status(status).json({
      error:
        status >= 500 && config.isProduction
          ? 'Internal server error'
          : err.message || 'Something went wrong',
      ...(err.details ? { details: err.details } : {}),
    });
  });

  return app;
}

module.exports = { createApp, buildCorsOptions };
