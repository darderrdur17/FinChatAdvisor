import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { gamesApi, getErrorMessage, getUserId } from '../lib/api';
import { formatPercent } from '../lib/format';
import { DIFFICULTY_META, QUIZ_CATEGORY_LABELS } from '../lib/constants';
import {
  Badge,
  Button,
  Card,
  Page,
  PageHeader,
  ProgressBar,
  ScoreRing,
  Skeleton,
} from '../components/ui';

const LETTERS = ['A', 'B', 'C', 'D'];
const QUIZ_CATEGORIES = Object.keys(QUIZ_CATEGORY_LABELS);

const QuizQuest = () => {
  const userId = useMemo(() => getUserId(), []);
  const [phase, setPhase] = useState('menu'); // menu | loading | playing | results
  const [difficulty, setDifficulty] = useState('beginner');
  const [category, setCategory] = useState('general');
  const [quiz, setQuiz] = useState(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [result, setResult] = useState(null);
  const [bestScore, setBestScore] = useState(0);
  const [error, setError] = useState(null);

  const questionStartRef = useRef(Date.now());
  const submittingRef = useRef(false);
  const answerRef = useRef(() => {});

  useEffect(() => {
    let cancelled = false;
    gamesApi
      .stats(userId)
      .then((stats) => {
        if (!cancelled) setBestScore(stats.quizBestScore || 0);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const startQuiz = async () => {
    setPhase('loading');
    setError(null);
    try {
      const data = await gamesApi.quizQuestions({ difficulty, category, count: 5 });
      if (!data.questions || data.questions.length === 0) {
        throw new Error('No questions available for this selection.');
      }
      setQuiz(data);
      setIndex(0);
      setAnswers([]);
      setSelected(null);
      setResult(null);
      setTimeLeft(Math.round(data.timePerQuestion / 1000));
      questionStartRef.current = Date.now();
      submittingRef.current = false;
      setPhase('playing');
    } catch (err) {
      const message = getErrorMessage(err, 'Could not start the quiz.');
      setError(message);
      toast.error(message);
      setPhase('menu');
    }
  };

  const finishQuiz = async (finalAnswers) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPhase('loading');
    try {
      const data = await gamesApi.submitQuiz({ answers: finalAnswers, difficulty });
      setResult(data);
      setBestScore(data.bestScore || 0);
      setPhase('results');
    } catch (err) {
      const message = getErrorMessage(err, 'Could not submit your answers.');
      setError(message);
      toast.error(message);
      setPhase('menu');
    }
  };

  const answerCurrent = (choice) => {
    if (!quiz || phase !== 'playing') return;
    const question = quiz.questions[index];
    if (!question) return;
    const timeTaken = Date.now() - questionStartRef.current;
    const nextAnswers = [
      ...answers,
      { questionId: question.id, answer: String(choice ?? -1), timeTaken },
    ];
    setAnswers(nextAnswers);

    if (index + 1 < quiz.questions.length) {
      setIndex(index + 1);
      setSelected(null);
      setTimeLeft(Math.round(quiz.timePerQuestion / 1000));
      questionStartRef.current = Date.now();
    } else {
      finishQuiz(nextAnswers);
    }
  };

  answerRef.current = answerCurrent;

  // Per-question countdown. A ref keeps the latest state out of the timer effect.
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    if (timeLeft <= 0) {
      answerRef.current(null);
      return undefined;
    }
    const timer = window.setTimeout(() => setTimeLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, timeLeft]);

  const question = quiz?.questions?.[index];
  const totalQuestions = quiz?.questions?.length || 0;
  const totalSeconds = quiz ? Math.round(quiz.timePerQuestion / 1000) : 30;
  const lowTime = timeLeft <= 10;

  /* ------------------------------ Menu ------------------------------ */

  const renderMenu = () => (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-6 bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20">
              <Brain className="h-8 w-8" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">Quiz Quest</h2>
              <p className="mt-1 max-w-xl text-sm text-emerald-50 sm:text-base">
                Five questions, thirty seconds each. Pick a level and a topic, then learn from the
                explanation for every answer.
              </p>
            </div>
          </div>
          <div className="rounded-2xl bg-white/15 px-5 py-3 text-center">
            <p className="text-xs font-medium uppercase tracking-wide text-emerald-100">
              Your best
            </p>
            <p className="tabular text-2xl font-bold">
              {bestScore ? formatPercent(bestScore) : '—'}
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">Difficulty</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {Object.entries(DIFFICULTY_META).map(([key, meta]) => {
            const active = difficulty === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setDifficulty(key)}
                aria-pressed={active}
                className={`rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-400/40'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{meta.label}</span>
                  {active && (
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                  )}
                </div>
                <p className="mt-1.5 text-sm text-slate-600">{meta.description}</p>
              </button>
            );
          })}
        </div>

        <h2 className="mt-8 text-lg font-semibold text-slate-900">Topic</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {QUIZ_CATEGORIES.map((key) => {
            const active = category === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                aria-pressed={active}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700'
                }`}
              >
                {QUIZ_CATEGORY_LABELS[key]}
              </button>
            );
          })}
        </div>

        {error && (
          <p
            className="mt-5 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            role="alert"
          >
            {error}
          </p>
        )}

        <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Questions are graded on the server. Correct answers are revealed with explanations at
            the end.
          </p>
          <Button size="lg" loading={phase === 'loading'} onClick={startQuiz}>
            <Play className="h-4 w-4" aria-hidden="true" />
            Start quiz
          </Button>
        </div>
      </Card>
    </div>
  );

  /* ---------------------------- Playing ---------------------------- */

  const renderPlaying = () => {
    if (!question) return null;
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="tabular text-sm font-semibold text-slate-900">
                Question {index + 1} of {totalQuestions}
              </span>
              <Badge tone="green">
                {DIFFICULTY_META[question.difficulty]?.label || question.difficulty}
              </Badge>
              <Badge tone="slate">
                {QUIZ_CATEGORY_LABELS[question.category] || question.category}
              </Badge>
            </div>
            <span
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-sm font-bold tabular ${
                lowTime ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700'
              }`}
              role="timer"
              aria-label={`${timeLeft} seconds remaining`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {timeLeft}s
            </span>
          </div>
          <ProgressBar
            value={(timeLeft / totalSeconds) * 100}
            tone={lowTime ? 'rose' : 'green'}
            size="sm"
            className="mt-3"
            label="Time remaining for this question"
          />
        </Card>

        <Card className="p-5 sm:p-7">
          <div role="radiogroup" aria-labelledby="quiz-question">
            <h2 id="quiz-question" className="text-xl font-semibold leading-snug text-slate-900">
              {question.question}
            </h2>
            <div className="mt-6 space-y-3">
              {question.options.map((option, optionIndex) => {
                const active = selected === optionIndex;
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelected(optionIndex)}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left text-sm transition sm:text-base ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/30'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                        active ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                      aria-hidden="true"
                    >
                      {LETTERS[optionIndex]}
                    </span>
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-7 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              No answer is scored as incorrect. Pick the best option you can.
            </p>
            <Button size="lg" disabled={selected === null} onClick={() => answerCurrent(selected)}>
              {index + 1 === totalQuestions ? 'Finish quiz' : 'Next question'}
            </Button>
          </div>
        </Card>
      </div>
    );
  };

  /* ---------------------------- Results ---------------------------- */

  const renderResults = () => {
    if (!result) return null;
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Card className="p-6 text-center sm:p-8">
          <p className="eyebrow">Quiz complete</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            {DIFFICULTY_META[difficulty]?.label} · {QUIZ_CATEGORY_LABELS[category]}
          </h2>
          <div className="mt-6 flex flex-col items-center justify-center gap-6 sm:flex-row sm:gap-12">
            <ScoreRing value={result.score} size={168} stroke={14} sublabel="out of 100" />
            <div className="text-left">
              <Badge tone={result.score >= 80 ? 'green' : result.score >= 60 ? 'amber' : 'rose'}>
                {result.rank}
              </Badge>
              <p className="mt-2 text-sm text-slate-600">
                <span className="tabular font-semibold text-slate-900">{result.correct}</span> of{' '}
                <span className="tabular font-semibold text-slate-900">{result.total}</span> answers
                correct.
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

        <div className="space-y-4">
          {result.results.map((item, itemIndex) => (
            <Card key={item.questionId} className="p-5 sm:p-6">
              <div className="flex items-start gap-3">
                {item.correct ? (
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">
                    {itemIndex + 1}. {item.question}
                  </p>
                  <div className="mt-3 space-y-1.5 text-sm">
                    <p className={item.correct ? 'text-emerald-700' : 'text-rose-700'}>
                      <span className="font-medium">Your answer:</span>{' '}
                      {item.selectedAnswer === null || item.selectedAnswer < 0
                        ? 'No answer'
                        : item.options[item.selectedAnswer]}
                    </p>
                    {!item.correct && (
                      <p className="text-emerald-700">
                        <span className="font-medium">Correct answer:</span>{' '}
                        {item.options[item.correctAnswer]}
                      </p>
                    )}
                  </div>
                  <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600">
                    {item.explanation}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Button size="lg" loading={phase === 'loading'} onClick={startQuiz}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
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
        title="Quiz Quest"
        description="Five quick questions with instant feedback and explanations for every answer."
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
      {phase === 'loading' && (
        <div className="mx-auto max-w-3xl space-y-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-72" />
        </div>
      )}
      {phase === 'playing' && renderPlaying()}
      {phase === 'results' && renderResults()}
    </Page>
  );
};

export default QuizQuest;
