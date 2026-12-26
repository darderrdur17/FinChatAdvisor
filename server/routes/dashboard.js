const express = require('express');
const Joi = require('joi');
const { asyncHandler, validate, resolveUserId, HttpError } = require('../lib/http');
const { createId } = require('../store');
const finance = require('../services/finance');
const { buildSampleSeed } = require('../services/sample');

const money = Joi.number().min(0).max(100000000);
const userIdSchema = Joi.string().trim().max(64);

const budgetSchema = Joi.object({
  userId: userIdSchema,
  monthlyIncome: Joi.number().min(0).max(100000000).required(),
  categories: Joi.object(
    Object.fromEntries(finance.BUDGET_CATEGORIES.map((key) => [key, money.required()])),
  ).required(),
});

const expenseItemSchema = Joi.object({
  id: Joi.string().max(64),
  amount: Joi.number().positive().max(10000000).required(),
  category: Joi.string()
    .valid(...finance.BUDGET_CATEGORIES)
    .required(),
  description: Joi.string().trim().min(1).max(120).required(),
  date: Joi.date().iso().required(),
});

const expensesSchema = Joi.object({
  userId: userIdSchema,
  expenses: Joi.array().items(expenseItemSchema).min(1).max(100).required(),
});

const goalSchema = Joi.object({
  userId: userIdSchema,
  goal: Joi.object({
    name: Joi.string().trim().min(1).max(60).required(),
    targetAmount: Joi.number().positive().max(100000000).required(),
    currentAmount: Joi.number().min(0).max(100000000).default(0),
    targetDate: Joi.date().iso().required(),
    category: Joi.string()
      .valid(...finance.GOAL_CATEGORIES)
      .required(),
  }).required(),
});

const goalUpdateSchema = Joi.object({
  addAmount: Joi.number().positive().max(10000000),
  currentAmount: Joi.number().min(0).max(100000000),
}).or('addAmount', 'currentAmount');

