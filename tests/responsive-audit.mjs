// Responsive audit: opens every screen, popup and keyboard, then measures it in every viewport.
//   BROWSER=firefox SHOT_DIR=/tmp/x ONLY=off ENFORCE=0 node tests/responsive-audit.mjs
// ENFORCE=0 only reports; the default fails on any finding.
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadPlaywright } from "./playwright.mjs";
import { systemLogin, openRow, runAction } from "./helpers.mjs";
const engine = process.env.BROWSER || "chromium",
  shots = process.env.SHOT_DIR || "",
  only = process.env.ONLY ? new RegExp(process.env.ONLY) : null,
  enforce = process.env.ENFORCE !== "0",
  key = "sevago-mes-worker-demo-v3";
// The two "toolbar" sizes are what is left of the screen with the browser bars showing.
const VIEWPORTS = (process.env.SIZES || "1024x600,1024x515,800x480,1024x768,1280x633,1280x720,1366x768,1920x1080")
  .split(",").map((s) => s.split("x").map(Number));
const LONG = {
  id: "SO-261100037-REWORK-0001",
  item: "GY11RG033096A00A00CZWW3CZWW3012-EXTENDED-CUSTOMER-REV-07",
  name: "Nhẫn vàng trắng 18K đính đá chủ Moissanite kèm đá tấm viền hai bên",
};
if (shots) fs.mkdirSync(shots, { recursive: true });
const browser = await loadPlaywright()[engine].launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1024, height: 600 }, reducedMotion: "reduce" });
const p = await ctx.newPage();
const errors = [], findings = [];
p.on("pageerror", (e) => errors.push(scene + ": " + e.message));
p.on("console", (m) => m.type() === "error" && errors.push(scene + ": " + m.text()));
let scene = "boot", count = 0;
const D = p.locator("#dialog");
const wait = (ms) => p.waitForTimeout(ms);
const act = async (a) => { await runAction(p, a); await wait(120); };
const tap = async (sel) => { await p.locator(sel).first().click(); await wait(120); };

