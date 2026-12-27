# Store release checklist (App Store + Google Play)

FinChatAdvisor ships as an Expo/React Native app in `mobile/`. This page is the
release runbook: what must be true before a build is submitted, and where each
requirement is handled in the codebase.

Everything marked **must** is a hard gate. A build that skips one of these gets
rejected or ships a broken app.

---

## 1. Before you build

| #   | Requirement                                                                     | Where                                                                | Status   |
| --- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------- |
| 1   | `EXPO_PUBLIC_API_URL` points at the deployed API                                | `mobile/eas.json` (`env` per profile)                                | **must** |
| 2   | `npm run mobile:export` succeeds (no Metro errors)                              | `mobile/`                                                            | **must** |
| 3   | `npx expo-doctor` is clean                                                      | CI step "Expo Doctor"                                                | **must** |
| 4   | Privacy policy is published at a public URL                                     | `client/src/pages/Privacy.js`, `mobile/src/screens/PrivacyScreen.js` | **must** |
| 5   | Support URL and support email are live                                          | store console listing                                                | **must** |
| 6   | `privacy@finchatadvisor.app` and the support mailbox exist and route to a human | store listing                                                        | **must** |
| 7   | `expo-font` and `expo-asset` are installed (vector icons need them on device)   | `mobile/package.json`, `mobile/app.json`                             | **must** |

`eas.json` reads the API URL from the environment rather than hard-coding it:

```bash
export EXPO_PUBLIC_API_URL=https://api.your-domain.com/api
npm --prefix mobile run build:production
```

If the variable is missing, the release build starts without a server. The app
detects this (`API_CONFIGURED` in `mobile/src/lib/api.js`) and shows a "No server
configured" banner on the home screen instead of failing silently.

> **Check the baked URL before you upload.** `babel-preset-expo` inlines
> `EXPO_PUBLIC_*` into the bundle at build time, and Metro's transform cache key
> does not include those variables. `mobile/metro.config.js` now folds them into
> `transformer.cacheVersion` so a changed value always rebuilds the affected
> modules. Confirm it landed in the binary rather than trusting the environment:
>
> ```bash
> npm --prefix mobile run export:web
> grep -o 'http[s]*://[^"]*' mobile/dist/_expo/static/js/web/*.js | sort -u | head
> ```
>
> The URL that appears must be your production API, not the loopback fallback.

---

## 2. App Store (Apple)

### Metadata

- [ ] App name: **FinChatAdvisor** (30 characters max).
- [ ] Subtitle: describe the value, for example "Money basics, made clear".
- [ ] Promotional text: free text, can be changed without a new build.
- [ ] Description: purpose, features, educational disclaimer.
- [ ] Category: Education or Finance (Finance requires extra review).
- [ ] Keywords, promotional images, and screenshots for 6.9" and 6.5".
- [ ] Support URL, marketing URL, privacy policy URL.

### Binary

- [ ] `ios.bundleIdentifier` is unique and matches the App Store Connect record
      (`com.finchatadvisor.app` in `mobile/app.json`).
- [ ] `ITSAppUsesNonExemptEncryption: false` is set, so no export-compliance
      questionnaire is required (`mobile/app.json`).
- [ ] `expo-secure-store` keeps the session token in the iOS keychain, never in
      plain storage.
- [ ] `version` + `buildNumber` are managed by EAS (`appVersionSource: remote`,
      `autoIncrement` in the production profile).

### Guideline checks

- [ ] **5.1.1 (v) Account deletion.** The app offers "Delete account" on the
      home screen (mobile) and in the sidebar account panel (web). It calls
      `DELETE /api/auth/account`, which removes the user row, budget, expenses,
      goals, scores and every active session. Covered by a server test.
- [ ] **5.1.1 (i) Privacy policy.** Reachable in-app from the home screen and
      linked from the web footer.
- [ ] **5.1.2 Data collection.** The app collects account data and user
      content; declare it in App Privacy and keep the data-safety answers in
      sync with the privacy policy.
- [ ] **2.1 App completeness.** No placeholder text, no dead links, and the
      demo account flow works without a server-side seed.
- [ ] **4.2 Minimum functionality.** The app does more than a static
      reference: chat, budget, goals and two games all work.

### Review notes

Attach a short note explaining that the chat assistant gives educational
information only and is not a licensed adviser, and show the reviewer a
pre-filled account so they do not have to register.

---

## 3. Google Play

- [ ] `android.package` matches the Play Console listing
      (`com.finchatadvisor.app`).
- [ ] `buildType: app-bundle` for the production profile (Play requires AAB).
- [ ] Data safety form: declare account data, user content and app
      interactions; mark all as encrypted in transit and deletable by the user.
- [ ] Account deletion requirement: in-app deletion is provided, and the Play
      Console data-deletion URL field can point at the same privacy page.
- [ ] Content rating questionnaire completed (the app is educational, not
      gambling or finance-advice).
- [ ] Target API level: the current Play requirement for new submissions.
- [ ] Store listing: short description, full description, screenshots, icon
      (512 x 512), feature graphic (1024 x 500), privacy policy URL.
- [ ] No `android.permissions` beyond the defaults; the app requests no
      location, camera, contacts or microphone access.

---

## 4. Accessibility (both stores)

The automated audit lives in `scripts/audit/ui-audit.js` and runs axe-core over
the web app, the web app at phone width and the Expo web build.

```bash
npm run mobile:export
npm run audit:ui          # writes docs/ui-audit-report.json
```

What is already handled in the code:

- **Contrast.** Body text and controls meet WCAG AA (4.5:1). Muted text uses
  `#64748B`, success `#047857`, warning `#B45309`, danger `#B91C1C` on their
  tinted backgrounds.
- **Accessible names.** Every control has a name, and no `aria-label`
  contradicts the visible text (axe `label-content-name-mismatch` is clean).
- **Semantics.** The dashboard tab strip and the auth mode switch are exposed
  as `tablist` / `tab`; the app shell is a `main` landmark.
- **Touch targets.** Interactive controls are at least 44 x 44 on mobile.
- **Reduced motion.** `prefers-reduced-motion` is respected on the web and
  `MotionConfig reducedMotion="user"` is set for animations.
- **Dynamic type.** React Native scales text by default; no
  `maxFontSizeMultiplier` caps are set, so system font sizes are honoured.
- **Screen readers.** Every icon-only control carries a label; the chat
  composer has an `accessibilityLabel` and a hint.

Still worth doing manually before submission:

- [ ] VoiceOver (iOS) and TalkBack (Android) pass over every screen.
- [ ] Increase the system font size to the largest setting and confirm no
      clipping or overlapping controls.
- [ ] Check both apps in dark mode: the app is locked to the light theme, so
      confirm that is acceptable for the store listing.

---

## 5. Submitting

```bash
npm --prefix mobile run build:production       # EAS build for both platforms
eas submit --platform ios --latest              # or: eas submit --platform android --latest
```

After the first submission, review is usually 24-48 hours on both stores.
Resubmission for a rejected build needs a new build number, which EAS handles
through `autoIncrement`.

---

## 6. Post-release

- [ ] Run `npm run verify` and the UI audit on the release commit.
- [ ] Keep the privacy policy URL stable; both stores re-check it periodically.
- [ ] When the API moves, update `EXPO_PUBLIC_API_URL` and rebuild. The value is
      compiled into the binary, so it cannot be changed without a new release.
