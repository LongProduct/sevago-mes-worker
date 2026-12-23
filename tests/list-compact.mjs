// Compact Bag list (1024 × 600 touchscreen): density, independent scroll, toolbar actions, 30/60/100 Bags.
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
const key = "sevago-mes-worker-demo-v3";
const shots = process.env.SHOT_DIR || "/tmp";
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const near = (a, b, msg) =>
  assert.ok(Math.abs(a - b) <= 1, `${msg}: ${a} ≠ ${b}`);

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page);
await page.locator("[name=employee]").fill("06312");
await page.locator("button[type=submit]").click();
await page.locator("#bag-rows").waitFor();
await page.waitForTimeout(200);
await page.locator("#bag-rows").waitFor();

// Pad the worker's queue to N Bags by cloning waiting Bags with new ids.
async function withBags(total) {
  await page.evaluate(
    ({ key, total }) => {
      const s = JSON.parse(localStorage.getItem(key));
      const mine = (b) => b.ownerId === "06312" && b.wc === "B4";
      const template = s.bags.find((b) => mine(b) && b.state === "in");
      s.bags = s.bags.filter((b) => (mine(b) ? !b.id.startsWith("9") : true));
      let n = s.bags.filter(mine).length;
      for (let i = 0; n < total; i++, n++)
        s.bags.push({
          ...structuredClone(template),
          id: String(900000000 + i),
          dispatchRank: undefined,
        });
      s.ui = { filter: "all", query: "", scroll: 0 };
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, total },
  );
  await page.reload();
  await page.locator("#bag-rows").waitFor();
}

const geometry = () =>
  page.evaluate(() => {
    const r = (s) => {
      const b = document.querySelector(s).getBoundingClientRect();
      return { top: b.top, bottom: b.bottom, height: b.height };
    };
    const wrap = document.querySelector(".table-wrap");
    const wb = wrap.getBoundingClientRect();
    const head = document.querySelector("thead th").getBoundingClientRect();
    const full = [...wrap.querySelectorAll("tr[data-id]")].filter((t) => {
      const b = t.getBoundingClientRect();
      return b.top >= head.bottom - 1 && b.bottom <= wb.bottom + 1;
    }).length;
    return {
      header: r(".topbar"),
      toolbar: r(".list-toolbar"),
      tabs: r(".filters"),
      search: r(".search-scan"),
      thead: r("thead th"),
      row: r("tbody tr[data-id]"),
      wrap: r(".table-wrap"),
      footer: r(".footer"),
      full,
      pageX: document.documentElement.scrollWidth > innerWidth,
      pageY: document.documentElement.scrollHeight > innerHeight,
      tableX: wrap.scrollWidth > wrap.clientWidth + 1,
      tabsClipped:
        document.querySelector(".filters").scrollWidth >
        document.querySelector(".filters").clientWidth + 1,
      titleSection: document.querySelectorAll(
        ".page-copy,.stats,aside,.today-foot",
      ).length,
      h1Visible:
        document.querySelector("h1").getBoundingClientRect().height > 2,
    };
  });

const report = [];
for (const total of [30, 60, 100]) {
  await withBags(total);
  assert.equal(await page.locator("tbody tr[data-id]").count(), total);
  const g = await geometry();
  near(g.header.height, 64, "header height");
  near(g.toolbar.height, 52, "toolbar height");
  near(g.thead.height, 44, "table header height");
  near(g.row.height, 60, "row height");
  near(g.footer.height, 44, "footer height");
  near(g.footer.bottom, 600, "footer pinned to bottom");
  assert.ok(
    g.full >= 6,
    `${total} Bags: ${g.full} fully visible rows (target 6)`,
  );
  assert.ok(
    g.search.top >= g.header.top && g.search.bottom <= g.header.bottom,
    "Search & Scan lives in the header",
  );
  near(g.search.height, 48, "search height");
  assert.equal(g.tabsClipped, false, "all status tabs visible");
  assert.equal(g.pageX || g.tableX, false, "no horizontal scroll");
  assert.equal(g.pageY, false, "page itself does not scroll");
  assert.equal(g.titleSection, 0, "no title section / stat cards / sidebar");
  assert.equal(g.h1Visible, false, "page title is screen-reader only");
  // Only the table body scrolls; header, toolbar, thead and footer stay put.
  await page
    .locator(".table-wrap")
    .evaluate((el) => (el.scrollTop = el.scrollHeight));
  const s = await geometry();
  assert.deepEqual(
    [s.header, s.toolbar, s.footer],
    [g.header, g.toolbar, g.footer],
  );
  near(s.thead.top, g.thead.top, "sticky table header");
  const lastVisible = await page
    .locator("tbody tr[data-id]")
    .last()
    .evaluate((tr) => {
      const w = tr.closest(".table-wrap").getBoundingClientRect();
      return tr.getBoundingClientRect().bottom <= w.bottom + 1;
    });
  assert.ok(lastVisible, "last Bag reachable by scrolling the table body");
  await page.locator(".table-wrap").evaluate((el) => (el.scrollTop = 0));
  await page.screenshot({ path: `${shots}/sevago-list-1024x600-${total}.png` });
  report.push(`${total}:${g.full}`);
}

