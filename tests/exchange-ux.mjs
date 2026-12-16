// US-12 · UI/UX review at 1024×600, both text sizes: runs every demo scenario
// from the demo panel, measures each screen and takes the review screenshots.
//   SHOT_DIR=docs/screenshots/us12 node tests/exchange-ux.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadPlaywright } from "./playwright.mjs";
import { auditContrast } from "./ux-contrast.mjs";
import { systemLogin, openRow } from "./helpers.mjs";
const engine = process.env.BROWSER || "chromium",
  dir = process.env.SHOT_DIR || "",
  key = "sevago-mes-worker-demo-v3";
if (dir) fs.mkdirSync(dir, { recursive: true });
const browser = await loadPlaywright()[engine].launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1024, height: 600 } });
const errors = [],
  issues = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const D = page.locator("#dialog"),
  S = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key),
  bag = async (id) => (await S()).bags.find((b) => b.id === id),
  last = async () => (await S()).exchange.tickets.at(-1);
const tap = async (a, attrs = "") => {
  await page.locator(`[data-action="${a}"]${attrs}`).first().click();
  await page.waitForTimeout(120);
};
const close = async () => {
  await D.locator(".dialog-head [data-action=close]").click();
  await page.waitForTimeout(150);
};
const measure = () =>
  page.evaluate(() => {
    const d = document.querySelector("#dialog[open]"),
      root = d || document.querySelector("#app"),
      out = [],
      tag = (e) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 40)} "${(e.textContent || e.name || "").trim().slice(0, 30)}"`,
      shown = (e) => {
        const r = e.getBoundingClientRect();
        return r.width && r.height && e.checkVisibility?.({ visibilityProperty: true }) !== false;
      };
    if (document.querySelectorAll("dialog[open]").length > 1) out.push("popup over popup");
    if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight) out.push("page scrolls");
    for (const e of root.querySelectorAll("*")) {
      if (!shown(e) || e.closest("svg")) continue;
      const css = getComputedStyle(e),
        text = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (text && parseFloat(css.fontSize) < 14) out.push("small text " + tag(e));
      if (e.scrollWidth > e.clientWidth + 1 && ["auto", "scroll"].includes(css.overflowX)) out.push("scrolls sideways " + tag(e));
      // The global header outside US-12 shortens the station name by design.
      if (text && e.scrollWidth > e.clientWidth + 1 && css.overflowX === "hidden" && !e.matches(".sr-only,.topbar *")) out.push("text cut " + tag(e));
      const r = e.getBoundingClientRect();
      if (r.right > innerWidth + 1 || r.left < -1) out.push("off screen " + tag(e));
      if (e.matches("button,input:not([type=checkbox]),select,textarea") && !e.matches(".ex-table .text-button") && r.height < 43.5) out.push("small target " + Math.round(r.height) + " " + tag(e));
    }
    if (d?.classList.contains("fullscreen-form")) {
      const head = d.querySelector(".dialog-head").getBoundingClientRect(),
        foot = d.querySelector(".dialog-foot").getBoundingClientRect();
      if (head.top !== 0 || Math.abs(foot.bottom - innerHeight) > 1) out.push("header / footer not fixed");
    }
    return [...new Set(out)];
  });
let no = 0;
// Measure in both text sizes; the picture is the default size.
async function screen(name, { large = false } = {}) {
  no++;
  for (const mode of ["large", "standard"]) {
    await page.evaluate((m) => Sevago.Display.setMode(m), mode);
    await page.waitForTimeout(320);
    for (const x of await measure()) issues.push(`${name} [${mode}] ${x}`);
    for (const x of (await page.evaluate(auditContrast)) || []) issues.push(`${name} [${mode}] contrast ${JSON.stringify(x)}`);
    if (dir && (mode === "standard" || large))
      await page.screenshot({ path: `${dir}/${String(no).padStart(2, "0")}-${name}${mode === "large" ? "-large" : ""}.png` });
  }
}
const scrollTo = (sel) => page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "start" }), sel);
async function enter(wc, code) {
  if (await page.locator("[data-action=switch]").count()) {
    await page.locator("[data-action=switch]").first().click();
    await page.locator("#employee-code").waitFor();
  }
  await systemLogin(page, undefined, undefined, "");
  await page.evaluate(
    ({ key, wc }) => {
      const s = JSON.parse(localStorage.getItem(key));
      s.settings.device = { ...Sevago.Mock.stations[wc] };
      s.settings.deviceWc = wc;
      delete s.settings.deviceSeat;
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, wc },
  );
  await page.reload();
  await page.locator("#employee-code").waitFor();
  await page.locator("[name=employee]").fill(code);
  await page.locator(".login-form button[type=submit]").click();
  await page.locator("#bag-rows").waitFor();
}
const panel = async () => {
  await tap("demo");
  await tap("ex-demo");
};
// Exactly what the demo guide tells the user to do.
async function loadOn(id) {
  await panel();
  await tap("scenario", `[data-bag="${id}"]`);
  await page.waitForTimeout(500);
  assert.equal((await bag(id)).state, "on", id);
  await page.locator(".more-button").waitFor();
}
async function declare(type = "") {
  await page.locator(".more-button").click();
  await D.locator(".execution-more-menu").waitFor();
  await tap("more-task", '[data-id="broken-request"]');
  if (type) await tap("ex-start", `[data-type="${type}"]`);
  await D.locator('form[data-form="exchange"]').waitFor();
}
const group = (n) => D.locator(`.ex-group[data-no="${n}"]`),
  submit = D.locator(".dialog-foot [type=submit]"),
  note = D.locator("[data-ex-note]");
async function add(n, code) {
  if (!(await group(n).locator(".ex-group-body").count())) await group(n).locator("[data-action=ex-toggle]").click();
  await group(n).locator("[data-action=ex-add]").click();
  await D.locator(`.ex-picker [data-code="${code}"]`).click();
  await page.waitForTimeout(80);
  return group(n).locator(".ex-line").last();
}
// The keypad must not move the form nor cover the field being typed.
async function type(line, field, value, name = "") {
  const input = line.locator(`[data-field="${field}"]`).first();
  await input.scrollIntoViewIfNeeded();
  const body = () => page.evaluate(() => { const b = document.querySelector("#dialog .dialog-body"); return [b.clientWidth, b.clientHeight, b.scrollHeight, document.querySelector("#dialog .dialog-foot").getBoundingClientRect().top]; });
  const before = await body();
  await input.click();
  await page.waitForTimeout(150);
  assert.deepEqual(await body(), before, "keypad moves the layout");
  const a = await input.boundingBox(),
    k = await page.locator("#virtual-keyboard").boundingBox();
  assert.ok(a.x + a.width <= k.x + 1 || k.x + k.width <= a.x + 1 || a.y + a.height <= k.y + 1 || k.y + k.height <= a.y + 1, "keypad covers the field " + field);
  if (name) await screen(name);
  await page.locator("#virtual-keyboard [data-key=clear]").click();
  for (const c of String(value)) await page.locator(`#virtual-keyboard [data-key="${c}"]`).click();
  await page.locator("#virtual-keyboard [data-key=ok]").click();
  await page.waitForTimeout(60);
}
const result = async (want) => {
  await D.locator("[data-ticket]").waitFor();
  for (let i = 0; i < 80 && (await last()).status !== want; i++) await page.waitForTimeout(150);
  const t = await last();
  assert.equal(t.status, want, t.id);
  await D.locator(`[data-ticket="${t.id}"]`).waitFor();
  await page.waitForTimeout(400);
  return t;
};

