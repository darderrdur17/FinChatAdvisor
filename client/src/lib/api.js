import axios from 'axios';
import { getAuthToken } from './session';
import { endpoint } from './contract';

const USER_ID_KEY = 'fca:userId';
const USER_NAME_KEY = 'fca:userName';

const ADJECTIVES = ['Calm', 'Bright', 'Curious', 'Steady', 'Swift', 'Kind', 'Bold', 'Clever'];
const ANIMALS = ['Otter', 'Falcon', 'Panda', 'Tiger', 'Koala', 'Dolphin', 'Sparrow', 'Fox'];

function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    // Storage can be unavailable in private mode; the session still works in memory.
  }
}

function randomId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/** Stable anonymous id for this browser; lets the API keep per-user data. */
export function getUserId() {
  let id = readStorage(USER_ID_KEY);
  if (!id) {
    id = randomId();
    writeStorage(USER_ID_KEY, id);
  }
  return id;
}

/** Friendly alias shown on leaderboards, e.g. "Calm Otter". */
export function getDisplayName() {
  let name = readStorage(USER_NAME_KEY);
  if (!name) {
    name = `${pick(ADJECTIVES)} ${pick(ANIMALS)}`;
    writeStorage(USER_NAME_KEY, name);
  }
  return name;
}

export const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    config.headers['x-user-id'] = getUserId();
    config.headers['x-user-name'] = encodeURIComponent(getDisplayName());
  }
  return config;
});

/** Turn any axios/network error into a short, user-readable sentence. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  if (!error.response) return 'Cannot reach the server. Check your connection and try again.';
  const data = error.response.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data && data.details) return data.details;
  if (data && data.error) return data.error;
  return fallback;
}

export const authApi = {
  register: (payload) => api.post('/api/auth/register', payload).then((res) => res.data),
  login: (payload) => api.post('/api/auth/login', payload).then((res) => res.data),
  me: () => api.get('/api/auth/me').then((res) => res.data),
  logout: () => api.post('/api/auth/logout').then((res) => res.data),
  deleteAccount: () => api.delete('/api/auth/account').then((res) => res.data),
};

export const chatApi = {
  send: (payload) => api.post('/api/chat', payload).then((res) => res.data),
};

export const dashboardApi = {
  summary: (userId) =>
    api.get(endpoint('/api/dashboard/summary/:userId', { userId })).then((res) => res.data),
  analytics: (userId) =>
    api.get(endpoint('/api/dashboard/analytics/:userId', { userId })).then((res) => res.data),
  saveBudget: (payload) => api.post('/api/dashboard/budget', payload).then((res) => res.data),
  addExpense: (payload) => api.post('/api/dashboard/expenses', payload).then((res) => res.data),
  deleteExpense: (expenseId) =>
    api
      .delete(
        endpoint('/api/dashboard/expenses/:userId/:expenseId', {
          userId: getUserId(),
          expenseId,
        }),
      )
      .then((res) => res.data),
  addGoal: (payload) => api.post('/api/dashboard/goals', payload).then((res) => res.data),
  updateGoal: (goalId, payload) =>
    api
      .patch(
        endpoint('/api/dashboard/goals/:userId/:goalId', { userId: getUserId(), goalId }),
        payload,
      )
      .then((res) => res.data),
  deleteGoal: (goalId) =>
    api
      .delete(endpoint('/api/dashboard/goals/:userId/:goalId', { userId: getUserId(), goalId }))
      .then((res) => res.data),
  loadSample: () => api.post('/api/dashboard/sample', {}).then((res) => res.data),
};

export const gamesApi = {
  blitzScenarios: () => api.get('/api/games/budget-blitz/scenarios').then((res) => res.data),
  startBlitz: (scenarioId) =>
    api
      .post('/api/games/budget-blitz/start', scenarioId ? { scenarioId } : {})
      .then((res) => res.data),
  submitBlitz: (payload) =>
    api.post('/api/games/budget-blitz/submit', payload).then((res) => res.data),
  quizQuestions: (params) =>
    api.get('/api/games/quiz-quest/questions', { params }).then((res) => res.data),
  submitQuiz: (payload) =>
    api.post('/api/games/quiz-quest/submit', payload).then((res) => res.data),
  stats: (userId) =>
    api.get(endpoint('/api/games/stats/:userId', { userId })).then((res) => res.data),
  leaderboard: (params) => api.get('/api/games/leaderboard', { params }).then((res) => res.data),
};

export const newsApi = {
  financial: () => api.get('/api/news/financial').then((res) => res.data),
  market: () => api.get('/api/news/market').then((res) => res.data),
};

export const healthApi = {
  check: () => api.get('/health').then((res) => res.data),
};
