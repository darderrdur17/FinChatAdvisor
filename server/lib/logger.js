/**
 * Small structured JSON logger. One JSON object per line makes production logs
 * easy to ingest without an extra runtime dependency. Never logs request
 * bodies, authorization headers or passwords.
 */
const SERVICE = 'finchatadvisor-api';

function createLogger({ now = () => new Date(), sink = console } = {}) {
  function write(level, message, meta = {}) {
    const { error, ...rest } = meta;
    const entry = {
      timestamp: now().toISOString(),
      level,
      service: SERVICE,
      message,
      ...rest,
    };
    if (error instanceof Error) {
      entry.error = { message: error.message, stack: error.stack };
    }
    const line = JSON.stringify(entry);
    if (level === 'error') sink.error(line);
    else sink.log(line);
  }

  const api = {
    info: (message, meta) => write('info', message, meta),
    warn: (message, meta) => write('warn', message, meta),
    error: (message, meta) => write('error', message, meta),
  };

  return {
    ...api,
    child: (defaults) => ({
      info: (message, meta) => api.info(message, { ...defaults, ...meta }),
      warn: (message, meta) => api.warn(message, { ...defaults, ...meta }),
      error: (message, meta) => api.error(message, { ...defaults, ...meta }),
    }),
  };
}

module.exports = { createLogger };
