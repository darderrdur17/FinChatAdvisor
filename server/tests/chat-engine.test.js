const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers');
const { generateDynamicResponse, collectFacts } = require('../services/chatEngine');

test('chat engine computes question-specific budget numbers including rent share', () => {
  const reply = generateDynamicResponse('How do I budget $4,500 a month if rent is $1,600?');
  assert.match(reply, /\$4,500 monthly plan/);
  assert.match(reply, /\*\*Needs \(50%\)\*\*: \$2,250/);
  assert.match(reply, /\*\*Wants \(30%\)\*\*: \$1,350/);
  assert.match(reply, /\*\*Savings or debt payoff \(20%\)\*\*: \$900/);
  assert.match(reply, /35\.6%/);
  assert.match(reply, /leaving \$650 in needs/);
});

test('chat engine computes surplus and savings rate from income and spending', () => {
  const reply = generateDynamicResponse(
    'I earn $6,000 and spend $4,200. How much can I save each month?',
  );
  assert.match(reply, /\$1,800\/month/);
  assert.match(reply, /30\.0% savings rate/);
  assert.match(reply, /3 to 6 month emergency fund/);
});

test('chat engine computes goal timelines and required monthly deposits', () => {
  const timeline = generateDynamicResponse('How long to save $10,000 at $250 per month?');
  assert.match(timeline, /\$10,000 goal at \$250\/month/);
  assert.match(timeline, /40 months|3 years and 4 months/);

  const required = generateDynamicResponse(
    'I want to save $12,000 in 12 months. How much per month?',
  );
  assert.match(required, /\$1,000 a month/);
});

test('chat engine uses conversation history and user profile for follow-ups', () => {
  const context = {
    previousMessages: [{ role: 'user', content: 'I earn S$5,000 and spend S$3,500 a month' }],
    userProfile: { goals: ['Emergency fund'] },
  };
  const reply = generateDynamicResponse('How long will it take to save S$9,000?', context);
  assert.match(reply, /S\$9,000 goal at S\$1,500\/month/);
  assert.match(reply, /6 months/);
  assert.equal(collectFacts('How long will it take to save S$9,000?', context).income, 5000);
});

test('chat engine answers debt, credit utilization, investing and category questions with calculations', () => {
  const debt = generateDynamicResponse('I owe $4,000 at 18% APR and pay $250 a month');
  assert.match(debt, /\$4,000 at 18% APR/);
  assert.match(debt, /interest/);

  const utilization = generateDynamicResponse(
    'My credit card balance is $900 and my limit is $2,000',
  );
  assert.match(utilization, /45\.0% utilization/);
  assert.match(utilization, /under 30%/);
  assert.match(utilization, /\$300/);

  const investing = generateDynamicResponse(
    'If I invest $5,000 for 10 years at 7% return, what will it be?',
  );
  assert.match(investing, /\$5,000 invested for 10 years at 7%/);
  assert.match(investing, /\$10,048\.31/);

  const category = generateDynamicResponse('Is a $7 latte a want or a need?');
  assert.match(category, /want/);
  assert.match(category, /\$151\.67\/month/);
});

test('chat engine explains finance concepts and declines out-of-scope questions honestly', () => {
  const concept = generateDynamicResponse('Explain APR vs APY');
  assert.match(concept, /APR/);
  assert.match(concept, /5\.12% APY/);

  const outOfScope = generateDynamicResponse('What is the capital of France?');
  assert.match(outOfScope, /personal finance educator/);
  assert.match(outOfScope, /capital of France/);
  assert.doesNotMatch(outOfScope, /Welcome to FinBot/);

  const weather = generateDynamicResponse('Will it rain in Tokyo tomorrow?');
  assert.match(weather, /rain in Tokyo tomorrow/);
});

test('chat engine answers definitional questions from the concept dictionary', () => {
  // "how is it calculated" is a definition request, not a request for the
  // user's own numbers, so it must not fall through to the investing branch.
  const compound = generateDynamicResponse('What is compound interest and how is it calculated?');
  assert.match(compound, /Compound interest\*\* means you earn interest/);
  assert.match(compound, /earn interest on your previous interest/);
  assert.doesNotMatch(compound, /diversification/);

  const emergency = generateDynamicResponse('What is an emergency fund?');
  assert.match(emergency, /unexpected essentials/);
});

test('chat engine answers money arithmetic instead of refusing it', () => {
  // No currency symbol in the question, so none is invented in the answer.
  const percent = generateDynamicResponse('What is 15% of 250?');
  assert.match(percent, /15% of 250 is 37\.5/);

  const withCurrency = generateDynamicResponse('What is 10% of $4,500?');
  assert.match(withCurrency, /10% of \$4,500 is \$450/);

  const difference = generateDynamicResponse('What is $4,500 minus $1,600?');
  assert.match(difference, /\$4,500 minus \$1,600 is \$2,900/);

  const sum = generateDynamicResponse('What is 300 plus 250?');
  assert.match(sum, /300 plus 250 is 550/);

  // A year range is not a subtraction.
  const yearRange = generateDynamicResponse('What is 2026-2027?');
  assert.doesNotMatch(yearRange, /is \$-?1\b/);
});

test('chat engine computes a savings pace when the goal is stated with a deadline', () => {
  const reply = generateDynamicResponse(
    'How much should I save each month for a 5000 emergency fund over 12 months?',
  );
  assert.match(reply, /\$5,000 in 1 year/);
  assert.match(reply, /\$416\.67 a month/);
});

test('chat engine surfaces live market context when available', () => {
  const marketContext = {
    data: [
      { symbol: 'SPY', price: 740.23, changePercent: 0.79, lastUpdated: '2026-12-24' },
      { symbol: 'QQQ', price: 680.84, changePercent: 0.53, lastUpdated: '2026-12-24' },
    ],
    condition: { label: 'Broadly higher', summary: '2 of 2 tracked names rose.' },
    articles: [{ title: 'Markets edge higher', source: 'Example Wire' }],
  };
  const reply = generateDynamicResponse(
    'What is SPY trading at and what is the market news?',
    {},
    marketContext,
  );
  assert.match(reply, /SPY\*\*: \$740\.23/);
  assert.match(reply, /\+0\.79%/);
  assert.match(reply, /Markets edge higher/);
  assert.match(reply, /Broadly higher/);
});

test('POST /api/chat returns different, question-specific answers for different prompts', async () => {
  const api = await startTestServer();
  try {
    const questions = [
      'How do I budget $4,500 a month if rent is $1,600?',
      'How long to save $10,000 at $250 per month?',
      'Explain APR vs APY',
      'What is the capital of France?',
    ];
    const replies = [];
    for (const message of questions) {
      const response = await api.request('POST', '/api/chat', { message });
      assert.equal(response.status, 200);
      assert.equal(response.body.isAIResponse, false);
      assert.ok(response.body.response.length > 30);
      replies.push(response.body.response);
    }
    assert.equal(
      new Set(replies).size,
      questions.length,
      'each question must get a distinct answer',
    );
    assert.match(replies[0], /\$2,250/);
    assert.match(replies[1], /3 years and 4 months/);
    assert.match(replies[2], /APY/);
    assert.match(replies[3], /capital of France/);
  } finally {
    await api.close();
  }
});
