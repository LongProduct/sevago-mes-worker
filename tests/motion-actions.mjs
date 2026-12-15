// Animated Execution Stepper + semantic Action Bar (1024 × 600).
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
import {
  openRow,
  openIncomingList,
  hidScan,
  systemLogin,
  runAction,
} from "./helpers.mjs";
const pw = loadPlaywright(),
  engine = process.env.BROWSER || "chromium";
const browser = await pw[engine].launch({
  headless: true,
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
});
const context = await browser.newContext({
  viewport: { width: 1024, height: 600 },
  ...(engine === "chromium" ? { hasTouch: true } : {}),
});
const page = await context.newPage();
const url = process.env.APP_URL || "http://127.0.0.1:4173/";
const shots = process.env.SHOT_DIR || "/tmp";
const key = "sevago-mes-worker-demo-v3";
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const S = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const bag = async () => (await S()).bags.find((b) => b.id === "381746438");
const A = async (a) => {
  await page.locator(`[data-action="${a}"]`).first().click();
  await page.waitForTimeout(120);
};
const submit = async (name) => {
  await page.getByRole("button", { name, exact: true }).click();
  await page.waitForTimeout(400);
};
// Snapshot of the stepper as rendered from the Bag state.
const stepper = () =>
  page.evaluate(() => {
    const steps = [...document.querySelectorAll(".chevron-step")];
    return {
      height: document
        .querySelector(".execution-chevron")
        .getBoundingClientRect().height,
      rect: JSON.stringify(
        document.querySelector(".execution-chevron").getBoundingClientRect(),
      ),
      modes: steps.map((s) => s.dataset.step + ":" + s.dataset.state),
      moving: steps
        .filter(
          (s) =>
            getComputedStyle(s.querySelector(".chevron-inner"), "::before")
              .animationName === "chevron-flow",
        )
        .map((s) => s.dataset.step),
      label:
        document.querySelector(
          '.chevron-step[aria-current="step"] .chevron-state',
        )?.innerText || "",
      bg: Object.fromEntries(
        steps.map((s) => [
          s.dataset.step,
          getComputedStyle(s.querySelector(".chevron-inner")).backgroundColor,
        ]),
      ),
      textFixed: steps.every(
        (s) =>
          getComputedStyle(s.querySelector("strong")).position === "relative",
      ),
      pe: steps.map(
        (s) =>
          getComputedStyle(s.querySelector(".chevron-inner"), "::before")
            .pointerEvents,
      ),
    };
  });
const bar = () =>
  page.evaluate(() =>
    [...document.querySelectorAll(".execution-action-bar > .btn")].map((b) => {
      const cs = getComputedStyle(b);
      return {
        action: b.dataset.action,
        intent: b.dataset.intent || "",
        bg: cs.backgroundColor,
        fg: cs.color,
        w: Math.round(b.getBoundingClientRect().width),
        h: Math.round(b.getBoundingClientRect().height),
        font: parseFloat(cs.fontSize),
        icon: b.querySelector("svg")?.getBoundingClientRect().width || 0,
        label: b.innerText.trim(),
      };
    }),
  );
async function fixture(phase, patch = {}) {
  await page.evaluate(
    ({ key, phase, patch }) => {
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
        setupSince: phase === "setup" ? Date.now() - 2000 : null,
        requiresSetup: phase === "setup",
        good: ["off", "out"].includes(phase) ? b.qty : null,
        ng: 0,
        outAt: phase === "out" ? Date.now() : null,
        offAt: ["off", "out"].includes(phase) ? Date.now() : null,
        reason: "Chờ QC",
        ...patch,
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
      localStorage.setItem(key, JSON.stringify(s));
    },
    { key, phase, patch },
  );
  await page.reload();
  await openRow(page, "381746438");
}
const rgb = {
  pause: "rgb(245, 196, 81)",
  off: "rgb(185, 54, 54)",
  on: "rgb(7, 131, 79)",
  in: "rgb(37, 99, 235)",
  out: "rgb(7, 85, 75)",
  setup: "rgb(71, 85, 105)",
};

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();
await systemLogin(page);
await page.locator("[name=employee]").fill("06312");
await page.locator("button[type=submit]").click();
await page.locator("#bag-rows").waitFor();

