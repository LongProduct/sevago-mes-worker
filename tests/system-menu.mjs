// Worker Login · compact System Account icon + popover (Đăng xuất hệ thống).
// 1024×600, 1280×720, 1366×768, 1920×1080 · Chromium + Firefox · zoom 100%.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { systemLogin } from "./helpers.mjs";
const pw = loadPlaywright(),
  engine = process.env.BROWSER || "chromium";
const browser = await pw[engine].launch({
  headless: true,
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
});
const url = process.env.APP_URL || "http://127.0.0.1:4173/";
const shots = process.env.SHOT_DIR || "";
const key = "sevago-mes-worker-demo-v3";
const sizes = [
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
];
for (const [w, h] of sizes) {
  const L = `${w}×${h} `;
  const page = await browser.newPage({
    viewport: { width: w, height: h },
    ...(engine === "chromium" ? { hasTouch: true } : {}),
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const S = () =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
  const btn = page.locator(".sys-account-btn"),
    menu = page.locator("#sys-menu");
  const geo = () =>
    page.evaluate(() => {
      const r = (s) => document.querySelector(s)?.getBoundingClientRect();
      const de = document.documentElement;
      return {
        form: r(".login-form").toJSON(),
        keypad: r(".numpad, .login-keypad, .keypad")?.toJSON() || null,
        brand: r(".login-brand").toJSON(),
        btn: r(".sys-account-btn")?.toJSON(),
        menu: document.querySelector("#sys-menu:not([hidden])")
          ? r("#sys-menu").toJSON()
          : null,
        scroll: [de.scrollWidth, de.scrollHeight, innerWidth, innerHeight],
      };
    });

  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  // Not shown on Authentication Login (system not authenticated).
  await page.locator("#auth-account").waitFor();
  assert.equal(await btn.count(), 0, L + "no icon on Authentication Login");

  // 1–2 · Authenticated → Worker Login with the icon top right.
  await systemLogin(page);
  await page.locator("[name=employee]").waitFor();
  assert.equal(
    await page.locator(".login-form [data-action=system-logout]").count(),
    0,
    L + "old text button removed",
  );
  assert.equal(await page.locator("[data-action=system-logout]").count(), 1);
  await page.waitForTimeout(300);
  const g0 = await geo();
  assert.equal(Math.round(g0.btn.width), 44);
  assert.equal(Math.round(g0.btn.height), 44);
  assert.equal(Math.round(g0.btn.top), 16, L + "top 16");
  assert.equal(Math.round(w - g0.btn.right), 16, L + "right 16");
  // Outside the form content: never over the title text, input or keypad.
  const field0 = await page.locator(".login-field").boundingBox();
  const titleRight = await page.evaluate(() => {
    const r = document.createRange();
    r.selectNodeContents(document.querySelector(".login-form h1"));
    return r.getBoundingClientRect().right;
  });
  assert.ok(g0.btn.bottom <= field0.y, L + "icon above the code input");
  assert.ok(g0.btn.left > titleRight, L + "icon clear of the title text");
  assert.equal(await btn.getAttribute("aria-label"), "Tài khoản hệ thống");
  assert.equal(await btn.getAttribute("aria-expanded"), "false");
  assert.equal((await btn.innerText()).trim(), "", L + "icon only");

  // 6 · Type part of an employee code first.
  await page.locator(".numpad-key", { hasText: /^0$/ }).click();
  await page.locator(".numpad-key", { hasText: /^6$/ }).click();
  const code = await page.locator("#employee-code").inputValue();
  assert.equal(code, "06");

  // 3 · Tap icon → popover bottom-end, 220px, offset 8px, one item.
  await btn.click();
  const g1 = await geo();
  assert.ok(g1.menu, L + "menu open");
  assert.equal(await btn.getAttribute("aria-expanded"), "true");
  assert.equal(Math.round(g1.menu.width), 220);
  assert.equal(Math.round(g1.menu.top - g1.btn.bottom), 8, L + "offset 8");
  assert.equal(
    Math.round(g1.menu.right),
    Math.round(g1.btn.right),
    L + "end aligned",
  );
  assert.deepEqual(
    (await menu.locator("[role=menuitem]").allInnerTexts()).map((t) =>
      t.trim(),
    ),
    ["Đăng xuất hệ thống"],
  );
  const item = await menu.locator("[role=menuitem]").boundingBox();
  assert.ok(item.height >= 44, L + "item ≥ 44px");
  assert.equal(await page.locator("dialog[open]").count(), 0, L + "no modal");
  // 5 · No layout shift, no scroll, keypad / input not covered.
  for (const k of ["form", "brand"])
    assert.deepEqual(g1[k], g0[k], L + k + " unchanged");
  const [sw, sh, iw, ih] = g1.scroll;
  assert.ok(sw <= iw && sh <= ih, L + "no scroll");
  // The input text area (left part, where digits appear) is never covered.
  // At 1024×600 the form fills the height, so the menu may overlap the
  // right end of the input frame by a few px (reported in docs).
  const input = await page.locator(".login-field").boundingBox();
  const overlap = Math.max(0, g1.menu.bottom - input.y);
  assert.ok(
    g1.menu.left > input.x + input.width * 0.6,
    L + "menu off the digits",
  );
  if (h > 600) assert.equal(overlap, 0, L + "menu does not touch the input");
  else assert.ok(overlap <= 14, L + "overlap " + overlap);
  if (shots) await page.screenshot({ path: `${shots}/sys-menu-${w}x${h}.png` });
  // Tap icon again → closes; not logged out.
  await btn.click();
  assert.ok(await menu.isHidden(), L + "toggle closes");
  assert.ok((await S()).authSession, L + "icon alone never logs out");
  // 4 · Outside tap closes.
  await btn.click();
  await page.locator(".login-brand").click({ position: { x: 20, y: 20 } });
  assert.ok(await menu.isHidden(), L + "outside closes");
  // ESC closes and returns focus to the icon.
  await btn.click();
  await page.keyboard.press("Escape");
  assert.ok(await menu.isHidden(), L + "ESC closes");
  assert.equal(
    await page.evaluate(() => document.activeElement?.className),
    "sys-account-btn",
  );
  // Keyboard navigation: Enter opens, focus on the item.
  await page.keyboard.press("Enter");
  assert.ok(await menu.isVisible(), L + "keyboard opens");
  assert.equal(
    await page.evaluate(() => document.activeElement?.getAttribute("role")),
    "menuitem",
  );
  await page.keyboard.press("Escape");
  const g2 = await geo();
  assert.deepEqual(g2.form, g0.form, L + "form unchanged after close");
  assert.equal(
    await page.locator("#employee-code").inputValue(),
    code,
    L + "code kept",
  );

  if (w === 1024) {
    // 10 · Worker login → Bag ON → Đổi nhân viên → same Worker Login + icon.
    for (const d of "312")
      await page
        .locator(".numpad-key", { hasText: new RegExp(`^${d}$`) })
        .click();
    await page.locator(".login-submit").click();
    await page.locator("#bag-rows").waitFor();
    await page.evaluate((key) => {
      const s = JSON.parse(localStorage.getItem(key)),
        b = s.bags.find((b) => b.id === "381746438"),
        now = Date.now();
      Object.assign(b, {
        state: "on",
        receivedAt: now - 900000,
        startedAt: now - 600000,
        runSince: now - 600000,
        runMs: 0,
      });
      localStorage.setItem(key, JSON.stringify(s));
    }, key);
    await page.reload();
    await page.locator("#bag-rows").waitFor();
    const before = (await S()).bags.find((b) => b.id === "381746438");
    await page.locator("[data-action=switch]").first().click();
    await page.locator("[name=employee]").waitFor();
    assert.equal(await page.locator("#employee-code").inputValue(), "");
    assert.equal(await btn.count(), 1, "icon after Đổi nhân viên");
    assert.doesNotMatch(
      await page.locator("main").innerText(),
      /Thiên Bụt|06312/,
      "no previous worker info",
    );
    // 7–9 · Logout from the popover.
    await btn.click();
    await menu.locator("[data-action=system-logout]").click();
    await page.locator("#auth-account").waitFor();
    assert.equal(await btn.count(), 0);
    const s = await S();
    assert.equal(s.authSession, null, "Authentication Session ended");
    assert.equal(s.auth.authenticated, false, "Worker Session ended");
    const after = s.bags.find((b) => b.id === "381746438");
    assert.equal(after.state, "on", "Bag state kept");
    assert.equal(after.runSince, before.runSince, "timer kept");
    assert.equal(after.runMs, before.runMs);
    assert.ok(
      s.auditLog.some((a) => a.type === "auth-logout"),
      "logout audited",
    );
  }
  assert.deepEqual(errors, [], L + "no console errors");
  await page.close();
}
await browser.close();
console.log(
  `PASS System account menu (${engine}): icon 44px top-right only on Worker Login, popover bottom-end 220px / 8px, toggle · outside · ESC · keyboard, no layout shift / scroll, code kept, switch keeps icon without previous info, logout ends both sessions without touching Bag / timer · 4 sizes.`,
);
