#!/usr/bin/env node
/**
 * Interactive UI audit for the web app and the mobile (Expo web) build.
 *
 *   npm run audit:ui
 *   AUDIT_API_PORT=5011 npm run audit:ui
 *
 * Checks every route for console errors, failed requests, broken internal
 * links, missing accessible names, unlabelled form controls, heading-order
 * problems, small tap targets and axe-core accessibility violations. Findings
 * are printed with a severity and the location that produced them.
 */
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright-core');
const axe = require('axe-core');
const { assertBundleApiPort } = require('../lib/bundle-api');

const root = path.resolve(__dirname, '..', '..');
const API_PORT = Number(process.env.AUDIT_API_PORT || 5001);
const WEB_URL = process.env.AUDIT_WEB_URL || '';
const MOBILE_URL = process.env.AUDIT_MOBILE_URL || '';
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

const WEB_ROUTES = [
  '/',
  '/chat',
  '/dashboard',
  '/games',
  '/games/budget-blitz',
  '/games/quiz-quest',
  '/news',
  '/privacy',
  '/this-route-does-not-exist',
];

const MOBILE_ROUTES = [
  '/',
  '/Home',
  '/Chat',
  '/Dashboard',
  '/Games',
  '/Games/BudgetBlitz',
  '/Games/QuizQuest',
  '/News',
  '/Home/Privacy',
];

const findings = [];
const children = [];

function record(severity, area, location, message, extra = {}) {
  findings.push({ severity, area, location, message, ...extra });
}

function findChrome() {
  const found = CHROME_CANDIDATES.find((candidate) => fs.existsSync(candidate));
  if (!found) throw new Error('No Chrome/Chromium binary found. Set CHROME_PATH.');
  return found;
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

function startServer(name, args, env = {}) {
  const child = spawn(process.execPath, args, {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  child.stderr.on('data', (chunk) => process.stderr.write(`[${name}] ${chunk}`));
  children.push(child);
  return child;
}

async function waitForUrl(url, label, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch (error) {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${label} at ${url}`);
}

async function runAxe(page) {
  await page.addScriptTag({ content: axe.source });
  return page.evaluate(async () => {
    const results = await window.axe.run(document, {
      resultTypes: ['violations'],
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
      },
    });
    return results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.slice(0, 3).map((node) => ({
        target: node.target.join(' '),
        summary: (node.failureSummary || '').split('\n').slice(0, 2).join(' '),
      })),
      count: violation.nodes.length,
    }));
  });
}

async function inspectPage(page, { area, route, viewport, knownRoutes }) {
  const consoleIssues = [];
  const failedRequests = [];
  const onConsole = (msg) => {
    if (msg.type() === 'error') consoleIssues.push(msg.text());
  };
  const onPageError = (error) => consoleIssues.push(`pageerror: ${error.message}`);
  const onRequestFailed = (request) =>
    failedRequests.push(`${request.url()} ${request.failure()?.errorText || ''}`);
  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  page.on('requestfailed', onRequestFailed);

  await page.goto(`${viewport.base}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);

  for (const issue of consoleIssues) {
    record('high', area, route, `console error: ${issue.slice(0, 220)}`);
  }
  for (const failure of failedRequests) {
    record('medium', area, route, `failed request: ${failure.slice(0, 220)}`);
  }

  // Axe-core accessibility rules.
  let violations = [];
  try {
    violations = await runAxe(page);
  } catch (error) {
    record('low', area, route, `axe could not run: ${error.message}`);
  }
  for (const violation of violations) {
    const severity =
      violation.impact === 'critical' || violation.impact === 'serious' ? 'high' : 'medium';
    for (const node of violation.nodes) {
      record(
        severity,
        area,
        `${route} -> ${node.target}`,
        `a11y ${violation.id}: ${violation.help}`,
        { summary: node.summary },
      );
    }
  }

  // Interactive elements without an accessible name.
  const unnamed = await page.evaluate(() => {
    const problems = [];
    const selector = 'button, a[href], [role="button"], input, select, textarea';
    for (const element of document.querySelectorAll(selector)) {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0) continue;
      if (element.closest('[aria-hidden="true"]')) continue;
      const label =
        element.getAttribute('aria-label') ||
        element.getAttribute('title') ||
        (element.labels && element.labels.length ? element.labels[0].textContent : '') ||
        element.textContent ||
        '';
      if (!String(label).trim()) {
        problems.push(
          `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}${
            element.className && typeof element.className === 'string'
              ? `.${element.className.split(' ').slice(0, 2).join('.')}`
              : ''
          }`,
        );
      }
    }
    return problems;
  });
  for (const element of unnamed) {
    record('high', area, `${route} -> ${element}`, 'interactive element has no accessible name');
  }

  // Small tap targets (mobile only).
  if (viewport.touch) {
    const smallTargets = await page.evaluate(() => {
      const problems = [];
      for (const element of document.querySelectorAll('button, a[href], [role="button"], input')) {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0) continue;
        if (element.closest('[aria-hidden="true"]')) continue;
        // WCAG 2.5.8 exempts links that sit inline inside a sentence.
        if (element.tagName === 'A') {
          const parentText = (element.parentElement?.textContent || '').trim();
          if (parentText.length > (element.textContent || '').trim().length) continue;
        }
        if (rect.height < 32 || rect.width < 32) {
          problems.push(
            `${element.tagName.toLowerCase()} "${(element.textContent || '').trim().slice(0, 24)}" ${Math.round(
              rect.width,
            )}x${Math.round(rect.height)}`,
          );
        }
      }
      return problems;
    });
    for (const target of smallTargets) {
      record('medium', area, `${route} -> ${target}`, 'tap target smaller than 32x32 CSS px');
    }
  }

  // Internal links that point nowhere.
  const links = await page.evaluate(() =>
    [...document.querySelectorAll('a[href]')].map((anchor) => ({
      href: anchor.getAttribute('href'),
      text: (anchor.textContent || '').trim().slice(0, 40),
    })),
  );
  for (const link of links) {
    if (!link.href || link.href.startsWith('#') || /^(https?:|mailto:|tel:)/.test(link.href))
      continue;
    const known =
      knownRoutes.includes(link.href) ||
      link.href.startsWith('/api/') ||
      link.href.startsWith('/static/') ||
      link.href.startsWith('/manifest') ||
      link.href.startsWith('/icons/') ||
      link.href.startsWith('/favicon');
    if (!known)
      record('medium', area, `${route} -> ${link.href}`, `link target is not a known route`);
  }

  page.off('console', onConsole);
  page.off('pageerror', onPageError);
  page.off('requestfailed', onRequestFailed);
}

async function auditSurface({ name, base, routes, viewport }) {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    hasTouch: Boolean(viewport.touch),
    isMobile: Boolean(viewport.touch),
  });
  const page = await context.newPage();
  for (const route of routes) {
    try {
      await inspectPage(page, {
        area: name,
        route,
        viewport: { ...viewport, base },
        knownRoutes: routes,
      });
    } catch (error) {
      record('high', name, route, `audit failed: ${error.message}`);
    }
  }
  await browser.close();
}

