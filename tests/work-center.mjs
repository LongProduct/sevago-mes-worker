// Work Center configuration & real MES data alignment (1024 × 600).
// Resolver, formatting, station scoping, scenarios A–E, >500 Bags.
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadPlaywright } from "./playwright.mjs";
import { openRow, hidScan, systemLogin } from "./helpers.mjs";
const pw = loadPlaywright(),
  engine = process.env.BROWSER || "chromium";
const browser = await pw[engine].launch({
  headless: true,
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
});
const page = await browser.newPage({
  viewport: { width: 1024, height: 600 },
  ...(engine === "chromium" ? { hasTouch: true } : {}),
});
const url = process.env.APP_URL || "http://127.0.0.1:4173/";
const shots = process.env.WC_SHOTS || "";
if (shots) fs.mkdirSync(shots, { recursive: true });
const shot = (name) =>
  shots ? page.screenshot({ path: `${shots}/${name}.png` }) : null;
const key = "sevago-mes-worker-demo-v3";
const WAX = "K6-1164031366-0002";
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const S = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const A = (a) => page.locator(`[data-action="${a}"]`).first().click();
const bagOf = async (id) => (await S()).bags.find((b) => b.id === id);
const patch = async (fn, arg) => {
  await page.evaluate(
    ({ key, fn, arg }) => {
      const s = JSON.parse(localStorage.getItem(key));
      new Function("s", "arg", fn)(s, arg);
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, fn, arg },
  );
  await page.reload();
  await page.locator("#bag-rows").waitFor();
};
async function loginWorker(code = "06312") {
  await page.locator("[name=employee]").fill(code);
  await page.locator("button[type=submit]").click();
}
// Demo provisioning: assign the kiosk to another station (ends the session).
async function station(wc, worker = "06312") {
  await A("demo");
  await A("kiosk");
  await page
    .locator(`#dialog [name=station] ~ .choices [data-value="${wc}"]`)
    .click();
  await page.locator('#dialog button[type="submit"]').click();
  await page.locator("[name=employee]").waitFor();
  if (worker) {
    await loginWorker(worker);
    await page.locator("#bag-rows").waitFor();
  }
}
const visibleText = () => page.locator("main").innerText();

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page);
await loginWorker();
await page.locator("#bag-rows").waitFor();

