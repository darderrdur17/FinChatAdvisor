const express = require('express');
const Joi = require('joi');
const { asyncHandler, validate } = require('../lib/http');
const {
  buildMessages,
  getFallbackResponse,
  generateSuggestions,
  analyzeExpenseCategory,
} = require('../services/chat');

const DISCLAIMER = 'Educational content only. FinBot is not a licensed financial advisor.';
const MARKET_QUESTION = /\b(market|quote|price|spy|qqq|aapl|googl|msft|headline|news)\b/i;

const chatSchema = Joi.object({
  message: Joi.string().trim().min(1).max(1000).required(),
  context: Joi.object({
    previousMessages: Joi.array()
      .items(
        Joi.object({
          role: Joi.string().valid('user', 'assistant').required(),
          content: Joi.string().max(4000).required(),
        }),
      )
      .max(10)
      .default([]),
    userProfile: Joi.object({
      age: Joi.number().integer().min(13).max(100),
      income: Joi.number().min(0),
      expenses: Joi.number().min(0),
      goals: Joi.array().items(Joi.string().max(120)).max(10),
    }).default({}),
  }).default({ previousMessages: [], userProfile: {} }),
});

/**
 * @param {{
 *   getCompletion?: (messages: object[]) => Promise<string>,
 *   getMarketContext?: () => Promise<object>
 * }} deps
 *        getCompletion resolves to the assistant reply, or null when AI is
 *        not configured. Errors are caught and turned into offline fallbacks.
 */
function createChatRouter({ getCompletion, getMarketContext } = {}) {
  const router = express.Router();

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const { message, context } = validate(chatSchema, req.body);
      let marketContext = null;

      if (getMarketContext && MARKET_QUESTION.test(message)) {
        try {
          marketContext = await getMarketContext();
        } catch (error) {
          req.log?.warn('chat_market_context_failed', { error });
        }
      }

      let reply = null;
      if (getCompletion) {
        try {
          reply = await getCompletion(buildMessages({ message, context, marketContext }));
        } catch (error) {
          req.log?.warn('chat_completion_failed', { error, fallback: 'offline' });
          reply = null;
        }
      }

      const isAIResponse = Boolean(reply);
      res.json({
        response: isAIResponse ? reply : getFallbackResponse(message, context, marketContext),
        suggestions: generateSuggestions(message, context),
        expenseCategories: analyzeExpenseCategory(message),
        timestamp: new Date().toISOString(),
        isAIResponse,
        disclaimer: DISCLAIMER,
      });
    }),
  );

  return router;
}

module.exports = { createChatRouter, chatSchema, DISCLAIMER };
