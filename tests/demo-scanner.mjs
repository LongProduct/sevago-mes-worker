// Demo Mode · multiple Bag scanner simulation in the Scan popup / Receiving
// Interface. Every button = one physical scan through the Scanner Handler.
// 1024×600 · Chromium + Firefox.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { systemLogin } from "./helpers.mjs";
const pw = loadPlaywright(),
  engine = process.env.BROWSER || "chromium";
const browser = await pw[engine].launch({
  headless: true,
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
});
const url = process.env.APP_URL || "http://127.0.0.1:4173/";
const shots = process.env.SHOT_DIR || "";
const key = "sevago-mes-worker-demo-v3";
const page = await browser.newPage({
  viewport: { width: 1024, height: 600 },
  ...(engine === "chromium" ? { hasTouch: true } : {}),
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const S = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const bagOf = async (id) => (await S()).bags.find((b) => b.id === id);
const receiving = () =>
  page.locator("#dialog[data-drawer=batch-in][open]").count();
const count = () => page.locator("#dialog [data-scan-count]").innerText();
const notice = () => page.locator("#dialog .rc-notice").innerText();
const grid = () =>
  page
    .locator(".scanner-demo-panel .demo-bag")
    .evaluateAll((x) =>
      x.map((b) => [b.dataset.code, b.getAttribute("aria-pressed")]),
    );
const demoBag = (id) => page.locator(`.scanner-demo-panel .demo-bag[data-code="${id}"]`);
const demoCase = (label) =>
  page.locator(".scanner-demo-panel .demo-scan-cases [data-action=scan-demo]", {
    hasText: label,
  });
const fits = () =>
  page.evaluate(() => {
    const b = document.querySelector("#dialog .dialog-body"),
      d = document.querySelector("#dialog").getBoundingClientRect(),
      de = document.documentElement;
    return {
      body: b.scrollHeight - b.clientHeight,
      inside: d.top >= 0 && d.bottom <= innerHeight,
      page: de.scrollWidth > innerWidth || de.scrollHeight > innerHeight,
      small: Math.min(
        ...[...document.querySelectorAll(".scanner-demo-panel .demo-scan .btn")].map(
          (e) => e.getBoundingClientRect().height,
        ),
      ),
    };
  });
async function patch(src, arg) {
  await page.evaluate(
    ([key, src, arg]) => {
      const s = JSON.parse(localStorage.getItem(key));
      new Function("s", "arg", src)(s, arg);
      localStorage.setItem(key, JSON.stringify(s));
    },
    [key, src, arg],
  );
  await page.reload();
  await page.locator("#bag-rows").waitFor();
}
const toList = async () => {
  if (await page.locator(".topbar-execution").count())
    await page.locator("[data-action=back]").first().click();
  await page.locator("#bag-rows").waitFor();
  if (await page.locator("[data-action=clear-search]").isVisible())
    await page.locator("[data-action=clear-search]").click();
};

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page);
await page.locator("[name=employee]").fill("06312");
await page.locator(".login-submit").click();
await page.locator("#bag-rows").waitFor();
await patch(`s.settings.maxReceivedBags = 30;`);
const waitingIds = async () =>
  (await S()).bags
    .filter((b) => b.ownerId === "06312" && b.wc === "B4" && b.state === "in")
    .map((b) => b.id);
const inBefore = Number(
  await page.locator("[data-filter=in] .tab-count").innerText(),
);

/* ---------- 1 · Grid from the current Mock Data (worker + Chưa IN) ---------- */
await page.locator(".topbar [data-action=scan-arm]").click();
await page.waitForTimeout(200);
let g = await grid();
const waiting = await waitingIds();
assert.ok(g.length >= 6 && g.length <= 10, "6–10 Bag buttons: " + g.length);
assert.deepEqual(
  g.map(([id]) => id),
  waiting.slice(0, g.length),
  "worker's Bags Đã điều phối – Chưa IN, in list order",
);
assert.ok(
  g.every(([, p]) => p === "false"),
  "nothing scanned yet",
);
for (const label of [
  "Bag công nhân khác",
  "Bag sai công đoạn",
  "Mã không tồn tại",
  "Quét lại Bag đã IN",
])
  assert.equal(await demoCase(label).count(), 1, label);
assert.equal(
  await page.locator(".scanner-demo-panel [data-action=scan-demo-all]").count(),
  1,
);
let f = await fits();
assert.ok(f.inside && !f.page && f.body === 0, "scan popup fits 1024×600");
assert.ok(f.small >= 44, "touch targets ≥ 44px");
if (shots) await page.screenshot({ path: `${shots}/demo-scan-popup.png` });

/* ---------- 2 · One click = one scan → Receiving Interface ---------- */
const [a, b, c, d, e2] = g.map(([id]) => id);
await demoBag(a).click();
await page.waitForTimeout(250);
assert.equal(await receiving(), 1, "first scan opens the IN list");
assert.equal(await count(), "1");
assert.equal(await demoBag(a).getAttribute("aria-pressed"), "true");
assert.match(await demoBag(a).innerText(), /Đã quét/);
assert.equal((await bagOf(a)).state, "in", "no auto IN");
assert.equal(
  await page.locator(".topbar-execution").count(),
  0,
  "no Bag Detail",
);
for (const id of [b, c, d, e2]) {
  await demoBag(id).click();
  await page.waitForTimeout(200);
}
assert.equal(await count(), "5", "continuous: 5 Bags");
assert.match(
  await page.locator("#confirm-batch-in").innerText(),
  /Xác nhận IN \(5 Bag\)/,
);
assert.equal(await page.locator(".bi-table tbody tr").count(), 5);

/* ---------- 3 · Exception cases (all inline, nothing added) ---------- */
await demoBag(c).click();
await page.waitForTimeout(200);
assert.match(await notice(), /quét trùng/, "click a scanned Bag again");
await demoCase("Quét trùng Bag").click();
await page.waitForTimeout(200);
assert.match(await notice(), /quét trùng/);
await demoCase("Quét lại Bag đã IN").click();
await page.waitForTimeout(200);
assert.match(await notice(), /Hoàn tất hoặc hủy danh sách tiếp nhận/);
await demoCase("Bag công nhân khác").click();
await page.waitForTimeout(200);
assert.match(await notice(), /công nhân khác/);
await demoCase("Bag sai công đoạn").click();
await page.waitForTimeout(200);
assert.match(await notice(), /công đoạn/);
await demoCase("Mã không tồn tại").click();
await page.waitForTimeout(200);
assert.match(await notice(), /Không tìm thấy/);
assert.equal(await count(), "5", "errors never add a Bag");
f = await fits();
assert.ok(f.inside && !f.page && f.body === 0, "IN list + error fits");
if (shots) await page.screenshot({ path: `${shots}/demo-scan-errors.png` });

/* ---------- 4 · Remove → button back to Chờ nhận ---------- */
await page.locator(`#dialog [data-action=bi-remove][data-id="${e2}"]`).click();
await page.waitForTimeout(200);
assert.equal(await count(), "4");
assert.equal(await demoBag(e2).getAttribute("aria-pressed"), "false");

/* ---------- 5 · Quét tất cả Bag mẫu goes through validation ---------- */
// One grid Bag is revoked by MES: the bulk scan must reject it like a scan.
const revoked = g.at(-1)[0];
await page.locator("#dialog [data-action=bi-close]").first().click();
await patch(
  `Object.assign(s.bags.find((b) => b.id === arg), { assignmentRevoked: true });`,
  revoked,
);
await page.locator(".topbar [data-action=scan-arm]").click();
await page.waitForTimeout(200);
g = await grid();
assert.ok(
  g.some(([id]) => id === revoked),
  "revoked Bag still listed (MES data)",
);
const before = ((await S()).auditLog || []).length;
await page.locator(".scanner-demo-panel [data-action=scan-demo-all]").click();
await page.waitForTimeout(g.length * 200 + 800);
assert.equal(await receiving(), 1);
assert.equal(await count(), String(g.length - 1), "all except the revoked Bag");
assert.match(await notice(), /thu hồi điều phối/);
assert.equal(await demoBag(revoked).getAttribute("aria-pressed"), "false");
const audit = ((await S()).auditLog || []).slice(before);
assert.equal(
  audit.filter((x) => x.type === "scan-verified" && x.mode === "smart").length,
  g.length - 1,
  "one verified scan per Bag",
);
assert.ok(
  audit.some((x) => x.type === "scan-rejected" && x.kind === "revoked"),
);
assert.match(
  await page.locator(".scanner-demo-panel [data-action=scan-demo-all]").innerText(),
  /\(1\)/, // only the rejected (revoked) Bag is left
);
f = await fits();
assert.ok(f.inside && !f.page && f.body === 0, "10-Bag list fits");
if (shots) await page.screenshot({ path: `${shots}/demo-scan-all.png` });
const scannedIds = g.map(([id]) => id).filter((id) => id !== revoked);
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(scannedIds.length * 220 + 800);
assert.equal(await receiving(), 0);
for (const id of scannedIds)
  assert.equal((await bagOf(id)).state, "ready", "IN → Chờ làm, never ON");
assert.equal(
  Number(await page.locator("[data-filter=in] .tab-count").innerText()),
  inBefore - scannedIds.length,
  "Status Counter updated",
);

/* ---------- 6 · Grid refreshes; rescan of an IN'd Bag opens Detail ---------- */
await page.locator(".topbar [data-action=scan-arm]").click();
await page.waitForTimeout(200);
g = await grid();
assert.ok(
  g.every(([id]) => !scannedIds.includes(id)),
  "IN'd Bags leave the grid",
);
const rescan = await demoCase("Quét lại Bag đã IN").getAttribute("data-code");
assert.equal((await bagOf(rescan)).state, "ready");
await demoCase("Quét lại Bag đã IN").click();
await page.waitForTimeout(300);
assert.equal(
  await page.locator(".topbar h1").first().innerText(),
  "Bag " + rescan,
);
assert.equal(await receiving(), 0, "no IN modal for an IN'd Bag");
await toList();

/* ---------- 7 · Quick Receive while another Bag is ON ---------- */
const active = scannedIds[0];
await patch(
  `const now = Date.now(), b = s.bags.find((b) => b.id === arg);
  Object.assign(b, { state: "on", startedAt: now - 600000, runSince: now - 600000, runMs: 0 });
  s.activeExecutionBagId = arg;`,
  active,
);
await page.locator(`.bag-task[data-id="${active}"]`).click();
await page.locator(".topbar-execution").waitFor();
const a0 = await bagOf(active);
await page.locator(".topbar-execution [data-action=scan]").click();
await page.waitForTimeout(200);
g = await grid();
const [q1, q2] = g.map(([id]) => id).filter((id) => id !== revoked);
await demoBag(q1).click();
await page.waitForTimeout(250);
await demoBag(q2).click();
await page.waitForTimeout(250);
assert.equal(await count(), "2");
assert.equal(
  await page.locator(".topbar h1").first().innerText(),
  "Bag " + active,
  "Bag A stays behind",
);
if (shots) await page.screenshot({ path: `${shots}/demo-scan-quick.png` });
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(900);
assert.equal(await receiving(), 0);
assert.equal(
  await page.locator(".topbar h1").first().innerText(),
  "Bag " + active,
);
let s = await S();
const a1 = s.bags.find((x) => x.id === active);
assert.equal(s.activeExecutionBagId, active, "Active Bag kept");
assert.equal(a1.state, "on");
assert.equal(a1.runSince, a0.runSince, "timer not reset");
for (const id of [q1, q2]) assert.equal((await bagOf(id)).state, "ready");
await toList();

/* ---------- 8 · Production (no Demo Mode): no simulation ---------- */
await patch(`s.settings.demoMode = false;`);
await page.locator(".topbar [data-action=scan-arm]").click();
await page.waitForTimeout(200);
assert.equal(await page.locator("#dialog .demo-scan").count(), 0);
assert.equal(await page.locator("#dialog [data-action=scan-demo]").count(), 0);
assert.equal(
  await page.locator(".scanner-demo-panel [data-action=scan-demo-all]").count(),
  0,
);
await page.locator("#dialog [data-action=scan-cancel]").first().click();
await patch(`s.settings.demoMode = true; s.settings.device.demo = false;`);
await page.locator(".topbar [data-action=scan-arm]").click();
await page.waitForTimeout(200);
assert.equal(
  await page.locator("#dialog .demo-scan").count(),
  0,
  "non-demo station",
);

assert.deepEqual(errors, [], "no console errors");
await browser.close();
console.log(
  `PASS Demo scanner (${engine}): grid of ${scannedIds.length + 1} Mock Data Bags (worker · Chưa IN), click = scan via Scanner Handler → IN list kept open, Đã quét state, no auto IN / Detail, duplicate / rescan IN'd / other worker / wrong WC / not found inline, remove, Quét tất cả validated (revoked rejected, one audit per scan), confirm → Chờ làm + counters, grid refresh, rescan IN'd → Detail, Quick Receive keeps Bag A + timer, hidden outside Demo Mode, fits 1024×600.`,
);