// ---------- 1 · Resolver + formatting (no hardcoding by WC name) ----------
const r = await page.evaluate((WAX) => {
  const s = JSON.parse(localStorage.getItem("sevago-mes-worker-demo-v3")),
    C = Sevago.Config,
    F = Sevago.Format,
    bag = (id) => s.bags.find((b) => b.id === id);
  const wax = C.resolve(s, bag("K6F-F1821736-01935")),
    stone = C.resolve(s, bag("SO-261100012")),
    mach = C.resolve(s, bag("MC-DEMO-0001")),
    b4 = C.resolve(s, bag("381746438"));
  // Missing config: an unknown Work Center never skips validation.
  const missing = C.resolve(s, { ...bag("381746438"), wc: "WC-UNKNOWN" });
  return {
    wax: {
      name: wax.wc.name,
      std: wax.wc.standardCode,
      unit: wax.wc.productionUnit,
      line: wax.wc.line,
      mode: wax.executionMode,
      machine: wax.machine.applicable,
      workflow: wax.workflow,
      phases: wax.requiredPhases,
      in: wax.in.mode,
      reasons: wax.in.reasons.length,
      out: wax.out.weightMode,
      sup: wax.out.mcSupervisor,
      partial: wax.out.partial.state,
      material: wax.control.materialControl.state,
      scrap: wax.control.scrapWeight.state,
      fields: wax.fields.map(([k]) => k),
    },
    stone: { in: stone.in.mode, out: stone.out.weightMode },
    mach: {
      workflow: mach.workflow,
      machine: mach.machine.applicable,
      id: mach.machine.id,
    },
    b4: { out: b4.out.weightMode, machine: b4.machine.id },
    missing: {
      in: missing.in.missing,
      out: missing.out.missing,
      reject: missing.in.allowReject,
      list: missing.missing,
    },
    fmt: [
      F.weight(4.213, "lượng"),
      F.weight(1, "lượng"),
      F.weight(null, "g"),
      F.weight(0, "g"),
      F.weight(12.5, ""),
      F.qty(4, "pcs"),
      F.qty(0, "pcs"),
      F.qty(null),
      F.tri({ state: "na" }),
      F.tri({ state: "disabled" }),
      F.tri(undefined),
      F.text(0),
      F.text(null),
    ],
    sup: ["K6F-F1821736-01935", "06312", "MC-021", "ZZZ-999", ""].map(
      (c) => C.checkSupervisor(s, c).code || "ok",
    ),
  };
}, WAX);
assert.deepEqual(r.wax, {
  name: "Wax setting",
  std: "WC-0006",
  unit: "Xưởng Wax - Resin",
  line: "Sáp 1",
  mode: { value: "HUMAN_ONLY", source: "work-center" },
  machine: false,
  // Required Phases (IN, OUT) are master data, not the workflow.
  workflow: ["IN", "ON", "OFF", "OUT"],
  phases: ["IN", "OUT"],
  in: "handover",
  reasons: 14,
  out: "none",
  sup: "required",
  partial: "unknown",
  material: "disabled",
  scrap: "na",
  fields: ["Loại Bag", "Mã sản phẩm"],
});
assert.deepEqual(r.stone, { in: "mc-weight", out: "mc" });
assert.deepEqual(r.mach, {
  workflow: ["IN", "SETUP", "ON", "OFF", "OUT"],
  machine: true,
  id: "M-2201",
});
assert.deepEqual(r.b4, { out: "station", machine: "M-1233" });
assert.deepEqual(r.missing, {
  in: true,
  out: true,
  reject: false,
  list: ["in", "out"],
});
assert.deepEqual(r.fmt, [
  "4.2130 Lượng",
  "1.0000 Lượng",
  "—",
  "0.0000 Lượng",
  "12.5000 Lượng",
  "4 chiếc",
  "0 chiếc",
  "—",
  "N/A",
  "Tắt",
  "Chưa xác định",
  "0",
  "—",
]);
assert.deepEqual(r.sup, ["bag-code", "self", "ok", "not-found", "empty"]);

// ---------- 2 · Station scoping ----------
// B4 station: the Work Center scenario Bags are not in this list.
assert.equal(await page.locator('tr[data-id="K6F-F1821736-01935"]').count(), 0);
await hidScan(page, "K6F-F1821736-01935");
assert.match(
  await page.locator("body").innerText(),
  /thuộc công đoạn K6-1164031366-0002/,
  "Bag of another Work Center refused at this station",
);
await page.locator("#dialog").evaluate((d) => d.open && d.close());
// Kiosk re-provisioned to the Wax setting station.
await station(WAX, null);
// 05679 is not qualified for Wax setting.
await loginWorker("05679");
await page.waitForTimeout(400);
assert.match(await page.locator("body").innerText(), /quyền|Workcenter/);
await page.locator("[name=employee]").fill("");
await loginWorker("06312");
await page.locator("#bag-rows").waitFor();
assert.equal(await page.locator("#bag-rows tr[data-id]").count(), 11);
const head = await page.locator(".topbar .location").innerText();
assert.match(head, /Sáp 1/);
assert.match(head, /Chỉ người/);
assert.doesNotMatch(head, /Seat|M-1233/);
await shot("01-wax-list");

// ---------- 3 · Scenario A · Wax setting (WC-0006) ----------
// Row tap + verification scan opens Bag Detail (a free scan of a Bag
// chưa IN opens the Receiving Interface · tests/smart-scan.mjs).
await openRow(page, "K6F-F1821736-01935");
await page.locator("main.exec-v6").waitFor();
let t = await visibleText();
assert.equal(
  await page.locator(".product-head h2").innerText(),
  "K6-ITEM",
  "title falls back to the product code",
);
await page
  .locator('.image-slot[data-media-demo="true"][data-media-state="ready"]')
  .waitFor();
