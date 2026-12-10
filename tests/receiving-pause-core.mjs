import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const context = {
  window: {},
  console,
  setTimeout,
  performance,
  document: { addEventListener() {}, removeEventListener() {} },
  localStorage: {
    getItem() {
      return null;
    },
    setItem() {},
    removeItem() {},
  },
};
context.window = context;
vm.createContext(context);
for (const f of [
  "mock-data",
  "core",
  "services",
  "receiving",
  "pause-actions",
  "execution-view",
])
  vm.runInContext(fs.readFileSync("src/" + f + ".js", "utf8"), context);
const { Core, Mock, Receiving, Pause, Execution } = context.Sevago;
const s = Core.load(() => ({
  modelVersion: 3,
  bags: [],
  requests: [],
  nextRequest: 1,
  currentId: null,
  online: true,
  notifications: [],
  auth: {
    authenticated: true,
    workspaceConfirmed: true,
    workerId: "06312",
    locked: false,
  },
}));
s.bags = Mock.receivingCase(s, Mock.workers[0]);
const a = s.bags.find((b) => b.state === "on"),
  b = s.bags.find((b) => b.state === "in");
s.currentId = a.id;
s.activeExecutionBagId = a.id;
assert.equal(Receiving.incoming(s).length, 6);
assert.equal(s.bags.filter((b) => b.state === "ready").length, 2);
const p = Receiving.policy(s, b),
  draft = Receiving.create(b, p);
assert.equal(Receiving.evaluate(s, b, draft).ok, false);
Object.assign(draft, {
  code: b.id,
  verification: "barcode",
  physical: true,
  materials: true,
  source: "scale",
  weight: "12.500",
  reading: { value: 12.5, unit: "g", stable: true },
});
assert.equal(Receiving.evaluate(s, b, draft).ok, true);
const original = JSON.stringify({
  active: s.activeExecutionBagId,
  current: s.currentId,
  runSince: a.runSince,
  runMs: a.runMs,
  startedAt: a.startedAt,
});
Receiving.apply(s, b, draft);
assert.equal(b.state, "ready");
assert.equal(b.startedAt, null);
assert.equal(b.runSince, null);
assert.equal(b.receivedQty, 4);
assert.equal(
  JSON.stringify({
    active: s.activeExecutionBagId,
    current: s.currentId,
    runSince: a.runSince,
    runMs: a.runMs,
    startedAt: a.startedAt,
  }),
  original,
);
assert.throws(() => Receiving.apply(s, b, draft));
assert.equal(b.weights.length, 1);
const c = s.bags.find((b) => b.state === "in");
const f = Receiving.create(c, p);
Object.assign(f, {
  code: c.id,
  verification: "visual",
  physical: true,
  materials: true,
  source: "manual",
  manualReason: "Cân đang bảo trì",
  weight: "12.500",
});
assert.equal(Receiving.evaluate(s, c, f).ok, true);
f.manualReason = "";
assert.equal(Receiving.evaluate(s, c, f).ok, false);
f.manualReason = "Lý do";
f.qty = "3";
assert.equal(Receiving.evaluate(s, c, f).ok, false);
f.qty = "4";
c.receivingPolicy = { weightCheck: { mode: "absolute", tolerance: 0.005 } };
f.weight = "12.505";
assert.equal(Receiving.evaluate(s, c, f).ok, true);
f.weight = "12.506";
assert.equal(Receiving.evaluate(s, c, f).ok, false);
c.receivingPolicy = { weightCheck: { mode: "absolute" } };
assert.equal(Receiving.evaluate(s, c, f).ok, false);
c.receivingPolicy = {
  requireScale: true,
  weightCheck: { mode: "absolute", tolerance: 0.005 },
};
f.weight = "12.5";
assert.equal(Receiving.evaluate(s, c, f).ok, false);
f.source = "scale";
f.reading = { value: 12.5, unit: "g", stable: true };
assert.equal(Receiving.evaluate(s, c, f).ok, true);
s.devices.scale = "disconnected";
assert.equal(Receiving.evaluate(s, c, f).ok, false);
s.devices.scale = "connected";
f.reading.unit = "mg";
assert.equal(Receiving.evaluate(s, c, f).ok, false);
assert.throws(() => Pause.choose(s, a, "material"));
a.state = "pause";
a.pauseSince = Date.now() - 3000;
a.reason = "Cấp NVL";
const first = Pause.choose(s, a, "material"),
  since = a.pauseSince,
  session = a.pauseSession.id;
first.draft = { amount: "0.125" };
assert.equal(Pause.choose(s, a, "material").id, first.id);
assert.equal(Pause.task(a).draft.amount, "0.125");
Pause.choose(s, a, "return");
assert.equal(a.pauseSession.id, session);
assert.equal(a.pauseSince, since);
assert.equal(a.pauseSession.tasks.length, 2);
const r = { id: "YC-001", bagId: a.id, block: true, status: "waiting" };
s.requests.push(r);
Pause.request(a, r);
assert.equal(Pause.task(a).status, "submitted");
assert.throws(() => Pause.assertResume(s, a));
r.status = "done";
Pause.syncRequest(a, r);
assert.equal(Pause.task(a).status, "completed");
Pause.assertResume(s, a);
assert.equal(Execution.duration(31 * 3600000 + 61000), "31:01:01");
let assignments = 0;
context.Sevago.Services.qc.subscribe((record) => {
  assert.equal(record.state, "in");
  assert.equal(record.receivedAt, null);
  assert.equal(record.runSince, null);
  assignments++;
});
await context.Sevago.Services.qc.assign(s, Mock.workers[0]);
assert.equal(assignments, 1);
s.online = false;
await assert.rejects(context.Sevago.Services.qc.assign(s, Mock.workers[0]));
console.log(
  "PASS Core receiving/pause: assigned≠IN≠ON, configured quantity/precision/tolerance/unit/source checks, no duplicate IN, execution immutable, single PAUSE session, task reuse, resume guard, QC assignment events.",
);
