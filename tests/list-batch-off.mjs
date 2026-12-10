// Batch IN & Quick OFF from the Bag list (1024 × 600): selection, shared Receiving
// model, shared OFF form with parent/child Bags and the configured checklist.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { openRow, openIncomingList, hidScan } from "./helpers.mjs";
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
const shots = process.env.SHOT_DIR || "/tmp";
const key = "sevago-mes-worker-demo-v3";
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const S = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const bagOf = async (id) => (await S()).bags.find((b) => b.id === id);
const A = async (a, extra = "") => {
  await page.locator(`[data-action="${a}"]${extra}`).first().click();
  await page.waitForTimeout(120);
};
async function keypad(name, value) {
  await page.locator(`[name="${name}"]`).click();
  await page.locator("[data-key=clear]").click();
  for (const c of value)
    await page.locator(`#virtual-keyboard [data-key="${c}"]`).click();
  await page.locator("[data-key=ok]").click();
}
// Batch Scan via the header scanner icon; the modal is then cancelled so the
// checkboxes can be exercised (verifications stay for the session).
async function batchScan(ids) {
  await page.locator(".topbar [data-action=scan-arm]").click();
  await page
    .locator('#dialog [data-action=scan-mode][data-mode="batch"]')
    .click();
  for (const id of ids) await hidScan(page, id);
  assert.equal(await page.locator(".scan-batch-list li").count(), ids.length);
  await page.locator("#dialog [data-action=scan-cancel]").click();
}
const noOverflow = () =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth <= innerWidth &&
      document.documentElement.scrollHeight <= innerHeight,
  );

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.locator("[name=employee]").fill("06312");
await page.locator("button[type=submit]").click();
await page.locator("#bag-rows").waitFor();

/* ---------------- Selection mode ---------------- */
const cols = () => page.locator("thead th").count();
assert.equal(await cols(), 6, "no checkbox column until selection mode");
assert.equal(
  await page.locator(".selection-bar").count(),
  0,
  "no action bar without selection",
);
await page.locator("[data-filter=in]").click();
await A("select-mode");
assert.equal(await cols(), 7);
assert.equal(
  await page.locator(".selection-bar").count(),
  0,
  "mode on, nothing selected → no bar",
);
assert.equal(
  await page.locator(".select-box[aria-checked=true]").count(),
  0,
  "never auto-select",
);
const ins = await page
  .locator("tbody tr[data-id]")
  .evaluateAll((r) => r.slice(0, 3).map((x) => x.dataset.id));
// V7 scan-first: an assigned Bag that was not physically scanned cannot be
// batch-selected; Batch Scan (header scanner → Quét nhiều Bag) verifies them.
assert.ok(
  await page
    .locator(`[data-action=select-bag][data-id="${ins[0]}"]`)
    .isDisabled(),
  "unscanned Bag not selectable",
);
assert.match(
  await page
    .locator(`[data-action=select-bag][data-id="${ins[0]}"]`)
    .getAttribute("title"),
  /Quét mã/,
);
await batchScan(ins);
for (const id of ins)
  await page.locator(`[data-action=select-bag][data-id="${id}"]`).click();
const box = await page.locator(".select-box").first().boundingBox();
assert.ok(box.width >= 44 && box.height >= 44, "checkbox touch target");
let bar = await page.locator(".selection-bar").innerText();
assert.match(bar, /3\s*Bag đã chọn/);
const sel = (await S()).bags.filter((b) => ins.includes(b.id));
assert.match(bar, new RegExp("SL\\s*" + sel.reduce((a, b) => a + b.qty, 0)));
assert.match(
  bar,
  new RegExp(sel.reduce((a, b) => a + b.previousWeight, 0).toFixed(3) + " g"),
);
// Deselect one, then reselect.
await page.locator(`[data-action=select-bag][data-id="${ins[2]}"]`).click();
assert.match(
  await page.locator(".selection-bar").innerText(),
  /2\s*Bag đã chọn/,
);
await page.locator(`[data-action=select-bag][data-id="${ins[2]}"]`).click();
// Different business kind is blocked (Chờ làm has no batch action).
await page.locator("[data-filter=waiting]").click();
assert.ok(
  await page.locator(".select-box").first().isDisabled(),
  "ready Bag not selectable",
);
await page.locator("[data-filter=in]").click();
// Tapping the row (not the checkbox) still opens Bag Detail.
await openRow(page, ins[0], "td:nth-child(3)");
assert.equal(await page.locator("h1").innerText(), "Bag " + ins[0]);
await A("back");
assert.match(
  await page.locator(".selection-bar").innerText(),
  /3\s*Bag đã chọn/,
  "selection kept",
);
assert.ok(await noOverflow());
await page.screenshot({ path: `${shots}/sevago-v8-selection.png` });

