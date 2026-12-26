import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  CircleDollarSign,
  Info,
  Lightbulb,
  LineChart as LineChartIcon,
  PiggyBank,
  Plus,
  Receipt,
  RefreshCw,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dashboardApi, getErrorMessage, getUserId } from '../lib/api';
import { formatCurrency, formatDate, formatMonth, formatPercent } from '../lib/format';
import { CATEGORY_META, GOAL_CATEGORY_META } from '../lib/constants';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Page,
  PageHeader,
  ProgressBar,
  ScoreRing,
  Skeleton,
  StatCard,
} from '../components/ui';
import BudgetForm from '../components/dashboard/BudgetForm';
import ExpenseForm from '../components/dashboard/ExpenseForm';
import GoalForm from '../components/dashboard/GoalForm';

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'budget', label: 'Budget', icon: Wallet },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'analytics', label: 'Analytics', icon: LineChartIcon },
];

const ALERT_STYLES = {
  danger: {
    icon: AlertTriangle,
    className: 'bg-rose-50 text-rose-700',
    iconClass: 'text-rose-500',
  },
  warning: {
    icon: AlertTriangle,
    className: 'bg-amber-50 text-amber-800',
    iconClass: 'text-amber-500',
  },
  tip: { icon: Lightbulb, className: 'bg-blue-50 text-blue-800', iconClass: 'text-blue-500' },
  info: { icon: Info, className: 'bg-blue-50 text-blue-800', iconClass: 'text-blue-500' },
  success: {
    icon: CheckCircle2,
    className: 'bg-emerald-50 text-emerald-800',
    iconClass: 'text-emerald-500',
  },
};

function AlertRow({ type, message }) {
  const style = ALERT_STYLES[type] || ALERT_STYLES.info;
  const Icon = style.icon;
  return (
    <div className={`flex items-start gap-3 rounded-xl px-3.5 py-2.5 text-sm ${style.className}`}>
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconClass}`} aria-hidden="true" />
      <span className="first-letter:uppercase">{message}</span>
    </div>
  );
}

function GoalCard({ goal, busy, onContribute, onDelete }) {
  const [amount, setAmount] = useState('');
  const meta = GOAL_CATEGORY_META[goal.category] || GOAL_CATEGORY_META.other;
  const complete = goal.remaining <= 0;

  const submitContribution = (event) => {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      toast.error('Enter an amount greater than 0 to add to this goal.');
      return;
    }
    onContribute(goal.id, Math.round(value * 100) / 100).then((ok) => {
      if (ok) setAmount('');
    });
  };

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: meta.color }}
              aria-hidden="true"
            />
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {meta.label}
            </span>
          </div>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">{goal.name}</h3>
        </div>
        <button
          type="button"
          onClick={() => onDelete(goal)}
          disabled={busy}
          className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
          aria-label={`Delete goal ${goal.name}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 flex items-end justify-between">
        <p className="tabular text-2xl font-bold text-slate-900">
          {formatCurrency(goal.currentAmount)}
        </p>
        <p className="text-sm text-slate-500">of {formatCurrency(goal.targetAmount)}</p>
      </div>
      <ProgressBar
        value={goal.progress}
        tone={complete ? 'green' : 'blue'}
        className="mt-3"
        label={`${goal.name} progress`}
      />

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          {formatDate(goal.targetDate)} · {complete ? 'Completed' : `${goal.daysLeft} days left`}
        </span>
        <span className="tabular font-medium text-slate-700">{goal.progress}%</span>
      </div>

      {!complete && (
        <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
          {goal.remaining > 0 && goal.monthlyTarget > 0
            ? `Save ${formatCurrency(goal.monthlyTarget, { cents: true })}/month to reach this goal on time.`
            : 'You are on track. Keep going!'}
        </p>
      )}

      {!complete && (
        <form onSubmit={submitContribution} className="mt-4 flex items-center gap-2">
          <label htmlFor={`goal-amount-${goal.id}`} className="sr-only">
            Amount to add to {goal.name}
          </label>
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
              $
            </span>
            <input
              id={`goal-amount-${goal.id}`}
              type="number"
              min="1"
              step="1"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="50"
              className="input py-2 pl-7 text-sm"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" loading={busy} className="h-[38px]">
            Add funds
          </Button>
        </form>
      )}
    </Card>
  );
}

