import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Gamepad2,
  GraduationCap,
  Layers,
  Lock,
  Play,
  Star,
  Target,
  Trophy,
  Wallet,
  Zap,
} from 'lucide-react';
import { gamesApi, getDisplayName, getErrorMessage, getUserId } from '../lib/api';
import { formatPercent, timeAgo } from '../lib/format';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Page,
  PageHeader,
  Skeleton,
  StatCard,
} from '../components/ui';

const GAME_CARDS = [
  {
    id: 'budget-blitz',
    title: 'Budget Blitz',
    description:
      'Get a monthly income and three minutes to allocate it. Balance needs, wants and savings across seven categories to earn the highest score.',
    icon: Zap,
    gradient: 'from-amber-500 to-orange-600',
    to: '/games/budget-blitz',
    cta: 'Play Budget Blitz',
    meta: [
      { icon: Clock, label: '3 minutes' },
      { icon: Layers, label: '7 categories' },
      { icon: Target, label: '3 scenarios' },
    ],
    highlights: [
      'Real-world income scenarios',
      'Instant score breakdown',
      'Coaching feedback after each round',
    ],
  },
  {
    id: 'quiz-quest',
    title: 'Quiz Quest',
    description:
      'Answer five questions on budgeting, saving, investing or credit. Every answer comes with a short explanation so you learn as you go.',
    icon: Brain,
    gradient: 'from-emerald-500 to-teal-600',
    to: '/games/quiz-quest',
    cta: 'Play Quiz Quest',
    meta: [
      { icon: Clock, label: '5 questions' },
      { icon: Layers, label: '3 difficulties' },
      { icon: Target, label: '4 topics' },
    ],
    highlights: [
      'Beginner to advanced levels',
      '30 seconds per question',
      'Explanations for every answer',
    ],
  },
];

const ACHIEVEMENT_ICONS = {
  trophy: Trophy,
  wallet: Wallet,
  school: GraduationCap,
  'game-controller': Gamepad2,
  star: Star,
};

const GAME_LABELS = {
  'budget-blitz': 'Budget Blitz',
  'quiz-quest': 'Quiz Quest',
};

