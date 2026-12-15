// Smart Barcode Recognition & Bag Receiving: one scanner, the Bag state
// decides (Bag chưa IN → Receiving Interface; Bag đã IN → Execution Detail).
// 1024×600 · Chromium + Firefox.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { hidScan, systemLogin } from "./helpers.mjs";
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
const A = async (a, extra = "") => {
  await page.locator(`[data-action="${a}"]${extra}`).first().click();
  await page.waitForTimeout(150);
};
const receiving = () =>
  page.locator("#dialog[data-drawer=batch-in][open]").count();
const count = () => page.locator("#dialog [data-scan-count]").innerText();
const notice = () => page.locator("#dialog .rc-notice").innerText();
const title = () => page.locator(".topbar h1").first().innerText();
const cancelReceive = () =>
  page.locator("#dialog [data-action=bi-close]").first().click();
const toList = async () => {
  if (await page.locator(".topbar-execution").count()) await A("back");
  await page.locator("#bag-rows").waitFor();
  if (await page.locator("[data-action=clear-search]").isVisible())
    await A("clear-search");
};
const noScroll = () =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth <= innerWidth &&
      document.documentElement.scrollHeight <= innerHeight,
  );
async function patch(fn, arg) {
  await page.evaluate(
    ([key, src, arg]) => {
      const s = JSON.parse(localStorage.getItem(key));
      new Function("s", "arg", src)(s, arg);
      localStorage.setItem(key, JSON.stringify(s));
    },
    [key, fn, arg],
  );
  await page.reload();
  await page.locator("#bag-rows").waitFor();
}

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page);
await page.locator("[name=employee]").fill("06312");
await page.locator(".login-submit").click();
await page.locator("#bag-rows").waitFor();
// Bags chưa IN of this worker / station, in list order.
const fresh = (await S()).bags
  .filter(
    (b) =>
      b.state === "in" &&
      b.ownerId === "06312" &&
      b.wc === "B4" &&
      b.valid &&
      !b.activeWorkerId,
  )
  .map((b) => b.id);
assert.ok(fresh.length >= 14, "enough Bags chưa IN: " + fresh.length);
const [n1, n2, n3, ...rest] = fresh;
const all = (await S()).bags;
const otherWorker = all.find((b) => b.ownerId !== "06312" && b.wc === "B4")?.id,
  otherWc = all.find((b) => b.ownerId === "06312" && b.wc !== "B4")?.id;
assert.ok(otherWorker, "fixture: Bag of another worker");

/* ---------- 1 · No mode choice, no extra scan / Nhận Bag buttons ---------- */
assert.equal(
  await page.locator("#bag-rows [data-action=receive], .list-receive").count(),
  0,
  "no standalone Nhận Bag button on the list",
);
await A("scan-arm");
assert.equal(
  await page.locator("#dialog [data-action=scan-mode]").count(),
  0,
  "no scan mode selection",
);
await A("scan-cancel");

/* ---------- 2 · Bag chưa IN → Receiving Interface, continuous scan ---------- */
await hidScan(page, n1);
assert.equal(await receiving(), 1, "new Bag opens receiving");
assert.equal(await count(), "1");
assert.equal((await bagOf(n1)).state, "in", "no auto IN on scan");
await hidScan(page, n2);
await hidScan(page, n3);
assert.equal(await count(), "3", "continuous scan adds Bags");
assert.equal(await page.locator(".bi-table tbody tr").count(), 3);
// Duplicate scan: shown inline, not added.
await page.waitForTimeout(1300);
await hidScan(page, n2);
assert.match(await notice(), /quét trùng/);
assert.equal(await count(), "3");
// Invalid codes stay out of the list.
await hidScan(page, otherWorker);
assert.match(await notice(), /công nhân khác/, "other worker");
if (otherWc) {
  await hidScan(page, otherWc);
  assert.match(await notice(), /công đoạn/, "out of scope");
}
await hidScan(page, "999999999");
assert.match(await notice(), /Không tìm thấy/, "not found");
assert.equal(await count(), "3");
// Sticky footer button with the count; fits 1024×600.
assert.match(
  await page.locator("#confirm-batch-in").innerText(),
  /Xác nhận IN \(3 Bag\)/,
);
assert.ok(await page.locator("#confirm-batch-in").isVisible());
assert.ok(await noScroll(), "fits 1024×600");
if (shots) await page.screenshot({ path: `${shots}/smart-scan-receive.png` });
// Remove a Bag; it is not IN'd (receive only what was scanned).
await A("bi-remove", `[data-id="${n3}"]`);
assert.equal(await count(), "2");
assert.match(
  await page.locator("#confirm-batch-in").innerText(),
  /Xác nhận IN \(2 Bag\)/,
);
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(900);
assert.equal(await receiving(), 0, "closes after IN");
for (const id of [n1, n2]) {
  const b = await bagOf(id);
  assert.equal(b.state, "ready", "IN → Chờ làm, never ON");
  assert.equal(b.runSince ?? null, null, "no timer");
}
assert.equal((await bagOf(n3)).state, "in", "removed Bag untouched");
assert.ok(
  (await S()).bags.every((b) => b.state !== "received"),
  "no 'Đã nhận – Chưa IN' state",
);

