# Café Lab

Espresso dial-in and brew guide that works offline. Install it from your browser ("Add to Home Screen").

- Everything works on the device without an account. An optional email account syncs a person's data between their devices; only that account can read it (`firestore.rules`).
- `config.js` holds the Firebase web config (public by design; access is controlled by `firestore.rules`).
- `src/sync.js` is the sync code; `npm run build` bundles it into `fb.js` (Firebase JS SDK, pinned in `package-lock.json`).
- `firestore.rules` is shared with Café Lab Business (same Firebase project). Test with `npm run test:rules`; deploy with `firebase deploy --only firestore:rules`.
- `npm run e2e` runs the browser tests against the Firebase emulators.
- Read `CLAUDE.md` before changing anything: it lists the security rules (escaping, no inline scripts, CSP).
- **Café Lab Business** lives in its own repository and address: https://cafe-lab-business.web.app/.

## Find your coffee (search and bag photos)

- `find-coffee.js`: typing searches the coffees inside the app and works offline. A photo or an online search goes to our own Cloud Function `findCoffee` (`functions/`, region europe-west1), which asks Claude (`claude-haiku-5-5` with web search). The API key exists only as the secret `ANTHROPIC_API_KEY` in Google Secret Manager, never in the app or in this repository.
- Finds are saved as normal bags, so the dial-in uses their roast, robusta and grind. Unknown facts stay unknown.
- Limits: signed in with a confirmed email, 15 online searches per person per day (`PER_DAY` in `functions/find.js`) and 500 a month for everyone together (`PER_MONTH` in `functions/index.js`). The function keeps answers to typed searches (`coffeeFinds`) and one counter (`coffeeUse/now`); `firestore.rules` gives no app access to either.
- **The phone looks first:** once the photo reader is on the device, a photo is read there and compared with your own coffees, the app's coffees and the shared list. Only when there is no match (or after "Not this one? Search online") does it cost a paid search.
- **Shared coffee list:** a coffee that Claude found with a real source page and was sure about gets a number and waits in `coffeeNew`. When someone keeps it unchanged, the app sends only that number and the function moves its own facts to `coffeeShared` (16 documents, one map each). Nothing typed by a person is ever shared, and nobody is recorded. Apps fetch what is new once a day (`{list: <time>}`, no account needed) and keep a copy in localStorage `fcShared`. To take a wrong coffee out: in the Firebase console, open `coffeeShared`, and replace its entry in `list` by `{gone: true, at: <current time in milliseconds>}`; phones drop it at their next update.
- **Switching it on:** 1. Firebase project on the Blaze plan. 2. Claude API key saved as the secret `ANTHROPIC_API_KEY` in Secret Manager. 3. `cd functions && npm ci && cd .. && firebase deploy --only functions:coffee --project cafe-lab-6fd23`. 4. Set `on:true` in `config.js` and raise `VERSION` in `sw.js`. Switching it off again is `on:false`.
- **Daily check:** `checkCoffee` makes the smallest possible Claude call at 07:00 and logs `coffee-check failed` with a reason (`claude-401`: key refused, `claude-credit`: no credit left). A search that fails logs `findCoffee` with the same reasons, and the app shows the reason as a small code.
- **New key:** add it as a new version of the secret, then deploy `functions:coffee` again: a deploy fixes which version is used.
- **Reading a photo without internet:** `read-bag.js` + `reader/`. When the online search can't run (no internet, no account, no agreement, a limit or a failure) the device reads the words itself: `reader/worker.js` finds and reads the lines (PP-OCR models on ONNX Runtime Web), and `BagReader.understand()` turns them into roaster, name, roast, robusta, form, grind and roast date, compares them with the app's own coffees and marks what was read and what is a guess. The files are 13 MB: fetched once (cache `bica-reader-1`, kept by `sw.js` across updates), built into the iPhone app. After changing anything in `reader/`, raise the number in `read-bag.js` and `sw.js`.
  - Where the files come from: `ort.min.js` and `ort.wasm.gz` = `ort.wasm.bundle.min.mjs` and `ort-wasm-simd-threaded.wasm` from npm `onnxruntime-web@1.31.1`; `find.onnx.gz` = `ch_PP-OCRv3_det_infer.onnx` from npm `paddle-ocr-onnx-models@0.2.0`; `read.onnx.gz` = `PP-OCRv5_mobile_rec_infer.onnx` from npm `pdfmarkdown-ppocrv5-models@1.0.0`, with the last layer cut down to the characters in `chars.json`.
- **Barcodes and QR codes:** `scan.js` + `scan/` (0.8 MB, cache `bica-scan-1`), all on the device. The order for a barcode: a bag scanned before (`codes` on the bag), then `scan/off.json` (about 7,000 coffees), then a photo of the front, after which the number is remembered with the bag. A QR code is only used for a product number or the coffee name in a product link; it is never opened. Links from phones between barcodes and coffees are not shared, because nobody could check them.
  - `scan/off.json` comes from Open Food Facts (Open Database License). It must stay a separate file with only their facts, open to everyone, and the app must show the credit where it uses it. Refresh it with `npm run barcodes`, then raise the cache number in `scan.js` and `sw.js`.
  - `scan/zxing.js` = `dist/es/reader/index.js` of npm `zxing-wasm@3.1.9` bundled with esbuild (`--bundle --minify --format=esm`); `scan/zxing.wasm.gz` = its `zxing_reader.wasm`, gzipped.
