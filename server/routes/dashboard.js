const express = require('express');
const Joi = require('joi');
const router = express.Router();

// Simple in-memory storage (use database in production)
let userBudgets = new Map();
let expenseCategories = new Map();

// Budget tracking endpoints
router.post('/budget', (req, res) => {
  const schema = Joi.object({
    userId: Joi.string().required(),
    monthlyIncome: Joi.number().min(0).required(),
    categories: Joi.object({
      housing: Joi.number().min(0).required(),
      food: Joi.number().min(0).required(),
      transportation: Joi.number().min(0).required(),
      utilities: Joi.number().min(0).required(),
      entertainment: Joi.number().min(0).required(),
      savings: Joi.number().min(0).required(),
      miscellaneous: Joi.number().min(0).required()
    }).required()
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { userId, monthlyIncome, categories } = value;
  
  // Calculate totals and percentages
  const totalBudgeted = Object.values(categories).reduce((sum, val) => sum + val, 0);
  const percentages = {};
  
  Object.entries(categories).forEach(([category, amount]) => {
    percentages[category] = Math.round((amount / monthlyIncome) * 100);
  });

  const budget = {
    userId,
    monthlyIncome,
    categories,
    totalBudgeted,
    percentages,
    remaining: monthlyIncome - totalBudgeted,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  userBudgets.set(userId, budget);

  // Generate recommendations
  const recommendations = generateBudgetRecommendations(budget);

  res.json({
    budget,
    recommendations,
    analysis: analyzeBudget(budget)
  });
});

router.get('/budget/:userId', (req, res) => {
  const userId = req.params.userId;
  const budget = userBudgets.get(userId);

  if (!budget) {
    return res.status(404).json({ error: 'Budget not found' });
  }

  res.json({
    budget,
    analysis: analyzeBudget(budget),
    recommendations: generateBudgetRecommendations(budget)
  });
});

// Expense tracking
router.post('/expenses', (req, res) => {
  const schema = Joi.object({
    userId: Joi.string().required(),
    expenses: Joi.array().items(Joi.object({
      id: Joi.string(),
      amount: Joi.number().min(0).required(),
      category: Joi.string().required(),
      description: Joi.string().required(),
      date: Joi.date().iso().required()
    })).required()
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { userId, expenses } = value;
  
  // Process expenses
  const processedExpenses = expenses.map(expense => ({
    ...expense,
    id: expense.id || generateExpenseId(),
    userId,
    createdAt: new Date().toISOString()
  }));

  // Store expenses (append to existing)
  if (!expenseCategories.has(userId)) {
    expenseCategories.set(userId, []);
  }
  
  const userExpenses = expenseCategories.get(userId);
  userExpenses.push(...processedExpenses);

  // Generate spending analysis
  const analysis = analyzeSpending(userId);

  res.json({
    expenses: processedExpenses,
    analysis,
    insights: generateSpendingInsights(analysis)
  });
});

router.get('/expenses/:userId', (req, res) => {
  const userId = req.params.userId;
  const expenses = expenseCategories.get(userId) || [];
  
  // Filter by date range if provided
  const { startDate, endDate } = req.query;
  let filteredExpenses = expenses;

  if (startDate && endDate) {
    filteredExpenses = expenses.filter(expense => {
      const expenseDate = new Date(expense.date);
      return expenseDate >= new Date(startDate) && expenseDate <= new Date(endDate);
    });
  }

  const analysis = analyzeSpending(userId, startDate, endDate);

  res.json({
    expenses: filteredExpenses,
    analysis,
    insights: generateSpendingInsights(analysis)
  });
});

// Financial goals
router.post('/goals', (req, res) => {
  const schema = Joi.object({
    userId: Joi.string().required(),
    goal: Joi.object({
      name: Joi.string().required(),
      targetAmount: Joi.number().min(0).required(),
      currentAmount: Joi.number().min(0).default(0),
      targetDate: Joi.date().iso().required(),
      category: Joi.string().valid('emergency', 'vacation', 'house', 'car', 'education', 'retirement', 'other').required()
    }).required()
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { userId, goal } = value;
  
  // Calculate goal metrics
  const goalWithMetrics = {
    ...goal,
    id: generateGoalId(),
    userId,
    progress: goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0,
    remaining: goal.targetAmount - goal.currentAmount,
    daysLeft: Math.ceil((new Date(goal.targetDate) - new Date()) / (1000 * 60 * 60 * 24)),
    monthlyTarget: calculateMonthlyTarget(goal),
    createdAt: new Date().toISOString()
  };

  // Store goal (in production, use database)
  if (!userBudgets.has(userId)) {
    userBudgets.set(userId, { goals: [] });
  }
  
  const userData = userBudgets.get(userId);
  if (!userData.goals) userData.goals = [];
  userData.goals.push(goalWithMetrics);

  res.json({
    goal: goalWithMetrics,
    recommendations: generateGoalRecommendations(goalWithMetrics)
  });
});

// Analytics endpoint
router.get('/analytics/:userId', (req, res) => {
  const userId = req.params.userId;
  const budget = userBudgets.get(userId);
  const expenses = expenseCategories.get(userId) || [];

  // Generate comprehensive analytics
  const analytics = {
    budgetHealth: budget ? analyzeBudgetHealth(budget) : null,
    spendingTrends: analyzeSpendingTrends(expenses),
    categoryBreakdown: getCategoryBreakdown(expenses),
    monthlyComparison: getMonthlyComparison(expenses),
    savingsRate: calculateSavingsRate(budget, expenses),
    alerts: generateAlerts(budget, expenses)
  };

  res.json(analytics);
});

// Helper functions
function generateExpenseId() {
  return 'exp_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function generateGoalId() {
  return 'goal_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function generateBudgetRecommendations(budget) {
  const recommendations = [];
  const { categories, monthlyIncome, percentages } = budget;

  // Housing cost check
  if (percentages.housing > 30) {
    recommendations.push({
      type: 'warning',
      category: 'housing',
      message: 'Housing costs exceed 30% of income. Consider reducing housing expenses.',
      priority: 'high'
    });
  }

  // Savings rate check
  if (percentages.savings < 10) {
    recommendations.push({
      type: 'tip',
      category: 'savings',
      message: 'Try to save at least 10-20% of your income. Start small and increase gradually.',
      priority: 'medium'
    });
  } else if (percentages.savings >= 20) {
    recommendations.push({
      type: 'success',
      category: 'savings',
      message: 'Excellent savings rate! You\'re building a strong financial foundation.',
      priority: 'low'
    });
  }

  // Emergency fund check
  const emergencyFundTarget = monthlyIncome * 3; // 3 months of income
  if (categories.savings < emergencyFundTarget * 0.1) {
    recommendations.push({
      type: 'warning',
      category: 'emergency',
      message: 'Build an emergency fund of 3-6 months of expenses as your first priority.',
      priority: 'high'
    });
  }

  return recommendations;
}

function analyzeBudget(budget) {
  const { categories, monthlyIncome, percentages } = budget;
  
  return {
    totalAllocated: Object.values(categories).reduce((sum, val) => sum + val, 0),
    allocationRate: Math.round((Object.values(categories).reduce((sum, val) => sum + val, 0) / monthlyIncome) * 100),
    categoryAnalysis: {
      needs: percentages.housing + percentages.utilities + percentages.food + percentages.transportation,
      wants: percentages.entertainment + percentages.miscellaneous,
      savings: percentages.savings
    },
    healthScore: calculateBudgetHealthScore(budget)
  };
}

function calculateBudgetHealthScore(budget) {
  let score = 100;
  const { percentages } = budget;

  // Penalty for high housing costs (> 30%)
  if (percentages.housing > 30) {
    score -= 20;
  }

  // Penalty for low savings (< 10%)
  if (percentages.savings < 10) {
    score -= 25;
  } else if (percentages.savings >= 20) {
    score += 10; // Bonus for high savings
  }

  // Penalty for high entertainment spending (> 15%)
  if (percentages.entertainment > 15) {
    score -= 10;
  }

  return Math.max(0, Math.min(100, score));
}

function analyzeSpending(userId, startDate, endDate) {
  const expenses = expenseCategories.get(userId) || [];
  let filteredExpenses = expenses;

  if (startDate && endDate) {
    filteredExpenses = expenses.filter(expense => {
      const expenseDate = new Date(expense.date);
      return expenseDate >= new Date(startDate) && expenseDate <= new Date(endDate);
    });
  }

  const totalSpent = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const categoryTotals = {};

  filteredExpenses.forEach(expense => {
    categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
  });

  return {
    totalSpent,
    categoryTotals,
    transactionCount: filteredExpenses.length,
    averageTransaction: totalSpent / (filteredExpenses.length || 1),
    topCategories: Object.entries(categoryTotals)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([category, amount]) => ({ category, amount }))
  };
}

function generateSpendingInsights(analysis) {
  const insights = [];
  
  if (analysis.topCategories.length > 0) {
    const topCategory = analysis.topCategories[0];
    insights.push({
      type: 'info',
      message: `Your top spending category is ${topCategory.category} at $${topCategory.amount.toFixed(2)}`
    });
  }

  if (analysis.averageTransaction > 100) {
    insights.push({
      type: 'tip',
      message: 'Consider tracking larger purchases more carefully to avoid overspending.'
    });
  }

  return insights;
}

function analyzeSpendingTrends(expenses) {
  // Group expenses by month
  const monthlySpending = {};
  
  expenses.forEach(expense => {
    const month = new Date(expense.date).toISOString().slice(0, 7); // YYYY-MM
    monthlySpending[month] = (monthlySpending[month] || 0) + expense.amount;
  });

  const months = Object.keys(monthlySpending).sort();
  const trends = months.map(month => ({
    month,
    amount: monthlySpending[month]
  }));

  return trends;
}

function getCategoryBreakdown(expenses) {
  const breakdown = {};
  
  expenses.forEach(expense => {
    breakdown[expense.category] = (breakdown[expense.category] || 0) + expense.amount;
  });

  return Object.entries(breakdown).map(([category, amount]) => ({
    category,
    amount,
    percentage: Math.round((amount / expenses.reduce((sum, e) => sum + e.amount, 0)) * 100)
  }));
}

function getMonthlyComparison(expenses) {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const lastMonth = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 7);

  const currentMonthExpenses = expenses.filter(e => e.date.startsWith(currentMonth));
  const lastMonthExpenses = expenses.filter(e => e.date.startsWith(lastMonth));

  const currentTotal = currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const lastTotal = lastMonthExpenses.reduce((sum, e) => sum + e.amount, 0);

  return {
    currentMonth: { month: currentMonth, amount: currentTotal },
    lastMonth: { month: lastMonth, amount: lastTotal },
    change: currentTotal - lastTotal,
    changePercent: lastTotal > 0 ? Math.round(((currentTotal - lastTotal) / lastTotal) * 100) : 0
  };
}

function calculateSavingsRate(budget, expenses) {
  if (!budget) return null;
  
  const monthlyExpenses = expenses
    .filter(e => e.date.startsWith(new Date().toISOString().slice(0, 7)))
    .reduce((sum, e) => sum + e.amount, 0);
  
  const actualSavings = Math.max(0, budget.monthlyIncome - monthlyExpenses);
  const savingsRate = budget.monthlyIncome > 0 ? (actualSavings / budget.monthlyIncome) * 100 : 0;

  return {
    planned: budget.categories.savings,
    actual: actualSavings,
    rate: Math.round(savingsRate),
    target: Math.round((budget.categories.savings / budget.monthlyIncome) * 100)
  };
}

function generateAlerts(budget, expenses) {
  const alerts = [];
  
  if (budget) {
    // Check if overspending in any category
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthlyExpenses = expenses.filter(e => e.date.startsWith(currentMonth));
    
    const categorySpending = {};
    monthlyExpenses.forEach(expense => {
      categorySpending[expense.category] = (categorySpending[expense.category] || 0) + expense.amount;
    });

    Object.entries(budget.categories).forEach(([category, budgetAmount]) => {
      const spent = categorySpending[category] || 0;
      if (spent > budgetAmount * 0.8) {
        alerts.push({
          type: spent > budgetAmount ? 'danger' : 'warning',
          category,
          message: `${spent > budgetAmount ? 'Over budget' : 'Approaching budget limit'} for ${category}`,
          amount: spent,
          budget: budgetAmount
        });
      }
    });
  }

  return alerts;
}

function calculateMonthlyTarget(goal) {
  const daysLeft = Math.ceil((new Date(goal.targetDate) - new Date()) / (1000 * 60 * 60 * 24));
  const monthsLeft = Math.max(1, daysLeft / 30);
  return (goal.targetAmount - goal.currentAmount) / monthsLeft;
}

function generateGoalRecommendations(goal) {
  const recommendations = [];
  
  if (goal.monthlyTarget > 0) {
    recommendations.push({
      type: 'info',
      message: `Save $${goal.monthlyTarget.toFixed(2)} per month to reach your goal on time.`
    });
  }

  if (goal.progress < 25 && goal.daysLeft < 90) {
    recommendations.push({
      type: 'warning',
      message: 'You may need to increase your monthly savings to reach this goal on time.'
    });
  }

  return recommendations;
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
      debtPayments: 0 // Would need debt tracking for this
    }
  };
}

module.exports = router; 