/* ---------- 3 · Bag đã IN → Execution Detail without the IN modal ---------- */
await hidScan(page, n1);
assert.equal(await title(), "Bag " + n1);
assert.equal(await receiving(), 0, "no IN modal for an IN'd Bag");
assert.equal(await page.locator("#dialog[open]").count(), 0);
await toList();

/* ---------- 4 · Bag đã IN while a receiving list is pending → blocked ---------- */
await hidScan(page, n3);
assert.equal(await receiving(), 1);
await hidScan(page, n1);
assert.match(await notice(), /Hoàn tất hoặc hủy danh sách tiếp nhận \(1 Bag\)/);
assert.equal(await receiving(), 1, "stays on the receiving list");
await cancelReceive();
assert.equal((await bagOf(n3)).state, "in", "cancel never IN");
// After cancelling, the same scan opens the Bag.
await page.waitForTimeout(1300);
await hidScan(page, n1);
assert.equal(await title(), "Bag " + n1);
await toList();

/* ---------- 5 · Routing by state: ON / PAUSE / PENDING / OFF / OUT ---------- */
const [xOn, xPause, xPending, xOff, xOut] = rest;
await patch(
  `const now = Date.now(), set = (id, o) => Object.assign(s.bags.find((b) => b.id === id), { receivedAt: now - 1800000, startedAt: now - 1200000, ...o });
  set(arg[0], { state: "on", runSince: now - 600000, runMs: 0 });
  set(arg[1], { state: "pause", runSince: null, runMs: 300000, pauseSince: now - 60000, reason: "Chờ vật tư" });
  set(arg[2], { state: "pending", beforePending: "ready", runSince: null, runMs: 0, pauseSince: now - 60000, reason: "Chờ QC" });
  set(arg[3], { state: "off", runSince: null, runMs: 600000, offAt: now - 60000, good: 1, ng: 0 });
  set(arg[4], { state: "out", runSince: null, runMs: 600000, offAt: now - 120000, outAt: now - 60000, good: 1, ng: 0 });
  s.activeExecutionBagId = arg[0];
  s.settings.maxReceivedBags = 30; // demo cap (its own rule is covered by list-batch-off)`,
  [xOn, xPause, xPending, xOff, xOut],
);
for (const [id, label] of [
  [xOn, "ON"],
  [xPause, "PAUSE"],
  [xPending, "PENDING"],
  [xOff, "OFF"],
  [xOut, "OUT"],
]) {
  const before = await bagOf(id);
  await hidScan(page, id);
  assert.equal(await title(), "Bag " + id, label + " opens Execution Detail");
  assert.equal(await receiving(), 0, label + " no IN modal");
  const after = await bagOf(id);
  assert.equal(after.state, before.state, label + " state unchanged");
  if (label === "OUT")
    assert.deepEqual(
      (
        await page
          .locator(".execution-action-bar button:not([disabled])")
          .evaluateAll((x) => x.map((b) => b.dataset.action))
      ).sort(),
      ["back", "info"],
      "OUT is read-only (history / back only)",
    );
  await toList();
  await page.waitForTimeout(1300);
}

/* ---------- 6 · Quick Receive from Execution Detail (Bag A ON) ---------- */
const [q1, q2] = [rest[5], rest[6]];
await hidScan(page, xOn);
assert.equal(await title(), "Bag " + xOn);
const a0 = await bagOf(xOn);
await hidScan(page, q1);
assert.equal(await receiving(), 1, "Quick Receive opens over Bag A");
assert.equal(await title(), "Bag " + xOn, "Bag A stays behind");
await hidScan(page, q2);
assert.equal(await count(), "2");
if (shots) await page.screenshot({ path: `${shots}/smart-scan-quick.png` });
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(900);
assert.equal(await receiving(), 0);
assert.equal(await title(), "Bag " + xOn, "back on Bag A");
for (const id of [q1, q2]) assert.equal((await bagOf(id)).state, "ready");
let s = await S();
const a1 = s.bags.find((b) => b.id === xOn);
assert.equal(s.activeExecutionBagId, xOn, "Active Bag not overridden");
assert.equal(a1.state, "on", "no auto PAUSE / OFF / OUT");
assert.equal(a1.runSince, a0.runSince, "timer not reset");
assert.equal(a1.runMs, a0.runMs);
// Header "Quét mã Bag" leads to the same Smart Scan (no Quick Receive button).
assert.equal(await page.locator(".topbar [data-action=incoming]").count(), 0);
await A("scan");
assert.equal(
  await page.locator("#dialog[data-drawer=scan][open]").count(),
  1,
  "scan modal",
);
assert.equal(await page.locator("#dialog [data-action=scan-mode]").count(), 0);
await hidScan(page, rest[7]);
assert.equal(await receiving(), 1);
await cancelReceive();
assert.equal(await title(), "Bag " + xOn);
assert.equal((await bagOf(rest[7])).state, "in");
await toList();

