import assert from "node:assert/strict";
import fs from "node:fs";
import { loadPlaywright } from "./playwright.mjs";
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
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const key = "sevago-mes-worker-demo-v3";
const state = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const current = async (id) =>
  (await state()).bags.find((b) => b.id === (id || "381746438"));
const click = async (a) => {
  await page.locator(`[data-action="${a}"]`).first().click();
  if (await page.locator("#dialog.execution-drawer[open]").count())
    await page
      .locator("#dialog")
      .evaluate((el) =>
        Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))),
      );
};
const submit = async (label) => {
  await page.getByRole("button", { name: label, exact: true }).click();
  await page.waitForTimeout(230);
};
async function fixture(phase, patch = {}) {
  await page.evaluate(
    ({ key, phase, patch }) => {
      const s = JSON.parse(localStorage.getItem(key)),
        b = s.bags.find((b) => b.id === "381746438");
      for (const x of s.bags.filter(
        (x) =>
          x.ownerId === "06312" &&
          x.id !== b.id &&
          ["on", "pause", "pending", "setup", "off"].includes(x.state),
      ))
        x.state = "ready";
      Object.assign(b, {
        state: phase,
        receivedQty: phase === "in" ? null : b.qty,
        receivedAt: phase === "in" ? null : Date.now() - 600000,
        startedAt: ["on", "pause", "pending", "off", "out"].includes(phase)
          ? Date.now() - 300000
          : null,
        runMs: phase === "in" || phase === "ready" ? 0 : 120000,
        runSince: phase === "on" ? Date.now() - 3000 : null,
        pauseSince: ["pause", "pending"].includes(phase)
          ? Date.now() - 1300
          : null,
        pauseMs: 0,
        pendingMs: 0,
        legacyWaitMs: 0,
        setupMs: 0,
        setupSince: phase === "setup" ? Date.now() - 2000 : null,
        requiresSetup: phase === "setup",
        good: ["off", "out"].includes(phase) ? b.qty : null,
        ng: 0,
        outAt: phase === "out" ? Date.now() : null,
        offAt: ["off", "out"].includes(phase) ? Date.now() : null,
        weighing: null,
        reason: "Chờ QC · Tình huống mẫu",
        ...patch,
      });
      delete b.blockingRequest;
      s.currentId = b.id;
      s.ui = { filter: "all", query: "", scroll: 0 };
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, phase, patch },
  );
  await page.reload();
  await page.locator('tr[data-id="381746438"]').click();
}
async function geometry(label) {
  const r = await page.evaluate(() => {
    const rect = (s) => {
      const r = document.querySelector(s).getBoundingClientRect();
      return {
        x: r.x,
        y: r.y,
        w: r.width,
        h: r.height,
        b: r.bottom,
        r: r.right,
      };
    };
    const surface = document.querySelector(".execution-surface");
    return {
      width: innerWidth,
      height: innerHeight,
      docX: document.documentElement.scrollWidth > innerWidth,
      docY: document.documentElement.scrollHeight > innerHeight,
      header: rect(".topbar"),
      surface: rect(".execution-surface"),
      product: rect(".execution-product"),
      execution: rect(".execution-information"),
      quick: rect(".execution-quick-row"),
      actions: rect(".execution-action-bar"),
      footer: rect(".footer"),
      surfaceScroll: surface.scrollHeight - surface.clientHeight,
      topProduct: rect(".execution-product-top"),
      bagMetrics: rect(".bag-metrics"),
      clock: rect(".execution-clock"),
      operation: rect(".operation-heading"),
      timeMetrics: rect(".execution-time-metrics"),
      quickChildren: [
        ...document.querySelector(".execution-quick-row").children,
      ].map((el) => {
        const r = el.getBoundingClientRect();
        return { y: r.y, b: r.bottom };
      }),
    };
  });
  assert.ok(
    r.topProduct.b <= r.bagMetrics.y + 0.6,
    label + " product overlap " + JSON.stringify(r),
  );
  assert.ok(
    r.clock.b <= r.timeMetrics.y + 0.6,
    label + " clock overlap " + JSON.stringify(r),
  );
  assert.ok(r.operation.b <= r.clock.y + 0.6, label + " operation overlap");
  assert.ok(
    r.timeMetrics.b <= r.surface.b + 0.6,
    label + " timer footer clipping",
  );
  assert.equal(r.docX, false, label + " outer horizontal");
  assert.equal(r.docY, false, label + " outer vertical");
  assert.ok(r.actions.b <= r.footer.y + 0.6, label + " action bar");
  assert.ok(r.quick.b <= r.actions.y + 0.6, label + " quick row");
  assert.ok(
    r.surfaceScroll <= 1,
    label + " main info must fit without scrolling: " + JSON.stringify(r),
  );
  assert.ok(r.product.r <= r.execution.x + 1, label + " landscape two columns");
  return r;
}
await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.locator("[name=employee]").fill("NV001");
await page.locator("[name=password]").fill("123456");
await page.locator("[data-key=hide]").click();
await submit("Đăng nhập");
await click("workspace");
assert.equal(await page.locator("tbody tr").count(), 30);
// 01 Detail and controlled drawer: no navigation, no writable fields, all six sections.
await page.locator('tr[data-id="381746439"]').click();
await geometry("ready 439");
assert.equal(await page.locator(".execution-surface").count(), 1);
assert.equal(await page.locator(".execution-quick-row>button").count(), 4);
assert.equal(await page.locator(".chevron-step").count(), 4);
assert.equal(
  await page.locator("[data-step=IN]").getAttribute("data-state"),
  "completed",
);
assert.equal(
  await page.locator("[data-step=ON]").getAttribute("data-state"),
  "ready",
);
const selectedBefore = (await state()).currentId;
await click("info");
const drawer = await page.locator("#dialog").boundingBox();
assert.equal(drawer.width, 480);
assert.equal(drawer.height, 600);
assert.equal(drawer.x, 544);
assert.equal(await page.locator("#dialog input,#dialog textarea").count(), 0);
assert.equal(await page.locator(".drawer-section").count(), 6);
await page
  .locator("[data-action=drawer-section][data-section=weights]")
  .click();
