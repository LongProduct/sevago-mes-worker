import assert from "node:assert/strict";
import fs from "node:fs";
import { loadPlaywright } from "./playwright.mjs";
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
async function prepare(id, manual = false) {
  await click("incoming");
  await page.locator(`[data-action=incoming-select][data-id="${id}"]`).click();
  await settled();
  assert.equal(await page.locator("#confirm-receive").isEnabled(), false);
  await click("receiving-visual");
  await page.locator("[name=physical]").check();
  await page.locator("[name=materials]").check();
  if (manual) {
    await click("incoming-manual");
    await keypad("weight", "12.500");
    await page.locator("[name=manualReason]").fill("Cân cần bảo trì");
    await page.locator("[data-key=hide]").click();
  } else {
    await click("incoming-tare");
    await click("incoming-read");
  }
  assert.equal(await page.locator("#confirm-receive").isEnabled(), true);
}
async function pauseTask(id) {
  await click((await current()).state === "on" ? "pause" : "pause-actions");
  await page.locator(`[data-action=choice][data-value="${id}"]`).click();
  await submit(
    (await current()).state === "on" ? "Xác nhận PAUSE" : "Mở tác vụ",
  );
}
await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.locator("[name=employee]").fill("NV001");
await page.locator("[name=password]").fill("123456");
await page.locator("[data-key=hide]").click();
await submit("Đăng nhập");
await click("workspace");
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
// B / C: exactly three physically checked & weighed Bags become IN; no new production session.
for (let i = 0; i < 3; i++) {
  await prepare(waiting[i], i === 2);
  await submit("Xác nhận IN");
  assert.match(
    await page.locator("#dialog").innerText(),
    /Đã lưu IN thành công/,
  );
  await click("close");
  const b = await current(waiting[i]);
  assert.equal(b.state, "ready");
  assert.equal(b.startedAt, null);
  assert.equal(b.runSince, null);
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
// D: wrong quantity and out-of-tolerance weight keep IN disabled; explicit MES/demo tolerance supports boundary.
await prepare(waiting[3]);
await keypad("qty", "3");
assert.equal(await page.locator("#confirm-receive").isEnabled(), false);
assert.match(await page.locator("#receiving-result").innerText(), /Số lượng/);
await keypad("qty", "4");
await keypad("simIncomingWeight", "12.600");
assert.equal(await page.locator("#confirm-receive").isEnabled(), false);
await click("incoming-read");
assert.equal(await page.locator("#confirm-receive").isEnabled(), false);
assert.match(await page.locator("#receiving-result").innerText(), /dung sai/);
await keypad("simIncomingWeight", "12.500");
await click("incoming-read");
// E: failed API and offline writes never mutate statuses/counts. Draft survives and can retry once.
const beforeQueued = Number(await page.locator(".receive-count").innerText());
await page.evaluate((key) => {
  Sevago.Services.api.failNext();
  document
    .querySelector("[data-form=incoming-receive]")
    .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  setTimeout(
    () =>
      Sevago.Services.qc.assign(
        JSON.parse(localStorage.getItem(key)),
        Sevago.Mock.workers[0],
      ),
    20,
  );
}, key);
await page.waitForTimeout(270);
assert.equal((await current(waiting[3])).state, "in");
assert.match(await page.locator(".form-error").innerText(), /từ chối/);
assert.equal(
  Number(await page.locator(".receive-count").innerText()),
  beforeQueued + 1,
);
// Use current in-memory MES disconnect through the Device Center simulator on a separate UI path after preserving the draft.
await click("close");
await click("demo");
await click("toggle-online");
await click("incoming");
await page
  .locator(`[data-action=incoming-select][data-id="${waiting[3]}"]`)
  .click();
await settled();
await click("incoming-tare");
await click("incoming-read");
assert.equal(await page.locator("#confirm-receive").isEnabled(), false);
await page
  .locator("[data-form=incoming-receive]")
  .evaluate((el) =>
    el.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
  );
assert.equal((await current(waiting[3])).state, "in");
assert.match(await page.locator(".form-error").innerText(), /kết nối/);
await click("close");
await click("demo");
await click("toggle-online");
// F: receiving draft/keyboard remain intact when QC assigns another Bag, including event queued during failed writes.
await prepare(waiting[3]);
await keypad("simIncomingWeight", "12.500");
await page.locator("[name=qty]").click();
const typed = await page.locator("[name=qty]").inputValue(),
  beforeQc = Number(await page.locator(".receive-count").innerText());
await page.evaluate(
  (key) =>
    Sevago.Services.qc.assign(
      JSON.parse(localStorage.getItem(key)),
      Sevago.Mock.workers[0],
    ),
  key,
);
assert.equal(await page.locator("[name=qty]").inputValue(), typed);
assert.equal(await page.locator("#virtual-keyboard").isVisible(), true);
assert.equal(
  Number(await page.locator(".receive-count").innerText()),
  beforeQc + 1,
);
await page.locator("[data-key=hide]").click();
await click("incoming-read");
await page.locator("#confirm-receive").evaluate((el) => {
  el.click();
  el.click();
});
await page.waitForTimeout(240);
await settled();
await click("close");
assert.equal(
  (await current(waiting[3])).events.filter((e) => e.type === "IN").length,
  1,
);
assert.equal((await current()).runSince, preserved.runSince);
// Scanner in receiving has local scope and cannot replace a draft with another Bag.
await click("incoming");
await click("incoming-scan");
await page.locator("[name=code]").fill(waiting[4]);
await page.locator("[data-key=hide]").click();
await submit("Kiểm tra Bag");
assert.match(
  await page.locator("#receiving-code-result").innerText(),
  /Đã đối chiếu/,
);
await page.locator(".dialog-head button").focus();
await page.keyboard.type(waiting[5], { delay: 8 });
await page.keyboard.press("Enter");
assert.match(
  await page.locator(".form-error").innerText(),
  /Đang kiểm tra Bag/,
);
assert.match(
  await page.locator("#dialog-title").innerText(),
  new RegExp(waiting[4]),
);
await click("close");
// Receiving refusal uses the existing request flow; pending-before-IN remains in Chờ nhận.
await click("incoming");
await page
  .locator(`[data-action=incoming-select][data-id="${waiting[4]}"]`)
  .click();
await settled();
await click("receiving-reject");
await page.locator('[data-value="Sai trọng lượng"]').click();
await submit("Gửi yêu cầu kiểm tra");
assert.equal((await current(waiting[4])).state, "pending");
assert.equal((await current(waiting[4])).receivedAt, null);
assert.equal((await current()).state, "on");
assert.equal((await state()).currentId, a.id);
const rejection = (await state()).requests.at(-1);
await click("back");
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
await page.locator(`tr[data-id="${a.id}"]`).click();
for (let i = 0; i < 2; i++) {
  await click("incoming");
  await page
    .locator(`[data-action=request-detail][data-id="${rejection.id}"]`)
    .click();
  await settled();
  await click("request-advance");
  await page.waitForTimeout(240);
}
assert.equal((await current(waiting[4])).state, "in");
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
await submit("Xác nhận PAUSE");
assert.equal((await current()).state, "on");
assert.equal(await page.locator("[data-form=request-material]").count(), 0);
await submit("Xác nhận PAUSE");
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
assert.equal(await page.locator("[name=amount]").getAttribute("step"), "0.001");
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
await submit("Xác nhận PAUSE");
assert.equal((await current()).state, "on");
assert.match(await page.locator(".form-error").innerText(), /ghi chú/);
await page.locator("[name=note]").fill("Kiểm tra kỹ thuật trước khi tiếp tục");
await page.locator("[data-key=hide]").click();
await submit("Xác nhận PAUSE");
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
await page.locator(`tr[data-id="${waiting[4]}"]`).click();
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
  `PASS ${engine}: QC scenarios A–F; receive/scale/manual/tolerance/API/offline/scanner/draft/events; PAUSE-first, cancel/reopen, one session/multiple tasks, pending guard, explicit resume, OFF/OUT, landscape/portrait, no console errors.`,
);
await browser.close();
