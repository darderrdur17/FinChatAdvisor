# Technical Assessment, Mentorship Plan & Quality Playbook

**Scope:** FinChatAdvisor web client, Express API, and Expo mobile app.
**Baseline:** reviewed before and after the uplift, with live API probing, unit/HTTP tests, production builds, and headless browser verification.

---

## 1. Baseline assessment

### 1.1 Product state before the uplift

The product had a broad feature surface (chat, dashboard, two games, news) across three clients, but the surface was not backed by a coherent implementation:

- **Web dashboard and games hub were static mockups.** Hardcoded arrays rendered plausible numbers; the API endpoints they needed did not exist.
- **Mobile screens were hardcoded to `http://localhost:5001/api`** and called endpoints that did not exist (`/api/dashboard`, `/api/news`, `/games/budget-blitz/scenario`, `/games/budget-blitz/score`, `/games/budget-blitz/best-score`). Quiz Quest was a `console.log('coming soon')`.
- **Critical chat bug:** `POST /api/chat` without a `context` field threw `TypeError: Cannot read properties of undefined (reading 'slice')`, then tried to serialize the OpenAI client into JSON and returned a 500 with a circular reference error.
- **Data collisions:** goals were stored in the same `Map` as budgets, so saving a budget could overwrite goals.
- **Security/correctness gaps:** quiz questions leaked `correct` answer indices; Budget Blitz allowed client-side score submission; `isLiveData` reported true even when fallback articles were served; CORS contained a hardcoded developer LAN IP (`10.249.136.85`).
- **Docs overstated reality:** README and demo guides claimed ESLint/Prettier setup, WCAG compliance, live metrics, a 60-second Blitz timer, and port 5000, none of which matched the code.

### 1.2 Team capability signal

What the codebase showed about engineering maturity:

| Area         | Baseline                                                                                                           | Interpretation                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Architecture | One monolithic Express route file per domain; business logic, validation, and HTTP response shaping mixed together | Comfortable shipping features quickly; little separation of concerns                             |
| Testing      | No automated tests in any package                                                                                  | Verification was manual, which is why contract drift between web, mobile, and API went unnoticed |
| API contract | No shared contract definition; three clients assumed different shapes                                              | Lack of a written contract or integration test layer                                             |
| Security     | Unvalidated request bodies, answer leakage, client-authoritative scoring                                           | Security was not a design input                                                                  |
| UI           | Inconsistent spacing, placeholder data, no empty/loading/error states                                              | Front-end polish treated as an afterthought                                                      |
| Docs         | Aspirational marketing copy rather than operational docs                                                           | High risk of misleading future contributors and evaluators                                       |

**Assessment:** the team is capable of rapid full-stack prototyping and UI work, but lacks the habits that turn a prototype into a maintainable product: contracts, automated tests, server-authoritative logic, and honest documentation. These are learnable practices, not a talent gap.

---

## 2. What changed

### 2.1 Backend architecture and correctness

- Introduced `server/config.js` (single env parser), `server/store.js` (five separate `Map` collections + `createId`), and `server/lib/http.js` (`HttpError`, `asyncHandler`, `validate`, `resolveUserId`, `resolveDisplayName`).
- Extracted pure services: `server/services/finance.js`, `games.js`, `news.js`, `chat.js`, `sample.js`. All clocks, randomness, and outbound HTTP are injected.
- Replaced monolithic routes with thin controllers (`server/routes/*.js`) built by factories: `createChatRouter`, `createDashboardRouter`, `createGamesRouter`, `createNewsRouter`, and `createApp(options)` in `server/app.js`.
- Fixed zero-income division, calendar month-end overflow in `previousMonthKey`, false savings overspend alerts, `isLiveData` false positives, and the circular JSON 500.
- Made scoring server-authoritative: Budget Blitz uses percentage allocations, a 180-second limit, one-time `gameId` sessions, and server-side scoring; Quiz Quest strips `correct`/`explanation` from questions and grades on submit.
- Added missing endpoints: `/dashboard/summary/:userId`, `/dashboard/sample`, goal CRUD, expense deletion, `/games/budget-blitz/scenarios`, `/games/stats/:userId`, `/games/progress/:userId`, and `/health` feature flags.
- Added a five-minute cooldown after OpenAI `401`/`403`/`429` so an unfunded key does not slow every chat request.
- Added 39 Node `node:test` tests covering pure services and HTTP routes.

### 2.2 Web client