await page.goto(process.env.APP_URL || "http://127.0.0.1:4173/");
await page.evaluate(() => localStorage.clear());
await page.reload();

/* ===== Công nhân · Đá · WC-0137 ===== */
await enter("WC-0137", "02468");
await panel();
await screen("demo-panel");
await close();

// MO 1 sản phẩm · Bag ON → form, no manual PAUSE, Timer stops once.
await loadOn("US12-DEMO-05");
await screen("bag-on");
let b0 = await bag("US12-DEMO-05");
await page.locator(".more-button").click();
await D.locator(".execution-more-menu").waitFor();
await screen("other-tasks-on");
assert.deepEqual([(await bag(b0.id)).state, (await bag(b0.id)).runSince], ["on", b0.runSince], "drawer keeps ON and the Timer");
await close();
await declare();
let b = await bag(b0.id);
assert.equal(b.state, "pause");
assert.equal(b.runSince, null);
assert.ok(b.runMs >= b0.runMs && b.pauseSince, "Timer saved, PAUSE time running");
assert.equal(await D.locator(".ex-group").count(), 1);
assert.match(await note.innerText(), /thêm mã/);
await screen("stone-mo1-empty");
await group(1).locator("[data-action=ex-add]").click();
await screen("bom-picker", { large: true });
await D.locator("#ex-search").click();
await page.waitForTimeout(200);
await screen("bom-picker-search");
const list = await D.locator(".ex-item").first().boundingBox(),
  kb = await page.locator("#virtual-keyboard").boundingBox();
