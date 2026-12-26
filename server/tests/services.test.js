const test = require('node:test');
const assert = require('node:assert/strict');
const finance = require('../services/finance');
const games = require('../services/games');
const news = require('../services/news');
const chat = require('../services/chat');
const { buildSampleSeed } = require('../services/sample');

/* ----------------------------- finance ---------------------------- */

test('finance: percentages and analysis never divide by zero', () => {
  const budget = finance.buildBudget({
    userId: 'u',
    monthlyIncome: 0,
    categories: {
      housing: 0,
      food: 0,
      transportation: 0,
      utilities: 0,
      entertainment: 0,
      savings: 0,
      miscellaneous: 0,
    },
  });
  assert.deepEqual(Object.values(budget.percentages), [0, 0, 0, 0, 0, 0, 0]);
  const analysis = finance.analyzeBudget(budget);
  assert.equal(analysis.allocationRate, 0);
  assert.ok(Number.isFinite(analysis.healthScore));
});

test('finance: previousMonthKey handles month-end dates', () => {
  assert.equal(finance.previousMonthKey(new Date('2026-03-31T10:00:00Z')), '2026-02');
  assert.equal(finance.previousMonthKey(new Date('2026-01-15T10:00:00Z')), '2025-12');
  assert.equal(finance.previousMonthKey(new Date('2026-12-01T00:00:00Z')), '2026-11');
});

test('finance: monthly comparison compares real calendar months', () => {
  const now = new Date('2026-03-31T12:00:00Z');
  const expenses = [
    { amount: 100, date: '2026-03-05T00:00:00Z', category: 'food' },
    { amount: 50, date: '2026-03-20T00:00:00Z', category: 'food' },
    { amount: 300, date: '2026-02-10T00:00:00Z', category: 'food' },
  ];
  const comparison = finance.getMonthlyComparison(expenses, now);
  assert.equal(comparison.currentMonth.month, '2026-03');
  assert.equal(comparison.currentMonth.amount, 150);
  assert.equal(comparison.lastMonth.month, '2026-02');
  assert.equal(comparison.lastMonth.amount, 300);
  assert.equal(comparison.change, -150);
  assert.equal(comparison.changePercent, -50);
});

test('finance: category breakdown of empty expenses has no NaN', () => {
  assert.deepEqual(finance.getCategoryBreakdown([]), []);
  const breakdown = finance.getCategoryBreakdown([
    { amount: 30, category: 'food' },
    { amount: 70, category: 'housing' },
  ]);
  assert.equal(breakdown[0].category, 'housing');
  assert.equal(breakdown[0].percentage, 70);
});

test('finance: goal updates are clamped to the target', () => {
  const goal = finance.buildGoal(
    {
      userId: 'u',
      id: 'g1',
      goal: {
        name: 'Trip',
        targetAmount: 1000,
        currentAmount: 100,
        targetDate: '2027-01-01T00:00:00Z',
        category: 'vacation',
      },
    },
    new Date('2026-12-26T00:00:00Z'),
  );
  assert.equal(goal.daysLeft, 6);
  const updated = finance.applyGoalUpdate(
    goal,
    { addAmount: 5000 },
    new Date('2026-12-26T00:00:00Z'),
  );
  assert.equal(updated.currentAmount, 1000);
  assert.equal(updated.remaining, 0);
  assert.equal(updated.progress, 100);
  assert.equal(updated.monthlyTarget, 0);
});

test('finance: alerts skip savings and flag categories above 80% of budget', () => {
  const now = new Date('2026-12-26T00:00:00Z');
  const budget = finance.buildBudget({
    userId: 'u',
    monthlyIncome: 5000,
    categories: {
      housing: 1000,
      food: 500,
      transportation: 300,
      utilities: 200,
      entertainment: 200,
      savings: 500,
      miscellaneous: 200,
    },
  });
  const expenses = [
    { amount: 900, category: 'food', date: '2026-12-05T00:00:00Z' },
    { amount: 600, category: 'savings', date: '2026-12-05T00:00:00Z' },
    { amount: 150, category: 'housing', date: '2026-12-05T00:00:00Z' },
  ];
  const alerts = finance.generateAlerts(budget, expenses, now);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].category, 'food');
  assert.equal(alerts[0].type, 'danger');
});

test('finance: sample seed stays inside the current month', () => {
  const now = new Date('2026-12-26T12:00:00Z');
  const seed = buildSampleSeed(now);
  assert.ok(seed.expenses.length > 5);
  assert.ok(seed.expenses.every((expense) => expense.date.startsWith('2026-12')));
  assert.equal(seed.goals.length, 3);
  assert.ok(seed.goals.every((goal) => new Date(goal.targetDate) > now));
});

/* ------------------------------ games ----------------------------- */

test('games: scenario ranges are internally consistent', () => {
  for (const scenario of games.SCENARIOS) {
    assert.equal(scenario.categories.length, 7, scenario.id);
    for (const category of scenario.categories) {
      assert.ok(
        category.min <= category.recommended && category.recommended <= category.max,
        `${scenario.id}.${category.id}`,
      );
    }
    const recommendedTotal = scenario.categories.reduce((sum, c) => sum + c.recommended, 0);
    assert.equal(recommendedTotal, 100, `${scenario.id} recommendations should sum to 100`);
  }
});

