import { Platform } from 'react-native';
import axios from 'axios';
import { getAuthToken, restoreAnonymousId } from './session';
import { endpoint } from './contract';

/**
 * Expo exposes EXPO_PUBLIC_* variables at build time. On a physical device,
 * point this at your computer's LAN address, e.g.
 * EXPO_PUBLIC_API_URL=http://192.168.1.10:5001/api
 *
 * Store builds must set this to the deployed API. If it is missing the app
 * falls back to a loopback address, which never resolves on a real device,
 * so we detect that case and surface it instead of failing silently.
 */
function defaultBaseUrl() {
  if (Platform.OS === 'android') return 'http://10.0.2.2:5001/api';
  return 'http://localhost:5001/api';
}

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || defaultBaseUrl()).replace(
  /\/+$/,
  '',
);

const IS_DEV_BUILD = typeof __DEV__ !== 'undefined' ? __DEV__ : true;
const LOOPBACK_HOST = /localhost|127\.0\.0\.1|10\.0\.2\.2|0\.0\.0\.0|example\.com/i;

/** False when a release build has no reachable API configured. */
export const API_CONFIGURED = IS_DEV_BUILD || !LOOPBACK_HOST.test(API_BASE_URL);

const displayName = 'Mobile Learner';
let anonymousUserId = null;
let identityPromise = null;

function generateAnonymousId() {
  return `mobile-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Load the persisted anonymous ID once and keep a synchronous cache for URL params. */
export function initIdentity() {
  if (!identityPromise) {
    identityPromise = restoreAnonymousId(generateAnonymousId()).then((id) => {
      anonymousUserId = id;
      return id;
    });
  }
  return identityPromise;
}

export function getUserId() {
  if (!anonymousUserId) anonymousUserId = generateAnonymousId();
  return anonymousUserId;
}

export function getDisplayName() {
  return displayName;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const [token] = await Promise.all([getAuthToken(), initIdentity()]);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    config.headers['x-user-id'] = getUserId();
    config.headers['x-user-name'] = encodeURIComponent(getDisplayName());
  }
  return config;
});

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.error) return error.response.data.error;
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ECONNABORTED')
    return 'The request timed out. Check your connection and try again.';
  if (error?.message && !error?.response) return `Cannot reach the API at ${API_BASE_URL}.`;
  return fallback;
}

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((res) => res.data),
  login: (payload) => api.post('/auth/login', payload).then((res) => res.data),
  me: () => api.get('/auth/me').then((res) => res.data),
  logout: () => api.post('/auth/logout').then((res) => res.data),
  deleteAccount: () => api.delete('/auth/account').then((res) => res.data),
};

export const chatApi = {
  send: (message, previousMessages = []) =>
    api.post('/chat', {
      message,
      context: {
        previousMessages: previousMessages
          .slice(-8)
          .map(({ role, content }) => ({ role, content })),
        userProfile: {},
      },
    }),
};

export const dashboardApi = {
  summary: () => api.get(endpoint('/dashboard/summary/:userId', { userId: getUserId() })),
  analytics: () => api.get(endpoint('/dashboard/analytics/:userId', { userId: getUserId() })),
  loadSample: () => api.post('/dashboard/sample'),
  saveBudget: (payload) => api.post('/dashboard/budget', payload),
  addExpense: (expense) => api.post('/dashboard/expenses', { expenses: [expense] }),
  deleteExpense: (expenseId) =>
    api.delete(
      endpoint('/dashboard/expenses/:userId/:expenseId', {
        userId: getUserId(),
        expenseId,
      }),
    ),
  addGoal: (goal) => api.post('/dashboard/goals', { goal }),
  contributeGoal: (goalId, addAmount) =>
    api.patch(endpoint('/dashboard/goals/:userId/:goalId', { userId: getUserId(), goalId }), {
      addAmount,
    }),
  deleteGoal: (goalId) =>
    api.delete(endpoint('/dashboard/goals/:userId/:goalId', { userId: getUserId(), goalId })),
};

export const gamesApi = {
  stats: () => api.get(endpoint('/games/stats/:userId', { userId: getUserId() })),
  leaderboard: () => api.get('/games/leaderboard?limit=5'),
  blitzScenarios: () => api.get('/games/budget-blitz/scenarios'),
  startBlitz: (scenarioId) => api.post('/games/budget-blitz/start', { scenarioId }),
  submitBlitz: (gameId, allocation) =>
    api.post('/games/budget-blitz/submit', { gameId, allocation }),
  quizQuestions: ({ difficulty = 'beginner', category = 'general', count = 5 } = {}) =>
    api.get('/games/quiz-quest/questions', { params: { difficulty, category, count } }),
  submitQuiz: (answers, difficulty) =>
    api.post('/games/quiz-quest/submit', { answers, difficulty }),
};

export const newsApi = {
  financial: (category = 'all') => api.get('/news/financial', { params: { category } }),
  market: () => api.get('/news/market'),
};

export const healthApi = {
  check: () => api.get('/health', { baseURL: API_BASE_URL.replace(/\/api$/, '') }),
};
