const express = require('express');
const Joi = require('joi');
const {
  asyncHandler,
  validate,
  resolveUserId,
  resolveDisplayName,
  HttpError,
} = require('../lib/http');
const { createId } = require('../store');
const games = require('../services/games');

const startSchema = Joi.object({
  scenarioId: Joi.string().valid(...games.SCENARIOS.map((s) => s.id)),
});

const submitBlitzSchema = Joi.object({
  gameId: Joi.string().max(64).required(),
  allocation: Joi.object()
    .pattern(Joi.string().max(40), Joi.number().min(0).max(100))
    .min(1)
    .required(),
});

const quizSubmitSchema = Joi.object({
  answers: Joi.array()
    .items(
      Joi.object({
        questionId: Joi.string().max(20).required(),
        answer: Joi.alternatives().try(Joi.string().max(10), Joi.number()).required(),
        timeTaken: Joi.number().min(0).max(600000).required(),
      }),
    )
    .min(1)
    .max(20)
    .required(),
  difficulty: Joi.string()
    .valid(...games.QUIZ_DIFFICULTIES)
    .default('beginner'),
});

const SESSION_TTL_MS = 60 * 60 * 1000; // abandon an unfinished round after an hour

function createGamesRouter({ store, now = () => new Date(), random = Math.random }) {
  const router = express.Router();

  const getScores = (userId) => store.scores.get(userId) || [];
  const addScore = (userId, score) => {
    const next = [...getScores(userId), score];
    store.scores.set(userId, next);
    return next;
  };

  function pruneSessions() {
    const cutoff = now().getTime() - SESSION_TTL_MS;
    for (const [id, session] of store.gameSessions.entries()) {
      if (session.startedAt < cutoff) store.gameSessions.delete(id);
    }
  }

  /* -------------------------- Budget Blitz ------------------------ */

  router.get(
    '/budget-blitz/scenarios',
    asyncHandler((req, res) => {
      res.json({ scenarios: games.SCENARIOS, timeLimit: games.BLITZ_TIME_LIMIT_SECONDS });
    }),
  );

  router.post(
    '/budget-blitz/start',
    asyncHandler((req, res) => {
      pruneSessions();
      const { scenarioId } = validate(startSchema, req.body || {});
      const scenario = games.getScenario(scenarioId) || games.pickScenario(random);
      const gameId = createId('game');
      store.gameSessions.set(gameId, {
        scenarioId: scenario.id,
        // Only signed-in players get an owner, because the anonymous x-user-id
        // header is trivially spoofed and would only create false rejections.
        ownerId: req.user?.id || null,
        startedAt: now().getTime(),
        completed: false,
      });
      res.json({
        gameId,
        scenario,
        timeLimit: games.BLITZ_TIME_LIMIT_SECONDS,
        instructions:
          'Allocate 100% of your monthly income across the categories. Staying inside each healthy range and using the full income earns the highest score.',
      });
    }),
  );

  router.post(
    '/budget-blitz/submit',
    asyncHandler((req, res) => {
      const { gameId, allocation } = validate(submitBlitzSchema, req.body);
      const session = store.gameSessions.get(gameId);
      if (!session) throw HttpError(404, 'Game session not found or expired');
      if (session.completed) throw HttpError(409, 'This round has already been submitted');

      const userId = resolveUserId(req);
      // A round started by a signed-in player belongs to that player.
      if (session.ownerId && session.ownerId !== userId) {
        throw HttpError(403, 'This round belongs to a different session');
      }

      const scenario = games.getScenario(session.scenarioId);
      const result = games.scoreBudgetBlitz(allocation, scenario);
      const elapsedSeconds = Math.max(0, Math.round((now().getTime() - session.startedAt) / 1000));
      const timeLimit = games.BLITZ_TIME_LIMIT_SECONDS;
      // Clock drift and backgrounding are tolerated, but a long round is flagged.
      const overTime = elapsedSeconds > timeLimit + 5;
      const before = games
        .evaluateAchievements(getScores(userId))
        .filter((a) => a.unlocked)
        .map((a) => a.id);
      const savings = result.breakdown.find((item) => item.category === 'savings');

      const scores = addScore(userId, {
        game: 'budget-blitz',
        score: result.score,
        timestamp: now().getTime(),
        name: resolveDisplayName(req, userId),
        meta: {
          scenarioId: scenario.id,
          savingsInRange: Boolean(savings?.inRange),
          elapsedSeconds,
          overTime,
        },
      });
      session.completed = true;
      session.result = { score: result.score };

      const stats = games.buildGameStats(scores);
      const achievements = stats.achievements.filter((a) => a.unlocked && !before.includes(a.id));

      res.json({
        score: result.score,
        totalAllocated: result.totalAllocated,
        breakdown: result.breakdown,
        feedback: result.feedback,
        rank: result.rank,
        achievements,
        bestScore: stats.budgetBlitzHighScore,
        elapsedSeconds,
        overTime,
        scenario: { id: scenario.id, name: scenario.name, monthlyIncome: scenario.monthlyIncome },
      });
    }),
  );

  /* --------------------------- Quiz Quest ------------------------- */

  router.get(
    '/quiz-quest/questions',
    asyncHandler((req, res) => {
      const { difficulty = 'beginner', category = 'general', count = 5 } = req.query;
      const questions = games.getQuizQuestions({ difficulty, category, count }, random);
      res.json({
        questions,
        totalQuestions: questions.length,
        timePerQuestion: 30000,
        categories: games.QUIZ_CATEGORIES,
        difficulties: games.QUIZ_DIFFICULTIES,
      });
    }),
  );

  router.post(
    '/quiz-quest/submit',
    asyncHandler((req, res) => {
      const { answers, difficulty } = validate(quizSubmitSchema, req.body);
      const result = games.scoreQuiz(answers);
      if (result.total === 0) throw HttpError(400, 'No valid question ids were submitted');

      const userId = resolveUserId(req);
      const before = games
        .evaluateAchievements(getScores(userId))
        .filter((a) => a.unlocked)
        .map((a) => a.id);
      const scores = addScore(userId, {
        game: 'quiz-quest',
        score: result.score,
        timestamp: now().getTime(),
        difficulty,
        name: resolveDisplayName(req, userId),
      });

      const stats = games.buildGameStats(scores);
      res.json({
        ...result,
        difficulty,
        achievements: stats.achievements.filter((a) => a.unlocked && !before.includes(a.id)),
        bestScore: stats.quizBestScore,
      });
    }),
  );

  /* -------------------------- Leaderboard ------------------------- */

  router.get(
    '/leaderboard',
    asyncHandler((req, res) => {
      const game = req.query.game;
      const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 10, 50));
      const bestByPlayer = new Map();

      for (const [userId, scores] of store.scores.entries()) {
        for (const score of scores) {
          if (game && score.game !== game) continue;
          const key = userId;
          const entry = bestByPlayer.get(key);
          if (!entry || score.score > entry.score) {
            bestByPlayer.set(key, {
              userId:
                score.name ||
                (userId === 'anonymous'
                  ? 'Anonymous'
                  : `Player ${userId.slice(0, 4).toUpperCase()}`),
              score: score.score,
              game: score.game,
            });
          }
        }
      }

      const leaderboard = [...bestByPlayer.values()]
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
      res.json({ leaderboard, totalPlayers: bestByPlayer.size });
    }),
  );

  /* ------------------------ Progress / stats ---------------------- */

  const progressHandler = asyncHandler((req, res) => {
    const userId = resolveUserId(req);
    res.json(games.buildGameStats(getScores(userId)));
  });

  router.get('/progress/:userId', progressHandler);
  router.get('/stats/:userId', progressHandler);

  return router;
}

module.exports = { createGamesRouter };
