/**
 * Demo data generator for the dashboard's "Load sample data" action.
 * Dates are anchored inside the current month so charts and alerts populate
 * immediately regardless of when the demo runs.
 */
const SAMPLE_BUDGET = {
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

const SAMPLE_EXPENSES = [
  { description: 'Monthly rent', amount: 1500, category: 'housing', daysAgo: 20 },
  { description: 'Weekly groceries', amount: 142, category: 'food', daysAgo: 3 },
  { description: 'Supermarket run', amount: 118, category: 'food', daysAgo: 9 },
  { description: 'Dinner with friends', amount: 64, category: 'food', daysAgo: 5 },
  { description: 'Fuel', amount: 58, category: 'transportation', daysAgo: 7 },
  { description: 'Transit pass', amount: 75, category: 'transportation', daysAgo: 18 },
  { description: 'Electricity bill', amount: 96, category: 'utilities', daysAgo: 12 },
  { description: 'Internet', amount: 55, category: 'utilities', daysAgo: 14 },
  { description: 'Streaming subscriptions', amount: 38, category: 'entertainment', daysAgo: 6 },
  { description: 'Cinema tickets', amount: 32, category: 'entertainment', daysAgo: 2 },
  { description: 'Automatic savings transfer', amount: 800, category: 'savings', daysAgo: 19 },
  { description: 'Pharmacy', amount: 27, category: 'miscellaneous', daysAgo: 4 },
  { description: 'Household supplies', amount: 63, category: 'miscellaneous', daysAgo: 10 },
];

const SAMPLE_GOALS = [
  {
    name: 'Emergency Fund',
    targetAmount: 15000,
    currentAmount: 6500,
    monthsFromNow: 8,
    category: 'emergency',
  },
  {
    name: 'Vacation',
    targetAmount: 3000,
    currentAmount: 1200,
    monthsFromNow: 5,
    category: 'vacation',
  },
  {
    name: 'New Laptop',
    targetAmount: 1800,
    currentAmount: 800,
    monthsFromNow: 3,
    category: 'other',
  },
];

function addMonths(date, months) {
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() + months);
  return result.toISOString();
}

function buildSampleSeed(now = new Date()) {
  const current = new Date(now);
  const startOfMonth = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth(), 1));

  const expenses = SAMPLE_EXPENSES.map(({ daysAgo, ...expense }) => {
    const candidate = new Date(current.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    // Never place a "current month" expense before the first of the month.
    const date = candidate < startOfMonth ? startOfMonth : candidate;
    return { ...expense, date: date.toISOString() };
  });

  const goals = SAMPLE_GOALS.map(({ monthsFromNow, ...goal }) => ({
    ...goal,
    targetDate: addMonths(current, monthsFromNow),
  }));

  return { budget: SAMPLE_BUDGET, expenses, goals };
}

module.exports = { buildSampleSeed };
