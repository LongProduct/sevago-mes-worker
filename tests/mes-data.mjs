// Real MES reference identifiers across the existing UI and business contexts.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { systemLogin, hidScan, openIncomingList, openRow } from "./helpers.mjs";
const engine = process.env.BROWSER || "chromium";
const browser = await loadPlaywright()[engine].launch({
  headless: true,
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
});
const page = await browser.newPage({
  viewport: { width: 1024, height: 600 },
  ...(engine === "chromium" ? { hasTouch: true } : {}),
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const key = "sevago-mes-worker-demo-v3",
  url = process.env.APP_URL || "http://127.0.0.1:4173/";
const ids = [
  "K6F-F1821736-01935",
  "K6F-F1821736-01842",
  "K6F-F1821736-01787",
  "K6F-F1821736-01742",
  "K6F-F1821736-01707",
  "K6F-F1821736-01633",
  "K6F-F1821736-01530",
  "K6F-F1821736-01476",
  "K6F-F1821736-01335",
  "K6F-F1821736-01249",
  "K6F-F1821736-01208",
];
const S = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const b = async (id) => (await S()).bags.find((b) => b.id === id);
const A = async (a) => {
  await page.locator(`[data-action="${a}"]`).first().click();
  await page.waitForTimeout(250);
};
const close = async () => {
  if (await page.locator("#dialog[open]").count()) await A("close");
};
const submit = async () => {
  await page.locator("#dialog button[type=submit]").click();
  await page.waitForTimeout(350);
};
async function back() {
  await A("back");
  if (await page.locator("[data-action=clear-search]").isVisible())
    await A("clear-search");
}
async function assertLayout() {
  const x = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    sh: document.documentElement.scrollHeight,
    iw: innerWidth,
    ih: innerHeight,
    codes: [...document.querySelectorAll(".bag-code")].map((e) => ({
      w: e.clientWidth,
      sw: e.scrollWidth,
    })),
    h: [...document.querySelectorAll("#bag-rows tr[data-id]")].map(
      (e) => e.getBoundingClientRect().height,
    ),
  }));
  assert.ok(x.sw <= x.iw && x.sh <= x.ih, "viewport, no page scrolling");
  assert.ok(
    x.codes.every((c) => c.sw <= c.w),
    "all complete reference codes fit without truncation",
  );
  assert.ok(
    x.h.every((h) => h <= 64),
    "existing compact row height retained",
  );
}
await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page, "worker.demo", "123456", null); // retain fresh demo's Wax station
await page.locator("[name=employee]").fill("06312");
await page.locator(".login-form button[type=submit]").click();
await page.locator("#bag-rows").waitFor();
assert.deepEqual(
  await page
    .locator("#bag-rows tr[data-id]")
    .evaluateAll((x) => x.map((e) => e.dataset.id)),
  ids,
);
assert.deepEqual(
  await page
    .locator("#bag-rows .row-sub")
    .evaluateAll((x) =>
      x
        .filter((e) => e.closest("td") === e.closest("tr").children[0])
        .map((e) => e.innerText),
    ),
  ids.map(() => "Wax setting · K6-ITEM"),
);
assert.deepEqual(
  await page.locator("[role=tab] .tab-count").allTextContents(),
  ["11", "11", "0", "0", "0", "0"],
);
assert.match(await page.locator(".topbar .location").innerText(), /Sáp 1/);
assert.doesNotMatch(
  await page.locator(".topbar .location").innerText(),
  /M-1233|Line 01/,
);
assert.equal(
  (await S()).bags.filter(
    (b) => b.wc === "K6-1164031366-0002" && /^\d+$/.test(b.id),
  ).length,
  0,
);
assert.match(await page.locator(".topbar .location").innerText(), /WC-0006/);
await assertLayout();
await page.screenshot({ path: `/tmp/sevago-mes-data-${engine}.png` });
// Search filters without changing codes or performing IN.
await page.locator("#bag-search").fill("01842");
assert.equal(await page.locator("#bag-rows tr[data-id]").count(), 1);
assert.equal(
  await page.locator("#bag-rows tr").getAttribute("data-id"),
  ids[1],
);
await page.locator("#virtual-keyboard [data-key=hide]").click();
await A("clear-search");
await hidScan(page, ids[0]);
// Smart Scan already routes an unreceived Bag to receipt confirmation.
// Opening its row explicitly still verifies/opens the detail without IN.
await page.locator('#dialog[data-drawer="batch-in"][open]').waitFor();
assert.equal((await b(ids[0])).state, "in");
await A("bi-close");
await openRow(page, ids[0]);
await page.locator("main.exec-v6").waitFor();
assert.equal((await b(ids[0])).state, "in");
await A("info");
let text = await page.locator("#dialog").innerText();
for (const part of [
  ids[0],
  "HTJ_ORDER",
  "Wax setting",
  "WC-0006",
  "Xưởng Wax - Resin",
  "Sáp 1",
  "Đã điều phối",
])
  assert.ok(text.includes(part), part);
