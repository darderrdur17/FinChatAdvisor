/**
 * Default HTTP client for outbound integrations.
 *
 * Uses Node's built-in fetch rather than axios: in environments with an
 * HTTP_PROXY/HTTPS_PROXY pair, axios tunnels plain HTTP to the HTTPS proxy
 * port and fails on TLS. Native fetch honours direct HTTPS cleanly and needs
 * no extra dependency. Route tests inject their own `{ get }` fake instead.
 */
function createHttpClient() {
  return {
    async get(url, { timeout = 8000, params, headers } = {}) {
      const target = new URL(url);
      if (params) {
        for (const [key, value] of Object.entries(params)) {
          if (value !== undefined && value !== null) target.searchParams.set(key, String(value));
        }
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeout);
      try {
        const response = await fetch(target, {
          headers: { 'User-Agent': 'FinChatAdvisor/1.0', ...(headers || {}) },
          signal: controller.signal,
        });
        const data = await response.json();
        return { status: response.status, data };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

module.exports = { createHttpClient };
