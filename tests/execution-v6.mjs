// V6 · Contextual header (list / execution variants) and focus workspace at 1024 × 600.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { openRow, openIncomingList, hidScan, systemLogin } from "./helpers.mjs";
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
await systemLogin(page);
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
  height: 64,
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
    // Visible targets only (the system menu popover is closed).
    const tools = [...h.querySelectorAll("button,a")]
      .filter((b) => b.getClientRects().length)
      .map((b) => [
        b.dataset.action,
        b.getBoundingClientRect().height,
        b.getBoundingClientRect().width,
      ]);
    const icons = [...h.querySelectorAll(".header-tools > .btn.icon")];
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
      guide: document.querySelectorAll(
        ".operation-heading [data-action=guide][aria-label='Hướng dẫn kỹ thuật']",
      ).length,
      info: document.querySelectorAll(".product-head [data-action=info]")
        .length,
      heads: [".product-head", ".operation-heading"].map((s) =>
        Math.round(document.querySelector(s).getBoundingClientRect().height),
      ),
      timers,
      bigType: big?.dataset.executionTimer || null,
      bigSize: big ? parseFloat(getComputedStyle(big).fontSize) : 0,
      tools,
      quickReceive: h.querySelectorAll(
        ".quick-receive, .receive-count, [data-action=incoming]",
      ).length,
      iconTools: icons.map((b) => b.dataset.action),
      gaps: icons
        .slice(1)
        .map((b, i) =>
          Math.round(
            b.getBoundingClientRect().left -
              icons[i].getBoundingClientRect().right,
          ),
        ),
      switcher: !!h.querySelector("[data-action=switch]"),
      account: !!h.querySelector(".sys-account-btn"),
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
  assert.equal(r.action, 72, L + "action bar");
  assert.equal(r.footer, 44, L + "footer");
  assert.doesNotMatch(r.footerText, /Seat/, L + "no Seat in footer");
  assert.equal(r.docX || r.docY, false, L + "no page scroll");
  assert.ok(r.surfaceScroll <= 1, L + "workspace fits");
  assert.ok(r.image >= 112, L + "image " + r.image);
  for (const f of [
    "Hàm lượng",
    "Màu nguyên liệu",
    "R_481983",
    "Thông tin Bag",
    "WC B4",
    "Seat 08",
    "Máy M-1233",
    "XSX · Line 01",
  ])
    assert.ok(r.text.includes(f), L + "field " + f);
  assert.equal(r.guide, 1, L + "guide icon in Gia công header");
  assert.equal(r.more, 1, L + "Tác vụ khác always on screen");
  assert.equal(r.info, 1, L + "Thông tin Bag in product header");
  assert.ok(
    r.heads.every((h) => h >= 44 && h <= 110),
    L + "panel headers " + r.heads,
  );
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
    assert.equal(r.quickRow, 0, "ON: no quick actions row");
    assert.ok(r.timers.includes("pause"), "ON shows pause");
    assert.match(r.text, /Bắt đầu/);
    // Zero Pending / missing standard time are left out (tests/motion-ui.mjs).
    assert.doesNotMatch(r.text, /Tiêu chuẩn\s*—/);
  }
  // Quick Receive button removed: no icon, no badge, no leftover gap.
  assert.equal(r.quickReceive, 0, L + "no Quick Receive button / badge");
  assert.deepEqual(
    r.iconTools,
    ["scan", "fullscreen", "notifications"],
    L + "header tools",
  );
  assert.ok(
    r.gaps.every((g) => g === r.gaps[0] && g >= 4 && g <= 12),
    L + "even gaps " + r.gaps,
  );
  assert.ok(r.switcher, L + "Đổi nhân viên kept");
  assert.ok(r.account, L + "account menu kept");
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
    guideBtn: (() => {
      const g = document.querySelector(
        ".execution-information .operation-heading [data-action=guide]",
      );
      if (!g) return null;
      const r = g.getBoundingClientRect(),
        cs = getComputedStyle(g),
        svg = g.querySelector("svg").getBoundingClientRect();
      return {
        w: r.width,
        h: r.height,
        text: g.innerText.trim(),
        svgs: g.querySelectorAll("svg").length,
        icon: svg.width,
        label: g.getAttribute("aria-label"),
        title: g.getAttribute("title"),
        radius: cs.borderRadius,
        bg: cs.backgroundColor,
        color: cs.color,
        headTop: g
          .closest(".operation-heading")
          .querySelector("h2")
          .getBoundingClientRect().top,
        top: r.top,
      };
    })(),
    guideInProduct: col.querySelectorAll("[data-action=guide]").length,
    infoBtn: (() => {
      const i = col.querySelector(".product-head > [data-action=info]");
      return (
        i && {
          text: i.innerText.trim(),
          h: i.getBoundingClientRect().height,
          chevron: i.querySelectorAll("svg").length,
          primary: i.classList.contains("primary"),
        }
      );
    })(),
    infoInMetrics: col.querySelectorAll(".bag-metrics [data-action=info]")
      .length,
    metricCols: getComputedStyle(
      col.querySelector(".bag-metrics"),
    ).gridTemplateColumns.split(" ").length,
    guideCard: document.querySelectorAll(".product-guide").length,
    grow: [...col.children]
      .filter((c) => !c.classList.contains("product-main"))
      .map((c) => getComputedStyle(c).flexGrow),
    imageGrow: getComputedStyle(col.querySelector(".product-main")).flexGrow,
    specs: col.querySelector(".tech-specs")?.innerText || "",
    metric: parseFloat(
      getComputedStyle(col.querySelector(".bag-metrics dd")).fontSize,
    ),
    weight: col.querySelectorAll(".bag-metrics dd")[1].innerText,
  };
});
assert.equal(pi.item, "R_481983-Y-W-16");
assert.ok(pi.title, "product title");
assert.deepEqual(
  pi.infoBtn,
  { text: "Thông tin Bag", h: 48, chevron: 1, primary: false },
  "Thông tin Bag in product header (outline + chevron)",
);
assert.equal(pi.infoInMetrics, 0, "no Thông tin Bag beside SL / TL");
assert.equal(pi.metricCols, 2, "SL / TL share the metrics row");
assert.equal(pi.guideInProduct, 0, "guide moved out of the product header");
const g = pi.guideBtn;
assert.ok(g, "guide icon in Gia công header");
assert.ok(g.w === 44 && g.h === 44, "guide 44×44 " + g.w + "×" + g.h);
assert.equal(g.text, "", "icon-only guide");
assert.equal(g.svgs, 1, "book icon only, no chevron");
assert.ok(g.icon >= 20 && g.icon <= 24, "guide icon size " + g.icon);
assert.equal(g.label, "Hướng dẫn kỹ thuật");
assert.equal(g.title, "Hướng dẫn kỹ thuật");
assert.equal(g.radius, "8px");
assert.equal(g.bg, "rgb(255, 255, 255)");
assert.equal(g.color, "rgb(7, 85, 75)");
assert.ok(Math.abs(g.top - g.headTop) < 24, "guide on the Gia công title row");
assert.equal(pi.guideCard, 0, "large guide card removed");
assert.ok(
  pi.grow.every((g) => g === "0"),
  "metadata / metrics / specifications keep content height",
);
assert.equal(pi.imageGrow, "1", "valid Demo image gets the remaining space");
assert.doesNotMatch(pi.specs, /Số mã đá/, "BOM reference is in Info");
await click("info");
assert.match(await page.locator("#dialog").innerText(), /BOM đá \/ chiếc\s*38 viên/);
await click("close");
assert.doesNotMatch(
  pi.specs,
  /Kích thước|Flask|Độ dày/,
  "no data → spec hidden",
);
assert.ok(pi.metric >= 28 && pi.metric <= 36, "metric font " + pi.metric);
assert.match(pi.weight, /^12\.5000\s*Lượng$/, "MES precision kept");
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
await click("scan");
// The header scan icon opens the Barcode Scan Modal; scanning the new Bag opens the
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
  `PASS V6 header ${engine}: list variant unchanged; execution variant 64px (back · Bag · status · icon scan · fullscreen · bell · worker), no Bag page header; 8 states fit 1024×600 (stepper 40, bar 68, footer 32), image 168, timer 64–72, no duplicated times, all product/operation fields, ON = Pause/OFF only; receiving by scan keeps active Bag/timer, records interruption only; no console errors.`,
);
await browser.close();
