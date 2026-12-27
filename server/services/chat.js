/**
 * FinBot chat helpers: system prompt, dynamic offline response engine,
 * contextual follow-up suggestions, and lightweight expense-category detection.
 * The OpenAI call is injected by the route so the endpoint can run in offline
 * mode and be tested with a fake completion.
 */

const { collectFacts, generateDynamicResponse } = require('./chatEngine');

const SYSTEM_PROMPT = `You are FinBot, a friendly personal finance educator inside FinChatAdvisor. You help people of all ages build financial literacy.

Your job:
- Explain budgeting, saving, credit, debt and investing basics in plain language
- Give concrete, actionable next steps with numbers and percentages when useful
- Help users categorise spending and set savings goals
- Encourage responsible habits and long-term thinking
- Answer using the user's own figures and conversation context whenever available

Rules:
- Keep answers concise: 2-4 short paragraphs, with bullet points for steps
- Use markdown: **bold** for key terms, "-" for bullet lists
- Never recommend specific stocks, crypto or financial products; suggest consulting a licensed advisor for personal investment decisions
- You are an educational tool, not a licensed financial advisor. Say so if asked for personal advice
- Use at most one or two emojis, only when they add warmth
- Ask a clarifying question when the user's situation is unclear
- If the question is outside personal finance, say so plainly and offer a finance-related alternative instead of inventing an answer`;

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

function generateSuggestions(message, context = {}) {
  const lower = String(message || '').toLowerCase();
  const facts = collectFacts(message, context);

  if (/\b(stock|market|quote|price|spy|qqq|aapl|googl|msft|headline|news)\b/i.test(lower)) {
    return [
      'What is the current market condition?',
      'Explain index funds',
      'How should I think about market volatility?',
    ];
  }
  if (
    /\b(apr|apy|compound|inflation|net worth|utilization|index fund|etf|401\(k\)|roth)\b/i.test(
      lower,
    )
  ) {
    return [
      'How does compound interest work?',
      'Explain APR vs APY',
      'What is credit utilization?',
    ];
  }
  if (/\b(budget|split|allocate|50\/30|50-30)\b/i.test(lower)) {
    return facts.income
      ? [
          'How do I build an emergency fund?',
          'Is my rent too high?',
          'Where can I cut monthly spending?',
        ]
      : [
          'Show me the 50/30/20 rule',
          'How do I track my expenses?',
          'How do I build an emergency fund?',
        ];
  }
  if (/\b(save|saving|savings|emergency|goal|target)\b/i.test(lower)) {
    return [
      'How long will it take at this pace?',
      'How much should my emergency fund be?',
      'Automatic savings strategies',
    ];
  }
  if (/\b(debt|owe|loan|payoff|avalanche|snowball|credit card)\b/i.test(lower)) {
    return [
      'Debt snowball vs avalanche',
      'How to improve my credit score',
      'How is credit utilization calculated?',
    ];
  }
  if (/\b(credit score|credit utilization|report)\b/i.test(lower)) {
    return [
      'How to improve my credit score',
      'Credit card best practices',
      'What is a debt-to-income ratio?',
    ];
  }
  if (/\b(invest\w*|stock\w*|retirement|portfolio)\b/i.test(lower)) {
    return [
      'Beginner investment guide',
      'What are index funds?',
      'How does compound interest work?',
    ];
  }
  if (/\b(need or want|categor|expense)\b/i.test(lower)) {
    return [
      'How do I track my expenses?',
      'Create a budget plan',
      'Where can I cut monthly spending?',
    ];
  }

  const financeCue =
    /\b(money|cash|budget|save|saving|spend|spending|cost|price|debt|loan|credit|invest|interest|income|salary|rent|mortgage|tax|retirement|fund|expense|bill|financial|finance|worth|afford|dollar|\$|s\$|€|£)\b/i;
  if (!financeCue.test(lower) && lower.trim().length > 0) {
    return [
      'Help me create a budget',
      'How do I build an emergency fund?',
      'Explain compound interest',
    ];
  }
  return [
    'Create a budget plan',
    'Set a savings goal',
    'Learn about investing',
    'Improve my credit score',
  ];
}

/** Delegate to the context-aware response engine (no static keyword templates). */
function getFallbackResponse(message, context = {}, marketContext = null) {
  return generateDynamicResponse(message, context, marketContext);
}

function buildMessages({ message, context, marketContext }) {
  const previous = context?.previousMessages || [];
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...previous.slice(-8).map(({ role, content }) => ({ role, content })),
    { role: 'user', content: message },
  ];
  const contextMessages = [];
  const profile = context?.userProfile;
  if (profile && Object.keys(profile).length > 0) {
    contextMessages.push({ role: 'system', content: `User context: ${JSON.stringify(profile)}` });
  }
  if (marketContext) {
    contextMessages.push({
      role: 'system',
      content: `Current market context (educational reference, do not present as advice): ${JSON.stringify(
        {
          quotes: (marketContext.data || []).map(
            ({ symbol, price, changePercent, lastUpdated }) => ({
              symbol,
              price,
              changePercent,
              lastUpdated,
            }),
          ),
          condition: marketContext.condition,
          headlines: (marketContext.articles || []).slice(0, 3).map(({ title, source }) => ({
            title,
            source,
          })),
        },
      )}`,
    });
  }
  messages.splice(1, 0, ...contextMessages);
  return messages;
}

module.exports = {
  SYSTEM_PROMPT,
  analyzeExpenseCategory,
  generateSuggestions,
  getFallbackResponse,
  buildMessages,
};
