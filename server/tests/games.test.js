const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers');

const USER = { 'x-user-id': 'gamer-1', 'x-user-name': encodeURIComponent('Ada Lovelace') };

test('budget blitz start returns a playable scenario', async () => {
  const api = await startTestServer();
  try {
    const { status, body } = await api.request('POST', '/api/games/budget-blitz/start', {
      scenarioId: 'college-student',
    });
    assert.equal(status, 200);
    assert.ok(body.gameId);
    assert.equal(body.scenario.id, 'college-student');
    assert.equal(body.scenario.monthlyIncome, 1200);
    assert.equal(body.scenario.categories.length, 7);
    assert.equal(body.timeLimit, 180);
    assert.ok(
      body.scenario.categories.every((c) => c.id && c.name && typeof c.recommended === 'number'),
    );
  } finally {
    await api.close();
  }
});

test('budget blitz scores a perfect allocation at 100 and blocks double submits', async () => {
  const api = await startTestServer();
  try {
    const start = await api.request('POST', '/api/games/budget-blitz/start', {
      scenarioId: 'young-professional',
    });
    const allocation = Object.fromEntries(
      start.body.scenario.categories.map((c) => [c.id, c.recommended]),
    );

    const submit = await api.request(
      'POST',
      '/api/games/budget-blitz/submit',
      { gameId: start.body.gameId, allocation },
      USER,
    );
    assert.equal(submit.status, 200);
    assert.equal(submit.body.score, 100);
    assert.equal(submit.body.rank, 'Master');
    assert.equal(submit.body.totalAllocated, 100);
    assert.ok(submit.body.breakdown.every((item) => item.inRange));
    assert.equal(submit.body.bestScore, 100);
    assert.ok(submit.body.achievements.some((a) => a.id === 'budget-master'));
    assert.ok(submit.body.achievements.some((a) => a.id === 'smart-saver'));

    const duplicate = await api.request(
      'POST',
      '/api/games/budget-blitz/submit',
      { gameId: start.body.gameId, allocation },
      USER,
    );
    assert.equal(duplicate.status, 409);
  } finally {
    await api.close();
  }
});

test('budget blitz penalises overspending and unallocated income', async () => {
  const api = await startTestServer();
  try {
    const start = await api.request('POST', '/api/games/budget-blitz/start', {
      scenarioId: 'young-professional',
    });
    const overspent = await api.request(
      'POST',
      '/api/games/budget-blitz/submit',
      {
        gameId: start.body.gameId,
        allocation: {
          housing: 45,
          food: 30,
          transportation: 20,
          utilities: 10,
          savings: 0,
          entertainment: 15,
          miscellaneous: 5,
        },
      },
      USER,
    );
    assert.equal(overspent.status, 200);
    assert.ok(overspent.body.score < 60);
    assert.equal(overspent.body.totalAllocated, 125);
    assert.ok(overspent.body.feedback.some((f) => f.type === 'warning' && /125%/.test(f.message)));

    const second = await api.request('POST', '/api/games/budget-blitz/start', {
      scenarioId: 'young-professional',
    });
    const empty = await api.request(
      'POST',
      '/api/games/budget-blitz/submit',
      { gameId: second.body.gameId, allocation: { housing: 0 } },
      USER,
    );
    assert.equal(empty.status, 200);
    assert.ok(empty.body.score < 10);
  } finally {
    await api.close();
  }
});

test('budget blitz validates session and payload', async () => {
  const api = await startTestServer();
  try {
    const unknown = await api.request('POST', '/api/games/budget-blitz/submit', {
      gameId: 'nope',
      allocation: { housing: 30 },
    });
    assert.equal(unknown.status, 404);

    const badAllocation = await api.request('POST', '/api/games/budget-blitz/submit', {
      gameId: 'x',
      allocation: { housing: 150 },
    });
    assert.equal(badAllocation.status, 400);

    const badScenario = await api.request('POST', '/api/games/budget-blitz/start', {
      scenarioId: 'not-a-scenario',
    });
    assert.equal(badScenario.status, 400);
  } finally {
    await api.close();
  }
});

test('quiz questions never leak answers and respect filters', async () => {
  const api = await startTestServer();
  try {
    const { status, body } = await api.request(
      'GET',
      '/api/games/quiz-quest/questions?difficulty=beginner&count=5',
    );
    assert.equal(status, 200);
    assert.equal(body.questions.length, 5);
    assert.equal(body.totalQuestions, 5);
    assert.ok(body.questions.every((q) => q.id && q.question && q.options.length === 4));
    assert.ok(body.questions.every((q) => !('correct' in q) && !('explanation' in q)));
    assert.ok(body.questions.every((q) => q.difficulty === 'beginner'));

    const credit = await api.request(
      'GET',
      '/api/games/quiz-quest/questions?difficulty=beginner&category=credit&count=5',
    );
    assert.ok(credit.body.questions.length >= 1);
    assert.ok(credit.body.questions.every((q) => q.category === 'credit'));
  } finally {
    await api.close();
  }
});

