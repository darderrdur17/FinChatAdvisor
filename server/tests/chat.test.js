const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers');

test('health endpoint reports service and feature flags', async () => {
  const api = await startTestServer();
  try {
    const { status, body } = await api.request('GET', '/health');
    assert.equal(status, 200);
    assert.equal(body.status, 'OK');
    assert.deepEqual(body.features, {
      ai: false,
      news: false,
      market: false,
      authRequired: false,
    });
  } finally {
    await api.close();
  }
});

test('chat works without context and without an API key (regression: used to 500)', async () => {
  const api = await startTestServer();
  try {
    const { status, body } = await api.request('POST', '/api/chat', {
      message: 'How do I make a budget?',
    });
    assert.equal(status, 200);
    assert.equal(typeof body.response, 'string');
    assert.match(body.response, /50\/30\/20/);
    assert.equal(body.isAIResponse, false);
    assert.ok(body.suggestions.length > 0);
    assert.ok(body.disclaimer);
    assert.ok(Array.isArray(body.expenseCategories));
  } finally {
    await api.close();
  }
});

test('chat uses the injected AI completion when available', async () => {
  let seenMessages = null;
  const api = await startTestServer({
    chatCompletion: async (messages) => {
      seenMessages = messages;
      return 'AI reply about budgets';
    },
  });
  try {
    const { status, body } = await api.request('POST', '/api/chat', {
      message: 'How do I save for a house?',
      context: {
        previousMessages: [
          { role: 'user', content: 'Hi' },
          { role: 'assistant', content: 'Hello' },
        ],
        userProfile: { age: 25, income: 3000 },
      },
    });
    assert.equal(status, 200);
    assert.equal(body.response, 'AI reply about budgets');
    assert.equal(body.isAIResponse, true);
    assert.equal(seenMessages[0].role, 'system');
    assert.ok(seenMessages.some((m) => m.content.startsWith('User context:')));
    assert.equal(seenMessages.at(-1).content, 'How do I save for a house?');
  } finally {
    await api.close();
  }
});

test('chat falls back to offline reply when the AI call fails', async () => {
  const api = await startTestServer({
    chatCompletion: async () => {
      throw new Error('upstream timeout');
    },
  });
  try {
    const { status, body } = await api.request('POST', '/api/chat', {
      message: 'Tell me about debt',
    });
    assert.equal(status, 200);
    assert.equal(body.isAIResponse, false);
    assert.match(body.response, /Avalanche/);
  } finally {
    await api.close();
  }
});

test('chat validates input', async () => {
  const api = await startTestServer();
  try {
    const empty = await api.request('POST', '/api/chat', { message: '   ' });
    assert.equal(empty.status, 400);
    assert.equal(empty.body.error, 'Invalid input');

    const legacyMobileShape = await api.request('POST', '/api/chat', {
      message: 'hi',
      context: [{ id: '1', text: 'hello' }],
    });
    assert.equal(legacyMobileShape.status, 400);
  } finally {
    await api.close();
  }
});

test('unknown routes and malformed JSON return JSON errors', async () => {
  const api = await startTestServer();
  try {
    const notFound = await api.request('GET', '/api/does-not-exist');
    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.error, 'Route not found');

    const response = await fetch(`${api.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"message": ',
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, 'Invalid JSON body');
  } finally {
    await api.close();
  }
});

test('chat endpoint stays reachable through the default offline configuration', async () => {
  const api = await startTestServer({ config: { openaiApiKey: '' } });
  try {
    const { status, body } = await api.request('POST', '/api/chat', {
      message: 'What is an emergency fund?',
      context: { previousMessages: [], userProfile: {} },
    });
    assert.equal(status, 200);
    assert.equal(body.isAIResponse, false);
    assert.ok(body.response.length > 20);
  } finally {
    await api.close();
  }
});
