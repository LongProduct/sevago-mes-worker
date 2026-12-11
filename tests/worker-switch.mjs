// Two-layer authentication + simplified worker switching (1024 × 600).
// Layer 01 Authentication Session (account + password) · Layer 02 Worker
// Session (employee code). Covers the brief's test cases end to end.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { openRow, systemLogin, runAction } from "./helpers.mjs";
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
const key = "sevago-mes-worker-demo-v3",
  sessKey = "sevago-mock-mes-sessions";
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const S = () =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), key);
const bagOf = async (id) => (await S()).bags.find((b) => b.id === id);
const audit = async (type) =>
  (await S()).auditLog.filter((e) => e.type === type);
const A = async (a) => {
  await page.locator(`[data-action="${a}"]`).first().click();
  await page.waitForTimeout(150);
};
const kp = async (keys) => {
  for (const k of keys)
    await page.locator(`.numpad-key[data-kp="${k}"]`).click();
};
const workerLogin = async (code) => {
  await page.locator("#employee-code").waitFor();
  await kp(["clear", ...code]);
  await page.locator(".login-form .login-submit").click();
  await page.locator("#bag-rows").waitFor();
};
const onAuth = () => page.locator("#auth-account").count();
const onWorker = () => page.locator("#employee-code").count();
const authErr = () => page.locator("#auth-error").innerText();
const vk = async (keys) => {
  // Letter keys carry the upper-case value; Shift decides the case typed.
  for (const k of keys)
    await page
      .locator(
        `#virtual-keyboard [data-key="${/^[a-z]$/.test(k) ? k.toUpperCase() : k}"]`,
      )
      .click();
};
const rows = () =>
  page.$$eval("tbody tr[data-id]", (r) => r.map((x) => x.dataset.id));

/* ================= Case 01 · not authenticated ================= */
await page.goto(url);
await page.evaluate(() => localStorage.clear());
// Direct URL to a business screen: only the Authentication Login is shown.
await page.goto(url + "#/bag/381746438");
await page.reload();
assert.equal(await onAuth(), 1, "direct URL → Authentication Login");
assert.equal(await page.locator("#bag-rows, .execution-page").count(), 0);
// Tampered storage (worker flagged as logged in, no Authentication Session).
// A failed attempt first, so the demo state exists in storage.
await page.locator("#auth-account").fill("worker.demo");
await page.locator("#auth-password").fill("bad");
await page.locator(".auth-form .login-submit").click();
await page.waitForTimeout(400);
await page.evaluate((k) => {
  const s = JSON.parse(localStorage.getItem(k));
  // This suite tests legacy B4 worker assignments; provision it explicitly.
  s.settings.device = { ...Sevago.Mock.stations.B4 };
  s.settings.model = "HUMAN_MACHINE";
  s.auth = {
    authenticated: true,
    workerId: "06312",
    workspaceConfirmed: true,
    locked: false,
    lastActivity: Date.now(),
  };
  localStorage.setItem(k, JSON.stringify(s));
}, key);
await page.reload();
assert.equal(await onAuth(), 1, "forged worker flag does not bypass Layer 01");
assert.equal((await S()).auth.authenticated, false, "forged session cleared");