await click("close");
assert.equal((await state()).currentId, selectedBefore);
await click("more");
assert.equal(
  await page.locator("[data-action=guide]").count(),
  1,
  "guide is not repeated in ready More menu",
);
await click("close");
// 02 Core flow and no reset across drawers.
await fixture("in");
await click("receive");
await submit("Xác nhận IN");
assert.equal((await current()).state, "ready");
await click("start");
await submit("Xác nhận bắt đầu");
assert.equal((await current()).state, "on");
const began = (await current()).runSince;
await click("info");
await page.waitForTimeout(1100);
await click("close");
assert.equal((await current()).runSince, began);
await click("pause");
await page.locator('[data-action=choice][data-value="Nghỉ giữa ca"]').click();
await submit("Xác nhận tạm dừng");
assert.equal((await current()).state, "pause");
const pauseData = await current();
await page.waitForTimeout(1100);
await click("resume");
await page.waitForTimeout(230);
assert.ok((await current()).pauseMs > pauseData.pauseMs);
assert.equal((await current()).pendingMs, 0);
// 03 Quick Receive while A is ON. IN never changes selected/current Bag or its clock.
const a = await current(),
  countBefore = Number(await page.locator(".receive-count").innerText());
await click("incoming");
await page
  .locator('[data-action=incoming-select][data-id="381746440"]')
  .click();
