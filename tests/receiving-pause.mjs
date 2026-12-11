import assert from "node:assert/strict";
import fs from "node:fs";
import { loadPlaywright } from "./playwright.mjs";
import { openRow, openIncomingList, hidScan, systemLogin } from "./helpers.mjs";
const engine = process.env.BROWSER || "chromium",
  browser = await loadPlaywright()[engine].launch({
    headless: true,
    ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  });
const page = await browser.newPage({
  viewport: { width: 1024, height: 600 },
  ...(engine === "chromium" ? { hasTouch: true } : {}),
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const key = "sevago-mes-worker-demo-v3";
const url = process.env.APP_URL || "http://127.0.0.1:4173/";
const state = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const current = async (id) => {
  const s = await state();
  return s.bags.find((b) => b.id === (id || s.activeExecutionBagId));
};
async function settled() {
  if (await page.locator("#dialog.execution-drawer[open]").count())
    await page
      .locator("#dialog")
      .evaluate((el) =>
        Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))),
      );
}
async function click(a, scope = "") {
  await page.locator(`${scope} [data-action="${a}"]`.trim()).first().click();
  await settled();
  if (a === "incoming-read")
    await page
      .locator("#incoming-scale-status")
      .filter({ hasText: /^Ổn định/ })
      .waitFor();
  if (a === "read-scale")
    await page
      .locator("#scale-status")
      .filter({ hasText: /^Ổn định/ })
      .waitFor();
}
async function submit(label) {
  await page.getByRole("button", { name: label, exact: true }).click();
  await page.waitForTimeout(240);
  await settled();
}
async function keypad(name, value) {
  await page.locator(`[name="${name}"]`).click();
  await page.locator("[data-key=clear]").click();
  for (const c of value) await page.locator(`[data-key="${c}"]`).click();
  await page.locator("[data-key=ok]").click();
}
async function caseDemo(all = false) {
  await click("demo");
  await click(all ? "receiving-assigned-case" : "receiving-case");
  await page.waitForTimeout(80);
}
// Pause Action Center footer label follows the selected reason
// ("Xác nhận PAUSE", "Dừng & Đổi trả", "Mở …"), so confirm by id.
async function confirmPause() {
  await page.locator("#confirm-pause").click();
  await page.waitForTimeout(240);
  await settled();
}
async function pauseTask(id) {
  await click((await current()).state === "on" ? "pause" : "pause-actions");
  await page.locator(`[data-action=choice][data-value="${id}"]`).click();
  await confirmPause();
}
await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page);
await page.locator("[name=employee]").fill("06312");
await submit("Đăng nhập");
await page.locator("#bag-rows").waitFor();
assert.equal(await page.locator("[role=tab]").count(), 6);
// A: a QC allocation by itself never marks the Bag IN.
await caseDemo(true);
assert.equal(
  (await state()).bags.filter((b) => b.ownerId === "06312" && b.state === "in")
    .length,
  10,
);
assert.equal(
  (await state()).bags.filter((b) => b.ownerId === "06312" && b.receivedAt)
    .length,
  0,
);
await caseDemo();
let s = await state();
const mine = s.bags.filter((b) => b.ownerId === "06312"),
  a = mine.find((b) => b.state === "on"),
  waiting = mine.filter((b) => b.state === "in").map((b) => b.id);
