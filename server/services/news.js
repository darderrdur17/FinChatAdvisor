/**
 * News + market data helpers. Network access is injected (`http`) so the
 * route layer can be tested without hitting external APIs.
 */

const NEWS_QUERY = 'finance OR economy OR market OR investment OR stocks';
const NEWS_DOMAINS = 'reuters.com,bloomberg.com,marketwatch.com,cnbc.com,ft.com';
const MARKET_SYMBOLS = ['SPY', 'QQQ', 'AAPL', 'GOOGL', 'MSFT'];

function buildFallbackNews(now = Date.now()) {
  const hoursAgo = (hours) => new Date(now - hours * 60 * 60 * 1000).toISOString();
  return [
    {
      id: 'fallback-1',
      title: "Understanding Market Volatility: A Beginner's Guide",
      description:
        'Market volatility is a natural part of investing. Learn how to navigate ups and downs while staying focused on long-term financial goals.',
      url: null,
      source: 'FinChatAdvisor Educational',
      publishedAt: hoursAgo(2),
      urlToImage: null,
      summary:
        'Market ups and downs are normal. Focus on long-term goals and steady contributions.',
      category: 'education',
      impact: 'medium',
    },
    {
      id: 'fallback-2',
      title: 'The Importance of Emergency Funds',
      description:
        "Financial experts recommend saving 3-6 months of expenses for unexpected situations. Here's how to build yours effectively.",
      url: null,
      source: 'FinChatAdvisor Tips',
      publishedAt: hoursAgo(4),
      urlToImage: null,
      summary:
        'Emergency funds provide financial security. Start with $1,000, then build to 3-6 months of expenses.',
      category: 'personal-finance',
      impact: 'high',
    },
    {
      id: 'fallback-3',
      title: 'Index Fund Investing: A Simple Strategy for Beginners',
      description:
        'Index funds offer diversification and low costs, making them ideal for new investors looking to build long-term wealth.',
      url: null,
      source: 'FinChatAdvisor Investing',
      publishedAt: hoursAgo(6),
      urlToImage: null,
      summary:
        'Index funds provide instant diversification with low fees. A solid starting point for beginners.',
      category: 'investing',
      impact: 'medium',
    },
    {
      id: 'fallback-4',
      title: 'Credit Score Basics: What Every Young Adult Should Know',
      description:
        'Your credit score affects loans, housing, and even job opportunities. Learn the fundamentals of building good credit early.',
      url: null,
      source: 'FinChatAdvisor Credit',
      publishedAt: hoursAgo(8),
      urlToImage: null,
      summary:
        'Build credit early: pay on time, keep utilization low, and check your report regularly.',
      category: 'credit',
      impact: 'high',
    },
    {
      id: 'fallback-5',
      title: 'Budgeting Apps vs. Traditional Methods: Which Works Better?',
      description:
        'Compare digital budgeting tools with traditional envelope and spreadsheet methods to find what works for your lifestyle.',
      url: null,
      source: 'FinChatAdvisor Tools',
      publishedAt: hoursAgo(12),
      urlToImage: null,
      summary: "The best budgeting method is the one you'll actually use consistently.",
      category: 'budgeting',
      impact: 'medium',
    },
    {
      id: 'fallback-6',
      title: 'Student Loan Repayment Strategies That Actually Work',
      description:
        'Explore different approaches to paying off student loans faster while maintaining a healthy financial life.',
      url: null,
      source: 'FinChatAdvisor Debt',
      publishedAt: hoursAgo(18),
      urlToImage: null,
      summary:
        'Compare income-driven plans, extra payments, and refinancing carefully before choosing.',
      category: 'debt-management',
      impact: 'high',
    },
    {
      id: 'fallback-7',
      title: 'Cryptocurrency: Should Beginners Invest?',
      description:
        'Understand the risks and opportunities in cryptocurrency investing, plus guidelines for beginners considering crypto.',
      url: null,
      source: 'FinChatAdvisor Crypto',
      publishedAt: hoursAgo(24),
      urlToImage: null,
      summary: 'Crypto is high-risk and high-reward. Only invest what you can afford to lose.',
      category: 'cryptocurrency',
      impact: 'medium',
    },
    {
      id: 'fallback-8',
      title: 'Retirement Planning in Your 20s: Getting Started Early',
      description:
        'The power of compound interest makes starting retirement savings in your 20s incredibly valuable for long-term wealth building.',
      url: null,
      source: 'FinChatAdvisor Retirement',
      publishedAt: hoursAgo(30),
      urlToImage: null,
      summary:
        'Starting early with even small amounts can grow into significant retirement wealth.',
      category: 'retirement-planning',
      impact: 'high',
    },
  ];
}

function generateSummary(description) {
  if (!description) return '';
  const firstSentence = description.split('.')[0].trim();
  return firstSentence.length > 100 ? `${description.substring(0, 100)}...` : `${firstSentence}.`;
}