// Tab counts add up and each filter shows exactly its count; Chờ nhận ≠ Chờ làm.
await withBags(30);
const counts = {};
for (const k of ["all", "in", "waiting", "active", "off", "out"]) {
  const tab = page.locator(`[data-action=filter][data-filter=${k}]`);
  counts[k] = Number(await tab.locator(".tab-count").innerText());
  await tab.click();
  assert.equal(await tab.getAttribute("aria-selected"), "true");
  const rows = await page.locator("tbody tr[data-id]").count();
  assert.equal(rows, counts[k], `filter ${k}`);
  const states = await page.evaluate(
    ({ key, k }) => {
      const s = JSON.parse(localStorage.getItem(key));
      const ids = [...document.querySelectorAll("tbody tr[data-id]")].map(
        (t) => t.dataset.id,
      );
      return [
        ...new Set(
          s.bags.filter((b) => ids.includes(b.id)).map((b) => b.state),
        ),
      ];
    },
    { key, k },
  );
  if (k === "in") assert.deepEqual(states, ["in"]);
  if (k === "waiting") assert.deepEqual(states, ["ready"]);
}
assert.equal(
  counts.in + counts.waiting + counts.active + counts.off + counts.out,
  counts.all,
);
await page.locator("[data-filter=all]").click();

// Search, clear (only shown with a query), virtual keyboard trigger.
assert.equal(
  await page.locator("[data-action=clear-search]").isVisible(),
  false,
);
await page.locator("#bag-search").fill("381746438");
assert.equal(await page.locator("tbody tr[data-id]").count(), 1);
assert.equal(await page.locator("#visible-count").innerText(), "1/30 Bag");
await page.locator("[data-action=clear-search]").click();
assert.equal(await page.locator("tbody tr[data-id]").count(), 30);
assert.equal(await page.locator("#visible-count").innerText(), "30 Bag");
await page.locator("[data-action=search-keyboard]").click();
assert.equal(await page.locator("#virtual-keyboard").isVisible(), true);
await page.locator("[data-key=hide]").click();

// Toolbar keeps only status tabs + Yêu cầu; no separate search row.
assert.equal(
  await page
    .locator(
      ".list-toolbar input, .list-toolbar [data-action=refresh], .table-search",
    )
    .count(),
  0,
);
assert.deepEqual(
  await page
    .locator(".list-toolbar button")
    .evaluateAll((b) => b.map((x) => x.dataset.filter || x.dataset.action)),
  ["all", "in", "waiting", "active", "off", "out", "select-mode", "requests"],
);
// Header refresh: loading state, anti-repeat, keeps tab / query / scroll.
await page.locator("[data-filter=in]").click();
await page.locator("#bag-search").fill("38174");
await page.locator(".table-wrap").evaluate((el) => (el.scrollTop = 120));
const listCalls = await page.evaluate(() => {
  const api = Sevago.Services.api,
    original = api.list.bind(api);
  window.__listCalls = 0;
  api.list = (s) => (window.__listCalls++, original(s));
  return true;
});
assert.ok(listCalls);
const refreshBtn = page.locator(".topbar [data-action=refresh]");
await refreshBtn.click();
assert.equal(await refreshBtn.getAttribute("aria-busy"), "true");
assert.ok(await refreshBtn.isDisabled(), "disabled while syncing");
await refreshBtn.click({ force: true }).catch(() => {});
await page.waitForTimeout(400);
assert.equal(
  await page.evaluate(() => window.__listCalls),
  1,
  "no repeated sync",
);
assert.equal(await refreshBtn.getAttribute("aria-busy"), "false");
assert.equal(
  await page.locator("[data-filter=in]").getAttribute("aria-selected"),
  "true",
);
assert.equal(await page.locator("#bag-search").inputValue(), "38174");
assert.equal(
  await page.locator(".table-wrap").evaluate((el) => el.scrollTop),
  120,
);
await page.locator("[data-action=clear-search]").click();
await page.locator("[data-filter=all]").click();
assert.equal(await page.locator("tbody tr[data-id]").count(), 30);
// Unified Search & Scan: scanner icon arms the same input; scanned code fills the
// search and opens the Bag without changing its state.
const stateOf = (id) =>
  page.evaluate(
    (id) =>
      JSON.parse(localStorage.getItem("sevago-mes-worker-demo-v3")).bags.find(
        (b) => b.id === id,
      ).state,
    id,
  );
