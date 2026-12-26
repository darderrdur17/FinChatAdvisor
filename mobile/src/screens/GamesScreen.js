import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { gamesApi, getErrorMessage } from '../lib/api';
import {
  colors,
  Card,
  Pill,
  EmptyState,
  ErrorBanner,
  SectionTitle,
  styles as ui,
} from '../components/ui';

const ACHIEVEMENT_ICONS = {
  'first-steps': 'footsteps-outline',
  'blitz-master': 'flash',
  'quiz-scholar': 'school-outline',
  'high-roller': 'trophy-outline',
  'perfect-score': 'star',
};

const GamesScreen = ({ navigation }) => {
  const [stats, setStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [statsRes, boardRes] = await Promise.all([gamesApi.stats(), gamesApi.leaderboard()]);
      setStats(statsRes.data);
      setLeaderboard(boardRes.data.leaderboard || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load game stats.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const games = [
    {
      id: 'budget-blitz',
      title: 'Budget Blitz',
      description:
        'Allocate a full monthly income across seven categories before the timer runs out.',
      icon: 'flash',
      gradient: ['#F59E0B', '#D97706'],
      meta: '3 min · 3 scenarios',
      onPress: () => navigation.navigate('BudgetBlitz'),
    },
    {
      id: 'quiz-quest',
      title: 'Quiz Quest',
      description: 'Answer financial literacy questions across three difficulty levels.',
      icon: 'help-circle',
      gradient: ['#10B981', '#059669'],
      meta: '5 questions · 30s each',
      onPress: () => navigation.navigate('QuizQuest'),
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />}
      showsVerticalScrollIndicator={false}
    >
      {error ? <ErrorBanner message={error} onRetry={() => loadData(true)} /> : null}

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats?.totalGamesPlayed || 0}</Text>
          <Text style={styles.statLabel}>Games played</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats?.budgetBlitzHighScore || 0}%</Text>
          <Text style={styles.statLabel}>Best Blitz</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats?.quizBestScore || 0}%</Text>
          <Text style={styles.statLabel}>Best Quiz</Text>
        </View>
      </View>

      <SectionTitle subtitle="Learn financial concepts through interactive practice.">
        Play a game
      </SectionTitle>

      {games.map((game) => (
        <TouchableOpacity
          key={game.id}
          accessibilityRole="button"
          accessibilityLabel={game.title}
          onPress={game.onPress}
          style={styles.gameCard}
        >
          <LinearGradient colors={game.gradient} style={styles.gameGradient}>
            <View style={styles.gameIcon}>
              <Ionicons name={game.icon} size={28} color="#FFFFFF" />
            </View>
            <View style={styles.gameInfo}>
              <Text style={styles.gameTitle}>{game.title}</Text>
              <Text style={styles.gameDescription}>{game.description}</Text>
              <Text style={styles.gameMeta}>{game.meta}</Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color="rgba(255,255,255,0.9)" />
          </LinearGradient>
        </TouchableOpacity>
      ))}

      <SectionTitle>Achievements</SectionTitle>
      <Card>
        {(stats?.achievements || []).length ? (
          stats.achievements.map((achievement) => (
            <View key={achievement.id} style={styles.achievementRow}>
              <View
                style={[styles.achievementIcon, achievement.unlocked && styles.achievementUnlocked]}
              >
                <Ionicons
                  name={ACHIEVEMENT_ICONS[achievement.id] || 'trophy-outline'}
                  size={18}
                  color={achievement.unlocked ? colors.warning : '#94A3B8'}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.achievementTitle, !achievement.unlocked && styles.mutedTitle]}>
                  {achievement.title}
                </Text>
                <Text style={styles.achievementDescription}>{achievement.description}</Text>
              </View>
              {achievement.unlocked ? <Pill label="Unlocked" tone="success" /> : null}
            </View>
          ))
        ) : (
          <Text style={styles.mutedText}>
            {loading ? 'Loading achievements...' : 'Play a game to unlock achievements.'}
          </Text>
        )}
      </Card>

      <SectionTitle>Leaderboard</SectionTitle>
      <Card>
        {leaderboard.length ? (
          leaderboard.map((entry, index) => (
            <View key={`${entry.userId}-${index}`} style={styles.leaderRow}>
              <Text style={styles.leaderRank}>#{index + 1}</Text>
              <Text style={styles.leaderName} numberOfLines={1}>
                {entry.userId}
              </Text>
              <Pill label={`${entry.score}%`} tone="primary" />
            </View>
          ))
        ) : (
          <EmptyState
            icon="trophy-outline"
            title="No scores yet"
            description="Finish a round to claim the top spot on the leaderboard."
          />
        )}
      </Card>

      {stats?.recentScores?.length ? (
        <>
          <SectionTitle>Recent Rounds</SectionTitle>
          <Card>
            {stats.recentScores.map((score, index) => (
              <View key={`${score.timestamp}-${index}`} style={styles.leaderRow}>
                <Text style={styles.leaderName}>
                  {score.game === 'budget-blitz' ? 'Budget Blitz' : 'Quiz Quest'}
                </Text>
                <Text style={styles.mutedText}>
                  {new Date(score.timestamp).toLocaleDateString()}
                </Text>
                <Text style={styles.leaderScore}>{score.score}%</Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 10, color: colors.muted, marginTop: 4, textAlign: 'center' },
  gameCard: { borderRadius: 16, overflow: 'hidden', marginBottom: 14, ...ui.card, padding: 0 },
  gameGradient: { flexDirection: 'row', alignItems: 'center', padding: 18, gap: 14 },
  gameIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameInfo: { flex: 1 },
  gameTitle: { fontSize: 17, fontWeight: '800', color: '#FFFFFF', marginBottom: 4 },
  gameDescription: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.92)',
    lineHeight: 17,
    marginBottom: 6,
  },
  gameMeta: { fontSize: 11, color: 'rgba(255,255,255,0.82)', fontWeight: '600' },
  achievementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  achievementIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  achievementUnlocked: { backgroundColor: '#FEF3C7' },
  achievementTitle: { fontSize: 13, fontWeight: '700', color: colors.ink },
  mutedTitle: { color: '#94A3B8' },
  achievementDescription: { fontSize: 11, color: colors.muted, marginTop: 2 },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  leaderRank: { width: 28, fontSize: 13, fontWeight: '800', color: colors.primary },
  leaderName: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.ink },
  leaderScore: { fontSize: 13, fontWeight: '800', color: colors.primary },
  mutedText: { fontSize: 12, color: colors.muted },
});

export default GamesScreen;