function categorizeArticle(text) {
  const lower = String(text || '').toLowerCase();
  if (lower.includes('crypto') || lower.includes('bitcoin')) return 'cryptocurrency';
  if (lower.includes('stock') || lower.includes('equity')) return 'stocks';
  if (lower.includes('bond') || lower.includes('treasury')) return 'bonds';
  if (lower.includes('fed') || lower.includes('interest rate')) return 'monetary-policy';
  if (lower.includes('recession') || lower.includes('gdp')) return 'economy';
  if (lower.includes('budget') || lower.includes('saving')) return 'budgeting';
  return 'general';
}

function assessImpact(text) {
  const lower = String(text || '').toLowerCase();
  const high = ['crash', 'surge', 'crisis', 'breakthrough'];
  const medium = [
    'rise',
    'rose',
    'fall',
    'fell',
    'increase',
    'decrease',
    'rally',
    'gain',
    'jump',
    'drop',
    'climb',
    'slide',
  ];
  if (high.some((word) => lower.includes(word))) return 'high';
  if (medium.some((word) => lower.includes(word))) return 'medium';
  return 'low';
}

function getCategories(articles) {
  return [...new Set(articles.map((article) => article.category))];
}

function processArticles(rawArticles) {
  return rawArticles
    .filter((article) => article.title && article.description)
    .slice(0, 10)
    .map((article) => ({
      id: article.url,
      title: article.title,
      description: article.description,
      url: article.url,
      source: article.source?.name || 'Unknown source',
      publishedAt: article.publishedAt,
      urlToImage: article.urlToImage || null,
      summary: generateSummary(article.description),
      category: categorizeArticle(`${article.title} ${article.description}`),
      impact: assessImpact(`${article.title} ${article.description}`),
    }));
}

/**
 * Fetch live headlines from NewsAPI. Resolves to { articles, isLiveData };
 * never throws — falls back to the built-in educational articles.
 */
async function fetchFinancialNews({ apiKey, http, now = Date.now() }) {
  if (!apiKey) {
    return { articles: buildFallbackNews(now), isLiveData: false, source: 'fallback' };
  }
  try {
    const response = await http.get('https://newsapi.org/v2/everything', {
      timeout: 8000,
      params: {
        q: NEWS_QUERY,
        domains: NEWS_DOMAINS,
        language: 'en',
        sortBy: 'publishedAt',
        pageSize: 20,
        apiKey,
      },
    });
    const articles = processArticles(response.data?.articles || []);
    if (articles.length === 0) {
      return { articles: buildFallbackNews(now), isLiveData: false, source: 'fallback' };
    }
    return { articles, isLiveData: true, source: 'newsapi' };
  } catch (error) {
    return {
      articles: buildFallbackNews(now),
      isLiveData: false,
      source: 'fallback',
      error: error.message,
    };
  }
}

// Deterministic snapshot of the last observed US close (2026-12-24, Yahoo Finance).
// Used only when both live providers are unreachable, so offline quotes stay
// anchored to real prices instead of random numbers.
const MARKET_SNAPSHOT = [
  {
    symbol: 'SPY',
    price: 740.23,
    change: 5.79,
    changePercent: 0.79,
    volume: 27997541,
    lastUpdated: '2026-12-24',
  },
  {
    symbol: 'QQQ',
    price: 680.84,
    change: 3.58,
    changePercent: 0.53,
    volume: 18437086,
    lastUpdated: '2026-12-24',
  },
  {
    symbol: 'AAPL',
    price: 345.67,
    change: 3.24,
    changePercent: 0.95,
    volume: 12929927,
    lastUpdated: '2026-12-24',
  },
  {
    symbol: 'GOOGL',
    price: 292.91,
    change: 3.49,
    changePercent: 1.21,
    volume: 13247148,
    lastUpdated: '2026-12-24',
  },
  {
    symbol: 'MSFT',
    price: 466.63,
    change: 6.42,
    changePercent: 1.4,
    volume: 7264202,
    lastUpdated: '2026-12-24',
  },
];

function getFallbackMarketData() {
  return MARKET_SNAPSHOT.map((quote) => ({ ...quote }));
}

function parseQuote(payload) {
  const quote = payload && payload['Global Quote'];
  if (!quote || !quote['01. symbol']) return null;
  const price = Number.parseFloat(quote['05. price']);
  const change = Number.parseFloat(quote['09. change']);
  const changePercent = Number.parseFloat(
    String(quote['10. change percent'] || '').replace('%', ''),
  );
  if (Number.isNaN(price)) return null;
  return {
    symbol: quote['01. symbol'],
    price,
    change: Number.isNaN(change) ? 0 : change,
    changePercent: Number.isNaN(changePercent) ? 0 : changePercent,
    volume: Number.parseInt(quote['06. volume'], 10) || 0,
    lastUpdated: quote['07. latest trading day'] || null,
  };
}

