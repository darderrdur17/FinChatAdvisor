/**
 * FinBot chat helpers: prompt, fallback answers, suggestions, and lightweight
 * expense-category detection. The OpenAI call is injected by the route so the
 * endpoint can run in offline mode and be tested with a fake completion.
 */

const SYSTEM_PROMPT = `You are FinBot, a friendly personal finance educator inside FinChatAdvisor. You help people of all ages build financial literacy.

Your job:
- Explain budgeting, saving, credit, debt and investing basics in plain language
- Give concrete, actionable next steps with numbers and percentages when useful
- Help users categorise spending and set savings goals
- Encourage responsible habits and long-term thinking

Rules:
- Keep answers concise: 2-4 short paragraphs, with bullet points for steps
- Use markdown: **bold** for key terms, "-" for bullet lists
- Never recommend specific stocks, crypto or financial products; suggest consulting a licensed advisor for personal investment decisions
- You are an educational tool, not a licensed financial advisor. Say so if asked for personal advice
- Use at most one or two emojis, only when they add warmth
- Ask a clarifying question when the user's situation is unclear`;

const EXPENSE_KEYWORDS = {
  housing: ['rent', 'mortgage', 'landlord', 'housing'],
  food: [
    'food',
    'restaurant',
    'grocery',
    'groceries',
    'eat',
    'dining',
    'lunch',
    'dinner',
    'breakfast',
  ],
  transportation: [
    'gas',
    'uber',
    'taxi',
    'bus',
    'train',
    'car',
    'transportation',
    'parking',
    'commute',
  ],
  utilities: [
    'electric',
    'electricity',
    'water',
    'internet',
    'phone',
    'utility',
    'utilities',
    'bills',
  ],
  entertainment: ['movie', 'netflix', 'spotify', 'game', 'concert', 'entertainment', 'streaming'],
  savings: ['save', 'saving', 'savings', 'emergency fund', 'invest', 'investment', 'retirement'],
  miscellaneous: ['amazon', 'shopping', 'clothes', 'purchase', 'buy', 'store'],
};

function analyzeExpenseCategory(message) {
  const lower = String(message || '').toLowerCase();
  const detected = [];
  for (const [category, keywords] of Object.entries(EXPENSE_KEYWORDS)) {
    if (keywords.some((keyword) => lower.includes(keyword))) detected.push(category);
  }
  return detected;
}

function generateSuggestions(message) {
  const lower = String(message || '').toLowerCase();
  if (lower.includes('budget')) {
    return [
      'Show me the 50/30/20 rule',
      'How do I track my expenses?',
      'How do I build an emergency fund?',
    ];
  }
  if (lower.includes('save') || lower.includes('emergency')) {
    return ['Emergency fund tips', 'High-yield savings accounts', 'Automatic savings strategies'];
  }
  if (lower.includes('debt') || lower.includes('credit')) {
    return [
      'Debt snowball vs avalanche',
      'How to improve my credit score',
      'Credit card best practices',
    ];
  }
  if (lower.includes('invest') || lower.includes('stock')) {
    return [
      'Beginner investment guide',
      'What are index funds?',
      'How does compound interest work?',
    ];
  }
  return [
    'Create a budget plan',
    'Set a savings goal',
    'Learn about investing',
    'Improve my credit score',
  ];
}

const FALLBACK_RULES = [
  {
    keywords: ['budget'],
    reply:
      '**Budget Planning Made Simple**\n\n' +
      'The 50/30/20 rule is a great starting point:\n' +
      '- **50%** for needs: rent, utilities, groceries\n' +
      '- **30%** for wants: entertainment, dining out\n' +
      '- **20%** for savings and debt repayment\n\n' +
      'Track your spending for one month to see where your money actually goes, then adjust one category at a time.',
  },
  {
    keywords: ['save', 'saving', 'emergency fund'],
    reply:
      '**Smart Saving Strategies**\n\n' +
      '- **Start small**: aim for a first $1,000 emergency fund\n' +
      '- **Automate**: set up a transfer to savings on payday\n' +
      '- **Build up**: work toward 3 to 6 months of essential expenses\n' +
      '- **Earn more**: keep it in a high-yield savings account\n\n' +
      'Even $25 a week adds up to $1,300 a year before any interest.',
  },
  {
    keywords: ['debt', 'credit'],
    reply:
      '**Debt and Credit Basics**\n\n' +
      '- **Avalanche**: pay minimums on all debts, then extra on the highest interest rate\n' +
      '- **Snowball**: pay minimums on all debts, then extra on the smallest balance for momentum\n\n' +
      '**Credit score tips**\n' +
      '- Pay every bill on time, since payment history is the biggest factor\n' +
      '- Keep credit utilization below 30%\n' +
      '- Keep older accounts open',
  },
  {
    keywords: ['invest', 'stock', 'compound'],
    reply:
      '**Beginner Investing Guide**\n\n' +
      '- **Index funds**: diversified and low cost\n' +
      '- **Dollar-cost averaging**: invest a fixed amount on a regular schedule\n' +
      '- **Time horizon**: think in 5+ years and expect ups and downs\n\n' +
      'Only invest money you will not need soon. For personal investment decisions, talk to a licensed financial advisor.',
  },
  {
    keywords: ['track', 'expense', 'spending'],
    reply:
      '**Expense Tracking Made Easy**\n\n' +
      '- **Apps**: use FinChatAdvisor Dashboard or a budgeting app you will actually open\n' +
      '- **Spreadsheets**: simple and fully customisable\n' +
      '- **Envelope method**: cash limits for each category\n\n' +
      'Start by tracking housing, food, transportation, utilities, entertainment, savings and miscellaneous.',
  },
  {
    keywords: ['goal', 'plan'],
    reply:
      '**Set Goals That Stick**\n\n' +
      'Use the SMART framework:\n' +
      '- **Specific**: "Save $5,000 for a vacation"\n' +
      '- **Measurable**: check progress every month\n' +
      '- **Achievable**: realistic for your income\n' +
      '- **Relevant**: aligned with your priorities\n' +
      '- **Time-bound**: pick a target date\n\n' +
      'Break big goals into monthly milestones and add them in the Dashboard.',
  },
];

const WELCOME_REPLY =
  '**Welcome to FinBot**\n\nI can help with:\n' +
  '- Budgeting and expense tracking\n' +
  '- Saving strategies and emergency funds\n' +
  '- Debt management and credit basics\n' +
  '- Investing concepts and financial goals\n\n' +
  'Try asking "How do I create a budget?" or "How does compound interest work?"';

function getFallbackResponse(message) {
  const lower = String(message || '').toLowerCase();
  const match = FALLBACK_RULES.find((rule) =>
    rule.keywords.some((keyword) => lower.includes(keyword)),
  );
  return match ? match.reply : WELCOME_REPLY;
}

function buildMessages({ message, context }) {
  const previous = context?.previousMessages || [];
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...previous.slice(-8).map(({ role, content }) => ({ role, content })),
    { role: 'user', content: message },
  ];
  const profile = context?.userProfile;
  if (profile && Object.keys(profile).length > 0) {
    messages.splice(1, 0, { role: 'system', content: `User context: ${JSON.stringify(profile)}` });
  }
  return messages;
}

module.exports = {
  SYSTEM_PROMPT,
  analyzeExpenseCategory,
  generateSuggestions,
  getFallbackResponse,
  buildMessages,
};