/* ---------- 7 · Assignment revoked ---------- */
const rv = rest[8];
await patch(
  `Object.assign(s.bags.find((b) => b.id === arg), { assignmentRevoked: true });`,
  rv,
);
await hidScan(page, rv);
assert.equal(await receiving(), 0, "revoked Bag never opens receiving");
assert.match(await page.locator("body").innerText(), /thu hồi điều phối/);
if (await page.locator("#dialog[open]").count())
  await page.locator("#dialog").evaluate((d) => d.close());
assert.equal((await bagOf(rv)).state, "in");
s = await S();
assert.ok(
  s.auditLog.some((e) => e.type === "scan-rejected" && e.kind === "revoked"),
  "revoked scan audited",
);
await toList();

/* ---------- 8 · State change / revocation during confirmation; partial failure ---------- */
const [c1, c2, c3] = [rest[9], rest[10], rest[11]];
await page.waitForTimeout(1300);
for (const id of [c1, c2, c3]) await hidScan(page, id);
assert.equal(await count(), "3");
await page.evaluate(
  ([c1, c2, c3]) => {
    const api = Sevago.Services.api;
    // MES updates c1's handover data while its IN is in flight.
    api.changeDuring("in:" + c1, (s) => {
      const b = s.bags.find((x) => x.id === c1);
      b.receivingRevision = (b.receivingRevision ?? 0) + 1;
    });
    // c2 is re-dispatched (assignment revoked) during the confirmation.
    api.changeDuring("in:" + c2, (s) => {
      s.bags.find((x) => x.id === c2).assignmentRevoked = true;
    });
    // c3 goes through.
    void c3;
  },
  [c1, c2, c3],
);
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(1500);
assert.equal(await receiving(), 1, "partial failure keeps the list open");
assert.equal((await bagOf(c3)).state, "ready", "successful Bag IN");
assert.equal((await bagOf(c1)).state, "in", "changed Bag not IN");
assert.equal((await bagOf(c2)).state, "in", "revoked Bag not IN");
const text = await page.locator("#dialog").innerText();
assert.match(text, /đã thay đổi/, "state changed message");
assert.match(text, /thu hồi điều phối/, "revoked message");
assert.equal(
  await page.locator(".bi-table tbody tr[data-done=true]").count(),
  1,
  "done row kept, never IN'd twice",
);
await cancelReceive();
await toList();

/* ---------- 9 · MES offline ---------- */
await A("demo");
await A("toggle-online");
await page.waitForTimeout(1300);
await hidScan(page, c1);
assert.equal(await receiving(), 1);
assert.ok(await page.locator("#confirm-batch-in").isDisabled(), "offline");
assert.match(await page.locator("#dialog").innerText(), /kết nối/);
await cancelReceive();
assert.equal((await bagOf(c1)).state, "in");
await A("demo");
await A("toggle-online");

/* ---------- 10 · Normal search never bypasses barcode verification ---------- */
await toList();
await page.locator("#bag-search").fill(rest[12]);
await page.locator("#bag-search").press("Enter");
await page.waitForTimeout(300);
assert.equal(await receiving(), 0, "typed code never opens receiving");
assert.equal(
  await page.locator("#dialog[data-drawer=scan][open]").count(),
  1,
  "typed code asks for a physical scan",
);
await A("scan-cancel");
assert.equal((await bagOf(rest[12])).state, "in");
s = await S();
assert.ok(!s.scanVerifications?.[rest[12]], "typing is not a verification");

assert.deepEqual(errors, [], "no console errors");
await browser.close();
console.log(
  `PASS Smart Scan (${engine}): one scanner, no mode choice; Bag chưa IN → Receiving Interface (continuous scan, count, duplicate / other worker / scope / not found inline, remove, Xác nhận IN (n Bag), no auto IN / ON); Bag đã IN → Execution Detail without IN modal; pending list blocks opening; ON / PAUSE / PENDING / OFF / OUT routing (OUT read-only); Quick Receive keeps Bag A + timer; revoked assignment; state change + revocation during confirmation (partial failure); MES offline; typed search never verifies.`,
);