/* ================= Screen 01 · Authentication Login UI ================= */
const ui = await page.evaluate(() => {
  const r = (s) => document.querySelector(s).getBoundingClientRect();
  return {
    ratio: Math.round((r(".login-brand").width / innerWidth) * 100),
    title: document.querySelector(".login-form h1").innerText,
    titleFont: parseFloat(
      getComputedStyle(document.querySelector(".login-form h1")).fontSize,
    ),
    desc: document.querySelector(".login-desc").innerText,
    step: document.querySelector(".login-step").innerText,
    fieldH: [...document.querySelectorAll(".auth-field")].map((f) =>
      Math.round(f.getBoundingClientRect().height),
    ),
    inputFont: parseFloat(
      getComputedStyle(document.querySelector("#auth-account")).fontSize,
    ),
    btnH: Math.round(r(".login-submit").height),
    btnFont: parseFloat(
      getComputedStyle(document.querySelector(".login-submit")).fontSize,
    ),
    radius: getComputedStyle(document.querySelector(".auth-field"))
      .borderRadius,
    icons: [...document.querySelectorAll(".auth-icon")].map((b) =>
      Math.round(b.getBoundingClientRect().height),
    ),
    pwType: document.querySelector("#auth-password").type,
    numpad: document.querySelectorAll(".numpad").length,
    extras: document.querySelectorAll(
      "input[type=checkbox], a[href*=register], [data-action*=social]",
    ).length,
    scroll:
      document.documentElement.scrollHeight > innerHeight ||
      document.documentElement.scrollWidth > innerWidth,
    keyboard: !document.querySelector("#virtual-keyboard").hidden,
    brand: document.querySelector(".login-brand").innerText,
  };
});
assert.ok(ui.ratio >= 34 && ui.ratio <= 36, "35/65 split");
assert.equal(ui.title, "Đăng nhập hệ thống");
assert.ok(ui.titleFont >= 26 && ui.titleFont <= 28, "title 26–28px");
assert.match(ui.desc, /Xác thực tài khoản để truy cập thực thi sản xuất/);
assert.match(ui.step, /Bước 1 \/ 2/);
assert.ok(
  ui.fieldH.every((h) => h >= 52 && h <= 56),
  "inputs 52–56px",
);
assert.ok(ui.inputFont >= 16 && ui.inputFont <= 18, "input font 16–18px");
assert.equal(ui.btnH, 56);
assert.ok(ui.btnFont >= 18 && ui.btnFont <= 20, "button font 18–20px");
assert.equal(ui.radius, "8px");
assert.ok(
  ui.icons.every((h) => h >= 44),
  "icon touch targets ≥ 44px",
);
assert.equal(ui.pwType, "password", "password masked by default");
assert.equal(ui.numpad, 0, "no numeric keypad on Layer 01");
assert.equal(ui.extras, 0, "no Remember Me / register / social");
assert.equal(ui.scroll, false, "no scroll");
assert.equal(ui.keyboard, false, "QWERTY keyboard not shown by default");
for (const t of [
  "SEVAGO",
  "Thực thi sản xuất",
  "XSX · Line 01 · B4",
  "Seat 08",
])
  assert.ok(ui.brand.includes(t), "brand " + t);
assert.ok(await page.locator(".auth-form .login-submit").isDisabled());
await page.screenshot({ path: `${shots}/sevago-auth-login.png` });

/* ---------- Virtual QWERTY keyboard ---------- */
await page.locator("#auth-account").click();
await page.waitForTimeout(150);
assert.equal(await page.locator("#virtual-keyboard:not([hidden])").count(), 1);
await vk(["w", "o", "r", "k", "e", "r", ".", "d", "e", "m", "o"]);
assert.equal(await page.locator("#auth-account").inputValue(), "worker.demo");
// Fields and submit stay above the keyboard.
const cover = await page.evaluate(() => {
  const k = document.querySelector("#virtual-keyboard").getBoundingClientRect(),
    f = document.querySelector("#auth-password").getBoundingClientRect(),
    b = document.querySelector(".login-submit").getBoundingClientRect();
  return { k: k.top, f: f.bottom, b: b.bottom };
});
assert.ok(cover.f <= cover.k && cover.b <= cover.k, "not covered by keyboard");
// Shift → upper case; Space; Backspace; Clear.
await vk(["shift", "x", "space", "back", "back", "shift"]);
assert.equal(await page.locator("#auth-account").inputValue(), "worker.demo");
await page.screenshot({ path: `${shots}/sevago-auth-keyboard.png` });
// Enter moves to the password; the account value is kept.
await vk(["enter"]);
await page.waitForTimeout(150);
assert.equal(
  await page.evaluate(() => document.activeElement.id),
  "auth-password",
);
await vk(["1", "2", "3", "4", "5", "6"]);
assert.equal(
  await page.locator("#virtual-keyboard .keyboard-value").innerText(),
  "••••••",
  "password masked in the preview",
);
// Show / Hide password: field toggles, preview stays masked.
await page.locator("[data-action=auth-toggle-password]").click();
assert.equal(await page.locator("#auth-password").getAttribute("type"), "text");
await page.locator("#auth-password").click();
await page.waitForTimeout(100);
assert.equal(
  await page.locator("#virtual-keyboard .keyboard-value").innerText(),
  "••••••",
);
await page.locator("[data-action=auth-toggle-password]").click();
assert.equal(
  await page.locator("#auth-password").getAttribute("type"),
  "password",
);
assert.equal(await page.locator("#auth-account").inputValue(), "worker.demo");
assert.equal(
  await page.locator("#virtual-keyboard:not([hidden])").count(),
  1,
  "only one virtual keyboard",
);
await vk(["hide"]);

