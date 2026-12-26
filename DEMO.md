# Web Demo Walkthrough

Start the stack with `npm run dev`, then open http://localhost:3000. The API runs on http://localhost:5001 and exposes `GET /health`. Data persists to `server/data/finchatadvisor.sqlite` across restarts; set `DB_PATH=memory` in `server/.env` for a clean slate on every run.

Every flow works without API keys using built-in offline fallbacks. Responses from fallback sources are labelled in the UI.

## 1. Home (`/`)

Intro, direct links to the four main areas, and a short "How it works" section. The home screen checks `/health` to show whether the API is reachable.

## 2. FinBot Chat (`/chat`)

- Type `How do I create a budget?` and send. The reply explains the 50/30/20 rule.
- Follow-up chips come from `POST /api/chat` and can be clicked to continue the conversation.
- The status line shows whether the reply came from live AI or the offline guide.
- `Reset chat` clears the conversation. A disclaimer states that FinBot is not a licensed advisor.

## 3. Dashboard (`/dashboard`)

- On a fresh session the dashboard shows an empty state. Click **Load sample data** to seed a $5,000 monthly budget, current-month expenses, and three goals.
- **Overview**: income, spent, remaining, savings rate, alerts, and recent expenses with delete buttons.
- **Budget**: category-by-category bars with over-budget highlighting; **Edit budget** opens the income/category form and offers a 50/30/20 template.
- **Goals**: create goals, add contributions, and delete goals.
- **Analytics**: budget health, savings rate, spending by category, and alerts.
- **Log expense** adds an expense to the current month and refreshes all derived figures.
- Tabs, modals, loading skeletons, and empty states are keyboard accessible and respect reduced-motion preferences.

## 4. Games (`/games`)

The hub shows real stats, achievements, leaderboard, and recent rounds from `/api/games/stats/:userId` and `/api/games/leaderboard`.

- **Budget Blitz**: choose one of three scenarios (College Student, Young Professional, Family of Four), allocate 100% across seven categories within 180 seconds, then submit. The server scores the allocation and returns a breakdown, coach feedback, rank, and any newly unlocked achievements.
- **Quiz Quest**: choose difficulty and topic, answer five questions with a 30-second timer each, then review server-graded explanations.

## 5. News (`/news`)

- Market snapshot from `/api/news/market` with a Live/Sample badge.
- Category-filtered headlines from `/api/news/financial`, with impact level, summary, and source. Built-in educational articles are used when no NewsAPI key is configured.

## 6. Accounts and data isolation

Click **Sign in / Create account** in the sidebar (or the account avatar on mobile viewports) to register or log in with email and password. The session is stored in `localStorage` and sent as `Authorization: Bearer <token>`; your budget, expenses, goals, and game scores stay tied to your account. Without signing in, the app uses a stable anonymous browser ID for development. **Sign out** revokes the token on the server and clears the local session.

## 7. PWA and responsive layout

`client/public/manifest.json` and `service-worker.js` make the production build installable. The service worker caches the app shell only, never `/api/`. Resize the browser below 1024px to see the drawer navigation and single-column layouts.
