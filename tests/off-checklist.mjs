// Simplified OFF Checklist · rules of the shared OFF model (no browser).
// 2 steps only, reason validation, configured criteria (never hardcoded),
// no default "Đạt", automatic conclusion, defect quantity only on failure when
// configured (never inferred), fail policy, migration of old 4-step drafts.
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const context = {
  window: {},
  console,
  setTimeout,
  performance,
  document: { addEventListener() {}, removeEventListener() {} },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
};
context.window = context;
vm.createContext(context);
for (const f of ["mock-data", "core", "execution-config", "off-form"])
  vm.runInContext(fs.readFileSync("src/" + f + ".js", "utf8"), context);
const { Off } = context.Sevago;
const s = { revision: 1 };
const criterion = (step, extra = {}) => ({
  step,
  name: "Tiêu chí " + step,
  description: "Mô tả " + step,
  ...extra,
});
const bag = (off = {}, checklists, extra = {}) => ({
  id: "B-1",
  wc: "B4",
  item: "R_TEST",
  name: "Nhẫn",
  state: "on",
  qty: 4,
  receivedQty: 4,
  operation: {
    off: {
      reasons: ["Hoàn thành công đoạn", "Khác"],
      partialOff: false,
      checklistFailPolicy: "require-note",
      ...off,
    },
    checklists: checklists ?? [
      {
        id: "CL",
        title: "Nhóm A",
        appliesTo: { items: "*" },
        criteria: [
          criterion(2, { okImages: ["a.png", "b.png"], ngImage: "c.png" }),
          criterion(1, { group: "Nhóm riêng" }),
          criterion(3),
        ],
      },
    ],
  },
  ...extra,
});

// 2 steps, no intermediate confirmation.
assert.deepEqual([...Off.steps()], ["result", "checklist"]);
let b = bag(),
  d = Off.create(s, b);
assert.equal(d.step, "result");
assert.equal("good" in d, false, "no good quantity at step 1");
assert.deepEqual({ ...d.results }, {}, "no default Đạt");

// Step 1 validation.
assert.match(Off.validateReason(s, b, d)[0], /lý do OFF/);
d.reason = "Khác";
assert.match(Off.validateReason(s, b, d).join(), /Lý do khác cần ghi chú/);
d.note = "Chuyển sửa";
assert.deepEqual([...Off.validateReason(s, b, d)], []);

// Criteria come from configuration: count, order, group and images.
const list = Off.criteria(s, b);
assert.deepEqual(
  list.map((c) => c.step),
  [1, 2, 3],
);
assert.equal(list[0].checklist, "Nhóm riêng");
assert.equal(list[1].checklist, "Nhóm A");
assert.deepEqual([...list[1].okImages], ["a.png", "b.png"]);
assert.deepEqual([...list[1].ngImages], ["c.png"]);
assert.deepEqual([...list[2].okImages], []);

// Conclusion: pending → ok → ng; results can change before completing.
assert.equal(Off.conclusion(s, b, d).kind, "pending");
assert.match(Off.validate(s, b, d).join(), /còn 3 tiêu chí/);
for (const c of list) d.results[c.key] = "ok";
assert.equal(Off.conclusion(s, b, d).kind, "ok");
assert.deepEqual([...Off.validate(s, b, d)], []);
assert.deepEqual({ ...Off.quantities(s, b, d) }, { qty: 4, good: 4, ng: 0 });
d.results[list[2].key] = "ng";
assert.equal(Off.conclusion(s, b, d).kind, "ng");
assert.equal(Off.conclusion(s, b, d).failed, 1);
d.results[list[2].key] = "ok";
assert.equal(Off.conclusion(s, b, d).kind, "ok", "result changed back");

// Defect quantity: not configured → never asked, never inferred.
d.results[list[0].key] = "ng";
d.results[list[1].key] = "ng";
assert.equal(Off.asksDefectQty(s, b, d), false);
d.note = "";
assert.match(Off.validate(s, b, d).join(), /ghi chú nguyên nhân/);
d.note = "Đã xử lý";
assert.deepEqual([...Off.validate(s, b, d)], []);
assert.deepEqual(
  { ...Off.quantities(s, b, d) },
  { qty: 4, good: 4, ng: 0 },
  "2 failed criteria do not mean 2 defective pieces",
);

// Defect quantity configured "on-fail": asked only when something fails.
b = bag({ defectQty: "on-fail" });
d = Off.create(s, b);
d.reason = "Hoàn thành công đoạn";
for (const c of Off.criteria(s, b)) d.results[c.key] = "ok";
assert.equal(Off.asksDefectQty(s, b, d), false);
assert.deepEqual([...Off.validate(s, b, d)], []);
d.results[Off.criteria(s, b)[0].key] = "ng";
d.note = "Trầy";
assert.equal(Off.asksDefectQty(s, b, d), true);
assert.match(Off.validate(s, b, d).join(), /số chiếc lỗi \(0 – 4\)/);
d.ng = "5";
assert.match(Off.validate(s, b, d).join(), /số chiếc lỗi/);
d.ng = "1";
assert.deepEqual([...Off.validate(s, b, d)], []);
assert.deepEqual({ ...Off.quantities(s, b, d) }, { qty: 4, good: 3, ng: 1 });

// Fail policy "block": cannot complete OFF with a failed criterion.
b = bag({ checklistFailPolicy: "block" });
d = Off.create(s, b);
d.reason = "Hoàn thành công đoạn";
d.note = "x";
for (const c of Off.criteria(s, b)) d.results[c.key] = "ng";
assert.match(Off.validate(s, b, d).join(), /chưa được OFF theo cấu hình/);

// No checklist configured for the operation / product.
b = bag({}, []);
d = Off.create(s, b);
d.reason = "Hoàn thành công đoạn";
assert.equal(Off.conclusion(s, b, d).kind, "none");
assert.deepEqual([...Off.validate(s, b, d)], []);
b = bag({}, [
  {
    id: "OTHER",
    title: "Khác",
    appliesTo: { items: ["R_OTHER"] },
    criteria: [criterion(1)],
  },
]);
assert.equal(Off.criteria(s, b).length, 0, "checklist matched by product");

// Child Bags: scope chosen at step 1; partial needs configuration.
b = bag({}, undefined, {
  childBags: [
    { id: "C1", qty: 1, state: "open" },
    { id: "C2", qty: 3, state: "open" },
  ],
});
d = Off.create(s, b);
d.reason = "Hoàn thành công đoạn";
assert.equal(Off.scope(b, d).kind, "full");
d.children = ["C1"];
assert.equal(Off.scope(b, d).qty, 1);
assert.match(Off.validateReason(s, b, d).join(), /OFF từng phần/);
d.children = [];
assert.match(Off.validateReason(s, b, d).join(), /Chọn Bag con/);

// Drafts saved by the former 4-step form keep working.
for (const [from, to] of [
  ["children", "result"],
  ["review", "checklist"],
  ["bogus", "result"],
])
  assert.equal(Off.normalize({ step: from, results: {} }).step, to);

// Bag must still be ON.
b = bag({}, undefined, { state: "pause" });
d = Off.create(s, b);
d.reason = "Hoàn thành công đoạn";
assert.match(Off.validateReason(s, b, d).join(), /Chỉ OFF Bag đang gia công/);

console.log(
  "PASS off-checklist: 2 steps, reason / Khác note, configured criteria (order, group, multi images), no default Đạt, conclusion pending/ok/ng/none, editable results, defect qty only on fail when configured (never inferred), block policy, product matching, child scope, old-draft migration.",
);
