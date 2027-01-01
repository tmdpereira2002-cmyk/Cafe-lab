// Firestore rules tests for Café Lab (home app). Run: npm run test:rules (needs Java for the emulator).
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs } from "firebase/firestore";

let env;
const pw = uid => ({ sign_in_provider: "password", email: uid + "@example.com", firebase: { sign_in_provider: "password" } });
const anon = { firebase: { sign_in_provider: "anonymous" } };
const good = (extra = {}) => ({ v: 1, name: "", updatedAt: "2026-12-11T20:00:00.000Z", json: JSON.stringify({ shots: [], beans: [] }), ...extra });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-cafelab",
    firestore: { host: "127.0.0.1", port: 8282, rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") }
  });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

const as = (uid, token) => env.authenticatedContext(uid, token).firestore();

test("an account can create, read, update and delete its own document", async () => {
  const db = as("alice", pw("alice"));
  await assertSucceeds(setDoc(doc(db, "users/alice"), good()));
  await assertSucceeds(getDoc(doc(db, "users/alice")));
  await assertSucceeds(setDoc(doc(db, "users/alice"), good({ updatedAt: "2026-12-12T08:00:00.000Z" })));
  await assertSucceeds(deleteDoc(doc(db, "users/alice")));
});

test("nobody else can read, write or delete an account's document", async () => {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), "users/alice"), good()));
  const bob = as("bob", pw("bob"));
  await assertFails(getDoc(doc(bob, "users/alice")));
  await assertFails(setDoc(doc(bob, "users/alice"), good()));
  await assertFails(deleteDoc(doc(bob, "users/alice")));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "users/alice")));
});

test("anonymous logins and signed-out visitors get nothing", async () => {
  const a = as("anon1", anon);
  await assertFails(setDoc(doc(a, "users/anon1"), good()));
  await assertFails(getDoc(doc(a, "users/anon1")));
  await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), "users/x"), good()));
});

test("listing all accounts is never allowed", async () => {
  await assertFails(getDocs(collection(as("alice", pw("alice")), "users")));
});

test("documents must have the expected shape and size", async () => {
  const db = as("alice", pw("alice"));
  await assertFails(setDoc(doc(db, "users/alice"), good({ extra: "x" })));
  await assertFails(setDoc(doc(db, "users/alice"), good({ json: { shots: [] } })));
  await assertFails(setDoc(doc(db, "users/alice"), good({ v: "1" })));
  await assertFails(setDoc(doc(db, "users/alice"), good({ name: "x".repeat(61) })));
  await assertFails(setDoc(doc(db, "users/alice"), good({ json: "x".repeat(700001) })));
  await assertSucceeds(setDoc(doc(db, "users/alice"), good({ json: "x".repeat(700000) })));
});

test("the old name-only profiles are closed to everyone", async () => {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), "profiles/ana"), { name: "Ana", json: "{}" }));
  for (const db of [as("anon1", anon), as("alice", pw("alice")), env.unauthenticatedContext().firestore()]) {
    await assertFails(getDoc(doc(db, "profiles/ana")));
    await assertFails(getDocs(collection(db, "profiles")));
    await assertFails(setDoc(doc(db, "profiles/ana"), { name: "Ana" }));
    await assertFails(deleteDoc(doc(db, "profiles/ana")));
  }
});

// The rules file is shared with Café Lab Business (same Firebase project). A home-app account must not
// reach any café's data.
test("a Café Lab account can't read or change Café Lab Business data", async () => {
  await env.withSecurityRulesDisabled(async c => {
    const f = c.firestore();
    await setDoc(doc(f, "bizCafes/boss"), { owner: "boss", members: ["boss", "staff1"], staff: { staff1: { u: "ana-k3f9x", n: "Ana", at: 1 } }, data: "{}", updatedAt: 1, v: 3 });
    await setDoc(doc(f, "bizCafes/boss/work/staff1"), { data: "{}", updatedAt: 1, v: 1 });
    await setDoc(doc(f, "bizUsers/boss"), { cafe: "boss", kind: "owner" });
    await setDoc(doc(f, "bizAccounts/alice"), { x: 1 });
  });
  const apple = { firebase: { sign_in_provider: "apple.com" }, email: "alice@example.com", email_verified: true };
  for (const db of [as("alice", pw("alice")), as("alice", apple), as("anon1", anon), env.unauthenticatedContext().firestore()]) {
    await assertFails(getDoc(doc(db, "bizCafes/boss")));
    await assertFails(getDocs(collection(db, "bizCafes")));
    await assertFails(setDoc(doc(db, "bizCafes/boss"), { owner: "alice", members: ["alice"] }));
    await assertFails(deleteDoc(doc(db, "bizCafes/boss")));
    await assertFails(getDoc(doc(db, "bizCafes/boss/work/staff1")));
    await assertFails(getDocs(collection(db, "bizCafes/boss/work")));
    await assertFails(getDoc(doc(db, "bizUsers/boss")));
    await assertFails(getDocs(collection(db, "bizUsers")));
    await assertFails(getDoc(doc(db, "bizAccounts/alice")));
  }
  // an Apple sign-in (home app only) can't start a café
  await assertFails(setDoc(doc(as("alice", apple), "bizCafes/alice"), { owner: "alice", members: ["alice"], updatedAt: 1, v: 3 }));
});

test("the coffee finder's own data is for the server only", async () => {
  // findCoffee (functions/) reads and writes these with its admin access; no app, account or visitor may touch them
  await env.withSecurityRulesDisabled(async c => {
    const f = c.firestore();
    await setDoc(doc(f, "coffeeFinds/k1"), { at: 1, coffees: [] });
    await setDoc(doc(f, "coffeeUse/now"), { month: "2026-12", n: 1, days: {} });
    await setDoc(doc(f, "coffeeNew/0123456789abcdef01234567"), { name: "Test", source: "https://example.com/a" });
    await setDoc(doc(f, "coffeeShared/0"), { list: [] });
  });
  const apple = { firebase: { sign_in_provider: "apple.com" }, email: "alice@example.com", email_verified: true };
  const verified = { ...pw("alice"), email_verified: true };
  for (const db of [as("alice", verified), as("alice", apple), as("anon1", anon), env.unauthenticatedContext().firestore()]) {
    for (const p of ["coffeeFinds/k1", "coffeeUse/now", "coffeeNew/0123456789abcdef01234567", "coffeeShared/0"]) {
      await assertFails(getDoc(doc(db, p)));
      await assertFails(setDoc(doc(db, p), { x: 1 }));
      await assertFails(deleteDoc(doc(db, p)));
    }
    for (const c of ["coffeeFinds", "coffeeUse", "coffeeNew", "coffeeShared"]) await assertFails(getDocs(collection(db, c)));
    await assertFails(setDoc(doc(db, "coffeeShared/1"), { list: [{ name: "<b>" }] }));
  }
});
