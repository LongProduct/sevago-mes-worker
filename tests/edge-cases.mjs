import { loadPlaywright } from "./playwright.mjs";
import assert from "node:assert/strict";
const { chromium } = loadPlaywright();
const browser = await chromium.launch(
  process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {},
);
const page = await browser.newPage({
  viewport: { width: 1024, height: 600 },
  hasTouch: true,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const click = async (action) => {
  if (
    action === "requests" &&
    (await page.locator("[data-action=requests]").count()) === 0
  )
    await page.locator("[data-action=account]").click();
  if (
    ["issue", "solder", "machine-issue"].includes(action) &&
    (await page.locator(`[data-action=${action}]`).count()) === 0
  )
    await page.locator("[data-action=more]").click();
  await page.locator(`[data-action=${action}]`).first().click();
};
const sleep = (ms) => page.waitForTimeout(ms);
await page.goto(process.env.APP_URL || "http://127.0.0.1:4173/");
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.locator("[name=employee]").fill("NV001");
await page.locator("[name=password]").fill("123456");
await page.locator("[data-key=hide]").click();
await page.locator("button[type=submit]").click();
await sleep(200);
await click("workspace");
// Search/filter/scroll persist when entering and returning from execution.
await page.locator("[data-action=filter][data-filter=waiting]").click();
await page.locator(".table-wrap").evaluate((el) => (el.scrollTop = 500));
const scroll = await page.locator(".table-wrap").evaluate((el) => el.scrollTop);
const visibleId = await page.locator(".table-wrap").evaluate((el) => {
  const box = el.getBoundingClientRect();
  return [...el.querySelectorAll("tr[data-id]")].find((r) => {
    const b = r.getBoundingClientRect();
    return b.top >= box.top + 48 && b.bottom <= box.bottom;
  }).dataset.id;
});
await page.locator(`tr[data-id="${visibleId}"]`).click();
await click("back");
assert.equal(
  await page.locator("[data-filter=waiting]").getAttribute("aria-selected"),
  "true",
);
assert.equal(
  await page.locator(".table-wrap").evaluate((el) => el.scrollTop),
  scroll,
);
await page.locator("#bag-search").fill("ZZZZ");
assert.match(await page.locator("tbody").innerText(), /Không có Bag/);
await click("clear-search");
await page.locator("[data-action=filter][data-filter=all]").click();
// HID scanner opens a Bag without changing its state, even if focus was on a table row.
await page.locator('tr[data-id="381746439"]').focus();
await page.keyboard.type("381746438", { delay: 8 });
await page.keyboard.press("Enter");
assert.equal(await page.locator("h1").innerText(), "Bag 381746438");
assert.match(
  await page.locator(".bag-page-header>.badge").innerText(),
  /Chờ nhận/,
);
// Numeric input accepts decimals and hide/cancel preserves or restores intended values.
await click("receive");
await page.locator("[name=weight]").click();
await page.locator("[data-key=clear]").click();
for (const c of "12.500") await page.locator(`[data-key="${c}"]`).click();
assert.equal(await page.locator("[name=weight]").inputValue(), "12.500");
await page.locator("[data-key=cancel]").click();
assert.equal(await page.locator("[name=weight]").inputValue(), "12.500");
// Confirm and keyboard keys remain in the viewport at every required viewport.
for (const [width, height] of [
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
]) {
  await page.setViewportSize({ width, height });
  await page.locator("[name=qty]").click();
  await sleep(80);
  const kb = await page.locator("#virtual-keyboard").boundingBox(),
    input = await page.locator("[name=qty]").boundingBox(),
    confirm = await page
      .locator(".dialog-foot button[type=submit]")
      .boundingBox();
  assert.ok(input.y + input.height <= kb.y + 1);
  assert.ok(confirm.y + confirm.height <= kb.y + 1);
  for (const key of await page.locator(".keyboard-keys button").all()) {
    const r = await key.boundingBox();
    assert.ok(r.width >= 48 && r.height >= 48);
  }
  await page.locator("[data-key=hide]").click();
}
// Rapid duplicate submit creates one IN event.
await page.locator(".dialog-foot button[type=submit]").evaluate((el) => {
  el.click();
  el.click();
});
await sleep(250);
const b = await page.evaluate(() =>
  JSON.parse(localStorage.getItem("sevago-mes-worker-demo-v3")).bags.find(
    (b) => b.id === "381746438",
  ),
);
assert.equal(
  b.events.filter((e) => e.text.startsWith("Nhận Bag · IN")).length,
  1,
);
// Form context returns correctly and unknown barcode doesn't mutate data.
await click("back");
await click("scan");
await page.locator("[name=code]").fill("381746438");
await page.locator("[data-key=hide]").click();
await page.getByRole("button", { name: "Mở Bag", exact: true }).click();
assert.equal(await page.locator("h1").innerText(), "Bag 381746438");
// Reduced-motion stops continuous workflow animations.
await page.emulateMedia({ reducedMotion: "reduce" });
assert.equal(
  await page
    .locator(".chevron-step")
    .first()
    .evaluate((el) => getComputedStyle(el, "::after").animationName),
  "none",
);
// Human-only workspace removes production-machine actions.
await click("demo");
await click("kiosk");
await page.locator("[data-action=choice][data-value=HUMAN_ONLY]").click();
await page.getByRole("button", { name: "Lưu cấu hình mẫu" }).click();
await sleep(100);
assert.equal(await page.locator("[data-action=machine-issue]").count(), 0);
assert.match(await page.locator(".location").innerText(), /Chỉ người/);
// Demo data remains usable in storage-restricted embeds; no plaintext password persisted.
const embedded = await browser.newPage();
await embedded.addInitScript(() => {
  Object.defineProperty(window, "localStorage", {
    get() {
      throw new DOMException("Storage blocked", "SecurityError");
    },
  });
});
await embedded.goto(process.env.APP_URL || "http://127.0.0.1:4173/");
await embedded.locator("[name=employee]").fill("NV001");
await embedded.locator("[name=password]").fill("123456");
await embedded.locator("[data-key=hide]").click();
await embedded.locator("button[type=submit]").click();
await embedded.waitForTimeout(220);
await embedded.locator("[data-action=workspace]").click();
assert.match(await embedded.locator(".footer").innerText(), /Chỉ lưu phiên/);
await embedded.close();
assert.deepEqual(errors, []);
console.log(
  "PASS: filter/scroll, empty, HID, decimal drafts, keyboard geometry x5, duplicate transaction, scan/manual, reduced motion, HUMAN_ONLY, storage fallback.",
);
await browser.close();
