# Café Lab

Espresso dial-in and brew guide that works offline. Install it from your browser ("Add to Home Screen").

- Everything works on the device without an account. An optional email account syncs a person's data between their devices; only that account can read it (`firestore.rules`).
- `config.js` holds the Firebase web config (public by design; access is controlled by `firestore.rules`).
- `src/sync.js` is the sync code; `npm run build` bundles it into `fb.js` (Firebase JS SDK, pinned in `package-lock.json`).
- `firestore.rules` is shared with Café Lab Business (same Firebase project). Test with `npm run test:rules`; deploy with `firebase deploy --only firestore:rules`.
- `npm run e2e` runs the browser tests against the Firebase emulators.
- Read `CLAUDE.md` before changing anything: it lists the security rules (escaping, no inline scripts, CSP).
- **Café Lab Business** lives in its own repository and address: https://tmdpereira2002-cmyk.github.io/cafe-lab-business/ (the old `business/` folder forwards there).

## iPhone app

The iPhone app is this web app inside a small native shell ([Capacitor](https://capacitorjs.com) 9, Swift Package Manager). Nothing is downloaded at run time: the web files ship inside the app.

- `ios/` is the Xcode project. `www/` (not committed) is the copy of the web files that goes into it; `scripts/build-www.mjs` makes it from an allowlist, so tests, sources, rules and docs never ship.
- `pro.js` sells Café Lab Pro with Apple's in-app purchase (see In-app purchases below).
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
- `ios/App/App/Info.plist`: iPhone only, portrait and landscape; no non-exempt encryption (`ITSAppUsesNonExemptEncryption` = NO, HTTPS only); no permission prompts; the app's languages (English, Dutch, Portuguese) so it starts in the phone's language. iPad can be added later (Targeted Device Family), but once a version with iPad is on the App Store it can't be removed again.
- `ios/App/App/PrivacyInfo.xcprivacy` (Apple's privacy manifest): no tracking. Collected only when someone creates an account: email address, user ID and their coffee log ("Other User Content"), linked to the person, for app functionality. It also declares the file-timestamp API (reason C617.1) that the Filesystem plugin uses for backups. Keep it in step with `privacy.html`.
- App icon: `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` is `icon-v5-512.png` scaled up to 1024 × 1024. That is a placeholder: replace it with a real 1024 px export (square, no transparency) before release.
- Launch screen: plain `#f4ede6` (`#17110d` in dark mode), the `LaunchBackground` colour.
- Data from the website or the Home Screen web app doesn't move into the iPhone app by itself (separate storage). People can move it with Download backup → Restore from file, or by signing in.
- The app fills the whole screen; `native.js` starts the page below the status bar and puts a strip in the page colour behind it (the website and the Home Screen web app don't need this).
- Legal pages (`privacy.html`, `terms.html`, `contact.html`, `licenses.html`): online they open from the published site in an in-app Safari sheet, so the app keeps its place; offline the copy inside the app opens (its "← Café Lab" link comes back). `build-www` copies them when they exist.
- Storage: the log lives in the web view's storage inside the app. Apple doesn't promise to keep web view storage when a phone is very low on space, so the Learn lesson in the app ("Keep your log safe") points people to Download backup or an account. A later version could also save a copy with the Filesystem plugin.
- The CI self-test (`.github/ios-selftest/selftest.js`, only in the CI build) checks the real plugins in the Simulator and only when you start the ios workflow by hand with **check_firebase** ticked (Actions → ios → Run workflow), makes one sign-in attempt with an address that can't exist (plus one plain request when Auth refuses, to print the server's reason), to see that Firebase Auth answers the app's `capacitor://localhost` address. Automatic runs on push never contact the live project.

### In-app purchases (Café Lab Pro)

`pro.js` sells Café Lab Pro inside the iPhone app with Apple's in-app purchase (StoreKit 2, through the `@capgo/native-purchases` plugin). On the web it does nothing. No feature is locked yet: everything free today stays free (`terms.html` promises that), and new Pro features check `window.cafePro.active()`.

- **Products** (the ids must be identical in App Store Connect): `cafelab.pro.monthly` and `cafelab.pro.yearly` (auto-renewable, one subscription group "Café Lab Pro", 1-week free trial), and `cafelab.pro.lifetime` (non-consumable). Prices shown in the app come from the App Store, so they are always right for the buyer's country.
- **No server, no third-party SDK:** Apple handles payment; the app reads StoreKit's signed transactions on the phone. Nothing about purchases is sent to us, so `privacy.html` and `PrivacyInfo.xcprivacy` need no change (Purchase History stays with Apple).
- **Settings → Café Lab Pro** shows the plans, Restore purchases, Manage subscription, the auto-renew text and links to Terms and Privacy (all three are App Review requirements).

**Test without real money**

1. **In Xcode (no account needed):** Product → Scheme → Edit Scheme → Run → Options → StoreKit Configuration → choose `ios/App/CafeLabPro.storekit` (drag it into the project once if it isn't listed). Run on the Simulator: purchases are fake, and Debug → StoreKit → Manage Transactions lets you refund, expire or renew them.
2. **On a real iPhone / TestFlight:** App Store Connect → Users and Access → Sandbox → add a Sandbox tester (any new e-mail address). On the iPhone: Settings → Developer → Sandbox Apple Account. Sandbox subscriptions renew every few minutes and cost nothing.

**Set up in App Store Connect (once the developer account exists)**

1. Agreements, Tax, and Banking: accept the **Paid Apps** agreement and add the bank account and tax forms (needs the company details).
2. Join the **App Store Small Business Program** (15% commission instead of the standard rate).
3. Your app → **Monetization → Subscriptions**: make the group "Café Lab Pro" and add `cafelab.pro.yearly` (€19.99) and `cafelab.pro.monthly` (€2.99), each with a 1-week free introductory offer, a display name and description in English, Dutch and Portuguese, and a review screenshot of Settings → Café Lab Pro.
4. **Monetization → In-App Purchases**: add `cafelab.pro.lifetime` (Non-Consumable, €49.99).
5. Submit the products together with the first app version that shows them.

### Still needed before submitting

- **Apple Developer Program** membership for the account that will publish.
- **App Store Connect record:** name, the bundle ID from step 4, primary language, category (Food & Drink).
- **App Privacy answers** that match `PrivacyInfo.xcprivacy`: Email Address, User ID and Other User Content; linked to the user; used for App Functionality; not used for tracking. (Apple asks whether data is collected at all, so say yes even though it only happens with an account.) Privacy Policy URL: the published `privacy.html`.
- **Screenshots:** 6.9-inch iPhone (for example 1320 × 2868), from the iPhone 17 Pro Max simulator or a real phone. The CI screenshots are only a check, not store-ready.
- **In-app purchases:** the Paid Apps agreement and the three products above, submitted with the version. Prices and the Pro features are still proposals: decide them before the first paid release.
- **Demo account for App Review:** create an account with a few shots in it and put the email and password under App Review Information, with a note that the account is optional and that "Delete account" is in the account screen.
- **Firebase sign-in from the app (check this first):** in December 2026 the CI self-test found that Firebase Auth refuses the app: `403 PERMISSION_DENIED`, "Permission denied on the service", reason `ACCESS_DENIED`. A plain request with no referrer or an unrelated website as referrer gets the same answer, so this is probably not just the app's address: check that sign-in still works on the live website, then in the Google Cloud console look at the project's Identity Toolkit API (enabled?) and the API key. A referrer restriction normally answers `API_KEY_HTTP_REFERRER_BLOCKED` instead. To check again after a fix, run the ios workflow by hand with **check_firebase** ticked; the answer appears in the "Self-test" notice.
- **Firebase API key for the app (Google Cloud console → APIs & Services → Credentials → the "Browser key" Firebase created):** the app talks to Firebase from the address `capacitor://localhost`, not from the website. If the key's *Application restrictions* are set to *Websites* (HTTP referrers), sign-in from the app can be refused. Either add `capacitor://localhost` and `capacitor://localhost/*` to the allowed referrers, or set Application restrictions to *None* and keep *API restrictions* limited to Identity Toolkit API, Token Service API and Cloud Firestore API (the Firestore rules protect the data either way). Then try sign-in on a real iPhone.
- **Real-iPhone checks** that the simulator can't do: haptics, saving a backup to Files and restoring it, sign-in and sync with the website, offline use, Dynamic Island and the home indicator in portrait and landscape.