const Games = () => {
  const userId = useMemo(() => getUserId(), []);
  const [stats, setStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const [nextStats, board] = await Promise.all([
        gamesApi.stats(userId),
        gamesApi.leaderboard({ limit: 8 }),
      ]);
      setStats(nextStats);
      setLeaderboard(board.leaderboard || []);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load game data.'));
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

  const displayName = getDisplayName();
  const achievements = stats?.achievements || [];
  const unlockedCount = achievements.filter((achievement) => achievement.unlocked).length;

  return (
    <Page>
      <PageHeader
        eyebrow="Learning games"
        title="Learn finance through play"
        description="Practise money decisions in a safe environment. Every round is scored instantly with feedback you can apply to your own budget."
      />

      {error && (
        <div
          className="mb-6 flex flex-col gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <Button variant="secondary" size="sm" onClick={load}>
            Retry
          </Button>
        </div>
      )}

      {/* Stats */}
      <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {loading ? (
          [0, 1, 2, 3].map((index) => <Skeleton key={index} className="h-24" />)
        ) : (
          <>
            <StatCard
              label="Games played"
              value={stats?.totalGamesPlayed ?? 0}
              icon={Gamepad2}
              tone="blue"
            />
            <StatCard
              label="Budget Blitz best"
              value={stats?.budgetBlitzHighScore ? formatPercent(stats.budgetBlitzHighScore) : '—'}
              hint="out of 100"
              icon={Zap}
              tone="amber"
            />
            <StatCard
              label="Quiz Quest best"
              value={stats?.quizBestScore ? formatPercent(stats.quizBestScore) : '—'}
              hint="out of 100"
              icon={Brain}
              tone="green"
            />
            <StatCard
              label="Quiz level"
              value={`Level ${stats?.quizQuestLevel ?? 1}`}
              hint="Grows with your best score"
              icon={Star}
              tone="violet"
            />
          </>
        )}
      </div>

      {/* Game cards */}
      <div className="mb-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {GAME_CARDS.map((game) => (
          <Card key={game.id} className="flex flex-col overflow-hidden">
            <div
              className={`relative flex h-32 items-center justify-between bg-gradient-to-br ${game.gradient} px-6`}
            >
              <div>
                <h2 className="text-2xl font-bold text-white">{game.title}</h2>
                <div className="mt-2 flex flex-wrap gap-3 text-xs font-medium text-white/90">
                  {game.meta.map((item) => (
                    <span key={item.label} className="flex items-center gap-1">
                      <item.icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>
              <game.icon className="h-16 w-16 text-white/90" aria-hidden="true" />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <p className="text-sm leading-relaxed text-slate-600">{game.description}</p>
              <ul className="mt-4 space-y-2">
                {game.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-center gap-2 text-sm text-slate-700">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-500"
                      aria-hidden="true"
                    />
                    {highlight}
                  </li>
                ))}
              </ul>
              <Link to={game.to} className="mt-6 inline-flex">
                <Button className="w-full">
                  <Play className="h-4 w-4" aria-hidden="true" />
                  {game.cta}
                </Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Achievements */}
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
              Achievements
            </h2>
            {!loading && (
              <Badge tone="amber">
                {unlockedCount} of {achievements.length} unlocked
              </Badge>
            )}
          </div>
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((index) => (
                <Skeleton key={index} className="h-16" />
              ))}
            </div>
          ) : (
            <ul className="space-y-2.5">
              {achievements.map((achievement) => {
                const Icon = ACHIEVEMENT_ICONS[achievement.icon] || Star;
                return (
                  <li
                    key={achievement.id}
                    className={`flex items-center gap-3 rounded-xl p-3 ${
                      achievement.unlocked ? 'bg-amber-50' : 'bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        achievement.unlocked
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {achievement.unlocked ? (
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Lock className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold ${achievement.unlocked ? 'text-slate-900' : 'text-slate-500'}`}
                      >
                        {achievement.name}
                      </p>
                      <p className="text-xs text-slate-500">{achievement.description}</p>
                    </div>
                    {achievement.unlocked && <span className="sr-only">Unlocked</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Leaderboard */}
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Target className="h-5 w-5 text-blue-500" aria-hidden="true" />
              Leaderboard
            </h2>
            <Badge tone="slate">Best score per player</Badge>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-14" />
              ))}
            </div>
          ) : leaderboard.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No scores yet"
              description="Play a round to put your name on the board."
              action={
                <Link to="/games/budget-blitz" className="inline-flex">
                  <Button>Play Budget Blitz</Button>
                </Link>
              }
            />
          ) : (
            <ol className="space-y-2">
              {leaderboard.map((entry, index) => {
                const isMe = entry.userId === displayName;
                return (
                  <li
                    key={`${entry.userId}-${entry.game}`}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${
                      isMe ? 'border border-blue-200 bg-blue-50' : 'bg-slate-50'
                    }`}
                  >
                    <span
                      className={`tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                        index === 0
                          ? 'bg-amber-400 text-white'
                          : index === 1
                            ? 'bg-slate-300 text-slate-800'
                            : index === 2
                              ? 'bg-orange-300 text-white'
                              : 'bg-white text-slate-600'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm font-semibold ${isMe ? 'text-blue-800' : 'text-slate-900'}`}
                      >
                        {entry.userId}
                        {isMe && (
                          <span className="ml-1.5 text-xs font-normal text-blue-600">(you)</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {GAME_LABELS[entry.game] || entry.game}
                      </p>
                    </div>
                    <span className="tabular text-sm font-bold text-slate-900">
                      {formatPercent(entry.score)}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          <p className="mt-4 text-center text-xs text-slate-500">
            Scores are stored by the demo API in memory and reset when the server restarts.
          </p>
        </Card>
      </div>

      {/* Recent activity */}
      {!loading && stats?.recentScores?.length > 0 && (
        <Card className="mt-6 p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Recent rounds</h2>
          <ul className="divide-y divide-slate-100">
            {stats.recentScores.map((score, index) => (
              <li
                key={`${score.timestamp}-${index}`}
                className="flex items-center gap-3 py-2.5 text-sm"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                  {score.game === 'budget-blitz' ? (
                    <Zap className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Brain className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                <span className="flex-1 font-medium text-slate-800">
                  {GAME_LABELS[score.game] || score.game}
                </span>
                <span className="text-xs text-slate-500">{timeAgo(score.timestamp)}</span>
                <span className="tabular w-12 text-right font-semibold text-slate-900">
                  {formatPercent(score.score)}
                </span>
                <Link
                  to={score.game === 'budget-blitz' ? '/games/budget-blitz' : '/games/quiz-quest'}
                  className="text-blue-600 hover:text-blue-700"
                  aria-label={`Play ${GAME_LABELS[score.game] || score.game} again`}
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Page>
  );
};

export default Games;
