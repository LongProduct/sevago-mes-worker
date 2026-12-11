import assert from "node:assert/strict";
import fs from "node:fs";
import { loadPlaywright } from "./playwright.mjs";
import { systemLogin, openRow } from "./helpers.mjs";
const engine = process.env.BROWSER || "chromium";
const browser = await loadPlaywright()[engine].launch({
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
const url = process.env.APP_URL || "http://127.0.0.1:4173/",
  key = "sevago-mes-worker-demo-v3",
  id = "381746438";
const shotDir = process.env.SHOT_DIR || "/tmp";
fs.mkdirSync(shotDir, { recursive: true });
// Technical test chart, not an invented product photo and never seeded into app data.
const chart = (w, h) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#f6f5ef"/><rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="none" stroke="#07554b" stroke-width="8"/><path d="M0 0L${w} ${h}M${w} 0L0 ${h}" stroke="#75978f" stroke-width="2"/><text x="${w / 2}" y="${h / 2}" text-anchor="middle" font-size="30">TEST ${w} × ${h}</text></svg>`,
  );
const photo = chart(600, 400),
  portrait = chart(300, 600),
  broken = "data:image/png;base64,SGVsbG8=";
await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page);
await page.locator("[name=employee]").fill("06312");
await page.locator(".login-form button[type=submit]").click();
await page.locator("#bag-rows").waitFor();
const A = async (a) => {
  await page.locator(`[data-action="${a}"]`).first().click();
  await page.waitForTimeout(100);
};
const S = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const production = async () => {
  const s = await S(),
    b = s.bags.find((b) => b.id === id);
  return JSON.stringify({
    id: s.activeExecutionBagId,
    current: s.currentId,
    state: b.state,
    runMs: b.runMs,
    runSince: b.runSince,
    startedAt: b.startedAt,
    weights: b.weights,
    events: b.events,
    requests: s.requests,
  });
};
async function fixture(image, images = [], phase = "on") {
  await page.evaluate(
    ({ key, id, image, images, phase }) => {
      const s = JSON.parse(localStorage.getItem(key));
      for (const b of s.bags)
        if (
          b.ownerId === "06312" &&
          ["on", "off", "setup", "pause", "pending"].includes(b.state)
        )
          b.state = "ready";
      const b = s.bags.find((b) => b.id === id);
      Object.assign(b, {
        state: phase,
        image,
        images,
        demoImageScenario: "none",
        receivedAt: Date.now() - 900000,
        receivedQty: b.qty,
        startedAt: Date.now() - 600000,
        runSince: phase === "on" ? Date.now() - 600000 : null,
        runMs: 0,
        pauseSince: null,
        reason: "",
        good: phase === "off" ? b.qty : null,
        ng: 0,
        offAt: phase === "off" ? Date.now() : null,
      });
      delete b.blockingRequest;
      s.activeExecutionBagId = id;
      s.currentId = id;
      s.ui = { filter: "all", query: "", scroll: 0 };
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, id, image, images, phase },
  );
  await page.reload();
  await openRow(page, id);
}
async function ready() {
  await page.locator("[data-product-media][data-media-state=ready]").waitFor();
  await page.locator("[data-product-photo]").evaluate((img) => img.decode());
}
const measure = () =>
  page.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect().toJSON(),
      product = document.querySelector(".execution-product"),
      img = document.querySelector("[data-product-photo]");
    return {
      image: r(".image-slot"),
      panel: r(".execution-product"),
      main: r(".product-main"),
      attrs: r(".product-attrs"),
      metric: r(".bag-metrics"),
      timer: r(".execution-information"),
      action: r(".execution-action-bar"),
      header: r(".topbar"),
      footer: r(".footer"),
      scroll: [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
        innerWidth,
        innerHeight,
      ],
      leftScroll: product.scrollHeight - product.clientHeight,
      fit: img && getComputedStyle(img).objectFit,
      natural: img && [img.naturalWidth, img.naturalHeight],
      transform: getComputedStyle(document.querySelector("#app")).transform,
    };
  });
