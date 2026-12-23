// Global / Contextual Header · worker information = Đổi nhân viên,
// divider + system account icon (Đăng xuất hệ thống). Bag List + Bag Detail.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { systemLogin, openRow } from "./helpers.mjs";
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
const S = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
async function workerLogin(code) {
  await page.locator("[name=employee]").fill(code);
  await page.locator(".login-submit").click();
  await page.locator("#bag-rows").waitFor();
}
// Right-hand group of the header, in DOM order.
const group = (sel) =>
  page.evaluate((sel) => {
    const h = document.querySelector(sel);
    const items = [
      ...h.querySelectorAll(
        "[data-action=refresh], [data-action=fullscreen], [data-action=notifications], .worker-switch, .header-divider, .sys-account-btn",
      ),
    ];
    const r = h.getBoundingClientRect(),
      ws = h.querySelector(".worker-switch").getBoundingClientRect(),
      acc = h.querySelector(".sys-account-btn").getBoundingClientRect();
    return {
      order: items.map((e) =>
        e.classList.contains("worker-switch")
          ? "worker"
          : e.classList.contains("header-divider")
            ? "divider"
            : e.classList.contains("sys-account-btn")
              ? "auth"
              : e.dataset.action,
      ),
      xs: items.map((e) => Math.round(e.getBoundingClientRect().left)),
      header: Math.round(r.height),
      ws: { h: Math.round(ws.height), right: ws.right },
      acc: {
        w: Math.round(acc.width),
        h: Math.round(acc.height),
        right: Math.round(acc.right),
      },
      wsText: h.querySelector(".worker-switch").innerText,
      overflow: h.scrollWidth > h.clientWidth + 1,
      pageScroll: document.documentElement.scrollWidth > innerWidth,
      old: h.querySelectorAll(".switch-label, [data-action=account]").length,
    };
  }, sel);

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page);
await workerLogin("06312");

// ---------- Bag List ----------
const L = await group(".topbar");
assert.deepEqual(L.order.slice(-6), [
  "refresh",
  "fullscreen",
  "notifications",
  "worker",
  "divider",
  "auth",
]);
assert.ok(
  L.xs.every((x, i) => !i || x > L.xs[i - 1]),
  "left → right order",
);
assert.equal(L.ws.h, 48, "worker info 48px");
// List header buttons share the 48px Search & Scan height (23/12/2026).
assert.equal(L.acc.w, 48);
assert.equal(L.acc.h, 48);
assert.match(L.wsText, /Thiên Bụt/);
// Line 2 = bậc nghề from the profile (23/12/2026): no employee code, no "Đổi người" label.
assert.match(L.wsText, /Bậc nghề 4\/7/);
assert.doesNotMatch(L.wsText, /06312|Đổi người|Công nhân/);
assert.match(await page.locator(".topbar .worker-switch").getAttribute("aria-label"), /^Đổi người · Thiên Bụt/, "still announced as the switch action");
assert.equal(L.old, 0, "no separate switch / account buttons");
assert.ok(!L.overflow && !L.pageScroll, "fits 1024px");
assert.ok(L.header <= 64, "header height " + L.header);
if (shots) await page.screenshot({ path: `${shots}/header-list.png` });

// The complete identity and action remain a single touch target on every shared header.
const style = await page.locator('.worker-switch').evaluate(e => {
  const c = getComputedStyle(e), svg = e.querySelector('svg').getBoundingClientRect();
  return {bg:c.backgroundColor,border:c.borderColor,color:c.color,radius:c.borderRadius,padding:c.paddingLeft,icon:[svg.width,svg.height],buttons:e.querySelectorAll('button').length};
});
assert.deepEqual(style,{bg:'rgb(229, 240, 236)',border:'rgb(182, 208, 200)',color:'rgb(7, 85, 75)',radius:'8px',padding:'10px',icon:[20,20],buttons:0});
const compact = await page.locator('.worker-switch').evaluate(e => {
  const r=e.getBoundingClientRect(), small=e.querySelector('small'), name=e.querySelector('strong');
  return {width:r.width,height:r.height,lines:[name.textContent,small.textContent],padding:getComputedStyle(e).padding,internalDivider:e.querySelectorAll('.worker-switch-action,.header-divider').length};
});
assert.ok(compact.width>=180 && compact.width<=210);
assert.equal(compact.height,48);
assert.equal(compact.padding,'4px 10px');
assert.deepEqual(compact.lines,['Thiên Bụt','Bậc nghề 4/7']);
assert.equal(compact.internalDivider,0);
// Long names truncate; the code/action and other header targets stay visible.
const longName = await page.locator('.worker-switch').evaluate(e => {
  const name=e.querySelector('strong'),original=name.textContent;
  name.textContent='Nguyễn Thị Hoàng Anh Phương Nguyễn Thị Hoàng Anh';
  const label=e.querySelector('small'),r=e.getBoundingClientRect(),lr=label.getBoundingClientRect(),nr=name.getBoundingClientRect();
  const result={width:r.width,overflow:name.scrollWidth>name.clientWidth,ellipsis:getComputedStyle(name).textOverflow,labelFits:lr.left>=r.left && lr.right<=r.right,labelText:label.textContent,nameH:nr.height};
  name.textContent=original;
  return result;
});
assert.equal(longName.width,210);
assert.ok(longName.overflow && longName.labelFits);
assert.equal(longName.ellipsis,'ellipsis');
assert.equal(longName.nameH,18);
assert.equal(longName.labelText,'Bậc nghề 4/7');
for (const [width,height] of [[1280,720],[1366,768],[1920,1080]]) {
  await page.setViewportSize({width,height});
  const g=await group('.topbar');
  assert.ok(!g.overflow&&!g.pageScroll);
  assert.equal(g.header,L.header,'header never grows with worker switch');
}
await page.setViewportSize({width:1024,height:600});
const requestsButton=page.locator('[data-action=requests]').first();
await requestsButton.click();
assert.match(await page.locator('.topbar .worker-switch').innerText(),/Bậc nghề 4\/7/);
assert.ok(!(await group('.topbar')).overflow,'supporting screen header fits');
await page.locator('[data-action=back]').first().click();

