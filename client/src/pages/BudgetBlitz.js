import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowLeft,
  Car,
  CheckCircle2,
  Clock,
  Gamepad2,
  Home,
  Minus,
  MoreHorizontal,
  Play,
  Plus,
  RotateCcw,
  Star,
  Trophy,
  UtensilsCrossed,
  Wallet,
  XCircle,
  Zap,
} from 'lucide-react';
import { gamesApi, getErrorMessage, getUserId } from '../lib/api';
import { formatCurrency, formatDuration, formatPercent } from '../lib/format';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Page,
  PageHeader,
  ProgressBar,
  ScoreRing,
  Skeleton,
} from '../components/ui';

const CATEGORY_ICONS = {
  home: Home,
  restaurant: UtensilsCrossed,
  car: Car,
  flash: Zap,
  wallet: Wallet,
  'game-controller': Gamepad2,
  'ellipsis-horizontal': MoreHorizontal,
};

const FEEDBACK_STYLES = {
  success: {
    className: 'bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
    iconClass: 'text-emerald-500',
  },
  warning: {
    className: 'bg-amber-50 text-amber-800',
    icon: AlertTriangle,
    iconClass: 'text-amber-500',
  },
  tip: { className: 'bg-blue-50 text-blue-800', icon: Star, iconClass: 'text-blue-500' },
};

const MAX_SLIDER = 60;

