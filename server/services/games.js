/**
 * Learning-game logic: Budget Blitz scenarios + scoring, Quiz Quest bank +
 * grading, and achievement rules. Pure functions, no I/O.
 */

const QUIZ_CATEGORIES = ['general', 'budgeting', 'savings', 'investing', 'credit'];
const QUIZ_DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];

/* ------------------------------------------------------------------ */
/* Budget Blitz                                                        */
/* ------------------------------------------------------------------ */

const SCENARIOS = [
  {
    id: 'college-student',
    name: 'College Student',
    description:
      "You're a student with a part-time job. Cover the essentials and still put something aside.",
    monthlyIncome: 1200,
    categories: [
      { id: 'housing', name: 'Housing', icon: 'home', recommended: 35, min: 30, max: 45 },
      { id: 'food', name: 'Food', icon: 'restaurant', recommended: 20, min: 15, max: 25 },
      {
        id: 'transportation',
        name: 'Transportation',
        icon: 'car',
        recommended: 10,
        min: 5,
        max: 15,
      },
      { id: 'utilities', name: 'Utilities', icon: 'flash', recommended: 5, min: 3, max: 10 },
      { id: 'savings', name: 'Savings', icon: 'wallet', recommended: 15, min: 10, max: 25 },
      {
        id: 'entertainment',
        name: 'Entertainment',
        icon: 'game-controller',
        recommended: 10,
        min: 5,
        max: 15,
      },
      {
        id: 'miscellaneous',
        name: 'Miscellaneous',
        icon: 'ellipsis-horizontal',
        recommended: 5,
        min: 0,
        max: 10,
      },
    ],
  },
  {
    id: 'young-professional',
    name: 'Young Professional',
    description: 'First full-time job, $3,500 a month. Balance rent, fun and future-you.',
    monthlyIncome: 3500,
    categories: [
      { id: 'housing', name: 'Housing', icon: 'home', recommended: 30, min: 25, max: 40 },
      { id: 'food', name: 'Food', icon: 'restaurant', recommended: 15, min: 10, max: 20 },
      {
        id: 'transportation',
        name: 'Transportation',
        icon: 'car',
        recommended: 10,
        min: 5,
        max: 15,
      },
      { id: 'utilities', name: 'Utilities', icon: 'flash', recommended: 8, min: 5, max: 12 },
      { id: 'savings', name: 'Savings', icon: 'wallet', recommended: 20, min: 15, max: 30 },
      {
        id: 'entertainment',
        name: 'Entertainment',
        icon: 'game-controller',
        recommended: 10,
        min: 5,
        max: 15,
      },
      {
        id: 'miscellaneous',
        name: 'Miscellaneous',
        icon: 'ellipsis-horizontal',
        recommended: 7,
        min: 0,
        max: 10,
      },
    ],
  },
  {
    id: 'family-of-four',
    name: 'Family of Four',
    description:
      '$6,000 a month and two kids. Protect the family while keeping the budget balanced.',
    monthlyIncome: 6000,
    categories: [
      { id: 'housing', name: 'Housing', icon: 'home', recommended: 30, min: 25, max: 35 },
      { id: 'food', name: 'Food', icon: 'restaurant', recommended: 18, min: 15, max: 22 },
      {
        id: 'transportation',
        name: 'Transportation',
        icon: 'car',
        recommended: 12,
        min: 8,
        max: 15,
      },
      { id: 'utilities', name: 'Utilities', icon: 'flash', recommended: 7, min: 5, max: 10 },
      { id: 'savings', name: 'Savings', icon: 'wallet', recommended: 15, min: 10, max: 20 },
      {
        id: 'entertainment',
        name: 'Entertainment',
        icon: 'game-controller',
        recommended: 8,
        min: 5,
        max: 12,
      },
      {
        id: 'miscellaneous',
        name: 'Miscellaneous',
        icon: 'ellipsis-horizontal',
        recommended: 10,
        min: 5,
        max: 12,
      },
    ],
  },
];

const BLITZ_TIME_LIMIT_SECONDS = 180;

function getScenario(id) {
  return SCENARIOS.find((scenario) => scenario.id === id) || null;
}

