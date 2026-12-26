/**
 * Small HTTP helpers shared by route modules.
 */
const HttpError = (status, message, details) => {
  const error = new Error(message);
  error.status = status;
  if (details) error.details = details;
  return error;
};

/** Wrap async route handlers so rejected promises reach the error middleware. */
const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

/** Validate a request part against a Joi schema, throwing a 400 on failure. */
function validate(schema, payload) {
  const { error, value } = schema.validate(payload, {
    abortEarly: true,
    stripUnknown: true,
  });
  if (error) {
    throw HttpError(400, 'Invalid input', error.details[0].message);
  }
  return value;
}

/**
 * Resolve the acting user. An authenticated req.user always wins, so a client
 * cannot address another user's data through a path parameter or header.
 * In anonymous development mode, path params and `x-user-id` are accepted.
 */
function resolveUserId(req) {
  if (req.user?.id) return req.user.id;
  const raw = req.params.userId || req.body?.userId || req.headers['x-user-id'] || 'anonymous';
  const value = String(raw).trim().slice(0, 64);
  return value || 'anonymous';
}

/**
 * Human-friendly name for leaderboards. Clients may send `x-user-name`
 * (URI encoded); otherwise derive a stable pseudonym from the user id.
 */
function resolveDisplayName(req, userId) {
  if (req.user?.name) return String(req.user.name).slice(0, 24);
  const header = req.headers['x-user-name'];
  if (header) {
    try {
      const decoded = decodeURIComponent(String(header))
        .replace(/[^\p{L}\p{N} _-]/gu, '')
        .trim()
        .slice(0, 24);
      if (decoded) return decoded;
    } catch (error) {
      // malformed encoding: fall through to the generated name
    }
  }
  if (!userId || userId === 'anonymous') return 'Anonymous';
  return `Player ${
    userId
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 4)
      .toUpperCase() || '0000'
  }`;
}

module.exports = { HttpError, asyncHandler, validate, resolveUserId, resolveDisplayName };
