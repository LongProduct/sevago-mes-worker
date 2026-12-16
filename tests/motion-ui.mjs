// Motion runs only on real changes, can be turned off, and the Bag screen shows no empty information.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { openRow, systemLogin } from "./helpers.mjs";
const engine = process.env.BROWSER || "chromium",
  shots = process.env.SHOT_DIR || "",
  key = "sevago-mes-worker-demo-v3",
  ID = "381746438";
const browser = await loadPlaywright()[engine].launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1024, height: 600 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
// Record every Web Animation started by the motion module.
await page.addInitScript(() => {
  window.__fx = [];
  const run = Element.prototype.animate;
  Element.prototype.animate = function (...a) {
    window.__fx.push({ el: String(this.className.baseVal ?? this.className), id: this.dataset?.id, frames: a[0] });
    return run.apply(this, a);
  };
});
const fx = async () => page.evaluate(() => window.__fx.splice(0));
const S = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const shot = async (n) => {
  if (!shots) return;
  await page.waitForTimeout(500);
  for (const m of ["standard", "large"]) {
    await page.evaluate((x) => Sevago.Display.setMode(x), m);
    await page.screenshot({ path: `${shots}/motion-${engine}-${n}-${m}.png` });
  }
  await page.evaluate(() => Sevago.Display.setMode("standard"));
};
async function fixture(state, extra = {}) {
  await page.evaluate(
    ({ key, ID, state, extra }) => {
      const s = JSON.parse(localStorage.getItem(key)),
        b = s.bags.find((x) => x.id === ID),
        now = Date.now();
      for (const x of s.bags)
        if (x.id !== ID && x.ownerId === b.ownerId && ["setup", "on", "pause", "pending"].includes(x.state)) x.state = "ready";
      Object.assign(b, {
        state, receivedAt: now - 5e6, receivedQty: b.qty, startedAt: now - 26e5, runMs: 2538e3,
        runSince: state === "on" ? now : null, pauseSince: state === "pause" ? now - 191e3 : null,
        pauseMs: 0, pendingMs: 0, reason: state === "pause" ? "Chờ vật liệu" : "", good: b.qty, ng: 0,
        offAt: state === "off" ? now : null, weighing: null, blockingRequest: null,
      }, extra);
      s.currentId = ["off", "ready"].includes(state) ? null : ID;
      (s.scanSessions ||= {});
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, ID, state, extra },
  );
  await page.reload();
  await openRow(page, ID);
  await page.locator(".exec-v6").waitFor();
  await page.waitForTimeout(450);
}
const strip = () => page.locator(".time-strip dt").allInnerTexts();

await page.goto(process.env.APP_URL || "http://127.0.0.1:4173/");
await systemLogin(page);
await page.locator("[name=employee]").fill("06312");
await page.locator("button[type=submit]").click();
await page.locator("#bag-rows").waitFor();

// 1. List: staggered on entry and on another tab, silent on redraw and on typing.
let f = await fx();
assert.ok(f.filter((x) => /bag-task/.test(x.el)).length >= 4, "list entry animates rows");
await page.waitForTimeout(1500);
await fx();
await page.locator("[data-action=refresh]").first().click().catch(() => {});
await page.waitForTimeout(400);
assert.deepEqual(await fx(), [], "same list redrawn: no motion");
await page.locator("#bag-search").fill("38");
assert.deepEqual(await fx(), [], "typing: no motion");
await page.locator("#bag-search").fill("");
await page.locator('[data-action=filter][data-filter="waiting"]').click();
assert.ok((await fx()).length, "another tab animates");
await page.locator('[data-action=filter][data-filter="all"]').click();
await shot("list");

