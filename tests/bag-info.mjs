// Bag Information Drawer — continuous, read-only layout (1024 × 600).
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
const S = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page);
await page.locator("[name=employee]").fill("06312");
await page.locator("button[type=submit]").click();
await page.locator("#bag-rows").waitFor();
// An ON Bag with material request, issue, weights (scale / manual / MC) and events.
await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key)),
    b = s.bags.find((b) => b.id === "381746438"),
    now = Date.now();
  for (const x of s.bags.filter(
    (x) =>
      x.ownerId === "06312" &&
      x.id !== b.id &&
      ["on", "pause", "pending", "setup", "off"].includes(x.state),
  ))
    x.state = "ready";
  Object.assign(b, {
    state: "on",
    receivedQty: 3,
    receivedAt: now - 900000,
    startedAt: now - 600000,
    runSince: now - 600000,
    runMs: 0,
    input: 12.5,
  });
  b.weights = [
    { type: "input", value: 12.5, source: "mock-scale", at: now - 900000 },
    {
      type: "process",
      value: 12.41,
      source: "manual",
      reason: "Cân bảo trì",
      at: now - 300000,
    },
    { type: "mc", value: 12.12, source: "mc:MC-021", at: now - 100000 },
  ];
  s.requests.push(
    {
      id: "YC-901",
      workerId: "06312",
      bagId: b.id,
      type: "material",
      title: "Cấp nguyên liệu",
      reason: "Bổ sung sản xuất",
      note: "",
      material: "AU-18K-Y",
      amount: 0.25,
      unit: "g",
      at: now - 200000,
      status: "waiting",
    },
    {
      id: "YC-902",
      workerId: "06312",
      bagId: b.id,
      type: "issue",
      title: "Báo phát sinh",
      reason: "Sản phẩm lỗi",
      note: "Nứt chấu",
      at: now - 150000,
      status: "processing",
    },
  );
  b.events.push({ at: now - 600000, text: "Bắt đầu gia công · ON" });
  s.activeExecutionBagId = b.id;
  s.currentId = b.id;
  localStorage.setItem(key, JSON.stringify(s));
}, key);
await page.reload();
await openRow(page, "381746438");
const before = (await S()).bags.find((b) => b.id === "381746438");
await page.locator("[data-action=info]").first().click();
await page.waitForTimeout(300);

const r = await page.evaluate(() => {
  const d = document.querySelector("#dialog"),
    body = d.querySelector(".dialog-body"),
    head = d.querySelector(".dialog-head"),
    sections = [...body.querySelectorAll(".info-section")];
  return {
    drawer: d.classList.contains("execution-drawer"),
    title: head.querySelector("h2").innerText,
    close: !!head.querySelector("[data-action=close]"),
    titles: sections.map((s) => s.querySelector("h3").innerText),
    titleFont: sections.map((s) => [
      parseFloat(getComputedStyle(s.querySelector("h3")).fontSize),
      getComputedStyle(s.querySelector("h3")).fontWeight,
    ]),
    hidden: sections.filter(
      (s) => s.hidden || s.getBoundingClientRect().height === 0,
    ).length,
    controls: body.querySelectorAll(
      'button:not([data-action="product-image"]), details, summary, [role=tab], [aria-expanded], input, select, textarea, form',
    ).length,
    nav: d.querySelectorAll(
      ".drawer-section-links, [data-action=drawer-section]",
    ).length,
    grow: sections.map((s) => getComputedStyle(s).flexGrow),
    scrolls:
      getComputedStyle(body).overflowY === "auto" &&
      body.scrollHeight > body.clientHeight,
    pad: getComputedStyle(body).paddingLeft,
    foot: getComputedStyle(d.querySelector(".dialog-foot")).display,
    hx:
      body.scrollWidth > body.clientWidth + 1 ||
      document.documentElement.scrollWidth > innerWidth,
    text: body.innerText,
    headTop: head.getBoundingClientRect().top,
  };
});
assert.equal(r.drawer, true, "right drawer kept");
assert.equal(r.title, "Thông tin Bag · 381746438");
assert.ok(r.close);
assert.deepEqual(r.titles, [
  "Thông tin sản phẩm",
  "Thông tin chung",
  "Nguyên vật liệu",
  "Thông tin kỹ thuật",
  "Lịch sử sản xuất",
  "Lịch sử cân",
  "Phát sinh",
]);
assert.equal(r.hidden, 0, "all sections visible by default");
assert.equal(
  r.controls,
  0,
  "no navigation / tabs / accordion / inputs — view only",
);
assert.equal(r.nav, 0, "old section buttons removed");
assert.ok(
  r.grow.every((g) => g === "0"),
  "sections not stretched",
);
assert.ok(
  r.titleFont.every(([f, w]) => f >= 14 && f <= 16 && Number(w) >= 600),
  "section title 14–16px semibold",
);
assert.equal(r.pad, "16px");
assert.equal(r.foot, "none");
assert.equal(r.hx, false);
assert.ok(r.scrolls, "content scrolls");
// Data from every former tab is present.
for (const t of [
  before.name,
  "R_481983-Y-W-16",
  "MO-2400321",
  "Hàm lượng",
  "Màu nguyên liệu",
  "Loại Bag",
  "381746438",
  "Gia công · B4",
  "3 chiếc",
  "12.5000 Lượng",
  "AU-18K-Y",
  "0.2500 Lượng",
  "Hướng dẫn mẫu",
  "Số mã đá",
  "BOM đá / chiếc",
  "IN / ON",
  "OFF / OUT",
  "Gia công",
  "Tạm dừng / Pending",
  "Bắt đầu gia công · ON",
  "12.4100 Lượng",
  "Nhập tay có lý do",
  "Cân bảo trì",
  "Dữ liệu cân MC",
  "Cân mô phỏng",
  "YC-902 · Báo phát sinh",
  "Nứt chấu",
])
  assert.ok(r.text.includes(t), "missing " + t);
await page.screenshot({ path: `${shots}/sevago-bag-info.png` });
// Sticky header while scrolling.
await page
  .locator("#dialog .dialog-body")
  .evaluate((e) => (e.scrollTop = e.scrollHeight));
assert.equal(
  await page
    .locator("#dialog .dialog-head")
    .evaluate((h) => h.getBoundingClientRect().top),
  r.headTop,
  "sticky header",
);
await page.screenshot({ path: `${shots}/sevago-bag-info-bottom.png` });
// Viewing changes nothing.
await page.locator("#dialog .dialog-head [data-action=close]").click();
const after = (await S()).bags.find((b) => b.id === "381746438");
assert.deepEqual(
  [after.state, after.runSince, after.runMs, after.events.length],
  [before.state, before.runSince, before.runMs, before.events.length],
  "read only: state / timer / history unchanged",
);
// Short Bag without data: compact one-line notes, no large empty state.
await page.locator("[data-action=back]").first().click();
await openRow(page, "381746440");
await page.locator("[data-action=info]").first().click();
await page.waitForTimeout(300);
const empty = await page.evaluate(() =>
  [...document.querySelectorAll("#dialog .info-none")].map((n) =>
    Math.round(n.getBoundingClientRect().height),
  ),
);
assert.ok(
  empty.length >= 2 && empty.every((h) => h <= 40),
  "no large empty state " + empty,
);
assert.deepEqual(errors, []);
console.log(
  `PASS bag info ${engine}: right drawer, sticky head (Bag + close), 7 always-visible sections in order, no nav buttons / tabs / accordion / inputs, single scroll, 16px padding, 15px semibold titles, no stretched sections, every former tab's data, read only (state/timer unchanged), compact empty notes; no console errors.`,
);
await browser.close();