test('quiz submission is graded on the server and updates stats', async () => {
  const api = await startTestServer();
  try {
    const questions = await api.request(
      'GET',
      '/api/games/quiz-quest/questions?difficulty=beginner&count=5',
    );
    // Fetch the answers from the bank only inside the test to simulate a perfect run.
    const { QUESTION_BANK } = require('../services/games');
    const correctById = new Map(QUESTION_BANK.map((q) => [q.id, q.correct]));
    const answers = questions.body.questions.map((q, index) => ({
      questionId: q.id,
      answer: String(correctById.get(q.id)),
      timeTaken: 1200 + index * 100,
    }));

    const perfect = await api.request(
      'POST',
      '/api/games/quiz-quest/submit',
      { answers, difficulty: 'beginner' },
      USER,
    );
    assert.equal(perfect.status, 200);
    assert.equal(perfect.body.score, 100);
    assert.equal(perfect.body.correct, 5);
    assert.equal(perfect.body.total, 5);
    assert.equal(perfect.body.rank, 'Master');
    assert.ok(
      perfect.body.results.every(
        (r) => r.correct && r.explanation && typeof r.correctAnswer === 'number',
      ),
    );
    assert.ok(perfect.body.achievements.some((a) => a.id === 'quiz-ace'));

    const wrongAnswers = questions.body.questions.map((q) => ({
      questionId: q.id,
      answer: String((correctById.get(q.id) + 1) % 4),
      timeTaken: 2000,
    }));
    const zero = await api.request(
      'POST',
      '/api/games/quiz-quest/submit',
      { answers: wrongAnswers },
      USER,
    );
    assert.equal(zero.status, 200);
    assert.equal(zero.body.score, 0);
    assert.equal(zero.body.rank, 'Beginner');

    const stats = await api.request('GET', '/api/games/stats/gamer-1', undefined, USER);
    assert.equal(stats.status, 200);
    assert.equal(stats.body.totalGamesPlayed, 2);
    assert.equal(stats.body.quizBestScore, 100);
    assert.equal(stats.body.quizQuestLevel, 4);
    assert.ok(stats.body.achievements.some((a) => a.id === 'quiz-ace' && a.unlocked));
    assert.ok(stats.body.achievements.some((a) => a.id === 'frequent-player' && !a.unlocked));

    const invalid = await api.request('POST', '/api/games/quiz-quest/submit', {
      answers: [{ questionId: 'does-not-exist', answer: '0', timeTaken: 100 }],
    });
    assert.equal(invalid.status, 400);
  } finally {
    await api.close();
  }
});

test('leaderboard ranks best scores per player and uses display names', async () => {
  const api = await startTestServer();
  try {
    const start = await api.request('POST', '/api/games/budget-blitz/start', {
      scenarioId: 'young-professional',
    });
    const allocation = Object.fromEntries(
      start.body.scenario.categories.map((c) => [c.id, c.recommended]),
    );
    await api.request(
      'POST',
      '/api/games/budget-blitz/submit',
      { gameId: start.body.gameId, allocation },
      USER,
    );

    const questions = await api.request(
      'GET',
      '/api/games/quiz-quest/questions?difficulty=beginner&count=2',
    );
    const { QUESTION_BANK } = require('../services/games');
    const correctById = new Map(QUESTION_BANK.map((q) => [q.id, q.correct]));
    await api.request(
      'POST',
      '/api/games/quiz-quest/submit',
      {
        answers: questions.body.questions.map((q) => ({
          questionId: q.id,
          answer: String(correctById.get(q.id)),
          timeTaken: 500,
        })),
      },
      { 'x-user-id': 'gamer-2', 'x-user-name': 'Grace' },
    );

    const board = await api.request('GET', '/api/games/leaderboard');
    assert.equal(board.status, 200);
    assert.equal(board.body.totalPlayers, 2);
    assert.equal(board.body.leaderboard[0].score, 100);
    assert.ok(board.body.leaderboard.some((entry) => entry.userId === 'Ada Lovelace'));
    assert.ok(board.body.leaderboard.some((entry) => entry.userId === 'Grace'));

    const filtered = await api.request('GET', '/api/games/leaderboard?game=quiz-quest&limit=1');
    assert.equal(filtered.body.leaderboard.length, 1);
    assert.equal(filtered.body.leaderboard[0].game, 'quiz-quest');

    const progress = await api.request('GET', '/api/games/progress/gamer-1');
    assert.equal(progress.body.totalGamesPlayed, 1);
    assert.equal(progress.body.budgetBlitzHighScore, 100);
  } finally {
    await api.close();
  }
});
