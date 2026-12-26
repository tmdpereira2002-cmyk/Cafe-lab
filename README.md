# Café Lab

Espresso dial-in and brew guide that works offline. Install it from your browser ("Add to Home Screen").

- Everything works on the device without an account. An optional email account syncs a person's data between their devices; only that account can read it (`firestore.rules`).
- `config.js` holds the Firebase web config (public by design; access is controlled by `firestore.rules`).
- `src/sync.js` is the sync code; `npm run build` bundles it into `fb.js` (Firebase JS SDK, pinned in `package-lock.json`).
- `firestore.rules` is shared with Café Lab Business (same Firebase project). Test with `npm run test:rules`; deploy with `firebase deploy --only firestore:rules`.
- `npm run e2e` runs the browser tests against the Firebase emulators.
- Read `CLAUDE.md` before changing anything: it lists the security rules (escaping, no inline scripts, CSP).
- **Café Lab Business** lives in its own repository and address: https://tmdpereira2002-cmyk.github.io/cafe-lab-business/ (the old `business/` folder forwards there).

## Find your coffee (search and bag photos)

- `find-coffee.js`: typing searches the coffees inside the app and works offline. A photo or an online search goes to our own Cloud Function `findCoffee` (`functions/`, region europe-west1), which asks Claude (`claude-haiku-5-5` with web search). The API key exists only as the secret `ANTHROPIC_API_KEY` in Google Secret Manager, never in the app or in this repository.
- Finds are saved as normal bags, so the dial-in uses their roast, robusta and grind. Unknown facts stay unknown.
- Limits: signed in with a confirmed email, 15 online searches per person per day (`PER_DAY` in `functions/find.js`) and 500 a month for everyone together (`PER_MONTH` in `functions/index.js`). The function keeps answers to typed searches (`coffeeFinds`) and one counter (`coffeeUse/now`); `firestore.rules` gives no app access to either.
- **Switching it on:** 1. Firebase project on the Blaze plan. 2. Claude API key saved as the secret `ANTHROPIC_API_KEY` in Secret Manager. 3. `cd functions && npm ci && cd .. && firebase deploy --only functions:coffee --project cafe-lab-6fd23`. 4. Set `on:true` in `config.js` and raise `VERSION` in `sw.js`. Switching it off again is `on:false`.
- Tests without a key: `npm run test:find` (server logic) and `npm run test:find-ui` (in a browser).

## iPhone app

