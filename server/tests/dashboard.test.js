const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers');

const FIXED_NOW = new Date('2026-12-26T12:00:00.000Z');
const USER = { 'x-user-id': 'test-user' };

const budgetPayload = {
  monthlyIncome: 5000,
  categories: {
    housing: 1500,
    food: 600,
    transportation: 400,
    utilities: 200,
    entertainment: 300,
    savings: 800,
    miscellaneous: 400,
  },
};

test('sample seed populates a coherent dashboard summary', async () => {
  const api = await startTestServer({ now: () => FIXED_NOW });
  try {
    const seeded = await api.request('POST', '/api/dashboard/sample', {}, USER);
    assert.equal(seeded.status, 200);
    assert.equal(seeded.body.hasBudget, true);
    assert.equal(seeded.body.totals.monthlyIncome, 5000);
    assert.ok(seeded.body.totals.totalSpent > 0);
    assert.equal(seeded.body.categories.length, 7);
    assert.equal(seeded.body.goals.length, 3);
    assert.ok(seeded.body.recentExpenses.length > 0);
    assert.ok(seeded.body.totals.healthScore >= 0 && seeded.body.totals.healthScore <= 100);

    const summary = await api.request('GET', '/api/dashboard/summary/test-user', undefined, USER);
    assert.equal(summary.status, 200);
    assert.equal(summary.body.goals.length, 3);

    const analytics = await api.request(
      'GET',
      '/api/dashboard/analytics/test-user',
      undefined,
      USER,
    );
    assert.equal(analytics.status, 200);
    assert.ok(analytics.body.spendingTrends.length >= 1);
    assert.ok(analytics.body.categoryBreakdown.length >= 1);
    assert.equal(analytics.body.savingsRate.planned, 800);
    assert.ok(
      !analytics.body.alerts.some((alert) => alert.category === 'savings'),
      'savings is never an overspend alert',
    );
  } finally {
    await api.close();
  }
});

test('empty dashboard summary is safe for new users', async () => {
  const api = await startTestServer();
  try {
    const { status, body } = await api.request('GET', '/api/dashboard/summary/new-user');
    assert.equal(status, 200);
    assert.equal(body.hasBudget, false);
    assert.equal(body.totals.monthlyIncome, 0);
    assert.equal(body.totals.totalSpent, 0);
    assert.equal(body.totals.healthScore, null);
    assert.deepEqual(body.goals, []);
    assert.equal(body.categories.length, 7);
    assert.ok(body.categories.every((c) => c.budgeted === 0 && c.spent === 0));
  } finally {
    await api.close();
  }
});

test('budget create, fetch, update and zero-income handling', async () => {
  const api = await startTestServer();
  try {
    const missing = await api.request('GET', '/api/dashboard/budget/nobody');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error, 'Budget not found');

    const created = await api.request('POST', '/api/dashboard/budget', budgetPayload, USER);
    assert.equal(created.status, 200);
    assert.equal(created.body.budget.totalBudgeted, 4200);
    assert.equal(created.body.budget.remaining, 800);
    assert.equal(created.body.budget.percentages.housing, 30);
    assert.equal(created.body.analysis.categoryAnalysis.savings, 16);
    assert.ok(Array.isArray(created.body.recommendations));

    const fetched = await api.request('GET', '/api/dashboard/budget/test-user');
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.budget.monthlyIncome, 5000);

    // Zero income must not produce NaN percentages or crash analysis.
    const zeroIncome = await api.request(
      'POST',
      '/api/dashboard/budget',
      { ...budgetPayload, monthlyIncome: 0 },
      USER,
    );
    assert.equal(zeroIncome.status, 200);
    assert.ok(Object.values(zeroIncome.body.budget.percentages).every((value) => value === 0));
    assert.equal(zeroIncome.body.analysis.allocationRate, 0);
    assert.ok(Number.isFinite(zeroIncome.body.analysis.healthScore));
  } finally {
    await api.close();
  }
});

test('budget validation rejects negative or missing categories', async () => {
  const api = await startTestServer();
  try {
    const negative = await api.request('POST', '/api/dashboard/budget', {
      ...budgetPayload,
      categories: { ...budgetPayload.categories, food: -10 },
    });
    assert.equal(negative.status, 400);
    assert.equal(negative.body.error, 'Invalid input');

    const incomplete = await api.request('POST', '/api/dashboard/budget', {
      monthlyIncome: 5000,
      categories: { housing: 1500 },
    });
    assert.equal(incomplete.status, 400);
  } finally {
    await api.close();
  }
});

