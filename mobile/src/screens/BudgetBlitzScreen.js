import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { gamesApi, getErrorMessage } from '../lib/api';
import {
  colors,
  formatMoney,
  Card,
  Pill,
  ProgressBar,
  PrimaryButton,
  ErrorBanner,
  SectionTitle,
  styles as ui,
} from '../components/ui';

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const BudgetBlitzScreen = () => {
  const [phase, setPhase] = useState('menu'); // menu | playing | results
  const [scenarios, setScenarios] = useState([]);
  const [timeLimit, setTimeLimit] = useState(180);
  const [timeLeft, setTimeLeft] = useState(180);
  const [session, setSession] = useState(null);
  const [allocations, setAllocations] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [bestScore, setBestScore] = useState(0);
  const submittingRef = useRef(false);

  const loadScenarios = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const [scenariosRes, statsRes] = await Promise.all([
        gamesApi.blitzScenarios(),
        gamesApi.stats(),
      ]);
      setScenarios(scenariosRes.data.scenarios || []);
      setTimeLimit(scenariosRes.data.timeLimit || 180);
      setBestScore(statsRes.data.budgetBlitzHighScore || 0);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load Budget Blitz scenarios.'));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    loadScenarios();
  }, [loadScenarios]);

  const startGame = async (scenarioId) => {
    setBusy(true);
    setError(null);
    try {
      const { data } = await gamesApi.startBlitz(scenarioId);
      setSession(data);
      setTimeLimit(data.timeLimit || 180);
      setTimeLeft(data.timeLimit || 180);
      setAllocations({});
      setResult(null);
      submittingRef.current = false;
      setPhase('playing');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not start the round.'));
    } finally {
      setBusy(false);
    }
  };

  const submitRound = useCallback(async () => {
    if (!session?.gameId || submittingRef.current) return;
    submittingRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const { data } = await gamesApi.submitBlitz(session.gameId, allocations);
      setResult(data);
      setBestScore(data.bestScore || 0);
      setPhase('results');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not submit your allocation.'));
      submittingRef.current = false;
    } finally {
      setBusy(false);
    }
  }, [session, allocations]);

  useEffect(() => {
    if (phase !== 'playing' || timeLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, timeLeft]);

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) submitRound();
  }, [phase, timeLeft, submitRound]);

  const updateAllocation = (categoryId, delta) => {
    setAllocations((prev) => ({
      ...prev,
      [categoryId]: Math.max(
        0,
        Math.min(100, Math.round(((prev[categoryId] || 0) + delta) * 10) / 10),
      ),
    }));
  };

  const totalAllocated = Object.values(allocations).reduce((sum, val) => sum + (val || 0), 0);

  const renderMenu = () => (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LinearGradient colors={['#F59E0B', '#D97706']} style={styles.hero}>
        <Ionicons name="flash" size={48} color="#FFFFFF" />
        <Text style={styles.heroTitle}>Budget Blitz</Text>
        <Text style={styles.heroSubtitle}>
          Allocate 100% of a monthly income across seven categories. Stay within healthy ranges for
          the highest score.
        </Text>
      </LinearGradient>

      <View style={styles.infoRow}>
        <Pill label={`${Math.round(timeLimit / 60)} minute timer`} tone="warning" />
        <Pill label={`Best: ${bestScore}%`} tone="primary" />
        <Pill label="Server-scored" tone="success" />
      </View>

      <SectionTitle subtitle="Choose a financial situation to plan for.">Scenarios</SectionTitle>
      {busy && !scenarios.length ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
      ) : (
        scenarios.map((scenario) => (
          <Card key={scenario.id}>
            <Text style={styles.scenarioName}>{scenario.name}</Text>
            <Text style={styles.scenarioIncome}>{formatMoney(scenario.monthlyIncome)} / month</Text>
            <Text style={styles.scenarioDescription}>{scenario.description}</Text>
            <PrimaryButton
              title="Play scenario"
              icon="play"
              loading={busy}
              onPress={() => startGame(scenario.id)}
              style={{ marginTop: 12 }}
            />
          </Card>
        ))
      )}
    </ScrollView>
  );

  const renderGame = () => {
    const scenario = session?.scenario;
    if (!scenario) return null;
    return (
      <View style={styles.container}>
        <View style={styles.gameHeader}>
          <View>
            <Text style={[styles.timer, timeLeft <= 30 && styles.timerUrgent]}>
              {formatTime(timeLeft)}
            </Text>
            <Text style={styles.scenarioLabel}>{scenario.name}</Text>
          </View>
          <Text style={styles.incomeLabel}>{formatMoney(scenario.monthlyIncome)}/mo</Text>
        </View>

        <View style={styles.progressHeader}>
          <Text style={styles.progressText}>Allocated {totalAllocated.toFixed(1)}% / 100%</Text>
          <ProgressBar
            value={totalAllocated}
            color={totalAllocated > 100 ? colors.danger : colors.success}
            height={10}
          />
        </View>

        <ScrollView style={styles.categories} contentContainerStyle={styles.categoriesContent}>
          {scenario.categories.map((category) => {
            const value = allocations[category.id] || 0;
            return (
              <Card key={category.id} style={styles.categoryCard}>
                <View style={styles.rowBetween}>
                  <View style={styles.categoryTitleRow}>
                    <Ionicons
                      name={category.icon || 'pricetag-outline'}
                      size={18}
                      color={colors.primary}
                    />
                    <Text style={styles.categoryName}>{category.name}</Text>
                  </View>
                  <Text style={styles.categoryDollars}>
                    {formatMoney((value / 100) * scenario.monthlyIncome)}
                  </Text>
                </View>
                <Text style={styles.rangeHint}>
                  Healthy range {category.min}% - {category.max}% · recommended{' '}
                  {category.recommended}%
                </Text>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Decrease ${category.name}`}
                    style={styles.stepButton}
                    onPress={() => updateAllocation(category.id, -1)}
                  >
                    <Ionicons name="remove" size={16} color={colors.slate} />
                  </TouchableOpacity>
                  <Text style={styles.stepValue}>{value.toFixed(0)}%</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Increase ${category.name}`}
                    style={styles.stepButton}
                    onPress={() => updateAllocation(category.id, 1)}
                  >
                    <Ionicons name="add" size={16} color={colors.slate} />
                  </TouchableOpacity>
                </View>
              </Card>
            );
          })}
        </ScrollView>

        <View style={styles.footerBar}>
          <PrimaryButton
            title="Submit allocation"
            icon="checkmark"
            loading={busy}
            onPress={submitRound}
          />
        </View>
      </View>
    );
  };

  const renderResults = () => {
    if (!result) return null;
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <LinearGradient colors={['#2563EB', '#1D4ED8']} style={styles.resultHero}>
          <Text style={styles.resultLabel}>Your Score</Text>
          <Text style={styles.resultScore}>{result.score}%</Text>
          <Text style={styles.resultRank}>{result.rank}</Text>
          <Text style={styles.resultSub}>
            {result.scenario?.name} · {result.totalAllocated}% allocated
          </Text>
        </LinearGradient>

        {result.achievements?.length ? (
          <Card style={{ backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }}>
            <Text style={styles.achievementTitle}>Achievement unlocked</Text>
            {result.achievements.map((a) => (
              <Text key={a.id} style={styles.achievementText}>
                {a.title}: {a.description}
              </Text>
            ))}
          </Card>
        ) : null}

        <SectionTitle subtitle="Scored by the server against the scenario ranges.">
          Breakdown
        </SectionTitle>
        <Card>
          {(result.breakdown || []).map((item) => (
            <View key={item.category} style={styles.breakdownRow}>
              <Ionicons
                name={item.inRange ? 'checkmark-circle' : 'close-circle'}
                size={16}
                color={item.inRange ? colors.success : colors.danger}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.breakdownLabel}>{item.label}</Text>
                <Text style={styles.breakdownHint}>
                  {item.allocated}% allocated · {item.recommended}% recommended ({item.min}-
                  {item.max}%)
                </Text>
              </View>
              <Text style={styles.breakdownPoints}>{item.points} pts</Text>
            </View>
          ))}
        </Card>

        {result.feedback?.length ? (
          <>
            <SectionTitle>Coach feedback</SectionTitle>
            <Card>
              {result.feedback.map((line, i) => (
                <View key={i} style={styles.feedbackRow}>
                  <Ionicons name="bulb-outline" size={16} color={colors.warning} />
                  <Text style={styles.feedbackText}>{line.message || String(line)}</Text>
                </View>
              ))}
            </Card>
          </>
        ) : null}

        <PrimaryButton title="Play again" icon="refresh" onPress={() => setPhase('menu')} />
        <PrimaryButton
          title="Back to scenarios"
          variant="secondary"
          onPress={() => {
            loadScenarios();
            setPhase('menu');
          }}
          style={{ marginTop: 10 }}
        />
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => (phase === 'playing' ? submitRound() : loadScenarios())}
        />
      ) : null}
      {phase === 'menu' && renderMenu()}
      {phase === 'playing' && renderGame()}
      {phase === 'results' && renderResults()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32 },
  hero: { borderRadius: 18, padding: 26, alignItems: 'center', marginBottom: 16 },
  heroTitle: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', marginTop: 10 },
  heroSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.92)',
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 8,
  },
  infoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  scenarioName: { fontSize: 16, fontWeight: '800', color: colors.ink },
  scenarioIncome: { fontSize: 13, fontWeight: '700', color: colors.primary, marginTop: 2 },
  scenarioDescription: { fontSize: 12, color: colors.muted, lineHeight: 18, marginTop: 8 },
  gameHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  timer: { fontSize: 26, fontWeight: '800', color: colors.warning },
  timerUrgent: { color: colors.danger },
  scenarioLabel: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  incomeLabel: { fontSize: 13, fontWeight: '700', color: colors.ink },
  progressHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  progressText: { fontSize: 12, fontWeight: '700', color: colors.slate, marginBottom: 8 },
  categories: { flex: 1 },
  categoriesContent: { padding: 16 },
  categoryCard: { padding: 14, marginBottom: 10 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  categoryTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  categoryName: { fontSize: 14, fontWeight: '700', color: colors.ink },
  categoryDollars: { fontSize: 13, fontWeight: '700', color: colors.success },
  rangeHint: { fontSize: 11, color: colors.muted, marginTop: 6 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  stepButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { fontSize: 18, fontWeight: '800', color: colors.ink },
  footerBar: {
    backgroundColor: colors.surface,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  resultHero: { borderRadius: 18, padding: 28, alignItems: 'center', marginBottom: 16 },
  resultLabel: { fontSize: 13, color: 'rgba(255,255,255,0.85)' },
  resultScore: { fontSize: 52, fontWeight: '800', color: '#FFFFFF', marginVertical: 6 },
  resultRank: { fontSize: 15, fontWeight: '700', color: '#FEF08A' },
  resultSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 8 },
  achievementTitle: { fontSize: 14, fontWeight: '800', color: '#92400E' },
  achievementText: { fontSize: 12, color: '#92400E', marginTop: 4 },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  breakdownLabel: { fontSize: 13, fontWeight: '700', color: colors.ink },
  breakdownHint: { fontSize: 11, color: colors.muted, marginTop: 2 },
  breakdownPoints: { fontSize: 12, fontWeight: '800', color: colors.primary },
  feedbackRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 6 },
  feedbackText: { flex: 1, fontSize: 12, color: colors.slate, lineHeight: 18 },
});

export default BudgetBlitzScreen;
