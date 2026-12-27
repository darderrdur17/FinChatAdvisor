const fs = require('node:fs');
const path = require('node:path');

/**
 * The Expo web bundle inlines `EXPO_PUBLIC_API_URL` at build time. If the
 * bundle was built against a different port than the one the harness boots,
 * the mobile screens quietly talk to the wrong server (or to nothing) and the
 * suite ends up measuring an app that is not the one under test.
 *
 * The bundle also always contains the `defaultBaseUrl()` fallback literal, so
 * the check is "does the expected URL appear", not "are there foreign URLs".
 */

/** @param {string} distDir @returns {string} concatenated JS source of the bundle */
function readBundleSource(distDir) {
  let source = '';
  const walk = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.js')) source += fs.readFileSync(full, 'utf8');
    }
  };
  walk(distDir);
  return source;
}

/**
 * @param {string} distDir built Expo web bundle directory
 * @param {number|string} expectedPort port the test API listens on
 * @throws when the bundle was not built for that port
 */
function assertBundleApiPort(distDir, expectedPort) {
  const expected = `http://localhost:${expectedPort}/api`;
  const source = readBundleSource(distDir);
  if (!source) {
    throw new Error(`No JavaScript bundle found in ${distDir}. Run "npm run mobile:export" first.`);
  }
  if (!source.includes(expected)) {
    throw new Error(
      `The mobile bundle does not point at ${expected}. ` +
        `Rebuild it with EXPO_PUBLIC_API_URL=${expected} (npm run mobile:export).`,
    );
  }
  return expected;
}

module.exports = { assertBundleApiPort, readBundleSource };