assert.equal(waiting.length, 6);
assert.equal(mine.filter((b) => b.state === "ready").length, 2);
assert.equal(mine.filter((b) => b.state === "out").length, 1);
assert.equal(await page.locator(".execution-quick-row").count(), 0);
assert.equal(await page.locator(".execution-action-bar>button").count(), 2);
const preserved = {
  id: a.id,
  runSince: a.runSince,
  runMs: a.runMs,
  startedAt: a.startedAt,
};
// B / C: Quick Receive = scan the new Bag → compact confirmation → IN.
// No weighing, no quantity / weight entry, no checkboxes; never ON.
async function quickReceive(id) {
  await click("incoming");
  await hidScan(page, id);
  await settled();
  assert.equal(
    await page.locator("#dialog.receive-modal[open]").count(),
    1,
    "compact IN confirmation",
  );
}
for (let i = 0; i < 3; i++) {
  const before = await current(waiting[i]);
  await quickReceive(waiting[i]);
  assert.equal(
    await page
      .locator(
        "#dialog input:not([type=hidden]), #dialog textarea, #dialog [type=checkbox], #dialog select",
      )
      .count(),
    0,
    "no entry fields in IN confirmation",
  );
  const text = await page.locator("#dialog").innerText();
  for (const t of [
    "Tiếp nhận Bag",
    waiting[i],
    "Mã sản phẩm",
    "Số lượng bàn giao",
    "Trọng lượng trước IN",
    "Đã xác thực Barcode",
    "Từ chối IN",
    "Xác nhận IN",
  ])
    assert.ok(text.includes(t), "IN modal shows " + t);
  assert.doesNotMatch(
    text,
    /TARE|Đọc cân|Nhập thủ công|Chênh lệch|nguyên liệu|Chưa đủ điều kiện nhận|QC phân công/,
  );
  await page.locator("#confirm-batch-in").click();
  await page.waitForTimeout(400);
  const b = await current(waiting[i]);
  assert.equal(b.state, "ready");
  assert.equal(b.startedAt, null);
  assert.equal(b.runSince, null);
  assert.equal(b.receivedQty, before.qty, "handover quantity kept");
  assert.equal(b.input, before.input, "weight unchanged");
  assert.equal(b.weights.length, before.weights.length, "no fake weighing");
  assert.equal(b.receivingCheck.method, "scan-confirmed");
  assert.equal((await state()).activeExecutionBagId, a.id);
  assert.equal((await state()).currentId, a.id);
  assert.deepEqual(
    {
      id: (await current()).id,
      runSince: (await current()).runSince,
      runMs: (await current()).runMs,
      startedAt: (await current()).startedAt,
    },
    preserved,
  );
}
assert.equal(Number(await page.locator(".receive-count").innerText()), 3);
assert.equal(
  (await state()).bags.filter(
    (b) => b.ownerId === "06312" && b.state === "ready",
  ).length,
  5,
);
// D: failed API never mutates statuses; a QC assignment during the write is queued; retry once.
await quickReceive(waiting[3]);
const beforeQueued = Number(await page.locator(".receive-count").innerText());
await page.evaluate((key) => {
  Sevago.Services.api.failNext();
  document.querySelector("#confirm-batch-in").click();
  setTimeout(
    () =>
      Sevago.Services.qc.assign(
        JSON.parse(localStorage.getItem(key)),
        Sevago.Mock.workers[0],
      ),
    20,
  );
}, key);
await page.waitForTimeout(400);
assert.equal((await current(waiting[3])).state, "in");
assert.match(await page.locator("#dialog").innerText(), /từ chối/);
assert.equal(
  Number(await page.locator(".receive-count").innerText()),
  beforeQueued + 1,
);
// Retry with a double tap → exactly one IN.
await page.locator("#confirm-batch-in").evaluate((el) => {
  el.click();
  el.click();
});
await page.waitForTimeout(500);
assert.equal((await current(waiting[3])).state, "ready");
assert.equal(
  (await current(waiting[3])).events.filter((e) => e.type === "IN").length,
  1,
);
// E: MES offline → IN disabled with a message; state unchanged.
await click("demo");
await click("toggle-online");
await quickReceive(waiting[4]);
assert.ok(
  await page.locator("#confirm-batch-in").isDisabled(),
  "offline blocks IN",
);
assert.match(await page.locator("#dialog").innerText(), /kết nối/);
await click("bi-close");
assert.equal((await current(waiting[4])).state, "in");
await click("demo");
await click("toggle-online");
assert.equal((await current()).runSince, preserved.runSince);
// Smart Scan: a new Bag opens the IN modal directly (Bag A stays active);
// "Từ chối IN" is in the same modal.
await hidScan(page, waiting[5]);
assert.equal(
  await page.locator("#dialog[data-drawer=batch-in][open]").count(),
  1,
);
assert.equal(await page.locator("#dialog .rc-code").innerText(), waiting[5]);
assert.equal((await state()).currentId, a.id, "active Bag kept");
await click("rj-open");
// Reject IN = second step of the IN modal: search / category / single select.
assert.equal(await page.locator("#dialog .rj-option").count(), 14);
assert.ok(await page.locator("#confirm-reject-in").isDisabled());
await page.locator('[data-action="rj-filter"][data-category="Vật tư"]').click();
assert.equal(await page.locator("#dialog .rj-option").count(), 7);
await page.locator('[data-action="rj-pick"][data-value="RJ11"]').click();
assert.equal(
  await page.locator('[data-value="RJ11"]').getAttribute("aria-checked"),
  "true",
);
await page.locator("#confirm-reject-in").click();
await page.waitForTimeout(400);
assert.equal((await current(waiting[5])).state, "pending");
assert.equal((await current(waiting[5])).receivedAt, null);
assert.equal((await current()).state, "on");
assert.equal((await state()).currentId, a.id);
const rejection = (await state()).requests.at(-1);
await click("back");
if (await page.locator("[data-action=clear-search]").isVisible())
  await click("clear-search");
