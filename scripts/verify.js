#!/usr/bin/env node
/**
 * Single-command quality gate for the whole monorepo.
 * Mirrors .github/workflows/ci.yml so a developer can reproduce CI locally.
 */
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const checks = [
  {
    name: 'contract: generated client modules up to date',
    cwd: root,
    cmd: 'npm',
    args: ['run', 'contract:check'],
    env: {},
  },
  {
    name: 'format: Prettier check',
    cwd: root,
    cmd: 'npm',
    args: ['run', 'format:check'],
    env: {},
  },
  {
    name: 'lint: server ESLint',
    cwd: root,
    cmd: 'npm',
    args: ['run', 'lint:server'],
    env: {},
  },
  {
    name: 'server: unit + HTTP tests',
    cwd: path.join(root, 'server'),
    cmd: 'npm',
    args: ['test'],
    env: {},
  },
  {
    name: 'client: unit tests',
    cwd: path.join(root, 'client'),
    cmd: 'npm',
    args: ['test', '--', '--watchAll=false'],
    env: { CI: 'true' },
  },
  {
    name: 'client: production build (ESLint gate)',
    cwd: path.join(root, 'client'),
    cmd: 'npm',
    args: ['run', 'build'],
    env: { CI: 'true' },
  },
  {
    name: 'mobile: Expo web bundle',
    cwd: path.join(root, 'mobile'),
    cmd: 'npm',
    args: ['run', 'export:web'],
    // The E2E and accessibility suites both run an API on port 5001, so the
    // bundle has to point at the same address.
    env: { CI: '1', EXPO_PUBLIC_API_URL: 'http://localhost:5001/api' },
  },
  {
    name: 'e2e: browser suites (web + mobile)',
    cwd: root,
    cmd: 'npm',
    args: ['run', 'test:e2e'],
    env: {},
  },
  {
    name: 'a11y: axe-core audit (web, web mobile, mobile)',
    cwd: root,
    cmd: 'npm',
    args: ['run', 'audit:ui'],
    env: { AUDIT_API_PORT: '5001' },
  },
];

let failed = 0;
for (const check of checks) {
  process.stdout.write(`\n==> ${check.name}\n`);
  const result = spawnSync(check.cmd, check.args, {
    cwd: check.cwd,
    env: { ...process.env, ...check.env },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    failed += 1;
    console.error(`FAILED: ${check.name}`);
  } else {
    console.log(`PASSED: ${check.name}`);
  }
}

console.log(`\n${checks.length - failed}/${checks.length} checks passed.`);
process.exit(failed ? 1 : 0);