assert.equal(await page.locator(".product-image img").count(), 1);
assert.match(
  await page.locator(".product-photo-label").innerText(),
  /Ảnh mẫu Demo/,
);
assert.equal(
  await page.locator(".operation-heading h2").innerText(),
  "Wax setting",
);
const meta = await page.locator(".operation-heading p").innerText();
for (const x of ["WC-0006", "Xưởng Wax - Resin", "Sáp 1", WAX, "Chỉ người"])
  assert.ok(meta.includes(x), "meta " + x);
assert.doesNotMatch(meta, /Máy|Seat/);
assert.match(t, /1\s+chiếc/);
assert.match(t, /1\.0000\s+Lượng/);
assert.match(t, /01:00/, "raw standard time shown");
assert.doesNotMatch(t, /Vượt thời gian/);
assert.doesNotMatch(t, /Mã Item cũ|Nhóm Bag|Hàm lượng|undefined|null|NaN/);
assert.doesNotMatch(t, /\bgram\b|\d g\b/, "no gram default");
const bar = await page.locator(".execution-action-bar .btn").allInnerTexts();
assert.deepEqual(
  bar.map((x) => x.trim()),
  ["Tiếp nhận · IN"],
);
await shot("02-wax-detail-in");
// Info drawer: continuous groups, no admin master data.
await A("info");
const info = await page.locator("#dialog").innerText();
assert.match(info, /Wax setting · WC-0006 · K6-1164031366-0002/);
assert.match(info, /Xưởng Wax - Resin · Sáp 1/);
assert.doesNotMatch(
  info,
  /3a2113f2|Headcount|Utilization|Người tạo|undefined|null|NaN/,
);
await page.locator("#dialog").evaluate((d) => d.close());
await A("receive");
await page.locator("#dialog.receive-modal[open]").waitFor();
t = await page.locator("#dialog").innerText();
for (const x of [
  "K6F-F1821736-01935",
  "HTJ_ORDER · Wax setting",
  "Đã xác thực Barcode",
  "Số lượng bàn giao",
  "1 chiếc",
  "Trọng lượng trước IN",
  "1.0000 Lượng",
  "Từ chối IN",
  "Xác nhận IN",
])
  assert.ok(t.includes(x), "IN modal " + x);
assert.doesNotMatch(t, /MC ghi nhận/, "Wax IN does not use MC weight");
await shot("03-wax-in-modal");
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(500);
assert.equal((await bagOf("K6F-F1821736-01935")).state, "ready");
assert.equal((await bagOf("K6F-F1821736-01935")).runSince, null, "no auto ON");
assert.deepEqual(
  (await page.locator(".execution-action-bar .btn").allInnerTexts()).map((x) =>
    x.trim(),
  ),
  ["Bắt đầu · ON"],
);
// ON → standard labels PAUSE + OFF.
await A("start");
await page.locator('#dialog button[type="submit"]').click();
await page.waitForTimeout(500);
assert.equal((await bagOf("K6F-F1821736-01935")).state, "on");
assert.deepEqual(
  (await page.locator(".execution-action-bar .btn").allInnerTexts()).map((x) =>
    x.trim(),
  ),
  ["PAUSE", "OFF"],
);
// Fast-forward to OFF (OFF form covered by list-batch-off / execution-v6).
await patch(
  `const b=s.bags.find(b=>b.id==="K6F-F1821736-01935");Object.assign(b,{state:"off",runSince:null,runMs:600000,offAt:Date.now(),good:1,ng:0});`,
);
await openRow(page, "K6F-F1821736-01935");
await page.locator("main.exec-v6").waitFor();
assert.deepEqual(
  (await page.locator(".execution-action-bar .btn").allInnerTexts()).map((x) =>
    x.trim(),
  ),
  ["Bàn giao · OUT"],
  "no weighing action for a no-weighing OUT",
);
assert.match(await visibleText(), /OUT không yêu cầu cân/);
// Material Control off ≠ no business actions (config-driven).
const ctx = await page
  .locator(".context-actions [data-action]")
  .evaluateAll((x) => x.map((e) => e.dataset.action));
