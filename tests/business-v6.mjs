// V6 · MC weight confirmation at 1024 × 600.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { openRow, openIncomingList, hidScan, systemLogin } from "./helpers.mjs";
const pw = loadPlaywright(),
  engine = process.env.BROWSER || "chromium";
const browser = await pw[engine].launch({
  headless: true,
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
});
const url = process.env.APP_URL || "http://127.0.0.1:4173/";
const shots = process.env.SHOT_DIR || "/tmp";
const key = "sevago-mes-worker-demo-v3";
const errors = [];
async function session(code = "NV001") {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 600 },
    ...(engine === "chromium" ? { hasTouch: true } : {}),
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await systemLogin(page);
  await page
    .locator("[name=employee]")
    .fill(code === "NV002" ? "06313" : code === "NV001" ? "06312" : code);
  await page.locator("button[type=submit]").click();
  await page.locator("#bag-rows").waitFor();
  return page;
}
const A = (page, a) => page.locator(`[data-action="${a}"]`).first().click();
const S = (page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const patch = async (page, fn, arg) => {
  await page.evaluate(
    ({ key, fn, arg }) => {
      const s = JSON.parse(localStorage.getItem(key));
      new Function("s", "arg", fn)(s, arg);
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, fn, arg },
  );
  await page.reload();
  await page.locator("#bag-rows").waitFor();
};
const settle = (page) => page.waitForTimeout(260);
const fits = (page, label) =>
  page.evaluate((label) => {
    const d = document.querySelector("#dialog").getBoundingClientRect(),
      f = document
        .querySelector("#dialog .dialog-foot")
        .getBoundingClientRect();
    if (document.documentElement.scrollWidth > innerWidth)
      throw Error(label + " horizontal overflow");
    if (d.width !== innerWidth || d.height !== innerHeight)
      throw Error(label + " not fullscreen");
    if (f.bottom > innerHeight + 0.5 || f.height !== 68)
      throw Error(label + " sticky foot " + f.height);
    return true;
  }, label);

/* ======================= MC weight confirmation ======================= */
let page = await session();
// Bag 381746438 is the worker's active ON Bag while MC data arrives for 3 other Bags.
await patch(
  page,
  `const b=s.bags.find(b=>b.id==="381746438");Object.assign(b,{state:"on",receivedQty:b.qty,receivedAt:Date.now()-900000,startedAt:Date.now()-600000,runSince:Date.now()-600000});s.activeExecutionBagId=b.id;s.currentId=b.id;`,
);
await A(page, "demo");
await A(page, "demo-mc-case");
await settle(page);
let s = await S(page);
const mine = (s) =>
  s.bags
    .filter((b) => b.ownerId === "06312" && b.wc === "B4" && b.state === "off")
    .map((b) => b.id);
const mcBags = mine(s);
assert.equal(mcBags.length, 3);
assert.equal(s.mcBatches.length, 1);
assert.ok(
  s.mcBatches[0].rows.every((r) => r.status === "pending"),
  "receiving MC data never confirms OUT",
);
// Contextual actions appear directly on Chờ OUT, with the pending count.
await openRow(page, mcBags[0]);
assert.equal(
  await page.locator(".context-actions [data-action=broken-request]").count(),
  0, // US-12 BR-01: stone/finding exchange is covered by tests/exchange.mjs
);
assert.match(
  await page.locator(".context-actions [data-action=mc-weigh]").innerText(),
  /3/,
);
await A(page, "mc-weigh");
await fits(page, "MC");
const rowH = await page
  .locator(".mc-table tbody tr")
  .first()
  .evaluate((r) => r.getBoundingClientRect().height);
assert.ok(rowH >= 48 && rowH <= 56, "MC row height " + rowH);
for (const label of [
  "Tổng số Bag",
  "Tổng trọng lượng",
  "Tổng SL thành phẩm",
  "MC gửi dữ liệu",
  "Công nhân đang thao tác",
  "Công nhân nhận dữ liệu",
  "TL IN",
  "Tổng TL OUT",
  "TL thành phẩm",
  "SL thành phẩm",
  "TL hao hụt",
])
  assert.match(await page.locator("#dialog").innerText(), new RegExp(label));
await page.screenshot({ path: `${shots}/sevago-v6-mc.png` });
// Confirm one Bag; double tap must not double-OUT.
const one = page.locator(
  `[data-action=mc-confirm-one][data-bag="${mcBags[1]}"]`,
);
await one.click();
await one.click({ force: true }).catch(() => {});
await page.waitForTimeout(700);
s = await S(page);
const out1 = s.bags.find((b) => b.id === mcBags[1]);
assert.equal(out1.state, "out");
assert.equal(
  out1.events.filter((e) => /Xác thực cân MC/.test(e.text)).length,
  1,
  "no duplicate OUT",
);
assert.equal(
  out1.mcConfirmation.finishedWeight,
  s.mcBatches[0].rows[1].finishedWeight,
);
assert.equal(s.activeExecutionBagId, "381746438", "active Bag untouched");
assert.equal(s.currentId, "381746438", "current Bag untouched");
assert.equal(s.bags.find((b) => b.id === "381746438").state, "on");
assert.equal(await page.locator("[data-mc-pending]").innerText(), "2");
// Partial failure: the next confirmation of one Bag is rejected by MES.
await page.evaluate((id) => Sevago.Services.api.failOnce(":" + id), mcBags[2]);
await A(page, "mc-confirm-all");
await page.waitForTimeout(900);
s = await S(page);
assert.equal(s.bags.find((b) => b.id === mcBags[0]).state, "out");
assert.equal(
  s.bags.find((b) => b.id === mcBags[2]).state,
  "off",
  "failed Bag kept Chờ OUT",
);
assert.equal(s.mcBatches[0].rows[2].status, "failed");
assert.match(
  await page.locator("#dialog .form-error").innerText(),
  /1 Bag lỗi/,
);
for (const h of await page
  .locator(".mc-table tbody tr")
  .evaluateAll((rows) => rows.map((r) => r.getBoundingClientRect().height)))
  assert.ok(h >= 48 && h <= 56, "MC row height with error " + h);
await page.screenshot({ path: `${shots}/sevago-v6-mc-partial.png` });
// Retry the failed Bag.
await page
  .locator(`[data-action=mc-confirm-one][data-bag="${mcBags[2]}"]`)
  .click();
await page.waitForTimeout(600);
s = await S(page);
assert.equal(s.bags.find((b) => b.id === mcBags[2]).state, "out");
assert.equal(s.activeExecutionBagId, "381746438");
await A(page, "mc-close");
// Wrong receiver and precision checks block confirmation.
await patch(
  page,
  `const b=s.bags.find(b=>b.id==="381746439");Object.assign(b,{state:"off",receivedQty:b.qty,receivedAt:Date.now()-900000,startedAt:Date.now()-800000,offAt:Date.now()-60000,good:b.qty,ng:0});`,
);
await A(page, "demo");
await A(page, "demo-mc-wrong-receiver");
await settle(page);
await patch(
  page,
  `s.businessContext.mcConfirmationBatchId=s.mcBatches.at(-1).id;`,
);
await openRow(page, "381746439");
await A(page, "mc-weigh");
assert.match(
  await page.locator(".mc-batch-error").innerText(),
  /không phải công nhân/,
);
assert.equal(
  await page.locator("[data-action=mc-confirm-one]:enabled").count(),
  0,
);
assert.ok(await page.locator("[data-action=mc-confirm-all]").isDisabled());
await A(page, "mc-close");
await patch(
  page,
  `const x=s.mcBatches.at(-1);x.receiverId="06312";x.rows[0].outWeight=12.12345;`,
);
await openRow(page, "381746439");
await A(page, "mc-weigh");
assert.match(await page.locator(".mc-table").innerText(), /độ chính xác/);
await A(page, "mc-close");
await page.close();

// Permission: NV002 can confirm per Bag but not the whole batch.
page = await session("NV002");
await A(page, "demo");
await A(page, "demo-mc-case");
await settle(page);
s = await S(page);
const nv2 = s.bags.filter((b) => b.ownerId === "06313" && b.state === "off");
await openRow(page, nv2[0].id);
await A(page, "mc-weigh");
assert.equal(await page.locator("[data-action=mc-confirm-all]").count(), 0);
assert.ok((await page.locator("[data-action=mc-confirm-one]").count()) > 0);
await page.close();

assert.deepEqual(errors, []);
console.log(
  `PASS V6 ${engine}: contextual actions, MC summary/table/permissions, per-Bag + all, partial failure + retry, no duplicate OUT, active Bag kept, receiver/precision checks; fullscreen 1024×600, no console errors.`,
);
await browser.close();