- Replaced static mock data with real API calls through `client/src/lib/api.js` (axios instance injecting `x-user-id` and encoded `x-user-name` headers from `localStorage`).
- Added a design system: Tailwind tokens, `client/src/index.css` component classes, and accessible primitives in `client/src/components/ui.js` (`Page`, `Card`, `Button`, `Badge`, `ProgressBar`, `StatCard`, `EmptyState`, `Skeleton`, `Field`, `Modal`, `ScoreRing`, `PageLoader`).
- Made both games playable end-to-end; wired Dashboard, Games, Chat, and News to live data.
- Added `ErrorBoundary`, lazy-loaded routes, skip link, ARIA labels/roles, focus-visible styles, reduced-motion handling, modal Escape/focus behavior, skeletons, empty states, and PWA manifest + service worker (app shell only, never `/api/`).
- Added 17 Jest/React Testing Library unit tests; `CI=true npm run build` passes with zero ESLint warnings.

### 2.3 Mobile client

- Created `mobile/src/lib/api.js` and `mobile/src/components/ui.js` so all screens share one API client and visual language.
- Rewrote all seven screens and added `QuizQuestScreen.js`:
  - Chat sends the correct `{ context: { previousMessages, userProfile } }` shape and displays AI vs offline status.
  - Dashboard implements budget, expense, and goal CRUD via the real summary/analytics endpoints with bottom-sheet forms.
  - Games shows real stats, achievements, leaderboard, and recent rounds.
  - Budget Blitz and Quiz Quest use server-authoritative scoring and match the web contract.
  - News consumes `/news/financial` and `/news/market` with honest live/sample badges.
  - Home replaced fabricated "10,000+ users" claims with an actual `/health` check.
- Updated `mobile/app.json` (name, slug, scheme, bundle IDs, Android package, splash color), `mobile/package.json`, and added an explicit React Navigation `linking` config so Expo web navigation updates the URL and renders screens correctly.
- Generated reproducible brand icons for web and mobile via `scripts/generate-icons.py`.
- Fixed a broken git submodule entry: `mobile` was recorded in the root index as a gitlink (mode `160000`) with no `.gitmodules` and no `mobile/.git`, so mobile changes were invisible to `git status` and CI checkout would have produced an empty `mobile/` directory. Removed the gitlink from the index so the mobile app is tracked as regular files in the repository.

### 2.4 Quality infrastructure

- Root `package.json` exposes `test`, `test:server`, `test:client`, `test:e2e`, `contract:generate`, `contract:check`, `lint`, `lint:server`, `format`, `format:check`, `build`, `preview`, `mobile:export`, and `verify`.
- `scripts/verify.js` runs the full eight-step gate locally; `.github/workflows/ci.yml` runs the same checks on push and PR.
- **SQLite persistence:** `server/store.js` now provides `createSqliteStore(dbPath)` using Node's built-in `node:sqlite` (zero new runtime dependencies) with the same collection interface as the in-memory `Map` store. `server/index.js` selects it via `config.dbPath` (default `server/data/finchatadvisor.sqlite`; `DB_PATH=memory` opts out), with automatic fallback on older Node versions.
- **Committed E2E suite:** `scripts/e2e/run.js` boots an isolated in-memory API plus static servers for `client/build` and `mobile/dist`, then runs `web.js` and `mobile.js` with Playwright-core and asserts zero console errors. `npm run test:e2e` replaces the earlier ad-hoc headless Chrome checks.
- **Formatting and lint:** `.prettierrc.json`, `.prettierignore`, `server/.eslintrc.json`, `format:check`, and `lint:server`; the whole repo now passes Prettier.
- `server/.env.example` updated with accurate defaults, CORS, model, rate limit, `DB_PATH`, `DB_BACKUP_DIR`, and `REQUIRE_AUTH`. README, DEMO.md, and MOBILE_DEMO.md rewritten to match the code.

### 2.4b Production-readiness hardening (second pass)

