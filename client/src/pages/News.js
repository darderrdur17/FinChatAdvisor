import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  ExternalLink,
  Lightbulb,
  Newspaper,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { getErrorMessage, newsApi } from '../lib/api';
import { formatCompact, formatCurrency, formatPercent, timeAgo } from '../lib/format';
import { NEWS_CATEGORY_LABELS, NEWS_CATEGORY_TONES } from '../lib/constants';
import { Badge, Button, Card, EmptyState, Page, PageHeader, Skeleton } from '../components/ui';

const IMPACT_META = {
  high: { label: 'High impact', tone: 'rose' },
  medium: { label: 'Medium impact', tone: 'amber' },
  low: { label: 'Low impact', tone: 'green' },
};

const shortDate = (value) => {
  if (!value) return '';
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const MARKET_SOURCE_LABELS = {
  yahoo: 'Yahoo Finance',
  alphavantage: 'Alpha Vantage',
  fallback: 'Last recorded close',
};

const CONDITION_TONES = {
  positive: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  negative: 'border-rose-200 bg-rose-50 text-rose-800',
  neutral: 'border-blue-200 bg-blue-50 text-blue-800',
};

function MarketCard({ quote }) {
  const positive = quote.change >= 0;
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <span className="text-sm font-bold tracking-wide text-slate-900">{quote.symbol}</span>
        <span
          className={`flex items-center gap-1 text-xs font-semibold ${positive ? 'text-emerald-700' : 'text-rose-700'}`}
        >
          {positive ? (
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {formatPercent(quote.changePercent, { sign: true, decimals: 2 })}
        </span>
      </div>
      <p className="tabular mt-2 text-2xl font-bold text-slate-900">
        {formatCurrency(quote.price, { cents: true })}
      </p>
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className={`tabular font-medium ${positive ? 'text-emerald-700' : 'text-rose-700'}`}>
          {formatCurrency(quote.change, { cents: true, sign: true })}
        </span>
        <span className="tabular text-slate-500">
          {quote.lastUpdated ? `${shortDate(quote.lastUpdated)} · ` : ''}
          {quote.volume ? `Vol ${formatCompact(quote.volume)}` : ''}
        </span>
      </div>
    </Card>
  );
}

function ArticleCard({ article }) {
  const tone = NEWS_CATEGORY_TONES[article.category] || 'slate';
  const impact = IMPACT_META[article.impact] || IMPACT_META.low;
  const hasLink = Boolean(article.url && article.url !== '#');

  return (
    <Card className="overflow-hidden p-5 transition hover:shadow-lift sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row">
        {article.urlToImage && (
          <img
            src={article.urlToImage}
            alt=""
            loading="lazy"
            className="h-40 w-full shrink-0 rounded-xl object-cover sm:h-28 sm:w-44"
            onError={(event) => {
              event.currentTarget.style.display = 'none';
            }}
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <Badge tone={tone}>{NEWS_CATEGORY_LABELS[article.category] || 'General'}</Badge>
            <Badge tone={impact.tone}>{impact.label}</Badge>
            <span className="font-medium text-slate-600">{article.source}</span>
            <span aria-hidden="true">·</span>
            <span>{timeAgo(article.publishedAt)}</span>
          </div>

          <h3 className="mt-2.5 text-lg font-semibold leading-snug text-slate-900">
            {article.title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{article.description}</p>

          {article.summary && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-blue-50 px-3.5 py-2.5 text-sm text-blue-800">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" aria-hidden="true" />
              <p>
                <span className="font-semibold">Quick summary:</span> {article.summary}
              </p>
            </div>
          )}

          {hasLink && (
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              Read full article
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </Card>
  );
}

const News = () => {
  const [articles, setArticles] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [market, setMarket] = useState({
    data: [],
    isLiveData: false,
    condition: null,
    source: '',
  });
  const [newsLive, setNewsLive] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const load = useCallback(async () => {
    const [newsResult, marketResult] = await Promise.allSettled([
      newsApi.financial(),
      newsApi.market(),
    ]);

    if (newsResult.status === 'fulfilled') {
      setArticles(newsResult.value.articles || []);
      setAvailableCategories(newsResult.value.categories || []);
      setNewsLive(Boolean(newsResult.value.isLiveData));
      setLastUpdated(
        newsResult.value.lastUpdated ? new Date(newsResult.value.lastUpdated) : new Date(),
      );
      setError(null);
    } else {
      setError(getErrorMessage(newsResult.reason, 'Could not load the latest news.'));
    }

    if (marketResult.status === 'fulfilled') {
      setMarket({
        data: marketResult.value.data || [],
        condition: marketResult.value.condition || null,
        source: marketResult.value.source || '',
        isLiveData: Boolean(marketResult.value.isLiveData),
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await load();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const categories = useMemo(() => ['all', ...availableCategories], [availableCategories]);
  const filteredArticles = useMemo(
    () =>
      selectedCategory === 'all'
        ? articles
        : articles.filter((article) => article.category === selectedCategory),
    [articles, selectedCategory],
  );

  return (
    <Page>
      <PageHeader
        eyebrow="Market intelligence"
        title="Financial news"
        description="Headlines and market quotes, with plain-language summaries to help you connect the news to your money."
        actions={
          <Button
            variant="secondary"
            onClick={refresh}
            loading={refreshing}
            aria-label="Refresh news"
          >
            {!refreshing && <RefreshCw className="h-4 w-4" aria-hidden="true" />}
            Refresh
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Badge tone={newsLive ? 'green' : 'amber'}>
          {newsLive ? 'Live headlines' : 'Educational sample headlines'}
        </Badge>
        <Badge tone={market.isLiveData ? 'green' : 'amber'}>
          {market.isLiveData ? 'Live market quotes' : 'Market snapshot'}
        </Badge>
        {lastUpdated && (
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>

      {/* Market overview */}
      <section aria-labelledby="market-heading" className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="market-heading" className="text-lg font-semibold text-slate-900">
            Market overview
          </h2>
          <span className="text-xs text-slate-500">
            {MARKET_SOURCE_LABELS[market.source] || 'Market data'}
            {market.condition?.asOf ? ` · ${shortDate(market.condition.asOf)} close` : ''}
          </span>
        </div>
        {market.condition && (
          <div
            className={`mb-4 rounded-xl border px-4 py-3 text-sm ${CONDITION_TONES[market.condition.tone] || CONDITION_TONES.neutral}`}
          >
            <span className="font-semibold">{market.condition.label}: </span>
            {market.condition.summary}
          </div>
        )}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} className="h-28" />
            ))}
          </div>
        ) : market.data.length === 0 ? (
          <Card>
            <EmptyState
              icon={TrendingDown}
              title="Market data unavailable"
              description="Quotes could not be loaded right now. Pull refresh to try again."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {market.data.slice(0, 4).map((quote) => (
              <MarketCard key={quote.symbol} quote={quote} />
            ))}
          </div>
        )}
      </section>

      {/* Category filter */}
      <div
        className="mb-5 flex items-center gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="Filter news by category"
      >
        {categories.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              aria-pressed={active}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700'
              }`}
            >
              {category === 'all' ? 'All news' : NEWS_CATEGORY_LABELS[category] || category}
            </button>
          );
        })}
      </div>

      {/* Articles */}
      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-40" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <EmptyState
            icon={AlertTriangle}
            title="Could not load news"
            description={error}
            action={
              <Button onClick={refresh} loading={refreshing}>
                Try again
              </Button>
            }
          />
        </Card>
      ) : filteredArticles.length === 0 ? (
        <Card>
          <EmptyState
            icon={Newspaper}
            title="No articles in this category"
            description="Try another topic or refresh for the latest headlines."
            action={
              <Button variant="secondary" onClick={() => setSelectedCategory('all')}>
                Show all news
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredArticles.map((article) => (
            <ArticleCard key={article.id || article.url || article.title} article={article} />
          ))}
        </div>
      )}

      {/* Educational note */}
      <Card className="mt-8 overflow-hidden bg-gradient-to-br from-blue-600 to-violet-700 p-6 text-white sm:p-8">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <Lightbulb className="h-5 w-5 text-amber-300" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold">How to read financial news</h2>
            <ul className="mt-3 grid gap-2 text-sm text-blue-100 sm:grid-cols-2">
              <li>• Look for long-term trends instead of daily swings.</li>
              <li>• Check more than one source before acting on a headline.</li>
              <li>• Ask how the story affects your own goals and budget.</li>
              <li>• Avoid big money decisions driven by a single headline.</li>
            </ul>
          </div>
        </div>
      </Card>
    </Page>
  );
};

export default News;
