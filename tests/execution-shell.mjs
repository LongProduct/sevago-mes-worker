// Bag Detail shell at 1024×600 (23/12/2026):
// - header = Home header (64px, padding 0 12px, gap 8px), every button 48px and centred;
// - worker switch: name + "Bậc nghề x/y" from the profile, no employee code, name only when missing;
// - action bar: no divider, page background, padding 8px 12px, gap 8px, buttons keep their height, 8px above the status bar;
// - stepper: four equal chevrons, the outlined step has an even line on every edge.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { systemLogin, openRow } from "./helpers.mjs";
const browser = await loadPlaywright()[process.env.BROWSER || "chromium"].launch();
const p = await browser.newPage({ viewport: { width: 1024, height: 600 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await p.goto(process.env.APP_URL || "http://127.0.0.1:4173/");
await systemLogin(p);
await p.locator("[name=employee]").fill("06312");
await p.locator("button[type=submit]").click();
await p.locator("#bag-rows").waitFor();
const header = () =>
  p.evaluate(() => {
    const t = document.querySelector(".topbar"), s = getComputedStyle(t), r = t.getBoundingClientRect(), mid = r.top + r.height / 2;
    const items = [...t.querySelectorAll(".btn:not(.search-scan .btn), .profile, .sys-account-btn")].filter((e) => e.getBoundingClientRect().width).map((e) => { const q = e.getBoundingClientRect(); return { name: e.getAttribute("aria-label") || e.innerText, h: q.height, off: Math.abs(q.top + q.height / 2 - mid) }; });
    const sw = t.querySelector(".worker-switch");
    return { h: r.height, pad: s.padding, gap: s.gap, items, lines: [...sw.querySelectorAll("strong, small")].map((e) => e.textContent), weight: getComputedStyle(sw.querySelector("strong")).fontWeight };
  });
const home = await header();
assert.deepEqual(home.lines, ["Thiên Bụt", "Bậc nghề 4/7"]);
assert.equal(home.weight, "600");
const KEY = "sevago-mes-worker-demo-v3";
for (const st of ["in", "ready", "on", "pause", "off", "out"]) {
  await p.evaluate(({ st, KEY }) => {
    const s = JSON.parse(localStorage.getItem(KEY)), now = Date.now();
    for (const x of s.bags) if (x.ownerId === "06312" && ["setup", "on", "pause", "pending"].includes(x.state)) x.state = "ready";
    const b = s.bags.find((x) => x.id === "381746438");
    Object.assign(b, { state: st, receivedAt: st === "in" ? null : now - 6e6, receivedQty: st === "in" ? null : b.qty, startedAt: ["in", "ready"].includes(st) ? null : now - 5e6, runMs: 4538e3, runSince: st === "on" ? now : null, pauseSince: st === "pause" ? now - 1e5 : null, reason: st === "pause" ? "Nghỉ giữa ca" : "", good: ["off", "out"].includes(st) ? b.qty : null, ng: ["off", "out"].includes(st) ? 0 : null, offAt: ["off", "out"].includes(st) ? now : null, outAt: st === "out" ? now : null });
    s.currentId = s.activeExecutionBagId = ["on", "pause"].includes(st) ? b.id : null;
    localStorage.setItem(KEY, JSON.stringify(s));
  }, { st, KEY });
  await p.reload();
  await p.locator("#bag-rows").waitFor();
  await openRow(p, "381746438");
  await p.locator(".exec-three").waitFor();
  const h = await header();
  assert.deepEqual([h.h, h.pad, h.gap], [home.h, home.pad, home.gap], st + " header = Home header");
  assert.equal(h.h, 64);
  for (const x of h.items) assert.ok(x.h === 48 && x.off <= 1, `${st} header ${x.name} ${x.h}px`);
  assert.deepEqual(h.lines, home.lines, st + " same worker switch");
  const m = await p.evaluate(() => {
    const bar = document.querySelector(".execution-action-bar"), s = getComputedStyle(bar), br = bar.getBoundingClientRect();
    const btns = [...bar.querySelectorAll(":scope > .btn")].map((e) => e.getBoundingClientRect());
    const foot = document.querySelector(".footer").getBoundingClientRect();
    const cols = Math.max(...[...document.querySelectorAll(".execution-column")].map((e) => e.getBoundingClientRect().bottom));
    const steps = [...document.querySelectorAll(".chevron-step")].map((e) => {
      const r = e.getBoundingClientRect(), i = e.querySelector(".chevron-inner").getBoundingClientRect();
      return { state: e.dataset.state, w: r.width, h: r.height, top: r.top, inner: [i.left - r.left, i.top - r.top, r.right - i.right, r.bottom - i.bottom], line: getComputedStyle(e).getPropertyValue("--chevron-line").trim(), outline: getComputedStyle(e).backgroundColor };
    });
    const gaps = steps.slice(1).map((s, i) => Math.round(document.querySelectorAll(".chevron-step")[i + 1].getBoundingClientRect().left - document.querySelectorAll(".chevron-step")[i].getBoundingClientRect().right));
    return { border: s.borderTopWidth, bg: s.backgroundColor, footBorder: getComputedStyle(document.querySelector(".footer")).borderTopWidth, pad: s.padding, gap: s.gap, left: btns[0].left, right: btns.at(-1).right, heights: btns.map((b) => b.height), toFoot: foot.top - Math.max(...btns.map((b) => b.bottom)), fromCols: Math.min(...btns.map((b) => b.top)) - cols, barBottom: br.bottom, footTop: foot.top, steps, gaps };
  });
  assert.deepEqual([m.pad, m.gap], ["8px 12px", "8px"], st + " action bar spacing");
  assert.deepEqual([m.border, m.bg, m.footBorder], ["0px", "rgba(0, 0, 0, 0)", "1px"], st + " no divider above the buttons, status bar line kept");
  assert.ok(Math.abs(m.left - 12) < 1 && Math.abs(m.right - 1012) < 1, `${st} buttons on the 12px edges ${m.left}–${m.right}`);
  assert.ok(m.heights.every((x) => x === 64), st + " buttons keep 64px");
  assert.ok(Math.abs(m.toFoot - 8) <= 1, `${st} 8px above the status bar (${m.toFoot})`);
  assert.ok(m.fromCols >= 7, `${st} buttons clear of the columns (${m.fromCols})`);
  assert.ok(m.barBottom <= m.footTop + 0.5, st + " bar never covers the status bar");
  assert.equal(m.steps.length, 4);
  assert.ok(m.steps.every((x) => x.h === 40 && Math.abs(x.w - m.steps[0].w) < 1 && x.top === m.steps[0].top), st + " four equal steps");
  assert.ok(m.gaps.every((g) => g === 4), st + " 4px between steps");
  for (const x of m.steps) {
    // The fill box covers the whole step; the outline width lives in the clip-path only.
    assert.deepEqual(x.inner.map(Math.round), [0, 0, 0, 0], `${st} ${x.state} fill box`);
    const outlined = ["ready", "warning"].includes(x.state);
    assert.equal(x.line, outlined ? "1.5px" : "0px", `${st} ${x.state} line`);
  }
  assert.ok(m.steps.some((x) => ["ready", "warning"].includes(x.state)) || ["on", "pause", "out"].includes(st), st + " has the outlined next step");
}
// Production-like profile without a grade: name only, never a made-up grade or the code.
await p.evaluate(() => { const w = Sevago.Mock.workers.find((x) => x.id === "06312"); delete w.skillGrade; delete w.skillGradeMax; });
await p.locator("[data-action=back]").first().click();
await p.locator("#bag-rows").waitFor();
const bare = await header();
assert.deepEqual(bare.lines, ["Thiên Bụt"]);
assert.equal(bare.items.find((x) => /Đổi người/.test(x.name)).h, 48);
assert.deepEqual(errors, []);
await browser.close();
console.log("execution-shell ok");
