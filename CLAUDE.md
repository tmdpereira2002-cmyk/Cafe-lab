# Café Lab: rules for anyone changing this repo (people and AI sessions)

Café Lab is a public, offline-first PWA, and it is heading for the App Store. These rules keep it safe and legal; follow them on every change.

## Security
- **Escape every dynamic value** that goes into `innerHTML`, `insertAdjacentHTML` or a template string: use `escH()` (alias `esc`). Never put user, stored or synced data into HTML unescaped, and never into `href`/`src` without `safeUrl()` (https only).
- **Clean data where it enters**: anything loaded from localStorage, a backup file or the sync server goes through `scrub()` first (already wired into load, save, restore, `applyState` and `mergeIn`). Keep it that way when adding new storage keys.
- **No inline scripts and no inline event handlers** (`onclick=` etc.), not even inside templates: the Content-Security-Policy in `index.html` (`script-src 'self'`) blocks them and the app will silently break. Put code in `app.js` (or a new file) and use `addEventListener` or `data-*` attributes with delegation.
- **New network hosts** (APIs, images, fonts) must be added to the CSP `<meta>` in `index.html` (and to `tests/e2e.mjs` if tests need them). Keep the app free of third-party scripts, trackers and analytics: the privacy notice and the App Store privacy answers depend on it.
- **Service worker**: bump `VERSION` in `sw.js` on every release, and add new app files to `SHELL`.
- **Sync** lives in `src/sync.js` and is built into `fb.js` with `npm run build`. Never edit `fb.js` by hand. Each account may only touch `users/<uid>`; there is no sharing between accounts.
- **Coffee finder** (`find-coffee.js`, `functions/`): the Claude API key lives only in Google Secret Manager. Keep the sign-in check and both limits, treat every answer as untrusted (clean it on the server and with `scrub()`), never log photos, searches or people, share only facts that the server found itself with a source (`coffeeShared`; never text from a phone, never who), and run `npm run test:find` and `npm run test:find-ui`. The photo reader (`read-bag.js`, `reader/`) works on the device: photos read there must never be sent or saved; run `npm run test:read` too. Barcodes (`scan.js`, `scan/`) work on the device as well: never open what a QR code says, keep `scan/off.json` a separate file with only Open Food Facts data and their credit in the app, and run `npm run test:scan`.
- **Firestore rules** (`firestore.rules`) are shared with Café Lab Business (same Firebase project, same file in both repos: keep them identical). Any rules change needs tests: `npm run test:rules`. Deploy with `firebase deploy --only firestore:rules` from the owner's machine.
- Never commit secrets, personal data, real users' data or `.env` files. The Firebase web config in `config.js` is public by design.

## Tests (Node 24+, Java for the emulators, `npm i -g firebase-tools`)
- **GitHub runs the tests by itself** (`.github/workflows/tests.yml`): on a pull request in groups side by side, about 3 minutes, one result called `test`; the two-device test in the Safari engine runs only after the merge to `main`. A branch without a pull request isn't tested. Locally, run only the tests your change touches. After a merge, check the `tests` run on `main` and fix what fails there first. A new test script must be added to a group in that file.
- `npm run test:rules`: Firestore rules tests in the emulator.
- `npm run test:update`: updating from an older version must open without the rescue screen (`start.js`, keep it first on the page).
- `npm run e2e`: two simulated devices against the Auth + Firestore emulators: accounts, sync, hostile data, deletion, CSP.
- `npm run test:brewers`: every screen for every brewer. New features must work for all brewers in `METHODS` and all drinks, never espresso only (`brewers.js`). Café Lab is still an espresso app first: espresso leads every list and is the starting choice.
- `npm run test:glitches`: every window frees the page again (back button, Escape, closed by the browser), bag lists keep their place, double taps save once.
- `npm run test:look`: every picture that can be enlarged is the same picture, only bigger (copy a drawing with `bigCopy()`: the shared colours in `art.js` keep their names), no drawing points at a missing colour, no "undefined" on any screen, and every text has enough contrast, measured on the screen, light and dark. `LOOK_LIST=1` lists weak texts instead of stopping.
- `npm run test:keyboard`: what you type stays above the on-screen keyboard, in every field and window, on phones and tablets (`keyboard.js`, the same file in both repos). A new bar fixed to the bottom must be hidden there while the keyboard is open.
- `npm run test:setups`: several setups that switch by themselves (`setups.js`: opening a brewer must always end on the right grinder), the V60 and ESPRO Bloom recipes and their dial-in (`pourover.js`).
- `npm run test:stress`: thousands of made-up cups through the advice, damaged saved shots, impossible numbers. An edited shot must get `_t:Date.now()`, or other devices never see the change.
- `npm run test:guest`: without an account someone is a guest: nothing is asked, every screen works, and the device contacts nobody but the app's own website. No anonymous sign-in, and no new server call for guests.
- `npm run test:guided`: the espresso shot in steps, the two first questions, care reminders (they count days, never cups), journal search, euro signs (`guided.js`), the beeps when a timer ends and the button that silences them (`beep.js`).
- `npm run test:learn`: every lesson has a short and a deep version in all three languages with sources; Learn puts lessons before tools; search, progress and hostile saved data (`school.js`, `lib/plant.js`, `lib/craft.js`, `lib/short.js`, `lib/origins.js`). New lessons need three short points first, then the full story, and only sources somebody has read. Every lesson also has a drawing that explains it (`lib/pics.js`, labels in three languages; check that they fit). The globe (`globe.js`) draws `lib/world.js`, made by `scripts/build-world.mjs`; a new country or tradition needs a pin in `globe.js`. Audio (`listen.js`) may only use voices with `localService`: lesson texts never go to a voice service.

## Legal and content
- Pages: `privacy.html`, `terms.html`, `contact.html`, `licenses.html`. If the app starts collecting new data, using a new service or showing other people's content, update `privacy.html` (and the App Store privacy answers) in the same change.
- Third-party brands: names only, to say what something is or fits; no logos, no implied endorsement, no brand names in the app name or store keywords.
- Safety and health: keep the steam, hot water, cleaning-product and caffeine notes. Caffeine figures follow EFSA; it's general information, not medical advice.
- Texts appear in English, Portuguese and Dutch: add PT and NL translations (see the `PT`/`NL` dictionaries in `app.js`) for every new visible string.
