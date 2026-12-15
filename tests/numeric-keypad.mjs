// Floating Numeric Keypad (business forms) at 1024×600: 7-8-9 / 4-5-6 / 1-2-3 /
// 0-00-. layout with one row-spanning "Xác nhận", placed beside the field
// (never covering it, never moving the modal), integer and decimal modes,
// 4-decimal weights in Lượng, limits, Backspace / Clear / Confirm / Cancel,
// physical keyboard, switching fields, modal + drawer, shared config API.
// Login employee keypad and QWERTY keyboards are untouched.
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
const page = await browser.newPage({
  viewport: { width: 1024, height: 600 },
  ...(engine === "chromium" ? { hasTouch: true } : {}),
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const pad = "#virtual-keyboard.numeric-pad";
const K = async (k) => {
  await page.locator(`${pad} [data-key="${k}"]`).click();
};
const type = async (s) => {
  for (const c of s) await K(c);
};
const val = (sel) => page.locator(sel).inputValue();
const err = () => page.locator(`${pad} .np-error`).innerText();
const visible = async () =>
  (await page.locator(`${pad}:not([hidden])`).count()) === 1;
// Geometry + spec of the open keypad relative to its field.
async function geometry(sel) {
  return page.evaluate(
    ({ sel }) => {
      const r = (e) => e.getBoundingClientRect();
      const kb = document.getElementById("virtual-keyboard"),
        input = document.querySelector(sel),
        k = r(kb),
        i = r(input),
        ok = r(kb.querySelector("[data-key=ok]")),
        seven = kb.querySelector('[data-key="7"]'),
        cs = getComputedStyle(seven),
        overlap = !(
          k.right <= i.left ||
          k.left >= i.right ||
          k.bottom <= i.top ||
          k.top >= i.bottom
        );
      return {
        width: k.width,
        inside:
          k.left >= 0 &&
          k.top >= 0 &&
          k.right <= innerWidth &&
          k.bottom <= innerHeight,
        overlap,
        side: kb.dataset.side,
        keyH: r(seven).height,
        font: parseFloat(cs.fontSize),
        radius: parseFloat(cs.borderRadius),
        okH: ok.height,
        okBg: getComputedStyle(kb.querySelector("[data-key=ok]"))
          .backgroundColor,
        okCount: kb.querySelectorAll("[data-key=ok]").length,
        keys: [...kb.querySelectorAll(".np-grid [data-key]")].map(
          (b) => b.dataset.key,
        ),
        preview: kb.querySelectorAll(".keyboard-value, output").length,
        keyboardOpen: document.body.classList.contains("keyboard-open"),
        kbVar: getComputedStyle(document.documentElement)
          .getPropertyValue("--keyboard-height")
          .trim(),
        font0: getComputedStyle(kb).fontFamily,
      };
    },
    { sel },
  );
}
const dialogBox = () =>
  page.evaluate(() => {
    const d = document.querySelector("#dialog").getBoundingClientRect();
    return [d.x, d.y, d.width, d.height].map(Math.round).join(",");
  });

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await login(page);
// Active OFF Bag → Cân Bag (decimal) and material requests.
await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key));
  const b = s.bags.find((b) => b.id === "381746438");
  Object.assign(b, {
    state: "off",
    receivedQty: b.qty,
    receivedAt: Date.now() - 900000,
    offAt: Date.now() - 60000,
  });
  s.currentId = b.id;
  localStorage.setItem(key, JSON.stringify(s));
}, key);
await page.reload();
await page.locator("#bag-rows").waitFor();
await openRow(page, "381746438");

/* 1 · Decimal mode in a modal: Cân Bag (weight, Lượng, 4 decimals). */
await runAction(page, "weigh");
await page.locator("[name=simWeight]").waitFor();
const before = await dialogBox();
await page.locator("[name=simWeight]").click();
assert.ok(await visible(), "keypad opens on tap");
let g = await geometry("[name=simWeight]");
assert.deepEqual(
  g.keys,
  [
    "7",
    "8",
    "9",
    "back",
    "4",
    "5",
    "6",
    "clear",
    "1",
    "2",
    "3",
    "ok",
    "0",
    "00",
    ".",
  ],
  "7-8-9 / 4-5-6 / 1-2-3 / 0-00-. layout",
);
assert.equal(g.okCount, 1, "a single Xác nhận");
assert.ok(g.okH >= 2 * g.keyH, "Xác nhận spans two rows");
assert.ok(g.width >= 300 && g.width <= 340, "width 300–340: " + g.width);
assert.ok(g.keyH >= 48 && g.keyH <= 56, "key height 48–56: " + g.keyH);
assert.ok(g.font >= 20 && g.font <= 24, "font 20–24");
assert.equal(g.radius, 8);
assert.equal(g.okBg, "rgb(7, 85, 75)", "brand #07554B");
assert.match(g.font0, /Be Vietnam Pro/);
assert.ok(g.inside, "inside viewport");
assert.equal(g.overlap, false, "field not covered");
assert.equal(g.preview, 0, "no second input area");
assert.equal(g.keyboardOpen, false, "no keyboard-open layout");
assert.equal(g.kbVar, "0px", "no reserved keyboard height");
assert.equal(await dialogBox(), before, "modal does not move / resize");
if (shots)
  (await page.waitForTimeout(250),
    await page.screenshot({ path: `${shots}/numeric-keypad-decimal.png` }));