test('games: blitz scoring rewards recommended allocation and penalises imbalance', () => {
  const scenario = games.getScenario('family-of-four');
  const perfect = Object.fromEntries(scenario.categories.map((c) => [c.id, c.recommended]));
  assert.equal(games.scoreBudgetBlitz(perfect, scenario).score, 100);

  const allHousing = { housing: 100 };
  assert.ok(games.scoreBudgetBlitz(allHousing, scenario).score < 20);

  // Boundary values are accepted as in-range.
  const boundary = { ...perfect, housing: scenario.categories[0].min };
  assert.equal(games.scoreBudgetBlitz(boundary, scenario).breakdown[0].inRange, true);
});

test('games: quiz bank ids are unique and every question is well formed', () => {
  const ids = new Set();
  for (const question of games.QUESTION_BANK) {
    assert.ok(!ids.has(question.id), `duplicate id ${question.id}`);
    ids.add(question.id);
    assert.equal(question.options.length, 4, question.id);
    assert.ok(question.correct >= 0 && question.correct < 4, question.id);
    assert.ok(question.explanation.length > 10, question.id);
    assert.ok(games.QUIZ_CATEGORIES.includes(question.category), `${question.id} category`);
    assert.ok(games.QUIZ_DIFFICULTIES.includes(question.difficulty), `${question.id} difficulty`);
  }
});

test('games: quiz scoring counts only answered questions', () => {
  const result = games.scoreQuiz([
    { questionId: 'b1', answer: '1', timeTaken: 100 }, // correct
    { questionId: 'b2', answer: '3', timeTaken: 100 }, // wrong
    { questionId: 'unknown', answer: '0', timeTaken: 100 }, // ignored
  ]);
  assert.equal(result.total, 2);
  assert.equal(result.correct, 1);
  assert.equal(result.score, 50);
  assert.equal(result.results[1].correctAnswer, 0);
});

/* ------------------------------ news ------------------------------ */

test('news: classification helpers', () => {
  assert.equal(news.categorizeArticle('Bitcoin hits a new high'), 'cryptocurrency');
  assert.equal(news.categorizeArticle('Fed holds interest rates'), 'monetary-policy');
  assert.equal(news.categorizeArticle('How to build a budget'), 'budgeting');
  assert.equal(news.assessImpact('Markets crash overnight'), 'high');
  assert.equal(news.assessImpact('Prices rise slightly'), 'medium');
  assert.equal(news.assessImpact('A quiet day'), 'low');
  assert.equal(news.generateSummary('First sentence. Second sentence.'), 'First sentence.');
  assert.equal(news.generateSummary(''), '');
});

test('news: live fetch falls back cleanly when NewsAPI fails or returns nothing', async () => {
  const failingHttp = {
    get: async () => {
      throw new Error('rate limited');
    },
  };
  const failed = await news.fetchFinancialNews({ apiKey: 'k', http: failingHttp });
  assert.equal(failed.isLiveData, false);
  assert.equal(failed.articles.length, 8);

  const emptyHttp = { get: async () => ({ data: { articles: [] } }) };
  const empty = await news.fetchFinancialNews({ apiKey: 'k', http: emptyHttp });
  assert.equal(empty.isLiveData, false);

  const liveHttp = {
    get: async () => ({
      data: {
        articles: [
          {
            title: 'Stocks rally as inflation cools',
            description: 'Major indexes rose today. More details follow.',
            url: 'https://example.com/a',
            source: { name: 'Example' },
            publishedAt: '2026-12-26T00:00:00Z',
            urlToImage: null,
          },
        ],
      },
    }),
  };
  const live = await news.fetchFinancialNews({ apiKey: 'k', http: liveHttp });
  assert.equal(live.isLiveData, true);
  assert.equal(live.articles.length, 1);
  assert.equal(live.articles[0].category, 'stocks');
  assert.equal(live.articles[0].impact, 'medium');

  const noKey = await news.fetchFinancialNews({ apiKey: '', http: liveHttp });
  assert.equal(noKey.isLiveData, false);
});

test('news: market quotes parse and fall back', async () => {
  const quote = news.parseQuote({
    'Global Quote': {
      '01. symbol': 'SPY',
      '05. price': '450.1200',
      '09. change': '1.2500',
      '10. change percent': '0.2785%',
      '06. volume': '1234567',
      '07. latest trading day': '2026-12-24',
    },
  });
  assert.deepEqual(quote, {
    symbol: 'SPY',
    price: 450.12,
    change: 1.25,
    changePercent: 0.2785,
    volume: 1234567,
    lastUpdated: '2026-12-24',
  });
  assert.equal(news.parseQuote({ Note: 'rate limit' }), null);

  const http = { get: async () => ({ data: { 'Global Quote': {} } }) };
  const fallback = await news.fetchMarketData({ apiKey: 'k', http });
  assert.equal(fallback.isLiveData, false);
  assert.equal(fallback.data.length, 5);
});

/* ------------------------------ chat ------------------------------ */

test('chat: helpers produce useful offline behaviour', () => {
  assert.match(chat.getFallbackResponse('How do I budget?'), /50\/30\/20/);
  assert.match(chat.getFallbackResponse('something completely unrelated'), /Welcome to FinBot/);
  assert.deepEqual(chat.analyzeExpenseCategory('I spent $40 on groceries and gas'), [
    'food',
    'transportation',
  ]);
  assert.ok(chat.generateSuggestions('help with investing').includes('What are index funds?'));

  const messages = chat.buildMessages({
    message: 'hello',
    context: { previousMessages: [{ role: 'user', content: 'hi' }], userProfile: {} },
  });
  assert.equal(messages[0].role, 'system');
  assert.equal(messages[1].content, 'hi');
  assert.equal(messages[2].content, 'hello');
});