assert.equal(
  Number(await page.locator("[data-filter=active] .tab-count").innerText()),
  1,
);
const pendingCount = Number(
  await page.locator("[data-filter=in] .tab-count").innerText(),
);
await page.locator("[data-filter=in]").click();
assert.equal(await page.locator("tbody tr[data-id]").count(), pendingCount);
await page.locator("[data-filter=all]").click();
await openRow(page, a.id);
for (let i = 0; i < 2; i++) {
  await click("incoming");
  await openIncomingList(page);
  await page
    .locator(`[data-action=request-detail][data-id="${rejection.id}"]`)
    .click();
  await settled();
  await click("request-advance");
  await page.waitForTimeout(240);
}
assert.equal((await current(waiting[5])).state, "in");
assert.equal((await current()).runSince, preserved.runSince);
assert.equal((await state()).currentId, a.id);
// Canceling the selection before confirmation does not stop production.
await click("pause");
await click("close");
assert.equal((await current()).state, "on");
assert.equal((await current()).runSince, preserved.runSince);
// PAUSE must succeed before a task form appears. API failure keeps ON and timer running.
await click("pause");
await page.locator("[data-value=material]").click();
assert.equal((await current()).state, "on");
assert.equal(await page.locator("[data-form=request-material]").count(), 0);
await page.evaluate(() => Sevago.Services.api.failNext());
await confirmPause();
assert.equal((await current()).state, "on");
assert.equal(await page.locator("[data-form=request-material]").count(), 0);
await confirmPause();
assert.equal((await current()).state, "pause");
assert.equal(await page.locator("[data-form=request-material]").count(), 1);
const session = (await current()).pauseSession.id,
  pauseSince = (await current()).pauseSince;
