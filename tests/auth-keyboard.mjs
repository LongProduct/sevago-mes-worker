// Authentication login + bottom-docked virtual keyboard: no layout shift.
// 1024×600, 1280×720, 1366×768, 1920×1080 · Chromium + Firefox · zoom 100%.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
const pw = loadPlaywright(),
  engine = process.env.BROWSER || "chromium";
const browser = await pw[engine].launch({
  headless: true,
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
});
const url = process.env.APP_URL || "http://127.0.0.1:4173/";
const shots = process.env.SHOT_DIR || "";
const sizes = [
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
];
const results = [];
for (const [w, h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const L = `${w}×${h} `;
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator("#auth-account").waitFor();
  const settle = () => page.waitForTimeout(320);
  const m = () =>
    page.evaluate(() => {
      const r = (s) => {
        const e = document.querySelector(s);
        return e && !e.hidden && e.offsetHeight
          ? e.getBoundingClientRect().toJSON()
          : null;
      };
      const kb = document.getElementById("virtual-keyboard");
      return {
        kb: kb && !kb.hidden ? kb.getBoundingClientRect().toJSON() : null,
        form: r(".login-form"),
        acc: r("#auth-account"),
        accField: r(".auth-field"),
        pw: r("#auth-password"),
        sub: r(".login-submit"),
        err: r("#auth-error"),
        brand: r(".login-brand"),
        panel: r(".login-form-panel"),
        shift: Number(document.querySelector(".login-form").dataset.shift || 0),
        active: document.activeElement?.id || "",
        scroll: [
          document.documentElement.scrollWidth,
          document.documentElement.scrollHeight,
          innerWidth,
          innerHeight,
          scrollX,
          scrollY,
        ],
      };
    });
  const stable = (x, base, label) => {
    // Layout never resizes: Brand Panel, 35/65 split, form width.
    assert.equal(Math.round(x.brand.height), h, L + label + " brand height");
    assert.equal(
      Math.round(x.brand.width),
      Math.round(base.brand.width),
      L + label + " brand width",
    );
    assert.equal(
      Math.round(x.form.width),
      Math.round(base.form.width),
      L + label + " form width",
    );
    const [sw, sh, iw, ih, sx, sy] = x.scroll;
    assert.ok(
      sw <= iw && sh <= ih && !sx && !sy,
      L + label + " no page scroll",
    );
  };
  const visibleAbove = (x, label) => {
    // Inputs, inline error and "Đăng nhập" are never covered by the keyboard.
    for (const k of ["accField", "pw", "sub", "err"])
      if (x[k]) {
        assert.ok(x[k].top >= 0, `${L}${label} ${k} top ${x[k].top}`);
        assert.ok(
          x[k].bottom <= x.kb.top + 1,
          `${L}${label} ${k} bottom ${x[k].bottom} > keyboard ${x.kb.top}`,
        );
      }
  };
  const base = await m();
  assert.equal(base.kb, null);
  assert.equal(base.shift, 0);
  const naturalTop = base.form.top;

  // 1 · Open from Tài khoản.
  await page.locator("#auth-account").click();
  await settle();
  const a = await m();
  assert.ok(a.kb, L + "keyboard open");
  assert.equal(Math.round(a.kb.bottom), h, L + "keyboard docked at bottom 0");
  assert.equal(Math.round(a.kb.left), 0);
  assert.equal(Math.round(a.kb.right), w);
  stable(a, base, "account");
  visibleAbove(a, "account");
  // Moves only when the keyboard would cover the form, never to the very top.
  const covered = base.sub.bottom + 12 > h - a.kb.height;
  if (!covered) assert.equal(a.shift, 0, L + "not covered → not moved");
  else assert.ok(a.shift < 0, L + "covered → moved up");
  if (shots) await page.screenshot({ path: `${shots}/auth-kb-${w}x${h}.png` });

  // 2 · Type account with the virtual keys, Enter → Mật khẩu (no jump).
  for (const k of "WORKER.DEMO")
    await page.locator(`#virtual-keyboard [data-key="${k}"]`).click();
  await page.locator('#virtual-keyboard [data-key="enter"]').click();
  await settle();
  const p = await m();
  assert.equal(p.active, "auth-password", L + "focus moved to password");
  assert.equal(p.shift, a.shift, L + "no jump account → password");
  stable(p, base, "password");
  visibleAbove(p, "password");
  assert.equal(
    await page.locator("#auth-account").inputValue(),
    "worker.demo",
    L + "account typed",
  );

  // 3 · Switch back and forth.
  for (const id of ["auth-account", "auth-password", "auth-account"]) {
    await page.locator("#" + id).click();
    await settle();
    assert.equal((await m()).shift, a.shift, L + "switch " + id);
  }

  // 4 · Show / Hide Password keeps the position and the input.
  await page.locator("#auth-password").click();
  for (const k of "000000")
    await page.locator(`#virtual-keyboard [data-key="${k}"]`).click();
  for (let i = 0; i < 2; i++) {
    await page.locator("[data-action=auth-toggle-password]").click();
    await settle();
    const t = await m();
    stable(t, base, "toggle");
    assert.ok([0, a.shift].includes(t.shift), L + "toggle shift " + t.shift);
  }
  assert.equal(await page.locator("#auth-password").inputValue(), "000000");

  // 5 · Close (Ẩn) → original position, inputs kept; re-open.
  await page.locator("#auth-password").click();
  await settle();
  await page.locator('#virtual-keyboard [data-key="hide"]').click();
  await settle();
  const c = await m();
  assert.equal(c.kb, null, L + "keyboard closed");
  assert.equal(c.shift, 0, L + "form restored");
  assert.ok(
    Math.abs(c.form.top - naturalTop) < 1,
    L + "form back to its original position",
  );
  assert.equal(await page.locator("#auth-account").inputValue(), "worker.demo");
  assert.equal(await page.locator("#auth-password").inputValue(), "000000");
  await page.locator("#auth-password").click();
  await settle();
  const r = await m();
  assert.equal(r.shift, a.shift, L + "re-open same position");

  // 6 · Submit with the keyboard open → inline error stays visible.
  await page.locator('#virtual-keyboard [data-key="enter"]').click();
  await page.waitForTimeout(600);
  await page.locator("#auth-password").click();
  await settle();
  const e = await m();
  assert.ok(e.err, L + "inline error shown");
  assert.ok(e.kb, L + "keyboard open with error");
  stable(e, base, "error");
  visibleAbove(e, "error");
  if (shots)
    await page.screenshot({ path: `${shots}/auth-kb-error-${w}x${h}.png` });

  // 7 · Confirm (Xác nhận) then log in with the keyboard open.
  for (let i = 0; i < 6; i++)
    await page.locator('#virtual-keyboard [data-key="back"]').click();
  for (const k of "123456")
    await page.locator(`#virtual-keyboard [data-key="${k}"]`).click();
  await page.locator('#virtual-keyboard [data-key="ok"]').click();
  await settle();
  assert.equal((await m()).shift, 0, L + "confirm closes and restores");
  await page.locator("#auth-password").click();
  await settle();
  await page.locator(".login-submit").click();
  await page.locator("[name=employee]").waitFor();
  assert.ok(
    await page.locator("#virtual-keyboard").isHidden(),
    L + "keyboard closed after login",
  );
  assert.deepEqual(errors, [], L + "no console errors");
  results.push(`${w}×${h} shift ${a.shift}px`);
  await page.close();
}

// Reduced motion: no keyboard animation, no form transition.
const rm = await browser.newPage({
  viewport: { width: 1024, height: 600 },
  reducedMotion: "reduce",
});
await rm.goto(url);
await rm.locator("#auth-account").click();
const anim = await rm.evaluate(() => [
  getComputedStyle(document.getElementById("virtual-keyboard")).animationName,
  getComputedStyle(document.querySelector(".login-form")).transitionDuration,
]);
assert.deepEqual(anim, ["none", "0s"], "prefers-reduced-motion");
await rm.locator('#virtual-keyboard [data-key="hide"]').click();
assert.ok(await rm.locator("#virtual-keyboard").isHidden(), "closes at once");
await browser.close();
console.log(
  `PASS Auth keyboard (${engine}): docked overlay, stable 35/65 + Brand Panel, minimal form shift (${results.join(", ")}), no jump between fields, toggle, close / reopen, inline error, login with keyboard open, reduced motion.`,
);
