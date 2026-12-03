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
for (const file of ["src/mock-data.js", "src/core.js", "src/services.js"])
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
assert.equal(s.bags.length, 36);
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
  6,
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
console.log(
  "PASS: scope, permissions, sequential guard, state machine, precision, auth, idempotency, offline, scale failure, persistence; 36 demo fixtures.",
);
