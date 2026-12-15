// V7 · Kiosk login (employee code) + Scan-first workflow (1024 × 600).
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { hidScan, systemLogin, runAction } from "./helpers.mjs";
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
const A = async (a) => {
  await page.locator(`[data-action="${a}"]`).first().click();
  await page.waitForTimeout(150);
};
const scanModal = () => page.locator("#dialog[data-drawer=scan][open]").count();
const scanError = () => page.locator("#dialog .scan-error").innerText();
const h1 = () => page.locator("h1").first().innerText();
// Back to the list; a scanned code stays in the shared search, clear it.
const back = async () => {
  await A("back");
  if (await page.locator("[data-action=clear-search]").isVisible())
    await A("clear-search");
};
const hideKeyboard = async () => {
  if (await page.locator("#virtual-keyboard [data-key=hide]").isVisible())
    await page.locator("#virtual-keyboard [data-key=hide]").click();
};

/* ======================= Login (industrial kiosk) ======================= */
const kp = async (keys) => {
  for (const k of keys)
    await page.locator(`.numpad-key[data-kp="${k}"]`).click();
};
const loginErr = () => page.locator("#login-error").innerText();
const submitBtn = page.locator(".login-submit");
const patchState = async (fn) => {
  await page.evaluate(
    ({ key, fn }) => {
      const s = JSON.parse(localStorage.getItem(key));
      new Function("s", fn)(s);
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, fn },
  );
  await page.reload();
};
await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
// Layer 01 first (Authentication Login), then the Worker Login below.
await systemLogin(page);
assert.match(await page.locator(".login-step").innerText(), /Bước 2 \/ 2/);
assert.match(
  await page.locator(".login-system").innerText(),
  /Đã xác thực hệ thống/,
);
// System logout moved to the top-right account icon (no text button).
assert.equal(
  await page.locator(".login-form [data-action=system-logout]").count(),
  0,
);
assert.equal(await page.locator(".sys-account-btn").count(), 1);
assert.equal(
  await page.locator(".login-form h1").innerText(),
  "Đăng nhập nhân viên",
);
const layout = await page.evaluate(() => {
  const brand = document.querySelector(".login-brand").getBoundingClientRect(),
    btnEl = document.querySelector(".login-submit").getBoundingClientRect(),
    input = document.querySelector("#employee-code"),
    field = document.querySelector(".login-field").getBoundingClientRect();
  return {
    ratio: Math.round((brand.width / innerWidth) * 100),
    brandBg: getComputedStyle(document.querySelector(".login-brand"))
      .backgroundColor,
    brandText: document.querySelector(".login-brand").innerText,
    password: document.querySelectorAll("input[type=password], [name=password]")
      .length,
    keys: [...document.querySelectorAll(".numpad-key")].map(
      (k) => k.dataset.kp,
    ),
    keyH: Math.round(
      document.querySelector(".numpad-key").getBoundingClientRect().height,
    ),
    fieldH: Math.round(field.height),
    inputFont: parseFloat(getComputedStyle(input).fontSize),
    inputmode: input.getAttribute("inputmode"),
    btnBottom: btnEl.bottom,
    btnH: Math.round(btnEl.height),
    scroll:
      document.documentElement.scrollHeight > innerHeight ||
      document.documentElement.scrollWidth > innerWidth,
    extras: document.querySelectorAll(
      "[data-action=employee-card], [data-action=password-toggle]",
    ).length,
    demo: document.querySelector(".login-demo")?.innerText || "",
  };
});
assert.ok(
  layout.ratio >= 34 && layout.ratio <= 36,
  "35/65 split " + layout.ratio,
);
assert.equal(layout.brandBg, "rgb(7, 85, 75)");
for (const t of [
  "SEVAGO",
  "Thực thi sản xuất",
  "Worker Execution System",
  "XSX · Line 01 · B4",
  "Seat 08",
])
  assert.ok(layout.brandText.includes(t), "brand " + t);