async function main() {
  const webPort = await freePort();
  const mobilePort = await freePort();

  // Isolated in-memory API so the audited pages render real data.
  startServer('api', ['server/index.js'], {
    PORT: String(API_PORT),
    DB_PATH: 'memory',
    NODE_ENV: 'test',
    OPENAI_API_KEY: '',
    NEWS_API_KEY: '',
    ALPHA_VANTAGE_API_KEY: '',
  });
  await waitForUrl(`http://127.0.0.1:${API_PORT}/health`, 'API');

  const webBuild = path.join(root, 'client', 'build');
  if (!fs.existsSync(webBuild)) {
    console.error('client/build not found. Run `npm run build` first.');
    process.exit(1);
  }
  startServer('web-static', [
    path.join(root, 'scripts', 'preview.js'),
    '--port',
    String(webPort),
    '--api',
    `http://127.0.0.1:${API_PORT}`,
  ]);
  await waitForUrl(`http://127.0.0.1:${webPort}/`, 'web build');

  const dist = path.join(root, 'mobile', 'dist');
  if (!fs.existsSync(dist)) {
    console.error('mobile/dist not found. Run `npm run mobile:export` first.');
    process.exit(1);
  }
  // The mobile bundle has the API URL baked in. If it does not match the port
  // this harness boots, the audit would measure screens wired to no server.
  try {
    assertBundleApiPort(dist, API_PORT);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  startServer('mobile-static', [
    path.join(root, 'scripts', 'serve-static.js'),
    '--dir',
    dist,
    '--port',
    String(mobilePort),
  ]);
  await waitForUrl(`http://127.0.0.1:${mobilePort}/`, 'mobile build');

  try {
    await auditSurface({
      name: 'web',
      base: WEB_URL || `http://127.0.0.1:${webPort}`,
      routes: WEB_ROUTES,
      viewport: { width: 1440, height: 900 },
    });
    await auditSurface({
      name: 'web-mobile',
      base: WEB_URL || `http://127.0.0.1:${webPort}`,
      routes: WEB_ROUTES,
      viewport: { width: 390, height: 844, touch: true },
    });
    await auditSurface({
      name: 'mobile',
      base: MOBILE_URL || `http://127.0.0.1:${mobilePort}`,
      routes: MOBILE_ROUTES,
      viewport: { width: 390, height: 844, touch: true },
    });
  } finally {
    for (const child of children) child.kill('SIGTERM');
  }

  const severityOrder = { high: 0, medium: 1, low: 2 };
  findings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  const reportPath = path.join(root, 'docs', 'ui-audit-report.json');
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(
    reportPath,
    `${JSON.stringify({ generatedAt: new Date().toISOString(), findings }, null, 2)}\n`,
  );

  const counts = findings.reduce((acc, finding) => {
    acc[finding.severity] = (acc[finding.severity] || 0) + 1;
    return acc;
  }, {});
  console.log(
    `\nUI audit: ${counts.high || 0} high, ${counts.medium || 0} medium, ${counts.low || 0} low`,
  );
  for (const finding of findings) {
    console.log(
      `  [${finding.severity.toUpperCase()}] ${finding.area} ${finding.location}\n      ${finding.message}`,
    );
  }
  console.log(`\nReport written to ${path.relative(root, reportPath)}`);
  process.exit(findings.some((finding) => finding.severity === 'high') ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