/* ---------------- Measurement (runs in the page) ---------------- */
const measure = () => p.evaluate(() => {
  const out = [], W = innerWidth, H = innerHeight, E = 1.5;
  const name = (e) => (e.dataset?.action ? `[${e.dataset.action}] ` : e.dataset?.key ? `[key ${e.dataset.key}] ` : "") + (e.id ? "#" + e.id + " " : "") + String(e.className?.baseVal ?? e.className ?? "").split(" ").slice(0, 2).join(".") + " “" + (e.innerText || e.value || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 28) + "”";
  const doc = document.documentElement;
  const rgba = (v) => {
    const m = v.match(/^rgba?\(([^)]+)\)/) || v.match(/^color\(srgb ([^)]+)\)/);
    if (!m) return null;
    const n = m[1].split(/[\s,/]+/).filter(Boolean).map(Number), srgb = v.startsWith("color(");
    const [r, g, b] = n.slice(0, 3).map((x) => (srgb ? x * 255 : x));
    return [r, g, b, n.length > 3 ? n[3] : 1];
  };
  const lum = ([r, g, b]) => [r, g, b].map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
  const over = (top, under) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1); };
  const contrast = (e, s) => {
    let fg = rgba(s.color); if (!fg || +s.opacity === 0) return null;
    const layers = [];
    for (let a = e; a; a = a.parentElement) {
      const st = getComputedStyle(a);
      if (st.backgroundImage !== "none" || +st.opacity < 1) return null;
      const bg = rgba(st.backgroundColor); if (!bg || bg[3] === 0) continue;
      layers.push(bg); if (bg[3] >= 1) break;
    }
    let bg = [255, 255, 255, 1]; for (const l of layers.reverse()) bg = over(l, bg);
    fg = over(fg, bg);
    const [x, y] = [lum(fg), lum(bg)];
    const hex = (c) => "#" + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
    return { ratio: (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05), fg: hex(fg), bg: hex(bg) };
  };
  if (doc.scrollWidth > W + 1) out.push(["page-scroll-x", `${doc.scrollWidth} > ${W}`]);
  if (doc.scrollHeight > H + 1) out.push(["page-scroll-y", `${doc.scrollHeight} > ${H}`]);
  // Only the top layer can be used by the worker.
  const ws = document.querySelector("#scanner-workspace[open]"), dlg = document.querySelector("#dialog[open]"), kb = document.querySelector("#virtual-keyboard:not([hidden])");
  const picker = dlg?.querySelector(".ex-picker");
  const menu = document.querySelector("#sys-menu:not([hidden])");
  const root = picker || ws || dlg || menu || document.querySelector("#app");
  const shown = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(e); return s.visibility !== "hidden" && s.opacity !== "0" && !e.closest("[hidden]") && !e.matches(".sr-only, .sr-only *"); };
  const clipX = (s) => /hidden|clip|auto|scroll/.test(s.overflowX), clipY = (s) => /hidden|clip|auto|scroll/.test(s.overflowY);
  // Section titles that stay on top of their own rows while scrolling (by design).
  const sticky = (e) => { for (; e && e !== root; e = e.parentElement) if (getComputedStyle(e).position === "sticky") return true; return false; };
  const kr = kb?.getBoundingClientRect();
  // Part of the element the worker can see, and whether a scroll container can bring it in.
  const visible = (e) => {
    const r = e.getBoundingClientRect(); let b = { l: r.left, t: r.top, r: r.right, b: r.bottom }, scrollY = false, scrollX = false, cutBy = "";
    for (let a = e.parentElement; a; a = a.parentElement) {
      const s = getComputedStyle(a); if (!clipX(s) && !clipY(s)) { if (s.position === "fixed") break; continue; }
      const c = a.getBoundingClientRect();
      const sy = /auto|scroll/.test(s.overflowY) && a.scrollHeight > a.clientHeight + 1, sx = /auto|scroll/.test(s.overflowX) && a.scrollWidth > a.clientWidth + 1;
      if (clipY(s) && (b.t < c.top - E || b.b > c.bottom + E)) { if (sy) scrollY = true; else if (!scrollY) cutBy ||= "clip-y " + name(a); b.t = Math.max(b.t, c.top); b.b = Math.min(b.b, c.bottom); }
      if (clipX(s) && (b.l < c.left - E || b.r > c.right + E)) { if (sx) scrollX = true; else if (!scrollX) cutBy ||= "clip-x " + name(a); b.l = Math.max(b.l, c.left); b.r = Math.min(b.r, c.right); }
      if (s.position === "fixed" || a === dlg) break;
    }
    if (!scrollY && (r.top < -E || r.bottom > H + E)) cutBy ||= "viewport-y";
    if (!scrollX && (r.left < -E || r.right > W + E)) cutBy ||= "viewport-x";
    return { r, b, scrollY, scrollX, cutBy };
  };
  const controls = [...root.querySelectorAll("button, input:not([type=hidden]), select, textarea, a[href]"), ...(kb && !root.contains(kb) ? kb.querySelectorAll("button") : [])].filter(shown);
  for (const e of controls) {
    const v = visible(e), n = name(e);
    if (v.cutBy) { out.push(["cut-control", `${n} ← ${v.cutBy}`]); continue; }
    if (v.scrollX) out.push(["needs-scroll-x", n]);
    const w = v.r.width, tall = Math.max(v.r.height, e.closest("label")?.getBoundingClientRect().height || 0);
    if (!e.disabled && (tall < 43.5 || w < 43.5) && !e.matches("input[type=checkbox],input[type=radio],.login-field input,.auth-field input") && !e.closest(".demo-pick, .footer")) out.push(["small-target", `${n} ${Math.round(v.r.width)}×${Math.round(v.r.height)}`]);
    // Covered: the centre of the visible part belongs to something else.
    if (v.b.b - v.b.t > 20 && v.b.r - v.b.l > 20) {
      const x = (v.b.l + v.b.r) / 2, y = (v.b.t + v.b.b) / 2, top = document.elementFromPoint(x, y);
      if (top && !sticky(top) && top !== e && !e.contains(top) && !top.contains(e) && !(kb?.contains(top) && !kb.contains(e))) out.push(["covered", `${n} ← ${name(top)}`]);
    }
  }
  // Primary actions must be fully on screen without scrolling and never under the keyboard.
  const bars = [...root.querySelectorAll(".dialog-foot, .execution-action-bar, .topbar, .footer, .dialog-head")].filter(shown);
  for (const e of bars) { const r = e.getBoundingClientRect(); if (r.top < -E || r.bottom > H + E || r.left < -E || r.right > W + E) out.push(["bar-off-screen", `${name(e)} ${Math.round(r.top)}–${Math.round(r.bottom)}/${H}`]); }
  if (kr) {
    if (kr.top < -E || kr.bottom > H + E || kr.left < -E || kr.right > W + E) out.push(["keyboard-off-screen", `${Math.round(kr.left)},${Math.round(kr.top)}–${Math.round(kr.right)},${Math.round(kr.bottom)}`]);
    const hit = (r) => r.left < kr.right - 1 && r.right > kr.left + 1 && r.top < kr.bottom - 1 && r.bottom > kr.top + 1;
    const f = window.__field && document.querySelector(window.__field);
    if (f && shown(f)) { const v = visible(f); if (hit(f.getBoundingClientRect())) out.push(["keyboard-covers-field", window.__field]); else if (v.b.b - v.b.t < 20) out.push(["field-hidden", window.__field]); }
    if (!kb.classList.contains("numeric-pad")) for (const e of root.querySelectorAll(".dialog-foot .btn.primary, .login-submit")) if (shown(e) && hit(e.getBoundingClientRect())) out.push(["keyboard-covers-primary", name(e)]);
  }
  // Text: cut without an ellipsis, too small, or drawn over its neighbour.
  for (const e of [root, ...root.querySelectorAll("*")]) {
    if (!shown(e) || e.closest("svg, option")) continue;
    const s = getComputedStyle(e), own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1 && !e.matches("textarea, input, .filters, .bi-table-wrap, .mc-table-wrap, .table-wrap, .ex-table-wrap, .ex-manage-table")) out.push(["scroll-x", `${name(e)} ${e.scrollWidth}>${e.clientWidth}`]);
    if (!own) continue;
    const r = e.getBoundingClientRect();
    if (parseFloat(s.fontSize) < 13.5) out.push(["small-text", `${name(e)} ${s.fontSize}`]);
    // WCAG AA contrast against the first solid background behind the text
    // (4.5:1, or 3:1 for large text). Disabled controls are exempt; images and gradients are skipped.
    if (!e.closest(":disabled, [aria-disabled=true], .is-disabled")) {
      const c = contrast(e, s);
      if (c && c.ratio < (parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5)) out.push(["low-contrast", `${name(e)} ${c.ratio.toFixed(2)} ${c.fg}/${c.bg}`]);
    }
    if (s.overflowX === "hidden" && s.textOverflow !== "ellipsis" && e.scrollWidth > e.clientWidth + 1) out.push(["text-cut-x", name(e)]);
    if (/hidden|clip/.test(s.overflowY) && s.webkitLineClamp === "none" && !/inline/.test(s.display) && e.scrollHeight > e.clientHeight + 3) out.push(["text-cut-y", `${name(e)} ${e.scrollHeight}>${e.clientHeight}`]);
    const range = document.createRange(); range.selectNodeContents(e);
    const t = range.getBoundingClientRect();
    if (s.overflowX === "visible" && (t.right > r.right + 2 && !/inline/.test(s.display))) { const v = visible(e), par = e.parentElement.getBoundingClientRect(); if (t.right > par.right + 2) out.push(["text-overflow", `${name(e)} +${Math.round(t.right - par.right)}px`]); }
    if (!/inline/.test(s.display) && s.overflowY === "visible" && e.matches("button,.btn") && t.bottom > r.bottom + 2) out.push(["text-overflow", `${name(e)} ↓${Math.round(t.bottom - r.bottom)}px`]);
  }
  // Controls drawn over each other.
  const btns = controls.filter((e) => e.tagName === "BUTTON" && !kb?.contains(e)).map((e) => [e, visible(e).b]);
  for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < Math.min(btns.length, i + 14); j++) {
    const [a, x] = btns[i], [b, y] = btns[j]; if (a.contains(b) || b.contains(a) || sticky(a) !== sticky(b)) continue;
    const ox = Math.min(x.r, y.r) - Math.max(x.l, y.l), oy = Math.min(x.b, y.b) - Math.max(x.t, y.t);
    if (ox > 3 && oy > 3) out.push(["overlap", `${name(a)} × ${name(b)}`]);
  }
  // A scroll area with almost no room is unusable.
  const body = root.querySelector(".dialog-body");
  if (body && shown(body) && body.scrollHeight > body.clientHeight + 4 && body.clientHeight < 84) out.push(["body-too-small", `${body.clientHeight}px`]);
  return [...new Map(out.map((x) => [x.join("|"), x])).values()];
});

