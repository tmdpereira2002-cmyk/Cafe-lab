# Café Lab

Espresso dial-in and brew guide that works offline. Install it from your browser ("Add to Home Screen").

- Everything works on the device without an account. An optional email account syncs a person's data between their devices; only that account can read it (`firestore.rules`).
- `config.js` holds the Firebase web config (public by design; access is controlled by `firestore.rules`).
- `src/sync.js` is the sync code; `npm run build` bundles it into `fb.js` (Firebase JS SDK, pinned in `package-lock.json`).
- `firestore.rules` is shared with Café Lab Business (same Firebase project). Test with `npm run test:rules`; deploy with `firebase deploy --only firestore:rules`.
- `npm run e2e` runs the browser tests against the Firebase emulators.
- Read `CLAUDE.md` before changing anything: it lists the security rules (escaping, no inline scripts, CSP).
- **Café Lab Business** lives in its own repository and address: https://tmdpereira2002-cmyk.github.io/cafe-lab-business/ (the old `business/` folder forwards there).
