const { getDefaultConfig } = require('expo/metro-config');

/**
 * Metro configuration for the mobile app.
 *
 * `babel-preset-expo` inlines `EXPO_PUBLIC_*` variables into the bundle at
 * transform time, but Metro's transform cache key does not include them. A
 * build that changes one of these variables therefore reuses the cached
 * transform and ships the *previous* value, which silently points a release
 * build at the wrong API host.
 *
 * Folding the inlined variables into the cache version makes a changed value
 * invalidate the affected modules, so the bundle always matches the
 * environment it was built with.
 */
const publicEnv = Object.keys(process.env)
  .filter((key) => key.startsWith('EXPO_PUBLIC_'))
  .sort()
  .map((key) => `${key}=${process.env[key]}`)
  .join('&');

const config = getDefaultConfig(__dirname);

module.exports = {
  ...config,
  transformer: {
    ...config.transformer,
    cacheVersion: `finchatadvisor:${publicEnv}`,
  },
};