// Typing goes straight into the input; first key replaces the old value.
await page.locator("[name=simWeight]").evaluate((n) => (n.value = "12.3500"));
await page.locator("[name=simWeight]").click();
await type("12.5");
assert.equal(await val("[name=simWeight]"), "12.5", "live value in the input");
await K("ok");
assert.equal(await visible(), false, "Xác nhận closes");
assert.equal(
  await val("[name=simWeight]"),
  "12.5000",
  "formatted to 4 decimals",
);
assert.equal(
  await page.locator("#dialog[open]").count(),
  1,
  "form not submitted",
);
// Max 4 decimals, one decimal point.
await page.locator("[name=simWeight]").click();
await type("1.23456");
assert.equal(await val("[name=simWeight]"), "1.2345");
assert.match(await err(), /Tối đa 4 chữ số thập phân/);
await K(".");
assert.equal(await val("[name=simWeight]"), "1.2345");
assert.match(await err(), /một dấu thập phân/);
// Backspace removes one character, Clear removes everything.
await K("back");
assert.equal(await val("[name=simWeight]"), "1.234");
await K("clear");
assert.equal(await val("[name=simWeight]"), "");
// "." first → "0.", 00 on empty → 0, zero accepted (min 0) → 0.0000.
await K(".");
await type("1235");
assert.equal(await val("[name=simWeight]"), "0.1235");
await K("clear");
await K("00");
assert.equal(await val("[name=simWeight]"), "0");
await K("ok");
assert.equal(await val("[name=simWeight]"), "0.0000");
// Hủy restores the value from before the keypad opened.
await page.locator("[name=simWeight]").click();
await type("99");
await K("cancel");
assert.equal(await val("[name=simWeight]"), "0.0000", "Hủy restores");
assert.equal(await visible(), false);
// Physical keyboard: digits, comma as decimal, Backspace, Enter / Escape.
await page.locator("[name=simWeight]").click();
await page.keyboard.type("3,7x5");
assert.equal(await val("[name=simWeight]"), "3.75", "letters ignored, , → .");
await page.keyboard.press("Backspace");
await page.keyboard.press("Enter");
assert.equal(await val("[name=simWeight]"), "3.7000");
assert.equal(
  await page.locator("#dialog[open]").count(),
  1,
  "Enter never submits",
);
await page.locator("[name=simWeight]").click();
await page.keyboard.type("8");
await page.keyboard.press("Escape");
assert.equal(await val("[name=simWeight]"), "3.7000", "Escape = Hủy");
assert.equal(
  await page.locator("#dialog[open]").count(),
  1,
  "modal stays open",
);
await page.locator("#dialog [data-action=close]").first().click();
await page.waitForTimeout(200);

/* 2 · Decimal with min 0.0001: Cấp Solder (0 refused by the field config). */
await runAction(page, "solder");
await page.locator("[name=amount]").waitFor();
await page.locator("[name=amount]").click();
await K("0");
await K("ok");
assert.match(await err(), /Tối thiểu 0\.0001 Lượng/);
assert.ok(await visible(), "invalid value keeps the keypad open");
await K("clear");
await type("0.25");
await K("ok");
assert.equal(await val("[name=amount]"), "0.2500");
await page.locator("#dialog [data-action=close]").first().click();
await page.waitForTimeout(200);

/* 3 · Integer mode: material request in viên (min 1). */
await runAction(page, "material");
await page.locator("[name=amount]").waitFor();
await page.locator("[name=amount]").click();
g = await geometry("[name=amount]");
assert.ok(!g.keys.includes("."), "no decimal key in integer mode");
assert.equal(g.overlap, false);
assert.ok(g.inside);
const w0 = (await page.locator(`${pad} [data-key="0"]`).boundingBox()).width,
  w00 = (await page.locator(`${pad} [data-key="00"]`).boundingBox()).width;
assert.ok(w0 > 1.8 * w00, "0 fills the free decimal cell");
if (shots)
  (await page.waitForTimeout(250),
    await page.screenshot({ path: `${shots}/numeric-keypad-integer.png` }));
