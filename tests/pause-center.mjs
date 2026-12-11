// Adaptive Pause Action Center (center modal) at 1024 × 600.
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
const bag = async () => (await S()).bags.find((b) => b.id === "381746438");
const A = async (a) => {
  await page.locator(`[data-action="${a}"]`).first().click();
  await page.waitForTimeout(120);
};
async function onBag() {
  await page.evaluate((key) => {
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
      state: "on",
      receivedQty: b.qty,
      receivedAt: Date.now() - 600000,
      startedAt: Date.now() - 300000,
      runMs: 0,
      runSince: Date.now() - 3000,
      pauseSince: null,
    });
    delete b.blockingRequest;
    delete b.pauseSession;
    s.activeExecutionBagId = b.id;
    s.currentId = b.id;
    localStorage.setItem(key, JSON.stringify(s));
  }, key);
  await page.reload();
  await openRow(page, "381746438");
}
// Replace the configured reasons at runtime (config change, no reload needed).
const configure = (n, extra = {}) =>
  page.evaluate(
    ({ n, extra }) => {
      const cats = [
        "Nghỉ & chờ",
        "Nguyên vật liệu",
        "Kiểm tra & cân",
        "Sự cố & phát sinh",
        "Khác",
      ];
      Sevago.Mock.pauseReasons.splice(
        0,
        Infinity,
        ...Array.from({ length: n }, (_, i) => ({
          code: "R" + (i + 1),
          name: "Lý do " + (i + 1),
          category: cats[i % cats.length],
          icon: "clock",
          order: i,
          sites: "*",
          productionUnits: "*",
          workcenters: "*",
          states: ["on"],
          actionType: "reason-only",
          form: null,
          requiredNote: false,
          requiredEvidence: false,
          resumeCondition: "manual",
          frequent: i < 2,
          active: true,
          permission: null,
          ...extra,
        })),
      );
    },
    { n, extra },
  );
const modal = () =>
  page.evaluate(() => {
    const d = document.querySelector("#dialog"),
      r = d.getBoundingClientRect(),
      body = d.querySelector(".dialog-body"),
      opts = [...d.querySelectorAll(".pause-option")].filter((o) => !o.hidden);
    const grid = d.querySelector(".pause-grid");
    const cols = grid
      ? getComputedStyle(grid).gridTemplateColumns.split(" ").length
      : 0;
    return {
      size: d.dataset.size,
      drawer: d.classList.contains("execution-drawer"),
      w: Math.round(r.width),
      h: Math.round(r.height),
      centered: Math.abs(r.left + r.width / 2 - innerWidth / 2) < 2,
      cols,
      count: opts.length,
      minH: Math.min(...opts.map((o) => o.getBoundingClientRect().height)),
      groups: d.querySelectorAll(".pause-group").length,
      search: !!d.querySelector("[name=pauseSearch]"),
      filters: d.querySelectorAll("[data-action=pause-filter]").length,
      bodyScrolls: getComputedStyle(body).overflowY === "auto",
      footVisible:
        d.querySelector(".dialog-foot").getBoundingClientRect().bottom <=
        innerHeight + 0.5,
      headFixed:
        d.querySelector(".dialog-head").getBoundingClientRect().top >= r.top,
      contextCard: d.querySelectorAll(".dialog-context").length,
      sub: d.querySelector(".dialog-sub")?.innerText,
      confirm: d.querySelector("#confirm-pause")?.innerText,
      disabled: d.querySelector("#confirm-pause")?.disabled,
      hx:
        document.documentElement.scrollWidth > innerWidth ||
        body.scrollWidth > body.clientWidth + 1,
    };
  });

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page);
await page.locator("[name=employee]").fill("06312");
await page.locator("button[type=submit]").click();
await page.locator("#bag-rows").waitFor();
await onBag();

