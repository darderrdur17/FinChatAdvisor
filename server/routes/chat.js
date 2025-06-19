const express = require('express');
const OpenAI = require('openai');
const Joi = require('joi');
const router = express.Router();

// Initialize OpenAI with error handling
let openai = null;
let isOpenAIAvailable = false;

try {
  if (process.env.OPENAI_API_KEY) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    isOpenAIAvailable = true;
    console.log('✅ OpenAI API initialized successfully');
  } else {
    console.log('⚠️  OpenAI API key not found - using fallback responses');
  }
} catch (error) {
  console.error('❌ Failed to initialize OpenAI:', error.message);
  isOpenAIAvailable = false;
}

// Financial advice system prompt
const SYSTEM_PROMPT = `You are FinBot, an expert personal finance advisor chatbot. Your role is to provide clear, actionable financial advice to users of all ages and experience levels.

Key responsibilities:
- Provide personalized budgeting advice
- Explain financial concepts in simple terms
- Help with saving strategies and goal setting
- Guide users on credit management and debt reduction
- Offer investment basics for beginners
- Suggest expense categorization and tracking methods

Guidelines:
- Keep responses concise but comprehensive (2-4 paragraphs max)
- Use bullet points for actionable steps
- Include specific numbers and percentages when helpful
- Always consider the user's context and financial situation
- Encourage responsible financial behavior
- If asked about specific stocks or complex investments, recommend consulting a financial advisor
- Include emojis sparingly to make responses friendly but professional

Format responses to be easily readable in a chat interface.`;

// Validation schema
const chatSchema = Joi.object({
  message: Joi.string().required().min(1).max(1000),
  context: Joi.object({
    previousMessages: Joi.array().items(Joi.object({
      role: Joi.string().valid('user', 'assistant').required(),
      content: Joi.string().required()
    })).max(10).default([]),
    userProfile: Joi.object({
      age: Joi.number().min(13).max(100),
      income: Joi.number().min(0),
      expenses: Joi.number().min(0),
      goals: Joi.array().items(Joi.string())
    }).default({})
  }).default({})
});

// Chat endpoint
router.post('/', async (req, res) => {
  try {
    // Validate input
    const { error, value } = chatSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        error: 'Invalid input', 
        details: error.details[0].message 
      });
    }

    const { message, context } = value;

    let botResponse;

    // Check if OpenAI is available
    if (isOpenAIAvailable && openai) {
      try {
        // Build conversation history
        const messages = [
          { role: 'system', content: SYSTEM_PROMPT },
          ...context.previousMessages.slice(-8), // Keep last 8 messages for context
          { role: 'user', content: message }
        ];

        // Add user context if available
        if (context.userProfile && Object.keys(context.userProfile).length > 0) {
          const profileContext = `User context: ${JSON.stringify(context.userProfile)}`;
          messages.splice(1, 0, { role: 'system', content: profileContext });
        }

        // Get response from OpenAI
        const completion = await openai.chat.completions.create({
          model: 'gpt-3.5-turbo',
          messages: messages,
          max_tokens: 500,
          temperature: 0.7,
          presence_penalty: 0.1,
          frequency_penalty: 0.1
        });

        botResponse = completion.choices[0].message.content;
      } catch (apiError) {
        console.error('OpenAI API Error:', apiError);
        botResponse = getFallbackResponse(message);
      }
    } else {
      // Use fallback response when OpenAI is not available
      botResponse = getFallbackResponse(message);
    }

    // Analyze user message for expense categorization (simple keyword matching)
    const expenseCategories = analyzeExpenseCategory(message);

    res.json({
      response: botResponse,
      suggestions: generateSuggestions(message),
      expenseCategories: expenseCategories,
      timestamp: new Date().toISOString(),
      isAIResponse: isOpenAIAvailable && openai
    });

  } catch (error) {
    console.error('Chat API Error:', error);
    
    res.status(500).json({ 
      error: 'Failed to process chat message',
      fallback: getFallbackResponse(req.body.message || ''),
      isAIResponse: false
    });
  }
});

// Helper function to analyze expense categories
function analyzeExpenseCategory(message) {
  const categories = {
    food: ['food', 'restaurant', 'grocery', 'eat', 'dining', 'lunch', 'dinner', 'breakfast'],
    transport: ['gas', 'uber', 'taxi', 'bus', 'train', 'car', 'transportation', 'parking'],
    entertainment: ['movie', 'netflix', 'spotify', 'game', 'concert', 'entertainment'],
    utilities: ['electric', 'water', 'internet', 'phone', 'utility', 'bills'],
    shopping: ['amazon', 'shopping', 'clothes', 'purchase', 'buy', 'store'],
    health: ['doctor', 'medicine', 'pharmacy', 'hospital', 'health', 'medical'],
    education: ['tuition', 'books', 'course', 'school', 'education', 'learning']
  };

  const detected = [];
  const lowerMessage = message.toLowerCase();

  for (const [category, keywords] of Object.entries(categories)) {
    if (keywords.some(keyword => lowerMessage.includes(keyword))) {
      detected.push(category);
    }
  }

  return detected;
}

