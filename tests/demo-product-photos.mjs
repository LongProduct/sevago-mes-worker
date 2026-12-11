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
const url = process.env.APP_URL || "http://127.0.0.1:4173/",
  key = "sevago-mes-worker-demo-v3",
  id = "K6F-F1821736-01935";
const errors = [],
  remote = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("request", (r) => {
  if (/^https?:/.test(r.url()) && !r.url().startsWith(new URL(url).origin))
    remote.push(r.url());
});
const A = async (a) => {
  await page.locator(`[data-action="${a}"]`).first().click();
  await page.waitForTimeout(240);
};
const S = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const B = async (bagId) => (await S()).bags.find((b) => b.id === bagId);
const ready = () =>
  page
    .locator(".execution-product [data-product-media][data-media-state=ready]")
    .waitFor();
const source = () =>
  page.locator(".execution-product [data-product-photo]").getAttribute("src");
const close = () => A("close");
async function patch(fn, arg) {
  await page.evaluate(
    ({ key, fn, arg }) => {
      const s = JSON.parse(localStorage.getItem(key));
      new Function("s", "arg", fn)(s, arg);
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, fn, arg },
  );
  await page.reload();
  await page.locator("#bag-rows").waitFor();
}
if (url.startsWith("file:")) await page.context().setOffline(true);
await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page, "worker.demo", "123456", null);
await page.locator("[name=employee]").fill("06312");
await page.locator(".login-form button[type=submit]").click();
await page.locator("#bag-rows").waitFor();
// Exact MES identifiers and metadata are unchanged; nine of eleven Wax Bags have usable pictures.
const config = await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key));
  return Sevago.Core.assigned(s).map((b) => ({
    id: b.id,
    image: b.image,
    images: Sevago.ProductImages.items(b, s),
    demo: Sevago.Mock.demoMedia(b, s),
  }));
}, key);
assert.equal(config.length, 11);
assert.equal(
  config.filter((x) => x.demo && x.demo.scenario !== "broken").length,
  9,
);
assert.equal(config.filter((x) => !x.demo).length, 1);
assert.equal(config.filter((x) => x.demo?.scenario === "broken").length, 1);
assert.ok(
  config.every((x) => x.image === null),
  "no official image field replaced with a sample",
);
const catalog = await page.evaluate(async (key) => {
  const s = JSON.parse(localStorage.getItem(key));
  const names = ["381746431", "381746432", "381746433", "381746446"];
  return names.map((id) => {
    const b = s.bags.find((b) => b.id === id);
    return { name: b.name, media: Sevago.Mock.demoMedia(b, s) };
  });
}, key);
for (const [i, label] of ["Nhẫn", "Mặt dây", "Bông", "Vòng"].entries()) {
  assert.match(catalog[i].name, new RegExp(label));
  assert.ok(catalog[i].media.images.length);
}
await openRow(page, id);
await ready();
const initialSource = await source();
assert.match(await page.locator(".image-slot").innerText(), /Ảnh mẫu Demo/);
await A("info");
await page
  .locator("#dialog .bag-info-media [data-media-state=ready]")
  .waitFor();