await page.keyboard.type("1.5");
assert.equal(
  await val("[name=amount]"),
  "15",
  "no decimal point in integer mode",
);
await K("clear");
await K("0");
await K("ok");
assert.match(await err(), /Tối thiểu 1/);
await K("clear");
await type("025");
assert.equal(await val("[name=amount]"), "25", "no leading zero");
await K("ok");
assert.equal(await val("[name=amount]"), "25");
await page.locator("#dialog [data-action=close]").first().click();
await page.waitForTimeout(200);

/* 4 · Shared component API: limits, allowZero, callbacks, switching fields,
   inside a right drawer (Thông tin Bag). */
await page.locator("[data-action=info]").first().click();
await page.locator("#dialog.execution-drawer[open]").waitFor();
await page.waitForTimeout(500); // drawer slide-in
await page.evaluate(() => {
  const body = document.querySelector("#dialog .dialog-body");
  body.insertAdjacentHTML(
    "afterbegin",
    '<div class="field"><label for="t-a">SL test</label><input id="t-a" inputmode="none" data-keyboard="integer"></div><div class="field"><label for="t-b">TL test</label><input id="t-b" inputmode="none" data-keyboard="decimal"></div>',
  );
  window.__np = [];
  const a = document.getElementById("t-a"),
    b = document.getElementById("t-b");
  a.addEventListener("click", () =>
    Sevago.NumericPad.open(a, {
      inputMode: "integer",
      min: 1,
      max: 10,
      unit: "chiếc",
      allowZero: false,
      initialValue: "3",
      onConfirm: (v) => __np.push("ok:" + v),
      onCancel: () => __np.push("cancel"),
    }),
  );
  b.addEventListener("click", () =>
    Sevago.NumericPad.open(b, {
      inputMode: "decimal",
      precision: 4,
      unit: "Lượng",
      onConfirm: (v) => __np.push("ok:" + v),
    }),
  );
});
const drawerBefore = await dialogBox();
await page.locator("#t-a").click();
assert.equal(await val("#t-a"), "3", "initialValue");
g = await geometry("#t-a");
assert.equal(g.overlap, false, "drawer field not covered");
assert.ok(g.inside);
assert.equal(await dialogBox(), drawerBefore, "drawer does not move");
await type("12");
await K("ok");
assert.match(await err(), /Tối đa 10 chiếc/, "over the limit");
await K("clear");
await K("0");
await K("ok");
assert.match(await err(), /lớn hơn 0/, "allowZero false");
await K("cancel");
assert.equal(await val("#t-a"), "3");
// Switching fields keeps each value; confirm calls onConfirm.
await page.locator("#t-a").click();
await type("7");
await page.locator("#t-b").click();
assert.equal(await val("#t-a"), "7", "value kept when switching fields");
assert.ok(
  (await page.locator(`${pad} .np-head`).innerText()).includes("TL test"),
  "keypad follows the new field",
);
await type("12.5");
await K("ok");
assert.equal(await val("#t-b"), "12.5000");
assert.deepEqual(await page.evaluate(() => __np), ["cancel", "ok:12.5000"]);
if (shots)
  (await page.waitForTimeout(250),
    await page.screenshot({ path: `${shots}/numeric-keypad-drawer.png` }));
await page.keyboard.press("Escape");
await page.waitForTimeout(200);

/* 5 · Preserved keyboards: login keypad (integrated) and QWERTY / code. */
await page.goto(url);
await page.locator("#bag-rows").waitFor();
await page.locator("#bag-search").click();
assert.equal(await page.locator(pad).count(), 0, "Bag code keeps alphanumeric");
assert.ok(
  await page.locator("#virtual-keyboard .keyboard-row").count(),
  "QWERTY rows",
);
await page.locator("#virtual-keyboard [data-key=hide]").click();
await page.evaluate(() => Sevago.Keyboard.close());
assert.equal(
  await page.evaluate(() => !!Sevago.Keypad?.render),
  true,
  "login keypad component unchanged",
);

assert.deepEqual(errors, [], "no console errors");
await browser.close();
console.log(
  `PASS numeric keypad (${engine}): floating 7-8-9/4-5-6/1-2-3/0-00-. layout, one row-spanning Xác nhận, 300–340px, keys 48–56px, beside the field (not covering, no modal move, no reserved height), decimal 4 places (Lượng, 12.5 → 12.5000, 0 → 0.0000, one dot, max decimals), integer (no dot, min, no leading zero), Backspace / Clear / Confirm / Hủy / physical keys, limits + allowZero + callbacks API, field switching, modal + drawer, QWERTY / login keypad preserved; no console errors.`,
);
