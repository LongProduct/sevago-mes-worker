// The text keyboard stays docked and full width after the floating numeric
// keypad was used, and never covers the field being typed.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { login } from "./helpers.mjs";
const engine = process.env.BROWSER || "chromium",
  shots = process.env.SHOT_DIR || "";
const browser = await loadPlaywright()[engine].launch({ headless: true });
const errors = [];
for (const [width, height] of [[1024, 600], [1280, 720]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.APP_URL || "http://127.0.0.1:4173/");
  await login(page);
  const docked = async (label, field) => {
    await page.waitForTimeout(350);
    const r = await page.evaluate(() => {
      const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
      const k = document.querySelector("#virtual-keyboard");
      return { k: box(k), last: box(k.querySelector(".keyboard-layout")), f: box(document.activeElement), w: innerWidth };
    });
    assert.deepEqual([r.k.l, r.k.r], [0, r.w], label + " full width");
    assert.ok(r.k.b - r.last.b < 16, label + " no blank area");
    if (field) assert.ok(r.f.b <= r.k.t + 1 && r.f.t >= 0, label + " field covered " + JSON.stringify(r));
    if (shots) await page.screenshot({ path: `${shots}/kb-${engine}-${width}-${label}.png` });
  };
  // Floating keypad first (a numeric field), as on the shop floor.
  const pad = async () => {
    await page.locator("[data-action=demo]").first().click();
    await page.locator("[data-action=kiosk]").click();
    const n = page.locator("#dialog [name=idleMinutes]");
    await n.scrollIntoViewIfNeeded();
    await n.click();
    await page.locator("#virtual-keyboard.numeric-pad").waitFor();
    assert.notEqual(await page.evaluate(() => document.querySelector("#virtual-keyboard").style.left), "");
    await page.locator("#virtual-keyboard [data-key=cancel]").click();
    await page.locator("#dialog .dialog-head [data-action=close]").click();
  };
  for (const before of ["fresh", "after-pad"]) {
    if (before === "after-pad") await pad();
    await page.locator(".bag-task .task-action").first().click();
    await page.locator("#dialog [data-action=scan-manual]").click();
    const fields = page.locator("#dialog .dialog-body :is(input,textarea):visible");
    for (let i = 0; i < (await fields.count()); i++) {
      await fields.nth(i).click();
      if (await page.locator("#virtual-keyboard:not([hidden]):not(.numeric-pad)").count()) await docked(`scan-${before}-${i}`, true);
    }
    await page.locator("#virtual-keyboard [data-key=cancel]").first().click();
    await page.locator("#dialog .dialog-head [data-action=close]").click();
    await page.locator(".search-scan input").click();
    await docked("search-" + before, true);
    await page.locator("#virtual-keyboard [data-key=cancel]").first().click();
  }
  await page.close();
}
assert.deepEqual(errors, []);
await browser.close();
console.log(`PASS keyboard-docked ${engine}: full width, no blank area, field visible, also after the numeric keypad.`);