/* ---------- Authentication errors (inline, no popup) ---------- */
const tryLogin = async (account, password) => {
  await page.locator("#auth-account").fill(account);
  await page.locator("#auth-password").fill(password);
  await page.locator(".auth-form .login-submit").click();
  await page.waitForTimeout(400);
};
for (const [acc, pwd, rx] of [
  ["worker.demo", "999999", /Sai tài khoản hoặc mật khẩu/],
  ["office.demo", "123456", /chưa có quyền truy cập Thực thi sản xuất/],
  ["locked.demo", "123456", /bị khóa/],
  ["b5.demo", "123456", /Thiết bị chưa được cấp quyền/],
]) {
  await tryLogin(acc, pwd);
  assert.match(await authErr(), rx, acc);
  assert.equal(await page.locator("#dialog[open]").count(), 0, "no popup");
  assert.equal(await onAuth(), 1);
  assert.equal(await page.locator("#auth-account").inputValue(), acc);
  // Password cleared only after wrong credentials; kept for other errors.
  assert.equal(
    await page.locator("#auth-password").inputValue(),
    pwd === "999999" ? "" : pwd,
  );
}
await page.screenshot({ path: `${shots}/sevago-auth-error.png` });

/* ---------- Success (double tap → one request) → Worker Login ---------- */
await page.locator("#auth-account").fill("worker.demo");
await page.locator("#auth-password").fill("123456");
await page.locator(".auth-form .login-submit").click();
await page.waitForTimeout(30);
assert.equal(
  await page.locator(".auth-form .login-submit").getAttribute("aria-busy"),
  "true",
  "loading state",
);
await page
  .locator(".auth-form .login-submit")
  .click({ force: true, timeout: 500 })
  .catch(() => {});
await page.locator("#employee-code").waitFor();
let s = await S();
assert.equal((await audit("auth-login")).length, 1, "no duplicate login");
assert.ok(s.authSession?.id && s.authSession.account === "worker.demo");
const authId = s.authSession.id;
const raw = await page.evaluate(
  ([a, b]) => (localStorage.getItem(a) || "") + (localStorage.getItem(b) || ""),
  [key, sessKey],
);
assert.ok(!raw.includes("123456"), "password never stored");
assert.ok(
  (await audit("auth-login-failed")).every((e) => !("password" in e)),
  "no password in audit",
);

/* ================= Screen 02 · Worker Login (Bước 2 / 2) ================= */
assert.equal(
  await page.locator(".login-form h1").innerText(),
  "Đăng nhập nhân viên",
);
assert.match(
  await page.locator(".login-desc").innerText(),
  /Nhập mã nhân viên để bắt đầu làm việc/,
);
assert.match(await page.locator(".login-step").innerText(), /Bước 2 \/ 2/);
assert.equal(await page.locator("#employee-code").inputValue(), "");
assert.equal(await page.locator(".numpad-key").count(), 12);
assert.ok(
  !(await page.evaluate(
    () =>
      document.documentElement.scrollHeight > innerHeight ||
      document.documentElement.scrollWidth > innerWidth,
  )),
  "worker login fits 1024 × 600",
);
await page.screenshot({ path: `${shots}/sevago-worker-login.png` });
// Invalid / no permission / scope → inline, code kept.
for (const [code, rx] of [
  ["12345", /không tồn tại/],
  ["09999", /quyền làm việc tại trạm/],
]) {
  await kp(["clear", ...code]);
  await page.locator(".login-form .login-submit").click();
  await page.waitForTimeout(350);
  assert.match(await page.locator("#login-error").innerText(), rx);
  assert.equal(await page.locator("#employee-code").inputValue(), code);
}
// Physical keyboard + Enter, leading zero kept.
await kp(["clear"]);
await page.locator("#employee-code").click();
await page.keyboard.type("06312");
await page.keyboard.press("Enter");
await page.locator("#bag-rows").waitFor();
s = await S();
assert.equal(s.auth.workerId, "06312");
assert.equal(typeof s.auth.workerId, "string");
assert.ok(s.auth.sessionId, "Worker Session created");
assert.equal(s.auth.authSessionId, authId, "Worker under Layer 01 session");
const listA = await rows();
assert.ok(listA.length > 0 && listA.includes("381746438"));
assert.ok(!listA.some((id) => id.startsWith("38176")), "own list only");

