// US-12.1 / 12.2 / 12.3 · Đổi trả Đá (SER) / Finding (CER): permission, PAUSE
// inside the flow, form per product, allocation, lifecycle, leader page.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { systemLogin, openRow } from "./helpers.mjs";
const engine = process.env.BROWSER || "chromium",
  shots = process.env.SHOT_DIR || "",
  key = "sevago-mes-worker-demo-v3";
const browser = await loadPlaywright()[engine].launch({
  headless: true,
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
});
const page = await browser.newPage({ viewport: { width: 1024, height: 600 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(process.env.APP_URL || "http://127.0.0.1:4173/");
await page.evaluate(() => localStorage.clear());
await page.reload();

const S = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const bag = async (id) => (await S()).bags.find((b) => b.id === id);
const ticket = async (id) => (await S()).exchange.tickets.find((t) => t.id === id);
const D = page.locator("#dialog");
const tap = async (action, attrs = "") => {
  await page.locator(`[data-action="${action}"]${attrs}`).first().click();
  await page.waitForTimeout(120);
};
const closeHead = async () => {
  await D.locator(".dialog-head [data-action=close]").click();
  await page.waitForTimeout(120);
};
const fits = async (label) => {
  const r = await page.evaluate(() => {
    const d = document.querySelector("#dialog[open]"),
      body = d?.querySelector(".dialog-body"),
      root = d || document.querySelector("#app");
    return {
      page: document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight,
      body: !body || body.scrollWidth <= body.clientWidth,
      small: [...root.querySelectorAll("button,input,select")]
        .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5 && !e.matches("[type=checkbox],.ex-table .text-button"))
        .map((e) => (e.dataset.action || e.name) + " " + Math.round(e.getBoundingClientRect().height)),
    };
  });
  assert.deepEqual(r, { page: true, body: true, small: [] }, label);
};
const shot = async (name) => {
  if (!shots) return;
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${shots}/ex-${engine}-${name}.png` });
};
// Kiosk station + worker, as provisioning and a shift change would do.
async function enter(wc, code) {
  if (await page.locator("[data-action=switch]").count()) {
    await page.locator("[data-action=switch]").first().click();
    await page.locator("#employee-code").waitFor();
  }
  await systemLogin(page, undefined, undefined, "");
  const changed = await page.evaluate(
    ({ key, wc }) => {
      const s = JSON.parse(localStorage.getItem(key));
      if (Sevago.Core.station(s).wc === wc) return false;
      s.settings.device = { ...Sevago.Mock.stations[wc] };
      s.settings.deviceWc = wc;
      delete s.settings.deviceSeat;
      localStorage.setItem(key, JSON.stringify(s));
      return true;
    },
    { key, wc },
  );
  if (changed) {
    await page.reload();
    await page.locator("#employee-code").waitFor();
  }
  await page.locator("[name=employee]").fill(code);
  await page.locator(".login-form button[type=submit]").click();
  await page.locator("#bag-rows").waitFor();
}
// Put one Bag in a state with its Timer, then open it.
async function open(id, phase) {
  await page.evaluate(
    ({ key, id, phase }) => {
      const s = JSON.parse(localStorage.getItem(key)),
        b = s.bags.find((x) => x.id === id),
        now = Date.now(),
        started = phase !== "ready";
      Object.assign(b, {
        state: phase,
        receivedQty: b.qty,
        receivedAt: now - 600000,
        startedAt: started ? now - 300000 : null,
        runMs: 0,
        runSince: phase === "on" ? now - 60000 : null,
        pauseSince: phase === "pause" ? now - 5000 : null,
        pauseMs: 0,
        offAt: phase === "off" ? now : null,
        good: phase === "off" ? b.qty : null,
        ng: 0,
      });
      delete b.pauseSession;
      s.activeExecutionBagId = started ? id : null;
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, id, phase },
  );
  await page.reload();
  await page.locator("#bag-rows, .exec-v6").first().waitFor();
  if (await page.locator("#bag-rows").count()) await openRow(page, id);
  await page.locator(".more-button").waitFor();
}
const menu = async () => {
  await page.locator(".more-button").click();
  await D.locator(".execution-more-menu").waitFor();
  return D.locator(".execution-more-menu .btn").allInnerTexts();
};
const declare = async () => {
  const quick = page.locator('[data-action="execution-quick"][data-id="stone-exchange"]');
  if (await quick.count()) {
    if (await D.getAttribute("open") !== null) await closeHead();
    await quick.click();
  } else await tap("more-task", '[data-id="broken-request"]');
};
const form = D.locator('form[data-form="exchange"]');
const submit = D.locator(".dialog-foot [type=submit]");
const group = (no) => D.locator(`.ex-group[data-no="${no}"]`);
async function add(no, code) {
  if (!(await group(no).locator(".ex-group-body").count()))
    await group(no).locator("[data-action=ex-toggle]").click();
  await group(no).locator("[data-action=ex-add]").click();
  await D.locator(`.ex-picker [data-code="${code}"]`).click();
  await page.waitForTimeout(80);
  return group(no).locator(".ex-line").last();
}
// Through the shared numeric keypad, as on the touchscreen.
async function type(line, field, value) {
  await line.locator(`input[data-field="${field}"]`).first().click();
  await page.locator("#virtual-keyboard [data-key=clear]").click();
  for (const n of String(value)) await page.locator(`#virtual-keyboard [data-key="${n}"]`).click();
  await page.locator("#virtual-keyboard [data-key=ok]").click();
  await page.waitForTimeout(60);
}
const row = (code) => D.locator(`.ex-summary tr[data-code="${code}"]`);
const setDemo = (fn, arg) =>
  page.evaluate(
    ({ key, fn, arg }) => {
      const s = JSON.parse(localStorage.getItem(key));
      new Function("s", "arg", fn)(s, arg);
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, fn, arg },
  );
const status = async (id, want) => {
  for (let i = 0; i < 60; i++) {
    if ((await ticket(id))?.status === want) return ticket(id);
    await page.waitForTimeout(150);
  }
  assert.equal((await ticket(id))?.status, want, id);
};
const sent = async () => {
  await page.locator('form[data-form="exchange"]').waitFor({state:'hidden'});
  if (!(await D.isVisible())) {
    const t = (await S()).exchange.tickets.at(-1);
    assert.equal(await page.locator('.exec-v6').count(),1,"stone submit returns to Bag");
    await page.locator(`.ex-bag-status [data-action=ex-view][data-id="${t.id}"]`).click();
  }
  await D.locator("[data-ticket]").waitFor();
  return D.locator("[data-ticket]").getAttribute("data-ticket");
};

/* ---------- BR-01: worker at an operation outside the list ---------- */
await enter("B4", "06312");
await open("381746438", "on");
assert.ok(!(await menu()).some((t) => /đổi trả$/i.test(t)), "B4 worker: no stone declaration");
await closeHead();
assert.equal(await page.locator("[data-action=ex-manage]").count(), 0);
await page.locator("[data-action=back]").first().click();

/* ---------- US-12.2 · Đá, worker at Stone check ---------- */
await enter("WC-0137", "02468");
assert.equal(await page.locator("[data-action=ex-manage]").count(), 0, "worker: no leader page");
await open("US12-DEMO-01", "on");
let before = await bag("US12-DEMO-01");
assert.ok(!(await menu()).includes("Khai báo đổi trả"), "promoted task is not duplicated in More");
await closeHead();
assert.equal(await page.locator('[data-action="execution-quick"]').innerText(), "Khai báo đổi trả đá");
assert.equal((await bag("US12-DEMO-01")).state, "on", "opening the drawer does not PAUSE");
// PAUSE refused by MES: still ON, no form, Timer untouched; then it succeeds.
await page.evaluate(() => Sevago.Services.api.failNext());
await declare();
await page.waitForTimeout(400);
let b = await bag("US12-DEMO-01");
assert.equal(b.state, "on");
assert.equal(b.runSince, before.runSince);
assert.equal(await form.count(), 0, "no form when PAUSE failed");
await declare();
await form.waitFor();
b = await bag("US12-DEMO-01");
assert.equal(b.state, "pause");
assert.equal(b.reason, "Khai báo đổi trả · Đá");
assert.equal(b.pauseSession.tasks.length, 1);
// AC-01 / BR-07: one group per product of the MO, no add / remove.
assert.equal(await D.locator(".ex-group").count(), 5);
assert.ok(await submit.isDisabled());
await fits("stone form empty");
await shot("stone-empty");
// BOM picker: search, duplicate disabled.
let l = await add(1, "RUBY-3MM");
assert.match(await l.locator(".ex-messages").innerText(), /Nhập số viên/);
await group(1).locator("[data-action=ex-add]").click();
assert.ok(await D.locator('.ex-picker [data-code="RUBY-3MM"]').isDisabled(), "duplicate code");
await fits("picker");
await shot("picker");
await D.locator("#ex-search").fill("sapp");
assert.equal(await D.locator(".ex-picker .ex-item").count(), 1);
await tap("ex-picker-close");
// Đá gắn tay has no Stamp. Need follows bể + rớt; lung lay is not counted.
assert.equal(await l.locator("[data-field=stamp]").count(), 0);
await type(l, "other", 1);
await type(l, "dropped", 1);
await type(l, "loose", 2);
assert.equal(await l.locator("input[data-field=need]").inputValue(), "2");
assert.ok(await submit.isEnabled());
await type(l, "chisel", 1);
assert.match(await l.locator(".ex-error").innerText(), /vượt BOM 2/);
assert.ok(await submit.isDisabled(), "over BOM blocks");
await type(l, "chisel", 0);
// Only loose: no invented rule, the worker decides.
let l3 = await add(3, "RUBY-3MM");
await type(l3, "loose", 1);
assert.match(await l3.locator(".ex-error").innerText(), /lung lay không tính/);
await type(l3, "need", 1);
assert.match(await l3.locator(".ex-warn").innerText(), /nhiều hơn bể \+ rớt/);
assert.ok(await submit.isEnabled(), "warning does not block");
const l5 = await add(5, "RUBY-3MM");
await type(l5, "need", 2);
// AC-07: 2 + 1 + 2 on three distinct products.
assert.match(await row("RUBY-3MM").innerText(), /3 \(#1, #3, #5\)\s+5 viên/);
// Đá chủ: Stamp required, two Stamps share the BOM limit, duplicates blocked.
let e1 = await add(2, "EMER-4MM");
await type(e1, "other", 1);
assert.match(await e1.locator(".ex-error").innerText(), /Mã Stamp/);
await e1.locator('[data-value="ST-0451"]').click();
let e2 = await add(2, "EMER-4MM");
assert.ok(await e2.locator('[data-value="ST-0451"]').isDisabled());
await e2.locator('[data-value="ST-0452"]').click();
e2 = group(2).locator(".ex-line").last();
await type(e2, "other", 2);
assert.match(await e2.locator(".ex-error").innerText(), /cộng các Stamp/);
await fits("stone form filled");
await shot("stone-filled");
await e2.locator("[data-action=ex-remove]").click();
assert.equal(await group(2).locator(".ex-line").count(), 1, "removed without confirmation");
// Cancel keeps PAUSE and the draft; another worker never sees it.
await D.locator(".dialog-foot [data-action=close]").click();
assert.equal((await bag("US12-DEMO-01")).state, "pause");
assert.equal((await S()).exchange.tickets.filter((t) => t.status === "processing").length, 0);
assert.deepEqual(Object.keys((await S()).exchangeDrafts), ["02468:US12-DEMO-01:MO-123:stone"]);
await tap("pause-actions");
await page.locator('[data-action=choice][data-value="broken-request"]').click();
await page.locator("#confirm-pause").click();
await form.waitFor();
assert.match(await row("RUBY-3MM").innerText(), /5 viên/, "draft restored");
assert.equal((await bag("US12-DEMO-01")).pauseSession.tasks.length, 1, "same PAUSE task");
// A refused transaction keeps the form; a double tap sends one ticket.
const count0 = (await S()).exchange.tickets.length;
await page.evaluate(() => Sevago.Services.api.failNext());
await submit.click();
await D.locator(".form-error").filter({ hasText: /từ chối/ }).waitFor();
assert.equal((await S()).exchange.tickets.length, count0);
await submit.dblclick();
const ser = await sent();
assert.match(ser, /^SER-\d{4}-\d{5}$/);
assert.equal((await S()).exchange.tickets.length, count0 + 1, "exactly one ticket");
assert.equal((await ticket(ser)).summary[0].allocated, null, "no invented zero before the result");
// AC-09: needs 5, stock 4 → 4 allocated, 1 missing, one slip for that code.
let t = await status(ser, "short");
assert.deepEqual(
  t.summary.map((r) => [r.code, r.need, r.allocated, r.missing]),
  [["RUBY-3MM", 5, 4, 1], ["EMER-4MM", 1, 1, 0]],
);
assert.equal(t.slips.length, 1);
assert.deepEqual(t.slips[0].pieces, [1, 3, 5]);
assert.equal(t.allocationResult, "partial");
await D.locator(".ex-slip").waitFor();
assert.match(await row("RUBY-3MM").innerText(), /RWK-/);
assert.equal(await D.locator(".ex input, [type=submit]").count(), 0, "detail is read-only");
await fits("detail");
await shot("stone-detail");
await tap("ex-slip");
await closeHead();
b = await bag("US12-DEMO-01");
assert.equal(b.state, "pause", "sending never resumes the Bag");
assert.equal(b.pauseSession.tasks[0].status, "completed");
assert.equal((await S()).exchangeDrafts["02468:US12-DEMO-01:MO-123:stone"], undefined);
// Yêu cầu của tôi: own tickets only, view only.
await page.locator("[data-action=back]").first().click();
await tap("requests");
assert.equal(await page.locator('.request-card[data-action="ex-view"]').count(), (await S()).exchange.tickets.filter(t=>t.workerId==="02468").length);
await page.locator(`.request-card[data-id="${ser}"]`).click();
await D.locator(`[data-ticket="${ser}"]`).waitFor();
await closeHead();

/* ---------- Retry: Kho does not answer ---------- */
await setDemo('s.exchange.scenario = "timeout"');
await open("US12-DEMO-01", "pause");
await menu();
await declare();
await form.waitFor();
l = await add(1, "SAPP-2MM");
await type(l, "dropped", 2);
await submit.click();
const ser2 = await sent();
await D.locator(".ex-banner").filter({ hasText: /Chưa kết nối được Kho/ }).waitFor({ timeout: 15000 });
t = await ticket(ser2);
assert.equal(t.status, "processing");
assert.equal(t.attempts, 3);
const stock = (await S()).exchange.stock.stone["SAPP-2MM"];
// Kho answers again after a reload: allocated once, same ticket.
await setDemo('s.exchange.scenario = "normal"; s.exchange.tickets.at(-1).nextCallAt = Date.now()');
await page.reload();
t = await status(ser2, "waiting");
assert.equal(t.allocationResult, "allocated");
assert.equal((await S()).exchange.stock.stone["SAPP-2MM"], stock - 2);
assert.equal((await S()).exchange.tickets.filter((x) => x.requestId === t.requestId).length, 1);

/* ---------- US-12.1 · Finding, leader ---------- */
if (await page.locator(".exec-v6").count()) await page.locator("[data-action=back]").first().click();
await enter("B4", "01001");
assert.ok(!(await page.locator("#app").innerText()).includes("US12-DEMO-01"));
await fits("leader list");
await open("US12-DEMO-03", "on");
await menu();
await declare();
assert.equal((await bag("US12-DEMO-03")).state, "on", "choosing the type does not PAUSE yet");
await shot("types");
await tap("ex-start", '[data-type="finding"]');
await form.waitFor();
assert.equal((await bag("US12-DEMO-03")).state, "pause");
assert.equal(
  await D.locator('[data-action=ex-supply][aria-pressed=true]').innerText(),
  "Assembling",
);
for (const [no, q] of [[1, 2], [3, 1], [5, 2]]) await type(await add(no, "DCP-08"), "qty", q);
assert.match(await row("DCP-08").innerText(), /3 \(#1, #3, #5\)\s+5 pcs/);
l = await add(2, "BALL-WH-2MM");
await type(l, "qty", 2);
assert.match(await l.locator(".ex-messages").innerText(), /chiều dài dây[\s\S]*vượt định mức BOM 1/);
await type(l, "qty", 1);
await l.locator('[data-value="0.45"]').click();
assert.match(await row("BALL-WH-2MM").innerText(), /1 sợi/);
assert.equal(await group(1).locator("[data-field=length]").count(), 0, "length only for Dây");
await fits("finding form");
await shot("finding");
await submit.click();
const cer = await sent();
assert.match(cer, /^CER-\d{4}-\d{5}$/);
t = await status(cer, "short");
assert.deepEqual([t.material, t.purity, t.color], ["Vàng", "18K", "Trắng"]);
assert.equal(t.summary.find((r) => r.code === "DCP-08").missing, 1);
await closeHead();
await page.locator("[data-action=back]").first().click();

/* ---------- US-12.3 · Quản lý đổi trả ---------- */
await tap("ex-manage");
const rowsIds = () => page.locator("[data-ex-rows] tr[data-id]").evaluateAll((x) => x.map((r) => r.dataset.id));
assert.equal(await page.locator(".ex-tabs [aria-selected=true]").innerText(), "Đổi trả Đá");
assert.equal(await page.locator("[data-action=ex-new-finding]").count(), 0, "no create on Đá");
assert.equal((await rowsIds()).length, 7 + (await S()).exchange.tickets.filter(t=>t.demoLayout && t.type==="stone").length);
await fits("manage");
for (const mode of ["large", "standard"]) {
  await page.evaluate((m) => Sevago.Display.setMode(m), mode);
  await page.waitForTimeout(150);
  await fits("manage " + mode);
  if (mode === "large") await shot("manage-large");
  if (mode === "standard") await shot("manage-stone");
}
// Badges filter (multi-select); the Finding tab keeps its own filters.
await tap("ex-status", '[data-value="short"]');
await tap("ex-status", '[data-value="producing"]');
assert.equal((await rowsIds()).length, 3);
await page.locator('.ex-filters [data-field="code"]').fill(ser.slice(-5));
assert.deepEqual(await rowsIds(), [ser]);
await tap("ex-tab", '[data-type="finding"]');
assert.equal((await rowsIds()).length, 3, "independent filters");
assert.equal(await page.locator('.ex-filters [data-field="code"]').inputValue(), "");
await shot("manage-finding");
await tap("ex-tab", '[data-type="stone"]');
assert.deepEqual(await rowsIds(), [ser], "filters of the tab kept");
await page.locator('.ex-filters [data-field="code"]').fill("");
await tap("ex-status", '[data-value=""]');
await page.locator('.ex-filters [data-field="worker"]').selectOption("02468");
assert.equal((await rowsIds()).length, 3 + (await S()).exchange.tickets.filter(t=>t.demoLayout && t.type==="stone" && t.workerId==="02468").length);
// BR-04: another person's ticket cannot be cancelled by the leader.
assert.ok(await page.locator(`tr[data-id="${ser}"] [data-action=ex-cancel]`).isDisabled());
await page.locator('.ex-filters [data-field="worker"]').selectOption("");
await page.locator('.ex-filters [data-field="to"]').fill("2020-01-01");
assert.equal((await rowsIds()).length, 0);
await page.locator('.ex-filters [data-field="to"]').fill("");
// Cancel: reason required, stock returned, slip cancelled, no undo.
await tap("ex-tab", '[data-type="finding"]');
const dcp = (await S()).exchange.stock.finding["DCP-08"];
await page.locator(`tr[data-id="${cer}"] [data-action=ex-cancel]`).click();
await submit.click();
await D.locator(".form-error").filter({ hasText: /Chọn lý do hủy/ }).waitFor();
await shot("cancel");
await D.locator('[data-action=choice][data-value="Khai báo nhầm"]').click();
await submit.click();
t = await status(cer, "cancelled");
assert.equal((await S()).exchange.stock.finding["DCP-08"], dcp + 4);
assert.equal(t.slips[0].status, "Đã hủy");
assert.equal(t.cancel.reason, "Khai báo nhầm");
assert.ok(await page.locator(`tr[data-id="${cer}"] [data-action=ex-cancel]`).isDisabled());
await page.locator(`tr[data-id="${cer}"] [data-action=ex-view]`).first().click();
assert.match(await D.locator(".ex-banner.is-error").innerText(), /01001 – Phạm Thị Hồng[\s\S]*Khai báo nhầm/);
await shot("cancelled");
await closeHead();
// The leader declares for a paused Bag of the team: the Bag does not change.
await tap("ex-new-finding");
await shot("team-bags");
const teamId = await D.locator("[data-action=ex-team-bag]").first().getAttribute("data-id"),
  team0 = await bag(teamId);
await D.locator("[data-action=ex-team-bag]").first().click();
await form.waitFor();
await type(await add(1, "POST-11"), "qty", 1);
await submit.click();
const cer2 = await sent();
await status(cer2, "waiting");
const team1 = await bag(teamId);
assert.deepEqual(
  [team1.ownerId, team1.state, team1.pauseSince],
  [team0.ownerId, "pause", team0.pauseSince],
);
await closeHead();
// Lifecycle through the demo panel: short → producing → waiting → done.
await tap("demo");
await tap("ex-demo");
await fits("demo panel");
await shot("demo");
const run = async (step) => {
  await D.locator("#ex-demo-ticket").selectOption(ser);
  await tap("ex-demo-run", `[data-step="${step}"]`);
};
await run("supply");
assert.match(await D.locator(".form-error").innerText(), /đủ phân bổ/, "no supply while missing");
assert.equal((await ticket(ser)).status, "short");
await run("rework");
t = await ticket(ser);
assert.equal(t.status, "producing");
assert.match(t.slips[0].reworkId, /^RO-/);
await run("replenish");
assert.equal((await ticket(ser)).status, "waiting");
await run("supply");
t = await ticket(ser);
assert.equal(t.status, "done");
assert.deepEqual(
  t.audit.filter((a) => a.to).map((a) => a.to),
  ["Chờ xử lý", "Thiếu nguyên liệu", "Đang sản xuất", "Chờ cấp", "Hoàn thành"],
);
await closeHead();

/* ---------- Rules checked without the UI ---------- */
const rules = await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key)),
    { Exchange: Ex, ExchangeService: Svc } = Sevago,
    fail = (f) => { try { f(); return ""; } catch (e) { return e.message; } },
    as = (id, wc) => ({ ...s, activeExecutionBagId: null, settings: { ...s.settings, device: null, deviceWc: wc }, auth: { ...s.auth, workerId: id, authenticated: true, locked: false, workspaceConfirmed: true } }),
    t = (status, over = {}) => ({ status, workerId: "01001", declareOp: "B4", ...over }),
    can = (w, x) => !Ex.cancelBlocked(w, x),
    leader = { id: "01001", role: "leader", wc: "B4" },
    worker = as("02468", "WC-0137"),
    b1 = s.bags.find((b) => b.id === "US12-DEMO-01"),
    short = s.exchange.tickets.find((x) => x.status === "producing");
  return {
    cancel: ["processing", "waiting", "short", "producing", "done", "cancelled"].map((x) => can(leader, t(x))),
    others: can(leader, t("waiting", { workerId: "02468" })),
    mc: [can({ id: "m", role: "mc", wc: "B4" }, t("waiting", { workerId: "02468" })), can({ id: "m", role: "mc", wc: "B5" }, t("waiting"))],
    worker: can({ id: "02468", role: "worker", wc: "WC-0137" }, t("waiting", { workerId: "02468" })),
    finding: fail(() => Ex.assertDeclare(worker, b1, "finding")),
    race: fail(() => Svc.cancel(as("01001", "B4"), short.id, "x")),
    rule: [Ex.types(as("06312", "K6-1164031366-0002"), { wc: "K6-1164031366-0002" }), Ex.types({ ...as("06312", "K6-1164031366-0002"), settings: { exchangeStoneRule: "AC-11", deviceWc: "K6-1164031366-0002" } }, { wc: "K6-1164031366-0002" })],
    split: Ex.create(worker, s.bags.find((b) => b.id === "US12-DEMO-02"), "stone").pieces.length,
    ids: new Set(s.exchange.tickets.map((x) => x.id)).size === s.exchange.tickets.length,
  };
}, key);
assert.deepEqual(rules.cancel, [true, true, true, false, false, false]);
assert.equal(rules.others, false);
assert.deepEqual(rules.mc, [true, false]);
assert.equal(rules.worker, false);
assert.match(rules.finding, /Tổ trưởng/);
assert.match(rules.race, /không hủy được/);
assert.deepEqual(rules.rule, [[], ["stone"]]);
assert.equal(rules.split, 5, "groups follow the MO (5), not the split Bag (3)");
assert.ok(rules.ids);
// Switching worker clears the leader page and its filters.
await page.locator("[data-action=switch]").first().click();
await page.locator("#employee-code").waitFor();
await page.locator("[name=employee]").fill("06312");
await page.locator(".login-form button[type=submit]").click();
await page.locator("#bag-rows").waitFor();
assert.equal(await page.locator(".exchange-page, [data-action=ex-manage]").count(), 0);
assert.deepEqual(errors, []);
await browser.close();
console.log(`PASS exchange ${engine}: permission, PAUSE in flow, stone + finding forms, retry, allocation, lifecycle, cancel, leader page, 1024×600.`);