/* ---------------- Batch IN (simplified: scanned Bags, confirm only) ---------------- */
const handover = Object.fromEntries(
  (await S()).bags
    .filter((b) => ins.includes(b.id))
    .map((b) => [
      b.id,
      { qty: b.qty, input: b.input, weights: b.weights.length },
    ]),
);
await A("batch-in-open");
assert.equal(
  await page
    .locator("#dialog.receive-modal[data-drawer=batch-in][open]")
    .count(),
  1,
);
const batchText = await page.locator("#dialog").innerText();
for (const label of [
  "Tiếp nhận 3 Bag",
  "Mã Bag",
  "Mã sản phẩm",
  "SL bàn giao",
  "TL bàn giao",
  "Đã quét Barcode",
  "Xác nhận IN · 3 Bag",
])
  assert.ok(batchText.includes(label), "batch IN shows " + label);
assert.doesNotMatch(
  batchText,
  /Chính|IN kèm|Cân lại|TL thực tế|TARE|Đọc cân|Từ chối/,
  "no weighing / main-companion UI",
);
assert.equal(
  await page
    .locator(
      "#dialog input:not([type=hidden]), #dialog [type=checkbox], #dialog textarea",
    )
    .count(),
  0,
  "no entry fields",
);
assert.ok(
  await page.locator("#confirm-batch-in").isEnabled(),
  "scanned Bags → confirm directly",
);
await page.screenshot({ path: `${shots}/sevago-v8-batch-in.png` });
assert.ok(await noOverflow());
// Partial failure: MES rejects one Bag once. Double tap must not duplicate IN.
await page.evaluate((id) => Sevago.Services.api.failOnce(":" + id), ins[1]);
const confirm = page.locator("#confirm-batch-in");
await confirm.click();
await confirm.click({ force: true }).catch(() => {});
await page.waitForTimeout(1200);
let s = await S();
const st = (id) => s.bags.find((b) => b.id === id);
assert.equal(st(ins[0]).state, "ready");
assert.equal(st(ins[2]).state, "ready");
assert.equal(st(ins[1]).state, "in", "failed Bag kept Chờ nhận");
for (const id of [ins[0], ins[2]]) {
  assert.equal(
    st(id).events.filter((e) => e.type === "IN").length,
    1,
    "no duplicate IN",
  );
  assert.equal(st(id).receivedQty, handover[id].qty, "handover qty kept");
  assert.equal(st(id).input, handover[id].input, "handover weight kept");
  assert.equal(st(id).weights.length, handover[id].weights, "no fake weighing");
}
assert.match(
  await page.locator("#dialog .form-error").innerText(),
  /1 Bag lỗi/,
);
// Retry the failed Bag; never ON.
await confirm.click();
await page.waitForTimeout(800);
s = await S();
assert.equal(st(ins[1]).state, "ready");
assert.ok(
  s.bags.filter((b) => ins.includes(b.id)).every((b) => b.state === "ready"),
  "never auto ON",
);
assert.equal(await page.locator("#dialog[open]").count(), 0);
// The existing Multi-IN capacity rule still applies (demo cap 10 received),
// reported at scan time: the Bag is not added.
{
  const next = await page
    .locator("tbody tr[data-id]")
    .evaluateAll((r) => r.map((x) => x.dataset.id));
  await page.locator(".topbar [data-action=scan-arm]").click();
  await page
    .locator('#dialog [data-action=scan-mode][data-mode="batch"]')
    .click();
  await hidScan(page, next[0]);
  assert.match(
    await page.locator(".scan-error").innerText(),
    /giới hạn/,
    "Multi-IN capacity enforced at scan",
  );
  assert.equal(
    await page.locator(".scan-batch-list li:not(.scan-batch-empty)").count(),
    0,
  );
  await page.locator("#dialog [data-action=scan-cancel]").click();
}
await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key));
  s.settings.maxReceivedBags = 30;
  localStorage.setItem(key, JSON.stringify(s));
}, key);
await page.reload();
await page.locator("#bag-rows").waitFor();
await page.locator("[data-filter=in]").click();
await A("select-mode");
// Removing a Bag from the IN batch before confirming.
const moreIds = await page
  .locator("tbody tr[data-id]")
  .evaluateAll((r) => r.slice(0, 2).map((x) => x.dataset.id));