/* Default demo configuration: centre modal, not a drawer; drawers elsewhere unchanged. */
await A("pause");
let m = await modal();
assert.equal(m.drawer, false, "centre modal");
assert.ok(m.centered);
assert.equal(m.contextCard, 0, "no redundant Bag card");
assert.match(m.sub, /Bag 381746438 · Gia công · B4/);
assert.equal(m.disabled, true, "confirm disabled until selected");
assert.equal(m.confirm, "Xác nhận PAUSE");
// Frequent reasons first (admin order), not usage history.
const order = await page
  .locator(".pause-option")
  .evaluateAll((o) => o.slice(0, 3).map((x) => x.dataset.value));
assert.deepEqual(order, ["break", "waiting-material", "weigh"]);
await page.screenshot({ path: `${shots}/sevago-pause-default.png` });
// Footer label follows the selection; nothing is confirmed on tap.
await page.locator('.pause-option[data-value="weigh"]').click();
assert.equal((await modal()).confirm, "Dừng & Cân Bag");
assert.equal((await bag()).state, "on", "no confirm on tap");
await page.locator('.pause-option[data-value="return"]').click();
assert.equal((await modal()).confirm, "Dừng & Đổi trả");
await page.locator('.pause-option[data-value="material"]').click();
assert.equal((await modal()).confirm, "Dừng & Cấp NVL");
assert.equal(
  await page.locator('.pause-option[aria-pressed="true"]').count(),
  1,
  "single selection",
);
// Required note.
await page.locator('.pause-option[data-value="other"]').click();
assert.equal(await page.locator(".pause-extra").isVisible(), true);
assert.equal((await modal()).disabled, true);
await page.locator("#dialog [name=note]").fill("Đi lấy dụng cụ");
if (await page.locator("#virtual-keyboard [data-key=hide]").isVisible())
  await page.locator("#virtual-keyboard [data-key=hide]").click();
assert.equal((await modal()).disabled, false);
// Cancel before confirming keeps ON.
await A("close");
assert.equal((await bag()).state, "on");
// Drawer still used for Bag info / guide / Quick Receive.
await A("info");
assert.equal(await page.locator("#dialog.execution-drawer").count(), 1);
await A("close");

/* API failure: modal stays, ON kept, confirm re-enabled; then success + business form. */
await A("pause");
await page.locator('.pause-option[data-value="weigh"]').click();
await page.evaluate(() => Sevago.Services.api.failNext());
await page.locator("#confirm-pause").click();
await page.waitForTimeout(400);
assert.equal((await bag()).state, "on", "failed PAUSE keeps ON");
assert.equal(
  await page.locator("#confirm-pause").isEnabled(),
  true,
  "retry possible",
);
const confirm = page.locator("#confirm-pause");
await confirm.click();
await confirm.click({ force: true }).catch(() => {});
await page.waitForTimeout(500);
let b = await bag();
assert.equal(b.state, "pause");
assert.equal(
  b.events.filter((e) => /^Tạm dừng ·/.test(e.text)).length,
  1,
  "no duplicate PAUSE",
);
assert.ok(
  await page.locator("#dialog [name=weightType]").count(),
  "existing Cân Bag form opened",
);
// Cancel the business form → still PAUSE, never auto-resume.
await A("close");
assert.equal((await bag()).state, "pause");

