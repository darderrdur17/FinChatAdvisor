const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { startTestServer } = require('./helpers');
const {
  contract,
  checkRefs,
  validateResponse,
  validateRequest,
  endpoint,
} = require('../lib/contract');

const root = path.resolve(__dirname, '..', '..');
const covered = new Set();

test('contract schemas resolve every $ref and generated client modules are current', () => {
  assert.deepEqual(checkRefs(contract), []);
  assert.equal(Object.keys(contract.endpoints).length, 29);
  const result = spawnSync(process.execPath, ['scripts/generate-contract.js', '--check'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('every documented endpoint conforms to its request and response schema', async () => {
  const server = await startTestServer();
  const headers = { 'Content-Type': 'application/json' };

  const call = async (method, template, { params = {}, body, auth = headers } = {}) => {
    const key = `${method} ${template}`;
    const spec = contract.endpoints[key];
    assert.ok(spec, `missing endpoint in contract: ${key}`);
    covered.add(key);

    if (spec.request && body !== undefined) {
      assert.deepEqual(
        validateRequest(spec.request, body),
        [],
        `invalid request payload for ${key}`,
      );
    }

    const response = await server.request(method, endpoint(template, params), body, auth);
    assert.ok(
      response.status >= 200 && response.status < 300,
      `${key} returned ${response.status}: ${JSON.stringify(response.body)}`,
    );
    assert.deepEqual(
      validateResponse(spec.response, response.body),
      [],
      `invalid response payload for ${key}: ${JSON.stringify(response.body)}`,
    );
    return response.body;
  };

  try {
    await call('GET', '/health');
    await call('POST', '/api/errors', {
      body: { message: 'Contract test crash', source: 'web', context: { route: '/dashboard' } },
    });

    const registered = await call('POST', '/api/auth/register', {
      body: { name: 'Contract Tester', email: 'contract@example.com', password: 'password123' },
    });
    const auth = { ...headers, Authorization: `Bearer ${registered.token}` };
    const userId = registered.user.id;

    await call('POST', '/api/auth/login', {
      body: { email: 'contract@example.com', password: 'password123' },
    });
    await call('GET', '/api/auth/me', { auth });
    await call('POST', '/api/auth/logout', { auth });

    // Logout revokes the token; get a fresh one for the remaining calls.
    const reloggedIn = await call('POST', '/api/auth/login', {
      body: { email: 'contract@example.com', password: 'password123' },
    });
    auth.Authorization = `Bearer ${reloggedIn.token}`;

    await call('POST', '/api/chat', {
      body: {
        message: 'How do I create a budget?',
        context: { previousMessages: [], userProfile: {} },
      },
      auth,
    });

    await call('GET', '/api/news/financial');
    await call('GET', '/api/news/market');

    const budgetBody = {
      monthlyIncome: 5000,
      categories: {
        housing: 1500,
        food: 600,
        transportation: 300,
        utilities: 200,
        entertainment: 300,
        savings: 1000,
        miscellaneous: 300,
      },
    };
    await call('POST', '/api/dashboard/budget', { body: budgetBody, auth });
    await call('GET', '/api/dashboard/budget/:userId', { params: { userId }, auth });

    const expenseBody = {
      expenses: [
        {
          amount: 42.5,
          category: 'food',
          description: 'Groceries',
          date: new Date().toISOString(),
        },
      ],
    };
    const createdExpenses = await call('POST', '/api/dashboard/expenses', {
      body: expenseBody,
      auth,
    });
    await call('GET', '/api/dashboard/expenses/:userId', { params: { userId }, auth });
    await call('DELETE', '/api/dashboard/expenses/:userId/:expenseId', {
      params: { userId, expenseId: createdExpenses.expenses[0].id },
      auth,
    });

    await call('GET', '/api/dashboard/goals/:userId', { params: { userId }, auth });
    const goalBody = {
      goal: {
        name: 'Emergency fund',
        targetAmount: 10000,
        targetDate: '2027-12-31',
        category: 'emergency',
      },
    };
    const createdGoal = await call('POST', '/api/dashboard/goals', { body: goalBody, auth });
    await call('PATCH', '/api/dashboard/goals/:userId/:goalId', {
      params: { userId, goalId: createdGoal.goal.id },
      body: { addAmount: 250 },
      auth,
    });
    await call('DELETE', '/api/dashboard/goals/:userId/:goalId', {
      params: { userId, goalId: createdGoal.goal.id },
      auth,
    });

    await call('GET', '/api/dashboard/analytics/:userId', { params: { userId }, auth });
    await call('GET', '/api/dashboard/summary/:userId', { params: { userId }, auth });
    await call('POST', '/api/dashboard/sample', { auth });

    await call('GET', '/api/games/budget-blitz/scenarios', { auth });
    const started = await call('POST', '/api/games/budget-blitz/start', { body: {}, auth });
    const allocation = Object.fromEntries(
      started.scenario.categories.map((category) => [category.id, category.recommended]),
    );
    await call('POST', '/api/games/budget-blitz/submit', {
      body: { gameId: started.gameId, allocation },
      auth,
    });

    const questions = await call('GET', '/api/games/quiz-quest/questions', { auth });
    await call('POST', '/api/games/quiz-quest/submit', {
      body: {
        answers: questions.questions.map((question) => ({
          questionId: question.id,
          answer: 0,
          timeTaken: 1000,
        })),
        difficulty: 'beginner',
      },
      auth,
    });

    await call('GET', '/api/games/leaderboard', { auth });
    await call('GET', '/api/games/stats/:userId', { params: { userId }, auth });

    // Account deletion is destructive, so it runs last.
    await call('DELETE', '/api/auth/account', { auth });

    assert.deepEqual(
      [...covered].sort(),
      Object.keys(contract.endpoints).sort(),
      'every documented endpoint must be exercised',
    );
  } finally {
    await server.close();
  }
});
