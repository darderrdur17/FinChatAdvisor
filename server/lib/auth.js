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
    createdAt: createdAt.toISOString(),
    expiresAt: new Date(createdAt.getTime() + SESSION_TTL_MS).toISOString(),
  });
  return token;
}

function deleteSession(store, token) {
  return store.authSessions.delete(hashToken(token));
}

/** Attach req.user when a valid Bearer token is present; never throws. */
function attachAuth({ store, now = () => new Date() }) {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    if (typeof header === 'string' && header.startsWith('Bearer ')) {
      const token = header.slice(7).trim();
      const key = hashToken(token);
      const session = store.authSessions.get(key);
      if (session && new Date(session.expiresAt).getTime() > now().getTime()) {
        const user = [...store.users.values()].find((u) => u.id === session.userId);
        if (user) {
          req.user = publicUser(user);
          req.authTokenHash = key;
        }
      }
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
  attachAuth,
  requireAuth,
};