/* ---------------- Scenes ---------------- */
const saved = {};
async function login(profile, account, station, code) {
  await p.goto(process.env.APP_URL || "http://127.0.0.1:4173/");
  await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await p.reload();
  await systemLogin(p, account, "123456", station);
  await p.locator("[name=employee]").fill(code);
  await p.locator(".login-form [type=submit]").click();
  await p.locator("#bag-rows").waitFor();
  saved[profile] = await p.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]));
}
// Fresh, logged-in state for the scene; fn edits it before the app starts.
async function start(profile, fn = "", arg = null) {
  await p.setViewportSize({ width: 1024, height: 600 });
  await p.evaluate(({ json, key, fn, arg }) => {
    const [l, s] = JSON.parse(json);
    localStorage.clear(); sessionStorage.clear();
    l.forEach(([k, v]) => localStorage.setItem(k, v)); s.forEach(([k, v]) => sessionStorage.setItem(k, v));
    if (fn) { const st = JSON.parse(localStorage.getItem(key)); new Function("s", "arg", fn)(st, arg); localStorage.setItem(key, JSON.stringify(st)); }
  }, { json: saved[profile], key, fn, arg });
  await p.reload();
  await p.locator("#bag-rows").waitFor();
}
const BAG = { b4: "381746438", stone: "SO-261100037", leader: "US12-DEMO-03" };
const PHASE = `const now=Date.now(),me=s.auth.workerId;for(const x of s.bags)if(x.id!==arg.id&&x.ownerId===me&&["setup","on","pause","pending"].includes(x.state)){x.state="ready";x.runSince=null;}
const b=s.bags.find(x=>x.id===arg.id),before=arg.state==="in";Object.assign(b,{state:arg.state,receivedAt:before?null:now-6e6,receivedQty:before?null:b.qty,startedAt:["in","ready","setup"].includes(arg.state)?null:now-5e6,runMs:["in","ready"].includes(arg.state)?0:4538e3,runSince:arg.state==="on"?now:null,requiresSetup:arg.state==="setup",setupSince:arg.state==="setup"?now-9e4:null,pauseSince:["pause","pending"].includes(arg.state)?now-191e3:null,pauseMs:3e5,pendingMs:6e4,reason:["pause","pending"].includes(arg.state)?"Chờ vật liệu từ kho nguyên liệu trung tâm":"",good:["off","out"].includes(arg.state)?b.qty:null,ng:["off","out"].includes(arg.state)?0:null,offAt:["off","out"].includes(arg.state)?now:null,outAt:arg.state==="out"?now:null,weighing:null,pauseSession:null});delete b.pauseSession;delete b.blockingRequest;
const cur=["setup","on","pause","pending"].includes(arg.state);s.currentId=cur?b.id:null;s.activeExecutionBagId=cur?b.id:null;s.scanSessions=s.scanSessions||{};`;
const LONGFN = PHASE + `Object.assign(b,{item:arg.long.item,name:arg.long.name,previousItem:"RG033096-18KW-OLD-CUSTOMER-REF-2024",qty:2000,receivedQty:before?null:2000,input:1234.5678,previousWeight:1234.5678,color:"Trắng ánh hồng phối vàng"});`;
async function detail(profile, state, long = false, extra = "") {
  await start(profile, (long ? LONGFN : PHASE) + extra, { id: BAG[profile], state, long: LONG });
  await openRow(p, BAG[profile]);
  await p.locator(".exec-v6").waitFor();
  await wait(200);
}
const field = async (sel) => { await p.evaluate((s) => (window.__field = s), sel); await p.locator(sel).first().click(); await wait(250); };
const more = async (id) => { await tap(".more-button"); await tap(`[data-action="more-task"][data-id="${id}"], [data-action="${id}"]`); };
const S = [];
const add = (n, fn) => S.push([n, fn]);
const out = async () => { await p.setViewportSize({ width: 1024, height: 600 }); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload(); };
// Authentication
add("auth-login", async () => { await out(); await p.locator("#auth-account").waitFor(); });
add("auth-login-error", async () => { await out(); await p.locator("#auth-account").fill("worker.demo"); await p.locator("#auth-password").fill("saimatkhau"); await tap(".auth-form .login-submit"); await wait(500); });
add("auth-login-keyboard", async () => { await out(); await field("#auth-password"); if (!(await p.locator("#virtual-keyboard:visible").count())) await tap("[data-action=auth-keyboard]"); await wait(200); });
const employee = async () => { await out(); await systemLogin(p, "giacong.demo", "123456", null); await p.locator("#employee-code").waitFor(); };
add("employee-login", employee);
add("employee-login-error", async () => { await employee(); await p.locator("#employee-code").fill("03101"); await tap(".login-submit"); await wait(500); });
add("employee-menu", async () => { await employee(); await tap(".sys-account-btn"); });
add("switch-worker", async () => { await start("b4"); await act("switch"); await wait(400); });
add("display-settings", async () => { await start("b4"); await act("display-settings"); });
add("account-menu", async () => { await start("b4"); await tap(".sys-account-btn"); });
add("account", async () => { await start("b4"); await act("account"); });
// Bag list
add("list-b4", async () => start("b4"));
add("list-stone", async () => start("stone"));
add("list-long", async () => start("b4", PHASE + `s.bags.filter(x=>x.ownerId===me&&x.wc==="B4").slice(0,6).forEach((x,i)=>{x.qty=20000+i;x.priority=true;});`, { id: BAG.b4, state: "pause" }));
add("list-search-keyboard", async () => { await start("b4"); await act("search-keyboard"); await p.evaluate(() => (window.__field = "#bag-search")); await wait(200); });
add("list-empty", async () => { await start("b4"); await p.locator("#bag-search").fill("khongcobag"); await wait(150); });
add("list-offline", async () => { await start("b4", "s.settings.online=false;s.online=false;"); });
add("scan-modal", async () => { await start("b4"); await act("scan-arm"); });
add("scan-open-bag", async () => { await start("b4"); await p.locator(`.bag-task[data-state=ready] .task-open`).first().click(); await wait(200); });
add("scan-manual", async () => { await start("b4"); await act("scan-arm"); await tap("[data-action=scan-manual]"); const f = "#dialog input:not([type=hidden])"; if (await p.locator(f).count()) await field(f); });
add("receive-one", async () => { await start("b4"); await act("scan-arm"); await tap("[data-action=scan-demo]"); await wait(250); });
add("receive-batch", async () => { await start("b4"); await act("scan-arm"); const all = p.locator("[data-action=scan-demo-all]"); if (await all.count()) await all.first().click(); await wait(350); });
add("incoming-list", async () => { await start("b4"); await act("incoming"); await wait(200); });
add("reject-in", async () => { await start("b4"); await act("scan-arm"); await tap("[data-action=scan-demo]"); await wait(250); await tap("[data-action=rj-open]"); });
add("notifications", async () => { await start("b4"); await act("notifications"); });
add("requests", async () => { await start("stone"); await act("requests"); await wait(200); });
add("history", async () => { await start("b4"); await act("history"); });
add("devices", async () => { await start("b4"); await act("devices"); });
add("productivity", async () => { await start("b4"); await act("productivity"); });
add("demo-panel", async () => { await start("b4"); await act("demo"); });
// Bag detail
for (const st of ["in", "ready", "setup", "on", "pause", "pending", "off", "out"]) {
  add("detail-" + st, async () => detail("stone", st));
  add("detail-long-" + st, async () => detail("stone", st, true));
}
add("detail-b4-on", async () => detail("b4", "on"));
add("detail-b4-off", async () => detail("b4", "off"));
add("detail-overtime", async () => detail("stone", "on", true, "b.standardMs=1000;"));
add("detail-no-data", async () => detail("stone", "on", false, "Object.assign(b,{item:'',name:'',previousItem:'',purity:'',color:'',qty:null,receivedQty:null,input:null,previousWeight:null,standardMs:null,demoImages:null,images:[]});"));
add("detail-offline", async () => { await detail("stone", "on"); await p.evaluate(() => 0); await act("toggle-online"); await p.evaluate(() => document.querySelector("#dialog[open]") && document.querySelector("#dialog [data-action=close]").click()); await wait(150); });
add("image-viewer", async () => { await detail("stone", "on"); await tap("[data-action=product-image]"); });
add("info-drawer", async () => { await detail("stone", "on", true); await tap(".bag-info-button"); });
add("guide", async () => { await detail("stone", "on"); await act("guide"); });
add("more", async () => { await detail("b4", "on"); await tap(".more-button"); });
add("show-code", async () => { await detail("stone", "on", true); await act("show-code"); });
// Execution popups
add("pause", async () => { await detail("b4", "on"); await act("pause"); await wait(150); });
add("pause-note", async () => { await detail("b4", "on"); await act("pause"); const o = p.locator(".pause-option:has(small)").last(); if (await o.count()) await o.click(); const f = "#dialog textarea"; if (await p.locator(f + ":visible").count()) await field(f); });
add("off-reason", async () => { await detail("b4", "on"); await act("finish"); });
add("off-reason-note", async () => { await detail("b4", "on"); await act("finish"); await tap('.off-reason[data-value="Khác"]'); await field("#f-offNote"); });
add("off-checklist", async () => { await detail("b4", "on"); await act("finish"); await tap(".off-reason"); await tap("[data-action=off-next]"); });
add("off-checklist-fail", async () => { await detail("b4", "on"); await act("finish"); await tap(".off-reason"); await tap("[data-action=off-next]"); const n = await p.locator(".cl-ng").count(); for (let i = 0; i < n; i++) await p.locator(".cl-ng").nth(i).click(); await wait(150); });
add("off-fail-qty-pad", async () => { await detail("b4", "on"); await act("finish"); await tap(".off-reason"); await tap("[data-action=off-next]"); await tap(".cl-ng"); await field("#f-offNg"); });
add("off-fail-note-keyboard", async () => { await detail("b4", "on"); await act("finish"); await tap(".off-reason"); await tap("[data-action=off-next]"); await tap(".cl-ng"); await field("#f-offNote"); });
add("off-stone-reason", async () => { await detail("stone", "on", true); await act("finish"); });
add("off-stone-checklist", async () => { await detail("stone", "on", true); await act("finish"); await tap(".off-reason"); await tap("[data-action=off-next]"); });
add("out", async () => { await detail("b4", "off", false, "b.weighing={output:12.4,at:Date.now()};"); await act("handoff"); await wait(200); });
add("out-stone-mc", async () => { await detail("stone", "off"); await act("handoff"); await wait(700); });
add("weigh", async () => { await detail("b4", "off"); await act("weigh"); });
add("weigh-pad", async () => { await detail("b4", "off"); await act("weigh"); const m = p.locator("#dialog [data-action=manual-scale]"); if (await m.count()) await m.click(); await wait(150); const f = "#dialog [name=weight]"; if (await p.locator(f + ":visible").count()) await field(f); });
for (const a of ["issue", "machine-issue", "material", "solder"]) add("form-" + a, async () => { await detail("b4", "pause"); await act(a); });
add("form-issue-keyboard", async () => { await detail("b4", "pause"); await act("issue"); const f = "#dialog textarea"; if (await p.locator(f).count()) await field(f); });
// US-12
const stoneForm = async () => { await detail("stone", "on"); await act("execution-quick"); if (!(await D.locator("form[data-form=exchange]").count())) await tap("[data-action=execution-quick]"); await D.locator("form[data-form=exchange]").waitFor(); };
const addLine = async (code) => { const g = D.locator('.ex-group[data-no="1"]'); if (!(await g.locator(".ex-group-body").count())) await g.locator("[data-action=ex-toggle]").click(); await g.locator("[data-action=ex-add]").click(); await wait(150); if (code !== undefined) { await D.locator(".ex-picker [data-code]").nth(code).click(); await wait(150); } };
add("stone-form", stoneForm);
add("stone-form-50", async () => {
  await detail("stone", "on");
  await p.evaluate((id) => { const b = JSON.parse(localStorage.getItem(Sevago.Core.KEY)).bags.find((x) => x.id === id); Sevago.ExchangeData.mos[b.mo].qty = 50; }, BAG.stone);
  await tap("[data-action=execution-quick]"); await D.locator("form[data-form=exchange]").waitFor();
  assert.equal(await D.locator(".ex-group").count(), 50);
});
add("stone-picker", async () => { await stoneForm(); await addLine(); });
add("stone-picker-keyboard", async () => { await stoneForm(); await addLine(); await field("#ex-search"); });
add("stone-lines", async () => { await stoneForm(); await addLine(0); await addLine(1); });
add("stone-pad", async () => { await stoneForm(); await addLine(0); await field(".ex-line [data-field=dropped]"); });
add("stone-ticket", async () => { await start("stone"); const id = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).exchange?.tickets?.at(-1)?.id, key); await act("requests"); const v = p.locator("[data-action=ex-view]"); if (await v.count()) await v.first().click(); await wait(300); });
const findingForm = async () => { await start("leader", PHASE, { id: BAG.leader, state: "on" }); await openRow(p, BAG.leader); await p.locator(".exec-v6").waitFor(); await wait(150); await tap(".more-button"); await tap('[data-action="more-task"][data-id="broken-request"]'); const t = D.locator('[data-action=ex-start][data-type=finding]'); if (await t.count()) await t.click(); await D.locator("form[data-form=exchange]").waitFor(); };
add("finding-form", findingForm);
add("finding-pad", async () => { await findingForm(); await addLine(0); await field(".ex-line [data-field=qty]"); });
add("leader-manage", async () => { await start("leader"); await act("ex-manage"); await wait(300); });
add("leader-new", async () => { await start("leader"); await act("ex-manage"); await wait(300); await act("ex-new-finding"); });
add("page-error", async () => { await detail("b4", "off"); await act("handoff"); await wait(200); });
// Extreme data: long worker name, long checklist, many reasons, many MC rows.
add("long-worker", async () => { await start("b4"); await p.evaluate(() => { Sevago.Mock.workers.find((w) => w.id === "06312").name = "Nguyễn Hoàng Phương Thảo Nguyên Anh"; }); await act("productivity"); await act("back"); });
add("long-worker-detail", async () => { await detail("stone", "on", true); await p.evaluate(() => { Sevago.Mock.workers.find((w) => w.id === "02468").name = "Nguyễn Hoàng Phương Thảo Nguyên Anh"; }); await act("productivity"); await act("back"); await openRow(p, BAG.stone); });
add("off-checklist-long", async () => {
  await detail("b4", "on");
  await p.evaluate(() => { const c = Sevago.Core.operation(JSON.parse(localStorage.getItem(Sevago.Core.KEY)), { id: "381746438", wc: "B4" }).checklists[0].criteria, n = c.length; for (let i = n; i < 30; i++) c.push({ ...c[i % n], step: i + 1, name: "Tiêu chí kiểm tra bề mặt và độ bóng ở mặt trong của sản phẩm số " + (i + 1), description: "Quan sát dưới đèn, xoay đủ bốn mặt; không trầy xước, không rỗ, không bavia sau gia công, đúng dưỡng đo." }); });
  await act("finish"); await tap(".off-reason"); await tap("[data-action=off-next]");
});
for (const st of ["loading", "error", "missing"]) add("off-checklist-" + st, async () => {
  await detail("stone", "on", false, st === "missing" ? "" : `b.checklistStatus=${JSON.stringify(st)};`);
  if (st === "missing") await p.evaluate((id) => { const s = JSON.parse(localStorage.getItem(Sevago.Core.KEY)); Sevago.Core.operation(s, s.bags.find((b) => b.id === id)).off.checklistRequired = true; }, BAG.stone);
  await act("finish"); await tap(".off-reason"); await tap("[data-action=off-next]");
  assert.ok(await D.locator("[data-off-complete]").isDisabled(), "OFF stays blocked: " + st);
});
add("off-many-reasons", async () => { await detail("b4", "on"); await p.evaluate(() => { const o = Sevago.Core.operation(JSON.parse(localStorage.getItem(Sevago.Core.KEY)), { id: "381746438", wc: "B4" }).off; for (let i = 1; i < 14; i++) o.reasons.splice(1, 0, "Lý do cấu hình thêm số " + i + " có nội dung dài hơn bình thường"); }); await act("finish"); });
add("pause-many", async () => { await detail("b4", "on"); await p.evaluate(() => { const c = Sevago.Pause.catalog, base = c.find((x) => x.id === "break"); for (let i = 0; i < 12; i++) c.push({ ...base, id: "extra" + i, label: "Lý do tạm dừng bổ sung số " + (i + 1), frequent: false }); }); await act("pause"); });
add("mc-rows", async () => { await start("b4", PHASE, { id: BAG.b4, state: "on" }); await act("demo"); await act("demo-mc-case"); await wait(350);
  const off = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).bags.find((b) => b.ownerId === "06312" && b.wc === "B4" && b.state === "off").id, key);
  if (await D.evaluate((d) => d.open)) await act("close");
  await openRow(p, off); await act("mc-weigh"); await wait(250); });
