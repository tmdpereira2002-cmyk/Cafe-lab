// The coffee finder's server logic (functions/find.js) with a stand-in for Claude and Firestore.
// Run: npm run test:find   (no key, no emulator, no internet)
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { find, check, count, readRequest, cleanCoffees, PER_DAY } = createRequire(import.meta.url)("../functions/find.js");

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(400)]).toString("base64");
const COFFEE = { roaster: "Example Roasters", name: "Morning", roast: "light", robusta: 0, hasRobusta: "no", decaf: "no", form: "whole", grind: "unknown", origin: "Ethiopia", notes: "Peach", source: "https://example.com/morning", sure: true };
const reply = (coffees, stop_reason = "end_turn", urls = ["https://example.com/morning"]) => ({ stop_reason, content: [{ type: "web_search_tool_result", content: urls.map(url => ({ type: "web_search_result", url })) }, { type: "text", text: JSON.stringify({ coffees }) }] });
function world(...replies) {
  const w = { calls: [], docs: {}, use: null };
  w.deps = {
    model: "test-model", perMonth: 100, now: () => Date.parse("2026-12-24T10:00:00Z"),
    client: { messages: { create: async p => { w.calls.push(structuredClone(p)); const r = replies.length > 1 ? replies.shift() : replies[0]; if (r instanceof Error) throw r; return r; } } },
    store: { cached: async k => w.docs[k] || null, remember: async (k, d) => { w.docs[k] = d; }, spend: async (...a) => { const c = count(w.use, ...a); if (c.next) w.use = c.next; return c.why || null; } },
  };
  return w;
}
const ana = { uid: "ana", verified: true }, code = c => e => e.code === c;

test("only signed-in people with a confirmed email", async () => {
  const w = world(reply([COFFEE]));
  await assert.rejects(find(w.deps, null, { q: "morning" }), code("sign-in"));
  await assert.rejects(find(w.deps, { uid: "x", verified: false }, { q: "morning" }), code("unverified"));
  assert.equal(w.calls.length, 0);
});
test("bad requests never reach Claude", async () => {
  for (const d of [null, "x", {}, { q: "a" }, { q: 5 }, { q: "<>" }]) assert.throws(() => readRequest(d), code("bad-request"));
  for (const photo of ["", "not base64!", Buffer.from("GIF89a".repeat(99)).toString("base64"), "A".repeat(4e6)]) assert.throws(() => readRequest({ photo }), code("bad-photo"));
  assert.equal(readRequest({ photo: JPEG, lang: "constructor" }).lang, "en");
});
test("a name is looked up once and then remembered, whatever its accents and capitals", async () => {
  const w = world(reply([COFFEE]));
  const a = await find(w.deps, ana, { q: "Café Morning" }), b = await find(w.deps, { uid: "ben", verified: true }, { q: "cafe  morning" });
  assert.deepEqual(a, b); assert.equal(w.calls.length, 1); assert.equal(w.use.total, 1);
  assert.equal(a.coffees[0].source, "https://example.com/morning"); assert.equal(a.coffees[0].withRobusta, false);
});
test("photos are never remembered, and nothing about the person is sent", async () => {
  const w = world(reply([COFFEE, { ...COFFEE, name: "Evening" }]));
  assert.equal((await find(w.deps, ana, { photo: JPEG })).coffees.length, 2);
  assert.deepEqual(w.docs, {}); assert.ok(!JSON.stringify(w.calls[0]).includes("ana"));
});
test("limits per person and for everyone", async () => {
  const w = world(reply([COFFEE]));
  for (let i = 0; i < PER_DAY; i++) await find(w.deps, ana, { q: `coffee ${i}` });
  await assert.rejects(find(w.deps, ana, { q: "one more" }), code("day-limit"));
  w.deps.perMonth = PER_DAY;
  await assert.rejects(find(w.deps, { uid: "ben", verified: true }, { q: "one more" }), code("month-limit"));
  assert.equal(w.calls.length, PER_DAY);
  assert.deepEqual(count(w.use, "ana", "2027-01-01", "2027-01", 5, 5).next, { month: "2027-01", total: 1, day: "2027-01-01", by: { ana: 1 } });
  assert.equal(count({ month: "m", total: 1, day: "d", by: {} }, "constructor", "d", "m", 5, 5).next.by.constructor, 1);
});
test("answers are cleaned: wrong types, made-up sources, HTML", () => {
  const [c] = cleanCoffees({ coffees: [{ ...COFFEE, name: "<img src=x>A", roast: "toString", robusta: 400, hasRobusta: "yes", form: "whole", grind: "fine", source: "https://invented.example/x", sure: "yes" }, null, 5, {}] }, new Set());
  assert.deepEqual([c.name, c.roast, c.robusta, c.withRobusta, c.grind, c.source, c.sure], ["img src=x A", null, null, true, null, null, false]);
  for (const x of [null, [], "x", { coffees: "x" }]) assert.deepEqual(cleanCoffees(x, new Set()), []);
});
test("a paused search goes on; a refusal finds nothing; a cut-off answer is an error", async () => {
  const w = world({ stop_reason: "pause_turn", content: [{ type: "text", text: "" }] }, reply([COFFEE]));
  assert.equal((await find(w.deps, ana, { q: "slow one" })).coffees.length, 1);
  assert.equal(w.calls[1].messages.at(-1).role, "assistant");
  assert.deepEqual(await find(world({ stop_reason: "refusal", content: [] }).deps, ana, { q: "xx" }), { coffees: [] });
  await assert.rejects(find(world(reply([COFFEE], "max_tokens")).deps, ana, { q: "xx" }), code("no-answer"));
});
test("the daily check is one tiny call without web search, and passes a failure on", async () => {
  const calls = []; await check({ messages: { create: async x => { calls.push(x); return {}; } } }, "m");
  assert.equal(calls.length, 1); assert.ok(calls[0].max_tokens <= 16); assert.equal(calls[0].tools, undefined);
  await assert.rejects(check({ messages: { create: async () => { throw Object.assign(new Error("no"), { status: 401 }); } } }, "m"));
});