const BudgetBlitz = () => {
  const userId = useMemo(() => getUserId(), []);
  const [phase, setPhase] = useState('menu'); // menu | playing | results
  const [scenarios, setScenarios] = useState([]);
  const [selectedScenario, setSelectedScenario] = useState('');
  const [session, setSession] = useState(null); // { gameId, scenario, timeLimit }
  const [allocations, setAllocations] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [bestScore, setBestScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submitRef = useRef(() => {});
  const submittingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [stats, scenarioData] = await Promise.all([
          gamesApi.stats(userId).catch(() => null),
          gamesApi.blitzScenarios(),
        ]);
        if (cancelled) return;
        setBestScore(stats?.budgetBlitzHighScore || 0);
        setScenarios(scenarioData.scenarios || []);
        setSelectedScenario(scenarioData.scenarios?.[0]?.id || '');
      } catch (error) {
        // The start button surfaces connection errors; the menu shows an empty state.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const startRound = useCallback(async (scenarioId) => {
    setStarting(true);
    try {
      const data = await gamesApi.startBlitz(scenarioId);
      setSession(data);
      setAllocations(
        Object.fromEntries(data.scenario.categories.map((category) => [category.id, 0])),
      );
      setTimeLeft(data.timeLimit);
      setResult(null);
      submittingRef.current = false;
      setPhase('playing');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not start the round. Please try again.'));
    } finally {
      setStarting(false);
    }
  }, []);

  const submitRound = useCallback(async () => {
    if (!session || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const data = await gamesApi.submitBlitz({ gameId: session.gameId, allocation: allocations });
      setResult(data);
      setBestScore(data.bestScore || 0);
      setPhase('results');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not submit your round.'));
      setPhase('menu');
    } finally {
      setSubmitting(false);
    }
  }, [session, allocations]);

  submitRef.current = submitRound;

  // Countdown. Uses a ref for submit so changing allocations never resets the timer.
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    if (timeLeft <= 0) {
      submitRef.current();
      return undefined;
    }
    const timer = window.setTimeout(() => setTimeLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, timeLeft]);

  const totalAllocated = useMemo(
    () => Object.values(allocations).reduce((sum, value) => sum + (Number(value) || 0), 0),
    [allocations],
  );

  const updateAllocation = (categoryId, value) => {
    setAllocations((previous) => ({
      ...previous,
      [categoryId]: Math.max(0, Math.min(MAX_SLIDER, Math.round(Number(value) || 0))),
    }));
  };

  const resetAllocations = () => {
    if (!session) return;
    setAllocations(
      Object.fromEntries(session.scenario.categories.map((category) => [category.id, 0])),
    );
  };

  const scenario = session?.scenario;

  /* ------------------------------ Menu ------------------------------ */

  const renderMenu = () => (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-6 bg-gradient-to-br from-amber-500 to-orange-600 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20">
              <Zap className="h-8 w-8" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">Budget Blitz</h2>
              <p className="mt-1 max-w-xl text-sm text-amber-50 sm:text-base">
                You get a monthly income and three minutes. Allocate every percent across seven
                categories to build a healthy, balanced budget.
              </p>
            </div>
          </div>
          <div className="rounded-2xl bg-white/15 px-5 py-3 text-center">
            <p className="text-xs font-medium uppercase tracking-wide text-amber-100">Your best</p>
            <p className="tabular text-2xl font-bold">
              {bestScore ? formatPercent(bestScore) : '—'}
            </p>
          </div>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-3 sm:p-8">
          {[
            {
              title: '1. Pick a scenario',
              text: 'Each scenario has a different income and spending profile.',
            },
            {
              title: '2. Allocate 100%',
              text: 'Use the slider or +/- buttons. Staying inside each healthy range earns more.',
            },
            {
              title: '3. Get feedback',
              text: 'See your score, category breakdown and tips to improve.',
            },
          ].map((step) => (
            <div key={step.title} className="rounded-2xl bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">{step.title}</p>
              <p className="mt-1 text-sm text-slate-600">{step.text}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">Choose your scenario</h2>
        <p className="mt-1 text-sm text-slate-500">
          The recommended split differs by income level and life stage.
        </p>

        {loading ? (
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-36" />
            ))}
          </div>
        ) : (
          <>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {scenarios.map((item) => {
                const selected = selectedScenario === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedScenario(item.id)}
                    aria-pressed={selected}
                    className={`rounded-2xl border p-4 text-left transition ${
                      selected
                        ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-400/40'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">{item.name}</span>
                      {selected && (
                        <CheckCircle2 className="h-5 w-5 text-amber-700" aria-hidden="true" />
                      )}
                    </div>
                    <p className="tabular mt-1 text-sm font-medium text-amber-700">
                      {formatCurrency(item.monthlyIncome)} / month
                    </p>
                    <p className="mt-2 text-sm text-slate-600">{item.description}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                A round takes about three minutes. You can finish early at any time.
              </p>
              <Button
                size="lg"
                loading={starting}
                disabled={!selectedScenario}
                onClick={() => startRound(selectedScenario)}
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Start round
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );

  /* ---------------------------- Playing ---------------------------- */

  const renderPlaying = () => {
    if (!scenario) return null;
    const over = totalAllocated > 100;
    const lowTime = timeLeft <= 30;

    return (
      <div className="space-y-5">
        <Card className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPhase('menu')}
              className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Leave round and return to scenarios"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-semibold text-slate-900">{scenario.name}</p>
              <p className="tabular text-xs text-slate-500">
                {formatCurrency(scenario.monthlyIncome)} monthly income
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2 font-mono text-lg font-bold tabular ${
                lowTime ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-900'
              }`}
              role="timer"
              aria-label={`${timeLeft} seconds remaining`}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              {formatDuration(timeLeft)}
            </div>
            <Button onClick={submitRound} loading={submitting} disabled={timeLeft <= 0}>
              Finish round
            </Button>
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-700">
              Allocated <span className="tabular font-bold text-slate-900">{totalAllocated}%</span>{' '}
              of 100%
            </p>
            <div className="flex items-center gap-3">
              {over && <Badge tone="rose">Over by {totalAllocated - 100}%</Badge>}
              {!over && totalAllocated < 100 && (
                <Badge tone="amber">{100 - totalAllocated}% unassigned</Badge>
              )}
              {totalAllocated === 100 && <Badge tone="green">Fully allocated</Badge>}
              <button
                type="button"
                onClick={resetAllocations}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>
          <ProgressBar
            value={Math.min(totalAllocated, 100)}
            tone={over ? 'rose' : 'green'}
            className="mt-3"
            size="lg"
            label="Income allocated"
          />
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          {scenario.categories.map((category) => {
            const Icon = CATEGORY_ICONS[category.icon] || Wallet;
            const value = allocations[category.id] || 0;
            const inRange = value >= category.min && value <= category.max;
            const status = inRange
              ? 'In range'
              : value < category.min
                ? 'Below range'
                : 'Above range';
            const statusTone = inRange ? 'green' : value < category.min ? 'slate' : 'amber';
            return (
              <Card key={category.id} className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{category.name}</p>
                      <p className="text-xs text-slate-500">
                        Healthy range {category.min}%–{category.max}% · ideal {category.recommended}
                        %
                      </p>
                    </div>
                  </div>
                  <Badge tone={statusTone}>{status}</Badge>
                </div>

                <div className="mt-4 flex items-end justify-between">
                  <p className="tabular text-3xl font-bold text-slate-900">{value}%</p>
                  <p className="tabular text-sm font-medium text-slate-500">
                    {formatCurrency((value / 100) * scenario.monthlyIncome)} / mo
                  </p>
                </div>

                <div className="mt-3">
                  <label htmlFor={`alloc-${category.id}`} className="sr-only">
                    {category.name} allocation percentage
                  </label>
                  <input
                    id={`alloc-${category.id}`}
                    type="range"
                    min="0"
                    max={MAX_SLIDER}
                    step="1"
                    value={value}
                    onChange={(event) => updateAllocation(category.id, event.target.value)}
                    className="h-2 w-full cursor-pointer accent-amber-500"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                    <span>0%</span>
                    <span>{MAX_SLIDER}%</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => updateAllocation(category.id, value - 1)}
                    disabled={value <= 0}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                    aria-label={`Decrease ${category.name} allocation by 1 percent`}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateAllocation(category.id, category.recommended)}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-amber-700 transition hover:bg-amber-50"
                    >
                      Use ideal ({category.recommended}%)
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateAllocation(category.id, value + 1)}
                    disabled={value >= MAX_SLIDER}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                    aria-label={`Increase ${category.name} allocation by 1 percent`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  };

  /* ---------------------------- Results ---------------------------- */

  const renderResults = () => {
    if (!result) return null;
    return (
      <div className="space-y-6">
        <Card className="p-6 text-center sm:p-8">
          <p className="eyebrow">Round complete</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            {result.scenario.name} · {formatCurrency(result.scenario.monthlyIncome)} / month
          </h2>
          <div className="mt-6 flex flex-col items-center justify-center gap-6 sm:flex-row sm:gap-12">
            <ScoreRing value={result.score} size={168} stroke={14} sublabel="out of 100" />
            <div className="text-left">
              <Badge tone={result.score >= 80 ? 'green' : result.score >= 60 ? 'amber' : 'rose'}>
                {result.rank}
              </Badge>
              <p className="mt-2 text-sm text-slate-600">
                You allocated{' '}
                <span className="tabular font-semibold text-slate-900">
                  {result.totalAllocated}%
                </span>{' '}
                of income.
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Personal best:{' '}
                <span className="tabular font-semibold text-slate-900">
                  {formatPercent(result.bestScore)}
                </span>
              </p>
              {result.achievements?.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {result.achievements.map((achievement) => (
                    <li
                      key={achievement.id}
                      className="flex items-center gap-2 text-sm text-amber-700"
                    >
                      <Trophy className="h-4 w-4" aria-hidden="true" />
                      <span className="font-semibold">{achievement.name}</span>
                      <span className="text-amber-700">unlocked</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <h3 className="text-lg font-semibold text-slate-900">Category breakdown</h3>
            <ul className="mt-4 space-y-3">
              {result.breakdown.map((item) => (
                <li key={item.category} className="flex items-center gap-3">
                  {item.inRange ? (
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-emerald-500"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">{item.label}</span>
                      <span className="tabular text-sm text-slate-600">
                        {item.allocated}%{' '}
                        <span className="text-slate-500">/ ideal {item.recommended}%</span>
                      </span>
                    </div>
                    <ProgressBar
                      value={item.points}
                      tone={item.inRange ? 'green' : 'rose'}
                      size="sm"
                      className="mt-1.5"
                      label={`${item.label} points`}
                    />
                  </div>
                  <span className="tabular w-10 text-right text-sm font-semibold text-slate-700">
                    {item.points}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5 sm:p-6">
            <h3 className="text-lg font-semibold text-slate-900">Coach feedback</h3>
            <div className="mt-4 space-y-3">
              {result.feedback.map((item, index) => {
                const style = FEEDBACK_STYLES[item.type] || FEEDBACK_STYLES.tip;
                const Icon = style.icon;
                return (
                  <div
                    key={index}
                    className={`flex items-start gap-3 rounded-xl px-3.5 py-3 text-sm ${style.className}`}
                  >
                    <Icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconClass}`}
                      aria-hidden="true"
                    />
                    <span>{item.message}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              <p className="font-medium text-slate-900">How scoring works</p>
              <p className="mt-1">
                Each category earns up to 100 points when it sits inside its healthy range, peaking
                at the ideal share. That average is scaled by how close you get to allocating
                exactly 100% of income.
              </p>
            </div>
          </Card>
        </div>

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Button size="lg" loading={starting} onClick={() => startRound(scenario.id)}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Play again
          </Button>
          <Link to="/games" className="inline-flex">
            <Button variant="secondary" size="lg" className="w-full sm:w-auto">
              Back to games
            </Button>
          </Link>
        </div>
      </div>
    );
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Learning game"
        title="Budget Blitz"
        description="Allocate a monthly income across seven categories before the clock runs out."
        actions={
          <Link to="/games" className="inline-flex">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              All games
            </Button>
          </Link>
        }
      />

      {phase === 'menu' && renderMenu()}
      {phase === 'playing' && renderPlaying()}
      {phase === 'results' && renderResults()}

      {phase === 'menu' && !loading && scenarios.length === 0 && (
        <Card className="mt-6">
          <EmptyState
            icon={AlertTriangle}
            title="The game server is not responding"
            description="Start the API server on port 5001 and reload this page to play."
          />
        </Card>
      )}
    </Page>
  );
};

export default BudgetBlitz;