- **Real authentication and per-user isolation:** `server/lib/auth.js` (scrypt password hashing with per-user salt, 16-byte random opaque tokens stored as SHA-256 hashes, 7-day TTL, `attachAuth`, `requireAuth`), `server/routes/auth.js` (`register`, `login`, `me`, `logout`), and `server/tests/auth.test.js` (isolation against forged path params and headers, `requireAuth` mode, expired sessions). Web `AuthModal`, `client/src/lib/session.js`, and `Layout.js` account controls; mobile `expo-secure-store` session persistence (`mobile/src/lib/session.js`), `AuthModal`, `AuthProvider`, and account UI in `HomeScreen.js`. E2E covers registration and sign-out on both clients.
- **Versioned SQLite migrations and backups:** `server/db/migrations/001_initial.sql`, `server/db/migrate.js` (transactional `schema_migrations`), `server/db/backup.js` (`node:sqlite` online backup), `db:migrate`/`db:backup` scripts, and `server/tests/db-ops.test.js`.
- **Shared typed API contract:** canonical `shared/contract.json` (JSON Schema draft-07 subset, 28 endpoints) plus `shared/validator.js`; `scripts/generate-contract.js` emits JSDoc-typed modules to `client/src/lib/contract.js` and `mobile/src/lib/contract.js`, both used by their API clients for path construction. `npm run contract:check` enforces freshness in `verify` and CI; `server/tests/contract.test.js` exercises every documented endpoint against its request and response schemas.
- **EAS Build, structured logging, Dependabot:** `mobile/eas.json` (`preview`, `preview-simulator`, `production`) and `build:preview*`/`build:production` scripts; `server/lib/logger.js` (JSON lines with `requestId`, no bodies or credentials), `X-Request-Id` middleware, `POST /api/errors` crash-report endpoint, web and mobile `ErrorBoundary` integration, `server/tests/logging.test.js`; `.github/dependabot.yml` for all four npm workspaces and GitHub Actions.

### 2.5 Verification results

| Gate                                           | Result                                                      |
| ---------------------------------------------- | ----------------------------------------------------------- |
| Shared contract freshness `contract:check`     | Generated client/mobile modules up to date                  |
| Prettier `format:check`                        | All matched files formatted                                 |
| Server ESLint + client `CI=true` build         | Zero errors/warnings                                        |
| Server unit + HTTP tests                       | 54 / 54 pass (includes auth, migrations, contract, logging) |
| Client unit tests                              | 17 / 17 pass (4 suites)                                     |
| Client production build with `CI=true`         | Compiles, zero ESLint warnings                              |
| Expo web bundle (`expo export --platform web`) | Compiles                                                    |
| Committed E2E web suite                        | 13 flows, 0 console issues                                  |
| Committed E2E mobile web suite                 | 11 flows, 0 console issues                                  |

Native iOS/Android binaries were not built here: no Xcode/Android SDK or Expo account credentials were available in this environment. `mobile/eas.json` is ready to run once `EXPO_PUBLIC_API_URL` is set and `npx eas-cli login` succeeds; Expo Go and web export are the verified paths.

---

## 3. Senior developer mentorship plan

The goal is to transfer judgment, not just review diffs. Run these as a four-week rotation with one senior engineer pairing with 2-3 developers.

### Week 1 - Contracts and boundaries

- **Pairing exercise:** write an API contract table (method, path, request schema, response schema, error shapes) for one domain together, then verify all three clients against it.
- **Teaching point:** every client bug caused by a guessed endpoint shape (`/api/dashboard`, `/games/budget-blitz/score`, array vs object `context`) is a contract failure, not a client bug.
- **Habit to install:** no endpoint ships without a Joi schema and at least one HTTP test asserting both success and validation failure.

### Week 2 - Pure logic and testability

- **Pairing exercise:** take one new calculation (e.g., a new savings recommendation) and write it as a pure function in `server/services/` with injected `now`, then test edge cases (zero income, month-end dates, negative values) before wiring a route.
- **Teaching point:** `server/services/finance.js` and `games.js` are pure on purpose; if a function needs `Date.now()` or `axios`, pass it in.
- **Habit to install:** business logic never lives in a route handler or a React component.

### Week 3 - Security and trust boundaries

- **Pairing exercise:** review the Quiz Quest answer leak and client-authoritative Blitz scoring in git history. Ask: "What can a malicious client send, and what happens?"
- **Teaching point:** the client is untrusted. Validation at the edge (Joi), server-authoritative scoring/grading, and safe CORS are default practice, not hardening done at the end.
- **Habit to install:** any new game/score endpoint must be tested with forged payloads and duplicate submissions.

### Week 4 - UI quality and accessibility

- **Pairing exercise:** build one new screen starting from `client/src/components/ui.js` primitives, covering loading, empty, error, and success states, then run keyboard-only navigation and a 375px viewport check.
- **Teaching point:** visual polish is a byproduct of a consistent component system and honest states, not extra CSS at the end.
- **Habit to install:** no screen merges while it still has hardcoded mock data, an unhandled fetch error, or a missing empty state.