await batchScan(moreIds);
for (const id of moreIds)
  await page.locator(`[data-action=select-bag][data-id="${id}"]`).click();
await A("batch-in-open");
await A("bi-remove", `[data-id="${moreIds[1]}"]`);
assert.equal(
  await page.locator("#dialog[data-size=single]").count(),
  1,
  "one Bag left → single layout",
);
await A("bi-close");
assert.equal((await bagOf(moreIds[1])).state, "in");
assert.equal((await bagOf(moreIds[0])).state, "in", "cancel never IN");
await A("select-clear");
await A("select-mode");
assert.equal(await cols(), 6, "leaving selection mode restores the table");

/* ---------------- Quick OFF (shared OFF form, parent/child, checklist) ---------------- */
await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key)),
    b = s.bags.find((b) => b.id === "381746438");
  for (const x of s.bags.filter(
    (x) =>
      x.ownerId === "06312" &&
      ["on", "pause", "setup", "off"].includes(x.state),
  ))
    x.state = "ready";
  Object.assign(b, {
    state: "on",
    receivedQty: 3,
    receivedAt: Date.now() - 600000,
    startedAt: Date.now() - 500000,
    runSince: Date.now() - 500000,
    runMs: 0,
  });
  s.activeExecutionBagId = b.id;
  s.currentId = b.id;
  s.ui = { filter: "all", query: "", scroll: 0 };
  localStorage.setItem(key, JSON.stringify(s));
}, key);
await page.reload();
await page.locator("#bag-rows").waitFor();
const runSince = (await bagOf("381746438")).runSince;
await A("select-mode");
await A("select-bag", '[data-id="381746438"]');
assert.match(await page.locator(".selection-bar").innerText(), /Kết thúc OFF/);
assert.ok(
  await page
    .locator('[data-action=select-bag][data-id="381746439"]')
    .isDisabled(),
  "IN not mixed with OFF",
);
await A("quick-off");
assert.equal(
  await page.locator("#dialog[data-drawer=off]").count(),
  1,
  "OFF form opened from list",
);
assert.equal(
  (await bagOf("381746438")).state,
  "on",
  "opening the form never OFFs",
);
assert.equal(
  await page.locator("h1").first().innerText(),
  "Danh sách Bag",
  "no Bag Detail needed",
);
// Jumping to review shows every missing condition; checklist cannot be skipped.
await A("off-step", '[data-step="review"]');
const errs = await page.locator(".sd-errors").innerText();
assert.match(errs, /lý do OFF/);
assert.match(errs, /Checklist tự kiểm còn 7/);
await page.getByRole("button", { name: "Xác nhận OFF" }).click();
await page.waitForTimeout(300);
assert.equal((await bagOf("381746438")).state, "on");
// Partial OFF: only child C1 (1 chiếc).
await A("off-step", '[data-step="result"]');
await page
  .locator('[data-action=off-reason][data-value="Hết ca làm việc"]')
  .click();