assert.equal(layout.password, 0, "no password input");
assert.deepEqual(layout.keys, [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "clear",
  "0",
  "back",
]);
assert.ok(layout.keyH >= 56 && layout.keyH <= 64, "key height " + layout.keyH);
assert.ok(
  layout.fieldH >= 64 &&
    layout.fieldH <= 72 &&
    layout.inputFont >= 28 &&
    layout.inputFont <= 32,
  "input size",
);
assert.equal(layout.inputmode, "none", "no OS keyboard");
assert.ok(
  layout.btnBottom <= 600 && layout.btnH === 56,
  "login button visible",
);
assert.equal(layout.scroll, false, "no page scroll");
assert.equal(layout.extras, 0, "no unrelated controls");
assert.match(layout.demo, /06312/, "demo hint in demo mode");
assert.equal(
  await page.locator("#virtual-keyboard:not([hidden])").count(),
  0,
  "no popup keyboard",
);
await page.screenshot({ path: `${shots}/sevago-v7-login.png` });
// Disabled until a valid code; keypad digits / Xóa / ⌫, leading zero kept.
assert.ok(await submitBtn.isDisabled(), "disabled without a code");
await kp(["0", "6", "3", "1", "2", "9"]);
assert.equal(await page.locator("#employee-code").inputValue(), "063129");
await kp(["back"]);
assert.equal(
  await page.locator("#employee-code").inputValue(),
  "06312",
  "leading zero kept",
);
await kp(["clear"]);
assert.equal(await page.locator("#employee-code").inputValue(), "");
assert.ok(await submitBtn.isDisabled());
// Errors are inline under the field; the typed code is kept; no popup.
for (const [code, rx] of [
  ["99", /không tồn tại/],
  ["04410", /ngừng hoạt động/],
  ["09999", /quyền làm việc tại trạm/],
]) {
  await kp(["clear", ...code]);
  await submitBtn.click();
  await page.waitForTimeout(350);
  assert.match(await loginErr(), rx, code);
  assert.equal(
    await page.locator("#employee-code").inputValue(),
    code,
    "code kept " + code,
  );
  assert.equal(
    await page.locator("#dialog[open]").count(),
    0,
    "no popup for input errors",
  );
}
await page.screenshot({ path: `${shots}/sevago-v7-login-error.png` });
// Typing again clears the error state.
await kp(["back"]);
assert.equal(await page.locator("#login-error").isHidden(), true);
// MES offline and unconfigured workstation.
await patchState("s.online = false;");
await kp(["0", "6", "3", "1", "2"]);
await submitBtn.click();
await page.waitForTimeout(350);
assert.match(await loginErr(), /Mất kết nối MES/);
await patchState("s.online = true; s.settings.deviceSeat = '';");
await kp(["0", "6", "3", "1", "2"]);
await submitBtn.click();
await page.waitForTimeout(350);
assert.match(await loginErr(), /chưa được cấu hình/);
await patchState("delete s.settings.deviceSeat;");
// Loading state + double tap → one login only; physical keyboard + Enter.
await page.locator("#employee-code").click();
await page.keyboard.type("0a6b312");
assert.equal(
  await page.locator("#employee-code").inputValue(),
  "06312",
  "letters filtered, string kept",
);
await page.keyboard.press("Enter");
await page.waitForTimeout(40);
assert.equal(
  await submitBtn.getAttribute("aria-busy"),
  "true",
  "loading state",
);
assert.ok(await submitBtn.isDisabled(), "disabled while checking");
await submitBtn.click({ force: true }).catch(() => {});
await page.locator("#bag-rows").waitFor();
assert.equal(await h1(), "Danh sách Bag", "straight to Bag List");
let s = await S();
assert.equal(
  s.auditLog.filter((e) => e.type === "worker-login").length,
  1,
  "no duplicate login",
);
assert.ok(
  s.auditLog.some((e) => e.type === "login-failed" && e.reason === "not-found"),
);
assert.ok(!JSON.stringify(s).includes("loginCode"), "typed code not persisted");
assert.match(await page.locator(".topbar .profile").innerText(), /Thiên Bụt/);
// Đổi nhân viên (Worker Menu) → empty Worker Login (no automatic re-login).
await A("switch"); // header worker information = Đổi nhân viên
await page.waitForTimeout(150);
assert.equal(await page.locator("#employee-code").inputValue(), "");
assert.ok((await S()).auditLog.some((e) => e.type === "worker-switch"));
assert.deepEqual(
  (await S()).scanVerifications,
  {},
  "switch clears scan verifications",
);
// Other demo employees.
await kp(["0", "5", "6", "7", "9"]);
await submitBtn.click();
await page.locator("#bag-rows").waitFor();
assert.match(await page.locator(".topbar .profile").innerText(), /Mai Phương/);
await A("switch"); // header "Đổi người"
// Lock screen reuses the same layout + keypad; wrong worker rejected.
await kp(["0", "6", "3", "1", "2"]);
await submitBtn.click();
await page.locator("#bag-rows").waitFor();
await runAction(page, "lock");
assert.match(await page.locator(".login-form h1").innerText(), /khóa/);
await kp(["0", "5", "6", "7", "9"]);
await submitBtn.click();
await page.waitForTimeout(350);
assert.match(await loginErr(), /không đúng/);
await kp(["clear", "0", "6", "3", "1", "2"]);
await submitBtn.click();
await page.locator("#bag-rows").waitFor();
// Device not authorised as kiosk: no password field, login blocked with a message.
await patchState(
  "s.settings.kioskAuthorized = false; s.auth = { authenticated: false, workerId: null, workspaceConfirmed: false, locked: false, lastActivity: Date.now() };",
);
assert.equal(await page.locator("[name=password]").count(), 0);
assert.match(
  await page.locator(".login-form").innerText(),
  /chưa được cấp quyền Kiosk/,
);
await kp(["0", "6", "3", "1", "2"]);
assert.ok(await submitBtn.isDisabled(), "login blocked off-kiosk");
await patchState("s.settings.kioskAuthorized = true;");
await kp(["0", "6", "3", "1", "2"]);
await submitBtn.click();
await page.locator("#bag-rows").waitFor();