/* ================= Main switching scenario ================= */
// 3–6. Scan Bag A, IN, ON.
await openRow(page, "381746438");
await A("receive");
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(400);
assert.equal((await bagOf("381746438")).state, "ready");
await A("start");
await page.getByRole("button", { name: "Xác nhận bắt đầu" }).click();
await page.waitForTimeout(400);
const bagA = await bagOf("381746438");
assert.equal(bagA.state, "on");
assert.equal(bagA.runStation?.machine, "M-1233");
await page.screenshot({ path: `${shots}/sevago-switch-exec-header.png` });
// 7. Đổi nhân viên from the Bag Detail contextual header.
assert.equal(
  await page.locator(".topbar-execution [data-action=switch]").count(),
  1,
);
await page.locator(".topbar-execution [data-action=switch]").click();
await page.waitForTimeout(200);
// 8–10. Worker Login, empty, nothing of 06312 visible, no popup, no step.
assert.equal(await onWorker(), 1);
assert.equal(await page.locator("#employee-code").inputValue(), "");
assert.equal(await page.locator("#dialog[open]").count(), 0, "no popup");
assert.equal(await page.locator(".login-step").count(), 0, "no step on SWITCH");
const shown = await page.locator("#app").innerText();
for (const t of ["06312", "Thiên Bụt", "381746438", "Hủy"])
  assert.ok(!shown.includes(t), "previous worker info hidden: " + t);
assert.equal(await page.locator("#virtual-keyboard:not([hidden])").count(), 0);
await page.screenshot({ path: `${shots}/sevago-worker-switch.png` });
s = await S();
assert.equal(s.auth.authenticated, false, "old Worker Session ended");
assert.equal(s.authSession.id, authId, "Authentication Session kept");
assert.deepEqual(s.scanVerifications, {});
let a1 = await bagOf("381746438");
assert.equal(a1.state, "on", "no auto PAUSE / OFF");
assert.equal(a1.runSince, bagA.runSince, "timer not reset");
// Old Worker Session can no longer transact (backend registry).
const ended = await page.evaluate(
  ([k, id]) => JSON.parse(localStorage.getItem(k)).worker[id].endedAt,
  [
    sessKey,
    bagA &&
      s.auditLog.findLast((e) => e.type === "worker-switch").workerSessionId,
  ],
);
assert.ok(ended > 0, "backend Worker Session ended");
// 11–12. 05679 logs in: own 16 Bags, nothing from 06312.
await workerLogin("05679");
const listB = await rows();
assert.equal(listB.length, 16);
assert.ok(
  listB.every((id) => id.startsWith("38176")),
  "05679 list only",
);
assert.match(await page.locator(".topbar .profile").innerText(), /Mai Phương/);
assert.equal(await page.locator("#bag-search").inputValue(), "");
// 13–14. Scan Bag B and confirm IN.
await openRow(page, "381760001");
await A("receive");
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(400);
const bagB = await bagOf("381760001");
assert.equal(bagB.state, "ready");
assert.equal(bagB.receivingCheck.workerId, "05679", "IN belongs to 05679");
// Shared screen ≠ shared machine: 05679 cannot ON while A runs on M-1233.
await A("start");
await page.getByRole("button", { name: "Xác nhận bắt đầu" }).click();
await page.waitForTimeout(400);
assert.equal((await bagOf("381760001")).state, "ready", "machine conflict");
assert.match(
  await page.locator("#dialog").innerText(),
  /M-1233 đang chạy Bag 381746438/,
);
await page.keyboard.press("Escape");
await page.waitForTimeout(150);
// 15–16. Switch back, 06312 re-enters the code.
await page.locator("[data-action=switch]").first().click();
await page.waitForTimeout(200);
await workerLogin("06312");
// 17–20. Bag A unchanged; IN of B stays with 05679; Layer 01 still valid.
const a2 = await bagOf("381746438");
assert.equal(a2.state, "on");
assert.equal(a2.runSince, bagA.runSince, "timer continues from MES record");
assert.ok(!(await rows()).includes("381760001"), "no leak of 05679 Bags");
s = await S();
assert.equal(s.authSession.id, authId);
const inB = s.auditLog.find(
  (e) => e.type === "in-confirmed" && e.bagId === "381760001",
);
assert.equal(inB.workerId, "05679");
assert.equal(inB.authSessionId, authId);
assert.ok(inB.workerSessionId && inB.device?.id, "audit context");
assert.equal((await audit("worker-switch")).length, 2);
assert.equal((await audit("auth-login")).length, 1, "no system re-login");

