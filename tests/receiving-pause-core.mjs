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
  "execution-config",
  "services",
  "receiving",
  "scan-first",
  "pause-actions",
  "execution-view",
])
  vm.runInContext(fs.readFileSync("src/" + f + ".js", "utf8"), context);
const { Core, Mock, Receiving, Pause, Execution, Scan } = context.Sevago;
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
// Simplified IN: only scan verification + scope/state/permission; no weighing,
// no quantity / weight entry, no checkboxes; handover data never changes.
const handover = {
  qty: b.qty,
  input: b.input,
  previousWeight: b.previousWeight,
  weights: b.weights.length,
};
let check = Receiving.check(s, b);
assert.equal(check.ok, false, "IN needs a verified barcode");
assert.match(check.messages.join(" "), /Quét mã Bag/);
Scan.mark(s, b, "scan");
assert.equal(
  Receiving.check(s, b).ok,
  true,
  "scan verified → IN allowed without any entry",
);
const original = JSON.stringify({
  active: s.activeExecutionBagId,
  current: s.currentId,
  runSince: a.runSince,
  runMs: a.runMs,
  startedAt: a.startedAt,
});
const rev = b.receivingRevision ?? 0;
Receiving.confirm(s, b, rev);
assert.equal(b.state, "ready", "IN → ready, never ON");
assert.equal(b.startedAt, null);
assert.equal(b.runSince, null);
assert.equal(b.receivedQty, handover.qty, "received = handover quantity");
assert.equal(b.input, handover.input, "weight unchanged");
assert.equal(b.previousWeight, handover.previousWeight);
assert.equal(b.weights.length, handover.weights, "no fake weighing record");
assert.equal(b.receivingCheck.method, "scan-confirmed");
assert.equal(b.receivingCheck.workerId, "06312");
assert.ok(b.receivedAt > 0);
assert.equal(
  JSON.stringify({
    active: s.activeExecutionBagId,
    current: s.currentId,
    runSince: a.runSince,
    runMs: a.runMs,
    startedAt: a.startedAt,
  }),
  original,
  "active Bag / timer untouched",
);
assert.throws(() => Receiving.confirm(s, b, rev), "no duplicate IN");
// Stale handover revision, other worker's Bag and MES offline are rejected.
const c = s.bags.find((x) => x.state === "in");
Scan.mark(s, c, "scan");
assert.throws(
  () => Receiving.confirm(s, c, (c.receivingRevision ?? 0) + 1),
  /thay đổi/,
);
const other = { ...c, id: "X-OTHER", ownerId: "06313" };
s.bags.push(other);
Scan.mark(s, other, "scan");
assert.equal(Receiving.check(s, other).ok, false, "other worker's Bag");
s.bags.pop();
s.online = false;
assert.equal(Receiving.check(s, c).ok, false, "MES offline");
s.online = true;
assert.equal(Receiving.check(s, c).ok, true);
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
  "PASS Core receiving/pause: assigned≠IN≠ON, simplified IN (scan-verified confirm only, handover qty/weight unchanged, no fake weighing, stale revision / other worker / offline rejected, no duplicate IN), execution immutable, single PAUSE session, task reuse, resume guard, QC assignment events.",
);
