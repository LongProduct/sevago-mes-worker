import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const ctx = {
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
ctx.window = ctx;
vm.createContext(ctx);
for (const f of [
  "mock-data",
  "core",
  "execution-config",
  "services",
  "scan-first",
  "receiving",
  "batch-in",
])
  vm.runInContext(fs.readFileSync(`src/${f}.js`, "utf8"), ctx);
const { Mock: M, Core: C, Scan, Receiving: R, BatchIn: B } = ctx.Sevago;
const plain = (x) => JSON.parse(JSON.stringify(x));
const expected = [
  "K6F-F1821736-01935",
  "K6F-F1821736-01842",
  "K6F-F1821736-01787",
  "K6F-F1821736-01742",
  "K6F-F1821736-01707",
  "K6F-F1821736-01633",
  "K6F-F1821736-01530",
  "K6F-F1821736-01476",
  "K6F-F1821736-01335",
  "K6F-F1821736-01249",
  "K6F-F1821736-01208",
];
assert.deepEqual(plain(M.waxBagCodes), expected);
const wax = M.scenarioBags().filter((b) => b.wc === M.waxWc);
assert.deepEqual(plain(wax.map((b) => b.id)), expected);
for (const b of wax) {
  assert.equal(b.item, "K6-ITEM");
  assert.equal(b.bagType, "HTJ_ORDER");
  assert.equal(b.originalMesStatus, "Đã điều phối");
  assert.equal(b.state, "in");
  for (const k of [
    "name",
    "purity",
    "color",
    "mo",
    "priority",
    "bagCategory",
    "bagGroup",
    "assignedAt",
  ])
    assert.equal(b[k], null, k);
  assert.equal(b.dataOrigin, "mes-reference");
}
for (const b of wax.slice(1))
  for (const k of ["qty", "input", "previousWeight", "weightUnit"])
    assert.equal(b[k], null, k);
const s = C.load(() => ({
  modelVersion: 3,
  bags: wax,
  requests: [],
  nextRequest: 1,
  online: true,
  notifications: [],
  settings: { device: { ...M.stations[M.waxWc] }, model: "HUMAN_ONLY" },
}));
s.auth = {
  authenticated: true,
  workspaceConfirmed: true,
  workerId: "06312",
  locked: false,
};
assert.equal(C.assigned(s).length, 11);
for (const b of C.assigned(s))
  assert.equal(Scan.validate(s, b.id).bag.id, b.id);
for (const [raw, state] of Object.entries(M.mesStatusStates))
  assert.equal(
    C.bagGroup({ state }),
    { in: "in", ready: "waiting", on: "active", off: "off", out: "out" }[state],
    raw,
  );
Scan.mark(s, s.bags[0], "scan");
R.confirm(s, s.bags[0], 0);
assert.equal(s.bags[0].state, "ready");
assert.equal(s.bags[0].id, expected[0]);
assert.equal(s.bags[0].originalMesStatus, "Đã điều phối");
const t = B.totals(s, B.create(s, expected.slice(0, 2)));
assert.equal(t.qty, null);
assert.equal(
  t.weightMissing,
  true,
  "unknown measurements do not become zero in totals",
);
const gen = M.assignedBag(s, C.worker(s));
assert.match(gen.id, /^SYNTHETIC-WAX-/);
assert.equal(gen.dataLabel, "Synthetic Demo Data");
assert.equal(gen.name, null);
assert.equal(gen.purity, null);
assert.equal(gen.color, null);
const mc = await ctx.Sevago.Services.mc.receive(s, C.worker(s), {
  bags: [s.bags[0]],
});
assert.equal(mc.rows[0].bagId, expected[0]);
assert.equal(mc.unit, "lượng");
assert.equal(mc.precision, 4);
assert.equal(s.bags[0].state, "ready", "MC feed never changes Bag state");
const cfg = ctx.Sevago.Config.resolve(s, s.bags[0]);
assert.equal(cfg.wc.standardCode, "WC-0006");
assert.equal(cfg.wc.productionUnit, "Xưởng Wax - Resin");
assert.equal(cfg.wc.line, "Sáp 1");
assert.equal(cfg.executionMode.value, "HUMAN_ONLY");
assert.equal(cfg.machine.applicable, false);
// Migration must keep state, timer, saved station and every linked identity.
const old = {
  modelVersion: 3,
  bags: [
    {
      ...plain(wax[1]),
      src: "mes-screenshot (code) · synthetic (qty / weight)",
      qty: 3,
      input: 1.12,
      previousWeight: 1.12,
      weightUnit: "lượng",
    },
    {
      ...plain(wax[0]),
      id: "381760001",
      state: "on",
      receivedAt: 100,
      runSince: 200,
      startedAt: 150,
      runMs: 800,
      events: [{ at: 300, text: "Bag 381760001 đang ON" }],
    },
  ],
  settings: { device: { ...M.stations.B4 } },
  currentId: "381760001",
  activeExecutionBagId: "381760001",
  requests: [{ bagId: "381760001" }],
  scanVerifications: { 381760001: { at: 999 } },
  offDrafts: { 381760001: { bagId: "381760001" } },
};
M.alignBagData(old);
const migrated = old.bags[1];
assert.equal(
  migrated.id,
  "381760001",
  "saved production identity is immutable",
);
assert.equal(migrated.dataLabel, "Synthetic Demo Data");
assert.equal(migrated.state, "on");
assert.equal(migrated.runSince, 200);
assert.equal(migrated.runMs, 800);
assert.equal(migrated.startedAt, 150);
assert.equal(old.currentId, migrated.id);
assert.equal(old.activeExecutionBagId, migrated.id);
assert.equal(old.requests[0].bagId, migrated.id);
assert.ok(old.scanVerifications[migrated.id]);
assert.equal(old.offDrafts[migrated.id].bagId, migrated.id);
assert.ok(migrated.events[0].text.includes(migrated.id));
assert.equal(old.settings.device.wc, "B4");
assert.equal(old.bags[0].qty, null);
assert.equal(old.bags[0].previousWeight, null);
const once = JSON.stringify(old);
M.alignBagData(old);
assert.equal(JSON.stringify(old), once, "migration idempotent");
const saved = {
  bags: [
    {
      ...plain(wax[1]),
      src: "mes-screenshot (code) · synthetic (qty / weight)",
      state: "pause",
      receivedAt: 100,
      qty: 3,
      input: 1.12,
      previousWeight: 1.12,
      pauseSince: 500,
      pauseMs: 88,
    },
  ],
  settings: {},
};
M.alignBagData(saved);
assert.equal(saved.bags[0].qty, 3);
assert.equal(saved.bags[0].input, 1.12);
assert.equal(saved.bags[0].pauseSince, 500);
assert.equal(saved.bags[0].pauseMs, 88);
console.log(
  "PASS MES data: exact 11 identifiers, metadata/unknown fields, status mapping, shared scan/IN identities, null-safe totals, synthetic labels, idempotent migration preserving identities/linked contexts and production clocks.",
);