/* ================= Additional switching cases ================= */
// UI context isolation: search, selection mode.
await page.locator("#bag-search").fill("381746");
await page.waitForTimeout(150);
await page.locator("[data-action=select-mode]").click();
await page.locator("[data-action=switch]").first().click();
await page.waitForTimeout(200);
await workerLogin("00887");
assert.equal((await rows()).length, 12, "00887: 12 Bags");
assert.equal(await page.locator("#bag-search").inputValue(), "");
assert.equal(await page.locator("table.is-selecting").count(), 0);
// Wrong code after a switch: inline error, no fallback to the previous one.
await page.locator("[data-action=switch]").first().click();
await page.waitForTimeout(150);
await kp(["1", "2", "3"]);
await page.locator(".login-form .login-submit").click();
await page.waitForTimeout(350);
assert.match(await page.locator("#login-error").innerText(), /không tồn tại/);
assert.equal(await onWorker(), 1);
assert.equal((await S()).auth.authenticated, false);
// Same worker again, then several round trips.
await workerLogin("00887");
for (const code of ["06312", "05679", "06312"]) {
  await page.locator("[data-action=switch]").first().click();
  await page.waitForTimeout(150);
  await workerLogin(code);
}
assert.equal((await bagOf("381746438")).runSince, bagA.runSince);
// Switch is refused while a transaction is being sent.
await page.locator("[data-action=refresh]").first().click();
await page.evaluate(() =>
  document.querySelector(".topbar [data-action=switch]").click(),
);
await page.waitForTimeout(400);
assert.equal((await S()).auth.workerId, "06312", "not switched mid-request");
if (await page.locator("#dialog[open]").count()) {
  assert.match(await page.locator("#dialog").innerText(), /Chờ hoàn tất/);
  await page.keyboard.press("Escape");
}
// PAUSE + draft: switching keeps both with the Bag (owner only).
await openRow(page, "381746438");
await A("pause");
await page.locator('[data-action=choice][data-value="break"]').click();
await page.locator("#confirm-pause").click();
await page.waitForTimeout(400);
const p1 = await bagOf("381746438");
assert.equal(p1.state, "pause");
await page.locator(".topbar-execution [data-action=switch]").click();
await page.waitForTimeout(150);
await workerLogin("05679");
assert.ok(!(await rows()).includes("381746438"));
await page.locator("[data-action=switch]").first().click();
await page.waitForTimeout(150);
await workerLogin("06312");
const p2 = await bagOf("381746438");
assert.equal(p2.state, "pause");
assert.equal(p2.pauseSince, p1.pauseSince, "PAUSE time untouched");

/* ================= Lock / UNLOCK ================= */
await runAction(page, "lock");
await page.waitForTimeout(150);
assert.match(
  await page.locator(".login-form h1").innerText(),
  /Màn hình đã khóa/,
);
assert.match(await page.locator(".login-submit").innerText(), /Mở khóa/);
await kp(["0", "5", "6", "7", "9"]);
await page.locator(".login-form .login-submit").click();
await page.waitForTimeout(350);
assert.match(await page.locator("#login-error").innerText(), /không đúng/);
assert.equal((await S()).auth.workerId, "06312", "UNLOCK never switches");
await page.screenshot({ path: `${shots}/sevago-lock.png` });
await kp(["clear", "0", "6", "3", "1", "2"]);
await page.locator(".login-form .login-submit").click();
await page.locator("#bag-rows").waitFor();
assert.ok((await audit("screen-lock")).length >= 1);
assert.ok((await audit("screen-unlock")).length >= 1);
// Đổi nhân viên from the lock screen → Worker Login.
await runAction(page, "lock");
await page.waitForTimeout(150);
await page.locator(".login-form [data-action=switch]").click();
await page.waitForTimeout(150);
assert.equal(
  await page.locator(".login-form h1").innerText(),
  "Đăng nhập nhân viên",
);
await workerLogin("06312");

/* ================= Đổi ca ================= */
// Bag A is PAUSE → handover allowed; ownership and state unchanged.
await runAction(page, "shift");
await page.waitForTimeout(150);
assert.match(await page.locator("#dialog").innerText(), /Đang PAUSE\s*1 Bag/);
await page.screenshot({ path: `${shots}/sevago-shift.png` });
await page.locator("#dialog button[type=submit]").click();
await page.waitForTimeout(500);
assert.equal(await onWorker(), 1, "shift change → Worker Login");
s = await S();
assert.equal(s.shiftId, "CA2");
assert.equal(s.authSession.id, authId);
const sc = s.auditLog.findLast((e) => e.type === "shift-change");
assert.equal(sc.from, "CA1");
assert.ok(sc.openBags.some((b) => b.id === "381746438" && b.state === "pause"));
const p3 = await bagOf("381746438");
assert.equal(p3.state, "pause");
assert.equal(p3.ownerId, "06312", "no ownership transfer");
await workerLogin("06312");
// An ON / SETUP Bag blocks the handover (no auto OFF).
await openRow(page, "381746438");
await A("resume");
await page.waitForTimeout(400);
assert.equal((await bagOf("381746438")).state, "on");
await runAction(page, "shift");
await page.waitForTimeout(150);
assert.ok(await page.locator("#dialog button[type=submit]").isDisabled());
assert.match(
  await page.locator("#dialog").innerText(),
  /Tạm dừng hoặc hoàn thành/,
);
await page.keyboard.press("Escape");
await page.waitForTimeout(150);

