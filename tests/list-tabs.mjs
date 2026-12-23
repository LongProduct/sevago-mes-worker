// Bag list header and navigation, both text sizes at 1024×600:
// - Search & Scan 48px (340px wide), keyboard / scanner targets 44×44, everything centred;
// - refresh, fullscreen, notifications, worker and account buttons 48px;
// - status tabs and "Yêu cầu của tôi" 48px, same size on hover, press and when active.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { systemLogin } from "./helpers.mjs";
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
const SEL = ".is-list .filters button, .is-list .list-tools > .btn:not(.icon)";
const measure = () =>
  p.evaluate((sel) => {
    const list = [...document.querySelectorAll(sel)].map((e) => {
      const s = getComputedStyle(e), r = e.getBoundingClientRect(), mid = r.top + r.height / 2;
      const parts = [...e.querySelectorAll(":scope > span:not([aria-hidden=true]), :scope > svg, .tab-count")]
        .filter((x) => x.getBoundingClientRect().width)
        .map((x) => { const q = x.getBoundingClientRect(); return Math.abs(q.top + q.height / 2 - mid); });
      return { text: e.innerText.replace(/\s+/g, " "), w: Math.round(r.width), h: r.height, min: s.minHeight, max: s.maxHeight, pad: s.padding, off: Math.max(0, ...parts) };
    });
    return { list, gap: getComputedStyle(document.querySelector(".filters")).gap, scroll: document.documentElement.scrollWidth > innerWidth, rows: Math.round(document.querySelector("#bag-rows").getBoundingClientRect().top) };
  }, SEL);
for (const mode of ["standard", "large"]) {
  await p.evaluate((m) => Sevago.Display.setMode(m), mode);
  await p.waitForTimeout(100);
  const r = await measure();
  assert.equal(r.list.length, 7, mode + " six tabs + Yêu cầu");
  for (const b of r.list) {
    assert.deepEqual([b.h, b.min, b.max, b.pad], [48, "48px", "48px", "8px 12px"], `${mode} ${b.text}`);
    assert.ok(b.off <= 1, `${mode} ${b.text} centred (${b.off}px)`);
  }
  assert.equal(r.gap, "4px");
  const h = await p.evaluate(() => {
    const box = (e) => e.getBoundingClientRect(), search = document.querySelector(".topbar .search-scan"), sr = box(search), mid = sr.top + sr.height / 2;
    const inner = [...search.querySelectorAll("input, .search-scan-icon, .btn.icon:not([hidden])")].map((e) => ({ name: e.getAttribute("aria-label") || e.tagName, w: box(e).width, h: box(e).height, off: Math.abs(box(e).top + box(e).height / 2 - mid) }));
    const others = [...document.querySelectorAll(".topbar .btn:not(.search-scan .btn), .topbar .profile, .topbar .sys-account-btn")].filter((e) => box(e).width).map((e) => ({ name: e.getAttribute("aria-label") || e.innerText, h: box(e).height, off: Math.abs(box(e).top + box(e).height / 2 - mid) }));
    return { h: sr.height, w: sr.width, sizing: getComputedStyle(search).boxSizing, inner, others };
  });
  assert.deepEqual([h.h, h.sizing], [48, "border-box"], mode + " search 48px");
  assert.ok(h.w > 330 && h.w <= 340, mode + " search width " + h.w);
  for (const x of h.inner) {
    assert.ok(x.off <= 1, `${mode} ${x.name} centred (${x.off}px)`);
    if (/bàn phím|Quét/.test(x.name)) assert.ok(x.w >= 44 && x.h >= 44, `${mode} ${x.name} ${x.w}×${x.h}`);
  }
  assert.ok(h.inner.filter((x) => /bàn phím|Quét/.test(x.name)).length === 2, mode + " keyboard + scanner buttons");
  assert.ok(h.others.length >= 5, mode + " header buttons");
  for (const x of h.others) assert.ok(x.h === 48 && x.off <= 1, `${mode} header ${x.name} ${x.h}px`);
  assert.equal(r.scroll, false, mode + " no horizontal scroll");
  // Hover, press and active state only change colour.
  const sizes = (x) => x.list.map((b) => b.w + "x" + b.h).join();
  const tab = p.locator('[data-filter="waiting"]');
  await tab.hover();
  assert.equal(sizes(await measure()), sizes(r), mode + " hover");
  await p.mouse.down();
  assert.equal(sizes(await measure()), sizes(r), mode + " pressed");
  await p.mouse.up();
  await p.waitForTimeout(150);
  assert.equal(await tab.getAttribute("aria-pressed"), "true");
  assert.equal(sizes(await measure()), sizes(r), mode + " active");
  await p.locator('[data-filter="all"]').click();
  await p.waitForTimeout(150);
}
assert.deepEqual(errors, []);
await browser.close();
console.log("list-tabs ok");