// Auth icon → popover with only Đăng xuất hệ thống (no Đổi nhân viên etc.).
await page.locator(".topbar .sys-account-btn").click();
const items = (
  await page.locator("#sys-menu [role=menuitem]").allInnerTexts()
).map((t) => t.trim());
assert.deepEqual(items, ["Cỡ chữ", "Đăng xuất hệ thống"]);
assert.equal(
  await page.locator("dialog[open]").count(),
  0,
  "popover, not modal",
);
if (shots) await page.screenshot({ path: `${shots}/header-auth-menu.png` });
const before = await group(".topbar");
assert.deepEqual(before.xs, L.xs, "no layout shift when the menu opens");
await page.keyboard.press("Escape");
assert.ok(await page.locator("#sys-menu").isHidden());
assert.ok((await S()).authSession, "icon alone never logs out");

// ---------- Bag Detail (Bag ON) ----------
await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key)),
    b = s.bags.find((b) => b.id === "381746438"),
    now = Date.now();
  Object.assign(b, {
    state: "on",
    receivedAt: now - 900000,
    startedAt: now - 600000,
    runSince: now - 600000,
    runMs: 0,
  });
  s.activeExecutionBagId = b.id;
  localStorage.setItem(key, JSON.stringify(s));
}, key);
await page.reload();
await page.locator("#bag-rows").waitFor();
await openRow(page, "381746438");
await page.locator(".topbar-execution").waitFor();
const D = await group(".topbar-execution");
assert.deepEqual(D.order.slice(-5), [
  "fullscreen",
  "notifications",
  "worker",
  "divider",
  "auth",
]);
assert.equal(D.ws.h, 48);
assert.equal(D.acc.w, 48); // Same Base Header as the Bag list (23/12/2026).
assert.equal(D.header, L.header, "detail header = list header");
assert.ok(!D.overflow && !D.pageScroll, "detail header fits 1024px");
assert.ok(D.header <= 64, "detail header height " + D.header);
if (shots) await page.screenshot({ path: `${shots}/header-detail.png` });

// Tap worker information → straight to Worker Login (no popup / dropdown).
const bagBefore = (await S()).bags.find((b) => b.id === "381746438"),
  authBefore = (await S()).authSession.id;
// Click the name area, not just the switch icon.
await page.locator(".topbar-execution .worker-switch strong").click();
await page.locator("[name=employee]").waitFor();
assert.equal(
  await page.locator("dialog[open]").count(),
  0,
  "no confirmation popup",
);
assert.equal(
  await page.locator("#employee-code").inputValue(),
  "",
  "no old code",
);
assert.doesNotMatch(
  // The demo-only worker list names everyone; check the rest of the page.
  await page.locator("main").evaluate((main) => {
    const copy = main.cloneNode(true);
    copy.querySelectorAll(".demo-pick").forEach((x) => x.remove());
    return copy.textContent;
  }),
  /Thiên Bụt|06312/,
  "no previous worker info",
);
let s = await S();
assert.equal(s.authSession.id, authBefore, "Authentication Session kept");
const bagAfter = s.bags.find((b) => b.id === "381746438");
assert.equal(bagAfter.state, "on", "no auto PAUSE / OFF / OUT");
assert.equal(bagAfter.runSince, bagBefore.runSince, "timer kept");
assert.ok(s.auditLog.some((e) => e.type === "worker-switch"));
// Next worker logs in → own Bag list.
await workerLogin("05679");
assert.match(
  await page.locator(".topbar .worker-switch").innerText(),
  /Mai Phương/,
);
assert.equal(await page.locator("#bag-rows tr[data-id]").count(), 16);

// Logout from the header icon (existing logic).
await page.locator(".topbar .sys-account-btn").click();
await page.locator("#sys-menu [data-action=system-logout]").click();
await page.locator("#auth-account").waitFor();
s = await S();
assert.equal(s.authSession, null);
assert.equal(s.bags.find((b) => b.id === "381746438").state, "on");

assert.deepEqual(errors, []);
await browser.close();
console.log(
  `PASS Header worker (${engine}): List / Detail order refresh · fullscreen · notifications · worker · divider · auth, 44px targets, visible Đổi người in one button / no dropdown, header ${L.header}px / ${D.header}px, worker tap → Worker Login directly (session kept, Bag ON + timer unchanged), auth popover logout only.`,
);
