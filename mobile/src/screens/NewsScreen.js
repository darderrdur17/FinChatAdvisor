import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { newsApi, getErrorMessage } from '../lib/api';
import {
  colors,
  NEWS_CATEGORY_LABELS,
  IMPACT_COLORS,
  timeAgo,
  Card,
  Pill,
  EmptyState,
  ErrorBanner,
  styles as ui,
} from '../components/ui';

const shortDate = (value) => {
  if (!value) return '';
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const NewsScreen = () => {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [market, setMarket] = useState([]);
  const [condition, setCondition] = useState(null);
  const [marketSource, setMarketSource] = useState('');
  const [isLiveData, setIsLiveData] = useState(false);
  const [marketIsLive, setMarketIsLive] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const [newsRes, marketRes] = await Promise.all([
          newsApi.financial(selectedCategory),
          newsApi.market(),
        ]);
        setArticles(newsRes.data.articles || []);
        const serverCategories = newsRes.data.categories || [];
        setCategories(serverCategories.length ? serverCategories : ['all']);
        setIsLiveData(Boolean(newsRes.data.isLiveData));
        setMarket(marketRes.data.data || []);
        setCondition(marketRes.data.condition || null);
        setMarketSource(marketRes.data.source || '');
        setMarketIsLive(Boolean(marketRes.data.isLiveData));
      } catch (err) {
        setError(getErrorMessage(err, 'Could not load financial news.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedCategory],
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openArticle = (url) => {
    if (url) Linking.openURL(url).catch(() => {});
  };

  const renderMarket = () => {
    const toneColor =
      condition?.tone === 'positive'
        ? colors.success
        : condition?.tone === 'negative'
          ? colors.danger
          : colors.primary;
    const toneIcon =
      condition?.tone === 'positive'
        ? 'trending-up-outline'
        : condition?.tone === 'negative'
          ? 'trending-down-outline'
          : 'swap-horizontal-outline';

    return (
      <Card>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Market Snapshot</Text>
          <Pill
            testID="news-market-source-pill"
            label={marketIsLive ? 'Live quotes' : market.length ? 'Sample quotes' : 'Unavailable'}
            tone={marketIsLive ? 'success' : 'warning'}
          />
        </View>
        {condition ? (
          <View style={[styles.conditionBox, { borderColor: `${toneColor}33` }]}>
            <View style={styles.conditionHead}>
              <Ionicons name={toneIcon} size={14} color={toneColor} />
              <Text style={[styles.conditionLabel, { color: toneColor }]}>
                {condition.label}
                {condition.asOf ? ` · ${shortDate(condition.asOf)}` : ''}
              </Text>
            </View>
            <Text style={styles.conditionSummary}>{condition.summary}</Text>
          </View>
        ) : null}
        <View style={styles.marketGrid}>
          {market.map((quote) => {
            const up = quote.changePercent >= 0;
            return (
              <View key={quote.symbol} style={styles.marketCard}>
                <Text style={styles.marketSymbol}>{quote.symbol}</Text>
                <Text style={styles.marketPrice}>${Number(quote.price).toFixed(2)}</Text>
                <Text style={[styles.marketChange, { color: up ? colors.success : colors.danger }]}>
                  {up ? '+' : ''}
                  {Number(quote.changePercent).toFixed(2)}%
                </Text>
                {quote.lastUpdated ? (
                  <Text style={styles.marketDate}>{shortDate(quote.lastUpdated)}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </Card>
    );
  };

  const renderArticle = (article) => (
    <TouchableOpacity
      key={article.id}
      testID="news-article"
      disabled={!article.url}
      accessibilityRole="button"
      onPress={() => openArticle(article.url)}
      style={styles.articleWrapper}
    >
      <Card style={styles.articleCard}>
        <View style={styles.rowBetween}>
          <View style={styles.sourceRow}>
            <View
              style={[
                styles.impactDot,
                { backgroundColor: IMPACT_COLORS[article.impact] || '#94A3B8' },
              ]}
            />
            <Text style={styles.sourceText} numberOfLines={1}>
              {article.source}
            </Text>
          </View>
          <Text style={styles.timeText}>{timeAgo(article.publishedAt)}</Text>
        </View>
        <Text style={styles.articleTitle}>{article.title}</Text>
        <Text style={styles.articleDescription} numberOfLines={3}>
          {article.summary || article.description}
        </Text>
        <View style={styles.rowBetween}>
          <Pill label={NEWS_CATEGORY_LABELS[article.category] || article.category || 'General'} />
          {article.url ? <Ionicons name="open-outline" size={16} color={colors.primary} /> : null}
        </View>
      </Card>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />}
      showsVerticalScrollIndicator={false}
    >
      {error ? <ErrorBanner message={error} onRetry={() => loadData(true)} /> : null}

      <View style={styles.headerRow}>
        <Text style={styles.pageTitle}>Financial News</Text>
        <Pill
          testID="news-source-pill"
          label={isLiveData ? 'Live headlines' : 'Educational samples'}
          tone={isLiveData ? 'success' : 'primary'}
        />
      </View>

      {renderMarket()}

      {categories.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {['all', ...categories].map((category) => (
            <TouchableOpacity
              key={category}
              onPress={() => setSelectedCategory(category)}
              style={[styles.chip, selectedCategory === category && styles.chipActive]}
            >
              <Text
                style={[styles.chipText, selectedCategory === category && styles.chipTextActive]}
              >
                {NEWS_CATEGORY_LABELS[category] || category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : null}

      {loading ? (
        <Card>
          <Text style={styles.mutedText}>Loading headlines...</Text>
        </Card>
      ) : articles.length ? (
        articles.map(renderArticle)
      ) : (
        <EmptyState
          icon="newspaper-outline"
          title="No articles in this category"
          description="Choose another category or pull down to refresh."
        />
      )}

      <Text style={styles.footerNote}>
        {marketIsLive && marketSource
          ? `Quotes via ${marketSource === 'yahoo' ? 'Yahoo Finance' : 'Alpha Vantage'}. `
          : ''}
        News and market quotes are for learning only and are not investment advice.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  pageTitle: { fontSize: 22, fontWeight: '800', color: colors.ink },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.ink },
  conditionBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
  },
  conditionHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  conditionLabel: { fontSize: 12, fontWeight: '800' },
  conditionSummary: {
    fontSize: 11,
    color: colors.slate,
    lineHeight: 16,
    marginTop: 4,
  },
  marketGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 12,
  },
  marketCard: {
    width: '30%',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  marketSymbol: { fontSize: 12, fontWeight: '800', color: colors.slate },
  marketPrice: { fontSize: 15, fontWeight: '800', color: colors.ink, marginVertical: 4 },
  marketChange: { fontSize: 11, fontWeight: '700' },
  marketDate: { fontSize: 10, color: colors.muted, marginTop: 2 },
  chipRow: { flexDirection: 'row', gap: 8, paddingVertical: 6, marginBottom: 10 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: '#93C5FD' },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.slate },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  articleWrapper: { borderRadius: 16 },
  articleCard: { marginBottom: 0 },
  sourceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  impactDot: { width: 7, height: 7, borderRadius: 4 },
  sourceText: { fontSize: 11, fontWeight: '700', color: colors.slate, flexShrink: 1 },
  timeText: { fontSize: 11, color: colors.muted },
  articleTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
    lineHeight: 22,
    marginVertical: 10,
  },
  articleDescription: { fontSize: 13, color: colors.slate, lineHeight: 19, marginBottom: 12 },
  mutedText: { fontSize: 13, color: colors.muted },
  footerNote: {
    fontSize: 11,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 16,
  },
});

export default NewsScreen;
