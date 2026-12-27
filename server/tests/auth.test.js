const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers');

async function register(server, name, email, password = 'password123') {
  return server.request('POST', '/api/auth/register', { name, email, password });
}

function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

test('register, login, me and logout work with hashed passwords and opaque tokens', async () => {
  const server = await startTestServer();
  try {
    const created = await register(server, 'Alice', 'ALICE@example.com');
    assert.equal(created.status, 201);
    assert.equal(created.body.user.email, 'alice@example.com');
    assert.equal(created.body.user.name, 'Alice');
    assert.equal(created.body.user.passwordHash, undefined);
    assert.equal(typeof created.body.token, 'string');
    const token = created.body.token;

    const duplicate = await register(server, 'Alice 2', 'alice@example.com');
    assert.equal(duplicate.status, 409);

    const weak = await register(server, 'Bob', 'bob@example.com', 'short');
    assert.equal(weak.status, 400);

    const badLogin = await server.request('POST', '/api/auth/login', {
      email: 'alice@example.com',
      password: 'wrongpassword',
    });
    assert.equal(badLogin.status, 401);

    const login = await server.request('POST', '/api/auth/login', {
      email: 'alice@example.com',
      password: 'password123',
    });
    assert.equal(login.status, 200);
    assert.notEqual(login.body.token, token);
    assert.equal(login.body.user.id, created.body.user.id);

    const me = await server.request('GET', '/api/auth/me', undefined, bearer(token));
    assert.equal(me.status, 200);
    assert.equal(me.body.user.id, created.body.user.id);

    const unauth = await server.request('GET', '/api/auth/me');
    assert.equal(unauth.status, 401);

    const logout = await server.request('POST', '/api/auth/logout', undefined, bearer(token));
    assert.equal(logout.status, 200);
    assert.equal(logout.body.loggedOut, true);

    const afterLogout = await server.request('GET', '/api/auth/me', undefined, bearer(token));
    assert.equal(afterLogout.status, 401);

    // The other login token from the same account is still valid.
    const otherMe = await server.request(
      'GET',
      '/api/auth/me',
      undefined,
      bearer(login.body.token),
    );
    assert.equal(otherMe.status, 200);
  } finally {
    await server.close();
  }
});

test('authenticated users cannot read or mutate another user data', async () => {
  const server = await startTestServer();
  try {
    const a = await register(server, 'Alice', 'alice@example.com');
    const b = await register(server, 'Bob', 'bob@example.com');
    const aliceHeaders = bearer(a.body.token);
    const bobHeaders = bearer(b.body.token);

    const seeded = await server.request('POST', '/api/dashboard/sample', undefined, aliceHeaders);
    assert.equal(seeded.status, 200);
    assert.equal(seeded.body.hasBudget, true);
    const aliceGoal = seeded.body.goals[0].id;
    const aliceExpense = seeded.body.recentExpenses[0].id;

    const bobSummary = await server.request('GET', '/api/auth/me', undefined, bobHeaders);
    assert.equal(bobSummary.body.user.id, b.body.user.id);
    const bobDash = await server.request(
      'GET',
      '/api/dashboard/summary/ignored',
      undefined,
      bobHeaders,
    );
    assert.equal(bobDash.status, 200);
    assert.equal(bobDash.body.hasBudget, false);
    assert.equal(bobDash.body.goals.length, 0);

    // Attempt to spoof Alice's identity via path param and x-user-id header.
    const spoofed = await server.request(
      'GET',
      `/api/dashboard/summary/${a.body.user.id}`,
      undefined,
      { ...bobHeaders, 'x-user-id': a.body.user.id },
    );
    assert.equal(spoofed.status, 200);
    assert.equal(spoofed.body.userId, b.body.user.id);
    assert.equal(spoofed.body.hasBudget, false);

    const deleteGoal = await server.request(
      'DELETE',
      `/api/dashboard/goals/${a.body.user.id}/${aliceGoal}`,
      undefined,
      bobHeaders,
    );
    assert.equal(deleteGoal.status, 404);

    const deleteExpense = await server.request(
      'DELETE',
      `/api/dashboard/expenses/${a.body.user.id}/${aliceExpense}`,
      undefined,
      bobHeaders,
    );
    assert.equal(deleteExpense.status, 404);

    const aliceStillHasData = await server.request(
      'GET',
      '/api/dashboard/summary/me',
      undefined,
      aliceHeaders,
    );
    assert.equal(aliceStillHasData.body.hasBudget, true);
    assert.equal(aliceStillHasData.body.goals.length, seeded.body.goals.length);
  } finally {
    await server.close();
  }
});