assert.ok(ctx.includes("broken-request") && ctx.includes("mc-weigh"), ctx);
await A("handoff");
await page.locator("#dialog.out-modal[open]").waitFor();
t = await page.locator("#dialog").innerText();
assert.match(t, /Không yêu cầu cân/);
assert.match(t, /Chưa quét mã MC giám sát/);
assert.ok(await page.locator("#confirm-out").isDisabled(), "MC required");
// A Bag code is never accepted as MC code.
await hidScan(page, "K6F-F1821736-01842");
assert.match(await page.locator("#dialog .form-error").innerText(), /mã Bag/);
assert.ok(await page.locator("#confirm-out").isDisabled());
// The logged-in worker cannot supervise their own OUT.
await page.locator("[name=mcSupervisor]").fill("06312");
await page.locator("#confirm-out").click();
await page.waitForTimeout(300);
assert.match(
  await page.locator("#dialog .form-error").innerText(),
  /tự giám sát/,
);
assert.equal((await bagOf("K6F-F1821736-01935")).state, "off");
await hidScan(page, "MC-021");
assert.match(
  await page.locator("#dialog .out-sup-status").innerText(),
  /Đã xác thực · MC-021/,
);
await shot("04-wax-out-modal");
await page.locator("#confirm-out").click();
await page.locator("#bag-rows").waitFor();
await page.waitForTimeout(300);
assert.match(await page.locator("#toast").innerText(), /Bag OUT thành công/);
const outBag = await bagOf("K6F-F1821736-01935");
assert.equal(outBag.state, "out");
assert.equal(outBag.outCheck.supervisorId, "MC-021");
assert.equal(outBag.outCheck.weightMode, "none");
const audit = (await S()).auditLog || [];
assert.ok(
  JSON.stringify(audit).includes("out-supervisor-failed"),
  "failed supervisor scans audited",
);

// ---------- 4 · Scenario B · Stone check (MC weight, Reject IN) ----------
await station("WC-0137");
// Row tap + verification scan opens Bag Detail (a free scan of a Bag
// chưa IN opens the Receiving Interface · tests/smart-scan.mjs).
await openRow(page, "SO-261100012");
await page.locator("main.exec-v6").waitFor();
await A("receive");
await page.locator("#dialog.receive-modal[open]").waitFor();
t = await page.locator("#dialog").innerText();
for (const x of [
  "SALES_ORDER · Stone check",
  "4 chiếc",
  "4.2130 Lượng",
  "Sử dụng trọng lượng do MC ghi nhận.",
])
  assert.ok(t.includes(x), "Stone IN " + x);
await A("rj-open");
assert.equal(await page.locator("#dialog .rj-option").count(), 14);
await page.locator("[name=rejectSearch]").fill("cast");
if (await page.locator('#virtual-keyboard [data-key="ok"]').isVisible())
  await page.locator('#virtual-keyboard [data-key="ok"]').click();
assert.equal(await page.locator("#dialog .rj-option:visible").count(), 3);
await page.locator('[data-action="rj-pick"][data-value="RJ13"]').click();
assert.ok(await page.locator("#confirm-reject-in").isEnabled());
assert.equal(await page.locator("dialog[open]").count(), 1, "no stacked modal");
await shot("05-stone-reject-in");
await A("rj-back");
assert.ok(await page.locator("#confirm-batch-in").isVisible());
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(500);
assert.equal((await bagOf("SO-261100012")).state, "ready");
await patch(
  `const b=s.bags.find(b=>b.id==="SO-261100012");Object.assign(b,{state:"off",offAt:Date.now(),good:4,ng:0});`,
);
await openRow(page, "SO-261100012");
await A("handoff");
await page.waitForTimeout(200);
assert.match(
  await page.locator("body").innerText(),
  /trọng lượng do MC xác nhận/,
  "MC-weight OUT needs MC data",
);
assert.equal((await bagOf("SO-261100012")).state, "off");
await page.locator("#dialog").evaluate((d) => d.open && d.close());