The iPhone app is this web app inside a small native shell ([Capacitor](https://capacitorjs.com) 9, Swift Package Manager). Nothing is downloaded at run time: the web files ship inside the app.

- `ios/` is the Xcode project. `www/` (not committed) is the copy of the web files that goes into it; `scripts/build-www.mjs` makes it from an allowlist, so tests, sources, rules and docs never ship.
- `native.js` adds what the website can't do: haptics when the shot timer starts and stops and when a shot is saved, the share sheet for "Download backup" and "Download my data" (Save to Files, iCloud Drive, AirDrop), a status bar that follows light and dark mode, and the legal pages in an in-app Safari sheet. On the web it does nothing. `npm run test:native` checks it in a browser with a stand-in for the native side.
- `.github/workflows/ios.yml` builds the app on a Mac on every push to `main`, `launch-hardening` and `ios-app`, runs it in the iOS Simulator and keeps screenshots (the `ios-simulator` artifact of each run).

### Build and upload from a Mac

1. Install **Xcode** (27 or newer) from the Mac App Store, open it once and let it install the iOS platform. Install **Node 24** from nodejs.org.
2. In this folder, run:
   ```sh
   npm ci
   npm run ios:sync    # copies the web files into the Xcode project; run it again after every web change
   npm run ios:open    # opens ios/App/App.xcodeproj in Xcode
   ```
3. **Signing:** in Xcode, click the **App** project, then the **App** target, then **Signing & Capabilities**. Keep "Automatically manage signing" on and choose your **Team** (your Apple Developer account; add it under Xcode → Settings → Accounts).
4. **Bundle ID (optional):** `app.cafelab.cafelab` is a placeholder. To change it, set the same value in `capacitor.config.json` (`appId`) and in Xcode (Signing & Capabilities → Bundle Identifier), then run `npm run ios:sync`. It can't change after the app's App Store Connect record exists.
5. **Version:** General → Identity → Version (`1.0`) and Build (`1`). Raise Build for every upload.
6. **Try it on your iPhone:** connect it, pick it at the top of the Xcode window, press Run (▶). Check the timer haptics, "Download backup" → Save to Files, sign-in and sync, and the app with flight mode on.
7. **Archive:** pick "Any iOS Device (arm64)" at the top, then **Product → Archive**. When the Organizer opens: **Distribute App → App Store Connect → Distribute**.
8. **TestFlight:** after 10–30 minutes the build appears in App Store Connect under **TestFlight**. Add yourself (and friends) as testers and install it with the TestFlight app. When it's good, add the build to a version on the **App Store** tab and **Add for Review**.

### How the app is set up (and why)

- `capacitor.config.json` (JSON has no comments, so the reasons are here):
  - No `server.url`, `server.cleartext` or `server.allowNavigation`: the app only shows its own files. Any link that leaves the app opens in Safari.
  - `ios.webContentsDebuggingEnabled` is left out on purpose. Capacitor's default is: Safari's Web Inspector works in Debug builds (Run from Xcode) and is off in Release builds (TestFlight and the App Store).
  - `ios.limitsNavigationsToAppBoundDomains` is `false` and there is no `WKAppBoundDomains` list. App-bound domains would add little here: Capacitor already refuses to load other sites in the app, and the Content-Security-Policy limits connections to Firebase. Their main extra (service workers) doesn't work on the app's own `capacitor://` address anyway.
  - `CapacitorHttp` and `CapacitorCookies` are off, so Firebase uses the web view's own networking. `ios.allowsLinkPreview` is off, so a long press on a link doesn't load the other site inside the app.
- `ios/App/App/Info.plist`: iPhone only, portrait and landscape; no non-exempt encryption (`ITSAppUsesNonExemptEncryption` = NO, HTTPS only); the camera prompt text for "Find your coffee" (`NSCameraUsageDescription`), and no other permission prompts; the app's languages (English, Dutch, Portuguese) so it starts in the phone's language. iPad can be added later (Targeted Device Family), but once a version with iPad is on the App Store it can't be removed again.
- `ios/App/App/PrivacyInfo.xcprivacy` (Apple's privacy manifest): no tracking. Collected only when someone creates an account: email address, user ID and their coffee log ("Other User Content"), linked to the person, for app functionality. It also declares the file-timestamp API (reason C617.1) that the Filesystem plugin uses for backups. Keep it in step with `privacy.html`.
- App icon: `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` is `icon-v5-512.png` scaled up to 1024 × 1024. That is a placeholder: replace it with a real 1024 px export (square, no transparency) before release.
- Launch screen: plain `#f4ede6` (`#17110d` in dark mode), the `LaunchBackground` colour.
- Data from the website or the Home Screen web app doesn't move into the iPhone app by itself (separate storage). People can move it with Download backup → Restore from file, or by signing in.
- The app fills the whole screen; `native.js` starts the page below the status bar and puts a strip in the page colour behind it (the website and the Home Screen web app don't need this).
- Legal pages (`privacy.html`, `terms.html`, `contact.html`, `licenses.html`): online they open from the published site in an in-app Safari sheet, so the app keeps its place; offline the copy inside the app opens (its "← Café Lab" link comes back). `build-www` copies them when they exist.
- Storage: the log lives in the web view's storage inside the app. Apple doesn't promise to keep web view storage when a phone is very low on space, so the Learn lesson in the app ("Keep your log safe") points people to Download backup or an account. A later version could also save a copy with the Filesystem plugin.
- The CI self-test (`.github/ios-selftest/selftest.js`, only in the CI build) checks the real plugins in the Simulator and only when you start the ios workflow by hand with **check_firebase** ticked (Actions → ios → Run workflow), makes one sign-in attempt with an address that can't exist (plus one plain request when Auth refuses, to print the server's reason), to see that Firebase Auth answers the app's `capacitor://localhost` address. Automatic runs on push never contact the live project.

### Still needed before submitting

- **Apple Developer Program** membership for the account that will publish.
- **Legal details filled in:** `npm run check:legal` must pass. It lists every `[PLACEHOLDER]` (name, KvK number, address, e-mail...) still left in `privacy.html`, `terms.html`, `contact.html`, `licenses.html` and `SECURITY.md`.
- **EU trader status (Digital Services Act):** App Store Connect asks whether you are a trader. Selling or planning to sell makes you one, and Apple then shows your address, phone number and e-mail on the App Store page in the EU. Use business contact details you are happy to publish (the same as on `contact.html`).
- **App Store Connect record:** name, the bundle ID from step 4, primary language, category (Food & Drink).
- **App Privacy answers** that match `PrivacyInfo.xcprivacy`: Email Address, User ID and Other User Content, linked to the user; Photos and Search History (coffee finder), not linked to the user; all used for App Functionality, none for tracking. (Apple asks whether data is collected at all, so say yes even though it only happens with an account.) Privacy Policy URL: the published `privacy.html`.
- **Screenshots:** 6.9-inch iPhone (for example 1320 × 2868), from the iPhone 17 Pro Max simulator or a real phone. The CI screenshots are only a check, not store-ready.
- **Demo account for App Review:** create an account with a few shots in it and put the email and password under App Review Information, with a note that the account is optional and that "Delete account" is in the account screen.
- **Firebase sign-in from the app (check this first):** in December 2026 the CI self-test found that Firebase Auth refuses the app: `403 PERMISSION_DENIED`, "Permission denied on the service", reason `ACCESS_DENIED`. A plain request with no referrer or an unrelated website as referrer gets the same answer, so this is probably not just the app's address: check that sign-in still works on the live website, then in the Google Cloud console look at the project's Identity Toolkit API (enabled?) and the API key. A referrer restriction normally answers `API_KEY_HTTP_REFERRER_BLOCKED` instead. To check again after a fix, run the ios workflow by hand with **check_firebase** ticked; the answer appears in the "Self-test" notice.
- **Firebase API key for the app (Google Cloud console → APIs & Services → Credentials → the "Browser key" Firebase created):** the app talks to Firebase from the address `capacitor://localhost`, not from the website. If the key's *Application restrictions* are set to *Websites* (HTTP referrers), sign-in from the app can be refused. Either add `capacitor://localhost` and `capacitor://localhost/*` to the allowed referrers, or set Application restrictions to *None* and keep *API restrictions* limited to Identity Toolkit API, Token Service API and Cloud Firestore API (the Firestore rules protect the data either way). Then try sign-in on a real iPhone.
- **Real-iPhone checks** that the simulator can't do: haptics, saving a backup to Files and restoring it, sign-in and sync with the website, offline use, Dynamic Island and the home indicator in portrait and landscape.