const Dashboard = () => {
  const userId = useMemo(() => getUserId(), []);
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('overview');
  const [modal, setModal] = useState(null); // 'budget' | 'expense' | 'goal'
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [nextSummary, nextAnalytics] = await Promise.all([
        dashboardApi.summary(userId),
        dashboardApi.analytics(userId),
      ]);
      setSummary(nextSummary);
      setAnalytics(nextAnalytics);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your dashboard.'));
    }
  }, [userId]);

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

  const runAction = useCallback(
    async (action, successMessage) => {
      setBusy(true);
      try {
        await action();
        await load();
        if (successMessage) toast.success(successMessage);
        setModal(null);
        return true;
      } catch (err) {
        toast.error(getErrorMessage(err));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [load],
  );

  const totals = useMemo(() => summary?.totals || {}, [summary]);
  const categories = useMemo(() => summary?.categories || [], [summary]);
  const hasBudget = Boolean(summary?.hasBudget);
  const hasData = hasBudget || (summary?.recentExpenses?.length || 0) > 0;

  const pieData = useMemo(
    () =>
      categories
        .filter((category) => category.spent > 0)
        .map((category) => ({
          name: CATEGORY_META[category.key]?.label || category.key,
          value: category.spent,
          color: CATEGORY_META[category.key]?.color || '#64748b',
        })),
    [categories],
  );

  const trendData = useMemo(
    () =>
      (analytics?.spendingTrends || [])
        .slice(-6)
        .map((point) => ({ ...point, label: formatMonth(point.month) })),
    [analytics],
  );

  const alerts = useMemo(() => {
    if (!summary) return [];
    return [
      ...summary.alerts.map((alert) => ({
        type: alert.type === 'danger' ? 'danger' : 'warning',
        message: alert.message,
      })),
      ...summary.recommendations.map((rec) => ({ type: rec.type, message: rec.message })),
      ...summary.insights.map((insight) => ({ type: insight.type, message: insight.message })),
    ];
  }, [summary]);

  const spentPercent =
    totals.monthlyIncome > 0 ? Math.round((totals.totalSpent / totals.monthlyIncome) * 100) : 0;

  const openBudgetModal = () => setModal('budget');
  const closeModal = () => {
    if (!busy) setModal(null);
  };

  const renderOverview = () => {
    if (!hasData) {
      return (
        <Card className="overflow-hidden">
          <div className="grid gap-8 p-8 lg:grid-cols-[1.1fr_0.9fr] lg:p-10">
            <div>
              <Badge tone="blue" className="mb-3">
                <PiggyBank className="h-3.5 w-3.5" aria-hidden="true" />
                Getting started
              </Badge>
              <h2 className="text-2xl font-bold text-slate-900">Let's set up your dashboard</h2>
              <p className="mt-2 text-slate-600">
                Add your monthly income and how you want to split it. Then log expenses as they
                happen and the charts, alerts and health score update automatically.
              </p>
              <ul className="mt-5 space-y-2 text-sm text-slate-600">
                {[
                  'See spending by category at a glance',
                  'Get alerts before you overspend',
                  'Track savings goals and monthly targets',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-col gap-2 sm:flex-row">
                <Button onClick={openBudgetModal}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create budget
                </Button>
                <Button
                  variant="secondary"
                  loading={busy}
                  onClick={() => runAction(() => dashboardApi.loadSample(), 'Sample data loaded')}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Load sample data
                </Button>
              </div>
              <p className="mt-4 text-xs text-slate-400">
                No account needed. Data is kept on the server in memory for this demo and resets
                when the API restarts.
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-5" aria-hidden="true">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                What you will see
              </p>
              <div className="mt-4 space-y-3">
                <div className="rounded-xl bg-white p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Monthly income</p>
                  <p className="tabular mt-1 text-xl font-bold text-slate-900">$5,000</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white p-4 shadow-sm">
                    <p className="text-xs text-slate-500">Spent</p>
                    <p className="tabular mt-1 text-lg font-bold text-amber-600">$3,285</p>
                  </div>
                  <div className="rounded-xl bg-white p-4 shadow-sm">
                    <p className="text-xs text-slate-500">Saved</p>
                    <p className="tabular mt-1 text-lg font-bold text-emerald-600">34%</p>
                  </div>
                </div>
                <div className="rounded-xl bg-white p-4 shadow-sm">
                  <p className="mb-2 text-xs text-slate-500">Budget health</p>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full w-[86%] rounded-full bg-gradient-to-r from-emerald-400 to-cyan-500" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      );
    }

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Monthly income"
            value={hasBudget ? formatCurrency(totals.monthlyIncome) : 'Not set'}
            hint={
              hasBudget
                ? `${formatCurrency(totals.totalBudgeted)} budgeted`
                : 'Create a budget to set income'
            }
            icon={CircleDollarSign}
            tone="blue"
          />
          <StatCard
            label="Spent this month"
            value={formatCurrency(totals.totalSpent)}
            hint={totals.monthlyIncome > 0 ? `${spentPercent}% of income` : 'Across all categories'}
            icon={Receipt}
            tone="amber"
          />
          <StatCard
            label="Remaining"
            value={formatCurrency(totals.remaining)}
            hint="After this month's spending"
            icon={Wallet}
            tone={totals.remaining < 0 ? 'rose' : 'green'}
          />
          <StatCard
            label="Savings rate"
            value={formatPercent(totals.savingsRate)}
            hint={
              hasBudget
                ? `Planned ${formatPercent(totals.plannedSavingsRate)}`
                : 'Based on income and spending'
            }
            icon={TrendingUp}
            tone="violet"
          />
        </div>

        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Alerts and insights</h2>
            <Badge tone={alerts.some((alert) => alert.type === 'danger') ? 'rose' : 'slate'}>
              {alerts.length} items
            </Badge>
          </div>
          {alerts.length === 0 ? (
            <AlertRow
              type="success"
              message="No alerts. You are within budget in every category this month."
            />
          ) : (
            <div className="space-y-2">
              {alerts.map((alert, index) => (
                <AlertRow
                  key={`${alert.type}-${index}`}
                  type={alert.type}
                  message={alert.message}
                />
              ))}
            </div>
          )}
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900">Spending by category</h2>
            <p className="text-sm text-slate-500">This month</p>
            {pieData.length === 0 ? (
              <EmptyState
                icon={PieChart}
                title="No spending logged yet"
                description="Add an expense to see where your money goes."
                action={
                  <Button variant="secondary" size="sm" onClick={() => setModal('expense')}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add expense
                  </Button>
                }
              />
            ) : (
              <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
                <div className="h-56 w-full sm:w-1/2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {pieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => [formatCurrency(value, { cents: true }), 'Spent']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="w-full space-y-2 sm:w-1/2">
                  {pieData.map((entry) => (
                    <li
                      key={entry.name}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="flex items-center gap-2 text-slate-600">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: entry.color }}
                          aria-hidden="true"
                        />
                        {entry.name}
                      </span>
                      <span className="tabular font-semibold text-slate-900">
                        {formatCurrency(entry.value)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900">Monthly spending</h2>
            <p className="text-sm text-slate-500">Last {Math.max(trendData.length, 1)} months</p>
            {trendData.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="Nothing to chart yet"
                description="Expenses you log will appear here month by month."
              />
            ) : (
              <div className="mt-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 12, fill: '#64748b' }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 12, fill: '#64748b' }}
                    />
                    <Tooltip
                      formatter={(value) => [formatCurrency(value, { cents: true }), 'Spending']}
                      cursor={{ fill: '#f1f5f9' }}
                    />
                    <Bar dataKey="amount" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Recent expenses</h2>
              <p className="text-sm text-slate-500">Latest transactions across all categories</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setModal('expense')}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add expense
            </Button>
          </div>
          {summary.recentExpenses.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No expenses yet"
              description="Log your first expense to start tracking."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {summary.recentExpenses.map((expense) => {
                const meta = CATEGORY_META[expense.category] || CATEGORY_META.miscellaneous;
                return (
                  <li key={expense.id} className="flex items-center gap-3 py-3">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.color }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {expense.description}
                      </p>
                      <p className="text-xs text-slate-500">
                        {meta.label} · {formatDate(expense.date)}
                      </p>
                    </div>
                    <span className="tabular text-sm font-semibold text-slate-900">
                      -{formatCurrency(expense.amount, { cents: true })}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(() => dashboardApi.deleteExpense(expense.id), 'Expense removed')
                      }
                      disabled={busy}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      aria-label={`Delete expense ${expense.description}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    );
  };

  const renderBudget = () => {
    if (!hasBudget) {
      return (
        <Card>
          <EmptyState
            icon={Wallet}
            title="No budget yet"
            description="Set a monthly income and split it across categories to unlock budget tracking."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={openBudgetModal}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create budget
                </Button>
                <Button
                  variant="secondary"
                  loading={busy}
                  onClick={() => runAction(() => dashboardApi.loadSample(), 'Sample data loaded')}
                >
                  Load sample data
                </Button>
              </div>
            }
          />
        </Card>
      );
    }

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs font-medium text-slate-500">Income</p>
            <p className="tabular mt-1 text-xl font-bold text-slate-900">
              {formatCurrency(totals.monthlyIncome)}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium text-slate-500">Budgeted</p>
            <p className="tabular mt-1 text-xl font-bold text-slate-900">
              {formatCurrency(totals.totalBudgeted)}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium text-slate-500">Spent this month</p>
            <p className="tabular mt-1 text-xl font-bold text-slate-900">
              {formatCurrency(totals.totalSpent)}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium text-slate-500">Remaining</p>
            <p
              className={`tabular mt-1 text-xl font-bold ${totals.remaining < 0 ? 'text-rose-600' : 'text-emerald-600'}`}
            >
              {formatCurrency(totals.remaining)}
            </p>
          </Card>
        </div>

        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Budget breakdown</h2>
              <p className="text-sm text-slate-500">Spending this month against each category</p>
            </div>
            <Button variant="secondary" size="sm" onClick={openBudgetModal}>
              Edit budget
            </Button>
          </div>

          <div className="space-y-5">
            {categories.map((category) => {
              const meta = CATEGORY_META[category.key] || CATEGORY_META.miscellaneous;
              const percent =
                category.budgeted > 0 ? (category.spent / category.budgeted) * 100 : 0;
              const over = category.spent > category.budgeted && category.budgeted > 0;
              const near = !over && percent > 80;
              const tone = over ? 'rose' : near ? 'amber' : 'blue';
              return (
                <div key={category.key}>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: meta.color }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-slate-900">{meta.label}</span>
                      {over && <Badge tone="rose">Over</Badge>}
                    </div>
                    <div className="tabular text-sm">
                      <span
                        className={`font-semibold ${over ? 'text-rose-600' : 'text-slate-900'}`}
                      >
                        {formatCurrency(category.spent)}
                      </span>
                      <span className="text-slate-400"> / {formatCurrency(category.budgeted)}</span>
                    </div>
                  </div>
                  <ProgressBar value={percent} tone={tone} label={`${meta.label} budget used`} />
                  <div className="mt-1.5 flex justify-between text-xs text-slate-500">
                    <span>{Math.round(percent)}% used</span>
                    <span className={over ? 'font-medium text-rose-600' : ''}>
                      {over
                        ? `${formatCurrency(category.spent - category.budgeted)} over`
                        : `${formatCurrency(Math.max(0, category.budgeted - category.spent))} left`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    );
  };

  const renderGoals = () => {
    const goals = summary?.goals || [];
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Financial goals</h2>
            <p className="text-sm text-slate-500">
              Track what you are saving for and how much to set aside monthly.
            </p>
          </div>
          <Button onClick={() => setModal('goal')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add goal
          </Button>
        </div>

        {goals.length === 0 ? (
          <Card>
            <EmptyState
              icon={Target}
              title="No goals yet"
              description="Create a goal like an emergency fund or a holiday and track your progress here."
              action={
                <Button onClick={() => setModal('goal')}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create your first goal
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                busy={busy}
                onContribute={(goalId, addAmount) =>
                  runAction(
                    () => dashboardApi.updateGoal(goalId, { addAmount }),
                    `Added ${formatCurrency(addAmount)} to ${goal.name}`,
                  )
                }
                onDelete={(target) =>
                  runAction(() => dashboardApi.deleteGoal(target.id), `Removed ${target.name}`)
                }
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderAnalytics = () => {
    if (!analytics) {
      return (
        <Card>
          <EmptyState
            icon={LineChartIcon}
            title="No analytics yet"
            description="Add a budget and expenses to unlock insights."
          />
        </Card>
      );
    }

    const comparison = analytics.monthlyComparison;
    const savingsRate = analytics.savingsRate;
    const health = analytics.budgetHealth;
    const increased = comparison.change > 0;

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900">Monthly summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Income</dt>
                <dd className="tabular font-semibold text-slate-900">
                  {formatCurrency(totals.monthlyIncome)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Spent this month</dt>
                <dd className="tabular font-semibold text-slate-900">
                  {formatCurrency(totals.totalSpent)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3">
                <dt className="text-slate-500">Net saved</dt>
                <dd
                  className={`tabular font-semibold ${totals.remaining >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}
                >
                  {formatCurrency(Math.max(0, totals.monthlyIncome - totals.totalSpent))}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Savings rate</dt>
                <dd className="tabular font-semibold text-blue-600">
                  {savingsRate ? `${savingsRate.rate}%` : '—'}
                  {savingsRate ? (
                    <span className="ml-1 font-normal text-slate-400">
                      / target {savingsRate.target}%
                    </span>
                  ) : null}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="flex flex-col items-center justify-center p-5 text-center sm:p-6">
            <h2 className="mb-4 self-start text-lg font-semibold text-slate-900">Budget health</h2>
            {health ? (
              <>
                <ScoreRing value={health.score} sublabel={health.status} />
                <p className="mt-4 text-sm text-slate-600">
                  {health.score >= 80
                    ? 'Your budget is well balanced. Keep savings above 20% and housing under 30%.'
                    : health.score >= 60
                      ? 'Reasonable start. Trim the categories flagged in your alerts to improve your score.'
                      : 'Housing, savings or discretionary spending is stretching the budget. Check the alerts for next steps.'}
                </p>
              </>
            ) : (
              <p className="py-8 text-sm text-slate-500">
                Create a budget to see your health score.
              </p>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900">Month over month</h2>
            <p className="mt-1 text-sm text-slate-500">
              {formatMonth(comparison.currentMonth.month)} vs{' '}
              {formatMonth(comparison.lastMonth.month)}
            </p>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="tabular text-3xl font-bold text-slate-900">
                {formatCurrency(comparison.currentMonth.amount)}
              </span>
              <span
                className={`flex items-center gap-1 text-sm font-semibold ${increased ? 'text-rose-600' : 'text-emerald-600'}`}
              >
                {increased ? (
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                )}
                {formatPercent(comparison.changePercent, { sign: true })}
              </span>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">This month</span>
                <span className="tabular font-medium text-slate-900">
                  {formatCurrency(comparison.currentMonth.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Last month</span>
                <span className="tabular font-medium text-slate-900">
                  {formatCurrency(comparison.lastMonth.amount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2">
                <span className="text-slate-500">Change</span>
                <span
                  className={`tabular font-semibold ${increased ? 'text-rose-600' : 'text-emerald-600'}`}
                >
                  {formatCurrency(comparison.change, { sign: true })}
                </span>
              </div>
            </div>
          </Card>
        </div>

        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900">Category breakdown</h2>
          <p className="text-sm text-slate-500">All logged expenses, ranked by amount</p>
          {analytics.categoryBreakdown.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No expenses to analyse"
              description="Log expenses to see a category breakdown."
            />
          ) : (
            <ul className="mt-4 space-y-4">
              {analytics.categoryBreakdown.map((item) => {
                const meta = CATEGORY_META[item.category] || CATEGORY_META.miscellaneous;
                return (
                  <li key={item.category}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-medium text-slate-900">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: meta.color }}
                          aria-hidden="true"
                        />
                        {meta.label}
                      </span>
                      <span className="tabular text-slate-600">
                        {formatCurrency(item.amount, { cents: true })} · {item.percentage}%
                      </span>
                    </div>
                    <ProgressBar
                      value={item.percentage}
                      tone="blue"
                      label={`${meta.label} share of spending`}
                      size="sm"
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    );
  };

  const renderLoading = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-36" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );

  return (
    <Page>
      <PageHeader
        eyebrow="Your money"
        title="Financial dashboard"
        description="Track spending, follow your budget and see how close you are to your goals."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={refresh}
              loading={refreshing}
              aria-label="Refresh dashboard"
            >
              {!refreshing && <RefreshCw className="h-4 w-4" aria-hidden="true" />}
              Refresh
            </Button>
            <Button variant="secondary" onClick={() => setModal('expense')}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add expense
            </Button>
            <Button onClick={openBudgetModal}>
              <Wallet className="h-4 w-4" aria-hidden="true" />
              {hasBudget ? 'Edit budget' : 'Set up budget'}
            </Button>
          </>
        }
      />

      {/* Tabs */}
      <div className="mb-6 overflow-x-auto border-b border-slate-200">
        <div className="flex min-w-max gap-1" role="tablist" aria-label="Dashboard sections">
          {TABS.map((item) => {
            const selected = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={selected}
                aria-controls={`panel-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                  selected
                    ? 'border-blue-600 text-blue-700'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                }`}
              >
                <item.icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        renderLoading()
      ) : error && !summary ? (
        <Card>
          <EmptyState
            icon={AlertTriangle}
            title="We couldn't load your dashboard"
            description={error}
            action={
              <Button onClick={refresh} loading={refreshing}>
                Try again
              </Button>
            }
          />
        </Card>
      ) : (
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === 'overview' && renderOverview()}
          {tab === 'budget' && renderBudget()}
          {tab === 'goals' && renderGoals()}
          {tab === 'analytics' && renderAnalytics()}
        </div>
      )}

      {/* Modals */}
      <Modal
        open={modal === 'budget'}
        onClose={closeModal}
        title={hasBudget ? 'Edit budget' : 'Create your budget'}
        description="Set your monthly income and how you plan to split it."
        size="lg"
      >
        {modal === 'budget' && (
          <BudgetForm
            initial={summary?.budget || null}
            busy={busy}
            onCancel={closeModal}
            onSubmit={(payload) =>
              runAction(() => dashboardApi.saveBudget(payload), 'Budget saved')
            }
          />
        )}
      </Modal>

      <Modal
        open={modal === 'expense'}
        onClose={closeModal}
        title="Add an expense"
        description="Log a purchase so your budget and charts stay up to date."
      >
        {modal === 'expense' && (
          <ExpenseForm
            busy={busy}
            onCancel={closeModal}
            onSubmit={(payload) =>
              runAction(() => dashboardApi.addExpense(payload), 'Expense added')
            }
          />
        )}
      </Modal>

      <Modal
        open={modal === 'goal'}
        onClose={closeModal}
        title="New savings goal"
        description="Give your goal a target amount and a date."
      >
        {modal === 'goal' && (
          <GoalForm
            busy={busy}
            onCancel={closeModal}
            onSubmit={(payload) => runAction(() => dashboardApi.addGoal(payload), 'Goal created')}
          />
        )}
      </Modal>
    </Page>
  );
};

export default Dashboard;