// ---------- 5 · Scenario C · Machine Work Center (synthetic, SETUP) ----------
await station("WC-M01");
// Row tap + verification scan opens Bag Detail (a free scan of a Bag
// chưa IN opens the Receiving Interface · tests/smart-scan.mjs).
await openRow(page, "MC-DEMO-0001");
await page.locator("main.exec-v6").waitFor();
assert.match(
  await page.locator(".operation-heading p").innerText(),
  /Máy M-2201/,
);
assert.equal(await page.locator('.chevron-step[data-step="SETUP"]').count(), 1);
await A("receive");
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(500);
assert.deepEqual(
  (await page.locator(".execution-action-bar .btn").allInnerTexts()).map((x) =>
    x.trim(),
  ),
  ["Bắt đầu SETUP"],
);
await shot("06-machine-ready");

// ---------- 6 · Scenario E · Missing data + long codes ----------
const LONG = "K6F-F1821736-LONGCODE-0000987650001-REWORK";
await A("back");
await page.locator("#bag-rows").waitFor();
if (await page.locator("[data-action=clear-search]").isVisible())
  await A("clear-search");
await openRow(page, LONG);
await page.locator("main.exec-v6").waitFor();
t = await visibleText();
assert.doesNotMatch(t, /undefined|null|NaN/);
assert.equal(await page.locator(".product-image.is-empty").count(), 1);
assert.match(t, /—/, "missing weight shown as —");
const titleBox = await page.locator(".product-head h2").boundingBox(),
  infoBox = await page.locator(".execution-information").boundingBox();
assert.ok(
  titleBox.x + titleBox.width <= infoBox.x + 1,
  "long product code stays inside the product panel",
);
await shot("07a-missing-data");
await A("show-code");
assert.match(
  await page.locator("#dialog .code-full").innerText(),
  /K6-ITEM-VERY-LONG-PRODUCT-CODE-0000000000987650001-ABCDEFG/,
);
const fits = await page.evaluate(
  () => document.documentElement.scrollWidth <= innerWidth,
);
assert.ok(fits, "no horizontal page scroll with long codes");
await shot("07-missing-data");
await page.locator("#dialog").evaluate((d) => d.open && d.close());

// ---------- 7 · > 500 Bags ----------
await station("B4");
await patch(`
  const tpl = s.bags.find((b) => b.id === "381746431");
  for (let i = 0; i < 600; i++)
    s.bags.push({ ...JSON.parse(JSON.stringify(tpl)), id: "PERF-" + String(i).padStart(4, "0"), state: i % 3 ? "in" : "ready", events: [] });
`);
const t0 = Date.now();
await page.locator("[data-action=refresh]").click();
await page.waitForFunction(
  () => !document.querySelector(".refresh-button.is-loading"),
);
const refreshMs = Date.now() - t0;
const rows = await page.locator("#bag-rows tr[data-id]").count();
assert.ok(rows >= 500, "rows " + rows);
const t1 = Date.now();
await page.locator("#bag-search").fill("PERF-0599");
await page.waitForTimeout(350);
const searchMs = Date.now() - t1 - 350;
assert.equal(await page.locator("#bag-rows tr[data-id]").count(), 1);
assert.ok(refreshMs < 2500, "refresh " + refreshMs + "ms");
assert.ok(searchMs < 800, "search " + searchMs + "ms");

assert.deepEqual(errors, []);
await browser.close();
console.log(
  `PASS Work Center config (${engine}): resolver / tri-state / format, station scoping, A Wax (IN → ON → OFF → OUT no weighing + MC supervisor), B Stone (MC weight, Reject IN reasons), C machine SETUP, E missing data, ${rows} rows · refresh ${refreshMs}ms · search ${searchMs}ms.`,
);
