import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const memory = new Map();
const context = {
  window: {},
  console,
  setTimeout,
  performance,
  document: { addEventListener() {}, removeEventListener() {} },
  localStorage: {
    setItem: (k, v) => memory.set(k, v),
    getItem: (k) => memory.get(k) || null,
    removeItem: (k) => memory.delete(k),
  },
};
context.window = context;
vm.createContext(context);
for (const file of [
  "src/mock-data.js",
  "src/core.js",
  "src/execution-config.js",
  "src/services.js",
  "src/receiving.js",
  "src/pause-actions.js",
])
  vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: file });
const { Core, Mock, Services } = context.Sevago;
const fallback = () => ({
  version: 1,
  currentId: "381746438",
  bags: [
    "381746431",
    "381746432",
    "381746433",
    "381746434",
    "381746435",
    "381746438",
    "381746439",
    "381746440",
  ].map((id, i) => ({
    id,
    state: i < 5 ? "out" : "in",
    wc: "B4",
    qty: 3,
    input: 12.5,
    previousWeight: 12.5,
    events: [],
    runMs: 0,
    pauseMs: 0,
  })),
  requests: [],
  nextRequest: 1,
  notifications: [],
  online: true,
});
const legacyWeight = Mock.enrich({
  id: "old",
  weighing: { output: 12.35, recovery: 0.12, at: 100 },
});
assert.equal(legacyWeight.weights.length, 2);
assert.equal(legacyWeight.weights[0].value, 12.35);
assert.equal(Mock.enrich(legacyWeight).weights.length, 2);
const s = Core.load(fallback);
// 36 legacy fixtures + independent demo lists of 05679 (16) and 00887 (12).
assert.equal(s.bags.length, 92); // 36 B4 + 16 + 12 other workers + 14 Work Center scenarios + 14 station workers
assert.equal(s.bags.filter((b) => b.ownerId === "05679").length, 16);
assert.equal(s.bags.filter((b) => b.ownerId === "00887").length, 12);
assert.equal(Core.assigned(s).length, 30);
assert.throws(() => Core.assertBag(s, s.bags[5]), /xác thực/);
s.auth = {
  authenticated: true,
  workspaceConfirmed: true,
  workerId: "06312",
  locked: false,
};
const b = s.bags[5];
Core.assertBag(s, b, "execute");
assert.throws(() => Core.assertBag(s, s.bags[31], "execute"), /phạm vi/);
assert.throws(() => Core.assertBag(s, s.bags[30], "execute"), /công đoạn/);
assert.throws(() => Core.assertBag(s, s.bags[29], "execute"), /hợp lệ/);
assert.throws(() => Core.assertBag(s, s.bags[0], "execute"), /OUT/);
Core.validateState(s, b, "ready");
assert.throws(() => Core.validateState(s, b, "out"), /Không được/);
b.state = "on";
assert.throws(() => Core.assertBag(s, s.bags[6], "execute"), /tuần tự/);
for (const value of ["NaN", "-1", "1e3", "Infinity", "1.2345", ""])
  assert.throws(() => Core.numeric(value));
