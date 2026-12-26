const test = require('node:test');
const assert = require('node:assert/strict');
const { createLogger } = require('../lib/logger');
const { startTestServer } = require('./helpers');

test('structured logger emits one JSON object per line with timestamps and child context', () => {
  const lines = [];
  const sink = { log: (line) => lines.push(line), error: (line) => lines.push(line) };
  const logger = createLogger({
    now: () => new Date('2026-12-26T00:00:00.000Z'),
    sink,
  });
  const requestLog = logger.child({ requestId: 'req-123' });
  requestLog.warn('client_error', { source: 'mobile', message: 'Boom' });
  requestLog.error('unhandled_error', { error: new Error('kaboom') });

  const entries = lines.map((line) => JSON.parse(line));
  assert.equal(entries.length, 2);
  assert.equal(entries[0].timestamp, '2026-12-26T00:00:00.000Z');
  assert.equal(entries[0].level, 'warn');
  assert.equal(entries[0].service, 'finchatadvisor-api');
  assert.equal(entries[0].requestId, 'req-123');
  assert.equal(entries[0].source, 'mobile');
  assert.equal(entries[1].level, 'error');
  assert.equal(entries[1].error.message, 'kaboom');
});

test('API echoes request IDs, accepts client error reports and validates them', async () => {
  const server = await startTestServer();
  try {
    const ok = await server.request(
      'POST',
      '/api/errors',
      { message: 'Render failed', source: 'web', stack: 'Error: Render failed' },
      { 'x-request-id': 'trace-abc' },
    );
    assert.equal(ok.status, 200);
    assert.deepEqual(ok.body, { received: true });
    assert.equal(ok.headers.get('x-request-id'), 'trace-abc');

    const invalid = await server.request('POST', '/api/errors', { message: '' });
    assert.equal(invalid.status, 400);
    assert.equal(typeof invalid.body.error, 'string');
  } finally {
    await server.close();
  }
});
