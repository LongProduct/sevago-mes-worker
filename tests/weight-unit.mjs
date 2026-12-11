// Global weight standard (MES): every Bag / material weight in Lượng,
// 4 decimals, "." decimal / "," thousands, 0 → 0.0000, no data → "—".
// Shared formatter, one-time unit migration (no double conversion), and the
// main weight screens at 1024×600 (no g / gr / gram / kg left).
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { login, openRow, runAction } from "./helpers.mjs";
const pw = loadPlaywright(),
  engine = process.env.BROWSER || "chromium";
const browser = await pw[engine].launch({
  headless: true,
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
});
const url = process.env.APP_URL || "http://127.0.0.1:4173/";
const shots = process.env.SHOT_DIR || "";
const key = "sevago-mes-worker-demo-v3";
const page = await browser.newPage({ viewport: { width: 1024, height: 600 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const S = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const patch = async (fn) => {
  await page.evaluate(
    ({ key, fn }) => {
      const s = JSON.parse(localStorage.getItem(key));
      new Function("s", fn)(s);
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, fn },
  );
  await page.reload();
  await page.locator("#bag-rows, .work").first().waitFor();
};
// No other weight unit anywhere in the visible UI.
const OTHER_UNIT = /\d\s?(g|gr|gram|grams|kg)\b/i;
const noOtherUnit = async (label) => {
  const t = await page.evaluate(() => document.body.innerText);
  assert.doesNotMatch(t, OTHER_UNIT, label + ": no g / gr / gram / kg");
  assert.doesNotMatch(t, /NaN|undefined/, label + ": no NaN / undefined");
  return t;
};
const noOverflow = async (label) =>
  assert.equal(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth > innerWidth ||
        document.documentElement.scrollHeight > innerHeight,
    ),
    false,
    label + ": fits 1024×600",
  );

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await login(page);

/* 1 · Shared Weight Formatter */
const f = await page.evaluate(() => {
  const F = Sevago.Format;
  return {
    examples: [1, 4.213, 12.5, 1250, 0, null, undefined, "", "abc"].map((v) =>
      F.weight(v),
    ),
    big: F.weight(1234567.89),
    round: [F.weight(0.00004), F.weight(-0.00004), F.weight(1.23456)],
    luongUnits: [F.weight(2, "lượng"), F.weight(2, "Lượng"), F.weight(2, "")],
    grams: [F.weight(37.5, "g"), F.weight(75, "gram"), F.weight(1, "kg")],
    toLuong: F.toLuong(18.25, "g"),
    notWeight: [
      F.weight(3, "viên"),
      F.measure(3, "viên"),
      F.measure(0.25, "lượng"),
    ],
    number: [F.weightNumber(1250), F.weightNumber(null)],
    html: F.weightHtml(12.5),
    empty: F.weightHtml(null),
    sum: [
      F.sumWeights([
        [1, "lượng"],
        [37.5, "g"],
      ]),
      F.sumWeights([
        [1, "lượng"],
        [null, "lượng"],
      ]),
    ],
    qty: F.qty(4, "pcs"),
    attrs: F.weightInputAttrs(),
  };
});
assert.deepEqual(f.examples, [
  "1.0000 Lượng",
  "4.2130 Lượng",
  "12.5000 Lượng",
  "1,250.0000 Lượng",
  "0.0000 Lượng",
  "—",
  "—",
  "—",
  "—",
]);
assert.equal(f.big, "1,234,567.8900 Lượng");
assert.deepEqual(f.round, ["0.0000 Lượng", "0.0000 Lượng", "1.2346 Lượng"]);
assert.deepEqual(f.luongUnits, Array(3).fill("2.0000 Lượng"));
assert.deepEqual(f.grams, ["1.0000 Lượng", "2.0000 Lượng", "26.6667 Lượng"]);
assert.equal(f.toLuong, 18.25 / 37.5, "full precision kept until display");
assert.deepEqual(f.notWeight, ["—", "3 viên", "0.2500 Lượng"]);
assert.deepEqual(f.number, ["1,250.0000", "—"]);
assert.match(f.html, /weight-num">12\.5000<.*weight-unit">Lượng</);
assert.match(f.empty, /—/);
assert.deepEqual(f.sum[0], { value: 2, missing: false });
assert.deepEqual(f.sum[1], { value: null, missing: true }, "missing ≠ 0");
assert.equal(f.qty, "4 chiếc", "quantity unit untouched");
assert.match(f.attrs, /step="0\.0001".*data-precision="4".*data-unit="Lượng"/);

/* 2 · Data: MES values in g converted once; synthetic demo re-declared. */
await patch(`
  const mes = s.bags.find((b) => b.id === "K6F-F1821736-01935");
  Object.assign(mes, { weightUnit: "g", previousWeight: 37.5, input: 75,
    weights: [{ type: "process", value: 18.75, source: "mock-scale", at: Date.now() }] });
  const syn = s.bags.find((b) => b.id === "381746438");
  syn.weightUnit = "g";
  s.requests.push({ id: "YC-700", workerId: "06312", bagId: syn.id, type: "material",
    title: "Cấp nguyên liệu", reason: "Bổ sung", note: "", material: "AU-18K-Y",
    amount: 0.25, unit: "g", at: Date.now(), status: "waiting" });
`);
// State as the app loads it (normalised on every load).
const loaded = () => page.evaluate(() => Sevago.Core.load(() => null));
let s = await loaded();
const mes = s.bags.find((b) => b.id === "K6F-F1821736-01935"),
  syn = s.bags.find((b) => b.id === "381746438");
assert.deepEqual(
  [mes.weightUnit, mes.previousWeight, mes.input, mes.weights[0].value],
  ["lượng", 1, 2, 0.5],
  "MES grams → Lượng (÷ 37.5)",
);
assert.deepEqual(mes.weightSource, {
  unit: "g",
  previousWeight: 37.5,
  input: 75,
});
assert.deepEqual([syn.weightUnit, syn.previousWeight], ["lượng", 12.5]);
assert.equal(s.requests.at(-1).unit, "lượng");
assert.ok(
  s.bags.every((b) => !b.weightUnit || b.weightUnit === "lượng"),
  "every Bag weight in Lượng",
);
await page.reload();
await page.locator("#bag-rows").waitFor();
s = await loaded();
assert.equal(
  s.bags.find((b) => b.id === "K6F-F1821736-01935").previousWeight,
  1,
  "no double conversion on reload",
);

/* 3 · Bag Detail: value prominent, smaller unit, tabular numbers. */
await openRow(page, "381746438");
const detail = await page.evaluate(() => {
  const dd = document.querySelectorAll(".bag-metrics dd")[1],
    unit = dd.querySelector(".weight-unit");
  return {
    text: dd.innerText.replace(/\s+/g, " ").trim(),
    value: parseFloat(getComputedStyle(dd).fontSize),
    unit: parseFloat(getComputedStyle(unit).fontSize),
    tabular: getComputedStyle(dd).fontVariantNumeric,
    clipped: dd.scrollWidth > dd.clientWidth + 1,
  };
});
assert.equal(detail.text, "12.5000 Lượng");
assert.ok(detail.unit < detail.value, "unit smaller than value");
assert.match(detail.tabular, /tabular-nums/);
assert.equal(detail.clipped, false, "no clipping in the metrics cell");
await noOtherUnit("Bag Detail");
await noOverflow("Bag Detail");
if (shots) await page.screenshot({ path: `${shots}/weight-bag-detail.png` });
await page.locator("[data-action=info]").first().click();
await page.locator("#dialog[open]").waitFor();
const info = await noOtherUnit("Thông tin Bag");
assert.match(info, /12\.5000 Lượng/);
assert.match(info, /AU-18K-Y · 0\.2500 Lượng/, "material request amount");
await page.keyboard.press("Escape");
await page.waitForTimeout(200);

/* 4 · Cân Bag: scale display, input precision and keypad unit. */
await patch(`
  const b = s.bags.find((b) => b.id === "381746438");
  Object.assign(b, { state: "off", receivedQty: b.qty, receivedAt: Date.now() - 900000,
    offAt: Date.now() - 60000 });
  s.currentId = b.id;
`);
await openRow(page, "381746438");
await runAction(page, "weigh");
await page.locator("#scale-weight").waitFor();
const scale = await page.evaluate(() => {
  const n = document.querySelector("[name=simWeight]");
  return {
    initial: document.querySelector("#scale-weight").innerText,
    step: n.step,
    unit: n.dataset.unit,
    precision: n.dataset.precision,
    balance: document.querySelector(".balance strong").innerText,
  };
});
assert.equal(scale.initial.replace(/\s+/g, " "), "— Lượng");
assert.deepEqual(
  [scale.step, scale.unit, scale.precision, scale.balance],
  ["0.0001", "Lượng", "4", "12.5000 Lượng"],
);
await page.locator("[name=simWeight]").evaluate((n) => {
  n.value = "12.3456";
  n.dispatchEvent(new Event("input", { bubbles: true }));
});
await page.locator("[data-action=manual-scale]").click();
assert.equal(
  (await page.locator("#scale-weight").innerText()).replace(/\s+/g, " "),
  "12.3456 Lượng",
);
assert.equal(
  await page.locator("[name=simWeight]").inputValue(),
  "12.3456",
  'weight input uses "." decimal separator',
);
assert.equal(await page.locator("#weight-diff").innerText(), "-0.1544 Lượng");
await noOtherUnit("Cân Bag");
if (shots) await page.screenshot({ path: `${shots}/weight-scale.png` });
await page.keyboard.press("Escape");
await page.waitForTimeout(200);

/* 5 · Cấp Solder: weight field in Lượng, 4 decimals. */
// Same (OFF, active) Bag: Cấp Solder request form.
await runAction(page, "solder");
await page.locator("[name=amount]").waitFor();
const solder = await page.evaluate(() => {
  const n = document.querySelector("[name=amount]");
  return {
    step: n.step,
    unit: n.dataset.unit,
    meta: document.querySelector("#material-meta").innerText,
  };
});
assert.deepEqual(solder, {
  step: "0.0001",
  unit: "Lượng",
  meta: "Lượng · 18K · Vàng",
});
await noOtherUnit("Cấp Solder");
await page.keyboard.press("Escape");
await page.waitForTimeout(200);

/* 6 · MC Weight Verification: summary + table in Lượng, missing ≠ 0. */
await page.goto(url);
await page.locator("#bag-rows").waitFor();
await page.locator("[data-action=demo]").first().click();
await page.locator("[data-action=demo-mc-case]").first().click();
await page.waitForTimeout(300);
s = await S();
const offId = s.bags.find(
  (b) => b.ownerId === "06312" && b.wc === "B4" && b.state === "off",
).id;
await page.goto(url);
await page.locator("#bag-rows").waitFor();
await openRow(page, offId);
await page.locator("[data-action=mc-weigh]").first().click();
await page.locator(".mc-summary").waitFor();
const mc = await page.evaluate(() => ({
  total: document
    .querySelectorAll(".mc-summary dd")[1]
    .innerText.replace(/\s+/g, " "),
  cells: [...document.querySelectorAll(".mc-table tbody tr:first-child td")]
    .slice(1, 4)
    .map((td) => td.innerText),
}));
assert.match(mc.total, /^\d{1,3}(,\d{3})*\.\d{4} Lượng$/);
mc.cells.forEach((c) => assert.match(c, /^\d{1,3}(,\d{3})*\.\d{4}$/));
await noOtherUnit("MC");
await noOverflow("MC");
if (shots) await page.screenshot({ path: `${shots}/weight-mc.png` });

assert.deepEqual(errors, [], "no console errors");
await browser.close();
console.log(
  `PASS weight unit (${engine}): shared formatter (Lượng, 4 decimals, "," thousands, 0.0000 vs —, g/kg → Lượng once), MES g data converted once / synthetic demo re-declared, Bag Detail (smaller unit, tabular, no clipping), Thông tin Bag, Cân Bag (0.0001 step, diff), Cấp Solder, MC verification; no g / gr / gram / kg; 1024×600; no console errors.`,
);