assert.equal(Core.numeric("12.500"), 12.5);
assert.throws(() => Core.numeric("1.2", { integer: true }));
assert.throws(() => Core.numeric("4", { max: 3 }));
assert.equal(
  (await Services.auth.authenticate("NV001", "123456", s)).workerId,
  "06312",
);
await assert.rejects(Services.auth.authenticate("NV001", "bad", s));
await assert.rejects(
  Services.auth.authenticate("BLOCKED", "123456", s),
  /quyền/,
);
// Two-layer sessions: the mock backend checks both on every transaction.
const code = (c) => (e) => e.code === c;
await assert.rejects(
  Services.api.transact("no-session", s),
  code("auth-required"),
);
await assert.rejects(
  Services.auth.systemLogin("worker.demo", "bad", s),
  code("credentials"),
);
await assert.rejects(
  Services.auth.systemLogin("office.demo", "123456", s),
  code("module"),
);
await assert.rejects(
  Services.auth.systemLogin("locked.demo", "123456", s),
  code("account-locked"),
);
await assert.rejects(
  Services.auth.systemLogin("b5.demo", "123456", s),
  code("device"),
);
s.authSession = await Services.auth.systemLogin("worker.demo", "123456", s);
assert.ok(!JSON.stringify(s.authSession).includes("123456"), "no password");
assert.ok(!memory.get("sevago-mock-mes-sessions").includes("123456"));
await assert.rejects(
  Services.api.transact("no-worker", s),
  code("worker-session"),
);
const ws = await Services.auth.loginByCode("06312", s);
s.auth.sessionId = ws.sessionId;
s.auth.workerId = "05679"; // claim another identity under 06312's session
await assert.rejects(Services.api.transact("spoof", s), code("worker-session"));
s.auth.workerId = "06312";
Services.auth.expire(s);
await assert.rejects(Services.api.transact("expired", s), code("auth-expired"));
s.authSession = await Services.auth.systemLogin("worker.demo", "123456", s);
await assert.rejects(
  Services.api.transact("old-worker", s),
  code("worker-session"),
);
s.auth.sessionId = (await Services.auth.loginByCode("06312", s)).sessionId;
const [first, duplicate] = await Promise.all([
  Services.api.transact("duplicate", s),
  Services.api.transact("duplicate", s),
]);
assert.equal(first.id, duplicate.id);
Services.api.failNext();
await assert.rejects(Services.api.transact("failure", s), /từ chối/);
assert.equal((await Services.api.transact("failure", s)).ok, true);
s.devices.network = "disconnected";
await assert.rejects(Services.api.transact("offline", s), /kết nối/);
await assert.rejects(Services.api.list(s), /Không tải/);
await assert.rejects(Services.auth.authenticate("NV001", "123456", s));
s.devices.network = "connected";
s.devices.scale = "disconnected";
await assert.rejects(Services.scale.read(s, 12.5), /mất kết nối/);
s.devices.scale = "connected";
const reading = Services.scale.read(s, 12.5);
s.devices.scale = "disconnected";
await assert.rejects(reading, /Mất kết nối/);
Core.persist(s);
const restored = Core.load(fallback);
assert.equal(restored.bags[5].state, "on");
assert.ok(!JSON.stringify(restored).includes("123456"));
assert.equal(
  Mock.workers.filter((w) => w.permissions.includes("execute")).length,
  14, // + 05679, 00887, inactive 04410; US-12: 02468, 01001; stations: 03101, 03102, 04201
);
for (const worker of Mock.workers.filter((w) =>
  w.permissions.includes("execute"),
)) {
  s.auth.workerId = worker.id;
  assert.ok(
    Core.assigned(s).filter((b) =>
      ["on", "pause", "pending", "off", "setup"].includes(b.state),
    ).length <= 1,
  );
}

// V4: additional receiving has separate permission, scope and capacity checks.
s.auth.workerId = "06312";
b.state = "on";
const incoming = s.bags.find(
  (x) =>
    x.ownerId === "06312" &&
    x.wc === "B4" &&
    x.state === "in" &&
    x.valid &&
    x.id !== b.id,
);
const immutable = JSON.stringify({ active: s.currentId, bag: b });
Core.assertReceive(s, incoming);
assert.equal(JSON.stringify({ active: s.currentId, bag: b }), immutable);
s.settings.demoMultiIn = false;
assert.throws(() => Core.assertReceive(s, incoming), /Multi-IN/);
s.settings.demoMultiIn = true;
const originalPermissions = Mock.workers[0].permissions;
Mock.workers[0].permissions = originalPermissions.filter(
  (p) => p !== "multiIn",
);
assert.throws(() => Core.assertReceive(s, incoming), /Multi-IN/);
Mock.workers[0].permissions = originalPermissions;
s.settings.maxReceivedBags = 1;
assert.throws(() => Core.assertReceive(s, incoming), /giới hạn/);
s.settings.maxReceivedBags = 10;
assert.throws(() => Core.assertReceive(s, s.bags[31]), /phạm vi/);
assert.throws(() => Core.assertReceive(s, b), /tiếp nhận/);
assert.throws(() => Core.assertBag(s, incoming, "execute"), /tuần tự/);
assert.equal(
  Core.operation(s, { wc: "B4", operation: { weightPrecision: 4 } })
    .weightPrecision,
  4,
);
assert.equal(
  Core.operation(s, { wc: "B4", operation: { weightPrecision: 50 } })
    .weightPrecision,
  4,
);
// Unit comes from the Bag / config; else the project standard (Lượng),
// never gram.
assert.equal(Core.operation(s, { wc: "UNKNOWN-WC" }).weightUnit, "lượng");
assert.equal(
  Core.operation(s, { wc: "K6-1164031366-0002", weightUnit: "lượng" })
    .weightUnit,
  "lượng",
);
const wait = Core.waitTimes(
  {
    state: "pending",
    pauseMs: 15000,
    pendingMs: 5000,
    legacyWaitMs: 2000,
    pauseSince: 1000,
  },
  4000,
);
assert.deepEqual(JSON.parse(JSON.stringify(wait)), {
  pause: 8000,
  pending: 8000,
  legacy: 2000,
});
vm.runInContext(fs.readFileSync("src/execution-view.js", "utf8"), context);
assert.equal(
  context.Sevago.Execution.duration(31 * 3600000 + 62000),
  "31:01:02",
);

console.log(
  "PASS: scope, permissions, sequential guard, state machine, precision, auth, two-layer session checks (credentials / module / locked / device / expiry / worker spoofing), idempotency, offline, scale failure, persistence; 64 demo fixtures.",
);
