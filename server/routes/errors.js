const express = require('express');
const Joi = require('joi');
const { asyncHandler, validate } = require('../lib/http');

const clientErrorSchema = Joi.object({
  message: Joi.string().trim().min(1).max(500).required(),
  source: Joi.string().valid('web', 'mobile', 'server').default('web'),
  stack: Joi.string().max(4000).allow(''),
  context: Joi.object().max(20),
});

/**
 * Collects client crash reports so failures are visible in server logs.
 *
 * The endpoint is public, so identical reports are collapsed inside a short
 * window. Without that, one misbehaving client can flood the log with
 * thousands of identical lines.
 */
function createErrorRouter({ windowMs = 60 * 1000, maxTracked = 200 } = {}) {
  const router = express.Router();
  const recent = new Map();

  router.post(
    '/',
    asyncHandler((req, res) => {
      const payload = validate(clientErrorSchema, req.body);
      const fingerprint = `${payload.source}:${payload.message}`.slice(0, 200);
      const current = Date.now();

      for (const [key, timestamp] of recent) {
        if (current - timestamp > windowMs) recent.delete(key);
      }

      const lastSeen = recent.get(fingerprint);
      if (lastSeen === undefined || current - lastSeen > windowMs) {
        if (recent.size >= maxTracked) {
          const oldest = [...recent.entries()].sort((a, b) => a[1] - b[1])[0];
          if (oldest) recent.delete(oldest[0]);
        }
        recent.set(fingerprint, current);
        req.log?.warn('client_error', {
          source: payload.source,
          clientMessage: payload.message,
          ...(payload.stack ? { stack: payload.stack } : {}),
          ...(payload.context ? { context: payload.context } : {}),
        });
      }

      res.json({ received: true });
    }),
  );

  return router;
}

module.exports = { createErrorRouter };