test('requireAuth mode rejects anonymous x-user-id but keeps health and auth public', async () => {
  const server = await startTestServer({ config: { requireAuth: true } });
  try {
    const health = await server.request('GET', '/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.features.authRequired, true);

    const anon = await server.request('GET', '/api/dashboard/summary/alice', undefined, {
      'x-user-id': 'alice',
    });
    assert.equal(anon.status, 401);

    const created = await register(server, 'Alice', 'alice@example.com');
    assert.equal(created.status, 201);
    const authed = await server.request(
      'GET',
      '/api/dashboard/summary/alice',
      undefined,
      bearer(created.body.token),
    );
    assert.equal(authed.status, 200);
    assert.equal(authed.body.userId, created.body.user.id);
  } finally {
    await server.close();
  }
});

test('expired sessions are rejected', async () => {
  let current = new Date('2026-01-01T00:00:00.000Z');
  const server = await startTestServer({ now: () => current });
  try {
    const created = await register(server, 'Alice', 'alice@example.com');
    const token = created.body.token;
    current = new Date('2026-01-09T00:00:00.000Z'); // 8 days later, TTL is 7 days
    const me = await server.request('GET', '/api/auth/me', undefined, bearer(token));
    assert.equal(me.status, 401);
  } finally {
    await server.close();
  }
});

test('deleting an account removes the user, its data and every session', async () => {
  const server = await startTestServer({ config: { requireAuth: true } });
  try {
    const alice = await register(server, 'Alice', 'alice@example.com');
    const bob = await register(server, 'Bob', 'bob@example.com');
    assert.equal(alice.status, 201);

    // Give Alice some data to remove.
    const budget = await server.request(
      'POST',
      '/api/dashboard/budget',
      {
        monthlyIncome: 4000,
        categories: {
          housing: 1200,
          food: 800,
          transportation: 400,
          utilities: 300,
          entertainment: 300,
          savings: 500,
          miscellaneous: 500,
        },
      },
      bearer(alice.body.token),
    );
    assert.equal(budget.status, 200);

    const unauth = await server.request('DELETE', '/api/auth/account');
    assert.equal(unauth.status, 401);

    const deleted = await server.request(
      'DELETE',
      '/api/auth/account',
      undefined,
      bearer(alice.body.token),
    );
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.deleted, true);

    // Alice can no longer authenticate and her data is gone.
    const afterDelete = await server.request(
      'GET',
      '/api/auth/me',
      undefined,
      bearer(alice.body.token),
    );
    assert.equal(afterDelete.status, 401);

    const summary = await server.request(
      'GET',
      `/api/dashboard/summary/${alice.body.user.id}`,
      undefined,
      bearer(alice.body.token),
    );
    assert.equal(summary.status, 401);

    const login = await server.request('POST', '/api/auth/login', {
      email: 'alice@example.com',
      password: 'password123',
    });
    assert.equal(login.status, 401);

    // Bob is unaffected.
    const bobMe = await server.request('GET', '/api/auth/me', undefined, bearer(bob.body.token));
    assert.equal(bobMe.status, 200);
    assert.equal(bobMe.body.user.email, 'bob@example.com');
  } finally {
    await server.close();
  }
});
