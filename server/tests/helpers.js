const { createApp } = require('../app');
const { loadConfig } = require('../config');
const { createStore } = require('../store');

/**
 * Boot the real Express app on an ephemeral port with deterministic deps.
 * Tests talk to it over HTTP exactly like the web and mobile clients do.
 */
async function startTestServer(overrides = {}) {
  const baseConfig = loadConfig({
    NODE_ENV: 'test',
    OPENAI_API_KEY: '',
    NEWS_API_KEY: '',
    ALPHA_VANTAGE_API_KEY: '',
  });
  const config = { ...baseConfig, ...(overrides.config || {}) };
  const offlineHttp = { get: async () => Promise.reject(new Error('offline test')) };
  const app = createApp({
    config,
    store: overrides.store || createStore(),
    http: overrides.http || offlineHttp,
    now: overrides.now,
    random: overrides.random,
    chatCompletion: overrides.chatCompletion ?? null,
  });

  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  async function request(method, path, body, headers = {}) {
    const hasBody = body !== undefined;
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: hasBody ? JSON.stringify(body) : undefined,
    });
    let json = null;
    try {
      json = await response.json();
    } catch (error) {
      // non-JSON response: leave as null
    }
    return { status: response.status, body: json, headers: response.headers };
  }

  return {
    baseUrl,
    request,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

module.exports = { startTestServer };