assert.equal(
  await page.locator("#dialog [data-product-photo]").getAttribute("src"),
  initialSource,
);
assert.match(
  await page.locator("#dialog .bag-info-media").innerText(),
  /Mauro Cateb/,
);
await page.screenshot({ path: `/tmp/demo-photo-${engine}-info.png` });
await close();
const immutable = JSON.stringify(await B(id));
await A("product-image");
await page.locator(".image-viewer-photo").evaluate((img) => img.decode());
assert.equal(
  await page.locator(".image-viewer-photo").getAttribute("src"),
  initialSource,
);
assert.match(
  await page.locator("#dialog .dialog-head").innerText(),
  /Ảnh mẫu Demo/,
);
await A("image-next");
await page.locator(".image-viewer-photo").evaluate((img) => img.decode());
assert.equal(
  await page.locator(".image-viewer-count").innerText(),
  "Ảnh 2 / 2",
);
await close();
assert.equal(JSON.stringify(await B(id)), immutable);
// Decode every bundled photo through the actual app catalog, checking orientation coverage.
const dimensions = await page.evaluate(async () => {
  const paths = [
    ...new Set(
      Object.values(Sevago.Mock.demoProductPhotos).flatMap((p) => p.files),
    ),
  ];
  return Promise.all(
    paths.map(
      (src) =>
        new Promise((resolve, reject) => {
          const im = new Image();
          im.onload = () => resolve([im.naturalWidth, im.naturalHeight]);
          im.onerror = () => reject(Error("Asset cannot decode"));
          im.src = src;
        }),
    ),
  );
});
assert.ok(dimensions.some(([w, h]) => w === h));
assert.ok(dimensions.some(([w, h]) => w > h));
assert.ok(dimensions.some(([w, h]) => w < h));
// Twenty combinations use actual local photos, not synthetic test charts.
const heights = [];
for (const [w, h] of [
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
]) {
  await page.setViewportSize({ width: w, height: h });
  for (const phase of ["in", "on", "pause", "off", "out"]) {
    await patch(
      `const b=s.bags.find(b=>b.id===arg);const now=Date.now();Object.assign(b,{state:'${phase}',receivedAt:${phase === "in" ? "null" : "now-10000"},receivedQty:${phase === "in" ? "null" : "b.qty"},startedAt:${phase === "in" ? "null" : "now-9000"},runSince:${phase === "on" ? "now-8000" : "null"},runMs:1000,pauseSince:${phase === "pause" ? "now-1000" : "null"},reason:'${phase === "pause" ? "Nghỉ giữa ca" : ""}',good:${["off", "out"].includes(phase) ? "b.qty" : "null"},ng:0,offAt:${["off", "out"].includes(phase) ? "now-1000" : "null"},outAt:${phase === "out" ? "now" : "null"}});s.currentId=b.id;s.activeExecutionBagId=b.id;s.ui={filter:'all',query:'',scroll:0};`,
      id,
    );
    await openRow(page, id);
    await ready();
    const m = await page.evaluate(() => {
      const rect = (s) => document.querySelector(s).getBoundingClientRect();
      return {
        height: rect(".image-slot").height,
        bar: rect(".execution-action-bar").bottom,
        footer: rect(".footer").top,
        x: document.documentElement.scrollWidth > innerWidth,
        y: document.documentElement.scrollHeight > innerHeight,
        fit: getComputedStyle(document.querySelector("[data-product-photo]"))
          .objectFit,
      };
    });
    assert.equal(m.x || m.y, false, `${w} ${phase} page overflow`);
    assert.ok(m.bar <= m.footer + 1);
    assert.equal(m.fit, "contain");
    if (phase === "on") {
      heights.push(m.height);
      await page.waitForTimeout(100);
      await page.screenshot({
        path: `/tmp/demo-photo-${engine}-${w}x${h}.png`,
      });
    }
  }
}
assert.ok(
  heights.at(-1) > heights[0] * 1.5,
  "photo expands on large workspace",
);
// Empty + deliberately corrupt local file: no broken-image icon and no external/404 URL.
await page.setViewportSize({ width: 1024, height: 600 });
for (const bagId of ["K6F-F1821736-01249", "K6F-F1821736-01208"]) {
  await A("back");
  if (await page.locator("[data-action=clear-search]").isVisible())
    await A("clear-search");
  await openRow(page, bagId);
  await page.locator(".execution-product [data-media-state=empty]").waitFor();
  assert.equal(
    await page.locator(".execution-product .has-valid-image").count(),
    0,
  );
  assert.ok((await page.locator(".image-slot").boundingBox()).height <= 84);
  assert.match(
    await page.locator(".image-slot").innerText(),
    /Chưa có hình ảnh/,
  );
}
// Demo disabled / production station never uses sample photos; official media always wins.
const guards = await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key)),
    b = s.bags.find((b) => b.id === "K6F-F1821736-01935");
  s.settings.demoMode = false;
  const off = Sevago.ProductImages.items(b, s).length;
  s.settings.demoMode = true;
  s.settings.device.demo = false;
  const prod = Sevago.ProductImages.items(b, s).length;
  s.settings.device.demo = true;
  const official = {
    ...b,
    image: "mes-official.jpg",
    images: [{ src: "mes-second.jpg", alt: "MES" }],
  };
  const before = JSON.stringify(official);
  const result = Sevago.ProductImages.media(official, s);
  return {
    off,
    prod,
    demo: result.demo,
    paths: result.images.map((x) => x.src),
    same: JSON.stringify(official) === before,
  };
}, key);
assert.deepEqual(guards, {
  off: 0,
  prod: 0,
  demo: false,
  paths: ["mes-second.jpg", "mes-official.jpg"],
  same: true,
});
assert.deepEqual(errors, []);
assert.deepEqual(remote, []);
await browser.close();
console.log(
  `PASS demo product photos (${engine}): 5 product categories, square/landscape/portrait, 9/11 Wax photos, gallery+Info source sync, empty/broken, 20 viewport×state combinations, Demo/official guards, no external images/console errors. Heights ${heights.map(Math.round).join("/")}`,
);
