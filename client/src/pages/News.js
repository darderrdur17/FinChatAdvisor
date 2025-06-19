import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Newspaper, 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  ExternalLink,
  Filter,
  RefreshCw,
  AlertCircle,
  DollarSign
} from 'lucide-react';
import axios from 'axios';

const News = () => {
  const [articles, setArticles] = useState([]);
  const [marketData, setMarketData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [lastUpdated, setLastUpdated] = useState(null);

  const categories = [
    { id: 'all', label: 'All News', color: 'gray' },
    { id: 'stocks', label: 'Stocks', color: 'blue' },
    { id: 'cryptocurrency', label: 'Crypto', color: 'purple' },
    { id: 'economy', label: 'Economy', color: 'green' },
    { id: 'monetary-policy', label: 'Fed Policy', color: 'red' },
    { id: 'general', label: 'General', color: 'orange' }
  ];

  useEffect(() => {
    fetchNews();
    fetchMarketData();
  }, []);

  const fetchNews = async () => {
    try {
      const response = await axios.get('/api/news/financial');
      setArticles(response.data.articles);
      setLastUpdated(new Date(response.data.lastUpdated));
      setLoading(false);
    } catch (error) {
      console.error('Error fetching news:', error);
      // Fallback to mock data
      setArticles(mockArticles);
      setLastUpdated(new Date());
      setLoading(false);
    }
  };

  const fetchMarketData = async () => {
    try {
      const response = await axios.get('/api/news/market');
      setMarketData(response.data.data);
    } catch (error) {
      console.error('Error fetching market data:', error);
      setMarketData(mockMarketData);
    }
  };

  const mockArticles = [
    {
      id: 'mock-1',
      title: 'Federal Reserve Keeps Interest Rates Unchanged',
      description: 'The Federal Reserve maintained the federal funds rate at current levels as inflation shows signs of cooling.',
      url: '#',
      source: 'FinChatAdvisor',
      publishedAt: new Date().toISOString(),
      urlToImage: null,
      summary: 'Fed holds rates steady as inflation cools',
      category: 'monetary-policy',
      impact: 'high'
    },
    {
      id: 'mock-2',
      title: 'Stock Market Rally Continues as Tech Leads Gains',
      description: 'Major technology stocks drove the market higher today as investors remained optimistic about earnings.',
      url: '#',
      source: 'FinChatAdvisor',
      publishedAt: new Date().toISOString(),
      urlToImage: null,
      summary: 'Tech stocks drive market rally',
      category: 'stocks',
      impact: 'medium'
    },
    {
      id: 'mock-3',
      title: 'Cryptocurrency Market Shows Resilience',
      description: 'Bitcoin and other major cryptocurrencies maintained their gains despite regulatory uncertainty.',
      url: '#',
      source: 'FinChatAdvisor',
      publishedAt: new Date().toISOString(),
      urlToImage: null,
      summary: 'Crypto market stays strong amid regulation talks',
      category: 'cryptocurrency',
      impact: 'medium'
    }
  ];

  const mockMarketData = [
    { symbol: 'SPY', price: 445.50, change: 2.30, changePercent: '+0.52', volume: 45000000 },
    { symbol: 'QQQ', price: 378.25, change: -1.15, changePercent: '-0.30', volume: 32000000 },
    { symbol: 'AAPL', price: 175.80, change: 3.20, changePercent: '+1.85', volume: 58000000 }
  ];

  const filteredArticles = selectedCategory === 'all' 
    ? articles 
    : articles.filter(article => article.category === selectedCategory);

  const getImpactColor = (impact) => {
    switch (impact) {
      case 'high': return 'text-red-600 bg-red-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getCategoryColor = (categoryId) => {
    const category = categories.find(cat => cat.id === categoryId);
    const colorMap = {
      gray: 'bg-gray-100 text-gray-800',
      blue: 'bg-blue-100 text-blue-800',
      purple: 'bg-purple-100 text-purple-800',
      green: 'bg-green-100 text-green-800',
      red: 'bg-red-100 text-red-800',
      orange: 'bg-orange-100 text-orange-800'
    };
    return colorMap[category?.color] || colorMap.gray;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Financial News</h1>
              <p className="text-gray-600">Stay updated with the latest market news and insights</p>
            </div>
            <button
              onClick={() => {
                fetchNews();
                fetchMarketData();
              }}
              className="flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </button>
          </div>
          {lastUpdated && (
            <div className="flex items-center text-sm text-gray-500 mt-2">
              <Clock className="w-4 h-4 mr-1" />
              Last updated: {lastUpdated.toLocaleTimeString()}
            </div>
          )}
        </motion.div>

        {/* Market Data */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl shadow-soft p-6 mb-8"
        >
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <DollarSign className="w-5 h-5 mr-2" />
            Market Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {marketData.map((stock, index) => (
              <div key={stock.symbol} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-semibold text-gray-900">{stock.symbol}</span>
                  <span className={`flex items-center text-sm ${
                    stock.change >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {stock.change >= 0 ? (
                      <TrendingUp className="w-4 h-4 mr-1" />
                    ) : (
                      <TrendingDown className="w-4 h-4 mr-1" />
                    )}
                    {stock.changePercent}
                  </span>
                </div>
                <div className="text-2xl font-bold text-gray-900">${stock.price}</div>
                <div className={`text-sm ${stock.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {stock.change >= 0 ? '+' : ''}{stock.change}
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Category Filter */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="flex items-center space-x-4 overflow-x-auto pb-2">
            <div className="flex items-center text-gray-700 mr-4">
              <Filter className="w-4 h-4 mr-2" />
              Filter:
            </div>
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === category.id
                    ? 'bg-blue-500 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                }`}
              >
                {category.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* News Articles */}
        <div className="space-y-6">
          {loading ? (
            <div className="text-center py-12">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600">Loading financial news...</p>
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="text-center py-12">
              <Newspaper className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600">No news articles found for this category.</p>
            </div>
          ) : (
            filteredArticles.map((article, index) => (
              <motion.article
                key={article.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-xl shadow-soft p-6 hover:shadow-medium transition-shadow"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:space-x-6">
                  {article.urlToImage && (
                    <div className="lg:w-48 lg:flex-shrink-0 mb-4 lg:mb-0">
                      <img
                        src={article.urlToImage}
                        alt={article.title}
                        className="w-full h-32 lg:h-24 object-cover rounded-lg"
                      />
                    </div>
                  )}
                  
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">
                          {article.title}
                        </h3>
                        <div className="flex items-center space-x-4 text-sm text-gray-500 mb-3">
                          <span>{article.source}</span>
                          <span>•</span>
                          <span>{new Date(article.publishedAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span 
                            className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(article.category)}`}
                          >
                            {categories.find(cat => cat.id === article.category)?.label || 'General'}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex flex-col items-end space-y-2 ml-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getImpactColor(article.impact)}`}>
                          {article.impact?.toUpperCase() || 'LOW'} IMPACT
                        </span>
                        {article.url !== '#' && (
                          <a
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-700"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                    
                    <p className="text-gray-600 mb-3 line-clamp-3">{article.description}</p>
                    
                    {article.summary && (
                      <div className="bg-blue-50 border-l-4 border-blue-500 p-3 rounded">
                        <div className="flex items-start">
                          <AlertCircle className="w-4 h-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                          <p className="text-blue-800 text-sm font-medium">
                            Quick Summary: {article.summary}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.article>
            ))
          )}
        </div>

        {/* Educational Note */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white"
        >
          <h3 className="text-lg font-bold mb-2">💡 Understanding Financial News</h3>
          <p className="text-blue-100">
            Financial news can impact your investments and financial decisions. Here are key tips:
          </p>
          <ul className="mt-3 space-y-1 text-blue-100">
            <li>• Look for long-term trends rather than daily fluctuations</li>
            <li>• Consider multiple sources for important financial decisions</li>
            <li>• Focus on news relevant to your financial goals</li>
            <li>• Don't make emotional decisions based on headlines</li>
          </ul>
        </motion.div>
      </div>
    </div>
  );
};

export default News; 