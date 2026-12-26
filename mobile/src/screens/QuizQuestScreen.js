import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { gamesApi, getErrorMessage } from '../lib/api';
import {
  colors,
  Card,
  Pill,
  ProgressBar,
  PrimaryButton,
  ErrorBanner,
  SectionTitle,
  styles as ui,
} from '../components/ui';

const DIFFICULTY_LABELS = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};
const CATEGORY_LABELS = {
  general: 'General',
  budgeting: 'Budgeting',
  savings: 'Savings',
  investing: 'Investing',
  credit: 'Credit',
};

const QuizQuestScreen = () => {
  const [phase, setPhase] = useState('setup'); // setup | playing | results
  const [difficulty, setDifficulty] = useState('beginner');
  const [category, setCategory] = useState('general');
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const questionStartedAt = useRef(Date.now());
  const submittingRef = useRef(false);

  const submitQuiz = useCallback(
    async (finalAnswers) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setBusy(true);
      setError(null);
      try {
        const { data } = await gamesApi.submitQuiz(finalAnswers, difficulty);
        setResult(data);
        setPhase('results');
      } catch (err) {
        setError(getErrorMessage(err, 'Could not grade your quiz.'));
        submittingRef.current = false;
      } finally {
        setBusy(false);
      }
    },
    [difficulty],
  );

  const advance = useCallback(
    (choiceIndex) => {
      const question = questions[index];
      if (!question) return;
      const timeTaken = Math.min(30000, Math.max(0, Date.now() - questionStartedAt.current));
      const nextAnswers = [
        ...answers.filter((a) => a.questionId !== question.id),
        { questionId: question.id, answer: choiceIndex, timeTaken },
      ];
      setAnswers(nextAnswers);
      setSelected(choiceIndex);

      setTimeout(() => {
        if (index + 1 < questions.length) {
          setIndex(index + 1);
          setSelected(null);
          setSecondsLeft(30);
          questionStartedAt.current = Date.now();
        } else {
          submitQuiz(nextAnswers);
        }
      }, 280);
    },
    [questions, index, answers, submitQuiz],
  );

  const startQuiz = async () => {
    setBusy(true);
    setError(null);
    try {
      const { data } = await gamesApi.quizQuestions({ difficulty, category, count: 5 });
      setQuestions(data.questions || []);
      setIndex(0);
      setSelected(null);
      setAnswers([]);
      setResult(null);
      setSecondsLeft(Math.round((data.timePerQuestion || 30000) / 1000));
      submittingRef.current = false;
      questionStartedAt.current = Date.now();
      setPhase('playing');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load quiz questions.'));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (phase !== 'playing' || questions.length === 0 || selected !== null) return undefined;
    if (secondsLeft <= 0) {
      advance(null);
      return undefined;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, questions.length, secondsLeft, selected, advance]);

  const renderSetup = () => (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LinearGradient colors={['#10B981', '#059669']} style={styles.hero}>
        <Ionicons name="help-circle" size={48} color="#FFFFFF" />
        <Text style={styles.heroTitle}>Quiz Quest</Text>
        <Text style={styles.heroSubtitle}>
          Five questions, 30 seconds each. Answers are graded on the server with explanations at the
          end.
        </Text>
      </LinearGradient>

      <SectionTitle>Difficulty</SectionTitle>
      <View style={styles.chipRow}>
        {Object.entries(DIFFICULTY_LABELS).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            onPress={() => setDifficulty(key)}
            style={[styles.chip, difficulty === key && styles.chipActive]}
          >
            <Text style={[styles.chipText, difficulty === key && styles.chipTextActive]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <SectionTitle>Topic</SectionTitle>
      <View style={styles.chipRow}>
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            onPress={() => setCategory(key)}
            style={[styles.chip, category === key && styles.chipActive]}
          >
            <Text style={[styles.chipText, category === key && styles.chipTextActive]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <PrimaryButton
        title="Start quiz"
        icon="play"
        loading={busy}
        onPress={startQuiz}
        style={{ marginTop: 12 }}
      />
    </ScrollView>
  );

  const renderPlaying = () => {
    const question = questions[index];
    if (!question) return null;
    return (
      <View style={styles.container}>
        <View style={styles.progressWrap}>
          <View style={styles.rowBetween}>
            <Text style={styles.questionCounter}>
              Question {index + 1} of {questions.length}
            </Text>
            <Text style={[styles.countdown, secondsLeft <= 10 && styles.countdownUrgent]}>
              {secondsLeft}s
            </Text>
          </View>
          <ProgressBar value={((index + (selected !== null ? 1 : 0)) / questions.length) * 100} />
        </View>

        <ScrollView style={styles.quizBody} contentContainerStyle={styles.quizContent}>
          <Pill label={DIFFICULTY_LABELS[difficulty] || difficulty} tone="primary" />
          <Text style={styles.questionText}>{question.question}</Text>
          {question.options.map((option, optionIndex) => {
            const isSelected = selected === optionIndex;
            return (
              <TouchableOpacity
                key={`${question.id}-${optionIndex}`}
                disabled={selected !== null}
                accessibilityRole="button"
                onPress={() => advance(optionIndex)}
                style={[styles.option, isSelected && styles.optionSelected]}
              >
                <Text style={styles.optionLetter}>{String.fromCharCode(65 + optionIndex)}</Text>
                <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                  {option}
                </Text>
              </TouchableOpacity>
            );
          })}
          {selected === null ? (
            <Text style={styles.skipHint}>
              No answer? The quiz moves on automatically when time runs out.
            </Text>
          ) : (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 12 }} />
          )}
        </ScrollView>
      </View>
    );
  };

  const renderResults = () => {
    if (!result) return null;
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <LinearGradient colors={['#10B981', '#059669']} style={styles.resultHero}>
          <Text style={styles.resultLabel}>
            {result.correct} / {result.total} correct
          </Text>
          <Text style={styles.resultScore}>{result.score}%</Text>
          <Text style={styles.resultRank}>{result.rank}</Text>
          <Text style={styles.resultSub}>Best score: {result.bestScore}%</Text>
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

        <SectionTitle>Review</SectionTitle>
        {(result.results || []).map((item, i) => (
          <Card key={item.questionId || i}>
            <View style={styles.rowBetween}>
              <Ionicons
                name={item.correct ? 'checkmark-circle' : 'close-circle'}
                size={18}
                color={item.correct ? colors.success : colors.danger}
              />
              <Pill
                label={item.correct ? 'Correct' : 'Review'}
                tone={item.correct ? 'success' : 'danger'}
              />
            </View>
            <Text style={styles.reviewQuestion}>{item.question}</Text>
            {!item.correct && item.selectedAnswer !== null && item.selectedAnswer !== undefined ? (
              <Text style={styles.reviewAnswer}>
                Your answer: {item.options[item.selectedAnswer] || 'None'}
              </Text>
            ) : null}
            <Text style={styles.reviewCorrect}>
              Correct answer: {item.options[item.correctAnswer]}
            </Text>
            <Text style={styles.reviewExplanation}>{item.explanation}</Text>
          </Card>
        ))}

        <PrimaryButton title="Play again" icon="refresh" onPress={startQuiz} />
        <PrimaryButton
          title="Change settings"
          variant="secondary"
          onPress={() => setPhase('setup')}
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
          onRetry={() => (phase === 'playing' ? submitQuiz(answers) : startQuiz())}
        />
      ) : null}
      {phase === 'setup' && renderSetup()}
      {phase === 'playing' && renderPlaying()}
      {phase === 'results' && renderResults()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32 },
  hero: { borderRadius: 18, padding: 26, alignItems: 'center', marginBottom: 18 },
  heroTitle: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', marginTop: 10 },
  heroSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.92)',
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 8,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: '#93C5FD' },
  chipText: { fontSize: 13, color: colors.slate, fontWeight: '600' },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  progressWrap: {
    backgroundColor: colors.surface,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  questionCounter: { fontSize: 13, fontWeight: '700', color: colors.slate },
  countdown: { fontSize: 16, fontWeight: '800', color: colors.success },
  countdownUrgent: { color: colors.danger },
  quizBody: { flex: 1 },
  quizContent: { padding: 16 },
  questionText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
    lineHeight: 26,
    marginVertical: 14,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  optionLetter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    textAlign: 'center',
    lineHeight: 28,
    fontWeight: '800',
    color: colors.slate,
    overflow: 'hidden',
  },
  optionText: { flex: 1, fontSize: 14, color: colors.ink, lineHeight: 20 },
  optionTextSelected: { color: colors.primary, fontWeight: '700' },
  skipHint: { fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: 8 },
  resultHero: { borderRadius: 18, padding: 28, alignItems: 'center', marginBottom: 16 },
  resultLabel: { fontSize: 13, color: 'rgba(255,255,255,0.85)' },
  resultScore: { fontSize: 52, fontWeight: '800', color: '#FFFFFF', marginVertical: 6 },
  resultRank: { fontSize: 15, fontWeight: '700', color: '#D1FAE5' },
  resultSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 8 },
  achievementTitle: { fontSize: 14, fontWeight: '800', color: '#92400E' },
  achievementText: { fontSize: 12, color: '#92400E', marginTop: 4 },
  reviewQuestion: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    lineHeight: 20,
    marginTop: 10,
  },
  reviewAnswer: { fontSize: 12, color: colors.danger, marginTop: 8 },
  reviewCorrect: { fontSize: 12, color: colors.success, fontWeight: '700', marginTop: 4 },
  reviewExplanation: { fontSize: 12, color: colors.slate, lineHeight: 18, marginTop: 8 },
});

export default QuizQuestScreen;
