/* Café Lab Cloud Function: findCoffee. The logic is in find.js.

   The Claude API key is the secret ANTHROPIC_API_KEY in Google Secret Manager (README "Find any coffee").
   It is never in this repository or in the app. */
'use strict';
const Anthropic = require('@anthropic-ai/sdk');
const { initializeApp } = require('firebase-admin/app');
const { FieldPath, getFirestore } = require('firebase-admin/firestore');
const { onCall, HttpsError } = require('firebase-functions/https');
const { onSchedule } = require('firebase-functions/scheduler');
const { logger } = require('firebase-functions');
const { defineSecret } = require('firebase-functions/params');
const { find, check, count, KEEP_DAYS } = require('./find.js');

initializeApp();
const db = getFirestore();
const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY');
const MODEL = 'claude-haiku-5-5';
const PER_MONTH = 500; // lookups a month for everyone together, so the bill can't run away

// Only this function touches these places: firestore.rules lets no app read or write them.
// coffeeNew: found, waiting for someone to keep it. coffeeShared: the list, in 16 parts so it can grow. To take a coffee out, replace its entry by {gone: true, at: <now in ms>}.
let listed = null; // the list in memory for ten minutes, so it isn't read again for every phone
const store = {
  async cached(key) { const s = await db.doc(`coffeeFinds/${key}`).get(); return s.exists ? s.data() : null; },
  remember: (key, data) => db.doc(`coffeeFinds/${key}`).set(data),
  spend: (uid, day, month, perDay, perMonth) => db.runTransaction(async t => {
    const ref = db.doc('coffeeUse/now'), s = await t.get(ref), c = count(s.exists ? s.data() : null, uid, day, month, perDay, perMonth);
    if (c.next) t.set(ref, c.next);
    return c.why || null;
  }),
  offer: (id, data) => db.doc(`coffeeNew/${id}`).set(data),
  publish: (id, at) => db.runTransaction(async t => {
    const from = db.doc(`coffeeNew/${id}`), to = db.doc(`coffeeShared/${id[0]}`), [s, l] = await t.getAll(from, to);
    if (!s.exists || (l.exists && l.data().list[id] && l.data().list[id].gone)) return; // already on the list, or taken out by hand
    t.set(to, { list: { [id]: { ...s.data().coffee, at } } }, { mergeFields: [new FieldPath('list', id)] });
    t.delete(from);
  }),
  async shared() {
    if (listed && Date.now() - listed.at < 600000) return listed;
    const at = Date.now(), parts = await db.collection('coffeeShared').get();
    return (listed = { at, list: Object.assign({}, ...parts.docs.map(d => d.data().list)) });
  },
};
// a short reason the app can show, so a problem can be found without opening the logs. Never the text of an error.
function why(e) {
  if (e && e.code === 'no-answer') return 'no-answer';
  if (e instanceof Anthropic.APIError) return /credit balance/i.test(e.message) ? 'claude-credit' : e.status ? `claude-${e.status}` : 'claude-connection';
  return e && Number.isInteger(e.code) ? `data-${e.code}` : 'other';
}
const CODES = { 'sign-in': 'unauthenticated', unverified: 'failed-precondition', 'bad-request': 'invalid-argument', 'bad-photo': 'invalid-argument', 'day-limit': 'resource-exhausted', 'month-limit': 'resource-exhausted', 'busy-today': 'resource-exhausted' };

const claude = () => new Anthropic({ apiKey: ANTHROPIC_API_KEY.value().trim(), timeout: 80_000, maxRetries: 1 });

exports.findCoffee = onCall({
  region: 'europe-west1', maxInstances: 3, memory: '512MiB', timeoutSeconds: 180, secrets: [ANTHROPIC_API_KEY],
  cors: ['https://tmdpereira2002-cmyk.github.io', 'capacitor://localhost'],
}, async req => {
  const user = req.auth ? { uid: req.auth.uid, verified: req.auth.token.email_verified === true } : null;
  try {
    return await find({ client: claude(), model: MODEL, perMonth: PER_MONTH, store, now: Date.now }, user, req.data);
  } catch (e) {
    const c = e && Object.hasOwn(CODES, e.code) ? CODES[e.code] : null;
    if (c) throw new HttpsError(c, e.code);
    const reason = why(e);
    logger.error('findCoffee', e && e.name, reason, e && e.type); // never the search, the photo or the person
    throw new HttpsError('unavailable', 'try-later', { why: reason });
  }
});

// Every morning: do the key and the credit still work? A failure is logged as "coffee-check failed", which an alert can mail to the owner.
exports.checkCoffee = onSchedule({
  schedule: 'every day 07:00', timeZone: 'Europe/Amsterdam', region: 'europe-west1', maxInstances: 1, retryCount: 1, secrets: [ANTHROPIC_API_KEY],
}, async () => {
  try { await check(claude(), MODEL); logger.info('coffee-check ok'); }
  catch (e) {
    // What Claude says about this fixed test call, and whether the key looks complete. Never the key itself.
    const k = ANTHROPIC_API_KEY.value().trim();
    logger.error('coffee-check failed', why(e), { says: String(e && e.message).replaceAll(k, 'KEY').slice(0, 300), startsRight: k.startsWith('sk-ant-api'), looksComplete: k.length > 90, hasSpaces: /\s/.test(k) });
  }
  // coffees that nobody kept
  try { const old = await db.collection('coffeeNew').where('at', '<', Date.now() - KEEP_DAYS * 864e5).limit(400).get(), b = db.batch(); old.docs.forEach(d => b.delete(d.ref)); await b.commit(); }
  catch (e) { logger.error('coffee-tidy failed', e && e.code); }
});
