// V6 · Contextual header (list / execution variants) and focus workspace at 1024 × 600.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { openRow, openIncomingList, hidScan } from "./helpers.mjs";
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
const state = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const settled = async () => {
  if (await page.locator("#dialog.execution-drawer[open]").count())
    await page
      .locator("#dialog")
      .evaluate((el) =>
        Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))),
      );
};
const click = async (a) => {
  await page.locator(`[data-action="${a}"]`).first().click();
  await settled();
  if (a === "incoming-read")
    await page
      .locator("#incoming-scale-status")
      .filter({ hasText: /^Ổn định/ })
      .waitFor();
};
await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.locator("[name=employee]").fill("06312");
await page.locator("button[type=submit]").click();
await page.locator("#bag-rows").waitFor();

// List variant stays as before.
const list = await page.evaluate(() => {
  const h = document.querySelector(".topbar");
  return {
    variant: h.dataset.variant || "list",
    height: h.getBoundingClientRect().height,
    brand: !!h.querySelector(".brand"),
    location: !!h.querySelector(".location"),
    scanLabel: h.querySelector("[data-action=scan-arm]").innerText,
  };
});
assert.deepEqual(list, {
  variant: "list",
  height: 56,
  brand: true,
  location: true,
  scanLabel: "",
});

async function fixture(phase) {
  await page.evaluate(
    ({ key, phase }) => {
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
        runMs: ["in", "ready", "setup"].includes(phase) ? 0 : 120000,
        runSince: phase === "on" ? Date.now() - 3000 : null,
        pauseSince: ["pause", "pending"].includes(phase)
          ? Date.now() - 5000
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
        reason: "Chờ QC",
        weighing: null,
      });
      delete b.blockingRequest;
      s.activeExecutionBagId = [
        "setup",
        "on",
        "pause",
        "pending",
        "off",
      ].includes(phase)
        ? b.id
        : null;
      s.currentId = b.id;
      s.ui = { filter: "all", query: "", scroll: 0 };
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, phase },
  );
  await page.reload();
  await openRow(page, "381746438");
}
const bigTimer = {
  setup: "setup",
  on: "active",
  pause: "pause",
  pending: "pending",
};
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
  const r = await page.evaluate(() => {
    const rect = (s) => document.querySelector(s)?.getBoundingClientRect();
    const h = document.querySelector(".topbar");
    const surface = document.querySelector(".execution-surface");
    const info = document.querySelector(".execution-information");
    const timers = [...info.querySelectorAll("[data-execution-timer]")].map(
      (e) => e.dataset.executionTimer,
    );
    const big = info.querySelector(".execution-timer");
    const tools = [...h.querySelectorAll("button,a")].map((b) => [
      b.dataset.action,
      b.getBoundingClientRect().height,
      b.getBoundingClientRect().width,
    ]);
    return {
      variant: h.dataset.variant,
      header: rect(".topbar").height,
      brand: !!h.querySelector(".brand,.location"),
      h1InHeader: h.querySelector("h1")?.innerText,
      badgeInHeader: !!h.querySelector(".badge"),
      bagPageHeader: document.querySelectorAll(".bag-page-header").length,
      stepper: rect(".execution-chevron").height,
      action: rect(".execution-action-bar").height,
      footer: rect(".footer").height,
      footerText: document.querySelector(".footer").innerText,
      docY: document.documentElement.scrollHeight > innerHeight,
      docX: document.documentElement.scrollWidth > innerWidth,
      surfaceScroll: surface.scrollHeight - surface.clientHeight,
      image: rect(".product-image").width,
      text: document.querySelector(".execution-surface").innerText,
      timers,
      bigType: big?.dataset.executionTimer || null,
      bigSize: big ? parseFloat(getComputedStyle(big).fontSize) : 0,
      tools,
      counter: h.querySelector(".quick-receive .receive-count")?.innerText,
      actions: [
        ...document.querySelectorAll(".execution-action-bar>button"),
      ].map((b) => b.dataset.action),
      quickRow: document.querySelectorAll(".execution-quick-row").length,
      more: document.querySelectorAll(".more-button").length,
    };
  });
  const L = phase + ": ";
  assert.equal(r.variant, "execution", L + "variant");
  assert.equal(r.header, 64, L + "header 64");
  assert.equal(r.brand, false, L + "logo / location hidden");
  assert.equal(r.h1InHeader, "Bag 381746438", L + "Bag in header");
  assert.ok(r.badgeInHeader, L + "status in header");
  assert.equal(r.bagPageHeader, 0, L + "no separate Bag page header");
  assert.ok(r.stepper >= 38 && r.stepper <= 40, L + "stepper " + r.stepper);
  assert.equal(r.action, 68, L + "action bar");
  assert.equal(r.footer, 32, L + "footer");
  assert.doesNotMatch(r.footerText, /Seat/, L + "no Seat in footer");
  assert.equal(r.docX || r.docY, false, L + "no page scroll");
  assert.ok(r.surfaceScroll <= 1, L + "workspace fits");
  assert.ok(r.image >= 112, L + "image " + r.image);
  for (const f of [
    "Mã MO",
    "Mã Item cũ",
    "Nhóm Bag",
    "Hàm lượng",
    "Màu nguyên liệu",
    "Loại Bag",
    "R_481983",
    "Hướng dẫn",
    "Thông tin Bag",
    "WC B4",
    "Seat 08",
    "Máy M-1233",
    "XSX · Line 01",
  ])
    assert.ok(r.text.includes(f), L + "field " + f);
  assert.ok(
    /Số lượng|SL bàn giao/.test(r.text) &&
      /Trọng lượng IN|TL OUT trước/.test(r.text),
    L + "qty / weight",
  );
  for (const [a, h, w] of r.tools)
    assert.ok(h >= 44 && w >= 44, L + "touch target " + a);
  assert.deepEqual(
    new Set(r.timers).size,
    r.timers.length,
    L + "no duplicated time " + r.timers,
  );
  if (bigTimer[phase]) {
    assert.equal(r.bigType, bigTimer[phase], L + "big timer");
    if (phase !== "pending")
      assert.ok(
        r.bigSize >= 64 && r.bigSize <= 72,
        L + "timer size " + r.bigSize,
      );
  } else assert.equal(r.bigType, null, L + "no big timer");
  if (phase === "ready") {
    assert.equal(r.timers.length, 0, "READY shows no zero timers");
    assert.deepEqual(r.actions, ["start"]);
  }
  if (phase === "on") {
    assert.deepEqual(r.actions, ["pause", "finish"]);
    assert.equal(r.quickRow + r.more, 0, "ON: no quick actions / more");
    for (const t of ["pause", "pending"])
      assert.ok(r.timers.includes(t), "ON shows " + t);
    assert.match(r.text, /Tiêu chuẩn/);
  }
  const s = await state();
  const incoming = s.bags.filter(
    (b) =>
      b.ownerId === "06312" &&
      b.wc === "B4" &&
      (b.state === "in" || (b.state === "pending" && !b.receivedAt)),
  ).length;
  assert.equal(
    Number(r.counter),
    incoming,
    L + "Quick Receive counter = QC assigned, not IN",
  );
  if (["ready", "on", "pause", "off"].includes(phase))
    await page.screenshot({ path: `${shots}/sevago-v6-${phase}.png` });
}
// Product Information V6.2: title + guide button, no stretched guide card,
// content-height groups, configured technical specs from BOM / MES data only.
await fixture("on");
const pi = await page.evaluate(() => {
  const col = document.querySelector(".product-v62");
  return {
    title: col.querySelector(".product-head h2")?.innerText,
    item: col.querySelector(".product-head .product-item")?.innerText,
    guideBtn: col
      .querySelector(".product-head [data-action=guide]")
      ?.getBoundingClientRect().height,
    guideCard: document.querySelectorAll(".product-guide").length,
    grow: [...col.children].map((c) => getComputedStyle(c).flexGrow),
    specs: col.querySelector(".tech-specs")?.innerText || "",
    metric: parseFloat(
      getComputedStyle(col.querySelector(".bag-metrics dd")).fontSize,
    ),
    weight: col.querySelectorAll(".bag-metrics dd")[1].innerText,
  };
});
assert.equal(pi.item, "R_481983-Y-W-16");
assert.ok(pi.title && pi.guideBtn >= 44, "title + 44px guide button");
assert.equal(pi.guideCard, 0, "large guide card removed");
assert.ok(
  pi.grow.every((g) => g === "0"),
  "no group stretched with flex: 1",
);
assert.match(pi.specs, /Số mã đá\s*3/);
assert.match(pi.specs, /BOM đá \/ chiếc\s*38 viên/);
assert.doesNotMatch(
  pi.specs,
  /Kích thước|Flask|Độ dày/,
  "no data → spec hidden",
);
assert.ok(pi.metric >= 28 && pi.metric <= 36, "metric font " + pi.metric);
assert.match(pi.weight, /^12\.500\s*g$/, "MES precision kept");
await click("guide");
assert.match(
  await page.locator("#dialog.execution-drawer").innerText(),
  /Hướng dẫn công đoạn Gia công/,
);
await click("close");
// Item without BOM / specs: the whole section is hidden.
await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key));
  s.bags.find((b) => b.id === "381746438").item = "R_482016-Y-W-18";
  localStorage.setItem(key, JSON.stringify(s));
}, key);
await page.reload();
await openRow(page, "381746438");
assert.equal(
  await page.locator(".tech-specs").count(),
  0,
  "section hidden without specs",
);
await page.screenshot({ path: `${shots}/sevago-v62-no-specs.png` });
// Back button in header returns to the unchanged list header.
await click("back");
assert.equal(await page.locator(".topbar").getAttribute("data-variant"), null);
assert.equal(await page.locator("h1").innerText(), "Danh sách Bag");

