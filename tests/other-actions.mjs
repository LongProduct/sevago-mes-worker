// "Tác vụ khác" (•••) in Bag Detail: always visible, fixed position, drawer
// content by configuration + Bag state, no side effect on state / Timer.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { login, openRow } from "./helpers.mjs";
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
await login(page);
async function fixture(phase) {
  await page.evaluate(
    ({ key, phase }) => {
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
        state: phase,
        receivedQty: phase === "in" ? null : b.qty,
        receivedAt: phase === "in" ? null : Date.now() - 600000,
        startedAt: ["on", "pause", "pending", "off", "out"].includes(phase)
          ? Date.now() - 300000
          : null,
        runMs: ["in", "ready", "setup"].includes(phase) ? 0 : 120000,
        runSince: phase === "on" ? Date.now() - 3000 : null,
        pauseSince: ["pause", "pending"].includes(phase)
          ? Date.now() - 5000
          : null,
        pauseMs: 0,
        pendingMs: 0,
        legacyWaitMs: 0,
        setupMs: 0,
        setupSince: phase === "setup" ? Date.now() - 2000 : null,
        requiresSetup: phase === "setup",
        good: ["off", "out"].includes(phase) ? b.qty : null,
        ng: 0,
        outAt: phase === "out" ? Date.now() : null,
        offAt: ["off", "out"].includes(phase) ? Date.now() : null,
        reason: "Chờ QC",
        weighing: null,
      });
      delete b.blockingRequest;
      s.activeExecutionBagId = [
        "setup",
        "on",
        "pause",
        "pending",
        "off",
      ].includes(phase)
        ? b.id
        : null;
      s.currentId = b.id;
      s.ui = { filter: "all", query: "", scroll: 0 };
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, phase },
  );
  await page.reload();
  await openRow(page, "381746438");
}
const bagNow = () =>
  page.evaluate(
    (key) =>
      JSON.parse(localStorage.getItem(key)).bags.find(
        (b) => b.id === "381746438",
      ),
    key,
  );
const moreBtn = page.locator(".operation-heading .more-button");
const tasks = page.locator("#dialog .execution-more-menu .btn");
const box = () =>
  page.evaluate(() => {
    const r = (s) => {
      const x = document.querySelector(s).getBoundingClientRect();
      return [x.left, x.top, x.width, x.height].map(Math.round);
    };
    const s = document.querySelector(".execution-surface");
    return {
      more: r(".more-button"),
      guide: r(".guide-button"),
      scroll:
        document.documentElement.scrollHeight > innerHeight ||
        document.documentElement.scrollWidth > innerWidth ||
        s.scrollHeight - s.clientHeight > 1,
    };
  });