assert.ok(list.y + list.height <= kb.y + 1, "keyboard hides the first result");
assert.ok(Math.abs(kb.y + kb.height - 600) <= 1, "keyboard at the bottom edge");
const items = await D.locator(".ex-items").boundingBox();
assert.ok(items.y + items.height <= kb.y + 1, "every result can be scrolled into view");
await tap("ex-picker-close");
// Thiếu toàn bộ: CZ-WH-1.5MM has no stock.
let l = await add(1, "CZ-WH-1.5MM");
assert.equal(await l.locator(".ex-hint").count(), 1, "a new row is a hint, not an error");
assert.match(await note.innerText(), /Cần bổ sung: Sản phẩm #1/);
await type(l, "dropped", 3, "numeric-keypad");
assert.match(await note.innerText(), /1 sản phẩm · 1 mã/);
await submit.click();
let t = await result("short");
assert.deepEqual([t.summary[0].allocated, t.summary[0].missing, t.slips.length], [0, 3, 1]);
assert.ok(!/Module|Kafka|Gọi phân bổ/.test(await D.innerText()), "no system wording for workers");
await screen("result-short-all");
await close();
assert.equal((await bag(b0.id)).state, "pause", "no automatic ON");

// MO 5 · nhiều mã đá trên một sản phẩm, vượt BOM, thiếu một phần.
await loadOn("US12-DEMO-01");
await declare();
assert.equal(await D.locator(".ex-group").count(), 5);
l = await add(1, "RUBY-3MM");
await type(l, "other", 2);
l = await add(1, "SAPP-2MM");
await type(l, "chisel", 1);
await type(l, "loose", 2);
l = await add(1, "EMER-4MM");
await type(l, "other", 1);
await l.locator('[data-value="ST-0451"]').click();
await page.waitForTimeout(100);
await scrollTo('.ex-group[data-no="1"]');
await screen("stone-many-codes", { large: true });
// The product number stays on screen while its rows scroll.
await group(1).locator(".ex-line").last().scrollIntoViewIfNeeded();
await page.evaluate(() => (document.querySelector("#dialog .dialog-body").scrollTop += 120));
const stick = await page.evaluate(() => document.querySelector('.ex-group[data-no="1"] h3').getBoundingClientRect().top - document.querySelector("#dialog .dialog-body").getBoundingClientRect().top);
assert.ok(stick >= -1, "product title scrolled away " + stick);
await screen("stone-sticky-product");
l = await add(3, "RUBY-3MM");
await type(l, "dropped", 3);
assert.match(await l.locator(".ex-error").innerText(), /vượt BOM 2/);
assert.ok(await submit.isDisabled());
await scrollTo('.ex-group[data-no="3"]');
await screen("over-bom");
await type(l, "dropped", 1);
l = await add(5, "RUBY-3MM");
await type(l, "dropped", 2);
await scrollTo("[data-ex-summary]");
assert.match(await D.locator('.ex-summary tr[data-code="RUBY-3MM"]').innerText(), /#1, #3, #5[\s\S]*5 viên/);
await screen("summary-before-send");
await submit.click();
t = await result("short");
assert.deepEqual([t.summary[0].need, t.summary[0].allocated, t.summary[0].missing], [5, 4, 1]);
await screen("result-short-part", { large: true });
await scrollTo(".ex-audit");
await screen("detail-history");
assert.equal(await D.locator("input,[type=submit]").count(), 0, "sent ticket is read-only");
await close();

// MO 20 sản phẩm · lỗi gửi, rồi phân bổ đủ.
await loadOn("US12-DEMO-06");
await declare();
assert.equal(await D.locator(".ex-group").count(), 20);
await scrollTo('.ex-group[data-no="2"]');
await screen("stone-mo20");
// Sao chép sang sản phẩm khác.
l = await add(1, "SAPP-2MM");
const copyBtn = l.locator("[data-action=ex-copy]"),
  counts = async () => {
    const d = Object.values((await S()).exchangeDrafts).find((x) => x.bagId === "US12-DEMO-06");
    return d.pieces.map((p) => p.lines.map((x) => x.dropped).join("+")).join(",");
  },
  eighteen = (v) => Array(18).fill(v).join(",");
assert.ok(await copyBtn.isDisabled(), "nothing to copy yet");
await type(l, "dropped", 7);
assert.ok(await copyBtn.isDisabled(), "over BOM is never copied");
await type(l, "dropped", 2);
await type(await add(2, "SAPP-2MM"), "dropped", 1);
l = group(1).locator(".ex-line").first();
await scrollTo('.ex-group[data-no="1"]');
await screen("copy-button", { large: true });
await l.locator("[data-action=ex-copy]").click();
assert.ok(await D.locator('[data-action=ex-copy-pick][data-no="2"]').isDisabled(), "existing row is protected");
assert.ok(await D.locator("[data-action=ex-copy-apply]").isDisabled());
await tap("ex-copy-pick", '[data-no="5"]');
assert.match(await D.locator("[data-action=ex-copy-apply]").innerText(), /cho 1 sản phẩm/);
await screen("copy-choose", { large: true });
await tap("ex-copy-all");
assert.match(await D.locator("[data-action=ex-copy-apply]").innerText(), /cho 18 sản phẩm/);
await screen("copy-all");
await tap("ex-copy-apply");
assert.equal(await counts(), "2,1," + eighteen("2"));
assert.match(await D.locator(".ex-summary tbody").innerText(), /39 viên/);
assert.ok(await submit.isEnabled());
await scrollTo('.ex-group[data-no="1"]');
await screen("copy-done", { large: true });
// A copy edited afterwards survives the undo.
await group(3).locator("[data-action=ex-toggle]").click();
await type(group(3).locator(".ex-line").first(), "dropped", 3);
await tap("ex-copy-undo");
assert.equal(await counts(), "2,1,3," + Array(17).fill("").join(","));
for (const n of [3, 2, 1]) await group(n).locator("[data-action=ex-remove]").click();
// Đá chủ needs its own Stamp: no copy.
l = await add(1, "EMER-4MM");
assert.equal(await l.locator("[data-action=ex-copy]").count(), 0);
await l.locator("[data-action=ex-remove]").click();
l = await add(20, "SAPP-2MM");
await type(l, "dropped", 4);
await page.evaluate(() => (document.activeElement.blur()));
await close();
await panel();
await tap("ex-demo-set", '[data-value="reject"]');
await close();
await declare();
l = group(20).locator(".ex-line").last();
await submit.click();
await D.locator(".form-error").filter({ hasText: /từ chối/ }).waitFor();
await page.waitForTimeout(200);
await screen("send-refused");
assert.equal(await l.locator("[data-field=dropped]").inputValue(), "4", "input kept");
await submit.click();
await result("waiting");
await screen("result-enough");
await close();

// Lỗi kết nối Kho.
await panel();
await tap("ex-demo-set", '[data-value="timeout"]');
await close();
await declare();
l = await add(7, "SAPP-2MM");
await type(l, "other", 1);
await submit.click();
await D.locator(".ex-banner.is-warning").waitFor({ timeout: 15000 });
await screen("connection-error");
await close();
await panel();
await tap("ex-demo-set", '[data-value="normal"]');
await close();
await page.locator("[data-action=back]").first().click();
await tap("requests");
await screen("my-requests", { large: true });
await page.locator("[data-action=back]").first().click();

/* ===== Tổ trưởng · Finding · B4 ===== */
await enter("B4", "01001");
await loadOn("US12-DEMO-03");
await page.locator(".more-button").click();
await D.locator(".execution-more-menu").waitFor();
await tap("more-task", '[data-id="broken-request"]');
await screen("choose-type");
await tap("ex-start", '[data-type="finding"]');
await D.locator('form[data-form="exchange"]').waitFor();
await screen("finding-empty");
l = await add(1, "BALL-WH-2MM");
await type(l, "qty", 1);
await l.locator('[data-value="0.45"]').click();
for (const [n, q] of [[1, 2], [3, 1], [5, 2]]) await type(await add(n, "DCP-08"), "qty", q);
await scrollTo('.ex-group[data-no="1"]');
await screen("finding-wire", { large: true });
await scrollTo("[data-ex-summary]");
await screen("finding-summary");
await submit.click();
t = await result("short");
assert.equal(t.summary.find((r) => r.code === "DCP-08").missing, 1);
await screen("finding-result-short");
await close();
for (const [id, n] of [["US12-DEMO-07", 1], ["US12-DEMO-08", 20]]) {
  await loadOn(id);
  await declare("finding");
  assert.equal(await D.locator(".ex-group").count(), n, id);
  await type(await add(n, n === 1 ? "BACK-05" : "POST-11"), "qty", 1);
  await submit.click();
  await result(n === 1 ? "short" : "waiting");
  await close();
}
await page.locator("[data-action=back]").first().click();
await screen("leader-list");
await tap("ex-manage");
await page.waitForTimeout(300);
await screen("manage-stone", { large: true });
await tap("ex-tab", '[data-type="finding"]');
await screen("manage-finding");
const cer = (await last()).id;
await page.locator(`tr[data-id="${cer}"] [data-action=ex-view]`).first().click();
await page.waitForTimeout(200);
await screen("ticket-detail-leader");
await close();
await page.locator(`tr[data-id="${cer}"] [data-action=ex-cancel]`).click();
await screen("cancel");
await D.locator('[data-action=choice][data-value="Khai báo nhầm"]').click();
await submit.click();
await page.waitForTimeout(500);
await page.locator(`tr[data-id="${cer}"] [data-action=ex-view]`).first().click();
await page.waitForTimeout(200);
await screen("ticket-cancelled");
await close();
await tap("ex-new-finding");
await screen("team-bags");
await close();

await browser.close();
assert.deepEqual(errors, []);
assert.deepEqual([...new Set(issues)], []);
console.log(`PASS exchange-ux ${engine}: ${no} screens × 2 text sizes at 1024×600, 11 demo scenarios, no overflow / small text / small targets / contrast issues, keypad keeps the layout.`);
