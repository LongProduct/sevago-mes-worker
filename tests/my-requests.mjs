// My Requests page consistency (1024×600): same Global Header as Home
// (not the Bag Detail contextual header), page title row with the shared
// square Back button and no "Yêu cầu · n" button, Home system footer with
// device status dots + "Chế độ thử · <version>". Request cards unchanged.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { login } from "./helpers.mjs";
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

const measure = () =>
  page.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [
        Math.round(r.left),
        Math.round(r.top),
        Math.round(r.width),
        Math.round(r.height),
      ];
    };
    const h = document.querySelector(".topbar");
    const f = document.querySelector("footer.footer");
    return {
      variant: h.dataset.variant || "list",
      header: box(h),
      parts: [
        ".brand",
        ".location",
        ".search-scan",
        "[data-action=refresh]",
        "[data-action=fullscreen]",
        "[data-action=notifications]",
        ".worker-switch",
        ".sys-account-btn",
      ].map((s) => box(h.querySelector(s))),
      padding: getComputedStyle(h).padding,
      clearVisible: !!h.querySelector("[data-action=clear-search]")
        ?.offsetParent,
      footer: box(f),
      pills: [...f.querySelectorAll(".device-pill")].map((p) => ({
        text: p.innerText.replace(/\s+/g, " ").trim(),
        dot:
          !!p.querySelector("i") &&
          p.querySelector("i").getBoundingClientRect().width > 0,
      })),
      demo: f.querySelector(".footer-demo")?.innerText.trim(),
      demoH: box(f.querySelector(".footer-demo"))?.[3],
      oldFooter: !!f.querySelector(".footer-location"),
      docScroll:
        document.documentElement.scrollHeight > innerHeight ||
        document.documentElement.scrollWidth > innerWidth,
    };
  });

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await login(page);
// Two open requests from the existing request model (cards must render as before).
await page.evaluate((key) => {
  const s = JSON.parse(localStorage.getItem(key)),
    b = s.bags.find((x) => x.workerId === "06312") || s.bags[0],
    now = Date.now();
  s.requests.push(
    {
      id: "YC-801",
      workerId: "06312",
      bagId: b.id,
      type: "material",
      title: "Cấp nguyên liệu",
      reason: "Bổ sung",
      note: "",
      at: now - 60000,
      status: "waiting",
    },
    {
      id: "YC-802",
      workerId: "06312",
      bagId: b.id,
      type: "return",
      title: "Đổi trả",
      reason: "Lỗi",
      note: "",
      at: now,
      status: "done",
    },
  );
  localStorage.setItem(key, JSON.stringify(s));
}, key);
await page.reload();
await page.locator("#bag-rows").waitFor();
const home = await measure();

await page.locator(".list-tools [data-action=requests]").click();
await page.locator(".requests-page").waitFor();
const req = await measure();
if (shots) await page.screenshot({ path: `${shots}/my-requests.png` });

// 1. Global Header = Home header.
assert.equal(req.variant, "list", "Global Header, not the Bag Detail header");
assert.equal(await page.locator(".topbar-execution").count(), 0);
assert.deepEqual(req.header, home.header, "same header box");
assert.equal(req.padding, home.padding, "same header padding");
req.parts.forEach((p, i) => {
  assert.ok(p, "header part " + i + " present");
  assert.deepEqual(
    p,
    home.parts[i],
    "header part " + i + " same size / position",
  );
});
assert.equal(req.clearVisible, false, "empty search hides the clear button");
assert.equal(await page.locator(".topbar").count(), 1, "no extra page header");

// 2. Page title row.
const title = await page.evaluate(() => {
  const back = document.querySelector(
      ".requests-page .page-copy [data-action=back]",
    ),
    h1 = document.querySelector(".requests-page .page-copy h1"),
    b = back.getBoundingClientRect(),
    t = h1.getBoundingClientRect(),
    cs = getComputedStyle(back);
  return {
    text: h1.innerText.trim(),
    back: [Math.round(b.width), Math.round(b.height)],
    radius: cs.borderRadius,
    arrow: back.querySelectorAll("svg").length,
    sharedClass: back.classList.contains("header-back"),
    label: back.getAttribute("aria-label"),
    centerDelta: Math.abs(b.top + b.height / 2 - (t.top + t.height / 2)),
    requestsBtn: document.querySelectorAll(
      ".requests-page [data-action=requests]",
    ).length,
    topbarRequests: document.querySelectorAll(".topbar [data-action=requests]")
      .length,
  };
});
assert.equal(title.text, "Yêu cầu của tôi");
assert.deepEqual(title.back, [44, 44], "square back button");
assert.equal(title.radius, "8px");
assert.equal(title.arrow, 1, "Arrow Left icon");
assert.ok(title.sharedClass, "shared Back Button component");
assert.ok(
  title.centerDelta <= 2,
  "back + title vertically centred " + title.centerDelta,
);
assert.equal(title.requestsBtn, 0, "no Yêu cầu · n button on its own page");

// 3. Home system footer.
assert.equal(req.oldFooter, false, "old v3 footer removed");
assert.equal(req.footer[3], home.footer[3], "footer height = Home");
assert.deepEqual(
  req.pills.map((p) => p.text.split(" ")[0]),
  ["MES", "Scanner", "Cân"],
);
assert.deepEqual(req.pills, home.pills, "same device status + dots as Home");
assert.ok(
  req.pills.every((p) => p.dot),
  "status dots",
);
assert.equal(req.demo, home.demo, "same Chế độ thử · version as Home");
assert.match(req.demo, /^Chế độ thử · v[\w.-]+$/);
assert.equal(req.docScroll, false, "fits 1024×600");

// 4. Content unchanged: cards, badges, detail.
const cards = await page.evaluate(() =>
  [...document.querySelectorAll(".request-card")].map((c) => ({
    text: c.querySelector("strong").innerText,
    badge: c.querySelector(".badge").className,
  })),
);
assert.deepEqual(
  cards.map((c) => c.text.split(" · ")[0]),
  ["YC-802", "YC-801"],
);
assert.match(cards[0].badge, /success/);
assert.match(cards[1].badge, /warning/);
await page.locator(".request-card").first().click();
await page.locator("#dialog[open]").waitFor();
await page.keyboard.press("Escape");
await page.waitForTimeout(150);
if (await page.locator("#dialog[open]").count())
  await page.locator("#dialog [data-action=close]").first().click();

// Footer device strip still opens the Device Center page (same as Home).
await page.locator("footer [data-action=devices]").click();
await page.waitForFunction(
  () =>
    !document.querySelector(".requests-page") &&
    document.querySelector(".support-page"),
);
await page.locator(".support-page [data-action=back]").first().click();
await page.locator("#bag-rows").waitFor();
await page.locator(".list-tools [data-action=requests]").click();
await page.locator(".requests-page").waitFor();

// Back → Home, header unchanged.
await page.locator(".requests-page [data-action=back]").click();
await page.locator("#bag-rows").waitFor();
assert.deepEqual((await measure()).header, home.header);

assert.deepEqual(errors, [], "no console errors");
await browser.close();
console.log(
  `PASS My Requests (${engine}): Home Global Header (56px, same parts/positions), title row with shared 44px Back + no Yêu cầu button, Home system footer (${req.footer[3]}px, MES/Scanner/Cân dots, "${req.demo}"), cards/badges/detail unchanged, fits 1024×600, no console errors.`,
);
