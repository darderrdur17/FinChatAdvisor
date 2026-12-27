import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { dashboardApi, getErrorMessage } from '../lib/api';
import {
  colors,
  CATEGORY_LABELS,
  CATEGORY_COLORS,
  GOAL_CATEGORIES,
  GOAL_CATEGORY_LABELS,
  formatMoney,
  formatPercent,
  formatDate,
  Card,
  Pill,
  ProgressBar,
  PrimaryButton,
  EmptyState,
  LoadingState,
  ErrorBanner,
  SectionTitle,
  styles as ui,
} from '../components/ui';

const TABS = [
  { id: 'overview', title: 'Overview', icon: 'grid-outline' },
  { id: 'budget', title: 'Budget', icon: 'wallet-outline' },
  { id: 'goals', title: 'Goals', icon: 'flag-outline' },
  { id: 'analytics', title: 'Analytics', icon: 'bar-chart-outline' },
];

const BUDGET_KEYS = Object.keys(CATEGORY_LABELS);
const TEMPLATE = {
  monthlyIncome: 5000,
  categories: {
    housing: 1500,
    food: 650,
    transportation: 350,
    utilities: 350,
    entertainment: 300,
    savings: 1250,
    miscellaneous: 600,
  },
};

const todayISO = () => new Date().toISOString().slice(0, 10);
const inThirtyDaysISO = () => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