// 2. ON: no duplicate label, no zero Pending, no empty standard time.
await fixture("on");
assert.equal(await page.locator(".state-live").count(), 1);
assert.doesNotMatch(await page.locator(".state-panel").innerText(), /Thời gian gia công/);
let labels = await strip();
assert.deepEqual(labels.slice(0, 2), ["Bắt đầu", "Tạm dừng"]);
assert.ok(!labels.includes("Pending"));
assert.ok(!(await page.locator(".time-strip dd").allInnerTexts()).includes("—"));
await shot("on");
await fixture("on", { pendingMs: 65000, standardMs: 36e5 });
assert.deepEqual(await strip(), ["Bắt đầu", "Tạm dừng", "Pending", "Tiêu chuẩn"], "real data is shown");
await shot("on-full");

// 3. A redraw without change stays still; the change of state animates once.
await fixture("pause");
assert.equal(await page.locator(".state-live").count(), 0, "PAUSE is still");
await shot("pause");
await fx();
await page.locator("[data-action=resume]").click();
await page.locator('.exec-v6[data-state="on"]').waitFor();
f = await fx();
assert.equal(f.filter((x) => /state-panel/.test(x.el)).length >= 1, true, "state panel eases in");
assert.ok(f.some((x) => /btn/.test(x.el)), "buttons ease in");
await page.waitForTimeout(450);
assert.equal(await page.locator(".state-panel").evaluate((e) => getComputedStyle(e).opacity), "1");

// 4. Back to the list: the Bag that changed is marked.
await fx();
await page.locator(".topbar [data-action=back]").click();
await page.locator("#bag-rows").waitFor();
f = await fx();
assert.ok(f.some((x) => x.id === ID && x.frames[0].backgroundColor), "changed Bag flashes");
assert.equal(f.filter((x) => x.frames[0].backgroundColor).length, 1, "only that Bag");

// 5. OFF: required weighing leads, then OUT leads; the buttons keep their places.
await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.settings.requireOutputScale = true; localStorage.setItem(k, JSON.stringify(s)); }, key);
await fixture("off");
const bar = () => page.locator(".execution-action-bar > .btn").evaluateAll((bs) =>
  bs.map((b) => ({ a: b.dataset.action, lead: b.classList.contains("primary"), w: b.offsetWidth, x: b.offsetLeft })));
const before = await bar();
await shot("off");
const required = await page.evaluate(() => /Bắt buộc cân/.test(document.querySelector(".state-panel").innerText));
assert.ok(required, "fixture: weighing required");
assert.deepEqual(before.map((x) => [x.a, x.lead]), [["weigh", true], ["handoff", false]]);
assert.ok(before[0].w > before[1].w);
await fixture("off", { weighing: { output: 12.4, at: Date.now() } });
const after = await bar();
assert.deepEqual(after.map((x) => [x.a, x.lead]), [["weigh", false], ["handoff", true]]);
await shot("off-weighed");

// 6. Motion off in settings, and the OS preference: nothing moves.
await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.settings.motion = false; localStorage.setItem(k, JSON.stringify(s)); }, key);
await fixture("on");
assert.deepEqual(await fx(), [], "setting off");
assert.equal(await page.locator(".state-live").evaluate((e) => getComputedStyle(e).animationName), "none");
await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.settings.motion = true; localStorage.setItem(k, JSON.stringify(s)); }, key);
await page.emulateMedia({ reducedMotion: "reduce" });
await fixture("on");
assert.deepEqual(await fx(), [], "prefers-reduced-motion");
assert.equal(await page.locator(".state-live").evaluate((e) => getComputedStyle(e).animationName), "none");
// Nothing overflows in either text size.
for (const m of ["standard", "large"]) {
  await page.evaluate((x) => Sevago.Display.setMode(x), m);
  const over = await page.evaluate(() => [document.documentElement, document.querySelector(".execution-surface"), document.querySelector(".state-panel")].map((e) => Math.max(e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth)));
  assert.ok(over.every((n) => n <= 1), m + " overflow " + over);
}
assert.deepEqual(errors, []);
console.log(`PASS motion-ui ${engine}`);
await browser.close();
