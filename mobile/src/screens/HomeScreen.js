import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { healthApi, getErrorMessage, API_CONFIGURED } from '../lib/api';
import { useAuth } from '../lib/auth';
import { colors, Pill, Card, SectionTitle, PrimaryButton, styles as ui } from '../components/ui';

const { width } = Dimensions.get('window');

const HomeScreen = ({ navigation }) => {
  const { user, openAuth, signOut, deleteAccount } = useAuth();
  const [apiState, setApiState] = useState({ checked: false, online: false, message: '' });

  useEffect(() => {
    let active = true;
    healthApi
      .check()
      .then(({ data }) => {
        if (active) setApiState({ checked: true, online: true, message: data.status || 'ok' });
      })
      .catch((err) => {
        if (active) setApiState({ checked: true, online: false, message: getErrorMessage(err) });
      });
    return () => {
      active = false;
    };
  }, []);

  const features = [
    {
      icon: 'chatbubbles',
      title: 'FinBot Chat',
      description: 'Ask about budgeting, saving and investing.',
      color: '#3B82F6',
      screen: 'Chat',
    },
    {
      icon: 'bar-chart',
      title: 'Dashboard',
      description: 'Plan your budget and watch your goals grow.',
      color: '#10B981',
      screen: 'Dashboard',
    },
    {
      icon: 'game-controller',
      title: 'Learning Games',
      description: 'Practice with Budget Blitz and Quiz Quest.',
      color: '#F59E0B',
      screen: 'Games',
    },
    {
      icon: 'newspaper',
      title: 'Financial News',
      description: 'Read headlines and market snapshots.',
      color: '#8B5CF6',
      screen: 'News',
    },
  ];

  const steps = [
    {
      icon: 'wallet-outline',
      title: 'Set your budget',
      text: 'Add your monthly income and category targets.',
    },
    {
      icon: 'chatbubbles-outline',
      title: 'Ask FinBot',
      text: 'Get plain-language guidance on your questions.',
    },
    {
      icon: 'trophy-outline',
      title: 'Practice & learn',
      text: 'Play short games to test what you know.',
    },
  ];

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Delete your account?',
      'This permanently removes your budget, expenses, goals and game scores. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount();
            } catch (error) {
              Alert.alert('Could not delete your account', getErrorMessage(error));
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={['#0F172A', '#1E3A8A', '#2563EB']} style={styles.hero}>
        <View style={styles.heroBadge}>
          <Ionicons name="sparkles" size={15} color="#BFDBFE" />
          <Text style={styles.heroBadgeText}>FINANCIAL LITERACY COMPANION</Text>
        </View>
        <Text style={styles.heroTitle}>FinChatAdvisor</Text>
        <Text style={styles.heroSubtitle}>
          Understand your money, build better habits, and learn through play. All in one place.
        </Text>
        <TouchableOpacity style={styles.heroButton} onPress={() => navigation.navigate('Chat')}>
          <Text style={styles.heroButtonText}>Start chatting</Text>
          <Ionicons name="arrow-forward" size={18} color="#1D4ED8" />
        </TouchableOpacity>
        {apiState.checked ? (
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: apiState.online ? '#34D399' : '#F87171' },
              ]}
            />
            <Text style={styles.statusText}>
              {apiState.online ? 'API connected' : 'API offline - limited features'}
            </Text>
          </View>
        ) : null}
      </LinearGradient>

      {!API_CONFIGURED ? (
        <View style={styles.section}>
          <Card style={styles.configBanner}>
            <View style={styles.rowBetween}>
              <Ionicons name="alert-circle" size={20} color="#B91C1C" />
              <Text style={styles.configBannerTitle}>No server configured</Text>
            </View>
            <Text style={styles.configBannerText}>
              This build has no API address, so budgets, chat and scores cannot sync. Set
              EXPO_PUBLIC_API_URL before building.
            </Text>
          </Card>
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionTitle subtitle="Tap a card to jump straight in.">Explore</SectionTitle>
        <View style={styles.featureGrid}>
          {features.map((feature) => (
            <TouchableOpacity
              key={feature.screen}
              accessibilityRole="button"
              style={styles.featureCard}
              onPress={() => navigation.navigate(feature.screen)}
            >
              <View style={[styles.featureIcon, { backgroundColor: feature.color }]}>
                <Ionicons name={feature.icon} size={22} color="#FFFFFF" />
              </View>
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureDescription}>{feature.description}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionTitle subtitle="A simple way to get started.">How it works</SectionTitle>
        <Card>
          {steps.map((step, index) => (
            <View key={step.title} style={styles.stepRow}>
              <View style={styles.stepIcon}>
                <Ionicons name={step.icon} size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>
                  {index + 1}. {step.title}
                </Text>
                <Text style={styles.stepText}>{step.text}</Text>
              </View>
            </View>
          ))}
        </Card>
      </View>

      <View style={styles.section}>
        <Card style={styles.accountCard}>
          <View style={styles.rowBetween}>
            <Ionicons name="person-circle-outline" size={22} color={colors.primary} />
            <Pill label={user ? 'Signed in' : 'Guest mode'} tone={user ? 'success' : 'neutral'} />
          </View>
          <Text style={styles.accountTitle}>{user ? user.name : 'Save your progress'}</Text>
          <Text style={styles.accountText}>
            {user
              ? user.email
              : 'Sign in to keep your budget, goals and game scores tied to your account.'}
          </Text>
          <PrimaryButton
            title={user ? 'Sign out' : 'Sign in / Create account'}
            variant={user ? 'secondary' : 'primary'}
            onPress={user ? signOut : openAuth}
            style={styles.accountButton}
          />
          {user ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Delete account"
              accessibilityHint="Permanently removes your account and all saved data"
              onPress={confirmDeleteAccount}
              style={styles.deleteAccountButton}
            >
              <Text style={styles.deleteAccountText}>Delete account</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            accessibilityRole="link"
            accessibilityLabel="Privacy policy"
            onPress={() => navigation.navigate('Privacy')}
            style={styles.privacyLink}
          >
            <Text style={styles.privacyLinkText}>Privacy policy</Text>
          </TouchableOpacity>
        </Card>
      </View>

      <View style={styles.section}>
        <Card style={styles.disclaimerCard}>
          <View style={styles.rowBetween}>
            <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
            <Pill label="Educational only" tone="primary" />
          </View>
          <Text style={styles.disclaimerText}>
            FinChatAdvisor is a learning tool, not a licensed financial advisor. Always check
            qualified advice before making financial decisions.
          </Text>
        </Card>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  hero: {
    paddingTop: 44,
    paddingBottom: 34,
    paddingHorizontal: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  heroBadgeText: { fontSize: 10, fontWeight: '800', color: '#BFDBFE', letterSpacing: 1 },
  heroTitle: { fontSize: 34, fontWeight: '800', color: '#FFFFFF', marginBottom: 10 },
  heroSubtitle: { fontSize: 15, color: 'rgba(255,255,255,0.85)', lineHeight: 22, marginBottom: 24 },
  heroButton: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    gap: 8,
  },
  heroButtonText: { color: '#1D4ED8', fontWeight: '700', fontSize: 15 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 18 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, color: 'rgba(255,255,255,0.8)' },
  section: { padding: 18 },
  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  featureCard: {
    backgroundColor: colors.surface,
    width: (width - 50) / 2,
    padding: 16,
    borderRadius: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  featureTitle: { fontSize: 15, fontWeight: '800', color: colors.ink, marginBottom: 6 },
  featureDescription: { fontSize: 12, color: colors.muted, lineHeight: 17 },
  stepRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  stepIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: { fontSize: 14, fontWeight: '700', color: colors.ink },
  stepText: { fontSize: 12, color: colors.muted, lineHeight: 18, marginTop: 2 },
  accountCard: { marginBottom: 0 },
  accountTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, marginTop: 10 },
  accountText: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 18,
    marginTop: 4,
    marginBottom: 14,
  },
  accountButton: { marginTop: 2 },
  configBanner: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  configBannerTitle: { fontSize: 14, fontWeight: '800', color: '#991B1B' },
  configBannerText: { fontSize: 12, color: '#991B1B', lineHeight: 18 },
  deleteAccountButton: {
    alignSelf: 'center',
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  deleteAccountText: { color: '#B91C1C', fontSize: 13, fontWeight: '700' },
  privacyLink: {
    alignSelf: 'center',
    marginTop: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  privacyLinkText: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  disclaimerCard: { marginBottom: 0 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  disclaimerText: { fontSize: 12, color: colors.slate, lineHeight: 18 },
});

export default HomeScreen;
