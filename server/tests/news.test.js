const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers');

test('news endpoints use sample data and flag it as not live when no keys are configured', async () => {
  const api = await startTestServer();
  try {
    const financial = await api.request('GET', '/api/news/financial');
    assert.equal(financial.status, 200);
    assert.equal(financial.body.isLiveData, false);
    assert.equal(financial.body.source, 'fallback');
    assert.equal(financial.body.articles.length, 8);
    assert.ok(financial.body.categories.includes('investing'));

    const filtered = await api.request('GET', '/api/news/financial?category=investing');
    assert.equal(filtered.body.articles.length, 1);
    assert.equal(filtered.body.totalResults, 1);
    assert.equal(filtered.body.articles[0].category, 'investing');

    const market = await api.request('GET', '/api/news/market');
    assert.equal(market.status, 200);
    assert.equal(market.body.isLiveData, false);
    assert.equal(market.body.data.length, 5);
    assert.equal(typeof market.body.data[0].changePercent, 'number');
  } finally {
    await api.close();
  }
});

test('news endpoints report live data when upstream succeeds and cache the result', async () => {
  let newsCalls = 0;
  let marketCalls = 0;
  const http = {
    async get(url) {
      if (url.includes('newsapi')) {
        newsCalls += 1;
        return {
          data: {
            articles: [
              {
                title: 'Fed holds interest rates steady',
                description: 'The central bank kept rates unchanged. Markets reacted calmly.',
                url: 'https://example.com/fed',
                source: { name: 'Example Wire' },
                publishedAt: '2026-12-26T01:00:00Z',
                urlToImage: null,
              },
            ],
          },
        };
      }
      marketCalls += 1;
      return {
        data: {
          'Global Quote': {
            '01. symbol': 'SPY',
            '05. price': '450.12',
            '09. change': '1.25',
            '10. change percent': '0.28%',
            '06. volume': '1000',
            '07. latest trading day': '2026-12-24',
          },
        },
      };
    },
  };
  const api = await startTestServer({
    http,
    config: { newsApiKey: 'test-news', alphaVantageApiKey: 'test-market' },
  });
  try {
    const first = await api.request('GET', '/api/news/financial');
    assert.equal(first.body.isLiveData, true);
    assert.equal(first.body.source, 'newsapi');
    assert.equal(first.body.articles[0].category, 'monetary-policy');

    await api.request('GET', '/api/news/financial');
    assert.equal(newsCalls, 1, 'second request should hit the cache');

    const market = await api.request('GET', '/api/news/market');
    assert.equal(market.body.isLiveData, true);
    assert.equal(market.body.data[0].price, 450.12);
    await api.request('GET', '/api/news/market');
    assert.equal(marketCalls, 3, 'three symbols fetched once, then cached');
  } finally {
    await api.close();
  }
});
