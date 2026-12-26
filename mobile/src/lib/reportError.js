import { API_BASE_URL } from './api';

/** Best-effort crash report to the API; never throws or blocks the UI. */
export function reportClientError(error, info = {}) {
  try {
    fetch(`${API_BASE_URL}/errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: String(error?.message || error || 'Unknown UI error').slice(0, 500),
        source: 'mobile',
        stack: String(error?.stack || '').slice(0, 4000),
        context: { componentStack: String(info?.componentStack || '').slice(0, 1000) },
      }),
    }).catch(() => {});
  } catch (reportError) {
    // Reporting must never mask the original error.
  }
}