await A("off-step", '[data-step="children"]');
await A("off-child", '[data-id="381746438-C2"]');
assert.match(await page.locator(".off-scope").innerText(), /OFF từng phần/);
await A("off-step", '[data-step="result"]');
await keypad("offGood", "1");
await A("off-step", '[data-step="checklist"]');
assert.match(await page.locator(".cl-head").innerText(), /0\/7/);
const images = await page.locator(".cl-img").count();
assert.ok(images > 0, "reference images shown when configured");
await page.locator(".cl-img").first().click();
assert.equal(
  await page.locator(".image-zoom:not([hidden])").count(),
  1,
  "image zoom",
);
await A("zoom-close");
const evalBtn = await page.locator(".cl-eval .btn").first().boundingBox();
assert.ok(evalBtn.height >= 48, "Đạt / Không đạt ≥ 48px");
const checks = page.locator('[data-action=off-check][data-value="ok"]');
for (let i = 0; i < (await checks.count()); i++) await checks.nth(i).click();
await page.locator('[data-action=off-check][data-value="ng"]').nth(1).click();
assert.match(await page.locator(".cl-head").innerText(), /7\/7.*1 không đạt/s);
assert.ok(
  await page.evaluate(() => {
    const body = document.querySelector(".off-body");
    return (
      document.documentElement.scrollWidth <= innerWidth &&
      body.scrollWidth <= body.clientWidth + 1
    );
  }),
  "no horizontal scroll",
);
await page.screenshot({ path: `${shots}/sevago-v8-checklist.png` });
await A("off-step", '[data-step="review"]');
assert.match(await page.locator(".sd-errors").innerText(), /không đạt/);
await A("off-step", '[data-step="result"]');
await page.locator("[name=offNote]").fill("Kích thước lệch, chuyển sửa");
await A("off-step", '[data-step="review"]');
assert.equal(await page.locator(".sd-errors").count(), 0);
await page.getByRole("button", { name: "Xác nhận OFF" }).click();
await page.waitForTimeout(500);
let b = await bagOf("381746438");
assert.equal(b.state, "on", "partial OFF keeps parent ON");
assert.equal(b.runSince, runSince, "timer not reset");
assert.deepEqual(
  b.childBags.map((c) => c.state),
  ["off", "open"],
);
assert.equal(
  b.offRecords[0].checklist.filter((c) => c.result === "ng").length,
  1,
);
// Full OFF of the remaining child from Bag Detail (same OFF form).
await openRow(page, "381746438", "td:nth-child(3)");
await A("finish");
assert.equal(
  await page.locator("#dialog[data-drawer=off]").count(),
  1,
  "same OFF form in Detail",
);
await page
  .locator('[data-action=off-reason][data-value="Hoàn thành công đoạn"]')
  .click();
await keypad("offGood", "2");
await A("off-step", '[data-step="children"]');
assert.equal(
  await page.locator(".off-child:not([disabled])").count(),
  1,
  "only eligible children",
);
await A("off-step", '[data-step="checklist"]');
assert.match(
  await page.locator(".cl-head").innerText(),
  /0\/7/,
  "checklist never pre-filled",
);
const ok2 = page.locator('[data-action=off-check][data-value="ok"]');
for (let i = 0; i < (await ok2.count()); i++) await ok2.nth(i).click();
await A("off-step", '[data-step="review"]');
const send = page.getByRole("button", { name: "Xác nhận OFF" });
await send.click();
await send.click({ force: true }).catch(() => {});
await page.waitForTimeout(500);
b = await bagOf("381746438");
assert.equal(b.state, "off");
assert.equal(b.good, 3);
assert.equal(b.ng, 0);
assert.equal(b.offRecords.length, 2, "no duplicate OFF");
assert.equal(b.events.filter((e) => /Kết thúc · OFF/.test(e.text)).length, 1);

/* ---------------- Status mapping (display only) ---------------- */
await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key));
  Object.assign(
    s.bags.find((b) => b.id === "381746439"),
    { state: "ready", requiresSetup: true },
  );
  const p = s.bags.find((b) => b.id === "381746441");
  Object.assign(p, {
    state: "pending",
    receivedAt: Date.now() - 1000,
    reason: "Chờ QC",
    pauseSince: Date.now(),
  });
  localStorage.setItem(key, JSON.stringify(s));
}, key);
await page.reload();
await page.locator("#bag-rows").waitFor();
assert.match(
  await page.locator('tr[data-id="381746439"]').innerText(),
  /Chờ SETUP/,
);
assert.match(
  await page.locator('tr[data-id="381746441"]').innerText(),
  /Chờ QC/,
);
await page.locator("[data-filter=active]").click();
assert.equal(
  await page.locator('tr[data-id="381746441"]').count(),
  1,
  "Chờ QC reachable under Đang xử lý",
);

assert.deepEqual(errors, []);
console.log(
  `PASS list batch ${engine}: selection mode (no column / bar until used, ≥44px checkbox, kind guard, row opens Detail), Batch IN (scanned Bags only, confirm-only modal, handover qty/weight kept, no fake weighing, partial failure + retry, no duplicate, remove Bag, never ON), Quick OFF from list (no state change on open, checklist required, partial child OFF keeps parent ON + timer, full OFF from Detail with same form, no duplicate), status mapping Chờ SETUP / Chờ QC; no console errors.`,
);
await browser.close();
