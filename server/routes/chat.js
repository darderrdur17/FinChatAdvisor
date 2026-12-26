const express = require('express');
const Joi = require('joi');
const { asyncHandler, validate, HttpError } = require('../lib/http');
const {
  buildMessages,
  getFallbackResponse,
  generateSuggestions,
  analyzeExpenseCategory,
} = require('../services/chat');

const DISCLAIMER = 'Educational content only. FinBot is not a licensed financial advisor.';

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
 * @param {{ getCompletion?: (messages: object[]) => Promise<string> }} deps
 *        getCompletion resolves to the assistant reply, or null when AI is
 *        not configured. Errors are caught and turned into offline fallbacks.
 */
function createChatRouter({ getCompletion } = {}) {
  const router = express.Router();

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const { message, context } = validate(chatSchema, req.body);
      let reply = null;

      if (getCompletion) {
        try {
          reply = await getCompletion(buildMessages({ message, context }));
        } catch (error) {
          req.log?.warn('chat_completion_failed', { error, fallback: 'offline' });
          reply = null;
        }
      }

      const isAIResponse = Boolean(reply);
      res.json({
        response: isAIResponse ? reply : getFallbackResponse(message),
        suggestions: generateSuggestions(message),
        expenseCategories: analyzeExpenseCategory(message),
        timestamp: new Date().toISOString(),
        isAIResponse,
        disclaimer: DISCLAIMER,
      });
    }),
  );

  return router;
}

module.exports = { createChatRouter, chatSchema, DISCLAIMER, HttpError };
