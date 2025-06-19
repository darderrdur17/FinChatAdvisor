const express = require('express');
const axios = require('axios');
const router = express.Router();

// Check API key availability
const isNewsAPIAvailable = !!process.env.NEWS_API_KEY;
const isAlphaVantageAvailable = !!process.env.ALPHA_VANTAGE_API_KEY;

if (!isNewsAPIAvailable) {
  console.log('⚠️  NewsAPI key not found - using fallback news data');
}
if (!isAlphaVantageAvailable) {
  console.log('⚠️  Alpha Vantage API key not found - using fallback market data');
}

// Cache for news data (simple in-memory cache)
let newsCache = {
  data: null,
  timestamp: null,
  ttl: 15 * 60 * 1000 // 15 minutes
};

// Financial news endpoint
router.get('/financial', async (req, res) => {
  try {
    // Check cache first
    if (newsCache.data && newsCache.timestamp && 
        Date.now() - newsCache.timestamp < newsCache.ttl) {
      return res.json(newsCache.data);
    }

    let processedArticles = [];

    if (isNewsAPIAvailable) {
      try {
        // Fetch from NewsAPI
        const newsResponse = await axios.get('https://newsapi.org/v2/everything', {
          params: {
            q: 'finance OR economy OR market OR investment OR crypto OR stocks',
            domains: 'reuters.com,bloomberg.com,marketwatch.com,cnbc.com,ft.com',
            language: 'en',
            sortBy: 'publishedAt',
            pageSize: 20,
            apiKey: process.env.NEWS_API_KEY
          }
        });

        // Process and summarize articles
        processedArticles = newsResponse.data.articles
          .filter(article => article.title && article.description)
          .slice(0, 10)
          .map(article => ({
            id: article.url,
            title: article.title,
            description: article.description,
            url: article.url,
            source: article.source.name,
            publishedAt: article.publishedAt,
            urlToImage: article.urlToImage,
            summary: generateSummary(article.description),
            category: categorizeArticle(article.title + ' ' + article.description),
            impact: assessImpact(article.title + ' ' + article.description)
          }));
      } catch (apiError) {
        console.error('NewsAPI Error:', apiError.message);
        processedArticles = getFallbackNewsData();
      }
    } else {
      processedArticles = getFallbackNewsData();
    }

    const response = {
      articles: processedArticles,
      totalResults: processedArticles.length,
      lastUpdated: new Date().toISOString(),
      categories: getCategories(processedArticles),
      isLiveData: isNewsAPIAvailable
    };

    // Update cache
    newsCache = {
      data: response,
      timestamp: Date.now()
    };

    res.json(response);

  } catch (error) {
    console.error('News API Error:', error);
    
    // Fallback to mock data if everything fails
    const fallbackData = {
      articles: getFallbackNewsData(),
      totalResults: 8,
      lastUpdated: new Date().toISOString(),
      categories: ['education', 'personal-finance', 'market-trends', 'economy'],
      isLiveData: false
    };

    res.json(fallbackData);
  }
});

// Market data endpoint
router.get('/market', async (req, res) => {
  try {
    let marketData = [];

    if (isAlphaVantageAvailable) {
      // Fetch basic market data from Alpha Vantage
      const symbols = ['SPY', 'QQQ', 'AAPL', 'GOOGL', 'MSFT'];

      for (const symbol of symbols.slice(0, 3)) { // Limit to avoid rate limits
        try {
          const response = await axios.get('https://www.alphavantage.co/query', {
            params: {
              function: 'GLOBAL_QUOTE',
              symbol: symbol,
              apikey: process.env.ALPHA_VANTAGE_API_KEY
            }
          });

          const quote = response.data['Global Quote'];
          if (quote) {
            marketData.push({
              symbol: quote['01. symbol'],
              price: parseFloat(quote['05. price']),
              change: parseFloat(quote['09. change']),
              changePercent: quote['10. change percent'].replace('%', ''),
              volume: parseInt(quote['06. volume']),
              lastUpdated: quote['07. latest trading day']
            });
          }
        } catch (err) {
          console.error(`Error fetching ${symbol}:`, err.message);
        }
      }
    }

    // Use fallback data if API is unavailable or no data retrieved
    if (marketData.length === 0) {
      marketData = getFallbackMarketData();
    }

    res.json({
      data: marketData,
      lastUpdated: new Date().toISOString(),
      isLiveData: isAlphaVantageAvailable && marketData.length > 0
    });

  } catch (error) {
    console.error('Market API Error:', error);
    
    // Fallback mock data
    res.json({
      data: getFallbackMarketData(),
      lastUpdated: new Date().toISOString(),
      isLiveData: false
    });
  }
});

// Helper functions
function generateSummary(description) {
  if (!description) return '';
  
  // Simple summarization - take first sentence or first 100 chars
  const firstSentence = description.split('.')[0];
  return firstSentence.length > 100 ? 
    description.substring(0, 100) + '...' : 
    firstSentence + '.';
}

function categorizeArticle(text) {
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('crypto') || lowerText.includes('bitcoin')) {
    return 'cryptocurrency';
  } else if (lowerText.includes('stock') || lowerText.includes('equity')) {
    return 'stocks';
  } else if (lowerText.includes('bond') || lowerText.includes('treasury')) {
    return 'bonds';
  } else if (lowerText.includes('fed') || lowerText.includes('interest rate')) {
    return 'monetary-policy';
  } else if (lowerText.includes('recession') || lowerText.includes('gdp')) {
    return 'economy';
  }
  
  return 'general';
}