test('goals are stored independently from budgets (regression: shared Map)', async () => {
  const api = await startTestServer({ now: () => FIXED_NOW });
  try {
    // Goal created before any budget exists.
    const goal = await api.request(
      'POST',
      '/api/dashboard/goals',
      {
        goal: {
          name: 'Emergency Fund',
          targetAmount: 6000,
          currentAmount: 1000,
          targetDate: '2027-06-01T00:00:00.000Z',
          category: 'emergency',
        },
      },
      USER,
    );
    assert.equal(goal.status, 201);
    assert.equal(goal.body.goal.progress, 17);
    assert.equal(goal.body.goal.remaining, 5000);
    assert.ok(goal.body.goal.monthlyTarget > 0);

    // A budget created afterwards must be a clean budget object.
    const budget = await api.request('POST', '/api/dashboard/budget', budgetPayload, USER);
    assert.equal(budget.status, 200);
    assert.equal(budget.body.budget.goals, undefined);

    const listed = await api.request('GET', '/api/dashboard/goals/test-user');
    assert.equal(listed.status, 200);
    assert.equal(listed.body.goals.length, 1);

    const goalId = goal.body.goal.id;
    const toppedUp = await api.request(
      'PATCH',
      `/api/dashboard/goals/test-user/${goalId}`,
      { addAmount: 500 },
      USER,
    );
    assert.equal(toppedUp.status, 200);
    assert.equal(toppedUp.body.goal.currentAmount, 1500);

    // Contributions are capped at the target.
    const capped = await api.request(
      'PATCH',
      `/api/dashboard/goals/test-user/${goalId}`,
      { currentAmount: 999999 },
      USER,
    );
    assert.equal(capped.body.goal.currentAmount, 6000);
    assert.equal(capped.body.goal.progress, 100);
    assert.equal(capped.body.goal.remaining, 0);

    const invalidUpdate = await api.request(
      'PATCH',
      `/api/dashboard/goals/test-user/${goalId}`,
      {},
      USER,
    );
    assert.equal(invalidUpdate.status, 400);

    const removed = await api.request(
      'DELETE',
      `/api/dashboard/goals/test-user/${goalId}`,
      undefined,
      USER,
    );
    assert.equal(removed.status, 200);
    assert.equal(removed.body.deleted, true);
  } finally {
    await api.close();
  }
});

test('goals validate payload shape', async () => {
  const api = await startTestServer();
  try {
    // The old mobile client sent { title, target } which must be rejected clearly.
    const legacy = await api.request(
      'POST',
      '/api/dashboard/goals',
      { title: 'Trip', target: '1000' },
      USER,
    );
    assert.equal(legacy.status, 400);

    const badCategory = await api.request(
      'POST',
      '/api/dashboard/goals',
      {
        goal: {
          name: 'Trip',
          targetAmount: 1000,
          targetDate: '2027-01-01T00:00:00.000Z',
          category: 'holiday',
        },
      },
      USER,
    );
    assert.equal(badCategory.status, 400);
  } finally {
    await api.close();
  }
});

test('expenses can be added, listed, filtered and deleted', async () => {
  const api = await startTestServer({ now: () => FIXED_NOW });
  try {
    const created = await api.request(
      'POST',
      '/api/dashboard/expenses',
      {
        expenses: [
          {
            amount: 45.5,
            category: 'food',
            description: 'Lunch',
            date: '2026-12-20T12:00:00.000Z',
          },
          {
            amount: 120,
            category: 'entertainment',
            description: 'Concert',
            date: '2026-11-10T12:00:00.000Z',
          },
        ],
      },
      USER,
    );
    assert.equal(created.status, 201);
    assert.equal(created.body.expenses.length, 2);
    assert.ok(
      created.body.expenses.every((expense) => expense.id && expense.userId === 'test-user'),
    );

    const all = await api.request('GET', '/api/dashboard/expenses/test-user');
    assert.equal(all.body.expenses.length, 2);
    assert.equal(all.body.analysis.totalSpent, 165.5);

    const filtered = await api.request(
      'GET',
      '/api/dashboard/expenses/test-user?startDate=2026-12-01T00:00:00.000Z&endDate=2026-12-31T23:59:59.000Z',
    );
    assert.equal(filtered.body.expenses.length, 1);
    assert.equal(filtered.body.analysis.totalSpent, 45.5);

    const expenseId = created.body.expenses[0].id;
    const removed = await api.request('DELETE', `/api/dashboard/expenses/test-user/${expenseId}`);
    assert.equal(removed.status, 200);

    const after = await api.request('GET', '/api/dashboard/expenses/test-user');
    assert.equal(after.body.expenses.length, 1);
  } finally {
    await api.close();
  }
});

test('expenses reject unknown categories and non-positive amounts', async () => {
  const api = await startTestServer();
  try {
    const badCategory = await api.request(
      'POST',
      '/api/dashboard/expenses',
      {
        expenses: [
          { amount: 10, category: 'yachts', description: 'Boat', date: '2026-12-01T00:00:00.000Z' },
        ],
      },
      USER,
    );
    assert.equal(badCategory.status, 400);

    const zero = await api.request(
      'POST',
      '/api/dashboard/expenses',
      {
        expenses: [
          {
            amount: 0,
            category: 'food',
            description: 'Free lunch',
            date: '2026-12-01T00:00:00.000Z',
          },
        ],
      },
      USER,
    );
    assert.equal(zero.status, 400);
  } finally {
    await api.close();
  }
});