await submit("Xác nhận IN");
assert.match(
  await page.locator("#dialog .form-error").innerText(),
  /hợp lệ|vật lý/,
);
await page.locator("[name=physical]").check();
await submit("Xác nhận IN");
assert.equal((await current("381746440")).state, "ready");
assert.equal((await state()).currentId, a.id);
assert.equal((await current()).state, "on");
assert.equal((await current()).runSince, a.runSince);
assert.equal((await current()).runMs, a.runMs);
assert.equal(
  Number(await page.locator(".receive-count").innerText()),
  countBefore - 1,
);
assert.equal(await page.locator("h1").innerText(), "Bag " + a.id);
// API rejection and retry, no duplicate transaction or false success.
await page.evaluate(() => Sevago.Services.api.failNext());
await click("incoming");
await page
  .locator('[data-action=incoming-select][data-id="381746442"]')
  .click();
await page.locator("[name=physical]").check();
await submit("Xác nhận IN");
assert.equal((await current("381746442")).state, "in");
assert.match(await page.locator(".form-error").innerText(), /từ chối/);
await page.locator("button[type=submit]").evaluate((el) => {
  el.click();
  el.click();
});
await page.waitForTimeout(240);
assert.equal(
  (await current("381746442")).events.filter((e) =>
    e.text.includes("Quick Receive"),
  ).length,
  1,
);
assert.equal((await current()).runSince, a.runSince);
await click("incoming");
assert.match(await page.locator("#dialog").innerText(), /giới hạn 10/);
assert.equal(
  await page.locator("[data-action=incoming-select]:enabled").count(),
  0,
);
await click("close");
// Multi-IN denied without permission and Multi-ON remains denied after successful IN.
await page.evaluate(
  () =>
    (Sevago.Mock.workers[0].permissions =
      Sevago.Mock.workers[0].permissions.filter((p) => p !== "multiIn")),
);
await click("incoming");
assert.match(await page.locator("#dialog").innerText(), /quyền Multi-IN/);
await click("close");
await click("back");
await page.locator('tr[data-id="381746440"]').click();
assert.equal(await page.locator("[data-action=start]").count(), 0);
await page.locator("[data-action=back]").first().click();
await page.locator('tr[data-id="381746438"]').click();
await click("incoming");
await click("incoming-scan");
await page.locator("[name=code]").fill("381746464");
await page.locator("[data-key=hide]").click();
await submit("Kiểm tra Bag");
assert.match(await page.locator(".form-error").innerText(), /phạm vi/);
await click("close");
// Required IN scale, precision from operation data, stable flag and adapter failure.
await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key));
  s.settings.maxReceivedBags = 20;
  s.bags.find((b) => b.id === "381746443").operation = {
    weightPrecision: 4,
    requireInScale: true,
  };
  localStorage.setItem(key, JSON.stringify(s));
}, key);
await page.reload();
await page.locator('tr[data-id="381746438"]').click();
await click("incoming");
await page
  .locator('[data-action=incoming-select][data-id="381746443"]')
  .click();