function assessImpact(text) {
  const lowerText = text.toLowerCase();
  const highImpactWords = ['crash', 'surge', 'crisis', 'breakthrough'];
  const mediumImpactWords = ['rise', 'fall', 'increase', 'decrease'];
  
  if (highImpactWords.some(word => lowerText.includes(word))) {
    return 'high';
  } else if (mediumImpactWords.some(word => lowerText.includes(word))) {
    return 'medium';
  }
  
  return 'low';
}

function getCategories(articles) {
  const categories = new Set();
  articles.forEach(article => categories.add(article.category));
  return Array.from(categories);
}

// Fallback news data function
function getFallbackNewsData() {
  return [
    {
      id: 'fallback-1',
      title: 'Understanding Market Volatility: A Beginner\'s Guide',
      description: 'Market volatility is a natural part of investing. Learn how to navigate ups and downs while staying focused on long-term financial goals.',
      url: '#',
      source: 'FinChatAdvisor Educational',
      publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      urlToImage: null,
      summary: 'Market ups and downs are normal - focus on long-term goals and dollar-cost averaging',
      category: 'education',
      impact: 'medium'
    },
    {
      id: 'fallback-2',
      title: 'The Importance of Emergency Funds in 2024',
      description: 'Financial experts recommend saving 3-6 months of expenses for unexpected situations. Here\'s how to build yours effectively.',
      url: '#',
      source: 'FinChatAdvisor Tips',
      publishedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
      urlToImage: null,
      summary: 'Emergency funds provide financial security - start with $1000 then build to 3-6 months expenses',
      category: 'personal-finance',
      impact: 'high'
    },
    {
      id: 'fallback-3',
      title: 'Index Fund Investing: Simple Strategy for Beginners',
      description: 'Index funds offer diversification and low costs, making them ideal for new investors looking to build long-term wealth.',
      url: '#',
      source: 'FinChatAdvisor Investing',
      publishedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
      urlToImage: null,
      summary: 'Index funds provide instant diversification with low fees - perfect for beginner investors',
      category: 'investing',
      impact: 'medium'
    },
    {
      id: 'fallback-4',
      title: 'Credit Score Basics: What Every Young Adult Should Know',
      description: 'Your credit score affects loans, housing, and even job opportunities. Learn the fundamentals of building good credit early.',
      url: '#',
      source: 'FinChatAdvisor Credit',
      publishedAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(), // 8 hours ago
      urlToImage: null,
      summary: 'Building credit early is crucial - pay on time, keep utilization low, and monitor regularly',
      category: 'credit',
      impact: 'high'
    },
    {
      id: 'fallback-5',
      title: 'Budgeting Apps vs. Traditional Methods: Which Works Better?',
      description: 'Compare digital budgeting tools with traditional envelope and spreadsheet methods to find what works for your lifestyle.',
      url: '#',
      source: 'FinChatAdvisor Tools',
      publishedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), // 12 hours ago
      urlToImage: null,
      summary: 'The best budgeting method is the one you\'ll actually use consistently',
      category: 'budgeting',
      impact: 'medium'
    },
    {
      id: 'fallback-6',
      title: 'Student Loan Repayment Strategies That Actually Work',
      description: 'Explore different approaches to paying off student loans faster while maintaining a healthy financial life.',
      url: '#',
      source: 'FinChatAdvisor Debt',
      publishedAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(), // 18 hours ago
      urlToImage: null,
      summary: 'Consider income-driven plans, extra payments, and refinancing options carefully',
      category: 'debt-management',
      impact: 'high'
    },
    {
      id: 'fallback-7',
      title: 'Cryptocurrency: Should Beginners Invest?',
      description: 'Understand the risks and opportunities in cryptocurrency investing, plus guidelines for beginners considering crypto.',
      url: '#',
      source: 'FinChatAdvisor Crypto',
      publishedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
      urlToImage: null,
      summary: 'Crypto is high-risk, high-reward - only invest what you can afford to lose',
      category: 'cryptocurrency',
      impact: 'medium'
    },
    {
      id: 'fallback-8',
      title: 'Retirement Planning in Your 20s: Getting Started Early',
      description: 'The power of compound interest makes starting retirement savings in your 20s incredibly valuable for long-term wealth building.',
      url: '#',
      source: 'FinChatAdvisor Retirement',
      publishedAt: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(), // 30 hours ago
      urlToImage: null,
      summary: 'Starting early with even small amounts can lead to significant retirement wealth',
      category: 'retirement-planning',
      impact: 'high'
    }
  ];
}

// Fallback market data function
function getFallbackMarketData() {
  const now = new Date();
  const baseValues = {
    SPY: 445.50,
    QQQ: 378.25,
    AAPL: 185.75,
    GOOGL: 142.30,
    MSFT: 378.85
  };

  return Object.entries(baseValues).map(([symbol, basePrice], index) => {
    // Generate realistic-looking random changes
    const changePercent = (Math.random() - 0.5) * 4; // -2% to +2%
    const change = basePrice * (changePercent / 100);
    const price = basePrice + change;
    
    return {
      symbol,
      price: Math.round(price * 100) / 100,
      change: Math.round(change * 100) / 100,
      changePercent: (changePercent >= 0 ? '+' : '') + changePercent.toFixed(2),
      volume: Math.floor(Math.random() * 50000000) + 20000000,
      lastUpdated: now.toISOString().split('T')[0] // Today's date
    };
  });
}

module.exports = router; 