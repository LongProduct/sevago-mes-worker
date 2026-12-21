// Demo login per station: one account and own workers for each station.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import { openRow } from "./helpers.mjs";
const engine = process.env.BROWSER || "chromium",
  shots = process.env.SHOT_DIR || "",
  key = "sevago-mes-worker-demo-v3";
const browser = await loadPlaywright()[engine].launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1024, height: 600 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(process.env.APP_URL || "http://127.0.0.1:4173/");
const S = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key),
  tap = (a, v) => page.locator(`[data-action="${a}"]${v ? `[data-value="${v}"]` : ""}`).first().click();
const fits = async (label) => {
  for (const mode of ["large", "standard"]) {
    await page.evaluate((m) => Sevago.Display.setMode(m), mode);
    await page.waitForTimeout(100);
    const bad = await page.evaluate(() => {
      const out = [...document.querySelectorAll(".login-brand *, .login-form button")].filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width && !e.closest("svg") && (r.top < 0 || r.bottom > innerHeight || r.left < 0 || (e.closest(".login-brand") && r.right > document.querySelector(".login-brand").getBoundingClientRect().right));
      }).map((e) => e.className + e.textContent.slice(0, 30));
      for (const b of document.querySelectorAll(".demo-pick button")) if (b.offsetHeight < 44 || b.scrollWidth > b.clientWidth) out.push("button " + b.textContent);
      for (const e of document.querySelectorAll(".demo-pick :is(p,small,strong)")) if (getComputedStyle(e).color.match(/\d+/g)[0] < 190) out.push("dark text " + e.textContent);
      if (document.documentElement.scrollHeight > innerHeight) out.push("scroll");
      return out;
    });
    assert.deepEqual(bad, [], label + " " + mode);
  }
  if (shots) await page.screenshot({ path: `${shots}/login-${engine}-${label}.png` });
};
const stations = [
  ["giacong.demo", "B4", { "06312": 30, "05679": 16, "00887": 12, "01001": 4 }, "03101"],
  ["wax.demo", "K6-1164031366-0002", { "03101": 6, "03102": 4 }, "06312"],
  ["stone.demo", "WC-0137", { "02468": 5 }, "06312"],
  ["ducmay.demo", "WC-M01", { "04201": 4 }, "06312"],
];
await page.locator(".demo-pick").waitFor();
await fits("step1");
for (const [account, wc, workers, other] of stations) {
  await tap("demo-station", account);
  await page.locator("#employee-code").waitFor();
  let s = await S();
  assert.equal(s.settings.device.wc, wc);
  assert.equal(s.authSession.account, account);
  assert.ok(!JSON.stringify(s).includes("123456"), "password never stored");
  await fits("step2-" + account);
  // A worker of another station is refused here.
  await page.locator("#employee-code").fill(other);
  await page.locator(".login-submit").click();
  await page.locator("#login-error").filter({ hasText: /chưa có quyền/ }).waitFor();
  for (const [id, bags] of Object.entries(workers)) {
    await tap("demo-worker", id);
    await page.locator("#bag-rows").waitFor();
    s = await S();
    assert.equal(s.auth.workerId, id);
    assert.equal(await page.locator(".bag-task").count(), bags, id);
    if (shots) await page.screenshot({ path: `${shots}/list-${engine}-${id}.png` });
    await tap("switch");
    await page.locator("#employee-code").waitFor();
  }
  await tap("demo-station-change");
  await page.locator("#auth-account").waitFor();
}
// The new stations run a Bag: scan → (SETUP) → ON → PAUSE.
for (const [account, worker, id] of [["wax.demo", "03101", "WAX-A-01"], ["ducmay.demo", "04201", "DUC-01"]]) {
  await tap("demo-station", account);
  await tap("demo-worker", worker);
  await page.locator("#bag-rows").waitFor();
  await openRow(page, id);
  await page.locator(".execution-action-bar").waitFor();
  const state = async () => (await S()).bags.find((b) => b.id === id).state;
  for (let i = 0; i < 4 && (await state()) !== "on"; i++) {
    await page.locator(".execution-action-bar .btn.primary, .execution-action-bar .btn[data-intent]").last().click();
    await page.waitForTimeout(700);
    if (await page.locator("#dialog[open] .dialog-foot .btn.primary").count()) {
      await page.locator("#dialog[open] .dialog-foot .btn.primary").click();
      await page.waitForTimeout(700);
    }
  }
  assert.equal(await state(), "on", id);
  if (shots) await page.screenshot({ path: `${shots}/on-${engine}-${id}.png` });
  await tap("pause");
  await page.locator("#dialog .pause-option").first().click();
  await page.locator("#confirm-pause").click();
  await page.waitForTimeout(600);
  assert.equal(await state(), "pause", id);
  if (await page.locator("#dialog[open]").count()) await page.locator("#dialog .dialog-head .btn.icon").click();
  await tap("switch");
  await tap("demo-station-change");
  await page.locator("#auth-account").waitFor();
}
// Nobody offered on the demo login gets stuck at the last step: OFF → OUT.
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.locator("#auth-account").waitFor();
for (const [account, , workers] of stations) {
  await tap("demo-station", account);
  for (const id of Object.keys(workers)) {
    await tap("demo-worker", id);
    await page.locator("#bag-rows").waitFor();
    const bagId = await page.evaluate(
      ({ key, id }) => {
        const s = JSON.parse(localStorage.getItem(key)),
          now = Date.now(),
          wc = s.settings.device.wc,
          b = s.bags.find((x) => x.ownerId === id && x.wc === wc && ["ready", "in"].includes(x.state) && x.valid !== false);
        // One Bag at a time: a demo Bag that is already running would keep this one read-only.
        for (const x of s.bags)
          if (x !== b && x.ownerId === id && ["setup", "on", "pause", "pending"].includes(x.state)) Object.assign(x, { state: "ready", runSince: null });
        s.currentId = s.activeExecutionBagId = null;
        Object.assign(b, { state: "off", receivedQty: b.qty, receivedAt: now - 9e5, startedAt: now - 6e5, offAt: now - 6e4, runMs: 54e4, good: b.qty, ng: 0 });
        localStorage.setItem(key, JSON.stringify(s));
        return b.id;
      },
      { key, id },
    );
    await page.reload();
    await page.locator("#bag-rows").waitFor();
    await page.locator("[data-action=filter][data-filter=all], [role=tab]").first().click();
    await openRow(page, bagId);
    // Gia công: the station scale comes first.
    if (await page.locator(".execution-action-bar [data-action=weigh]").count()) {
      await page.locator(".execution-action-bar [data-action=weigh]").click();
      await page.locator("#dialog[open] [type=submit]").waitFor();
      if (shots) await page.screenshot({ path: `${shots}/out0-${engine}-${id}.png` });
      await page.locator("#dialog [data-action=tare]").click();
      await page.locator("#dialog [data-action=read-scale]").click();
      await page.locator("#scale-status").filter({ hasText: /Ổn định/ }).waitFor();
      await page.locator("#dialog [type=submit]").click();
      await page.waitForTimeout(900);
    }
    await page.locator(".execution-action-bar [data-action=handoff]").click();
    await page.locator("#dialog[open]").waitFor();
    if (await page.locator("#dialog[data-drawer=mc]").count()) {
      if (shots) await page.screenshot({ path: `${shots}/out1-${engine}-${id}.png` });
      const row = page.locator(`[data-action=mc-confirm-one][data-bag="${bagId}"]`);
      await row.waitFor();
      await page.waitForTimeout(200);
      if (shots) await page.screenshot({ path: `${shots}/out2-${engine}-${id}.png` });
      await row.click();
    } else {
      if (shots) await page.screenshot({ path: `${shots}/out1-${engine}-${id}.png` });
      if (await page.locator("#f-mcSupervisor").count()) {
        assert.ok(await page.locator("#confirm-out").isDisabled(), "MC code still required");
        await tap("demo-mc-card");
        if (shots) await page.screenshot({ path: `${shots}/out2-${engine}-${id}.png` });
      }
      await page.locator("#dialog [type=submit]").click();
    }
    await page.waitForTimeout(900);
    if (shots) await page.screenshot({ path: `${shots}/out3-${engine}-${id}.png` });
    assert.equal((await S()).bags.find((b) => b.id === bagId).state, "out", `${account} ${id} ${bagId}`);
    if (await page.locator("#dialog[open]").count()) await page.locator("#dialog .dialog-head .btn.icon").click();
    await tap("switch");
    await page.locator("#employee-code").waitFor();
  }
  await tap("demo-station-change");
  await page.locator("#auth-account").waitFor();
}
// The account can also be typed.
await page.locator("#auth-account").fill("stone.demo");
await page.locator("#auth-password").fill("123456");
await page.locator(".auth-form .login-submit").click();
await page.locator("#employee-code").waitFor();
assert.equal((await S()).settings.device.wc, "WC-0137");
// Never shown outside demo mode.
await page.evaluate((k) => {
  const s = JSON.parse(localStorage.getItem(k));
  s.settings.demoMode = false;
  localStorage.setItem(k, JSON.stringify(s));
}, key);
await page.reload();
await page.locator("#employee-code").waitFor();
assert.equal(await page.locator(".demo-pick, .login-demo").count(), 0);
assert.deepEqual(errors, []);
await browser.close();
console.log(`PASS demo-stations ${engine}: 4 station accounts, 8 workers, refused across stations, everyone reaches OUT, hidden outside demo mode.`);
