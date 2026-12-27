# FinChatAdvisor

An AI-assisted financial literacy app with a React web client (installable PWA), an Expo/React Native mobile app, and an Express API. All three clients share one versioned API contract.

**Status:** working full-stack app with SQLite persistence, versioned migrations and backups, real account authentication with per-user isolation, structured logging, and EAS Build configuration for native previews. Educational content only; FinBot is not a licensed financial advisor.

## Architecture

```
client/    React 18 + CRA + Tailwind + Recharts + Framer Motion (web/PWA)
mobile/    Expo SDK 53 + React Native 0.79 + React Navigation 7 + EAS Build (iOS/Android/Web)
server/    Express 4 + Joi validation + pure service modules (Node built-in test runner)
shared/    Canonical JSON Schema API contract + framework-agnostic validator
scripts/   Contract generator, icon generator, static preview server, local verification gate
```

The server is layered so business logic can be tested without HTTP or network access:

- `server/config.js` loads environment configuration once.
- `server/store.js` provides `createStore()` (in-memory `Map` collections) and `createSqliteStore(dbPath)` (SQLite via Node's built-in `node:sqlite`). Both expose the same minimal interface (`get`, `set`, `delete`, `entries`), so routes are storage agnostic.
- `server/db/migrate.js` + `server/db/migrations/*.sql` apply versioned schema migrations transactionally; `server/db/backup.js` creates online SQLite backups.
- `server/services/{finance,games,news,chat,sample}.js` are pure functions; external HTTP calls and clocks are injected.
- `server/routes/*.js` are thin controllers: Joi validation, call a service, shape the response.
- `server/app.js` builds the Express app via `createApp(deps)` so tests can boot it on an ephemeral port with deterministic dependencies, injectable logger, and request IDs.

**Identity and auth:** `POST /api/auth/register` and `/api/auth/login` issue opaque Bearer tokens (scrypt-hashed passwords, SHA-256-hashed sessions, 7-day TTL). `attachAuth` resolves `req.user`; `resolveUserId` always prefers `req.user.id`, so a forged path parameter or `x-user-id` header cannot address another user's data. Anonymous `x-user-id` / `x-user-name` headers remain available in development; `REQUIRE_AUTH=true` (or `NODE_ENV=production`) enforces auth on chat, games, and dashboard routes while keeping `/health`, `/api/auth/*`, and `/api/errors` public. Web stores the session in `localStorage`; mobile stores the token, user, and anonymous ID in `expo-secure-store` on native and `localStorage` on Expo web.

## Quick start

Requires Node.js 20+ (Node 22.5+ for SQLite persistence; Expo SDK 53 prefers 20). On Node 18-22.4, the API automatically falls back to the in-memory store.

```bash
npm run install-all
cp server/.env.example server/.env   # optional: add API keys
npm run dev                          # API on :5001, web on :3000
```

All API keys are optional. Without them, chat uses a deterministic offline guide, news serves built-in educational articles, and market quotes are labelled sample data. When an OpenAI key exists but has no credits (`401`/`403`/`429`), the API activates a five-minute cooldown so chat stays fast and falls back cleanly.

### Environment variables (`server/.env`)

| Variable                | Default                             | Purpose                                                            |
| ----------------------- | ----------------------------------- | ------------------------------------------------------------------ |
| `PORT`                  | `5001`                              | API port                                                           |
| `NODE_ENV`              | `development`                       | `production` enables strict CORS, rate limiting, and `requireAuth` |
| `CLIENT_URL`            | dev localhost/LAN allowed           | Comma-separated allowed browser origins (required in production)   |
| `OPENAI_API_KEY`        | unset                               | Enables live FinBot replies                                        |
| `OPENAI_MODEL`          | `gpt-4o-mini`                       | Chat completion model                                              |
| `NEWS_API_KEY`          | unset                               | Enables live headlines via NewsAPI                                 |
| `ALPHA_VANTAGE_API_KEY` | unset                               | Enables live market quotes                                         |
| `RATE_LIMIT_MAX`        | `300`                               | Requests per 15 minutes in production                              |
| `DB_PATH`               | `server/data/finchatadvisor.sqlite` | SQLite database file; `memory` disables persistence                |
| `DB_BACKUP_DIR`         | `server/data/backups`               | Destination folder for online SQLite backups                       |
| `REQUIRE_AUTH`          | `false` (dev) / `true` (prod)       | Force Bearer auth on chat, games, and dashboard                    |

### SQLite migrations and backups

```bash
npm --prefix server run db:migrate          # apply pending versioned migrations
npm --prefix server run db:backup           # online backup into server/data/backups/
# custom paths:
node server/db/migrate.js /path/to/app.sqlite
node server/db/backup.js /path/to/app.sqlite /path/to/backup.sqlite
```

`server/data/` is gitignored. Run migrations before starting a newly deployed API against a persistent disk, and schedule `db:backup` (cron/systemd timer) before any schema change or release.

### Mobile

```bash
npm run mobile          # Expo Go / Metro
npm run mobile:ios      # iOS simulator
npm run mobile:android  # Android emulator
npm run mobile:web      # Expo web dev server
npm run mobile:export   # static web bundle in mobile/dist
```

`mobile/src/lib/api.js` chooses the API base URL from `EXPO_PUBLIC_API_URL`, defaulting to `http://localhost:5001/api` on iOS/web and `http://10.0.2.2:5001/api` on the Android emulator. For a **physical phone** on the same Wi-Fi, run the API on your computer's LAN address and start Metro with:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.10:5001/api npm run mobile
```

Make sure the server's `.env` is not exposing real keys on a shared LAN, and that the phone and computer can reach each other.

The API URL is **inlined into the bundle at build time**, and Metro's transform cache key does not include `EXPO_PUBLIC_*` variables on its own, so a rebuild could otherwise reuse the cached transform and ship the previous host. `mobile/metro.config.js` folds those variables into `transformer.cacheVersion` to prevent that. If you ever see the wrong host in a build, run the export with `--clear` and check what actually landed:

```bash
npm --prefix mobile run export:web -- --clear
grep -o 'http[s]*://[^"]*' mobile/dist/_expo/static/js/web/*.js | sort -u | head
```

**EAS Build preview:** `mobile/eas.json` defines `preview` (internal distribution, Android APK), `preview-simulator` (iOS simulator), and `production` profiles. Replace the placeholder `EXPO_PUBLIC_API_URL` in `mobile/eas.json` with your deployed API URL, authenticate with `npx eas-cli login`, then run:

```bash
npm --prefix mobile run build:preview           # iOS + Android preview builds
npm --prefix mobile run build:preview:ios
npm --prefix mobile run build:preview:android
npm --prefix mobile run build:production
```

## API contract

Canonical source: `shared/contract.json` (JSON Schema draft-07 subset) and `shared/validator.js`. `scripts/generate-contract.js` emits browser-safe modules with JSDoc typedefs to `client/src/lib/contract.js` and `mobile/src/lib/contract.js`; `npm run contract:check` fails if those generated files are stale. `server/tests/contract.test.js` exercises all 29 documented endpoints against their request/response schemas.

Base path: `/api` (plus `GET /health`).

| Area        | Endpoints                                                                                                                                                                                                                                                                                                                                                         |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth        | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `DELETE /auth/account`                                                                                                                                                                                                                                                            |
| Diagnostics | `POST /errors` (client crash reports), `GET /health`                                                                                                                                                                                                                                                                                                              |
| Chat        | `POST /chat`                                                                                                                                                                                                                                                                                                                                                      |
| Dashboard   | `POST /dashboard/sample`, `GET /dashboard/summary/:userId`, `GET /dashboard/analytics/:userId`, `POST /dashboard/budget`, `GET /dashboard/budget/:userId`, `POST /dashboard/expenses`, `GET /dashboard/expenses/:userId`, `DELETE /dashboard/expenses/:userId/:expenseId`, `GET/POST /dashboard/goals[/:userId]`, `PATCH/DELETE /dashboard/goals/:userId/:goalId` |
| Games       | `GET /games/budget-blitz/scenarios`, `POST /games/budget-blitz/start`, `POST /games/budget-blitz/submit`, `GET /games/quiz-quest/questions`, `POST /games/quiz-quest/submit`, `GET /games/leaderboard`, `GET /games/stats/:userId` (alias `/progress/:userId`)                                                                                                    |
| News        | `GET /news/financial?category=`, `GET /news/market`                                                                                                                                                                                                                                                                                                               |

Key contract rules:

- Authenticated requests send `Authorization: Bearer <token>`; the server ignores path params and `x-user-*` headers for identity. Anonymous dev mode uses `x-user-id` / `x-user-name`.
- `DELETE /auth/account` permanently removes the signed-in account, its budget, expenses, goals, scores and every active session. The web app exposes it in the sidebar account panel and the mobile app on the home screen, because both app stores require in-app account deletion.
- `POST /chat` takes `{ message, context: { previousMessages: [{ role, content }], userProfile: {} } }`. `context` is optional and defaults to empty.
- Budget Blitz uses **percentage allocations** summing to 100 and a **180-second** timer. The server owns scoring and returns a breakdown and feedback objects `{ type, message }`. A `gameId` from `/start` is required by `/submit` and can only be submitted once.
- Quiz Quest questions are served **without** `correct` or `explanation`; `/submit` grades answers server-side and returns the full review.
- News responses include `isLiveData` and `source` so clients can label fallback content honestly.

## Observability

- Every request receives an `X-Request-Id` response header (or echoes a valid incoming `x-request-id`). Logs are structured JSON lines with `timestamp`, `level`, `service`, `requestId`, and event-specific fields. Request bodies and credentials are never logged.
- Client render errors are reported by both web and mobile `ErrorBoundary` components to `POST /api/errors`, where they appear as structured `client_error` warnings correlated with the request ID.
- `.github/dependabot.yml` checks npm dependencies in all four packages plus GitHub Actions weekly.

## Testing and quality gate

```bash
npm test              # 68 server tests + 17 client unit tests
npm run test:e2e      # committed Playwright suites for web + mobile web (needs Chrome)
npm run audit:ui      # axe-core accessibility + interaction sweep over every route
npm run verify        # 9 gates: contract, Prettier, ESLint, tests, builds, E2E, a11y
npm run format        # Prettier --write .
npm run contract:generate  # regenerate client + mobile contract modules
```

`npm run lint` runs server ESLint plus the CRA production build with `CI=true`, so any ESLint warning fails the build. E2E boots an isolated in-memory API on port 5001, serves `client/build` and `mobile/dist`, and checks all major flows (including registration, sign-out and account deletion on both clients) with zero console errors; set `CHROME_PATH` if Chrome is not on a standard path.

The whole gate shares one API port so the mobile bundle, the E2E suite and the audit all talk to the same server. It defaults to 5001; use `VERIFY_API_PORT` to run the gate while a dev server holds that port:

```bash
VERIFY_API_PORT=5021 npm run verify
```

Both harnesses also check that the built mobile bundle actually points at that port (`scripts/lib/bundle-api.js`) and fail with an actionable message instead of silently testing a client wired to the wrong server.

`npm run audit:ui` boots its own API, serves both production bundles and runs axe-core (WCAG 2.1 A/AA plus best practice) over every route of all three surfaces, then checks for console errors, failed requests, unnamed controls, links to unknown routes and undersized touch targets. It writes `docs/ui-audit-report.json` and exits non-zero if anything high severity is found. CI runs the same checks on every push and pull request via `.github/workflows/ci.yml`. Service-worker caching (production web) covers the app shell only and never caches `/api/`.

## Demos

- `DEMO.md` - web walkthrough
- `MOBILE_DEMO.md` - Expo mobile walkthrough
- `docs/AUDIT_REPORT.md` - accessibility, correctness and store-readiness findings with severities
- `docs/STORE_RELEASE.md` - App Store and Google Play release runbook
- `docs/TECHNICAL_ASSESSMENT.md` - technical assessment, mentorship plan, and code-quality playbook