await page.locator('[data-value="AU-18K-Y"]').click();
await keypad("amount", "0.250");
await page.locator('[data-value="Thiếu nguyên liệu"]').click();
await click("close");
assert.equal((await current()).state, "pause");
await pauseTask("material");
assert.equal(Number(await page.locator("[name=amount]").inputValue()), 0.25);
assert.equal(
  await page.locator("[name=amount]").getAttribute("step"),
  "0.0001",
);
assert.equal(
  await page.locator("[name=amount]").getAttribute("data-unit"),
  "Lượng",
);
assert.equal((await current()).pauseSession.id, session);
assert.equal((await current()).pauseSince, pauseSince);
await submit("Gửi yêu cầu");
assert.equal((await current()).state, "pause");
assert.equal((await current()).pauseSession.tasks.length, 1);
await pauseTask("material");
assert.equal(await page.locator("[data-form=request-material]").count(), 0);
assert.match(await page.locator("#dialog-title").innerText(), /YC-/);
await click("close");
// Another task within the same pause: process weighing cannot write IN/OUT and never auto-resumes.
await pauseTask("weigh");
assert.equal(
  await page.locator("[data-value=input],[data-value=output]").count(),
  0,
);
assert.equal(await page.locator("[name=weightType]").inputValue(), "process");
await click("tare");
await click("read-scale");
await submit("Lưu kết quả cân");
assert.equal((await current()).state, "pause");
assert.equal((await current()).pauseSession.id, session);
assert.equal((await current()).pauseSince, pauseSince);
assert.equal((await current()).weighing, null);
await click("resume");
await page.waitForTimeout(240);
assert.equal((await current()).state, "on");
assert.ok((await current()).pauseMs > 0);
assert.equal(await page.locator(".execution-quick-row").count(), 0);
// Ordinary waits do not open business forms; Other requires a note.
await pauseTask("technical");
assert.equal((await current()).state, "pause");
assert.equal(await page.locator("#dialog[open]").count(), 0);
await click("resume");
await page.waitForTimeout(240);
await click("pause");
await page.locator("[data-value=other]").click();
// Required note: confirm stays disabled and the note field appears.
assert.equal(await page.locator("#confirm-pause").isDisabled(), true);
assert.equal((await current()).state, "on");
await page.locator("[name=note]").fill("Kiểm tra kỹ thuật trước khi tiếp tục");
await page.locator("[data-key=hide]").click();
await confirmPause();
assert.equal((await current()).state, "pause");
await pauseTask("return");
assert.equal(await page.locator("[data-form=request-return]").count(), 1);
await click("close");
await pauseTask("solder");
assert.equal(await page.locator("[data-form=request-solder]").count(), 1);
await click("close");
await click("resume");
await page.waitForTimeout(240);
assert.equal((await current()).state, "on");
// Blocking machine issue goes through the existing PENDING request workflow, then explicit RESUME.
await pauseTask("machine-issue");
await page.locator("[name=block]").check();
await submit("Gửi yêu cầu");
assert.equal((await current()).state, "pending");
assert.ok(
  (await current()).pauseSessions.some((entry) => entry.id === session),
);
await click("pending-request");
await click("request-reject");
await page.waitForTimeout(240);
assert.equal((await current()).state, "pending");
await click("pending-request");
await click("request-retry");
await page.waitForTimeout(240);
await click("pending-request");
await click("request-advance");
await page.waitForTimeout(240);
await click("pending-request");
await click("request-advance");
await page.waitForTimeout(240);
assert.equal((await current()).state, "pause");
await click("resume");
await page.waitForTimeout(240);
assert.equal((await current()).state, "on");
// Full core production flow still ends OFF → output weighing → OUT.
await click("finish");
// Shared OFF form: result & reason → self-inspection checklist → confirm.
await keypad("offGood", String((await current(a.id)).receivedQty));
await page
  .locator('[data-action=off-reason][data-value="Hoàn thành công đoạn"]')
  .click();
await page.locator('[data-action=off-step][data-step="checklist"]').click();
for (const ok of await page
  .locator('[data-action=off-check][data-value="ok"]')
  .all())
  await ok.click();
await page.locator('[data-action=off-step][data-step="review"]').click();
await submit("Xác nhận OFF");
await click("weigh");
assert.equal(await page.locator("[name=weightType]").inputValue(), "output");
await click("tare");
await click("read-scale");
await submit("Lưu kết quả cân");
await click("handoff");
await submit("Xác nhận OUT");
assert.equal((await current(a.id)).state, "out");
assert.equal((await state()).activeExecutionBagId, null);
// All viewports preserve visible actions and unchanged read-only Chevron. Reopen an assigned Bag for layout.
await openRow(page, waiting[4]);
for (const [width, height] of [
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
  [768, 1024],
]) {
  await page.setViewportSize({ width, height });
  const g = await page.evaluate(() => ({
    x: document.documentElement.scrollWidth > innerWidth,
    y: document.documentElement.scrollHeight > innerHeight,
    action: document
      .querySelector(".execution-action-bar")
      .getBoundingClientRect().bottom,
    footer: document.querySelector(".footer").getBoundingClientRect().top,
  }));
  assert.equal(g.x || g.y, false);
  assert.ok(g.action <= g.footer + 1);
  assert.equal(await page.locator(".chevron-step button").count(), 0);
}
assert.deepEqual(errors, []);
await page.setViewportSize({ width: 1024, height: 600 });
await page.screenshot({ path: `/tmp/receiving-pause-${engine}.png` });
console.log(
  `PASS ${engine}: QC scenarios A–F; simplified IN (scan → confirm, no weighing / fields / checkboxes, handover kept), API failure + queued QC + retry, offline, double tap, refuse IN; PAUSE-first, cancel/reopen, one session/multiple tasks, pending guard, explicit resume, OFF/OUT, landscape/portrait, no console errors.`,
);
await browser.close();