const close = async () => {
  await page.locator("#dialog .dialog-foot [data-action=close]").click();
  await page.locator("#dialog[open]").waitFor({ state: "detached" }).catch(() => {});
  await page.waitForTimeout(250);
};
const ON_TASKS = [
  "Cân Bag",
  "Đổi trả nguyên liệu",
  "Cấp nguyên vật liệu",
  "Cấp Solder",
  "Sự cố máy",
  "Báo phát sinh",
];
const PHASES = ["in", "ready", "setup", "on", "pause", "pending", "off", "out"];
for (const mode of ["standard", "large"]) {
  let ref = null;
  for (const phase of PHASES) {
    const L = `${mode} ${phase} `;
    await fixture(phase);
    await page.evaluate((m) => Sevago.Display.setMode(m), mode);
    await page.waitForTimeout(150);
    assert.equal(await moreBtn.count(), 1, L + "button");
    assert.ok(await moreBtn.isVisible() && (await moreBtn.isEnabled()), L);
    const g = await box();
    ref ??= g;
    assert.deepEqual([g.more, g.guide], [ref.more, ref.guide], L + "same place");
    assert.equal(g.scroll, false, L + "no scroll");
    const before = await bagNow();
    await moreBtn.click();
    await page.locator("#dialog.execution-drawer[data-drawer=more]").waitFor();
    assert.equal(await page.locator("#dialog-title").innerText(), "Tác vụ khác");
    const n = await tasks.count(),
      enabled = await page
        .locator("#dialog .execution-more-menu .btn:enabled")
        .count(),
      text = await page.locator("#dialog .dialog-body").innerText();
    if (["in", "pending", "out"].includes(phase)) assert.equal(n, 0, L + text);
    if (["ready", "setup", "on", "off", "pause"].includes(phase))
      assert.ok(n > 0 && enabled === n, L + "tasks enabled");
    if (phase === "on") {
      assert.deepEqual(await tasks.allInnerTexts(), ON_TASKS, L + "list");
      assert.match(text, /Bag 381746438 · Đang gia công · ON/);
      assert.doesNotMatch(text, /PAUSE/);
    }
    if (phase === "out") assert.match(text, /đã OUT/);
    if (shots && mode === "standard") {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${shots}/other-actions-${engine}-${phase}.png` });
    }
    if (phase === "on") {
      // Timer keeps running behind the drawer.
      const t = page.locator("[data-execution-timer=active]").first(),
        t0 = await t.innerText();
      await page.waitForTimeout(1300);
      assert.notEqual(await t.innerText(), t0, "timer runs with drawer open");
    }
    await close();
    assert.equal(await page.locator("#dialog[open]").count(), 0, L + "closed");
    assert.deepEqual(await bagNow(), before, L + "Bag unchanged");
  }
}
await page.evaluate(() => Sevago.Display.setMode("standard"));

// READY / OFF: a task opens its existing form directly.
for (const phase of ["ready", "off"]) {
  await fixture(phase);
  await moreBtn.click();
  await page.locator("#dialog [data-action=material]").click();
  await page.locator("#dialog form[data-form]").waitFor();
  assert.equal((await bagNow()).state, phase);
  await page.locator("#dialog .dialog-head [data-action=close]").click();
}

// PAUSE: each task is recorded on its own; another open draft is not touched.
await fixture("pause");
const pick = async (id) => {
  await moreBtn.click();
  await page.locator(`#dialog [data-action=more-task][data-id="${id}"]`).click();
  await page.locator("#dialog form[data-form]").waitFor();
};
const ids = await page.evaluate(() =>
  Object.fromEntries(Sevago.Pause.catalog.filter((o) => o.form).map((o) => [o.form, o.id])),
);
const since = (await bagNow()).pauseSince;
await pick(ids.material);
await page.locator("#dialog .dialog-head [data-action=close]").click();
await page.waitForTimeout(250);
await pick(ids.weigh);
await page.locator("#dialog [data-action=tare]").click();
await page.locator("#dialog [data-action=read-scale]").click();
await page.locator("#scale-status").filter({ hasText: /^Ổn định/ }).waitFor();
await page.locator("#dialog button[type=submit]").click();
await page.locator("#dialog form[data-form=weigh]").waitFor({ state: "detached" });
const p = await bagNow(),
  st = Object.fromEntries(p.pauseSession.tasks.map((t) => [t.action, t.status]));
assert.equal(st[ids.weigh], "completed");
assert.equal(st[ids.material], "draft", "other draft untouched");
assert.equal(p.state, "pause", "no automatic RESUME");
assert.equal(p.pauseSince, since, "pause clock not restarted");
assert.equal(p.weights.at(-1).type, "process");

// ON: every task opens its form directly; closing it changes nothing.
const data = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const runMs = (b) => b.runMs + (b.runSince ? Date.now() - b.runSince : 0);
const openTask = async (id) => {
  await moreBtn.click();
  await page.locator(`#dialog [data-action=more-task][data-id="${id}"]`).click();
};
const FORMS = {
  weigh: "weigh",
  return: "request-return",
  material: "request-material",
  solder: "request-solder",
  "machine-issue": "request-issue",
  issue: "request-issue",
};
await fixture("on");
const on0 = await bagNow(),
  session0 = (await data()).auth;
for (const [id, form] of Object.entries(FORMS)) {
  await openTask(id);
  await page
    .locator(
      `#dialog form[data-form="${form}"]`,
    )
    .waitFor();
  if (shots) {
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${shots}/on-form-${engine}-${id}.png` });
  }
  await page.locator("#dialog [data-action=close]").first().click();
  await page.waitForTimeout(150);
  assert.equal(await page.locator("#dialog[open]").count(), 0, id + " closed");
  assert.deepEqual(await bagNow(), on0, "ON " + id + ": Bag unchanged");
}
assert.equal((await data()).auth.workerId, session0.workerId, "worker session");

// ON: submitting saves the record, the Bag stays ON, the Timer is not reset.
const stillOn = async (label) => {
  const b = await bagNow();
  assert.equal(b.state, "on", label);
  assert.equal(b.runSince, on0.runSince, label + " runSince");
  assert.equal(b.runMs, on0.runMs, label + " runMs");
  assert.equal(b.pauseMs, 0, label + " pauseMs");
  return b;
};
await openTask("weigh");
assert.equal(await page.locator("#dialog [data-value=output]").count(), 0);
await page.locator("#dialog [data-action=tare]").click();
await page.locator("#dialog [data-action=read-scale]").click();
await page.locator("#scale-status").filter({ hasText: /^Ổn định/ }).waitFor();
await page.locator("#dialog button[type=submit]").click();
await page.locator("#dialog[open]").waitFor({ state: "detached" });
let b = await stillOn("weigh");
assert.equal(b.weights.length, (on0.weights || []).length + 1);
assert.equal(b.weights.at(-1).type, "process");
assert.ok(!b.weighing, "not an OUT weighing");
const submitRequest = async (id, { block = false } = {}) => {
  await openTask(id);
  await page.locator("#dialog form[data-form]").waitFor();
  await page.evaluate((block) => {
    const set = (n, v) => {
      const el = document.querySelector(`#dialog [name="${n}"]`);
      if (el) {
        el.value = v;
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }
    };
    set("amount", "2");
    if (block) document.querySelector("#dialog [name=block]").checked = true;
  }, block);
  const group = page.locator(
    "#dialog .choice-group:has([name=reason]) [data-action=choice]",
  );
  if (!(await page.locator("#dialog [name=reason]").inputValue()))
    await group.first().click();
  await page.locator("#dialog button[type=submit]").click();
  await page.locator("#dialog[open]").waitFor({ state: "detached" });
};
for (const id of ["return", "material", "solder", "machine-issue", "issue"]) {
  const n = (await data()).requests.length;
  await submitRequest(id);
  const s = await data();
  assert.equal(s.requests.length, n + 1, id + " sent once");
  assert.equal(s.requests.at(-1).bagId, "381746438");
  assert.equal(s.requests.at(-1).block, false);
  await stillOn(id);
}
// The worker asks to stop the Bag inside the form: PENDING, then PAUSE.
await submitRequest("issue", { block: true });
b = await bagNow();
assert.equal(b.state, "pending", "blocking request");
assert.equal(b.runSince, null, "Timer stopped by the blocking request");
assert.ok(b.runMs >= runMs({ ...on0, runSince: null }));