const DashboardScreen = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [modal, setModal] = useState(null);

  const [budgetForm, setBudgetForm] = useState(TEMPLATE);
  const [expenseForm, setExpenseForm] = useState({
    description: '',
    amount: '',
    category: 'food',
    date: todayISO(),
  });
  const [goalForm, setGoalForm] = useState({
    name: '',
    targetAmount: '',
    currentAmount: '0',
    targetDate: inThirtyDaysISO(),
    category: 'emergency',
  });
  const [contribution, setContribution] = useState({ goalId: null, amount: '' });

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [summaryRes, analyticsRes] = await Promise.all([
        dashboardApi.summary(),
        dashboardApi.analytics(),
      ]);
      setSummary(summaryRes.data);
      setAnalytics(analyticsRes.data);
      if (summaryRes.data.budget) {
        setBudgetForm({
          monthlyIncome: String(summaryRes.data.budget.monthlyIncome),
          categories: Object.fromEntries(
            BUDGET_KEYS.map((k) => [k, String(summaryRes.data.budget.categories[k] || 0)]),
          ),
        });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your dashboard.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const runAction = async (fn, successMessage) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      await loadData(true);
      setModal(null);
      if (successMessage) setNotice(successMessage);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submitBudget = () =>
    runAction(
      () =>
        dashboardApi.saveBudget({
          monthlyIncome: Number(budgetForm.monthlyIncome) || 0,
          categories: Object.fromEntries(
            BUDGET_KEYS.map((k) => [k, Number(budgetForm.categories[k]) || 0]),
          ),
        }),
      'Budget saved.',
    );

  const submitExpense = () =>
    runAction(
      () =>
        dashboardApi.addExpense({
          description: expenseForm.description.trim(),
          amount: Number(expenseForm.amount),
          category: expenseForm.category,
          date: new Date(`${expenseForm.date}T12:00:00.000Z`).toISOString(),
        }),
      'Expense logged.',
    );

  const submitGoal = () =>
    runAction(
      () =>
        dashboardApi.addGoal({
          name: goalForm.name.trim(),
          targetAmount: Number(goalForm.targetAmount),
          currentAmount: Number(goalForm.currentAmount) || 0,
          targetDate: new Date(`${goalForm.targetDate}T12:00:00.000Z`).toISOString(),
          category: goalForm.category,
        }),
      'Goal created.',
    );

  const submitContribution = () =>
    runAction(
      () => dashboardApi.contributeGoal(contribution.goalId, Number(contribution.amount)),
      'Contribution added.',
    );

  const renderOverview = () => {
    const totals = summary?.totals;
    const spentRatio = totals?.monthlyIncome ? (totals.totalSpent / totals.monthlyIncome) * 100 : 0;
    return (
      <>
        <LinearGradient colors={['#2563EB', '#1D4ED8']} style={styles.heroCard}>
          <Text style={styles.heroLabel}>
            {summary?.hasBudget ? 'Monthly Budget' : 'No Budget Yet'}
          </Text>
          <Text style={styles.heroAmount}>{formatMoney(totals?.monthlyIncome || 0)}</Text>
          <ProgressBar
            value={spentRatio}
            color="rgba(255,255,255,0.9)"
            trackColor="rgba(255,255,255,0.25)"
          />
          <Text style={styles.heroFoot}>
            {formatMoney(totals?.totalSpent || 0)} spent ({formatPercent(spentRatio)}) ·{' '}
            {formatMoney(totals?.remaining || 0)} left
          </Text>
        </LinearGradient>

        <View style={styles.quickStats}>
          <View style={styles.quickStat}>
            <Ionicons name="trending-up-outline" size={18} color={colors.success} />
            <Text style={styles.quickStatValue}>{formatPercent(totals?.savingsRate || 0)}</Text>
            <Text style={styles.quickStatLabel}>Savings rate</Text>
          </View>
          <View style={styles.quickStat}>
            <Ionicons name="flag-outline" size={18} color={colors.violet} />
            <Text style={styles.quickStatValue}>{summary?.goals?.length || 0}</Text>
            <Text style={styles.quickStatLabel}>Goals</Text>
          </View>
          <View style={styles.quickStat}>
            <Ionicons name="receipt-outline" size={18} color={colors.primary} />
            <Text style={styles.quickStatValue}>{summary?.recentExpenses?.length || 0}</Text>
            <Text style={styles.quickStatLabel}>Expenses</Text>
          </View>
        </View>

        {!summary?.hasBudget ? (
          <EmptyState
            icon="wallet-outline"
            title="Set up your monthly budget"
            description="Add your income and category targets to unlock spending insights and alerts."
            action={
              <PrimaryButton
                title="Create budget"
                icon="add"
                style={styles.emptyButton}
                onPress={() => setModal('budget')}
              />
            }
          />
        ) : null}

        <View style={styles.actionRow}>
          <PrimaryButton
            title="Log expense"
            icon="add"
            onPress={() => setModal('expense')}
            style={styles.flexBtn}
          />
          <PrimaryButton
            title="Add goal"
            icon="flag"
            variant="secondary"
            onPress={() => setModal('goal')}
            style={styles.flexBtn}
          />
        </View>

        {summary?.alerts?.length ? (
          <Card>
            <SectionTitle>Alerts</SectionTitle>
            {summary.alerts.slice(0, 3).map((alert, i) => (
              <View key={i} style={styles.alertRow}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.warning} />
                <Text style={styles.alertText}>{alert.message || String(alert)}</Text>
              </View>
            ))}
          </Card>
        ) : null}

        <Card>
          <Text style={styles.cardTitle}>Recent Expenses</Text>
          {summary?.recentExpenses?.length ? (
            summary.recentExpenses.slice(0, 6).map((expense) => (
              <View key={expense.id} style={styles.transactionRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.transactionTitle}>{expense.description}</Text>
                  <Text style={styles.transactionMeta}>
                    {CATEGORY_LABELS[expense.category] || expense.category} ·{' '}
                    {formatDate(expense.date)}
                  </Text>
                </View>
                <Text style={styles.transactionAmount}>
                  -{formatMoney(expense.amount, { decimals: 2 })}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    runAction(() => dashboardApi.deleteExpense(expense.id), 'Expense deleted.')
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${expense.description}`}
                  style={styles.deleteButton}
                >
                  <Ionicons name="trash-outline" size={16} color="#94A3B8" />
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <Text style={styles.mutedText}>No expenses logged yet.</Text>
          )}
        </Card>
      </>
    );
  };

  const renderBudget = () => (
    <>
      <View style={styles.actionRow}>
        <Pill
          label={summary?.hasBudget ? 'Budget active' : 'No budget'}
          tone={summary?.hasBudget ? 'success' : 'warning'}
        />
        <TouchableOpacity onPress={() => setModal('budget')}>
          <Text style={styles.linkText}>
            {summary?.hasBudget ? 'Edit budget' : 'Create budget'}
          </Text>
        </TouchableOpacity>
      </View>
      {(summary?.categories || []).map((item) => {
        const ratio = item.budgeted > 0 ? (item.spent / item.budgeted) * 100 : 0;
        const over = ratio > 100;
        return (
          <Card key={item.key}>
            <View style={styles.rowBetween}>
              <View style={styles.categoryNameRow}>
                <View style={[styles.colorDot, { backgroundColor: CATEGORY_COLORS[item.key] }]} />
                <Text style={styles.categoryName}>{CATEGORY_LABELS[item.key] || item.key}</Text>
              </View>
              <Text style={styles.categoryAmount}>
                {formatMoney(item.spent)} / {formatMoney(item.budgeted)}
              </Text>
            </View>
            <ProgressBar value={ratio} color={over ? colors.danger : CATEGORY_COLORS[item.key]} />
            <Text style={[styles.percentLabel, over && styles.overLabel]}>
              {formatPercent(ratio)} used{over ? ' · Over budget' : ''}
            </Text>
          </Card>
        );
      })}
      {!summary?.hasBudget ? (
        <EmptyState
          icon="pie-chart-outline"
          title="Your budget breakdown will appear here"
          description="Set your income and category limits to track spending against a plan."
        />
      ) : null}
    </>
  );

  const renderGoals = () => (
    <>
      <PrimaryButton
        title="Add a goal"
        icon="add"
        onPress={() => setModal('goal')}
        style={styles.fullButton}
      />
      {(summary?.goals || []).length ? (
        summary.goals.map((goal) => {
          const ratio = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
          return (
            <Card key={goal.id}>
              <View style={styles.rowBetween}>
                <Text style={styles.categoryName}>{goal.name}</Text>
                <Pill label={GOAL_CATEGORY_LABELS[goal.category] || goal.category} />
              </View>
              <Text style={styles.transactionMeta}>Target: {formatDate(goal.targetDate)}</Text>
              <View style={styles.progressSpacing}>
                <ProgressBar value={ratio} color={colors.success} />
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.percentLabel}>
                  {formatMoney(goal.currentAmount)} / {formatMoney(goal.targetAmount)} (
                  {formatPercent(ratio)})
                </Text>
                <View style={styles.inlineActions}>
                  <TouchableOpacity
                    onPress={() => {
                      setContribution({ goalId: goal.id, amount: '' });
                      setModal('contribute');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Contribute to ${goal.name}`}
                    style={styles.inlineAction}
                  >
                    <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      runAction(() => dashboardApi.deleteGoal(goal.id), 'Goal deleted.')
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${goal.name}`}
                    style={styles.inlineAction}
                  >
                    <Ionicons name="trash-outline" size={17} color="#94A3B8" />
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          );
        })
      ) : (
        <EmptyState
          icon="flag-outline"
          title="No goals yet"
          description="Create a savings goal and track your progress over time."
        />
      )}
    </>
  );

  const renderAnalytics = () => {
    const breakdown = analytics?.categoryBreakdown || [];
    const savings = analytics?.savingsRate;
    return (
      <>
        <Card>
          <Text style={styles.cardTitle}>Health Snapshot</Text>
          <View style={styles.quickStats}>
            <View style={styles.quickStat}>
              <Text style={styles.quickStatValue}>
                {summary?.totals?.healthScore != null ? `${summary.totals.healthScore}/100` : 'N/A'}
              </Text>
              <Text style={styles.quickStatLabel}>Budget health</Text>
            </View>
            <View style={styles.quickStat}>
              <Text style={styles.quickStatValue}>
                {savings?.savingsRate != null ? formatPercent(savings.savingsRate) : 'N/A'}
              </Text>
              <Text style={styles.quickStatLabel}>Savings rate</Text>
            </View>
          </View>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Spending by Category</Text>
          {breakdown.length ? (
            breakdown.map((item) => (
              <View key={item.category || item.key} style={styles.transactionRow}>
                <Text style={styles.transactionTitle}>
                  {CATEGORY_LABELS[item.category || item.key] || item.category || item.key}
                </Text>
                <Text style={styles.transactionAmount}>
                  {formatMoney(item.amount ?? item.total ?? 0, { decimals: 2 })}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.mutedText}>Log expenses to see your category breakdown.</Text>
          )}
        </Card>

        {analytics?.alerts?.length ? (
          <Card>
            <Text style={styles.cardTitle}>Insights & Alerts</Text>
            {analytics.alerts.map((alert, i) => (
              <View key={i} style={styles.alertRow}>
                <Ionicons name="bulb-outline" size={16} color={colors.warning} />
                <Text style={styles.alertText}>{alert.message || String(alert)}</Text>
              </View>
            ))}
          </Card>
        ) : null}
      </>
    );
  };

  const renderModalContent = () => {
    if (modal === 'budget') {
      const total = BUDGET_KEYS.reduce((s, k) => s + (Number(budgetForm.categories[k]) || 0), 0);
      const income = Number(budgetForm.monthlyIncome) || 0;
      return (
        <>
          <Text style={styles.modalTitle}>Monthly Budget</Text>
          <Text style={styles.modalHint}>
            Set your income and how much to allocate to each category.
          </Text>
          <Text style={styles.inputLabel}>Monthly income</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={String(budgetForm.monthlyIncome)}
            onChangeText={(v) => setBudgetForm((p) => ({ ...p, monthlyIncome: v }))}
          />
          {BUDGET_KEYS.map((key) => (
            <View key={key} style={styles.modalFieldRow}>
              <Text style={styles.modalFieldLabel}>{CATEGORY_LABELS[key]}</Text>
              <TextInput
                style={styles.smallInput}
                keyboardType="numeric"
                value={String(budgetForm.categories[key] ?? '0')}
                onChangeText={(v) =>
                  setBudgetForm((p) => ({ ...p, categories: { ...p.categories, [key]: v } }))
                }
              />
            </View>
          ))}
          <Text style={[styles.modalHint, total > income && styles.overLabel]}>
            Allocated {formatMoney(total)} of {formatMoney(income)} income
          </Text>
          <PrimaryButton
            title="Apply 50/30/20 template"
            variant="secondary"
            onPress={() => setBudgetForm(TEMPLATE)}
          />
          <PrimaryButton
            title="Save budget"
            loading={busy}
            onPress={submitBudget}
            style={styles.modalButton}
          />
        </>
      );
    }

    if (modal === 'expense') {
      return (
        <>
          <Text style={styles.modalTitle}>Log an Expense</Text>
          <Text style={styles.inputLabel}>Description</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Grocery run"
            value={expenseForm.description}
            onChangeText={(v) => setExpenseForm((p) => ({ ...p, description: v }))}
          />
          <Text style={styles.inputLabel}>Amount</Text>
          <TextInput
            style={styles.input}
            keyboardType="decimal-pad"
            placeholder="0.00"
            value={expenseForm.amount}
            onChangeText={(v) => setExpenseForm((p) => ({ ...p, amount: v }))}
          />
          <Text style={styles.inputLabel}>Category</Text>
          <View style={styles.chipRow}>
            {BUDGET_KEYS.map((key) => (
              <TouchableOpacity
                key={key}
                onPress={() => setExpenseForm((p) => ({ ...p, category: key }))}
                style={[styles.chip, expenseForm.category === key && styles.chipActive]}
              >
                <Text
                  style={[styles.chipText, expenseForm.category === key && styles.chipTextActive]}
                >
                  {CATEGORY_LABELS[key]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.inputLabel}>Date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            value={expenseForm.date}
            onChangeText={(v) => setExpenseForm((p) => ({ ...p, date: v }))}
          />
          <PrimaryButton
            title="Add expense"
            loading={busy}
            onPress={() => {
              if (!expenseForm.description.trim() || !(Number(expenseForm.amount) > 0)) {
                setError('Add a description and a positive amount.');
                return;
              }
              submitExpense();
            }}
            style={styles.modalButton}
          />
        </>
      );
    }

    if (modal === 'goal') {
      return (
        <>
          <Text style={styles.modalTitle}>New Goal</Text>
          <Text style={styles.inputLabel}>Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Emergency fund"
            value={goalForm.name}
            onChangeText={(v) => setGoalForm((p) => ({ ...p, name: v }))}
          />
          <Text style={styles.inputLabel}>Target amount</Text>
          <TextInput
            style={styles.input}
            keyboardType="decimal-pad"
            value={goalForm.targetAmount}
            onChangeText={(v) => setGoalForm((p) => ({ ...p, targetAmount: v }))}
          />
          <Text style={styles.inputLabel}>Saved so far</Text>
          <TextInput
            style={styles.input}
            keyboardType="decimal-pad"
            value={goalForm.currentAmount}
            onChangeText={(v) => setGoalForm((p) => ({ ...p, currentAmount: v }))}
          />
          <Text style={styles.inputLabel}>Target date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            value={goalForm.targetDate}
            onChangeText={(v) => setGoalForm((p) => ({ ...p, targetDate: v }))}
          />
          <Text style={styles.inputLabel}>Category</Text>
          <View style={styles.chipRow}>
            {GOAL_CATEGORIES.map((key) => (
              <TouchableOpacity
                key={key}
                onPress={() => setGoalForm((p) => ({ ...p, category: key }))}
                style={[styles.chip, goalForm.category === key && styles.chipActive]}
              >
                <Text style={[styles.chipText, goalForm.category === key && styles.chipTextActive]}>
                  {GOAL_CATEGORY_LABELS[key]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <PrimaryButton
            title="Create goal"
            loading={busy}
            onPress={() => {
              if (!goalForm.name.trim() || !(Number(goalForm.targetAmount) > 0)) {
                setError('Add a goal name and a positive target amount.');
                return;
              }
              submitGoal();
            }}
            style={styles.modalButton}
          />
        </>
      );
    }

    if (modal === 'contribute') {
      return (
        <>
          <Text style={styles.modalTitle}>Add to Goal</Text>
          <Text style={styles.modalHint}>Record a contribution towards this goal.</Text>
          <Text style={styles.inputLabel}>Amount</Text>
          <TextInput
            style={styles.input}
            keyboardType="decimal-pad"
            placeholder="0.00"
            value={contribution.amount}
            onChangeText={(v) => setContribution((p) => ({ ...p, amount: v }))}
          />
          <PrimaryButton
            title="Add contribution"
            loading={busy}
            onPress={() => {
              if (!(Number(contribution.amount) > 0)) {
                setError('Enter a positive amount.');
                return;
              }
              submitContribution();
            }}
            style={styles.modalButton}
          />
        </>
      );
    }
    return null;
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabBar} role="tablist" accessibilityRole="tablist">
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === tab.id }}
            accessibilityLabel={`${tab.title} tab`}
            style={[styles.tab, activeTab === tab.id && styles.activeTab]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Ionicons
              name={tab.icon}
              size={19}
              color={activeTab === tab.id ? colors.primary : colors.muted}
            />
            <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText]}>
              {tab.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {error ? <ErrorBanner message={error} onRetry={() => loadData(true)} /> : null}
      {notice ? (
        <View style={styles.noticeBanner}>
          <Ionicons name="checkmark-circle" size={18} color={colors.success} />
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}

      {loading ? (
        <LoadingState label="Loading your dashboard..." />
      ) : (
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />
          }
          showsVerticalScrollIndicator={false}
        >
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'budget' && renderBudget()}
          {activeTab === 'goals' && renderGoals()}
          {activeTab === 'analytics' && renderAnalytics()}
          {!summary?.hasBudget && activeTab === 'overview' ? (
            <PrimaryButton
              title="Load sample data"
              variant="secondary"
              icon="sparkles"
              loading={busy}
              onPress={() => runAction(() => dashboardApi.loadSample(), 'Sample data loaded.')}
              style={styles.fullButton}
            />
          ) : null}
          <Text style={styles.footerNote}>
            Data is stored on the demo API for this session only.
          </Text>
        </ScrollView>
      )}

      <Modal
        visible={Boolean(modal)}
        animationType="slide"
        transparent
        onRequestClose={() => setModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <ScrollView contentContainerStyle={styles.modalScroll}>
              {renderModalContent()}
              <PrimaryButton title="Close" variant="secondary" onPress={() => setModal(null)} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, gap: 3 },
  activeTab: { backgroundColor: colors.primaryLight },
  tabText: { fontSize: 10, color: colors.muted, fontWeight: '600' },
  activeTabText: { color: colors.primary, fontWeight: '700' },
  content: { flex: 1 },
  contentContainer: { padding: 16, paddingBottom: 30 },
  heroCard: { borderRadius: 18, padding: 20, marginBottom: 14 },
  heroLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600' },
  heroAmount: { color: '#FFFFFF', fontSize: 32, fontWeight: '800', marginVertical: 8 },
  heroFoot: { color: 'rgba(255,255,255,0.92)', fontSize: 12, marginTop: 10 },
  quickStats: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'space-around',
  },
  quickStat: { alignItems: 'center', gap: 4 },
  quickStatValue: { fontSize: 17, fontWeight: '700', color: colors.ink },
  quickStatLabel: { fontSize: 11, color: colors.muted },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  flexBtn: { flex: 1 },
  fullButton: { marginBottom: 14 },
  emptyButton: { marginTop: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.ink, marginBottom: 12 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  categoryNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  colorDot: { width: 10, height: 10, borderRadius: 5 },
  categoryName: { fontSize: 14, fontWeight: '600', color: colors.ink, flexShrink: 1 },
  categoryAmount: { fontSize: 12, color: colors.slate, fontWeight: '600' },
  percentLabel: { fontSize: 11, color: colors.muted, marginTop: 6 },
  overLabel: { color: colors.danger, fontWeight: '700' },
  progressSpacing: { marginVertical: 10 },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 8,
  },
  transactionTitle: { fontSize: 13, fontWeight: '600', color: colors.ink },
  transactionMeta: { fontSize: 11, color: colors.muted, marginTop: 2 },
  transactionAmount: { fontSize: 13, fontWeight: '700', color: colors.ink },
  deleteButton: { padding: 4 },
  inlineActions: { flexDirection: 'row', gap: 6 },
  inlineAction: { padding: 4 },
  alertRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 6 },
  alertText: { flex: 1, fontSize: 12, color: colors.slate, lineHeight: 18 },
  mutedText: { fontSize: 13, color: colors.muted },
  linkText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  footerNote: { textAlign: 'center', fontSize: 11, color: colors.muted, marginTop: 10 },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#A7F3D0',
  },
  noticeText: { fontSize: 12, fontWeight: '700', color: colors.success },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '88%',
  },
  modalScroll: { padding: 20, paddingBottom: 30, gap: 8 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: colors.ink },
  modalHint: { fontSize: 12, color: colors.muted, marginBottom: 6 },
  inputLabel: { fontSize: 12, fontWeight: '700', color: colors.slate, marginTop: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: colors.background,
    color: colors.ink,
  },
  modalFieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalFieldLabel: { fontSize: 13, color: colors.slate, flex: 1 },
  smallInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    width: 110,
    fontSize: 14,
    backgroundColor: colors.background,
    color: colors.ink,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 4 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: '#93C5FD' },
  chipText: { fontSize: 11, color: colors.slate, fontWeight: '600' },
  chipTextActive: { color: colors.primary },
  modalButton: { marginTop: 8 },
});

export default DashboardScreen;
