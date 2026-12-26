/** Shared display metadata (labels, colours, badge classes). */

export const CATEGORY_META = {
  housing: { label: 'Housing', color: '#2563eb' },
  food: { label: 'Food', color: '#10b981' },
  transportation: { label: 'Transportation', color: '#f59e0b' },
  utilities: { label: 'Utilities', color: '#ef4444' },
  entertainment: { label: 'Entertainment', color: '#8b5cf6' },
  savings: { label: 'Savings', color: '#06b6d4' },
  miscellaneous: { label: 'Miscellaneous', color: '#64748b' },
};

export const BUDGET_CATEGORIES = Object.keys(CATEGORY_META);

export const GOAL_CATEGORY_META = {
  emergency: { label: 'Emergency fund', color: '#ef4444' },
  vacation: { label: 'Vacation', color: '#f59e0b' },
  house: { label: 'House', color: '#2563eb' },
  car: { label: 'Car', color: '#6366f1' },
  education: { label: 'Education', color: '#8b5cf6' },
  retirement: { label: 'Retirement', color: '#10b981' },
  other: { label: 'Other', color: '#64748b' },
};

export const GOAL_CATEGORIES = Object.keys(GOAL_CATEGORY_META);

/** 50/30/20 starting template as share of monthly income. */
export const BUDGET_TEMPLATE = {
  housing: 0.3,
  food: 0.12,
  transportation: 0.05,
  utilities: 0.03,
  entertainment: 0.18,
  savings: 0.2,
  miscellaneous: 0.12,
};

export const BADGE_TONES = {
  slate: 'bg-slate-100 text-slate-700',
  blue: 'bg-blue-50 text-blue-700',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-700',
  violet: 'bg-violet-50 text-violet-700',
  cyan: 'bg-cyan-50 text-cyan-700',
};

export const NEWS_CATEGORY_LABELS = {
  education: 'Education',
  'personal-finance': 'Personal finance',
  investing: 'Investing',
  credit: 'Credit',
  budgeting: 'Budgeting',
  'debt-management': 'Debt',
  cryptocurrency: 'Crypto',
  'retirement-planning': 'Retirement',
  stocks: 'Stocks',
  bonds: 'Bonds',
  'monetary-policy': 'Fed policy',
  economy: 'Economy',
  general: 'General',
};

export const NEWS_CATEGORY_TONES = {
  education: 'blue',
  'personal-finance': 'green',
  investing: 'violet',
  credit: 'amber',
  budgeting: 'cyan',
  'debt-management': 'rose',
  cryptocurrency: 'violet',
  'retirement-planning': 'green',
  stocks: 'blue',
  bonds: 'slate',
  'monetary-policy': 'rose',
  economy: 'amber',
  general: 'slate',
};

export const DIFFICULTY_META = {
  beginner: {
    label: 'Beginner',
    description: 'Everyday money basics: budgets, saving and credit.',
    tone: 'green',
  },
  intermediate: {
    label: 'Intermediate',
    description: 'Compounding, credit utilisation and investing ideas.',
    tone: 'blue',
  },
  advanced: {
    label: 'Advanced',
    description: 'Tax-advantaged accounts, bonds and real returns.',
    tone: 'violet',
  },
};

export const QUIZ_CATEGORY_LABELS = {
  general: 'General',
  budgeting: 'Budgeting',
  savings: 'Saving',
  investing: 'Investing',
  credit: 'Credit',
};