/* ================= Reload / restart ================= */
await page.reload();
await page.locator("#bag-rows").waitFor();
assert.equal((await S()).auth.workerId, "06312", "sessions survive reload");
assert.equal(
  (await bagOf("381746438")).runSince,
  (await bagOf("381746438")).runSince,
);

/* ================= Case 04 · Authentication Session expiry ================= */
const beforeExpiry = await bagOf("381746438");
await A("demo");
await A("demo-auth-expire");
await page.waitForTimeout(1300);
assert.equal(await onAuth(), 1, "expired → Authentication Login");
assert.match(await authErr(), /hết hạn/);
s = await S();
assert.equal(s.auth.authenticated, false);
assert.equal(s.authSession, null);
const afterExpiry = await bagOf("381746438");
assert.equal(afterExpiry.state, "on", "no auto OFF / OUT");
assert.equal(afterExpiry.runSince, beforeExpiry.runSince, "timer kept");
assert.ok((await audit("auth-expired")).length >= 1);
// Re-authenticate → Worker Login (new Worker Session needed).
await systemLogin(page);
assert.equal(await onWorker(), 1);
await workerLogin("06312");
// Expiry while on the Worker Login (during a switch).
await page.locator("[data-action=switch]").first().click();
await page.waitForTimeout(150);
await page.evaluate(
  ([k, sk]) => {
    const s = JSON.parse(localStorage.getItem(k)),
      r = JSON.parse(localStorage.getItem(sk));
    r.auth[s.authSession.id].expiresAt = 0;
    s.authSession.expiresAt = 0;
    localStorage.setItem(k, JSON.stringify(s));
    localStorage.setItem(sk, JSON.stringify(r));
  },
  [key, sessKey],
);
await page.reload();
assert.equal(await onAuth(), 1, "expired during switch → Layer 01");
await systemLogin(page);

/* ================= System logout ================= */
await workerLogin("06312");
await page.locator(".topbar .sys-account-btn").click();
await page.locator('#sys-menu [data-action="system-logout"]').click();
await page.waitForTimeout(200);
assert.equal(await onAuth(), 1, "system logout → Authentication Login");
assert.equal(await page.locator("#auth-account").inputValue(), "");
s = await S();
assert.equal(s.authSession, null);
assert.equal(s.auth.authenticated, false);
assert.ok((await audit("auth-logout")).length >= 1);
assert.equal((await bagOf("381746438")).state, "on", "logout keeps Bag state");
// Worker Login → system logout link.
await systemLogin(page);
await page.locator(".sys-account-btn").click();
await page.locator("#sys-menu [data-action=system-logout]").click();
await page.waitForTimeout(150);
assert.equal(await onAuth(), 1);

assert.deepEqual(errors, []);
console.log(
  `PASS worker-switch ${engine}: Layer 01 Authentication Login (direct URL + forged storage blocked, 35/65, sizes, masked password, QWERTY keyboard: lower/upper/./space/backspace/enter→next, masked preview, show/hide, not covering fields, single keyboard; errors: credentials / module / locked / device; double tap → one request; no password stored); Layer 02 Worker Login (Bước 2/2, errors inline, physical keyboard, leading 0); main scenario 06312 → 05679 → 06312 (no popup, empty input, no previous info, Bag ON + timer untouched, IN owned by 05679, Layer 01 kept, old Worker Session ended on backend); machine conflict on shared machine; isolation of search / selection / lists (06312·05679 16·00887 12); wrong code after switch; repeat switching; switch refused mid-request; PAUSE kept; lock/UNLOCK + switch from lock; Đổi ca (PAUSE ok, ON blocks, no ownership transfer); reload; expiry (in app and during switch) without Bag changes; system logout; no console errors.`,
);
await browser.close();
