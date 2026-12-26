// Café Lab sync: optional email account; each account reads and writes only users/<its uid>.
// Built into ../fb.js with `npm run build`. Firebase starts only when an account is used, so people
// who never sign in send nothing to Google. No popup/redirect sign-in: no iframe, no Google script loads.
import { initializeApp } from "firebase/app";
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, connectAuthEmulator,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail,
  sendEmailVerification, signOut, deleteUser, reauthenticateWithCredential, EmailAuthProvider
} from "firebase/auth";
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache,
  connectFirestoreEmulator, doc, getDoc, setDoc, deleteDoc, onSnapshot, terminate, clearIndexedDbPersistence
} from "firebase/firestore";

const cfg = window.BICA_FIREBASE;
let auth = null, db = null, ready = null;

function start() {
  if (ready) return ready;
  if (!cfg || !cfg.projectId) return Promise.resolve(false);
  ready = (async () => {
    const app = initializeApp(cfg, { automaticDataCollectionEnabled: false });
    auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
    try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
    catch { db = initializeFirestore(app, { localCache: memoryLocalCache() }); }
    if (cfg.emulator) {
      connectFirestoreEmulator(db, cfg.emulator.host, cfg.emulator.fsPort);
      connectAuthEmulator(auth, `http://${cfg.emulator.host}:${cfg.emulator.authPort}`, { disableWarnings: true });
    }
    await auth.authStateReady();
    return true;
  })().catch(e => { console.warn("Sync unavailable", e); ready = null; return false; });
  return ready;
}
async function need() { if (!(await start())) throw Object.assign(new Error("sync unavailable"), { code: navigator.onLine ? "no-config" : "offline" }); }
const toUser = u => (u && !u.isAnonymous ? { uid: u.uid, email: u.email || "", verified: !!u.emailVerified } : null);
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error("offline"), { code: "offline" })), ms))]);
// stored as one JSON string, so the rules can check its type and size
const unpack = d => { if (d && typeof d.json === "string") { try { return JSON.parse(d.json); } catch { return {}; } } return {}; };
const pack = d => ({ v: 1, name: "", updatedAt: String(d.updatedAt || "").slice(0, 40), json: JSON.stringify(d) });
const snapOut = s => ({ id: s.id, exists: s.exists(), data: () => unpack(s.data()), metadata: s.metadata });

window.cafeSync = {
  configured: !!(cfg && cfg.projectId),
  start,
  offline: () => !navigator.onLine,
  async user() { if (!(await start())) return null; return toUser(auth.currentUser); },
  async signUp(email, password) {
    await need();
    const c = await createUserWithEmailAndPassword(auth, email, password);
    try { await sendEmailVerification(c.user); } catch { /* not essential */ }
    return toUser(c.user);
  },
  async signIn(email, password) { await need(); return toUser((await signInWithEmailAndPassword(auth, email, password)).user); },
  // proof of who is signed in, for the coffee finder; asks again after the email was confirmed on another device
  async token() {
    await need();
    const u = auth.currentUser;
    if (!u || u.isAnonymous) return null;
    if (!u.emailVerified) { try { await u.reload(); } catch { /* offline: use what we have */ } return u.getIdToken(auth.currentUser.emailVerified); }
    return u.getIdToken();
  },
  async sendConfirmation() { await need(); if (auth.currentUser) await sendEmailVerification(auth.currentUser); },
  async resetPassword(email) { await need(); await sendPasswordResetEmail(auth, email); },
  async signOut() { if (auth) await signOut(auth); },
  // "Erase this device": sign out, stop Firestore and delete its offline copy (this app's only).
  async wipeLocal() {
    if (!ready) return;
    try { await ready; } catch { /* not started */ }
    try { if (auth) await signOut(auth); } catch { /* already out */ }
    try { if (db) { await terminate(db); await clearIndexedDbPersistence(db); } } catch { /* page reload clears the rest */ }
    db = null; auth = null; ready = null;
  },
  // deletes the synced data first, then the login itself
  async deleteAccount(password) {
    await need();
    const u = auth.currentUser;
    if (!u || u.isAnonymous) throw Object.assign(new Error("not signed in"), { code: "auth/requires-recent-login" });
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, password));
    await deleteDoc(doc(db, "users", u.uid));
    await deleteUser(u);
  },
  // earlier versions signed every visitor in anonymously; remove that leftover login
  async cleanupLegacy() {
    if (!(await start())) return;
    const u = auth.currentUser;
    if (u && u.isAnonymous) { try { await deleteUser(u); } catch { await signOut(auth); } }
  },
  doc(path) {
    const ref = doc(db, ...path.split("/"));
    return {
      get: () => withTimeout(getDoc(ref), navigator.onLine ? 8000 : 1500).then(snapOut),
      set: data => {
        const w = setDoc(ref, pack(data));
        w.catch(e => console.warn("sync write failed", e));
        return navigator.onLine ? withTimeout(w, 8000).catch(e => { if (e.code !== "offline") throw e; }) : Promise.resolve();
      },
      onSnapshot: (next, err) => onSnapshot(ref, { includeMetadataChanges: false }, s => next(snapOut(s)), err)
    };
  }
};