assert.doesNotMatch(text, /Nhẫn vàng|18K|M-1233|R_481/);
await close();
await A("receive");
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(350);
assert.equal((await b(ids[0])).state, "ready");
await A("start");
await submit();
assert.equal((await b(ids[0])).state, "on");
const original = await b(ids[0]);
// Quick Receive / Smart batch scan: same alphanumeric IDs, no fake totals.
await A("incoming");
await openIncomingList(page);
assert.match(await page.locator("#dialog").innerText(), new RegExp(ids[1]));
await close();
// Smart Scan: no mode choice; scans add to the Receiving Interface.
await A("incoming");
await hidScan(page, ids[1]);
await hidScan(page, ids[2]);
assert.equal(await page.locator("#dialog [data-scan-count]").innerText(), "2");
assert.match(await page.locator("#dialog").innerText(), /SL bàn giao\s+—/);
assert.doesNotMatch(
  await page.locator("#dialog").innerText(),
  /null|NaN|undefined/,
);
await page.locator("#confirm-batch-in").click();
await page.waitForTimeout(450);
for (const id of ids.slice(1, 3)) {
  assert.equal((await b(id)).state, "ready");
  assert.equal((await b(id)).startedAt, null);
}
const active = await b(ids[0]);
assert.equal(active.runSince, original.runSince);
assert.equal((await S()).activeExecutionBagId, ids[0]);
await close();
assert.match(await page.locator(".header-bag").innerText(), new RegExp(ids[0]));
// Cancelled / confirmed PAUSE, resume, reload: original identifier/timer retained.
await A("pause");
await page.locator(".pause-option[data-value=break]").click();
await page.locator("#confirm-pause").click();
await page.waitForTimeout(350);
assert.equal((await b(ids[0])).state, "pause");
await A("resume");
assert.equal((await b(ids[0])).state, "on");
const running = await b(ids[0]);
await page.reload();
await page.locator("#bag-rows").waitFor();
await hidScan(page, ids[0]);
assert.equal((await b(ids[0])).runSince, running.runSince);
// Reject IN retains exact Bag link in the existing request lifecycle.
await A("incoming");
await hidScan(page, ids[3]);
await A("rj-open");
await page.locator("[data-action=rj-pick][data-value=RJ11]").click();
await page.locator("#confirm-reject-in").click();
await page.waitForTimeout(350);
assert.ok((await S()).requests.some((r) => r.bagId === ids[3]));
assert.equal((await S()).activeExecutionBagId, ids[0]);
await close();
// Existing OFF form → OUT configured without a scale; MC is required.
await A("finish");
await page
  .locator('[data-action=off-reason][data-value="Hoàn thành công đoạn"]')
  .click();
await page.locator("[name=offGood]").fill("1");
if (await page.locator("#virtual-keyboard [data-key=hide]").isVisible())
  await page.locator("#virtual-keyboard [data-key=hide]").click();
await A("off-next");
await A("off-next");
await submit();
assert.equal((await b(ids[0])).state, "off");
await A("handoff");
await hidScan(page, "MC-021");
await page.locator("#confirm-out").click();
await page.locator("#bag-rows").waitFor();
assert.equal((await b(ids[0])).state, "out");
assert.equal((await b(ids[0])).originalMesStatus, "Đã điều phối");
await A("clear-search");
assert.deepEqual(
  await page.locator("[role=tab] .tab-count").allTextContents(),
  ["11", "8", "2", "0", "0", "1"],
);
// Completed Bag / history / MC context all read the same shared record identity.
await hidScan(page, ids[0]);
await A("info");
assert.match(await page.locator("#dialog").innerText(), new RegExp(ids[0]));
await close();
await back();
// Scanner fallback keyboard accepts the entire alphanumeric/hyphen code.
await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key));
  s.devices.scanner = "disconnected";
  localStorage.setItem(key, JSON.stringify(s));
}, key);
await page.reload();
await page.locator("#bag-rows").waitFor();
await page.locator(`tr[data-id="${ids[4]}"]`).click();
await A("scan-manual");
await page.locator("[name=manualCode]").click();
assert.equal(
  await page.locator("[name=manualCode]").getAttribute("data-keyboard"),
  "code",
);
for (const char of ids[4])
  await page.locator(`#virtual-keyboard [data-key="${char}"]`).click();
await page.locator("#virtual-keyboard [data-key=hide]").click();
assert.equal(await page.locator("[name=manualCode]").inputValue(), ids[4]);
await page.locator("[name=manualReason]").fill("Scanner mất kết nối");
await page.locator("#virtual-keyboard [data-key=hide]").click();
await A("scan-manual-confirm");
assert.equal((await b(ids[4])).state, "in");
assert.equal((await S()).scanVerifications[ids[4]].method, "manual");
await back();
// Provisioning another WC never changes saved Wax production data or clocks.
const saved = JSON.stringify(await b(ids[0]));
await A("demo");
await A("kiosk");
await page.locator("#dialog [name=station] ~ .choices [data-value=B4]").click();
await submit();
await page.locator("[name=employee]").waitFor();
await page.locator("[name=employee]").fill("05679");
await page.locator(".login-form button[type=submit]").click();
await page.locator("#bag-rows").waitFor();
assert.equal(await page.locator("#bag-rows tr[data-id]").count(), 16);
assert.equal(JSON.stringify(await b(ids[0])), saved);
assert.deepEqual(errors, []);
await browser.close();
console.log(
  `PASS MES data (${engine}): fresh Wax station, 11 full codes/2-line cells/counters, search/HID, single IN, batch Quick IN, null-safe totals, reject linkage, PAUSE/reload timer recovery, OFF/OUT+MC, B4 switch + worker auth, preserved sessions, 1024×600 no overflow/console errors.`,
);