function pickScenario(random = Math.random) {
  return SCENARIOS[Math.floor(random() * SCENARIOS.length)];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Score a percentage allocation (e.g. { housing: 30, savings: 20, ... }).
 * The category score (0-100) rewards allocations inside each category's range
 * (closer to the recommendation is better). It is then scaled by a balance
 * multiplier (70%-100%) that rewards allocating the full 100% of income, so a
 * badly balanced budget can never coast on the balance bonus alone.
 */
function scoreBudgetBlitz(allocation, scenario) {
  const safeAllocation = allocation || {};
  const breakdown = [];
  let earned = 0;
  let totalAllocated = 0;

  for (const category of scenario.categories) {
    const allocated = clamp(Number(safeAllocation[category.id]) || 0, 0, 100);
    totalAllocated += allocated;
    const inRange = allocated >= category.min && allocated <= category.max;
    let points = 0;
    if (inRange) {
      const deviation = Math.abs(allocated - category.recommended);
      const maxDeviation =
        Math.max(category.recommended - category.min, category.max - category.recommended) || 1;
      points = Math.max(0, 100 - (deviation / maxDeviation) * 100);
    }
    earned += points;
    breakdown.push({
      category: category.id,
      label: category.name,
      allocated: Math.round(allocated * 10) / 10,
      recommended: category.recommended,
      min: category.min,
      max: category.max,
      inRange,
      points: Math.round(points),
    });
  }

  const averageCategoryScore = scenario.categories.length ? earned / scenario.categories.length : 0;
  const balanceScore = Math.max(0, 100 - Math.abs(100 - totalAllocated) * 2);
  const score = clamp(
    Math.round(averageCategoryScore * (0.7 + 0.3 * (balanceScore / 100))),
    0,
    100,
  );

  return {
    score,
    totalAllocated: Math.round(totalAllocated * 10) / 10,
    breakdown,
    feedback: generateBlitzFeedback(safeAllocation, totalAllocated, scenario),
    rank: rankForScore(score),
  };
}

function generateBlitzFeedback(allocation, totalAllocated, scenario) {
  const feedback = [];
  const savings = scenario.categories.find((c) => c.id === 'savings');
  const housing = scenario.categories.find((c) => c.id === 'housing');
  const savingsAllocated = Number(allocation.savings) || 0;
  const housingAllocated = Number(allocation.housing) || 0;

  if (totalAllocated > 100) {
    feedback.push({
      type: 'warning',
      message: `You allocated ${Math.round(totalAllocated)}% of your income. Trim ${Math.round(totalAllocated - 100)}% to balance the budget.`,
    });
  } else if (totalAllocated < 100) {
    feedback.push({
      type: 'tip',
      message: `${Math.round(100 - totalAllocated)}% of your income is unassigned. Give every dollar a job, starting with savings.`,
    });
  }

  if (savings) {
    if (savingsAllocated >= savings.recommended) {
      feedback.push({
        type: 'success',
        message: `Saving ${Math.round(savingsAllocated)}% of income is a strong foundation for emergencies and goals.`,
      });
    } else if (savingsAllocated < savings.min) {
      feedback.push({
        type: 'warning',
        message: `Try to save at least ${savings.min}-${savings.recommended}% of your income. Small automatic transfers add up.`,
      });
    }
  }

  if (housing && housingAllocated > housing.max) {
    feedback.push({
      type: 'tip',
      message: `Housing above ${housing.max}% of income can squeeze the rest of your budget.`,
    });
  }

  if (feedback.length === 0) {
    feedback.push({
      type: 'success',
      message: 'Balanced budget. Every category is within a healthy range.',
    });
  }

  return feedback;
}

function rankForScore(score) {
  if (score >= 90) return 'Master';
  if (score >= 80) return 'Expert';
  if (score >= 70) return 'Advanced';
  if (score >= 60) return 'Intermediate';
  return 'Beginner';
}

/* ------------------------------------------------------------------ */
/* Achievements                                                        */
/* ------------------------------------------------------------------ */

const ACHIEVEMENTS = [
  {
    id: 'budget-master',
    name: 'Budget Master',
    description: 'Score 90 or higher in Budget Blitz',
    icon: 'trophy',
    unlocked: (scores) => scores.some((s) => s.game === 'budget-blitz' && s.score >= 90),
  },
  {
    id: 'smart-saver',
    name: 'Smart Saver',
    description: 'Allocate at least the recommended share to savings',
    icon: 'wallet',
    unlocked: (scores) => scores.some((s) => s.game === 'budget-blitz' && s.meta?.savingsInRange),
  },
  {
    id: 'quiz-ace',
    name: 'Quiz Ace',
    description: 'Score 100% on a Quiz Quest round',
    icon: 'school',
    unlocked: (scores) => scores.some((s) => s.game === 'quiz-quest' && s.score >= 100),
  },
  {
    id: 'frequent-player',
    name: 'Frequent Player',
    description: 'Play 5 or more games',
    icon: 'game-controller',
    unlocked: (scores) => scores.length >= 5,
  },
  {
    id: 'high-achiever',
    name: 'High Achiever',
    description: 'Maintain an 80+ average score',
    icon: 'star',
    unlocked: (scores) => scores.length >= 3 && averageScore(scores) >= 80,
  },
];

function averageScore(scores) {
  if (!scores.length) return 0;
  return Math.round(scores.reduce((total, s) => total + s.score, 0) / scores.length);
}

function evaluateAchievements(scores) {
  return ACHIEVEMENTS.map(({ id, name, description, icon, unlocked }) => ({
    id,
    name,
    description,
    icon,
    unlocked: unlocked(scores),
  }));
}

/* ------------------------------------------------------------------ */
/* Quiz Quest                                                          */
/* ------------------------------------------------------------------ */

const QUESTION_BANK = [
  // Beginner
  {
    id: 'b1',
    difficulty: 'beginner',
    category: 'savings',
    question: 'What is the recommended size of an emergency fund?',
    options: [
      '1 month of expenses',
      '3 to 6 months of expenses',
      '1 year of expenses',
      '2 years of expenses',
    ],
    correct: 1,
    explanation:
      'Most planners suggest 3 to 6 months of essential expenses so a job loss or repair does not become debt.',
  },
  {
    id: 'b2',
    difficulty: 'beginner',
    category: 'credit',
    question: 'What does APR stand for?',
    options: [
      'Annual Percentage Rate',
      'Average Payment Rate',
      'Annual Premium Rate',
      'Asset Protection Rate',
    ],
    correct: 0,
    explanation:
      'APR is the Annual Percentage Rate: the yearly cost of borrowing, including interest and some fees.',
  },
  {
    id: 'b3',
    difficulty: 'beginner',
    category: 'budgeting',
    question: 'In the 50/30/20 rule, what does the 20% cover?',
    options: ['Rent and utilities', 'Groceries', 'Savings and debt repayment', 'Entertainment'],
    correct: 2,
    explanation: '50% goes to needs, 30% to wants, and 20% to savings and extra debt repayment.',
  },
  {
    id: 'b4',
    difficulty: 'beginner',
    category: 'savings',
    question: 'Which account usually pays the highest interest rate?',
    options: [
      'Everyday checking account',
      'High-yield savings account',
      'Cash kept at home',
      'A standard savings account',
    ],
    correct: 1,
    explanation:
      'High-yield savings accounts typically pay much more than standard accounts while keeping deposits insured.',
  },
  {
    id: 'b5',
    difficulty: 'beginner',
    category: 'investing',
    question: 'What do you own when you buy a share of stock?',
    options: [
      'A small ownership stake in a company',
      'A loan to the government',
      'A guaranteed fixed return',
      'A savings account',
    ],
    correct: 0,
    explanation:
      'A share is partial ownership in a company. Its value rises and falls with the company and the market.',
  },
  {
    id: 'b6',
    difficulty: 'beginner',
    category: 'credit',
    question: 'Which habit helps build a strong credit score the most?',
    options: [
      'Opening many new cards',
      'Carrying a balance every month',
      'Paying bills on time',
      'Closing old accounts',
    ],
    correct: 2,
    explanation:
      'Payment history is the single biggest factor in credit scores, so on-time payments matter most.',
  },
  {
    id: 'b7',
    difficulty: 'beginner',
    category: 'budgeting',
    question: 'Which of these is a "need" in a monthly budget?',
    options: ['Streaming subscriptions', 'Rent and groceries', 'Dining out', 'Concert tickets'],
    correct: 1,
    explanation:
      'Needs are expenses required to live and work: housing, food, utilities, and essential transport.',
  },
  {
    id: 'b8',
    difficulty: 'beginner',
    category: 'savings',
    question: 'What is interest on a savings account?',
    options: [
      'A fee the bank charges you',
      'Money the bank pays you for keeping your deposit',
      'A tax on savings',
      'A type of insurance',
    ],
    correct: 1,
    explanation:
      'Banks pay interest as a percentage of your balance, which compounds when it stays in the account.',
  },
  // Intermediate
  {
    id: 'i1',
    difficulty: 'intermediate',
    category: 'investing',
    question: 'What is compound interest?',
    options: [
      'Interest on the principal only',
      'Interest on the principal plus accumulated interest',
      'A fixed interest rate',
      'A variable interest rate',
    ],
    correct: 1,
    explanation:
      'Compounding means you earn interest on your interest, which is why starting early matters so much.',
  },
  {
    id: 'i2',
    difficulty: 'intermediate',
    category: 'credit',
    question: 'What is your credit utilization ratio?',
    options: [
      'The interest rate on your card',
      'The age of your oldest account',
      'The share of your available credit that you are using',
      'Your monthly card payment',
    ],
    correct: 2,
    explanation:
      'Utilization is balances divided by total limits. Staying below 30% is a common rule of thumb.',
  },
  {
    id: 'i3',
    difficulty: 'intermediate',
    category: 'investing',
    question: 'What is an index fund?',
    options: [
      'A fund that tracks a market index such as the S&P 500',
      'A fund that guarantees returns',
      'A single company stock',
      'A type of savings bond',
    ],
    correct: 0,
    explanation:
      'Index funds hold many securities that mirror an index, giving diversification at low cost.',
  },
  {
    id: 'i4',
    difficulty: 'intermediate',
    category: 'savings',
    question: 'What does inflation do to money sitting in cash?',
    options: [
      'Increases its purchasing power',
      'Reduces its purchasing power over time',
      'Has no effect',
      'Guarantees it grows',
    ],
    correct: 1,
    explanation:
      'When prices rise, the same amount of cash buys less. Returns above inflation protect purchasing power.',
  },
  {
    id: 'i5',
    difficulty: 'intermediate',
    category: 'budgeting',
    question: 'How does the debt avalanche method work?',
    options: [
      'Pay the smallest balance first',
      'Pay every debt equally',
      'Pay only the minimums',
      'Pay extra toward the highest interest rate debt first',
    ],
    correct: 3,
    explanation:
      'Avalanche targets the highest interest rate first to minimise total interest paid. Snowball targets the smallest balance first.',
  },
  {
    id: 'i6',
    difficulty: 'intermediate',
    category: 'investing',
    question: 'What does diversification mean?',
    options: [
      'Putting all your money in one strong stock',
      'Timing the market',
      'Spreading investments to reduce risk',
      'Borrowing to invest',
    ],
    correct: 2,
    explanation:
      'Holding different asset types and sectors means no single loss can sink your whole portfolio.',
  },
  // Advanced
  {
    id: 'a1',
    difficulty: 'advanced',
    category: 'investing',
    question: 'What is the main difference between a Roth IRA and a Traditional IRA?',
    options: [
      'No difference',
      'Tax treatment of contributions and withdrawals',
      'Contribution limits',
      'Investment options',
    ],
    correct: 1,
    explanation:
      'Roth contributions are made with after-tax dollars and withdrawals are tax-free; Traditional contributions are pre-tax and withdrawals are taxed.',
  },
  {
    id: 'a2',
    difficulty: 'advanced',
    category: 'investing',
    question: 'What is dollar-cost averaging?',
    options: [
      'Investing a fixed amount at regular intervals',
      'Buying only when prices hit a low',
      'Converting all cash at once',
      'Borrowing in foreign currency',
    ],
    correct: 0,
    explanation:
      'Investing the same amount on a schedule smooths out the average purchase price over time.',
  },
  {
    id: 'a3',
    difficulty: 'advanced',
    category: 'credit',
    question: 'Which factor carries the largest weight in most credit scoring models?',
    options: [
      'Credit mix',
      'Length of credit history',
      'Payment history',
      'Number of recent inquiries',
    ],
    correct: 2,
    explanation:
      'Payment history is weighted most heavily (roughly a third of a FICO score), followed by amounts owed.',
  },
  {
    id: 'a4',
    difficulty: 'advanced',
    category: 'savings',
    question: 'What is the real rate of return?',
    options: [
      'The nominal return before fees',
      'The nominal return minus inflation',
      'The interest rate on a loan',
      'The return adjusted for taxes only',
    ],
    correct: 1,
    explanation:
      'Real return measures how much your purchasing power actually grew: nominal return minus inflation.',
  },
  {
    id: 'a5',
    difficulty: 'advanced',
    category: 'investing',
    question: 'When interest rates rise, what typically happens to existing bond prices?',
    options: ['They fall', 'They rise', 'They stay exactly the same', 'They double'],
    correct: 0,
    explanation:
      'Bond prices and yields move inversely: newer bonds pay more, so older lower-paying bonds are worth less.',
  },
];

const QUESTION_INDEX = new Map(QUESTION_BANK.map((q) => [q.id, q]));

/** Public shape sent to clients: never includes `correct` or `explanation`. */
function toPublicQuestion(question) {
  return {
    id: question.id,
    difficulty: question.difficulty,
    category: question.category,
    question: question.question,
    options: question.options,
  };
}

function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getQuizQuestions(
  { difficulty = 'beginner', category = 'general', count = 5 } = {},
  random = Math.random,
) {
  const level = QUIZ_DIFFICULTIES.includes(difficulty) ? difficulty : 'beginner';
  let pool = QUESTION_BANK.filter((q) => q.difficulty === level);
  if (category && category !== 'general') {
    const filtered = pool.filter((q) => q.category === category);
    if (filtered.length > 0) pool = filtered;
  }
  const limit = Math.max(1, Math.min(Number(count) || 5, pool.length));
  return shuffle(pool, random).slice(0, limit).map(toPublicQuestion);
}

function scoreQuiz(answers) {
  const results = [];
  let correctCount = 0;

  for (const answer of answers) {
    const question = QUESTION_INDEX.get(answer.questionId);
    if (!question) continue;
    const chosen = Number.parseInt(answer.answer, 10);
    const isCorrect = chosen === question.correct;
    if (isCorrect) correctCount += 1;
    results.push({
      questionId: question.id,
      question: question.question,
      options: question.options,
      selectedAnswer: Number.isNaN(chosen) ? null : chosen,
      correctAnswer: question.correct,
      correct: isCorrect,
      explanation: question.explanation,
      timeTaken: answer.timeTaken,
    });
  }

  const total = results.length;
  const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  return {
    score,
    correct: correctCount,
    total,
    percentage: score,
    results,
    rank: rankForScore(score),
  };
}

/* ------------------------------------------------------------------ */
/* Profile stats                                                       */
/* ------------------------------------------------------------------ */

function buildGameStats(scores) {
  const blitzScores = scores.filter((s) => s.game === 'budget-blitz');
  const quizScores = scores.filter((s) => s.game === 'quiz-quest');
  const bestQuiz = quizScores.reduce((best, s) => Math.max(best, s.score), 0);

  return {
    totalGamesPlayed: scores.length,
    budgetBlitzHighScore: blitzScores.reduce((best, s) => Math.max(best, s.score), 0),
    quizBestScore: bestQuiz,
    // Each 25 points of best quiz score unlocks a level, capped at 4.
    quizQuestLevel: quizScores.length ? Math.min(4, Math.floor(bestQuiz / 25) + 1) : 1,
    averageScore: averageScore(scores),
    gamesPlayed: {
      'budget-blitz': blitzScores.length,
      'quiz-quest': quizScores.length,
    },
    recentScores: [...scores].sort((a, b) => b.timestamp - a.timestamp).slice(0, 5),
    achievements: evaluateAchievements(scores),
  };
}

module.exports = {
  SCENARIOS,
  BLITZ_TIME_LIMIT_SECONDS,
  QUIZ_CATEGORIES,
  QUIZ_DIFFICULTIES,
  ACHIEVEMENTS,
  getScenario,
  pickScenario,
  scoreBudgetBlitz,
  rankForScore,
  evaluateAchievements,
  averageScore,
  QUESTION_BANK,
  toPublicQuestion,
  getQuizQuestions,
  scoreQuiz,
  buildGameStats,
};
