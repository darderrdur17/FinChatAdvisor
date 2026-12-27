import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const colors = {
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primaryLight: '#EFF6FF',
  ink: '#0F172A',
  slate: '#475569',
  muted: '#64748B',
  border: '#E2E8F0',
  surface: '#FFFFFF',
  background: '#F8FAFC',
  success: '#047857',
  warning: '#B45309',
  danger: '#DC2626',
  violet: '#7C3AED',
};

export const CATEGORY_LABELS = {
  housing: 'Housing',
  food: 'Food',
  transportation: 'Transportation',
  savings: 'Savings',
  entertainment: 'Entertainment',
  utilities: 'Utilities',
  healthcare: 'Healthcare',
  miscellaneous: 'Miscellaneous',
};

export const CATEGORY_COLORS = {
  housing: '#3B82F6',
  food: '#F59E0B',
  transportation: '#10B981',
  savings: '#8B5CF6',
  entertainment: '#EC4899',
  utilities: '#06B6D4',
  healthcare: '#EF4444',
  miscellaneous: '#64748B',
};

export const GOAL_CATEGORIES = [
  'emergency',
  'vacation',
  'house',
  'car',
  'education',
  'retirement',
  'other',
];
export const GOAL_CATEGORY_LABELS = {
  emergency: 'Emergency Fund',
  vacation: 'Vacation',
  house: 'House',
  car: 'Car',
  education: 'Education',
  retirement: 'Retirement',
  other: 'Other',
};

export const NEWS_CATEGORY_LABELS = {
  all: 'All',
  stocks: 'Stocks',
  crypto: 'Crypto',
  economy: 'Economy',
  'personal-finance': 'Personal Finance',
  investing: 'Investing',
  credit: 'Credit',
  budgeting: 'Budgeting',
  'debt-management': 'Debt',
  education: 'Education',
};

export const IMPACT_COLORS = { high: '#DC2626', medium: '#B45309', low: '#047857' };

export function formatMoney(value, { decimals = 0, signed = false } = {}) {
  const num = Number(value) || 0;
  const prefix = signed && num > 0 ? '+' : num < 0 ? '-' : '';
  return `${prefix}$${Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatPercent(value, decimals = 0) {
  return `${(Number(value) || 0).toFixed(decimals)}%`;
}

export function timeAgo(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${Math.floor(diffHours / 24)}d ago`;
}

export function formatDate(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString || '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function Card({ children, style, ...props }) {
  return (
    <View style={[styles.card, style]} {...props}>
      {children}
    </View>
  );
}

export function SectionTitle({ children, subtitle, style }) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function Pill({ label, tone = 'neutral', style, testID }) {
  const toneStyles = {
    neutral: styles.pillNeutral,
    primary: styles.pillPrimary,
    success: styles.pillSuccess,
    warning: styles.pillWarning,
    danger: styles.pillDanger,
  };
  const textTones = {
    neutral: styles.pillTextNeutral,
    primary: styles.pillTextPrimary,
    success: styles.pillTextSuccess,
    warning: styles.pillTextWarning,
    danger: styles.pillTextDanger,
  };
  return (
    <View testID={testID} style={[styles.pill, toneStyles[tone] || styles.pillNeutral, style]}>
      <Text style={[styles.pillText, textTones[tone] || styles.pillTextNeutral]}>{label}</Text>
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  disabled,
  loading,
  icon,
  variant = 'primary',
  style,
  ...props
}) {
  const variants = {
    primary: styles.btnPrimary,
    secondary: styles.btnSecondary,
    danger: styles.btnDanger,
  };
  const textVariants = {
    primary: styles.btnTextPrimary,
    secondary: styles.btnTextSecondary,
    danger: styles.btnTextPrimary,
  };
  const isDisabled = disabled || loading;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={isDisabled}
      onPress={onPress}
      {...props}
      style={[
        styles.btn,
        variants[variant] || styles.btnPrimary,
        isDisabled && styles.btnDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'secondary' ? colors.primary : '#FFFFFF'}
          size="small"
        />
      ) : (
        <>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={variant === 'secondary' ? colors.primary : '#FFFFFF'}
            />
          ) : null}
          <Text style={[styles.btnText, textVariants[variant] || styles.btnTextPrimary]}>
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

export function ProgressBar({ value, color = colors.primary, height = 8, trackColor = '#E2E8F0' }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <View style={[styles.progressTrack, { height, backgroundColor: trackColor }]}>
      <View style={[styles.progressFill, { width: `${clamped}%`, backgroundColor: color }]} />
    </View>
  );
}

export function EmptyState({ icon = 'information-circle-outline', title, description, action }) {
  return (
    <Card style={styles.emptyState}>
      <Ionicons name={icon} size={40} color="#64748B" />
      <Text style={styles.emptyTitle}>{title}</Text>
      {description ? <Text style={styles.emptyDescription}>{description}</Text> : null}
      {action}
    </Card>
  );
}

export function LoadingState({ label = 'Loading...' }) {
  return (
    <View style={styles.loadingState}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  );
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <Card style={styles.errorBanner}>
      <Ionicons name="alert-circle" size={20} color={colors.danger} />
      <Text style={styles.errorText}>{message}</Text>
      {onRetry ? (
        <TouchableOpacity
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel="Retry"
          style={styles.errorRetryButton}
        >
          <Text style={styles.errorRetry}>Retry</Text>
        </TouchableOpacity>
      ) : null}
    </Card>
  );
}

export const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  sectionHeader: { marginBottom: 14 },
  sectionTitle: { fontSize: 19, fontWeight: '700', color: colors.ink },
  sectionSubtitle: { fontSize: 13, color: colors.muted, marginTop: 4, lineHeight: 19 },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pillText: { fontSize: 11, fontWeight: '700' },
  pillNeutral: { backgroundColor: '#F1F5F9' },
  pillTextNeutral: { color: colors.slate },
  pillPrimary: { backgroundColor: colors.primaryLight },
  pillTextPrimary: { color: colors.primary },
  pillSuccess: { backgroundColor: '#ECFDF5' },
  pillTextSuccess: { color: colors.success },
  pillWarning: { backgroundColor: '#FFFBEB' },
  pillTextWarning: { color: colors.warning },
  pillDanger: { backgroundColor: '#FEF2F2' },
  pillTextDanger: { color: colors.danger },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  btnPrimary: { backgroundColor: colors.primary },
  btnSecondary: { backgroundColor: colors.primaryLight, borderWidth: 1, borderColor: '#BFDBFE' },
  btnDanger: { backgroundColor: '#FEE2E2' },
  btnDisabled: { opacity: 0.5 },
  btnText: { fontSize: 15, fontWeight: '600' },
  btnTextPrimary: { color: '#FFFFFF' },
  btnTextSecondary: { color: colors.primary },
  progressTrack: { borderRadius: 999, overflow: 'hidden', width: '100%' },
  progressFill: { height: '100%', borderRadius: 999 },
  emptyState: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24 },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 12,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 19,
  },
  loadingState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  loadingText: { fontSize: 14, color: colors.muted },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  errorText: { flex: 1, fontSize: 13, color: '#991B1B', lineHeight: 18 },
  errorRetryButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  errorRetry: { fontSize: 13, fontWeight: '700', color: colors.primary },
});