function createDashboardRouter({ store, now = () => new Date() }) {
  const router = express.Router();

  const getBudget = (userId) => store.budgets.get(userId) || null;
  const getExpenses = (userId) => store.expenses.get(userId) || [];
  const getGoals = (userId) => store.goals.get(userId) || [];

  /* ---------------------------- Budget ---------------------------- */

  router.post(
    '/budget',
    asyncHandler((req, res) => {
      const { monthlyIncome, categories } = validate(budgetSchema, req.body);
      const userId = resolveUserId(req);
      const timestamp = now();
      const existing = getBudget(userId);
      const budget = {
        ...finance.buildBudget({ userId, monthlyIncome, categories }, timestamp),
        createdAt: existing?.createdAt || new Date(timestamp).toISOString(),
      };
      store.budgets.set(userId, budget);
      res.json({
        budget,
        analysis: finance.analyzeBudget(budget),
        recommendations: finance.generateBudgetRecommendations(budget),
      });
    }),
  );

  router.get(
    '/budget/:userId',
    asyncHandler((req, res) => {
      const userId = resolveUserId(req);
      const budget = getBudget(userId);
      if (!budget) throw HttpError(404, 'Budget not found');
      res.json({
        budget,
        analysis: finance.analyzeBudget(budget),
        recommendations: finance.generateBudgetRecommendations(budget),
      });
    }),
  );

  /* --------------------------- Expenses --------------------------- */

  router.post(
    '/expenses',
    asyncHandler((req, res) => {
      const { expenses } = validate(expensesSchema, req.body);
      const userId = resolveUserId(req);
      const timestamp = now();
      const processed = expenses.map((expense) => ({
        ...finance.normalizeExpense(expense, userId, timestamp),
        id: expense.id || createId('exp'),
      }));
      const userExpenses = [...getExpenses(userId), ...processed];
      store.expenses.set(userId, userExpenses);

      const analysis = finance.analyzeSpending(userExpenses);
      res.status(201).json({
        expenses: processed,
        analysis,
        insights: finance.generateSpendingInsights(analysis),
      });
    }),
  );

  router.get(
    '/expenses/:userId',
    asyncHandler((req, res) => {
      const userId = resolveUserId(req);
      const { startDate, endDate } = req.query;
      const filtered = finance.filterExpensesByRange(getExpenses(userId), { startDate, endDate });
      const analysis = finance.analyzeSpending(filtered);
      res.json({
        expenses: filtered,
        analysis,
        insights: finance.generateSpendingInsights(analysis),
      });
    }),
  );

  router.delete(
    '/expenses/:userId/:expenseId',
    asyncHandler((req, res) => {
      const userId = resolveUserId(req);
      const remaining = getExpenses(userId).filter(
        (expense) => expense.id !== req.params.expenseId,
      );
      if (remaining.length === getExpenses(userId).length)
        throw HttpError(404, 'Expense not found');
      store.expenses.set(userId, remaining);
      res.json({ deleted: true, id: req.params.expenseId });
    }),
  );

  /* ---------------------------- Goals ----------------------------- */

  router.get(
    '/goals/:userId',
    asyncHandler((req, res) => {
      const userId = resolveUserId(req);
      const goals = [...getGoals(userId)].sort(
        (a, b) => new Date(a.targetDate) - new Date(b.targetDate),
      );
      res.json({ goals });
    }),
  );

  router.post(
    '/goals',
    asyncHandler((req, res) => {
      const { goal } = validate(goalSchema, req.body);
      const userId = resolveUserId(req);
      const created = finance.buildGoal({ userId, goal, id: createId('goal') }, now());
      store.goals.set(userId, [...getGoals(userId), created]);
      res.status(201).json({
        goal: created,
        recommendations: finance.generateGoalRecommendations(created),
      });
    }),
  );

  router.patch(
    '/goals/:userId/:goalId',
    asyncHandler((req, res) => {
      const userId = resolveUserId(req);
      const update = validate(goalUpdateSchema, req.body);
      const goals = getGoals(userId);
      const index = goals.findIndex((goal) => goal.id === req.params.goalId);
      if (index === -1) throw HttpError(404, 'Goal not found');
      const updated = finance.applyGoalUpdate(goals[index], update, now());
      const nextGoals = [...goals];
      nextGoals[index] = updated;
      store.goals.set(userId, nextGoals);
      res.json({ goal: updated, recommendations: finance.generateGoalRecommendations(updated) });
    }),
  );

  router.delete(
    '/goals/:userId/:goalId',
    asyncHandler((req, res) => {
      const userId = resolveUserId(req);
      const goals = getGoals(userId);
      const remaining = goals.filter((goal) => goal.id !== req.params.goalId);
      if (remaining.length === goals.length) throw HttpError(404, 'Goal not found');
      store.goals.set(userId, remaining);
      res.json({ deleted: true, id: req.params.goalId });
    }),
  );

  /* --------------------------- Analytics -------------------------- */

  router.get(
    '/analytics/:userId',
    asyncHandler((req, res) => {
      const userId = resolveUserId(req);
      res.json(
        finance.buildAnalytics({ budget: getBudget(userId), expenses: getExpenses(userId) }, now()),
      );
    }),
  );

  router.get(
    '/summary/:userId',
    asyncHandler((req, res) => {
      const userId = resolveUserId(req);
      const summary = finance.buildSummary(
        { budget: getBudget(userId), expenses: getExpenses(userId), goals: getGoals(userId) },
        now(),
      );
      res.json({ userId, ...summary });
    }),
  );

  /* ------------------------- Sample data -------------------------- */

  // Seeds a realistic budget, current-month expenses and goals for demos.
  router.post(
    '/sample',
    asyncHandler((req, res) => {
      const userId = resolveUserId(req);
      const timestamp = now();
      const seed = buildSampleSeed(timestamp);

      const existing = getBudget(userId);
      const budget = {
        ...finance.buildBudget({ userId, ...seed.budget }, timestamp),
        createdAt: existing?.createdAt || new Date(timestamp).toISOString(),
      };
      store.budgets.set(userId, budget);
      store.expenses.set(
        userId,
        seed.expenses.map((expense) => ({
          ...finance.normalizeExpense(expense, userId, timestamp),
          id: createId('exp'),
        })),
      );
      store.goals.set(
        userId,
        seed.goals.map((goal) =>
          finance.buildGoal({ userId, goal, id: createId('goal') }, timestamp),
        ),
      );

      const summary = finance.buildSummary(
        { budget, expenses: getExpenses(userId), goals: getGoals(userId) },
        timestamp,
      );
      res.json({ userId, ...summary });
    }),
  );

  return router;
}

module.exports = { createDashboardRouter };
