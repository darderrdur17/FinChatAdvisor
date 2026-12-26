/** Best-effort crash report to the API; never throws or blocks the UI. */
export function reportClientError(error, info = {}) {
  try {
    const body = JSON.stringify({
      message: String(error?.message || error || 'Unknown UI error').slice(0, 500),
      source: 'web',
      stack: String(error?.stack || '').slice(0, 4000),
      context: { componentStack: String(info?.componentStack || '').slice(0, 1000) },
    });
    const base = process.env.REACT_APP_API_URL || '';
    fetch(`${base}/api/errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch (reportError) {
    // Reporting must never mask the original error.
  }
}
