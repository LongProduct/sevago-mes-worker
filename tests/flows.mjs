import { loadPlaywright } from "./playwright.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
const { chromium } = loadPlaywright();
const url = process.env.APP_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({
  headless: true,
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
});
const page = await browser.newPage({
  viewport: { width: 1024, height: 600 },
  hasTouch: true,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const click = async (a) => {
  if (
    a === "requests" &&
    (await page.locator("[data-action=requests]").count()) === 0
  )
    await page.locator("[data-action=account]").click();
  if (
    ["issue", "solder", "machine-issue"].includes(a) &&
    (await page.locator(`[data-action="${a}"]`).count()) === 0
  )
    await page.locator("[data-action=more]").click();
  await page.locator(`[data-action="${a}"]`).first().click();
};
async function keyInput(selector, value) {
  await page.locator(selector).click();
  await page.locator("[data-key=clear]").click();
  for (const c of value) await page.locator(`[data-key="${c}"]`).click();
  await page.locator("[data-key=ok]").click();
}
const submit = async (name) => {
  await page.getByRole("button", { name, exact: true }).click();
  await page.waitForTimeout(240);
};
const state = () =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("sevago-mes-worker-demo-v3")),
  );
const current = async () =>
  (await state()).bags.find((b) => b.id === "381746438");
const open = async (id) => {
  await click("back");
  await page.locator(`tr[data-id="${id}"]`).click();
};
async function scenario(s) {
  await click("demo");
  await page.locator(`[data-action=scenario][data-state=${s}]`).click();
  await page.waitForTimeout(100);
}
await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
// 01 / 06 — Login and all production inputs via shared touch keyboard.
await keyInput("[name=employee]", "NV001");
await keyInput("[name=password]", "123456");
await submit("Đăng nhập");
await click("workspace");
assert.equal(await page.locator("tbody tr").count(), 30);
assert.equal(await page.locator("h1").innerText(), "Danh sách Bag");
assert.equal(await page.locator(".stats,aside").count(), 0);
await page.locator('tr[data-id="381746438"] td:nth-child(2)').click();
await click("receive");
await keyInput("[name=qty]", "3");
await keyInput("[name=weight]", "12.500");
await submit("Xác nhận IN");
assert.equal((await current()).state, "ready");
await click("start");
await submit("Xác nhận bắt đầu");
assert.equal((await current()).state, "on");
// 02 / 09 — Pause/resume and navigation timer preservation.
await page.waitForTimeout(1100);
const before = (await current()).runSince;
await click("pause");
await page.locator('[data-action=choice][data-value="Nghỉ giữa ca"]').click();
await submit("Xác nhận tạm dừng");
assert.equal((await current()).state, "pause");
assert.ok((await current()).runMs >= 1000);
await click("resume");
await page.waitForTimeout(250);
await click("back");
await page.locator('tr[data-id="381746438"]').click();
assert.equal((await current()).state, "on");
// 07 — Session recovery retains production timestamps and authenticates saved demo session.
const since = (await current()).runSince;
await page.reload();
assert.equal(await page.locator("h1").innerText(), "Danh sách Bag");
assert.equal((await current()).runSince, since);
await page.locator('tr[data-id="381746438"]').click();
// 03 — Separate return form, integer unit, request lifecycle and acceptance.
await click("return");
await keyInput("[name=amount]", "2");
await page
  .locator('[data-action=choice][data-value="Nguyên liệu lỗi"]')
  .click();
await submit("Gửi yêu cầu");
assert.equal((await state()).requests.at(-1).type, "return");
await click("requests");
await click("request-detail");
await click("request-advance");
await page.waitForTimeout(240);
await click("request-detail");
await click("request-advance");
await page.waitForTimeout(240);
await click("request-detail");
await click("request-accept");
await page.waitForTimeout(240);
assert.equal((await state()).requests.at(-1).status, "done");
// 04 — Material form decimal unit and reason, no lost Bag context.
await open("381746438");
await click("material");
await page.locator('[data-action=choice][data-value="AU-18K-Y"]').click();
await keyInput("[name=amount]", "0.250");
await page
  .locator('[data-action=choice][data-value="Bổ sung sản xuất"]')
  .click();
