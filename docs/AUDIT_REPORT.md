# Project audit report

Audit of the FinChatAdvisor web client, Expo mobile app and Express API, covering
correctness, interaction, edge cases, accessibility and store readiness.

- **Date:** 27 December 2026
- **Method:** automated axe-core sweep over every route of all three surfaces
  (`scripts/audit/ui-audit.js`), plus manual code review of every route, service
  and store configuration file, plus the committed Playwright E2E suites.
- **Surfaces audited:** web desktop (1440x900), web at phone width (390x844,
  touch), Expo web build (390x844, touch). 8 web routes, 9 mobile routes.

## Outcome

| Severity | Before | After |
| -------- | ------ | ----- |
| High     | 65     | 0     |
| Medium   | 92     | 0     |
| Low      | 0      | 0     |

Every finding below is fixed. `npm run verify` now runs the audit as its ninth
gate, so a regression fails the build.

---

## 1. Accessibility - web client

| #   | Issue                                                                                                                                   | Location                                                                                                                                                                                                                                                                | Severity |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1.1 | Muted body text used `text-slate-400` (#94a3b8), giving 2.45-2.56:1 against white and `slate-50` (WCAG AA needs 4.5:1)                  | `Layout.js` footer + disclaimer, `Chat.js` timestamps and disclaimer, `Dashboard.js` helper rows and section labels, `Games.js` footer, `BudgetBlitz.js` allocation hints, `QuizQuest.js` helper text, `News.js` source label and change percentages, `Home.js` eyebrow | High     |
| 1.2 | Success green `emerald-600` (#059669) on white was 3.76:1                                                                               | `News.js` price change, `Dashboard.js` saved/remaining/net figures, `BudgetForm.js` remaining amount, `Home.js` and `ui.js` stat icons                                                                                                                                  | High     |
| 1.3 | `emerald-600` used as a button background with white text                                                                               | `QuizQuest.js` primary action and selected option                                                                                                                                                                                                                       | High     |
| 1.4 | `amber-600` (#d97706) on white was 3.18:1 for an 18px bold figure                                                                       | `Dashboard.js` monthly spend figure                                                                                                                                                                                                                                     | High     |
| 1.5 | The account avatar button had `aria-label="Account"` while displaying initials, so the accessible name did not contain the visible text | `Layout.js` mobile header                                                                                                                                                                                                                                               | High     |
| 1.6 | The 404 page rendered its title as an `h3`, so pages had no `h1`                                                                        | `App.js` `NotFound` via `ui.js` `EmptyState`                                                                                                                                                                                                                            | Medium   |
| 1.7 | The skip link was `sr-only` and measured 32x16, and the footer/CTA links measured 20-28px tall                                          | `Layout.js` skip link and footer, `Games.js` play buttons, `Home.js`, `QuizQuest.js`, `BudgetBlitz.js` links                                                                                                                                                            | Medium   |
| 1.8 | Links wrapping a `<Button>` were inline, so the anchor box (not the button) was the touch target                                        | `Games.js`, `Home.js`, `QuizQuest.js`, `BudgetBlitz.js`, `App.js`                                                                                                                                                                                                       | Medium   |

**Fixes:** muted text moved to `slate-500`, success to `emerald-700`, warning to
`amber-700`, danger to `rose-700`; the avatar label now starts with the visible
initials; `EmptyState` takes a `titleAs` prop so the 404 page can render an
`h1`; the skip link is a real focusable control parked off-screen; every link
that wraps a control is `inline-flex`.

## 2. Accessibility - mobile app

| #    | Issue                                                                                               | Location                                                           | Severity |
| ---- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | -------- |
| 2.1  | The "Sign in" chip used white text on a translucent white overlay of the blue header, giving 3.75:1 | `mobile/App.js` `HeaderAccountButton`                              | High     |
| 2.2  | AI message timestamps used `#94A3B8` on white (2.56:1)                                              | `ChatScreen.js`                                                    | High     |
| 2.3  | Success and warning pills used `#059669` on `#ECFDF5` (3.57:1) and `#D97706` on `#FFFBEB` (3.07:1)  | `components/ui.js` `Pill`, `BudgetBlitzScreen.js`, `NewsScreen.js` | High     |
| 2.4  | The chat composer had no accessible name at all                                                     | `ChatScreen.js` `TextInput`                                        | High     |
| 2.5  | The dashboard tab strip used `accessibilityRole="tab"` with no `tablist` parent                     | `DashboardScreen.js`                                               | High     |
| 2.6  | The sign-in / create-account switch used `role="tab"` with no `tablist` parent                      | `components/AuthModal.js`                                          | High     |
| 2.7  | Feature cards and game cards declared an `aria-label` that did not contain their visible text       | `HomeScreen.js`, `GamesScreen.js`                                  | High     |
| 2.8  | No `main` landmark anywhere in the app shell                                                        | `mobile/App.js`                                                    | Medium   |
| 2.9  | "Sign in" (65x27) and the chat reset button (30x30) were below a usable touch size                  | `mobile/App.js`, `ChatScreen.js`                                   | Medium   |
| 2.10 | The retry action in error banners was a 35x16 text target                                           | `components/ui.js` `ErrorBanner`                                   | Medium   |
| 2.11 | The privacy screen was a scrollable region that keyboard users could not reach                      | `PrivacyScreen.js`                                                 | Medium   |

**Fixes:** the header chip is now solid white with `#1D4ED8` text and a 44px
height; timestamps and pills moved to `#64748B`, `#047857` and `#B45309`; the
composer has `accessibilityLabel` and `accessibilityHint`; both tab strips are
`role="tablist"`; the redundant labels were removed so the accessible name is
computed from the visible content; the app shell is a `main` landmark; every
control is at least 44x44.

## 3. Correctness and robustness - server

| #   | Issue                                                                                                               | Location                                 | Severity |
| --- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | -------- |
| 3.1 | If SQLite could not open, the server silently fell back to an in-memory store and lost every user's data on restart | `server/store.js` `createStoreForConfig` | High     |
| 3.2 | There was no way to delete an account, which both stores require for apps that create accounts                      | `server/routes/auth.js`                  | High     |
| 3.3 | `attachAuth` scanned every user record to resolve a session, so request cost grew with the user table               | `server/lib/auth.js`                     | Medium   |
| 3.4 | Expired sessions were never removed from the store                                                                  | `server/lib/auth.js`                     | Medium   |
| 3.5 | Sign-in and registration shared the global rate limit, so password guessing was only slowed by general traffic      | `server/app.js`                          | Medium   |
| 3.6 | The public crash-report endpoint wrote one log line per request, so one client could flood the log                  | `server/routes/errors.js`                | Medium   |
| 3.7 | A Budget Blitz round could be submitted by anyone holding the game id, and the elapsed time was never checked       | `server/routes/games.js`                 | Medium   |

**Fixes:** production now refuses to start without a working database;
`DELETE /api/auth/account` removes the user, budget, expenses, goals, scores
and every session (covered by a new server test); sessions carry the user's
lookup key so resolution is O(1), and expired sessions are pruned at most once
a minute; credential endpoints have their own tighter limiter; repeated crash
reports are collapsed inside a one-minute window; a round started by a signed-in
player can only be submitted by that player, and the elapsed time is recorded
and flagged when it exceeds the limit.

## 4. Store readiness

| #   | Issue                                                                                                                                           | Location                   | Severity |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | -------- |
| 4.1 | `eas.json` hard-coded a fake API host (`api.finchatadvisor.example.com`), so a store build would have shipped an app that cannot reach a server | `mobile/eas.json`          | High     |
| 4.2 | No in-app privacy policy, which both stores require                                                                                             | web + mobile               | High     |
| 4.3 | No account deletion in the UI, even though the endpoint now exists                                                                              | web + mobile               | High     |
| 4.4 | No release runbook, so the store metadata and data-safety steps were tribal knowledge                                                           | -                          | Medium   |
| 4.5 | `expo-doctor` was not part of CI, so Expo project drift went unnoticed                                                                          | `.github/workflows/ci.yml` | Medium   |
| 4.6 | The encryption-export question was not pre-answered                                                                                             | `mobile/app.json`          | Low      |

**Fixes:** the API URL now comes from the environment and the app detects a
missing server and shows a banner instead of failing silently; a full privacy
policy page exists on web (`/privacy`) and in the app (Home > Privacy policy);
"Delete account" is in the web sidebar account panel and on the mobile home
screen; `docs/STORE_RELEASE.md` is the release runbook; CI runs `expo-doctor`;
`ITSAppUsesNonExemptEncryption: false` is declared.

## 5. Interaction and navigation

Every route was exercised in the browser at desktop and phone width, and by the
committed Playwright suites (13 web flows, 11 mobile flows).

- All navigation links resolve; the 404 route renders a proper page with a way
  back, and unknown routes return a JSON 404 from the API.
- Every button, form and modal responds: budget, expense and goal forms save
  and re-render, the auth modal opens and switches modes, the chat composer
  sends, the games start and submit, the delete-account confirmation cancels
  and confirms.
- Edge cases checked: empty chat input, oversized payloads, unknown expense and
  goal ids, expired sessions, a deleted account's token, a game id submitted
  twice, and a request with a malformed JSON body.

No further interaction defects were found.

## 6. Build and release defects

These were found while wiring the release checks, and each of them could have
shipped a broken binary.

| #   | Issue                                                                                                                                                                                                                                                     | Location                                                    | Severity |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------- |
| 6.1 | `expo-font` was not installed, but `@expo/vector-icons` requires it. The app uses vector icons on every screen, and expo-doctor warns the app "may crash outside of Expo Go without this dependency" - that is, in every store build.                     | `mobile/package.json`, `mobile/app.json`                    | High     |
| 6.2 | `babel-preset-expo` inlines `EXPO_PUBLIC_*` at transform time, but Metro's transform cache key does not include them. A build that changed the API URL reused the cached transform and shipped the **previous** host.                                     | `mobile/metro.config.js`, `mobile/src/lib/api.js`           | High     |
| 6.3 | The mobile dependencies were behind the installed Expo SDK (`expo` 53.0.12 vs 53.0.27, `react-native` 0.79.4 vs 0.79.6, and mismatched `react-native-svg` / `react-native-safe-area-context`), so native builds used versions Expo does not test against. | `mobile/package.json`                                       | Medium   |
| 6.4 | The committed E2E suite asserted on the news screen's data-source label (`Educational samples`), which flips to `Live headlines` whenever the market/news fetch succeeds. The suite passed or failed depending on outbound network access.                | `scripts/e2e/mobile.js`, `mobile/src/screens/NewsScreen.js` | Medium   |

**Fixes:** `expo-font` and `expo-asset` are installed and registered as config
plugins, and `npx expo install --fix` aligned every mobile dependency with
Expo SDK 53.0.27; `expo-doctor` now reports 18/18 checks passed.
`mobile/metro.config.js` folds every `EXPO_PUBLIC_*` variable into Metro's
`transformer.cacheVersion`, so changing one invalidates the affected modules
and the bundle always matches the environment it was built with. The news
screen now exposes stable `testID`s (`news-source-pill`,
`news-market-source-pill`, `news-article`) and the E2E suite asserts on those
instead of on copy that changes with the data source. Both harnesses also
verify that the built bundle points at the port they boot
(`scripts/lib/bundle-api.js`) and fail with an actionable message instead of
silently testing a client wired to the wrong server. CI pins
`expo-doctor@1.21.9` so an unrelated Expo release cannot break the build.

## 7. Residual risks

These are known and deliberately not changed:

1. **Anonymous mode is not isolation.** Without `REQUIRE_AUTH=true` the
   `x-user-id` header decides whose data is returned. Production sets
   `REQUIRE_AUTH=true` by default (`server/config.js`), but a misconfigured
   deployment would be open. Worth adding an explicit production guard.
2. **The quiz has no server-side session.** Answer ids are validated against the
   question bank, so fabricated ids are ignored, but a player can submit answers
   for questions they did not receive. The score is not time-weighted, so the
   leaderboard is not directly exploitable.
3. **The AI key has no credits**, so the chat runs on the deterministic engine.
   If a funded key is added, the engine stays as the fallback.
4. **The privacy policy and support addresses are placeholders**
   (`privacy@finchatadvisor.app`). Replace them with real mailboxes before
   submitting; both stores re-check the privacy URL periodically.

## 8. How to reproduce

```bash
npm run verify            # 9 gates, including the accessibility audit
npm run audit:ui          # accessibility sweep on its own
cat docs/ui-audit-report.json
```