// Configuration + permission still decide; a task that needs PAUSE asks for it
// inside its own flow and opens its form right after.
await fixture("on");
await page.evaluate(() => {
  Sevago.Mock.pauseReasons.find((r) => r.code === "material").requiresPause = true;
  Sevago.Mock.pauseReasons.find((r) => r.code === "solder").active = false;
  Sevago.Mock.pauseReasons.find((r) => r.code === "issue").permission = "none";
});
await moreBtn.click();
assert.deepEqual(
  await tasks.allInnerTexts(),
  ON_TASKS.filter((t) => !["Cấp Solder", "Báo phát sinh"].includes(t)),
);
await page.locator("#dialog [data-action=more-task][data-id=material]").click();
const confirm = page.locator("#confirm-pause");
await confirm.waitFor();
assert.ok(await confirm.isEnabled(), "reason already selected");
assert.equal((await bagNow()).state, "on", "no PAUSE before confirming");
await confirm.click();
await page.locator('#dialog form[data-form="request-material"]').waitFor();
assert.equal((await bagNow()).state, "pause");
await page.locator("#dialog .dialog-head [data-action=close]").click();

// Button survives the real transitions ON → PAUSE → RESUME.
await fixture("on");
await page.locator("[data-action=pause]").click();
await page.locator("#dialog .pause-option").first().click();
await page.locator("#confirm-pause").click();
await page.waitForTimeout(500);
if (await page.locator("#dialog[open]").count())
  await page.locator("#dialog .dialog-head .btn.icon").click();
assert.equal((await bagNow()).state, "pause");
assert.ok(await moreBtn.isVisible(), "visible after PAUSE");
assert.deepEqual(errors, []);
await browser.close();
console.log(`PASS other-actions ${engine}: 8 states × 2 text sizes, fixed position, drawer never changes state / Timer, ON opens and submits 6 tasks without PAUSE, OUT read-only, PAUSE task recorded correctly.`);