- **From a brew page:** every coffee list has a photo button (`data-bagphoto`, and inside the list `data-picker-photo` in `ui-kit.js`). The answer shows in `#bagDlg` over the page. A coffee the phone surely knows is kept (never a second bag of the same coffee, `twin()`) and chosen without a question; what was read or found online takes one tap. "Not this one?" takes it back. Works the same for guests, on the device only.
- **Corrections:** how the reader read a name is kept with the bag (`reads`), so the same misreading finds the corrected bag next time. **Later:** a bag saved without internet gets `later`, and the app offers a search by name when there is internet. No photo is kept.
- Tests without a key: `npm run test:scan` (barcodes), `npm run test:read` (words to bag), `npm run test:find` (server logic) and `npm run test:find-ui` (in a browser).

## Putting the app online

The app is on Firebase Hosting, project `cafe-lab-6fd23`, site `cafe-lab-6fd23`: https://cafe-lab-6fd23.web.app/. A merge to `main` puts it online by itself (`.github/workflows/deploy.yml`).

- **No key is stored at GitHub.** Google trusts runs of exactly these two repositories on branch `main` (Workload Identity Federation: pool `github`, provider `github`) and lets them act as `website-deploy@cafe-lab-6fd23.iam.gserviceaccount.com`, which can only publish websites.
- **By hand** (for example when GitHub's free minutes are used up): `npx firebase login`, `node scripts/build-www.mjs`, `npx firebase-tools deploy --only hosting --project cafe-lab-6fd23`.
- **Back to an older version:** Firebase console, Hosting, the site, Release history, the three dots, Roll back. Phones only take it when its `VERSION` differs from theirs, which it does.
- **Own domain later:** Firebase console, Hosting, the site, Add custom domain. Then follow "Web address" in `CLAUDE.md`.

## iPhone app

The iPhone app is this web app inside a small native shell ([Capacitor](https://capacitorjs.com) 9, Swift Package Manager). Nothing is downloaded at run time: the web files ship inside the app.

- `ios/` is the Xcode project. `www/` (not committed) is the copy of the web files that goes into it; `scripts/build-www.mjs` makes it from an allowlist, so tests, sources, rules and docs never ship.
- `native.js` adds what the website can't do: haptics when the shot timer starts and stops and when a shot is saved, the share sheet for "Download backup" and "Download my data" (Save to Files, iCloud Drive, AirDrop), a status bar that follows light and dark mode, and the legal pages in an in-app Safari sheet. On the web it does nothing. `npm run test:native` checks it in a browser with a stand-in for the native side.
- `.github/workflows/ios.yml` builds the app on a Mac (by hand, and when the iPhone part changes on `main`), runs it in the iOS Simulator and keeps screenshots (the `ios-simulator` artifact of each run).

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
- `ios/App/App/Info.plist`: iPhone only, portrait and landscape; no non-exempt encryption (`ITSAppUsesNonExemptEncryption` = NO, HTTPS only); the camera prompt text for "Find your coffee" (`NSCameraUsageDescription`), and no other permission prompts; the app's languages (English, Dutch, Portuguese, Italian) so it starts in the phone's language. iPad can be added later (Targeted Device Family), but once a version with iPad is on the App Store it can't be removed again.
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
- **App Store Connect record:** name, the bundle ID from step 4, primary language, category (Food & Drink).
- **App Privacy answers** that match `PrivacyInfo.xcprivacy`: Email Address, User ID and Other User Content, linked to the user; Photos and Search History (coffee finder), not linked to the user; all used for App Functionality, none for tracking. (Apple asks whether data is collected at all, so say yes even though it only happens with an account.) Privacy Policy URL: the published `privacy.html`.
- **Screenshots:** 6.9-inch iPhone (for example 1320 × 2868), from the iPhone 17 Pro Max simulator or a real phone. The CI screenshots are only a check, not store-ready.
- **Demo account for App Review:** create an account with a few shots in it and put the email and password under App Review Information, with a note that the account is optional and that "Delete account" is in the account screen.
- **Firebase sign-in from the app (the 403):** the cause is the API key. Google only accepts the website's key (`apiKey` in `config.js`) from the website's own addresses (its *Application restrictions* are *Websites*: the addresses of the two apps, the old GitHub Pages address and `cafe-lab-6fd23.firebaseapp.com`). Requests from the app (`capacitor://localhost`), with no referrer, or from any other site get `403 PERMISSION_DENIED`, "Permission denied on the service", reason `ACCESS_DENIED` (checked in December 2026 with Identity Toolkit's public `GET /v1/projects` call: allowed with the website as referrer, refused otherwise). Identity Toolkit itself is enabled and working. The fix is a second key just for the app:
  1. Google Cloud console → project **cafe-lab-6fd23** → **APIs & Services → Credentials → + Create credentials → API key**. Rename it "Café Lab iPhone app".
  2. *Application restrictions*: **None** (the app's web view can't send an iOS bundle ID, and `capacitor://` isn't a website address). *API restrictions*: **Restrict key** → tick **Identity Toolkit API**, **Token Service API** and **Cloud Firestore API**. Save.
  3. Put the new key in `config.js` as `BICA_FIREBASE_APP_KEY`. Only the app (`capacitor:` pages) uses it; the website keeps its own key. Then `npm run ios:sync`.
  4. Check: run the ios workflow by hand with **check_firebase** ticked; the "Self-test" notice should say `firebase auth answer auth/invalid-credential` (a wrong password, which is the right answer), not "refused".
  An unrestricted-by-site key is normal for apps and safe here: the Firestore rules decide what each account can read and write, and the key's API restrictions stop it being used for anything else. Leave the website's key as it is.
- **Real-iPhone checks** that the simulator can't do: haptics, saving a backup to Files and restoring it, sign-in and sync with the website, offline use, Dynamic Island and the home indicator in portrait and landscape.