/* ======================= Daily list: 20 Bags, 3 waves ======================= */
await A("demo");
await A("demo-daily-20");
assert.equal(await page.locator("tbody tr[data-id]").count(), 20);
assert.match(
  await page.locator(".daily-summary").innerText(),
  /Hôm nay 20 · Đã nhận 5 · Chưa nhận 15/,
);
assert.equal(
  await page.locator("[data-filter=in] .tab-count").innerText(),
  "15",
);
assert.match(
  await page.locator('tr[data-id="381750008"]').innerText(),
  /Đợt 2 MC đã giao/,
);
assert.match(
  await page.locator('tr[data-id="381750015"]').innerText(),
  /Đợt 3 dự kiến/,
);
const fullRows = await page.evaluate(() => {
  const w = document.querySelector(".table-wrap").getBoundingClientRect(),
    h = document.querySelector("thead th").getBoundingClientRect();
  return [...document.querySelectorAll("tr[data-id]")].filter((t) => {
    const b = t.getBoundingClientRect();
    return b.top >= h.bottom - 1 && b.bottom <= w.bottom + 1;
  }).length;
});
assert.ok(fullRows >= 6, "≥ 6 Bags visible: " + fullRows);
await page.screenshot({ path: `${shots}/sevago-v7-daily.png` });
const active = await bagOf("381750003");
assert.equal(active.state, "on");