// Generate contextual suggestions
function generateSuggestions(message) {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('budget')) {
    return [
      "Show me the 50/30/20 rule",
      "How to track my expenses?",
      "What's a good budgeting app?"
    ];
  } else if (lowerMessage.includes('save')) {
    return [
      "Emergency fund tips",
      "High-yield savings accounts",
      "Automatic savings strategies"
    ];
  } else if (lowerMessage.includes('debt') || lowerMessage.includes('credit')) {
    return [
      "Debt snowball vs avalanche",
      "How to improve credit score",
      "Credit card best practices"
    ];
  } else if (lowerMessage.includes('invest')) {
    return [
      "Beginner investment guide",
      "What are index funds?",
      "Risk tolerance assessment"
    ];
  }

  return [
    "Create a budget plan",
    "Set savings goals",
    "Learn about investing",
    "Improve credit score"
  ];
}

// Enhanced fallback responses when AI is unavailable
function getFallbackResponse(message) {
  const lowerMessage = message.toLowerCase();
  
  // Budget-related questions
  if (lowerMessage.includes('budget')) {
    return "💰 **Budget Planning Made Simple!**\n\nThe 50/30/20 rule is a great starting point:\n• **50%** for needs (rent, utilities, groceries)\n• **30%** for wants (entertainment, dining out)\n• **20%** for savings and debt repayment\n\n📊 Track your expenses for a month to see where your money actually goes. Many people are surprised by their spending patterns!";
  }
  
  // Saving-related questions
  if (lowerMessage.includes('save') || lowerMessage.includes('emergency fund')) {
    return "🏦 **Smart Saving Strategies!**\n\n1. **Start small**: Begin with $1,000 emergency fund\n2. **Automate**: Set up automatic transfers to savings\n3. **Build up**: Aim for 3-6 months of expenses\n4. **High-yield**: Use savings accounts with better interest rates\n\n💡 Even $25/week adds up to $1,300 per year!";
  }
  
  // Debt-related questions
  if (lowerMessage.includes('debt') || lowerMessage.includes('credit')) {
    return "💳 **Debt Management Tips!**\n\n**Two popular strategies:**\n• **Debt Avalanche**: Pay minimums on all, extra on highest interest rate\n• **Debt Snowball**: Pay minimums on all, extra on smallest balance\n\n📈 **Credit Score Tips:**\n• Pay on time (35% of score)\n• Keep utilization under 30%\n• Don't close old accounts";
  }
  
  // Investment-related questions
  if (lowerMessage.includes('invest') || lowerMessage.includes('stock')) {
    return "📈 **Beginner Investment Guide!**\n\n**Start Here:**\n• Index funds (diversified, low-cost)\n• Dollar-cost averaging (invest regularly)\n• Long-term mindset (5+ years)\n\n⚠️ **Remember:** Invest only what you can afford to lose, and consider your risk tolerance. For specific investment advice, consult a financial advisor.";
  }
  
  // Income/expense tracking
  if (lowerMessage.includes('track') || lowerMessage.includes('expense')) {
    return "📱 **Expense Tracking Made Easy!**\n\n**Popular Methods:**\n• Apps: Mint, YNAB, Personal Capital\n• Spreadsheets: Simple and customizable\n• Envelope method: Cash for each category\n\n🔍 **Categories to track:**\nHousing, Food, Transportation, Entertainment, Utilities, Healthcare, Personal Care, Miscellaneous";
  }
  
  // Goal setting
  if (lowerMessage.includes('goal') || lowerMessage.includes('plan')) {
    return "🎯 **Financial Goal Setting!**\n\n**SMART Goals Framework:**\n• **Specific**: \"Save $5,000 for vacation\"\n• **Measurable**: Track progress monthly\n• **Achievable**: Based on your income\n• **Relevant**: Matches your priorities\n• **Time-bound**: \"By June 2024\"\n\n💪 Break big goals into smaller, monthly milestones!";
  }
  
  // General financial advice
  return "👋 **Welcome to FinBot!** I'm here to help with your financial questions!\n\n**I can assist with:**\n• 💰 Budgeting and expense tracking\n• 🏦 Saving strategies and emergency funds\n• 💳 Debt management and credit improvement\n• 📈 Basic investing concepts\n• 🎯 Financial goal setting\n\n**Try asking:** \"How do I create a budget?\" or \"What's an emergency fund?\"";
}

module.exports = router; 