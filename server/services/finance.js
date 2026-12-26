/**
 * Pure personal-finance calculations used by the dashboard API.
 * No Express, no I/O: every function is deterministic and unit-testable.
 */

const BUDGET_CATEGORIES = [
  'housing',
  'food',
  'transportation',
  'utilities',
  'entertainment',
  'savings',
  'miscellaneous',
];

const GOAL_CATEGORIES = [
  'emergency',
  'vacation',
  'house',
  'car',
  'education',
  'retirement',
  'other',
];

const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const sum = (values) => values.reduce((total, value) => total + Number(value || 0), 0);
const percentOf = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function monthKey(date = new Date()) {
  return new Date(date).toISOString().slice(0, 7);
}

function previousMonthKey(date = new Date()) {
  const d = new Date(date);
  d.setUTCDate(1); // avoid day-of-month overflow (e.g. 31 March -> 3 March)
  d.setUTCMonth(d.getUTCMonth() - 1);
  return d.toISOString().slice(0, 7);
}

function daysBetween(from, to) {
  return Math.ceil((new Date(to) - new Date(from)) / (1000 * 60 * 60 * 24));
}

/* ------------------------------------------------------------------ */
/* Budget                                                              */
/* ------------------------------------------------------------------ */

function buildBudget({ userId, monthlyIncome, categories }, now = new Date()) {
  const totalBudgeted = round2(sum(Object.values(categories)));
  const percentages = {};
  for (const [key, amount] of Object.entries(categories)) {
    percentages[key] = percentOf(amount, monthlyIncome);
  }
  const timestamp = new Date(now).toISOString();
  return {
    userId,
    monthlyIncome,
    categories,
    totalBudgeted,
    percentages,
    remaining: round2(monthlyIncome - totalBudgeted),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function calculateBudgetHealthScore(budget) {
  let score = 100;
  const { percentages, monthlyIncome } = budget;

  if (percentages.housing > 30) score -= 20;
  if (percentages.savings < 10) score -= 25;
  else if (percentages.savings >= 20) score += 10;
  if (percentages.entertainment > 15) score -= 10;
  if (monthlyIncome > 0 && budget.totalBudgeted > monthlyIncome) score -= 10;

  return Math.max(0, Math.min(100, score));
}

function analyzeBudget(budget) {
  const { categories, monthlyIncome, percentages } = budget;
  const totalAllocated = round2(sum(Object.values(categories)));
  return {
    totalAllocated,
    allocationRate: percentOf(totalAllocated, monthlyIncome),
    categoryAnalysis: {
      needs:
        percentages.housing + percentages.utilities + percentages.food + percentages.transportation,
      wants: percentages.entertainment + percentages.miscellaneous,
      savings: percentages.savings,
    },
    healthScore: calculateBudgetHealthScore(budget),
  };
}

function analyzeBudgetHealth(budget) {
  const score = calculateBudgetHealthScore(budget);
  let status = 'good';
  if (score < 60) status = 'poor';
  else if (score < 80) status = 'fair';
  else if (score >= 90) status = 'excellent';

  return {
    score,
    status,
    factors: {
      savingsRate: budget.percentages.savings,
      housingCost: budget.percentages.housing,
      debtPayments: 0, // debt tracking is not modelled yet
    },
  };
}

function generateBudgetRecommendations(budget) {
  const recommendations = [];
  const { categories, monthlyIncome, percentages } = budget;

  if (percentages.housing > 30) {
    recommendations.push({
      type: 'warning',
      category: 'housing',
      message: 'Housing costs exceed 30% of income. Consider reducing housing expenses.',
      priority: 'high',
    });
  }

  if (percentages.savings < 10) {
    recommendations.push({
      type: 'tip',
      category: 'savings',
      message: 'Try to save at least 10-20% of your income. Start small and increase gradually.',
      priority: 'medium',
    });
  } else if (percentages.savings >= 20) {
    recommendations.push({
      type: 'success',
      category: 'savings',
      message: "Excellent savings rate! You're building a strong financial foundation.",
      priority: 'low',
    });
  }

  const emergencyFundTarget = monthlyIncome * 3;
  if (emergencyFundTarget > 0 && categories.savings < emergencyFundTarget * 0.1) {
    recommendations.push({
      type: 'warning',
      category: 'emergency',
      message: 'Build an emergency fund of 3-6 months of expenses as your first priority.',
      priority: 'high',
    });
  }

  return recommendations;
}

/* ------------------------------------------------------------------ */
/* Expenses                                                            */
/* ------------------------------------------------------------------ */

function normalizeExpense(expense, userId, now = new Date()) {
  return {
    ...expense,
    userId,
    date: new Date(expense.date).toISOString(),
    createdAt: new Date(now).toISOString(),
  };
}

function filterExpensesByRange(expenses, { startDate, endDate } = {}) {
  if (!startDate && !endDate) return expenses;
  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;
  return expenses.filter((expense) => {
    const date = new Date(expense.date);
    if (start && date < start) return false;
    if (end && date > end) return false;
    return true;
  });
}

function analyzeSpending(expenses) {
  const totalSpent = round2(sum(expenses.map((expense) => expense.amount)));
  const categoryTotals = {};

  for (const expense of expenses) {
    categoryTotals[expense.category] = round2(
      (categoryTotals[expense.category] || 0) + expense.amount,
    );
  }

  return {
    totalSpent,
    categoryTotals,
    transactionCount: expenses.length,
    averageTransaction: expenses.length ? round2(totalSpent / expenses.length) : 0,
    topCategories: Object.entries(categoryTotals)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([category, amount]) => ({ category, amount })),
  };
}

function generateSpendingInsights(analysis) {
  const insights = [];
  if (analysis.topCategories.length > 0) {
    const top = analysis.topCategories[0];
    insights.push({
      type: 'info',
      message: `Your top spending category is ${top.category} at $${top.amount.toFixed(2)}`,
    });
  }
  if (analysis.averageTransaction > 100) {
    insights.push({
      type: 'tip',
      message: 'Consider tracking larger purchases more carefully to avoid overspending.',
    });
  }
  return insights;
}

/* ------------------------------------------------------------------ */
/* Goals                                                               */
/* ------------------------------------------------------------------ */

function withGoalMetrics(goal, now = new Date()) {
  const remaining = round2(Math.max(0, goal.targetAmount - goal.currentAmount));
  const daysLeft = Math.max(0, daysBetween(now, goal.targetDate));
  const monthsLeft = Math.max(1, daysLeft / 30);
  return {
    ...goal,
    progress:
      goal.targetAmount > 0
        ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
        : 0,
    remaining,
    daysLeft,
    monthlyTarget: round2(remaining / monthsLeft),
  };
}

function buildGoal({ userId, goal, id }, now = new Date()) {
  return {
    ...withGoalMetrics(goal, now),
    id,
    userId,
    createdAt: new Date(now).toISOString(),
  };
}

function applyGoalUpdate(goal, update, now = new Date()) {
  let currentAmount = goal.currentAmount;
  if (typeof update.addAmount === 'number') currentAmount += update.addAmount;
  if (typeof update.currentAmount === 'number') currentAmount = update.currentAmount;
  currentAmount = Math.max(0, Math.min(goal.targetAmount, round2(currentAmount)));
  return {
    ...withGoalMetrics({ ...goal, currentAmount }, now),
    updatedAt: new Date(now).toISOString(),
  };
}

function generateGoalRecommendations(goal) {
  const recommendations = [];
  if (goal.remaining <= 0) {
    recommendations.push({
      type: 'success',
      message: 'Goal reached. Time to celebrate and set the next one!',
    });
    return recommendations;
  }
  if (goal.monthlyTarget > 0) {
    recommendations.push({
      type: 'info',
      message: `Save $${goal.monthlyTarget.toFixed(2)} per month to reach your goal on time.`,
    });
  }
  if (goal.progress < 25 && goal.daysLeft < 90) {
    recommendations.push({
      type: 'warning',
      message: 'You may need to increase your monthly savings to reach this goal on time.',
    });
  }
  return recommendations;
}

/* ------------------------------------------------------------------ */
/* Analytics                                                           */
/* ------------------------------------------------------------------ */

function analyzeSpendingTrends(expenses) {
  const monthly = {};
  for (const expense of expenses) {
    const month = monthKey(expense.date);
    monthly[month] = round2((monthly[month] || 0) + expense.amount);
  }
  return Object.keys(monthly)
    .sort()
    .map((month) => ({ month, amount: monthly[month] }));
}

function getCategoryBreakdown(expenses) {
  const total = sum(expenses.map((expense) => expense.amount));
  const totals = {};
  for (const expense of expenses) {
    totals[expense.category] = round2((totals[expense.category] || 0) + expense.amount);
  }
  return Object.entries(totals)
    .map(([category, amount]) => ({ category, amount, percentage: percentOf(amount, total) }))
    .sort((a, b) => b.amount - a.amount);
}

function getMonthlyComparison(expenses, now = new Date()) {
  const current = monthKey(now);
  const previous = previousMonthKey(now);
  const currentTotal = round2(
    sum(expenses.filter((e) => monthKey(e.date) === current).map((e) => e.amount)),
  );
  const previousTotal = round2(
    sum(expenses.filter((e) => monthKey(e.date) === previous).map((e) => e.amount)),
  );

  return {
    currentMonth: { month: current, amount: currentTotal },
    lastMonth: { month: previous, amount: previousTotal },
    change: round2(currentTotal - previousTotal),
    changePercent:
      previousTotal > 0 ? Math.round(((currentTotal - previousTotal) / previousTotal) * 100) : 0,
  };
}

function calculateSavingsRate(budget, expenses, now = new Date()) {
  if (!budget) return null;
  const current = monthKey(now);
  const monthlyExpenses = sum(
    expenses.filter((e) => monthKey(e.date) === current).map((e) => e.amount),
  );
  const actualSavings = Math.max(0, budget.monthlyIncome - monthlyExpenses);
  return {
    planned: budget.categories.savings,
    actual: round2(actualSavings),
    rate: percentOf(actualSavings, budget.monthlyIncome),
    target: percentOf(budget.categories.savings, budget.monthlyIncome),
  };
}

function generateAlerts(budget, expenses, now = new Date()) {
  const alerts = [];
  if (!budget) return alerts;
  const current = monthKey(now);
  const categorySpending = {};
  for (const expense of expenses.filter((e) => monthKey(e.date) === current)) {
    categorySpending[expense.category] = (categorySpending[expense.category] || 0) + expense.amount;
  }

  for (const [category, budgetAmount] of Object.entries(budget.categories)) {
    // Savings hitting its target is good news, not an overspending alert.
    if (category === 'savings') continue;
    const spent = categorySpending[category] || 0;
    if (budgetAmount > 0 && spent > budgetAmount * 0.8) {
      const over = spent > budgetAmount;
      alerts.push({
        type: over ? 'danger' : 'warning',
        category,
        message: `${over ? 'Over budget' : 'Approaching budget limit'} for ${category}`,
        amount: round2(spent),
        budget: budgetAmount,
      });
    }
  }
  return alerts;
}

function buildAnalytics({ budget, expenses }, now = new Date()) {
  return {
    budgetHealth: budget ? analyzeBudgetHealth(budget) : null,
    spendingTrends: analyzeSpendingTrends(expenses),
    categoryBreakdown: getCategoryBreakdown(expenses),
    monthlyComparison: getMonthlyComparison(expenses, now),
    savingsRate: calculateSavingsRate(budget, expenses, now),
    alerts: generateAlerts(budget, expenses, now),
  };
}

/**
 * One consolidated payload for the dashboard overview screen.
 */
function buildSummary({ budget, expenses, goals }, now = new Date()) {
  const current = monthKey(now);
  const currentMonthExpenses = expenses.filter((e) => monthKey(e.date) === current);
  const spentByCategory = {};
  for (const expense of currentMonthExpenses) {
    spentByCategory[expense.category] = round2(
      (spentByCategory[expense.category] || 0) + expense.amount,
    );
  }

  const monthlyIncome = budget ? budget.monthlyIncome : 0;
  const totalBudgeted = budget ? budget.totalBudgeted : 0;
  const totalSpent = round2(sum(currentMonthExpenses.map((e) => e.amount)));
  const actualSavings = Math.max(0, monthlyIncome - totalSpent);
  const analysis = analyzeSpending(currentMonthExpenses);

  return {
    hasBudget: Boolean(budget),
    budget: budget || null,
    totals: {
      monthlyIncome,
      totalBudgeted,
      totalSpent,
      remaining: round2(monthlyIncome - totalSpent),
      savingsRate: percentOf(actualSavings, monthlyIncome),
      plannedSavingsRate: budget ? budget.percentages.savings : 0,
      healthScore: budget ? calculateBudgetHealthScore(budget) : null,
    },
    categories: BUDGET_CATEGORIES.map((key) => ({
      key,
      budgeted: budget ? budget.categories[key] || 0 : 0,
      spent: spentByCategory[key] || 0,
    })),
    goals: [...goals].sort((a, b) => new Date(a.targetDate) - new Date(b.targetDate)),
    recentExpenses: [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8),
    alerts: generateAlerts(budget, expenses, now),
    recommendations: budget ? generateBudgetRecommendations(budget) : [],
    insights: generateSpendingInsights(analysis),
  };
}

module.exports = {
  BUDGET_CATEGORIES,
  GOAL_CATEGORIES,
  round2,
  percentOf,
  monthKey,
  previousMonthKey,
  buildBudget,
  analyzeBudget,
  analyzeBudgetHealth,
  calculateBudgetHealthScore,
  generateBudgetRecommendations,
  normalizeExpense,
  filterExpensesByRange,
  analyzeSpending,
  generateSpendingInsights,
  withGoalMetrics,
  buildGoal,
  applyGoalUpdate,
  generateGoalRecommendations,
  analyzeSpendingTrends,
  getCategoryBreakdown,
  getMonthlyComparison,
  calculateSavingsRate,
  generateAlerts,
  buildAnalytics,
  buildSummary,
};