/* ======================= Scan-first from a row ======================= */
await page.locator('tr[data-id="381750008"]').click();
await page.waitForTimeout(150);
assert.equal(await scanModal(), 1, "row opens the scan modal, not the detail");
assert.equal(await h1(), "Danh sách Bag");
assert.match(await page.locator(".scan-expected").innerText(), /381750008/);
const box = await page.locator("#dialog").boundingBox();
// Demo Mode adds the scanner simulation grid (popup ≤ 100dvh − 16px).
assert.ok(box.y >= 0 && box.y + box.height <= 600, "modal fits 1024×600");
await page.screenshot({ path: `${shots}/sevago-v7-scan.png` });
// With an expected Bag: unknown code, then any other Bag = mismatch; rescan.
for (const [code, rx] of [
  ["381799999", /Không tìm thấy/],
  ["381750009", /không khớp/],
  ["381759901", /không khớp/],
]) {
  await hidScan(page, code);
  assert.match(await scanError(), rx, code);
  assert.equal(await scanModal(), 1, "stays open to rescan");
}
await page.waitForTimeout(1300); // past the duplicate-scan debounce
await hidScan(page, "381750008");
assert.equal(
  await h1(),
  "Bag 381750008",
  "correct scan opens the right detail",
);
let b8 = await bagOf("381750008");
assert.equal(b8.state, "in", "never auto IN");
s = await S();
assert.equal(s.scanVerifications["381750008"].method, "scan");
assert.ok(
  s.auditLog.some((e) => e.type === "scan-rejected" && e.kind === "mismatch"),
);
assert.equal(s.activeExecutionBagId, "381750003", "active Bag untouched");
assert.equal(
  (await bagOf("381750003")).runSince,
  active.runSince,
  "timer untouched",
);
await back();

/* ======================= Header scan / search box ======================= */
// Without an expected Bag the specific traps are reported.
await A("scan-arm");
for (const [code, rx] of [
  ["381759901", /công nhân khác/],
  ["381759902", /công đoạn B5/],
]) {
  await hidScan(page, code);
  assert.match(await scanError(), rx, code);
}
await A("scan-cancel");
// HID scan with focus anywhere: Smart Scan → Bag chưa IN opens the
// Receiving Interface (no auto IN; 003 stays active / ON).
await page.locator(".list-footer").click({ position: { x: 5, y: 5 } });
await hidScan(page, "381750010");
assert.equal(
  await page.locator("#dialog[data-drawer=batch-in][open]").count(),
  1,
);
assert.equal(await page.locator("#dialog .rc-code").innerText(), "381750010");
assert.equal((await bagOf("381750010")).state, "in", "no auto IN");
assert.equal((await S()).activeExecutionBagId, "381750003");
await page.locator("#dialog [data-action=bi-close]").first().click();
// Typed code (slow, person) is not proof → scan modal; fast burst = scanner.
await page.locator("#bag-search").fill("381750011");
await page.locator("#bag-search").press("Enter");
assert.equal(await scanModal(), 1, "typed code asks for a scan");
await A("scan-cancel");
await page.locator("#bag-search").fill("");
await page.locator("#bag-search").click();
await hideKeyboard();
await page.keyboard.type("381750011", { delay: 5 });
await page.keyboard.press("Enter");
await page.waitForTimeout(300);
// Scanner burst into the search box = same Smart Scan (Bag chưa IN → IN).
assert.equal(
  await page.locator("#dialog .rc-code").innerText(),
  "381750011",
  "scanner burst into the search box",
);
await page.locator("#dialog [data-action=bi-close]").first().click();
await hideKeyboard();
if (await page.locator("[data-action=clear-search]").isVisible())
  await A("clear-search");

/* ======================= Barcode never lands in another form ======================= */
await page.locator('tr[data-id="381750003"]').click();
assert.equal(
  await h1(),
  "Bag 381750003",
  "ON Bag opens directly (already received)",
);
await A("pause");
await page.locator('.pause-option[data-value="other"]').click();
const note = page.locator("#dialog [name=note]");
await note.click();
await hideKeyboard();
await note.focus();
await page.keyboard.type("381750012", { delay: 5 });
await page.keyboard.press("Enter");
await page.waitForTimeout(300);
assert.equal(await note.inputValue(), "", "scan removed from the note field");
assert.equal(
  await page.locator("#dialog.pause-modal[open]").count(),
  1,
  "form kept open",
);
assert.equal((await bagOf("381750003")).state, "on");
await A("close");

