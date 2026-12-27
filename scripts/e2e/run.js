#!/usr/bin/env node
/**
 * Committed end-to-end browser verification for the web and mobile web builds.
 *
 *   npm run test:e2e
 *   E2E_SHOTS=/tmp/fca-e2e-shots npm run test:e2e
 *
 * Boots an isolated in-memory API on E2E_API_PORT (default 5001), serves the
 * production web build and the exported Expo web bundle on free ports, runs
 * both Playwright suites, and shuts everything down. Requires Chrome/Chromium
 * (CHROME_PATH).
 */
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..', '..');
const { assertBundleApiPort } = require('../lib/bundle-api');
const API_PORT = Number(process.env.E2E_API_PORT || 5001);
const API_URL = `http://localhost:${API_PORT}`;

const children = [];

function start(name, args, env = {}) {
  const child = spawn(process.execPath, args, {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (chunk) => process.stdout.write(`[${name}] ${chunk}`));
  child.stderr.on('data', (chunk) => process.stderr.write(`[${name}] ${chunk}`));
  children.push(child);
  return child;
}

function listenAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, () => server.close(() => resolve(true)));
  });
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitForUrl(url, label, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch (error) {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Timed out waiting for ${label} at ${url}`);
}

function runSuite(script, extraEnv = {}) {
  const result = spawnSync(process.execPath, [path.join(__dirname, script)], {
    cwd: root,
    env: { ...process.env, ...extraEnv },
    stdio: 'inherit',
  });
  if (result.status !== 0) throw new Error(`${script} failed`);
}

async function cleanup() {
  await Promise.all(
    children.map(
      (child) =>
        new Promise((resolve) => {
          if (child.exitCode !== null || child.signalCode !== null) return resolve();
          const timer = setTimeout(() => child.kill('SIGKILL'), 2000);
          child.once('exit', () => {
            clearTimeout(timer);
            resolve();
          });
          child.kill('SIGTERM');
        }),
    ),
  );
}

process.on('SIGINT', async () => {
  await cleanup();
  process.exit(130);
});
process.on('SIGTERM', async () => {
  await cleanup();
  process.exit(143);
});

(async () => {
  for (const required of ['client/build/index.html', 'mobile/dist/index.html']) {
    if (!fs.existsSync(path.join(root, required))) {
      throw new Error(`${required} missing. Run "npm run verify" first to build both bundles.`);
    }
  }

  // The mobile bundle has the API URL baked in. If it does not match the port
  // this harness boots, the mobile suite would test a client wired to the
  // wrong server.
  assertBundleApiPort(path.join(root, 'mobile', 'dist'), API_PORT);

  if (!(await listenAvailable(API_PORT))) {
    throw new Error(
      `Port ${API_PORT} is already in use. Stop the dev API or set E2E_API_PORT (and rebuild mobile with EXPO_PUBLIC_API_URL).`,
    );
  }

  const webPort = Number(process.env.E2E_WEB_PORT) || (await freePort());
  const mobilePort = Number(process.env.E2E_MOBILE_PORT) || (await freePort());

  console.log(`E2E: starting isolated API on ${API_URL} (in-memory store)`);
  start('api', ['server/index.js'], {
    PORT: String(API_PORT),
    DB_PATH: 'memory',
    NODE_ENV: 'test',
    OPENAI_API_KEY: '',
    NEWS_API_KEY: '',
    ALPHA_VANTAGE_API_KEY: '',
  });
  await waitForUrl(`${API_URL}/health`, 'API');

  start('web', ['scripts/preview.js', '--port', String(webPort), '--api', API_URL]);
  start('mobile', [
    'scripts/serve-static.js',
    '--dir',
    'mobile/dist',
    '--port',
    String(mobilePort),
  ]);
  await waitForUrl(`http://localhost:${webPort}/`, 'web build');
  await waitForUrl(`http://localhost:${mobilePort}/`, 'mobile build');

  runSuite('web.js', { E2E_WEB_URL: `http://localhost:${webPort}` });
  runSuite('mobile.js', { E2E_MOBILE_URL: `http://localhost:${mobilePort}` });
  console.log('\nAll E2E suites passed.');
})()
  .catch((error) => {
    console.error(`E2E FAILED: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(cleanup);