/* State matrix: only the running step moves; size never changes. */
const expect = {
  in: { moving: [], label: "Chờ nhận", primary: "in" },
  ready: { moving: [], label: "Chờ bắt đầu", primary: "on" },
  setup: { moving: ["SETUP"], label: "Đang SETUP", primary: "on" },
  on: { moving: ["ON"], label: "Đang gia công" },
  pause: { moving: [], label: "Tạm dừng", primary: "resume" },
  pending: { moving: [], label: "Đang chờ xử lý" },
  off: { moving: [], label: "Chờ bàn giao", primary: "out" },
  out: { moving: [], label: "" },
};
for (const [phase, e] of Object.entries(expect)) {
  await fixture(phase);
  const st = await stepper();
  assert.equal(st.height, 40, phase + " stepper height");
  assert.deepEqual(st.moving, e.moving, phase + " moving steps");
  assert.equal(st.label, e.label, phase + " label");
  assert.ok(st.textFixed, phase + " text above motion layer");
  assert.ok(
    st.pe.every((v) => v === "none" || v === "auto") &&
      (!e.moving.length || st.pe.some((v) => v === "none")),
    phase + " pointer-events",
  );
  if (phase === "setup") assert.equal(st.modes.length, 5, "5-step stepper");
  if (phase === "out")
    assert.ok(
      st.modes.every((m) => m.endsWith(":completed")),
      "OUT all completed",
    );
  if (phase === "off")
    assert.ok(st.modes.includes("ON:completed"), "OFF: ON completed");
  if (phase === "pause") {
    assert.equal(st.bg.ON, "rgb(247, 216, 146)", "pause #F7D892");
    assert.equal(
      await page
        .locator('.chevron-step[data-state="paused"] .chevron-number svg')
        .count(),
      1,
      "pause icon",
    );
  }
  if (phase === "on") assert.equal(st.bg.ON, "rgb(7, 85, 75)", "ON #07554B");
  const buttons = await bar();
  for (const b of buttons.filter((x) => x.intent)) {
    assert.ok(b.icon >= 24 && b.label.length > 0, phase + " icon + label");
    assert.ok(
      b.h >= 56 && b.h <= 64 && b.font >= 20 && b.font <= 22,
      phase + " size",
    );
    assert.equal(
      b.bg,
      rgb[b.intent === "resume" ? "on" : b.intent],
      phase + " " + b.intent + " colour",
    );
  }
  if (e.primary)
    assert.equal(buttons.at(-1).intent, e.primary, phase + " primary intent");
  if (phase === "ready")
    assert.ok(
      buttons.length === 1 && buttons[0].w > 900,
      "single action full width",
    );
  if (phase === "on") {
    assert.deepEqual(
      buttons.map((b) => b.intent),
      ["pause", "off"],
    );
    assert.ok(Math.abs(buttons[0].w - buttons[1].w) <= 1, "ON 50/50");
    assert.equal(buttons[0].fg, "rgb(88, 56, 0)", "dark text on PAUSE");
    await page.screenshot({ path: `${shots}/sevago-v9-on.png` });
  }
}

