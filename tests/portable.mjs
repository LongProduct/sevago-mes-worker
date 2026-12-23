// Portable build check: run against the EXPORTED app over file://.
//   APP_URL=file:///…/SEVAGO-Worker-Portable/app/index.html node tests/portable.mjs
//   APP_URL=file:///…/SEVAGO-Worker-SingleFile-v1.0.html   node tests/portable.mjs
// Offline, no network requests, embedded font, persistence across a browser
// restart (persistent profile), reset demo, fullscreen API, no console errors.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadPlaywright } from "./playwright.mjs";
import { openRow, openIncomingList, hidScan, systemLogin } from "./helpers.mjs";
const pw = loadPlaywright(),
  engine = process.env.BROWSER || "chromium",
  url = process.env.APP_URL;
assert.ok(
  url?.startsWith("file://"),
  "APP_URL must be the exported file:// URL",
);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "sevago portable "));
const network = [],
  errors = [];
async function launch() {
  const ctx = await pw[engine].launchPersistentContext(profile, {
    headless: true,
    viewport: { width: 1024, height: 600 },
    offline: true,
    ...(engine === "chromium" ? { hasTouch: true } : {}),
    ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  });
  // Hard offline: abort and record any request that is not local.
  await ctx.route(/^(https?|wss?):/, (route) => {
    network.push(route.request().url());
    return route.abort();
  });
  const page = ctx.pages()[0] || (await ctx.newPage());
  page.on("request", (r) => {
    if (!/^(file|data|blob|about):/.test(r.url())) network.push(r.url());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return { ctx, page };
}
const key = "sevago-mes-worker-demo-v3";
const A = async (page, a) => {
  await page.locator(`[data-action="${a}"]`).first().click();
  await page.waitForTimeout(150);
};

// Session 1 — offline from the start.
let { ctx, page } = await launch();
await page.goto(url);
const boot = await page.evaluate(() => ({
  modules: [
    "ModalDismiss",
    "DemoLayout",
    "ScannerDemoLayout",
    "TaskList",
    "Display",
    "Core",
    "Mock",
    "Services",
    "Keyboard",
    "Execution",
    "ProductImages",
    "Receiving",
    "Pause",
    "BusinessActions",
    "ExchangeData",
    "Exchange",
    "ExchangeService",
    "ExchangeView",
    "Mc",
    "BatchIn",
    "Off",
    "Scan",
    "Keypad",
  ].filter((m) => !window.Sevago?.[m]),
  font: document.fonts.check('16px "Be Vietnam Pro"'),
  family: getComputedStyle(document.body).fontFamily,
  online: navigator.onLine,
}));
assert.deepEqual(boot.modules, [], "all modules loaded");
await page.evaluate(() => document.fonts.ready);
assert.ok(
  await page.evaluate(() => document.fonts.check('16px "Be Vietnam Pro"')),
  "embedded font available offline",
);
await systemLogin(page);
await page.locator("[name=employee]").fill("06312");
await page.locator("button[type=submit]").click();
await page.locator("#bag-rows").waitFor();
assert.equal(await page.locator(".bag-task").count(), 30);
// One real flow offline: receive → ON → pause/resume via the adaptive modal.
await openRow(page, "381746439");
await A(page, "start"); // Direct ON
await page.waitForTimeout(400);
await A(page, "pause");
await page.locator('[data-action=choice][data-value="break"]').click();
await page.locator("#confirm-pause").click();
await page.waitForTimeout(400);
let s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
assert.equal(s.bags.find((b) => b.id === "381746439").state, "pause");
const motion = await page.evaluate(
  () =>
    getComputedStyle(document.querySelector(".chevron-inner"), "::before")
      .animationName,
);
assert.ok(motion, "stepper styles loaded");
assert.equal(
  await page.evaluate(() => typeof document.documentElement.requestFullscreen),
  "function",
  "fullscreen API available",
);
// Two-layer login offline: Đổi nhân viên → 05679 (own 16 Bags) → back.
await page.keyboard.press("Escape").catch(() => {});
await page.locator("[data-action=switch]").first().click();
await page.locator("#employee-code").waitFor();
assert.equal(await page.locator("#employee-code").inputValue(), "");
await page.locator("[name=employee]").fill("05679");
await page.locator(".login-form button[type=submit]").click();
await page.locator("#bag-rows").waitFor();
assert.equal(await page.locator(".bag-task").count(), 16);
await page.locator("[data-action=switch]").first().click();
await page.locator("[name=employee]").fill("06312");
await page.locator(".login-form button[type=submit]").click();
await page.locator("#bag-rows").waitFor();
// Footer shows persistent storage (no "Chỉ lưu phiên" fallback).
assert.doesNotMatch(await page.locator(".footer").innerText(), /Chỉ lưu phiên/);
await ctx.close();

// Session 2 — restart the browser: data survives.
({ ctx, page } = await launch());
await page.goto(url);
await page.locator("#bag-rows, [name=employee]").first().waitFor();
s = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
assert.equal(
  s?.bags.find((b) => b.id === "381746439").state,
  "pause",
  "Local Storage kept after browser restart",
);
// Reset demo restores sample data.
if (await page.locator("[name=employee]").count()) {
  await systemLogin(page);
  await page.locator("[name=employee]").fill("06312");
  await page.locator("button[type=submit]").click();
  await page.locator("#bag-rows").waitFor();
}
await A(page, "demo");
await A(page, "reset-confirm");
await page.locator("#dialog [data-action=reset]").click();
await page.waitForTimeout(500);
s = await page.evaluate(
  (k) => JSON.parse(localStorage.getItem(k) || "null"),
  key,
);
const resetBag = s?.bags?.find((b) => b.id === "381746439");
assert.equal(resetBag?.state, "ready", "reset demo restores sample data");
await ctx.close();
fs.rmSync(profile, { recursive: true, force: true });

assert.deepEqual(network, [], "no network requests");
assert.deepEqual(errors, []);
console.log(
  `PASS portable ${engine}: file:// offline boot, 23 modules, embedded font, two-layer login + Đổi nhân viên, real flow (ON → PAUSE), stepper motion CSS, fullscreen API, persistent storage across browser restart, reset demo, zero network requests, no console errors.`,
);