add("daily-20", async () => { await start("b4"); await act("demo"); await act("demo-daily-20"); await wait(400); });
add("kiosk", async () => { await start("b4"); await act("kiosk"); });
add("reset", async () => { await start("b4"); await act("reset-confirm"); });
add("ex-demo", async () => { await start("stone"); await act("ex-demo"); });
add("ticket-cancel", async () => {
  await findingForm(); await addLine(0); await D.locator(".ex-line [data-field=qty]").first().fill("1"); await wait(150);
  await D.locator(".dialog-foot [type=submit]").click(); await D.locator("[data-ticket]").waitFor(); await wait(1500);
  await act("close"); await act("back"); await act("ex-manage"); await wait(250); await tap('[data-action=ex-tab][data-type=finding]'); await tap("[data-action=ex-cancel]");
});
add("list-loading", async () => { await start("b4"); await p.evaluate(() => { Sevago.Services.api.list = () => new Promise(() => {}); }); await tap("[data-action=refresh]"); });
add("list-error", async () => { await start("b4"); await p.evaluate(() => { Sevago.Services.api.list = () => Promise.reject(Error("Không tải được danh sách Bag. Kiểm tra kết nối rồi thử lại.")); }); await tap("[data-action=refresh]"); await wait(300); });

/* ---------------- Run ---------------- */
await login("b4", "worker.demo", "B4", "06312");
await login("leader", "worker.demo", "B4", "01001");
await login("stone", "stone.demo", null, "02468");
for (const [n, setup] of S) {
  if (only && !only.test(n)) continue;
  scene = n;
  await p.evaluate(() => (window.__field = "")).catch(() => {});
  try { await setup(); } catch (e) { findings.push([n, "-", "-", "SETUP", e.message.split("\n")[0]]); continue; }
  const title = await p.evaluate(() => document.querySelector("#dialog[open] #dialog-title")?.innerText || document.querySelector("h1")?.innerText || "");
  for (const mode of ["standard", "large"]) {
    await p.evaluate((m) => Sevago.Display.setMode(m), mode);
    for (const [w, h] of VIEWPORTS) {
      await p.setViewportSize({ width: w, height: h });
      await wait(90);
      count++;
      for (const [type, what] of await measure()) findings.push([n, `${w}x${h}`, mode, type, what]);
      if (shots && (mode === "standard" || w === 1024)) await p.screenshot({ path: `${shots}/${engine}-${n}-${w}x${h}${mode === "large" ? "-large" : ""}.png` });
    }
  }
  await p.evaluate(() => Sevago.Display.setMode("standard"));
  if (process.env.VERBOSE) console.log(n, "·", title);
}
await browser.close();
if (process.env.REPORT) fs.writeFileSync(process.env.REPORT, JSON.stringify({ engine, count, errors, findings }, null, 1));
if (enforce) {
  assert.deepEqual(errors, []);
  assert.deepEqual(findings.map((f) => f.join(" | ")), []);
  console.log(`PASS responsive-audit ${engine}: ${count} measurements (screens × viewports × 2 text sizes), nothing cut, covered, overlapping or scrolling sideways, no console errors.`);
} else console.log(`${engine}: ${count} measurements, ${findings.length} findings, ${errors.length} errors`);