/* Business integration: motion follows confirmed MES state. */
await fixture("ready");
let rect = (await stepper()).rect;
// Direct ON: one tap, no confirmation modal; loading state inside the button.
await page.evaluate(() => Sevago.Services.api.failNext());
await page.locator("[data-action=start]").click();
const loading = await page.evaluate(() => {
  const b = document.querySelector("[data-action=start]");
  return {
    disabled: b.disabled,
    busy: b.getAttribute("aria-busy"),
    loading: b.dataset.loading,
    text: b.innerText,
    dialog: document.querySelector("#dialog").open,
  };
});
assert.deepEqual(
  loading,
  {
    disabled: true,
    busy: "true",
    loading: "true",
    text: "Đang bắt đầu…",
    dialog: false,
  },
  "loading in button, no popup",
);
await page.waitForTimeout(400);
assert.equal((await bag()).state, "ready");
assert.equal((await bag()).runSince ?? null, null, "timer unchanged");
assert.deepEqual((await stepper()).moving, [], "failed ON → no motion");
assert.match(await page.locator(".page-error").innerText(), /từ chối/);
assert.equal(
  await page.locator("[data-action=start]").innerText(),
  "Bắt đầu · ON",
  "button restored after failure",
);
assert.equal(await page.locator("[data-action=start]").isDisabled(), false);
// Double tap sends a single ON transaction.
await page.evaluate(() => {
  const b = document.querySelector("[data-action=start]");
  b.click();
  b.click();
});
await page.waitForTimeout(500);
assert.equal((await bag()).state, "on");
assert.equal(
  (await bag()).events.filter((e) => /Bắt đầu gia công · ON/.test(e.text))
    .length,
  1,
  "no duplicate ON",
);
assert.equal(
  await page.evaluate(() => document.querySelector("#dialog").open),
  false,
  "no success popup",
);
assert.deepEqual(
  (await page.locator(".execution-action-bar .btn").allInnerTexts()).map((x) =>
    x.trim(),
  ),
  ["PAUSE", "OFF"],
  "ON replaced by PAUSE + OFF",
);
assert.ok((await bag()).runSince > 0, "timer started");
assert.deepEqual(
  (await stepper()).moving,
  ["ON"],
  "ON motion only after success",
);
assert.equal((await stepper()).rect, rect, "no layout shift");
await page.waitForTimeout(1100);
await A("pause");
await page.locator('[data-action=choice][data-value="break"]').click();
await submit("Xác nhận PAUSE");
const paused = await bag();
assert.equal(paused.state, "pause");
assert.deepEqual((await stepper()).moving, [], "PAUSE stops motion");
assert.equal((await stepper()).rect, rect);
await A("resume");
await page.waitForTimeout(400);
const resumed = await bag();
assert.equal(resumed.state, "on");
assert.ok(
  resumed.runMs >= paused.runMs && resumed.runMs > 0,
  "timer not reset",
);
assert.deepEqual((await stepper()).moving, ["ON"], "RESUME continues motion");
// Reload restores motion from the Bag state.
await page.reload();
await openRow(page, "381746438");
assert.deepEqual(
  (await stepper()).moving,
  ["ON"],
  "motion restored after reload",
);
// Motion toggle (UI preference) never touches timers or state.
const before = await bag();
await runAction(page, "account");
await page.locator("[data-action=motion-toggle]").uncheck();
await A("close");
assert.equal(await page.evaluate(() => document.body.dataset.motion), "off");
assert.deepEqual((await stepper()).moving, [], "motion off");
assert.equal((await stepper()).bg.ON, "rgb(7, 85, 75)", "state colour kept");
const after = await bag();
assert.equal(after.state, before.state);
assert.equal(after.runSince, before.runSince);
await runAction(page, "account");
await page.locator("[data-action=motion-toggle]").check();
await A("close");
assert.deepEqual((await stepper()).moving, ["ON"]);
// OS reduced motion.
await page.emulateMedia({ reducedMotion: "reduce" });
assert.deepEqual((await stepper()).moving, [], "prefers-reduced-motion");
await page.emulateMedia({ reducedMotion: "no-preference" });
// Focus visible keeps semantic fill.
await page.locator(".execution-action-bar [data-intent=off]").focus();
await page.keyboard.press("Shift+Tab");
await page.keyboard.press("Tab");
const focus = await page
  .locator(".execution-action-bar [data-intent=off]")
  .evaluate((b) => [
    getComputedStyle(b).backgroundColor,
    getComputedStyle(b).outlineStyle,
  ]);
assert.equal(focus[0], rgb.off);
assert.equal(
  await page.evaluate(
    () =>
      document.documentElement.scrollWidth <= innerWidth &&
      document.documentElement.scrollHeight <= innerHeight,
  ),
  true,
);
assert.deepEqual(errors, []);
console.log(
  `PASS motion/actions ${engine}: only running step animates (ON, active SETUP), ready/pause/pending/off/out static, PAUSE yellow + icon, 4/5 steps, 40px no layout shift; motion only after MES success, resume keeps timer, reload restores, toggle + reduced-motion; semantic IN/SETUP/ON/PAUSE/RESUME/OFF/OUT colours, icon + label, 56px/20px, ON 50/50, single action full width; no console errors.`,
);
await browser.close();