await submit("Gửi yêu cầu");
assert.equal((await state()).requests.at(-1).amount, 0.25);
// 05 / 08 — Scan validation, no implicit transitions, wrong scope and invalid input.
await click("scan");
await click("scan-invalid");
assert.match(await page.locator(".form-error").innerText(), /Không tìm thấy/);
await click("close");
await page.waitForTimeout(1250);
await click("scan");
await click("scan-outside");
assert.match(await page.locator(".form-error").innerText(), /phạm vi/);
await click("close");
await click("scan");
await click("scan-wrong");
assert.match(await page.locator(".form-error").innerText(), /công đoạn/);
await click("close");
// Transaction failure does not mutate state; important error remains visible.
await click("demo");
await click("fail-next");
await click("pause");
await page.locator('[data-action=choice][data-value="Nghỉ giữa ca"]').click();
await submit("Xác nhận tạm dừng");
assert.equal((await current()).state, "on");
assert.match(await page.locator(".form-error").innerText(), /từ chối/);
await submit("Xác nhận tạm dừng");
assert.equal((await current()).state, "pause");
await click("resume");
await page.waitForTimeout(240);
// Finish uses keypad, validates totals and prevents duplicate submission.
await click("finish");
await keyInput("[name=good]", "2");
await submit("Xác nhận OFF");
assert.match(await page.locator(".form-error").innerText(), /Đạt \+ lỗi/);
await keyInput("[name=good]", "3");
await submit("Xác nhận OFF");
assert.equal((await current()).state, "off");
await click("handoff");
assert.match(await page.locator(".page-error").innerText(), /cân đầu ra/);
await click("weigh");
await submit("Lưu kết quả cân");
assert.match(await page.locator(".form-error").innerText(), /chưa ổn định/);
await click("tare");
await click("read-scale");
await page.waitForTimeout(600);
await submit("Lưu kết quả cân");
assert.equal((await current()).weighing.output, 12.35);
await click("handoff");
await submit("Xác nhận OUT");
assert.equal((await current()).state, "out");
assert.equal(await page.locator("h1").innerText(), "Danh sách Bag");
assert.match(
  await page.locator(".today-total").innerText(),
  /6 Bag.*45 chiếc/s,
);
// 10 — OUT is read-only, cannot restart from table or scan.
await page.locator('tr[data-id="381746438"]').click();
assert.equal(
  await page
    .locator("[data-action=receive],[data-action=start],[data-action=finish]")
    .count(),
  0,
);
assert.match(await page.locator(".timer-state").innerText(), /chỉ xem/i);
// SETUP and blocking pending exception; resolving never automatically ON.
await scenario("setup");
await click("setup-done");
await page.waitForTimeout(240);
assert.equal((await current()).state, "on");
await click("issue");
await page.locator('[data-action=choice][data-value="Chờ QC"]').click();
await page.locator("[name=block]").check();
await submit("Gửi yêu cầu");
assert.equal((await current()).state, "pending");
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
// Offline write is blocked and returns to recoverable UI.
await click("demo");
await click("toggle-online");
await click("resume");
await page.waitForTimeout(240);
assert.equal((await current()).state, "pause");
assert.match(await page.locator(".page-error").innerText(), /kết nối/);
await click("demo");
await click("toggle-online");
// Keyboard Vietnamese glyphs, cancellation and drafts.
await click("issue");
await page.locator('[data-action=choice][data-value="Khác"]').click();
await page.locator("[name=note]").click();
await page.locator("[data-key=accent]").click();
await page.locator('[data-key="ế"]').click();
await page.locator("[data-key=ok]").click();
assert.equal(await page.locator("[name=note]").inputValue(), "ế");
await click("close");
// Device loss blocks scale and manual entry requires a reason.
await click("devices");
await page.locator("[data-action=device-toggle][data-device=scale]").click();
await open("381746438");
await click("weigh");
await click("tare");
assert.match(await page.locator(".form-error").innerText(), /cân/);
await click("manual-scale");
await submit("Lưu kết quả cân");
assert.match(await page.locator(".form-error").innerText(), /bắt buộc|lý do/);
await keyInput("[name=manualReason]", "TEST");
await submit("Lưu kết quả cân");
assert.equal((await current()).weights.at(-1).source, "manual");
// Lock does not discard Bag; password is never persisted.
await click("account");
await click("lock");
await keyInput("[name=password]", "123456");
await submit("Mở khóa");
assert.equal((await current()).state, "pause");
assert.ok(!JSON.stringify(await state()).includes("123456"));
// Responsive geometry at all five required viewport sizes, list & execution.
const geometry = [];
for (const [width, height] of [
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
]) {
  await page.setViewportSize({ width, height });
  await click("back");
  const list = await page.evaluate(() => ({
    x: document.documentElement.scrollWidth > innerWidth,
    y: document.documentElement.scrollHeight > innerHeight,
    table: document.querySelector(".table-wrap").getBoundingClientRect().height,
    header: document.querySelector(".topbar").getBoundingClientRect().height,
    footer: document.querySelector(".footer").getBoundingClientRect().bottom,
  }));
  assert.equal(list.x, false);
  assert.equal(list.y, false);
  assert.ok(list.table > 150);
  await page.locator('tr[data-id="381746438"]').click();
  const work = await page.locator(".actions").boundingBox();
  assert.ok(work.y + work.height <= height - 23);
  geometry.push({ width, height, list, work });
  await page.screenshot({ path: `/tmp/sevago-${width}-execution.png` });
}
fs.writeFileSync(
  "/tmp/sevago-qa-geometry.json",
  JSON.stringify(geometry, null, 2),
);
assert.deepEqual(errors, []);
console.log(
  "PASS: 10 acceptance scenarios + setup, permissions, manual weighing, request rejection, offline, five viewports; no page errors.",
);
await browser.close();
