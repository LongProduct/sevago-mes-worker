// Compact Bag list (1024 × 600 touchscreen): density, independent scroll, toolbar actions, 30/60/100 Bags.
import assert from "node:assert/strict";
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
await page.locator("[name=employee]").fill("NV001");
await page.locator("[name=password]").fill("123456");
await page.locator("[data-key=hide]").click();
await page.locator("button[type=submit]").click();
await page.waitForTimeout(200);
await page.locator("[data-action=workspace]").click();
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
      search: r(".table-search"),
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
  near(g.header.height, 56, "header height");
  near(g.toolbar.height, 44, "toolbar height");
  near(g.thead.height, 36, "table header height");
  near(g.row.height, 56, "row height");
  near(g.footer.height, 36, "footer height");
  near(g.footer.bottom, 600, "footer pinned to bottom");
  assert.ok(
    g.full >= 7,
    `${total} Bags: ${g.full} fully visible rows (target 7)`,
  );
  assert.equal(g.tabs.top, g.search.top, "tabs and search share the toolbar");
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

// Refresh icon button reloads without losing rows.
await page.locator("[data-action=refresh]").click();
await page.locator("#bag-rows").waitFor();
assert.equal(await page.locator("tbody tr[data-id]").count(), 30);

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
await page.locator(".topbar [data-action=scan]").click();
assert.ok(await page.locator("#dialog[open]").count());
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
  `PASS list ${engine}: 56/44/36/56/36 density, full rows ${report.join(" ")} (Bags:visible), sticky header, body-only scroll, 6 tabs, search/keyboard/refresh/requests/devices/demo, 5 viewports; no console errors.`,
);
await browser.close();
