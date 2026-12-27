const express = require('express');
const { asyncHandler } = require('../lib/http');
const news = require('../services/news');

const NEWS_TTL_MS = 15 * 60 * 1000;
const MARKET_TTL_MS = 5 * 60 * 1000;

/**
 * @param {{ config: object, http: { get: Function }, now?: () => number }} deps
 */
function createNewsRouter({ config, http, now = () => Date.now() }) {
  const router = express.Router();
  let newsCache = null; // { data, timestamp }
  let marketCache = null;

  router.get(
    '/financial',
    asyncHandler(async (req, res) => {
      const current = now();
      if (!newsCache || current - newsCache.timestamp >= NEWS_TTL_MS) {
        const result = await news.fetchFinancialNews({
          apiKey: config.newsApiKey,
          http,
          now: current,
        });
        newsCache = {
          timestamp: current,
          data: {
            articles: result.articles,
            categories: news.getCategories(result.articles),
            isLiveData: result.isLiveData,
            source: result.source,
            lastUpdated: new Date(current).toISOString(),
          },
        };
      }

      const { category } = req.query;
      const all = newsCache.data.articles;
      const articles =
        category && category !== 'all' ? all.filter((a) => a.category === category) : all;
      res.json({
        ...newsCache.data,
        articles,
        totalResults: articles.length,
      });
    }),
  );

  router.get(
    '/market',
    asyncHandler(async (req, res) => {
      const current = now();
      if (!marketCache || current - marketCache.timestamp >= MARKET_TTL_MS) {
        const result = await news.fetchMarketData({ apiKey: config.alphaVantageApiKey, http });
        marketCache = {
          timestamp: current,
          data: {
            data: result.data,
            condition: news.describeMarketCondition(result.data),
            isLiveData: result.isLiveData,
            source: result.source,
            lastUpdated: new Date(current).toISOString(),
          },
        };
      }
      res.json(marketCache.data);
    }),
  );

  return router;
}

module.exports = { createNewsRouter };
