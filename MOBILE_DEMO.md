# Mobile Demo Walkthrough

The Expo app in `mobile/` shares the same API as the web client. It supports iOS, Android, and a web export from one codebase.

## Running it

```bash
npm run dev        # start the API on :5001 first
npm run mobile     # Expo Go / Metro
# or
npm run mobile:ios
npm run mobile:android
npm run mobile:web
npm run mobile:export   # static web bundle in mobile/dist
```

**Physical phone:** the default API URL is `localhost:5001` (iOS/web) or `10.0.2.2:5001` (Android emulator). A phone cannot reach `localhost` on your computer, so start the API on your LAN address and pass it to Metro:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.10:5001/api npm run mobile
```

Use the Mac/PC LAN IP shown in your system network settings, and keep the phone on the same Wi-Fi. The Home tab displays an `API connected` / `API offline` indicator so you can verify the connection immediately.

## Demo flow

1. **Home**: shows live API status, four feature shortcuts, and an account card. Use **Sign in / Create account** to register or log in; your token, user profile, and anonymous ID are persisted with `expo-secure-store` on native (or `localStorage` on Expo web) and restored on app launch. The header account button opens sign-in or takes you back to Home when signed in, where you can sign out.
2. **FinBot Chat**: ask `How do I create a budget?`. The reply and follow-up chips come from `POST /api/chat`, with an `AI` or `Offline guide` badge on each answer. Use the reset icon to start over.
3. **Dashboard**: pulls to refresh, loads sample data from the empty state, and offers four tabs (Overview, Budget, Goals, Analytics). Bottom-sheet modals handle budget editing, expense logging, goal creation, and goal contributions. All fields submit to the real API.
4. **Games**: real stats, achievements, leaderboard, and recent scores. Both games are playable:
   - **Budget Blitz**: pick one of three scenarios, adjust percentage allocations with +/- controls for 180 seconds, submit for server scoring, and review breakdown and coach feedback.
   - **Quiz Quest**: pick difficulty and topic, answer five timed questions, then review server-graded explanations.
5. **News**: market snapshot with Live/Sample badge, category chips, pull-to-refresh, and educational articles when no news API key is configured.

## Notes and limitations

- Anonymous identity is generated once and persisted via `mobile/src/lib/session.js` (`expo-secure-store` on native, `localStorage` on Expo web). When signed in, requests carry `Authorization: Bearer <token>` and the server ignores identity headers/path params.
- Native iOS/Android binaries are not bundled in this repository. Run with Expo Go or create preview builds with `mobile/eas.json` after configuring an Expo account (`npm --prefix mobile run build:preview`). Replace the placeholder `EXPO_PUBLIC_API_URL` in `eas.json` with your deployed API URL first.
- Expo web export has been verified end-to-end in headless Chrome with zero console errors, including all five tabs, both games, auth registration and sign-out, and the live API.