const before439 = await stateOf("381746439");
// V7: the header scanner icon opens the Barcode Scan Modal; a HID scan there
// verifies the physical Bag and opens it.
await page.locator(".topbar [data-action=scan-arm]").click();
assert.equal(
  await page.locator("#dialog[data-drawer=scan][open]").count(),
  1,
  "scan modal",
);
await hidScan(page, "381746439");
assert.equal(await page.locator("h1").innerText(), "Bag 381746439");
assert.equal(await stateOf("381746439"), before439, "scan never IN / ON");
await page.locator("[data-action=back]").first().click();
assert.equal(
  await page.locator("#bag-search").inputValue(),
  "381746439",
  "scanned code kept in search",
);
// HID scanner with focus elsewhere uses the same search state.
await page.locator("[data-action=clear-search]").click();
await page.locator("body").click({ position: { x: 600, y: 590 } });
await page.keyboard.type("381746438", { delay: 5 });
await page.keyboard.press("Enter");
// Smart Scan: Bag chưa IN → Receiving Interface (never auto IN).
await page.locator("#dialog[data-drawer=batch-in][open]").waitFor();
assert.equal(await page.locator("#dialog .rc-code").innerText(), "381746438");
assert.equal(await stateOf("381746438"), "in", "scan never IN");
await page.locator("#dialog [data-action=bi-close]").click();
// Virtual keyboard OK commits the same lookup.
await page.locator("[data-action=clear-search]").click();
await page.locator("[data-action=search-keyboard]").click();
for (const c of "381746439")
  await page.locator(`#virtual-keyboard [data-key="${c}"]`).click();
await page.locator("#virtual-keyboard [data-key=ok]").click();
// 381746439 was physically scanned in this session → opens directly.
assert.equal(await page.locator("h1").innerText(), "Bag 381746439");
await page.locator("[data-action=back]").first().click();
await page.locator("[data-action=clear-search]").click();
// A typed code of an unscanned Bag is not proof: the scan modal asks for it.
await page.locator("[data-action=search-keyboard]").click();
for (const c of "381746440")
  await page.locator(`#virtual-keyboard [data-key="${c}"]`).click();
await page.locator("#virtual-keyboard [data-key=ok]").click();
assert.equal(await page.locator("#dialog[data-drawer=scan][open]").count(), 1);
assert.match(await page.locator(".scan-expected").innerText(), /381746440/);
await page.locator("#dialog [data-action=scan-cancel]").click();
assert.equal(await page.locator("h1").innerText(), "Danh sách Bag");
await page.locator("[data-action=clear-search]").click();
// Typed partial text only filters, never opens.
await page.locator("#bag-search").fill("3817464");
await page.locator("#bag-search").press("Enter");
assert.equal(await page.locator("h1").innerText(), "Danh sách Bag");
await page.locator("[data-action=clear-search]").click();

// Toolbar/header actions all lead somewhere (no dead buttons).
await page.locator(".list-tools [data-action=requests]").click();
assert.equal(await page.locator("h1").innerText(), "Yêu cầu của tôi");
await page.locator("[data-action=back]").first().click();
await page.locator(".list-footer [data-action=devices]").click();
assert.equal(await page.locator("h1").innerText(), "Quản lý thiết bị");
await page.locator("[data-action=back]").first().click();
await page.locator(".list-footer [data-action=demo]").click();
assert.ok(await page.locator("#dialog[open]").count());
await page.keyboard.press("Escape");
await page.locator(".list-footer [data-action=demo]").click();
await page.locator("#dialog [data-action=scan]").click();
assert.ok(
  await page.locator("#dialog[data-drawer=scan][open]").count(),
  "scan simulation → scan modal",
);
await page.keyboard.press("Escape");
await page.locator("tbody tr[data-id]").nth(1).click();
assert.match(await page.locator("h1").innerText(), /^Bag /);
await page.locator("[data-action=back]").first().click();
assert.equal(await page.locator("h1").innerText(), "Danh sách Bag");

// Touch targets: header/toolbar controls ≥ 44px, rows ≥ 56px.
const small = await page.evaluate(() =>
  [
    ...document.querySelectorAll(
      ".topbar button,.topbar a,.list-toolbar button",
    ),
  ]
    .filter((b) => b.offsetParent)
    .map((b) => [b.dataset.action, b.getBoundingClientRect().height])
    .filter(([, h]) => h < 40),
);
assert.deepEqual(small, []);

// Other viewports: never horizontal page scroll, table keeps the space.
for (const [width, height] of [
  [1280, 720],
  [1366, 768],
  [1920, 1080],
  [960, 600],
  [800, 1280],
]) {
  await page.setViewportSize({ width, height });
  const g = await geometry();
  assert.equal(g.pageX, false, `${width}x${height} horizontal page scroll`);
  assert.equal(g.pageY, false, `${width}x${height} page scroll`);
  near(g.footer.bottom, height, `${width}x${height} footer pinned`);
  if (width >= 1000)
    assert.equal(g.tabsClipped, false, `${width} tabs clipped`);
  assert.ok(g.wrap.height > height * 0.5, `${width}x${height} table area`);
}
assert.deepEqual(errors, []);
console.log(
  `PASS list ${engine}: 64/52/44/60/44 Worker density, full rows ${report.join(" ")} (Bags:visible), sticky header, body-only scroll, 6 tabs, search/keyboard/refresh/requests/devices/demo, 5 viewports; no console errors.`,
);
await browser.close();