assert.equal(Number(await page.locator("[name=weight]").inputValue()), 12.5);
assert.equal(
  await page.locator("[name=weight]").getAttribute("step"),
  "0.0001",
);
await page.locator("[name=physical]").check();
await submit("Xác nhận IN");
assert.match(await page.locator(".form-error").innerText(), /ổn định/);
await click("incoming-tare");
await click("incoming-read");
await page.waitForTimeout(600);
await submit("Xác nhận IN");
assert.equal((await current("381746443")).weights.at(-1).type, "input");
assert.equal((await current()).state, "on");
// 04 Four quick actions and hidden supporting business still work.
await click("return");
assert.equal(await page.locator("[data-form=request-return]").count(), 1);
await click("close");
await click("material");
assert.equal(await page.locator("[data-form=request-material]").count(), 1);
await click("close");
await click("more");
assert.equal(
  await page.locator("[data-action=info]").count(),
  1,
  "no separate history action inside More",
);
await click("solder");
assert.equal(await page.locator("[name=material]").inputValue(), "SOLDER-18K");
await click("close");
await click("more");
await click("broken-request");
assert.equal(await page.locator("[name=reason]").inputValue(), "Sản phẩm lỗi");
await click("close");
await click("more");
await click("machine-issue");
assert.equal(await page.locator("[name=reason]").inputValue(), "Sự cố máy");
await click("close");
await click("more");
await click("guide");
assert.match(await page.locator("#dialog").innerText(), /Hướng dẫn kỹ thuật/);
await click("close");
await click("finish");
await submit("Xác nhận OFF");
await click("weigh");
await click("tare");
await click("read-scale");
await page.waitForTimeout(600);
await submit("Lưu kết quả cân");
await click("handoff");
await submit("Xác nhận OUT");
assert.equal((await current()).state, "out");
await page.locator('tr[data-id="381746438"]').click();
assert.equal(await page.locator(".execution-quick-row button").count(), 0);
assert.equal(
  await page
    .locator("[data-action=start],[data-action=receive],[data-action=finish]")
    .count(),
  0,
);
// 05 / 06 Every state and target landscape viewport without main surface scrolling.
const records = [];
for (const phase of [
  "in",
  "ready",
  "setup",
  "on",
  "pause",
  "pending",
  "off",
  "out",
]) {
  await fixture(phase);
  const r = await geometry(phase + " 1024x600");
  records.push({ phase, ...r });
  if (phase === "setup") {
    assert.equal(await page.locator(".chevron-step").count(), 5);
    assert.equal(
      await page.locator("[data-step=SETUP]").getAttribute("data-state"),
      "current",
    );
    await click("setup-done");
    await page.waitForTimeout(230);
    assert.equal((await current()).state, "on");
    assert.equal(await page.locator(".chevron-step").count(), 5);
  }
  if (["ready", "on", "pause", "pending"].includes(phase))
    await page.screenshot({ path: `/tmp/sevago-v4-${engine}-${phase}.png` });
}
await fixture("on", {
  requiresSetup: true,
  setupMs: 60000,
  runMs: 31 * 3600000 + 62000,
  operation: {
    weightPrecision: 4,
    flaskDiameter: 60,
    fields: [{ key: "flaskDiameter", label: "Flask", unit: "mm" }],
  },
});
assert.match(
  await page.locator("[data-execution-timer=active]").innerText(),
  /^31:/,
);
assert.match(await page.locator(".bag-metrics").innerText(), /12\.5000/);
assert.equal(await page.locator(".chevron-step").count(), 5);
for (const [width, height] of [
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
]) {
  await page.setViewportSize({ width, height });
  records.push(await geometry(`${width}x${height}`));
  await click("info");
  await click("close");
  await page.screenshot({ path: `/tmp/sevago-v4-${engine}-${width}.png` });
}
await page.setViewportSize({ width: 768, height: 1024 });
const portrait = await page.evaluate(() => ({
  x: document.documentElement.scrollWidth > innerWidth,
  y: document.documentElement.scrollHeight > innerHeight,
  action: document
    .querySelector(".execution-action-bar")
    .getBoundingClientRect().bottom,
  footer: document.querySelector(".footer").getBoundingClientRect().top,
}));
assert.equal(portrait.x, false);
assert.equal(portrait.y, false);
assert.ok(portrait.action <= portrait.footer + 1);
await page.screenshot({ path: `/tmp/sevago-v4-${engine}-portrait.png` });
// Production state/timestamps survive reload; drawer doesn't alter Bag selection.
const recovered = (await current()).runSince;
await page.reload();
await page.locator('tr[data-id="381746438"]').click();
assert.equal((await current()).runSince, recovered);
assert.deepEqual(errors, []);
fs.writeFileSync(
  `/tmp/sevago-v4-${engine}-geometry.json`,
  JSON.stringify(records, null, 2),
);
console.log(
  `PASS V4 ${engine}: detail/drawer, core flow, Quick Receive, scopes/limits/duplicate/API failure, stable IN scale, all actions, all states, 4/5 steps, 31h clock, precision, 4 landscapes + portrait; no console errors.`,
);
await browser.close();