const measurements = [];
for (const [w, h] of [
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
]) {
  await page.setViewportSize({ width: w, height: h });
  await fixture(photo);
  await ready();
  const m = await measure();
  measurements.push({ w, h, ...m });
  assert.equal(m.fit, "contain");
  assert.deepEqual(m.natural, [600, 400]);
  assert.equal(m.transform, "none");
  assert.ok(m.scroll[0] <= w && m.scroll[1] <= h, "no page overflow");
  assert.ok(
    m.action.bottom <= m.footer.top + 1 && m.action.top > m.timer.top,
    "actions remain visible",
  );
  assert.ok(m.metric.bottom <= m.panel.bottom + 1, "quantity/weight visible");
  assert.ok(m.leftScroll <= 1, "ordinary information fits without scrolling");
  assert.ok(
    m.image.width <= m.panel.width && m.image.right <= m.timer.left,
    "image never overlays timer",
  );
  const first = await page.locator(".execution-action-bar").boundingBox(),
    timer = await page.locator(".execution-timer").innerText();
  await page.waitForTimeout(1100);
  const second = await page.locator(".execution-action-bar").boundingBox();
  assert.deepEqual(first, second, "timer ticks cannot move action bar");
  assert.notEqual(await page.locator(".execution-timer").innerText(), timer);
  await page.screenshot({
    path: `${shotDir}/adaptive-${engine}-${w}x${h}.png`,
  });
}
assert.ok(
  measurements.at(-1).image.height > measurements[0].image.height * 2,
  "large viewport allocates spare height to photo",
);
assert.ok(
  measurements[1].image.height < measurements[2].image.height,
  "image tracks available panel height",
);
// Same width, height-only resize proves this is not just a width breakpoint.
await page.setViewportSize({ width: 1366, height: 600 });
await ready();
const low = (await measure()).image.height;
await page.setViewportSize({ width: 1366, height: 900 });
await ready();
const high = (await measure()).image.height;
assert.ok(high > low * 1.5);
// No image, failed decode, and alternate image fallback keep placeholders compact.
await page.setViewportSize({ width: 1920, height: 1080 });
for (const image of [null, broken]) {
  await fixture(image);
  await page.locator("[data-product-media][data-media-state=empty]").waitFor();
  const m = await measure();
  assert.ok(m.image.height <= 84);
  assert.equal(await page.locator(".has-product-image").count(), 0);
  assert.equal(
    await page.locator("button[data-action=product-image]:visible").count(),
    0,
  );
  assert.match(
    await page.locator(".image-slot").innerText(),
    /Chưa có hình ảnh/,
  );
}
await fixture(null, [broken, portrait]);
await ready();
assert.deepEqual((await measure()).natural, [300, 600]);
// Preview: full viewport, gallery, zoom/pan/pinch and return without touching MES context.
await page.setViewportSize({ width: 1024, height: 600 });
await fixture(photo, [photo, portrait]);
await ready();
const before = await production();
await A("product-image");
await page.locator(".image-viewer-photo").evaluate((img) => img.decode());
const viewer = await page.locator("#dialog").boundingBox();
assert.equal(Math.round(viewer.width), 1024);
assert.equal(Math.round(viewer.height), 600);
const closeBox = await page
  .locator("#dialog .dialog-head [data-action=close]")
  .boundingBox();
assert.ok(closeBox.width >= 44 && closeBox.height >= 44);
await A("image-zoom-in");
assert.equal(await page.locator(".image-viewer-percent").innerText(), "150%");
await A("image-reset");
const stage = await page.locator(".image-viewer-stage").boundingBox(),
  cx = stage.x + stage.width / 2,
  cy = stage.y + stage.height / 2;
// Actual two-contact touch sequence in Chromium; pointer gesture contract on Firefox.
if (engine === "chromium") {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, points) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  await touch("touchStart", [
    { x: cx - 50, y: cy, id: 1 },
    { x: cx + 50, y: cy, id: 2 },
  ]);
  await touch("touchMove", [
    { x: cx - 100, y: cy, id: 1 },
    { x: cx + 100, y: cy, id: 2 },
  ]);
  await touch("touchEnd", []);
  await cdp.detach();
} else {
  await page.locator(".image-viewer-stage").evaluate(
    (el, { cx, cy }) => {
      for (const [type, pointerId, x] of [
        ["pointerdown", 1, cx - 50],
        ["pointerdown", 2, cx + 50],
        ["pointermove", 1, cx - 100],
        ["pointermove", 2, cx + 100],
        ["pointerup", 1, cx - 100],
        ["pointerup", 2, cx + 100],
      ]) {
        el.dispatchEvent(
          new PointerEvent(type, {
            pointerId,
            pointerType: "touch",
            clientX: x,
            clientY: cy,
            bubbles: true,
          }),
        );
      }
    },
    { cx, cy },
  );
}
assert.ok(
  parseInt(await page.locator(".image-viewer-percent").innerText()) > 100,
  "pinch zoom",
);
await A("image-next");
await page.locator(".image-viewer-photo").evaluate((img) => img.decode());
assert.equal(
  await page.locator(".image-viewer-count").innerText(),
  "Ảnh 2 / 2",
);
assert.equal(await page.locator(".image-viewer-percent").innerText(), "100%");
assert.deepEqual(
  await page
    .locator(".image-viewer-photo")
    .evaluate((img) => [img.naturalWidth, img.naturalHeight]),
  [300, 600],
);
await A("image-prev");
await page.locator(".image-viewer-photo").evaluate((img) => img.decode());
await A("close");
assert.equal(
  await production(),
  before,
  "preview leaves production state/history/timestamps intact",
);
assert.equal(await page.locator("#dialog[open]").count(), 0);
await ready();
// Same adaptive layout in OFF and after opening guide / Bag information.
await A("info");
await A("close");
await ready();
await A("guide");
await A("close");
await ready();
assert.equal(await production(), before);
await fixture(photo, [], "off");
await ready();
assert.ok((await measure()).action.bottom <= 600);
assert.equal(await page.locator("[data-action=handoff]").count(), 1);
// Portrait uses independently scrollable workspace; actions remain reachable.
await page.setViewportSize({ width: 768, height: 1024 });
await ready();
assert.ok(
  await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
);
assert.deepEqual(errors, []);
await browser.close();
console.log(
  `PASS adaptive image (${engine}): four viewports, height-only growth, contain/no crop, compact missing/broken fallback, multi-image fullscreen, zoom/pinch, immutable Bag/timer, no tick shift, OFF/actions, portrait, no console errors. Heights: ${measurements.map((m) => m.w + ":" + Math.round(m.image.height)).join(" / ")}`,
);