/* ======================= Quick Receive (single scan) ======================= */
await A("scan");
assert.equal(await scanModal(), 1);
assert.match(
  await page.locator("#dialog .dialog-sub").innerText(),
  /Xác thực Bag vật lý/,
);
const b13 = await bagOf("381750013");
await hidScan(page, "381750013");
assert.equal(
  await page.locator("#dialog.receive-modal[open]").count(),
  1,
  "compact IN confirmation",
);
assert.equal(
  await page
    .locator("#dialog input:not([type=hidden]), #dialog [type=checkbox]")
    .count(),
  0,
  "no entry fields / checkboxes",
);
assert.equal(
  await page.locator(".topbar h1").innerText(),
  "Bag 381750003",
  "active Bag stays behind",
);
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(500);
const r13 = await bagOf("381750013");
assert.equal(r13.state, "ready", "IN confirmed, not ON");
assert.equal(r13.weights.length, b13.weights.length, "no weighing at IN");
assert.equal(r13.input, b13.input);
assert.equal(await page.locator(".topbar h1").innerText(), "Bag 381750003");
assert.equal((await bagOf("381750003")).runSince, active.runSince);
await back();

/* ======================= Manual fallback (permission + reason + audit) ======================= */
await page.locator('tr[data-id="381750014"]').click();
await A("scan-manual");
await page.locator("#dialog [name=manualCode]").fill("381750014");
await hideKeyboard();
await A("scan-manual-confirm");
assert.match(await page.locator("#dialog .form-error").innerText(), /lý do/);
await page.locator("#dialog [name=manualReason]").fill("Scanner hỏng nút");
await hideKeyboard();
await A("scan-manual-confirm");
assert.equal(await h1(), "Bag 381750014");
s = await S();
assert.equal(s.scanVerifications["381750014"].method, "manual");
assert.ok(
  s.auditLog.some(
    (e) => e.type === "manual-code" && e.reason === "Scanner hỏng nút",
  ),
);
await back();

/* ======================= Smart Scan → multi-Bag IN ======================= */
// No mode choice: the first new Bag opens the Receiving Interface, every
// further scan adds to it; errors stay inline and never add a Bag.
const notice = () => page.locator("#dialog .rc-notice").innerText();
for (const code of ["381750015", "381750016", "381750017"]) {
  await hidScan(page, code);
  await page.waitForTimeout(200);
}
assert.equal(
  await page.locator("#dialog[data-drawer=batch-in][open]").count(),
  1,
);
await hidScan(page, "381750016");
assert.match(await notice(), /quét trùng/);
await hidScan(page, "381759901");
assert.match(await notice(), /công nhân khác/);
await hidScan(page, "381750004");
assert.match(await notice(), /Hoàn tất hoặc hủy danh sách tiếp nhận/);
assert.equal(await page.locator(".bi-table tbody tr").count(), 3);
await page
  .locator('#dialog [data-action=bi-remove][data-id="381750017"]')
  .click();
assert.equal(await page.locator("#dialog [data-scan-count]").innerText(), "2");
await page.screenshot({ path: `${shots}/sevago-v7-batch-scan.png` });
assert.equal(await page.locator(".bi-table tbody tr").count(), 2);
assert.equal(
  await page
    .locator(".bi-table tbody tr", { hasText: "Đã quét Barcode" })
    .count(),
  2,
  "verified by the scans, nothing else to check",
);
assert.match(
  await page.locator("#confirm-batch-in").innerText(),
  /Xác nhận IN \(2 Bag\)/,
);
assert.ok(await page.locator("#confirm-batch-in").isEnabled());
await page.locator("#dialog [data-action=bi-close]").first().click();
for (const id of ["381750015", "381750016", "381750017"])
  assert.equal((await bagOf(id)).state, "in", "no auto IN");
assert.equal((await S()).activeExecutionBagId, "381750003");
assert.equal(
  (await bagOf("381750003")).runSince,
  active.runSince,
  "timer kept across screens",
);

/* ======================= Unscanned Bags cannot be batch-selected ======================= */
await A("select-mode");
assert.ok(
  await page
    .locator('[data-action=select-bag][data-id="381750018"]')
    .isDisabled(),
);
assert.ok(
  !(await page
    .locator('[data-action=select-bag][data-id="381750015"]')
    .isDisabled()),
  "scanned Bag selectable",
);
await A("select-mode");

