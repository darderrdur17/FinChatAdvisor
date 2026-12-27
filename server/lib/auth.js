/**
 * Authentication primitives using only Node's built-in crypto.
 * Passwords are hashed with scrypt + per-user salt; session tokens are opaque
 * random values stored in the data store as SHA-256 hashes.
 */
const crypto = require('node:crypto');
const { HttpError } = require('./http');

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SCRYPT_KEYLEN = 64;

function normalizeEmail(email) {
  return String(email || '')
    .trim()
    .toLowerCase();
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  const [salt, expectedHex] = String(stored || '').split(':');
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function publicUser(user) {
  if (!user) return null;
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

function createSession(store, user, now = () => new Date()) {
  const token = crypto.randomBytes(32).toString('hex');
  const createdAt = now();
  store.authSessions.set(hashToken(token), {
    userId: user.id,
    // Storing the lookup key lets attachAuth resolve the user without a scan.
    email: user.email,
    createdAt: createdAt.toISOString(),
    expiresAt: new Date(createdAt.getTime() + SESSION_TTL_MS).toISOString(),
  });
  return token;
}

function deleteSession(store, token) {
  return store.authSessions.delete(hashToken(token));
}

/** Drop sessions whose TTL has passed. Runs at most once a minute. */
function pruneExpiredSessions(store, now = () => new Date()) {
  const cutoff = now().getTime();
  for (const [key, session] of store.authSessions.entries()) {
    if (new Date(session.expiresAt).getTime() <= cutoff) store.authSessions.delete(key);
  }
}

/** Attach req.user when a valid Bearer token is present; never throws. */
function attachAuth({ store, now = () => new Date() }) {
  let lastPrune = 0;
  return (req, _res, next) => {
    const header = req.headers.authorization;
    if (typeof header === 'string' && header.startsWith('Bearer ')) {
      const token = header.slice(7).trim();
      const key = hashToken(token);
      const session = store.authSessions.get(key);
      if (session && new Date(session.expiresAt).getTime() > now().getTime()) {
        // Sessions keep the user's lookup key so this stays O(1).
        const user = session.email ? store.users.get(session.email) : undefined;
        if (user) {
          req.user = publicUser(user);
          req.authTokenHash = key;
        }
      }
    }

    const current = now().getTime();
    if (current - lastPrune > 60 * 1000) {
      lastPrune = current;
      pruneExpiredSessions(store, now);
    }
    next();
  };
}

function requireAuth() {
  return (req, _res, next) => {
    if (!req.user) return next(HttpError(401, 'Authentication required'));
    return next();
  };
}

module.exports = {
  SESSION_TTL_MS,
  normalizeEmail,
  hashPassword,
  verifyPassword,
  hashToken,
  publicUser,
  createSession,
  deleteSession,
  pruneExpiredSessions,
  attachAuth,
  requireAuth,
};
