const express = require('express');
const Joi = require('joi');
const { asyncHandler, validate } = require('../lib/http');

const clientErrorSchema = Joi.object({
  message: Joi.string().trim().min(1).max(500).required(),
  source: Joi.string().valid('web', 'mobile', 'server').default('web'),
  stack: Joi.string().max(4000).allow(''),
  context: Joi.object().max(20),
});

/** Collects client-side crash reports so failures are visible in server logs. */
function createErrorRouter() {
  const router = express.Router();

  router.post(
    '/',
    asyncHandler((req, res) => {
      const payload = validate(clientErrorSchema, req.body);
      req.log?.warn('client_error', {
        source: payload.source,
        clientMessage: payload.message,
        ...(payload.stack ? { stack: payload.stack } : {}),
        ...(payload.context ? { context: payload.context } : {}),
      });
      res.json({ received: true });
    }),
  );

  return router;
}

module.exports = { createErrorRouter };
