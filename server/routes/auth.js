const express = require('express');
const Joi = require('joi');
const { asyncHandler, validate, HttpError } = require('../lib/http');
const {
  normalizeEmail,
  hashPassword,
  verifyPassword,
  publicUser,
  createSession,
  deleteSession,
  requireAuth,
} = require('../lib/auth');
const { createId } = require('../store');

const registerSchema = Joi.object({
  name: Joi.string().trim().min(1).max(60).required(),
  email: Joi.string().trim().email().max(120).required(),
  password: Joi.string().min(8).max(128).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().email().max(120).required(),
  password: Joi.string().max(128).required(),
});

function createAuthRouter({ store, now = () => new Date() }) {
  const router = express.Router();

  router.post(
    '/register',
    asyncHandler((req, res) => {
      const { name, email, password } = validate(registerSchema, req.body);
      const key = normalizeEmail(email);
      if (store.users.get(key)) throw HttpError(409, 'An account with this email already exists');

      const user = {
        id: createId('usr'),
        name,
        email: key,
        passwordHash: hashPassword(password),
        createdAt: now().toISOString(),
      };
      store.users.set(key, user);
      const token = createSession(store, user, now);
      res.status(201).json({ token, user: publicUser(user) });
    }),
  );

  router.post(
    '/login',
    asyncHandler((req, res) => {
      const { email, password } = validate(loginSchema, req.body);
      const user = store.users.get(normalizeEmail(email));
      if (!user || !verifyPassword(password, user.passwordHash)) {
        throw HttpError(401, 'Invalid email or password');
      }
      const token = createSession(store, user, now);
      res.json({ token, user: publicUser(user) });
    }),
  );

  router.get('/me', requireAuth(), (req, res) => {
    res.json({ user: req.user });
  });

  router.post('/logout', requireAuth(), (req, res) => {
    deleteSession(store, req.headers.authorization.slice(7).trim());
    res.json({ loggedOut: true });
  });

  /**
   * Delete the signed-in account and every record that belongs to it.
   *
   * Both the App Store and Google Play require an in-app way to delete an
   * account, so this removes the user row, all owned financial data, all
   * scores and every active session token for that user.
   */
  router.delete('/account', requireAuth(), (req, res) => {
    const { id: userId, email } = req.user;

    store.budgets.delete(userId);
    store.expenses.delete(userId);
    store.goals.delete(userId);
    store.scores.delete(userId);

    for (const [key, session] of store.authSessions.entries()) {
      if (session.userId === userId) store.authSessions.delete(key);
    }

    store.users.delete(email);

    res.json({ deleted: true });
  });

  return router;
}

module.exports = { createAuthRouter };