// Quick Receive while ON: drawer, IN, active Bag & timer untouched, interruption recorded only.
await fixture("on");
const before = await state();
const active = before.bags.find((b) => b.id === "381746438");
const target = before.bags.find(
  (b) =>
    b.ownerId === "06312" &&
    b.wc === "B4" &&
    b.state === "in" &&
    b.id !== active.id,
);
await click("incoming");
// Quick Receive opens the Barcode Scan Modal; scanning the new Bag opens the
// compact IN confirmation (no weighing / fields); confirming keeps the active Bag.
assert.equal(
  await page.locator("#dialog[data-drawer=scan][open]").count(),
  1,
  "scan modal",
);
await hidScan(page, target.id);
await settled();
assert.equal(
  await page.locator("#dialog.receive-modal[open]").count(),
  1,
  "IN confirmation",
);
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(400);
const after = await state();
const a2 = after.bags.find((b) => b.id === active.id);
assert.equal(
  after.bags.find((b) => b.id === target.id).state,
  "ready",
  "received, not ON",
);
assert.equal(a2.state, "on");
assert.equal(a2.runSince, active.runSince, "timer not reset");
assert.equal(a2.runMs, active.runMs);
assert.equal(after.activeExecutionBagId, active.id, "active Bag kept");
assert.equal(a2.receivingInterruptions?.length, 1, "interruption recorded");
assert.equal(a2.receivingInterruptions[0].receivedBagId, target.id);
assert.equal(a2.receivingInterruptions[0].policy, "record-only");
assert.match(a2.events.at(-1).text, /Chỉ ghi nhận/);
assert.deepEqual(errors, []);
console.log(
  `PASS V6 header ${engine}: list variant unchanged; execution variant 64px (back · Bag · status · icon scan · Quick Receive counter · fullscreen · bell · worker), no Bag page header; 8 states fit 1024×600 (stepper 40, bar 68, footer 32), image 168, timer 64–72, no duplicated times, all product/operation fields, ON = Pause/OFF only; Quick Receive keeps active Bag/timer, records interruption only; no console errors.`,
);
await browser.close();