/* Adaptive layouts by configured count. */
const cases = [
  [1, "small", 2],
  [4, "small", 2],
  [8, "medium", 4],
  [12, "grouped", 4],
  [24, "large", 4],
  [50, "large", 4],
];
for (const [n, size, cols] of cases) {
  await onBag();
  await configure(n);
  await A("pause");
  m = await modal();
  assert.equal(m.size, size, n + " size");
  assert.equal(m.count, n, n + " count");
  assert.equal(m.cols, cols, `${n} grid columns`);
  assert.ok(m.minH >= 56, n + " touch target " + m.minH);
  assert.ok(m.h <= 540 + 1, n + " max 90dvh");
  assert.ok(
    m.footVisible && m.headFixed && m.bodyScrolls,
    n + " fixed head/foot",
  );
  assert.equal(m.hx, false, n + " no horizontal scroll");
  if (size === "grouped") assert.ok(m.groups >= 3, "grouped by category");
  if (size === "large")
    assert.ok(m.search && m.filters >= 3, "search + category filter");
  await page.screenshot({ path: `${shots}/sevago-pause-${n}.png` });
  if (n === 50) {
    // Filter + search.
    await page
      .locator('[data-action=pause-filter][data-category="Khác"]')
      .click();
    assert.equal((await modal()).count, 10);
    await page.locator('[data-action=pause-filter][data-category=""]').click();
    await page.locator("#dialog [name=pauseSearch]").fill("lý do 4");
    assert.deepEqual(
      (
        await page
          .locator(".pause-option:not([hidden])")
          .evaluateAll((o) => o.map((x) => x.dataset.value))
      ).sort(),
      [
        "R4",
        "R40",
        "R41",
        "R42",
        "R43",
        "R44",
        "R45",
        "R46",
        "R47",
        "R48",
        "R49",
      ],
    );
    if (await page.locator("#virtual-keyboard [data-key=hide]").isVisible())
      await page.locator("#virtual-keyboard [data-key=hide]").click();
    // Selection survives filtering; confirm reason-only.
    await page.locator('.pause-option[data-value="R45"]').click();
    await page.locator("#dialog [name=pauseSearch]").fill("");
    await page.locator("#confirm-pause").click();
    await page.waitForTimeout(400);
    assert.match((await bag()).reason, /^Lý do 45/);
    assert.equal(
      await page.locator("#dialog[open]").count(),
      0,
      "reason-only closes",
    );
  } else await A("close");
}

/* Long names, workcenter-specific sets, evidence, inactive, none applicable. */
await onBag();
await configure(4, {});
await page.evaluate(() => {
  const r = Sevago.Mock.pauseReasons;
  r[0].name =
    "Chờ xác nhận thông số kỹ thuật từ bộ phận kỹ thuật và quản lý chất lượng trước khi tiếp tục gia công";
  r[1].workcenters = ["B5"]; // other workcenter's set
  r[2].active = false;
  r[3].requiredEvidence = true;
});
await A("pause");
m = await modal();
assert.equal(m.count, 2, "B5-only and inactive reasons hidden");
assert.equal(m.hx, false, "long names wrap");
await page.locator('.pause-option[data-value="R4"]').click();
assert.equal(await page.locator(".pause-evidence").isVisible(), true);
assert.equal((await modal()).disabled, true);
await page.locator("#dialog [name=evidence]").fill("BB-0912");
if (await page.locator("#virtual-keyboard [data-key=hide]").isVisible())
  await page.locator("#virtual-keyboard [data-key=hide]").click();
assert.equal((await modal()).disabled, false);
await page.screenshot({ path: `${shots}/sevago-pause-long.png` });
await A("close");
await onBag();
await configure(3, { workcenters: ["B5"] });
await A("pause");
assert.match(await page.locator(".pause-empty").innerText(), /Không có lý do/);
assert.equal((await modal()).disabled, true);
await A("close");

/* Resume condition from configuration. */
await onBag();
await configure(1, {
  code: "W",
  form: "weigh",
  actionType: "reason-with-action",
  states: ["on", "pause"],
  resumeCondition: "task-completed",
  confirmLabel: "Dừng & Cân Bag",
});
await A("pause");
await page.locator('.pause-option[data-value="W"]').click();
await page.locator("#confirm-pause").click();
await page.waitForTimeout(500);
await A("close");
await A("resume");
await page.waitForTimeout(300);
assert.equal(
  (await bag()).state,
  "pause",
  "resume blocked until task completed (config)",
);
assert.match(await page.locator(".page-error").innerText(), /Hoàn tất/);

assert.deepEqual(errors, []);
console.log(
  `PASS pause centre ${engine}: centre modal (drawers kept elsewhere), Bag + operation subtitle only, frequent-first admin order, single selection, footer label by action, no confirm on tap, note/evidence required, cancel keeps ON, API failure keeps ON + retry, no duplicate PAUSE, business form after PAUSE, cancel form keeps PAUSE; layouts 1/4 → 2 cols, 8 → 4 cols, 12 → grouped, 24/50 → large + search + filter, ≥56px targets, ≤90dvh, fixed head/foot, no horizontal scroll; long names, workcenter sets, inactive, empty, config resume condition; no console errors.`,
);
await browser.close();