### Ongoing code review standards

1. **Reviewer checklist:** contract match, validation, error path, loading/empty state, accessibility (labels, focus, contrast), test coverage, and documentation accuracy.
2. **PR size:** keep changes under ~400 lines when possible; split refactors from behavior changes.
3. **Mentorship rotation:** juniors review seniors' PRs too, with the senior explaining the reasoning in comments rather than just requesting changes.
4. **Definition of done:** `npm run verify` green, plus a manual pass on the affected screen/flow.

---

## 4. Code quality control practices

### 4.1 Already enforced

- **Automated tests:** 54 server tests (pure services, real Express HTTP on ephemeral ports, SQLite persistence across restart, auth/isolation, migrations/backups, contract conformance, structured logging) and 17 client unit tests.
- **Committed E2E tests:** `npm run test:e2e` runs both web and mobile web Playwright suites against an isolated API and fails on any console error.
- **Format and lint gates:** `format:check` (Prettier), `lint:server` (ESLint Node recommended), and `CI=true` client build (ESLint warnings as errors), all mirrored in CI.
- **Build gate for mobile:** `expo export --platform web` catches import/syntax/bundling regressions in the shared mobile code.
- **Validation:** Joi schemas on every write endpoint; `HttpError` + central error middleware produce consistent JSON errors.
- **Dependency injection:** `createApp({ config, store, now, random, getCompletion, http })` makes the API deterministic to test, and `store` can be in-memory or SQLite without route changes.

### 4.2 Known benign issue

`@testing-library/react` 13 with React 18.3 emits a `ReactDOMTestUtils.act is deprecated` console warning during client tests. Tests pass; upgrading Testing Library to v14+ removes it.

### 4.3 Controls added in the second pass (completed)

1. **Real authentication and per-user isolation** - scrypt + opaque Bearer sessions, `requireAuth` production gate, `expo-secure-store` mobile persistence, and authorization tests.
2. **Typed shared contract** - canonical JSON Schema + generated JSDoc modules for web/mobile with a `contract:check` gate and end-to-end conformance tests.
3. **Database migrations and backups** - transactional versioned migrations and online `node:sqlite` backups.
4. **Native build config** - `mobile/eas.json` preview/production profiles and scripts. Actual native preview builds still need an Expo account and Xcode/Android SDK.
5. **Observability** - structured JSON logs with `X-Request-Id`, client crash reporting to `POST /api/errors`, and web/mobile `ErrorBoundary` integration.
6. **Dependency hygiene** - `npm audit` clean at root (resolved two transitive dev advisories in `lodash` and `shell-quote`); Dependabot configured for all four npm workspaces and GitHub Actions.

### 4.4 Remaining controls to add

- Run `expo-doctor` in the mobile CI job and execute a real EAS preview build once Expo credentials are available.
- Add rate-limit and abuse tests for games and chat.
- Consider an LLM evaluation set for FinBot fallback/AI quality so prompt changes can be regression-tested.
- Expand the quiz bank and Blitz scenarios with data-driven content rather than hardcoded arrays.
- Upgrade `@testing-library/react` to v14+ to remove the benign `ReactDOMTestUtils.act` deprecation warning.

---

## 5. Recommended next steps

**Immediate (before any real users):**

- Deploy the API to a host with persistent disk, set `CLIENT_URL`, `REQUIRE_AUTH=true`, and `NODE_ENV=production`, then run `npm --prefix server run db:migrate` and schedule `npm --prefix server run db:backup` before startup.
- Set `EXPO_PUBLIC_API_URL` in `mobile/eas.json` and run `npm --prefix mobile run build:preview` to produce iOS/Android preview binaries.

**Short term (next sprint):**

- Run `expo-doctor`, add a native smoke test to CI, and add rate-limit/abuse tests for chat and games.
- Add an LLM evaluation set for FinBot so prompt changes can be regression-tested.

**Longer term:**

- Move from JSON Schema + JSDoc to generated TypeScript SDKs if the clients migrate to TypeScript.
- Expand the quiz bank and Blitz scenarios with data-driven content rather than hardcoded arrays.

The foundation is now persistent, authenticated, testable, consistent across web and mobile, and honest about what is live versus fallback. The remaining work is deployment execution and native build verification.