/* ======================= State routing after scan ======================= */
// OFF (Chờ OUT) and OUT were received earlier → open directly, no transition.
await page.locator('tr[data-id="381750002"]').click();
assert.equal(await h1(), "Bag 381750002");
assert.equal((await bagOf("381750002")).state, "off");
await back();
await page.locator('tr[data-id="381750001"]').click();
assert.match(await page.locator(".state-panel").innerText(), /chỉ xem/i);
await back();
// Received but not started (ready) still requires the scan.
await page.locator('tr[data-id="381750004"]').click();
assert.equal(await scanModal(), 1);
await page
  .locator('#dialog [data-action=scan-demo][data-code="381750004"]')
  .first()
  .click();
await page.waitForTimeout(200);
assert.equal(await h1(), "Bag 381750004");
assert.equal((await bagOf("381750004")).state, "ready");
// Đổi nhân viên while a Bag is ON: no popup, Bag stays ON, timer untouched.
await back();
const onBefore = await bagOf("381750003");
await A("switch");
assert.equal(await page.locator("#employee-code").inputValue(), "");
assert.equal(await page.locator("#dialog[open]").count(), 0, "no popup");
const onAfter = await bagOf("381750003");
assert.equal(onAfter.state, "on");
assert.equal(onAfter.runSince, onBefore.runSince, "timer not reset");
assert.deepEqual((await S()).scanVerifications, {});
await kp(["0", "6", "3", "1", "2"]);
await submitBtn.click();
await page.locator("#bag-rows").waitFor();

/* ======================= Single IN from Bag Detail ======================= */
// Finish the active Bag context so 381750018 can be received from its detail.
await patchState(
  'const b = s.bags.find((x) => x.id === "381750003"); Object.assign(b, { state: "ready", runSince: null, startedAt: null }); Object.assign(s.bags.find((x) => x.id === "381750002"), { state: "out", outAt: Date.now() }); s.activeExecutionBagId = null;',
);
await page.locator("#bag-rows").waitFor();
const b18 = await bagOf("381750018");
await page.locator('tr[data-id="381750018"]').click();
await page.waitForTimeout(150);
assert.equal(await scanModal(), 1, "scan first");
await page
  .locator('#dialog [data-action=scan-demo][data-code="381750018"]')
  .first()
  .click();
await page.waitForTimeout(250);
assert.equal(await h1(), "Bag 381750018");
assert.match(
  await page.locator(".state-panel").innerText(),
  /Đã quét Barcode · Xác nhận IN/,
);
await A("receive");
assert.equal(
  await page.locator("#dialog.receive-modal[data-size=single][open]").count(),
  1,
);
await page.screenshot({ path: `${shots}/sevago-in-confirm.png` });
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(500);
const r18 = await bagOf("381750018");
assert.equal(r18.state, "ready", "IN → Chờ SETUP / ON, not ON");
assert.equal(r18.receivedQty, b18.qty);
assert.equal(r18.input, b18.input);
assert.equal(r18.weights.length, b18.weights.length, "no fake weighing");
assert.equal(r18.receivingCheck.workerId, "06312", "IN worker stored");
assert.ok(r18.receivedAt > 0, "IN time stored");
assert.ok(
  (await S()).auditLog.some(
    (e) => e.type === "in-confirmed" && e.bagId === "381750018",
  ),
);
assert.equal(
  await page.locator(".execution-action-bar [data-action=start]").count(),
  1,
  "next step: start",
);

assert.deepEqual(errors, []);
console.log(
  `PASS V7 ${engine}: industrial kiosk login (35/65, integrated keypad, leading 0, inline errors: not found / inactive / no station rights / MES offline / unconfigured, loading + no double login, physical keyboard, audit, Đổi nhân viên (also while ON), lock, blocked off-kiosk); daily 20 Bags / 3 waves summary + tabs, ≥6 rows; row → scan modal, trap codes + rescan, correct scan opens detail without IN; header HID + search burst vs typed; barcode blocked from forms; Quick Receive scan keeps active Bag/timer; manual fallback needs reason + audit; Batch Scan (duplicate / wrong worker / wrong state / remove) → compact Batch IN confirmation; single IN from Detail (scan → confirm, no weighing); unscanned not selectable; routing OFF/OUT/ready; no console errors.`,
);
await browser.close();
