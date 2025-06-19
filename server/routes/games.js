const express = require('express');
const Joi = require('joi');
const router = express.Router();

// Game data storage (in production, use a database)
let gameScores = new Map();
let gameProgress = new Map();

// Budget Blitz Game
router.post('/budget-blitz/start', (req, res) => {
  const gameId = generateGameId();
  const scenario = generateBudgetScenario();
  
  gameProgress.set(gameId, {
    type: 'budget-blitz',
    scenario,
    startTime: Date.now(),
    completed: false,
    score: 0
  });

  res.json({
    gameId,
    scenario,
    timeLimit: 60000, // 60 seconds
    instructions: "Allocate your monthly budget across different categories. Try to balance needs vs wants while saving for the future!"
  });
});

router.post('/budget-blitz/submit', (req, res) => {
  const schema = Joi.object({
    gameId: Joi.string().required(),
    allocation: Joi.object({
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

  const { gameId, allocation } = value;
  const game = gameProgress.get(gameId);

  if (!game) {
    return res.status(404).json({ error: 'Game not found' });
  }

  // Calculate score based on allocation
  const score = calculateBudgetScore(allocation, game.scenario);
  const feedback = generateBudgetFeedback(allocation, game.scenario);

  // Update game state
  game.completed = true;
  game.score = score;
  game.allocation = allocation;
  game.feedback = feedback;

  // Store score
  const userId = req.headers['user-id'] || 'anonymous';
  if (!gameScores.has(userId)) {
    gameScores.set(userId, []);
  }
  gameScores.get(userId).push({
    game: 'budget-blitz',
    score,
    timestamp: Date.now()
  });

  res.json({
    score,
    feedback,
    rank: calculateRank(score, 'budget-blitz'),
    achievements: checkAchievements(score, allocation)
  });
});

// Quiz Quest Game
router.get('/quiz-quest/questions', (req, res) => {
  const difficulty = req.query.difficulty || 'beginner';
  const category = req.query.category || 'general';
  
  const questions = generateQuizQuestions(difficulty, category);
  
  res.json({
    questions,
    totalQuestions: questions.length,
    timePerQuestion: 30000, // 30 seconds per question
    categories: ['general', 'budgeting', 'investing', 'credit', 'savings']
  });
});

router.post('/quiz-quest/submit', (req, res) => {
  const schema = Joi.object({
    answers: Joi.array().items(Joi.object({
      questionId: Joi.string().required(),
      answer: Joi.string().required(),
      timeTaken: Joi.number().min(0).required()
    })).required(),
    difficulty: Joi.string().valid('beginner', 'intermediate', 'advanced').default('beginner')
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { answers, difficulty } = value;
  const results = calculateQuizScore(answers, difficulty);

  // Store score
  const userId = req.headers['user-id'] || 'anonymous';
  if (!gameScores.has(userId)) {
    gameScores.set(userId, []);
  }
  gameScores.get(userId).push({
    game: 'quiz-quest',
    score: results.score,
    timestamp: Date.now(),
    difficulty
  });

  res.json(results);
});

// Leaderboard
router.get('/leaderboard', (req, res) => {
  const game = req.query.game;
  const limit = parseInt(req.query.limit) || 10;

  const allScores = [];
  for (const [userId, scores] of gameScores.entries()) {
    const gameScores = game ? 
      scores.filter(s => s.game === game) : 
      scores;
    
    if (gameScores.length > 0) {
      const bestScore = Math.max(...gameScores.map(s => s.score));
      allScores.push({
        userId: userId === 'anonymous' ? 'Anonymous' : userId,
        score: bestScore,
        game: game || 'all'
      });
    }
  }

  allScores.sort((a, b) => b.score - a.score);

  res.json({
    leaderboard: allScores.slice(0, limit),
    totalPlayers: allScores.length
  });
});

// User progress
router.get('/progress/:userId', (req, res) => {
  const userId = req.params.userId;
  const scores = gameScores.get(userId) || [];

  const progress = {
    totalGames: scores.length,
    averageScore: scores.length > 0 ? 
      scores.reduce((sum, s) => sum + s.score, 0) / scores.length : 0,
    gamesPlayed: {
      'budget-blitz': scores.filter(s => s.game === 'budget-blitz').length,
      'quiz-quest': scores.filter(s => s.game === 'quiz-quest').length
    },
    recentScores: scores.slice(-5).reverse(),
    achievements: getUserAchievements(scores)
  };

  res.json(progress);
});

// Helper functions
function generateGameId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function generateBudgetScenario() {
  const scenarios = [
    {
      name: "College Student",
      monthlyIncome: 1200,
      fixedExpenses: { housing: 400, utilities: 50 },
      description: "You're a college student with a part-time job"
    },
    {
      name: "Young Professional",
      monthlyIncome: 3500,
      fixedExpenses: { housing: 1200, utilities: 150 },
      description: "You just started your first full-time job"
    },
    {
      name: "Family of Four",
      monthlyIncome: 6000,
      fixedExpenses: { housing: 1800, utilities: 200 },
      description: "You're supporting a family with two kids"
    }
  ];

  return scenarios[Math.floor(Math.random() * scenarios.length)];
}

function calculateBudgetScore(allocation, scenario) {
  const total = Object.values(allocation).reduce((sum, val) => sum + val, 0);
  const income = scenario.monthlyIncome;
  
  let score = 100;

  // Penalty for overspending
  if (total > income) {
    score -= Math.min(50, (total - income) / income * 100);
  }

  // Bonus for appropriate savings rate
  const savingsRate = allocation.savings / income;
  if (savingsRate >= 0.20) {
    score += 20;
  } else if (savingsRate >= 0.10) {
    score += 10;
  } else if (savingsRate < 0.05) {
    score -= 15;
  }

  // Check reasonable housing percentage (< 30%)
  const housingRate = allocation.housing / income;
  if (housingRate > 0.30) {
    score -= 10;
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

function generateBudgetFeedback(allocation, scenario) {
  const feedback = [];
  const total = Object.values(allocation).reduce((sum, val) => sum + val, 0);
  const income = scenario.monthlyIncome;
  
  if (total > income) {
    feedback.push({
      type: 'warning',
      message: `You're overspending by $${total - income}. Consider reducing discretionary expenses.`
    });
  }

  const savingsRate = allocation.savings / income;
  if (savingsRate >= 0.20) {
    feedback.push({
      type: 'success',
      message: 'Excellent savings rate! You\'re on track for financial security.'
    });
  } else if (savingsRate < 0.10) {
    feedback.push({
      type: 'warning',
      message: 'Try to save at least 10-20% of your income for emergencies and future goals.'
    });
  }

  const housingRate = allocation.housing / income;
  if (housingRate > 0.30) {
    feedback.push({
      type: 'tip',
      message: 'Housing costs over 30% of income can strain your budget. Consider more affordable options.'
    });
  }

  return feedback;
}

function generateQuizQuestions(difficulty, category) {
  const questionBank = {
    beginner: [
      {
        id: 'b1',
        question: 'What is the recommended emergency fund size?',
        options: ['1 month expenses', '3-6 months expenses', '1 year expenses', '2 years expenses'],
        correct: 1,
        explanation: 'Financial experts recommend 3-6 months of expenses for emergencies.'
      },
      {
        id: 'b2',
        question: 'What does APR stand for?',
        options: ['Annual Percentage Rate', 'Average Payment Rate', 'Annual Premium Rate', 'Asset Protection Rate'],
        correct: 0,
        explanation: 'APR is Annual Percentage Rate, the yearly cost of borrowing money.'
      }
    ],
    intermediate: [
      {
        id: 'i1',
        question: 'What is compound interest?',
        options: ['Interest on principal only', 'Interest on principal and accumulated interest', 'Fixed interest rate', 'Variable interest rate'],
        correct: 1,
        explanation: 'Compound interest is interest earned on both principal and previously earned interest.'
      }
    ],
    advanced: [
      {
        id: 'a1',
        question: 'What is the difference between a Roth IRA and Traditional IRA?',
        options: ['No difference', 'Tax treatment', 'Contribution limits', 'Investment options'],
        correct: 1,
        explanation: 'The main difference is tax treatment: Roth uses after-tax dollars, Traditional uses pre-tax dollars.'
      }
    ]
  };

  return questionBank[difficulty] || questionBank.beginner;
}

function calculateQuizScore(answers, difficulty) {
  const questions = generateQuizQuestions(difficulty, 'general');
  let correct = 0;
  const results = [];

  answers.forEach(answer => {
    const question = questions.find(q => q.id === answer.questionId);
    if (question) {
      const isCorrect = question.correct === parseInt(answer.answer);
      if (isCorrect) correct++;
      
      results.push({
        questionId: answer.questionId,
        correct: isCorrect,
        explanation: question.explanation,
        timeTaken: answer.timeTaken
      });
    }
  });

  const score = Math.round((correct / questions.length) * 100);
  
  return {
    score,
    correct,
    total: questions.length,
    percentage: score,
    results,
    rank: calculateRank(score, 'quiz-quest')
  };
}

function calculateRank(score, game) {
  if (score >= 90) return 'Master';
  if (score >= 80) return 'Expert';
  if (score >= 70) return 'Advanced';
  if (score >= 60) return 'Intermediate';
  return 'Beginner';
}

function checkAchievements(score, allocation) {
  const achievements = [];

  if (score >= 90) {
    achievements.push({
      name: 'Budget Master',
      description: 'Scored 90+ on Budget Blitz',
      icon: '🏆'
    });
  }

  if (allocation && allocation.savings > 0) {
    achievements.push({
      name: 'Saver',
      description: 'Allocated money to savings',
      icon: '💰'
    });
  }

  return achievements;
}

function getUserAchievements(scores) {
  const achievements = [];
  
  if (scores.length >= 5) {
    achievements.push({
      name: 'Frequent Player',
      description: 'Played 5+ games',
      icon: '🎮'
    });
  }

  const avgScore = scores.reduce((sum, s) => sum + s.score, 0) / scores.length;
  if (avgScore >= 80) {
    achievements.push({
      name: 'High Achiever',
      description: 'Maintain 80+ average score',
      icon: '⭐'
    });
  }

  return achievements;
}

module.exports = router; 