/** Parse Yahoo Finance v8 chart payload into the shared MarketQuote shape. */
function parseYahooQuote(payload) {
  const result = payload && payload.chart && payload.chart.result && payload.chart.result[0];
  const meta = result && result.meta;
  const price = Number(meta && meta.regularMarketPrice);
  if (!meta || !Number.isFinite(price)) return null;

  const closes = (
    (result.indicators &&
      result.indicators.quote &&
      result.indicators.quote[0] &&
      result.indicators.quote[0].close) ||
    []
  ).filter(Number.isFinite);
  const previousClose =
    closes.length >= 2 ? Number(closes[closes.length - 2]) : Number(meta.chartPreviousClose);
  const hasPreviousClose = Number.isFinite(previousClose) && previousClose > 0;
  const change = hasPreviousClose
    ? Number((price - previousClose).toFixed(2))
    : Number(meta.fulldayChange) || 0;
  const changePercent = hasPreviousClose
    ? Number(((change / previousClose) * 100).toFixed(2))
    : Number(meta.regularMarketChangePercent) || 0;
  const lastUpdated = meta.regularMarketTime
    ? new Intl.DateTimeFormat('en-CA', {
        timeZone: meta.exchangeTimezoneName || 'America/New_York',
      }).format(new Date(meta.regularMarketTime * 1000))
    : null;

  return {
    symbol: meta.symbol,
    price,
    change,
    changePercent,
    volume: Number(meta.regularMarketVolume) || null,
    lastUpdated,
  };
}

/** Keyless live quote provider covering all five tracked symbols. */
async function fetchYahooQuotes({ http, symbols = MARKET_SYMBOLS }) {
  const results = await Promise.all(
    symbols.map(async (symbol) => {
      try {
        const response = await http.get(
          `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`,
          {
            timeout: 8000,
            params: { interval: '1d', range: '5d' },
            headers: { 'User-Agent': 'Mozilla/5.0' },
          },
        );
        return parseYahooQuote(response.data);
      } catch (error) {
        return null;
      }
    }),
  );
  return results.filter(Boolean);
}

/** Human-readable read of the current session from the actual quotes. */
function describeMarketCondition(quotes) {
  if (!Array.isArray(quotes) || quotes.length === 0) return null;
  const advancers = quotes.filter((quote) => quote.changePercent > 0).length;
  const decliners = quotes.filter((quote) => quote.changePercent < 0).length;
  const average = quotes.reduce((total, quote) => total + quote.changePercent, 0) / quotes.length;
  const sorted = [...quotes].sort((a, b) => b.changePercent - a.changePercent);
  const leader = sorted[0];
  const laggard = sorted[sorted.length - 1];
  const broad = Math.ceil(quotes.length * 0.75);
  const tone =
    advancers >= broad && average > 0
      ? 'positive'
      : decliners >= broad && average < 0
        ? 'negative'
        : 'neutral';
  const label =
    tone === 'positive'
      ? 'Broadly higher'
      : tone === 'negative'
        ? 'Broadly lower'
        : 'Mixed session';
  const asOf =
    quotes
      .map((quote) => quote.lastUpdated)
      .filter(Boolean)
      .sort()
      .at(-1) || null;
  const pct = (value) => `${value >= 0 ? '+' : ''}${Number(value).toFixed(2)}%`;
  const parts = [
    `${advancers} of ${quotes.length} tracked names rose`,
    `led by ${leader.symbol} (${pct(leader.changePercent)})`,
  ];
  if (laggard.symbol !== leader.symbol && laggard.changePercent < 0) {
    parts.push(`while ${laggard.symbol} lagged (${pct(laggard.changePercent)})`);
  }
  const summary = `${parts.join(', ')}. Average move ${pct(average)}.${
    asOf ? ` Last trading day ${asOf}.` : ''
  }`;
  return { label, tone, summary, asOf };
}

/**
 * Use keyless Yahoo Finance for all five tracked symbols first (no API key or
 * rate-limit ceiling), then Alpha Vantage when configured, and finally the
 * deterministic real-price snapshot if both providers are unreachable.
 */
async function fetchMarketData({ apiKey, http, symbols = MARKET_SYMBOLS.slice(0, 3) }) {
  const yahooQuotes = await fetchYahooQuotes({ http });
  if (yahooQuotes.length > 0) return { data: yahooQuotes, isLiveData: true, source: 'yahoo' };

  if (apiKey) {
    const results = await Promise.all(
      symbols.map(async (symbol) => {
        try {
          const response = await http.get('https://www.alphavantage.co/query', {
            timeout: 8000,
            params: { function: 'GLOBAL_QUOTE', symbol, apikey: apiKey },
          });
          return parseQuote(response.data);
        } catch (error) {
          return null;
        }
      }),
    );
    const quotes = results.filter(Boolean);
    if (quotes.length > 0) return { data: quotes, isLiveData: true, source: 'alphavantage' };
  }

  return { data: getFallbackMarketData(), isLiveData: false, source: 'fallback' };
}

module.exports = {
  NEWS_QUERY,
  buildFallbackNews,
  generateSummary,
  categorizeArticle,
  assessImpact,
  getCategories,
  processArticles,
  fetchFinancialNews,
  getFallbackMarketData,
  parseQuote,
  parseYahooQuote,
  fetchYahooQuotes,
  describeMarketCondition,
  fetchMarketData,
};
