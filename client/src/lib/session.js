const TOKEN_KEY = 'fca:sessionToken';
const USER_KEY = 'fca:sessionUser';
const AUTH_EVENT = 'fca:auth-change';

function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function write(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch (error) {
    // Ignore storage failures (private mode).
  }
}

export function getAuthToken() {
  return read(TOKEN_KEY);
}

export function getAuthUser() {
  try {
    const raw = read(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

export function setAuthSession({ token, user }) {
  write(TOKEN_KEY, token);
  write(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function clearAuthSession() {
  write(TOKEN_KEY, null);
  write(USER_KEY, null);
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function subscribeAuthChange(listener) {
  window.addEventListener(AUTH_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(AUTH_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}
