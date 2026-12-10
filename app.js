/* Local, interactive prototype. No production API, scanner or scale is connected. */
(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const app = $("#app");
  const dialog = $("#dialog");
  const STORAGE_KEY = "sevago-mes-worker-demo-v1";
  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const icons = {
    scan: '<path d="M4 7V4h3m10 0h3v3M4 17v3h3m10 0h3v-3M7 12h10"/>',
    maximize: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
    minimize: '<path d="M3 8h5V3m8 0v5h5M8 21v-5H3m13 5v-5h5"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-11 12a2 2 0 0 0 4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    gem: '<path d="M6 3h12l4 6-10 13L2 9l4-6Zm-4 6h20M6 3l6 19 6-19M6 9l6-6 6 6"/>',
    layers:
      '<path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
    clipboard:
      '<rect x="5" y="4" width="14" height="18" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M9 11h6M9 16h6"/>',
    scale:
      '<path d="M12 3v17M5 20h14M3 7h18M5 7 2 14h6L5 7Zm14 0-3 7h6l-3-7Z"/>',
    return:
      '<path d="M3 10a9 9 0 0 1 15-6l3 3m0-5v5h-5M21 14a9 9 0 0 1-15 6l-3-3m0 5v-5h5"/>',
    package:
      '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 5v10l9 5 5-3M12 13v10M7 5l9 5m4 3v8m-4-4h8"/>',
    alert:
      '<path d="m10.3 3.8-9 15.4A1.8 1.8 0 0 0 2.9 22h18.2a1.8 1.8 0 0 0 1.6-2.8l-9-15.4a2 2 0 0 0-3.4 0ZM12 9v5m0 4h.01"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    play: '<path d="m8 4 12 8-12 8V4Z"/>',
    pause: '<path d="M8 4v16M16 4v16"/>',
    wifi: '<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0m-4 4h.01"/>',
    settings:
      '<path d="M4 7h16M4 17h16"/><circle cx="8" cy="7" r="3" fill="white"/><circle cx="16" cy="17" r="3" fill="white"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
    barcode:
      '<path d="M4 6v12M7 6v12M10 6v12M14 6v12M17 6v12M20 6v12M3 4h3M18 4h3M3 20h3M18 20h3" stroke-width="1.6"/>',
    packagePlus:
      '<path d="M21 10V8l-9-5-9 5v8l9 5 2-1.1M3 8l9 5 9-5M12 13v8M18 15v6m-3-3h6"/>',
    refresh:
      '<path d="M20 11a8 8 0 0 0-14.8-4.2L3 9m0-5v5h5M4 13a8 8 0 0 0 14.8 4.2L21 15m0 5v-5h-5"/>',
    keyboard:
      '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01M9 15h6"/>',
    backspace:
      '<path d="M21 5H8l-6 7 6 7h13V5Z"/><path d="m11 9 6 6m0-6-6 6"/>',
    book: '<path d="M12 5v16M3 3h5a4 4 0 0 1 4 2 4 4 0 0 1 4-2h5v16h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3V3Z"/>',
  };
  const icon = (name) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.clipboard}</svg>`;
  const btn = (text, action, cls = "", attrs = "") =>
    `<button type="button" class="btn ${cls}" data-action="${action}" ${attrs}>${text}</button>`;
  const time = (value) =>
    value
      ? new Date(value).toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";
  const grams = (v) => Number(v || 0).toFixed(3);
  const elapsed = (ms) => {
    const seconds = Math.max(0, Math.floor(ms / 1000));
    return `${Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
  };
  const labels = {
    setup: "Đang chuẩn bị · SETUP",
    in: "Đã phân công · Chờ nhận",
    ready: "Đã nhận · Chờ làm",
    on: "Đang gia công · ON",
    pause: "Tạm dừng · PAUSE",
    pending: "Chờ xử lý · PENDING",
    off: "Chờ bàn giao · OFF",
    out: "Đã bàn giao · OUT",
  };
  const stamp = (hours, minutes) => {
    const d = new Date();
    d.setHours(hours, minutes, 0, 0);
    return d.getTime();
  };
  const event = (b, text, at = Date.now()) => b.events.push({ at, text });
  function seed() {
    const quantities = [8, 10, 6, 12, 6, 3, 4, 2];
    const ids = [
      "381746431",
      "381746432",
      "381746433",
      "381746434",
      "381746435",
      "381746438",
      "381746439",
      "381746440",
    ];
    const finish = [
      [8, 25],
      [8, 58],
      [9, 30],
      [10, 8],
      [10, 45],
    ];
    const bags = ids.map((id, i) => {
      const done = i < 5;
      const outAt = done ? stamp(...finish[i]) : null;
      const receivedAt = done
        ? outAt - 24 * 60000
        : i === 6
          ? stamp(10, 40)
          : null;
      return {
        id,
        item: i === 7 ? "R_482016-Y-W-18" : "R_481983-Y-W-16",
        mo: "MO-2400321",
        wc: "B4",
        qty: quantities[i],
        receivedQty: receivedAt ? quantities[i] : null,
        input: 12.5,
        previousWeight: 12.5,
        state: done ? "out" : i === 6 ? "ready" : "in",
        good: done ? quantities[i] : null,
        ng: done ? 0 : null,
        receivedAt,
        startedAt: done ? outAt - 22 * 60000 : null,
        offAt: done ? outAt - 2 * 60000 : null,
        outAt,
        runMs: done ? 20 * 60000 : 0,
        runSince: null,
        pauseSince: null,
        pauseMs: 0,
        reason: "",
        weighing: done
          ? {
              output: 12.35,
              recovery: 0.12,
              added: 0,
              loss: 0.03,
              at: outAt - 60000,
            }
          : null,
        events: done
          ? [
              { at: receivedAt, text: "Đã nhận Bag · IN" },
              { at: outAt - 22 * 60000, text: "Bắt đầu gia công · ON" },
              { at: outAt - 2 * 60000, text: "Kết thúc gia công · OFF" },
              { at: outAt, text: "Đã bàn giao đến B5 · OUT" },
            ]
          : receivedAt
            ? [{ at: receivedAt, text: "Đã nhận Bag · IN" }]
            : [{ at: stamp(10, 40), text: "Bag được giao vào hàng chờ" }],
      };
    });
    return {
      version: 1,
      currentId: "381746438",
      bags,
      requests: [],
      online: true,
      nextRequest: 1,
      notifications: [],
      savedAt: null,
    };
  }
  const { Core, Mock, Services, Keyboard } = Sevago;
  let state = Core.load(seed),
    view = "list",
    selectedId = state.currentId,
    filter = state.ui.filter,
    query = state.ui.query;
  let busy = false,
    listLoading = false,
    listError = "",
    modalBagId = null,
    toastTimer,
    scale = { stable: false, tared: false, value: null },
    scanAt = 0,
    lastScan = "",
    drawerState = null,
    pauseFormContext = null,
    receivingSession = null,
    pendingAssignments = [];
  const worker = () => Core.worker(state),
    assigned = () => Core.assigned(state),
    bag = (id = selectedId) => state.bags.find((b) => b.id === id);
  const ownRequests = () =>
    state.requests.filter((r) => r.workerId === worker().id);
  const activeRequests = () =>
    ownRequests().filter((r) => !["done", "rejected"].includes(r.status));
  const runTime = (b) =>
    (b.runMs || 0) +
    (b.state === "on" && b.runSince ? Date.now() - b.runSince : 0);
  const setupTime = (b) =>
    (b.setupMs || 0) +
    (b.state === "setup" && b.setupSince ? Date.now() - b.setupSince : 0);
  const stopSetup = (b) => {
    b.setupMs = setupTime(b);
    b.setupSince = null;
  };
  const pauseTime = (b) =>
    (b.pauseMs || 0) + (b.pauseSince ? Date.now() - b.pauseSince : 0);
  const stopRunning = (b) => {
    if (b.runSince) {
      b.runMs = runTime(b);
      b.runSince = null;
    }
  };
  const stopPause = (b) => {
    if (b.pauseSince) {
      if (b.state === "pending")
        b.pendingMs = (b.pendingMs || 0) + Date.now() - b.pauseSince;
      b.pauseMs = pauseTime(b);
      b.pauseSince = null;
    }
  };
  // Display mapping only; the state machine is unchanged (see docs).
  function statusLabel(b) {
    if (b.state === "ready" && Sevago.Execution?.needsSetup(b, state))
      return "Đã nhận · Chờ SETUP";
    if (
      b.state === "pending" &&
      /QC/i.test(
        (state.requests.find((r) => r.id === b.blockingRequest)?.reason || "") +
          " " +
          (b.reason || ""),
      )
    )
      return "Chờ QC · PENDING";
    return labels[b.state];
  }
  const badge = (b) =>
    `<span class="badge ${b.state === "out" ? "success" : ["pause", "pending", "off"].includes(b.state) ? "warning" : ["ready", "setup", "on"].includes(b.state) ? "accent" : ""}">${esc(statusLabel(b))}</span>`;
  const can = (p) => worker().permissions.includes(p),
    online = () =>
      state.online &&
      state.devices.mes === "connected" &&
      state.devices.network === "connected";
  const requestNames = {
    return: "Đổi trả nguyên liệu",
    material: "Cấp nguyên liệu",
    solder: "Cấp Solder",
    issue: "Báo phát sinh",
    reject: "Từ chối IN",
  };
  const requestStatus = {
    waiting: "Chờ tiếp nhận",
    processing: "Đang xử lý",
    accept: "Chờ xác nhận nhận",
    done: "Hoàn tất",
    rejected: "Bị từ chối",
  };
  function save() {
    Core.persist(state);
  }
  function toast(text) {
    $("#toast").textContent = text;
    $("#toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 3500);
  }
  function error(text) {
    const el = dialog.open
      ? dialog.querySelector(".form-error")
      : app.querySelector(".page-error");
    if (el) {
      el.textContent = text;
      el.hidden = false;
    } else
      showDialog(
        "Chưa thể thực hiện",
        `<p class="context-note warning" role="alert">${esc(text)}</p>`,
        btn("Đã hiểu", "close"),
      );
  }
  function closeDialog() {
    capturePauseDraft();
    if (pauseFormContext) {
      const b = bag(pauseFormContext.bagId),
        t = b?.pauseSession?.tasks.find(
          (t) => t.id === pauseFormContext.taskId,
        );
      if (t?.status === "draft") {
        t.lastClosedAt = Date.now();
        b.events.push({
          at: t.lastClosedAt,
          text: "Tạm gác form " + t.label + " · Bag vẫn PAUSE",
          pauseSessionId: b.pauseSession.id,
          pauseTaskId: t.id,
        });
        save();
      }
    }
    Keyboard.close();
    if (dialog.open) dialog.close();
    dialog.innerHTML = "";
    modalBagId = null;
    drawerState = null;
    pauseFormContext = null;
    delete dialog.dataset.drawer;
    dialog.removeAttribute("aria-label");
  }
  function showDialog(
    title,
    body,
    footer = btn("Đóng", "close"),
    form = "",
    wide = false,
    contextId = selectedId,
  ) {
    closeDialog();
    modalBagId = contextId;
    dialog.className =
      (wide ? "wide " : "") + (view === "work" ? "execution-context" : "");
    dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2>${btn(icon("close"), "close", "icon", 'aria-label="Đóng hộp thoại"')}</div>${form ? `<form class="dialog-form" data-form="${form}" novalidate>` : ""}<div class="dialog-body">${body}<p class="form-error" role="alert"></p></div><div class="dialog-foot">${footer}</div>${form ? "</form>" : ""}`;
    dialog.showModal();
  }
  function showDrawer(
    title,
    body,
    footer = btn("Đóng", "close"),
    form = "",
    contextId = selectedId,
    kind = "info",
  ) {
    showDialog(title, body, footer, form, false, contextId);
    dialog.classList.add("execution-drawer");
    dialog.dataset.drawer = kind;
    drawerState = { kind, contextId };
  }
  const cancel = () => btn("Hủy", "close"),
    submit = (label) =>
      `<button type="submit" class="btn primary">${label}</button>`;
  const field = (
    label,
    name,
    value = "",
    type = "text",
    attrs = "",
    help = "",
  ) =>
    `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" inputmode="none" autocomplete="off" ${attrs}>${help ? `<small>${help}</small>` : ""}</div>`;
  const noteField = (required = false) =>
    `<div class="field full"><label for="f-note">Ghi chú${required ? " *" : ""}</label><textarea id="f-note" name="note" inputmode="none" maxlength="500" ${required ? "required" : ""}></textarea></div>`;
  const context = (b) =>
    `<div class="dialog-context"><strong>Bag ${b.id}</strong> · ${esc(b.item)} · ${b.wc}<small>${esc(worker().name)} · Seat 08 · ${b.mo} · ${new Date().toLocaleDateString("vi-VN")}</small></div>`;
  const choices = (name, values, selected = "") =>
    `<div class="choice-group"><input type="hidden" name="${name}" value="${esc(selected)}"><div class="choices">${values
      .map((v) => {
        const [value, label] = Array.isArray(v) ? v : [v, v];
        return btn(
          esc(label),
          "choice",
          "",
          `data-value="${esc(value)}" aria-pressed="${String(value) === String(selected)}"`,
        );
      })
      .join("")}</div></div>`;
  async function commit(
    change,
    message,
    { local = false, guard = true, afterSuccess = null, key = null } = {},
  ) {
    if (busy) return;
    let before,
      succeeded = false;
    const beforeView = view,
      beforeSelected = selectedId;
    try {
      if (typeof guard === "function") guard();
      else if (guard) Core.assertBag(state, bag(), "execute");
      before = JSON.stringify(state);
      busy = true;
      document.body.classList.add("is-busy");
      $("#saving").hidden = false;
      if (!local)
        await Services.api.transact(
          key ||
            `${state.revision}:${modalBagId || selectedId}:${dialog.querySelector("[data-form]")?.dataset.form || "action"}`,
          state,
        );
      change();
      state.revision++;
      state.savedAt = Date.now();
      save();
      closeDialog();
      render();
      if (message) toast(message);
      succeeded = true;
    } catch (e) {
      if (before) state = JSON.parse(before);
      view = beforeView;
      selectedId = beforeSelected;
      error(e.message);
    } finally {
      busy = false;
      document.body.classList.remove("is-busy");
      $("#saving").hidden = true;
      flushAssignments();
    }
    if (succeeded && afterSuccess) {
      try {
        await afterSuccess();
      } catch (e) {
        error(e.message);
      }
    }
    return succeeded;
  }
  function transition(b, next, text) {
    Core.validateState(state, b, next);
    b.state = next;
    event(b, text);
    state.currentId = b.id;
    if (
      ["setup", "on", "pause", "pending", "off"].includes(next) &&
      (next !== "pending" || b.receivedAt)
    )
      state.activeExecutionBagId = b.id;
    else if (next === "out" && state.activeExecutionBagId === b.id)
      state.activeExecutionBagId = null;
  }
  function fullViewButton() {
    if (window.__MES_BROWSER_URL__)
      return `<a class="btn icon" href="${esc(window.__MES_BROWSER_URL__)}" target="_blank" rel="noopener noreferrer" aria-label="Mở full view trong trình duyệt">${icon("maximize")}</a>`;
    return btn(
      icon(document.fullscreenElement ? "minimize" : "maximize"),
      "fullscreen",
      "icon",
      'aria-label="Toàn màn hình"',
    );
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen)
        await document.documentElement.requestFullscreen();
      else error("Trình duyệt chưa hỗ trợ Fullscreen.");
    } catch {
      error("Trình duyệt chưa cho phép Fullscreen trong ngữ cảnh này.");
    }
  }
  // One Global Header component, two variants: "list" (unchanged) and
  // "execution" (single 64px tier: back · Bag · status · icon tools · worker).
  function header() {
    const b = view === "work" ? bag() : null;
    if (b) {
      const incoming = Sevago.Receiving.incoming(state).length;
      return `<header class="topbar topbar-execution" data-variant="execution">${btn('<span aria-hidden="true">←</span>', "back", "icon header-back", 'aria-label="Về danh sách Bag"')}<div class="header-bag"><h1>Bag ${esc(b.id)}</h1>${badge(b)}</div><div class="header-tools">${btn(icon("scan"), "scan", "icon", 'aria-label="Quét mã Bag"')}${btn(icon("packagePlus") + '<span class="receive-count" aria-hidden="true">' + incoming + "</span>", "incoming", "icon quick-receive", 'aria-label="Nhận thêm Bag · ' + incoming + ' chờ nhận"')}${fullViewButton()}${btn(icon("bell"), "notifications", "icon", 'aria-label="Thông báo"')}<button class="profile profile-compact" data-action="account" aria-label="${esc(worker().name)} · ${worker().id} · Công nhân"><span><strong>${esc(worker().name)}</strong><small>${worker().id}</small></span>${icon("user")}</button></div></header>`;
    }
    return `<header class="topbar"><div class="top-left"><div class="brand">SEVAGO<small>Thực thi sản xuất</small></div><div class="location"><strong>XSX · Line 01 · B4</strong><small>Seat 08${state.settings.model === "HUMAN_MACHINE" ? " · M-1233" : " · Chỉ người"}</small></div></div>${searchScan()}<div class="worker">${btn(icon("refresh"), "refresh", "icon refresh-button" + (listLoading ? " is-loading" : ""), `aria-label="${listLoading ? "Đang đồng bộ danh sách Bag" : "Làm mới danh sách Bag"}" aria-busy="${listLoading}"${listLoading ? " disabled" : ""}`)}${fullViewButton()}${btn(icon("bell"), "notifications", "icon", 'aria-label="Thông báo"')}<button class="profile" data-action="account"><span><strong>${esc(worker().name)}</strong><small>${worker().id} · Công nhân</small></span>${icon("user")}</button></div></header>`;
  }
  function deviceStatus(k) {
    const v = state.devices[k];
    return v === "connected"
      ? ["ok", "Sẵn sàng"]
      : v === "connecting"
        ? ["warn", "Đang nối"]
        : ["error", "Mất kết nối"];
  }
  function visibleCount() {
    const shown = filtered().length,
      total = assigned().length;
    return shown === total ? `${total} Bag` : `${shown}/${total} Bag`;
  }
  function listFooter() {
    const all = assigned(),
      done = all.filter((b) => b.state === "out"),
      good = done.reduce((s, b) => s + (b.good || 0), 0),
      notReceived = all.filter((b) => Core.bagGroup(b) === "in").length;
    // Daily workload in one compact line (no statistic cards).
    return `<footer class="footer list-footer"><span class="today-total daily-summary">Hôm nay <strong>${all.length}</strong> · Đã nhận <strong>${all.length - notReceived}</strong> · Chưa nhận <strong>${notReceived}</strong> · Đã OUT <strong>${done.length} Bag</strong> · <strong>${good} chiếc</strong> đạt</span><span class="footer-sep" aria-hidden="true"></span><span class="footer-count">Tổng <strong id="visible-count">${visibleCount()}</strong></span>${systemFooter()}<button type="button" class="footer-demo" data-action="demo">Chế độ thử · v3</button></footer>`;
  }
  function systemFooter() {
    const mes = online() ? ["ok", "Mô phỏng"] : ["error", "Ngoại tuyến"],
      devices = [
        ["MES", mes],
        ["Scanner", deviceStatus("scanner")],
        ["Cân", deviceStatus("scale")],
      ];
    return `<button type="button" class="device-strip" data-action="devices" aria-label="Mở Device Center · ${devices.map(([n, [, t]]) => n + ": " + t).join(" · ")}">${devices.map(([n, [tone, t]]) => `<span class="device-pill" data-tone="${tone}"><i aria-hidden="true"></i>${n}<b>${t}</b></span>`).join("")}</button>${Core.persistent ? "" : '<span class="storage-note">Chỉ lưu phiên</span>'}`;
  }
  function footer() {
    if (view === "list") return listFooter();
    if (view === "work")
      return `<footer class="footer system-footer">${systemFooter()}<button type="button" class="footer-demo" data-action="demo">Chế độ thử · v6</button></footer>`;
    const status = (k) =>
      state.devices[k] === "connected"
        ? "Sẵn sàng mẫu"
        : state.devices[k] === "connecting"
          ? "Đang nối mẫu"
          : "Mất kết nối mẫu";
    return `<footer class="footer"><button data-action="devices">${icon(online() ? "wifi" : "alert")} MES: ${online() ? "Mô phỏng" : "Ngoại tuyến"}</button><span>Scanner: ${status("scanner")} · Cân: ${status("scale")}</span><span class="footer-location">B4 · Seat 08 · ${Core.persistent ? "Demo Data" : "Demo · Chỉ lưu phiên"}</span><button data-action="demo">${view === "work" ? "Chế độ thử · v4" : "Chế độ thử · v3"}</button></footer>`;
  }
  function pageHeader(title, back = false) {
    return `<div class="toolbar toolbar-compact"><div class="page-copy">${back ? btn("‹ Danh sách Bag", "back", "back-button") : ""}<h1>${title}</h1>${!back ? "<p>Ca làm hiện tại · Dữ liệu minh họa</p>" : ""}</div><div class="toolbar-controls">${btn(icon("clipboard") + "Yêu cầu · " + activeRequests().length, "requests")}</div></div>`;
  }
  // V7 · Industrial kiosk login (employee code + integrated numeric keypad).
  // The typed code lives only in memory (never Local Storage) and is cleared on
  // logout, so a previous worker is never logged in again automatically.
  const isKiosk = () => state.settings.kioskAuthorized !== false;
  const deviceInfo = () => ({
    ...Mock.device,
    ...(state.settings.device || {}),
    // `??` so an explicitly empty value means "not configured".
    wc: state.settings.deviceWc ?? state.settings.device?.wc ?? Mock.device.wc,
    seat:
      state.settings.deviceSeat ??
      state.settings.device?.seat ??
      Mock.device.seat,
  });
  let loginCode = "",
    loginStatus = { state: "idle", message: "" };
  const codeRule = () =>
    deviceInfo().employeeCode || { pattern: "^[0-9]+$", maxLength: 20 };
  const codeValid = (v) => !!v && new RegExp(codeRule().pattern).test(v);
  const loginMessages = {
    empty: "Nhập mã nhân viên.",
    "not-found": "Mã nhân viên không tồn tại. Kiểm tra lại mã.",
    inactive: "Nhân viên đã ngừng hoạt động. Liên hệ quản lý ca.",
    "station-permission":
      "Bạn chưa có quyền làm việc tại trạm này. Liên hệ quản lý ca.",
    station: "Trạm làm việc chưa được cấu hình. Liên hệ bộ phận IT.",
    offline: "Mất kết nối MES. Kiểm tra mạng rồi thử lại.",
    kiosk: "Thiết bị chưa được cấp quyền Kiosk. Liên hệ bộ phận IT.",
    session: "Phiên đăng nhập không hợp lệ. Đăng nhập lại.",
    mismatch: "Mã không đúng với công nhân của phiên đang khóa.",
  };
  const friendly = (e) =>
    loginMessages[e?.code] || "Lỗi hệ thống. Thử lại hoặc báo quản lý ca.";
  function authView() {
    const d = deviceInfo(),
      locked = state.auth.locked,
      machine =
        state.settings.model === "HUMAN_MACHINE" && d.machine
          ? " · " + d.machine
          : "",
      st = loginStatus.state,
      ready = codeValid(loginCode) && isKiosk(),
      rule = codeRule();
    const brand = `<aside class="login-brand" aria-label="Trạm làm việc"><div class="login-logo">SEVAGO</div><svg class="login-factory" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 40V10h6v14l8-6v6l8-6v6l8-6v22H8Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M15 33h2m6 0h2m6 0h2" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg><h2>Thực thi sản xuất</h2><p class="login-sub">Worker Execution System</p><hr><p class="login-station">${esc(d.site)} · ${esc(d.line)}${d.wc ? " · " + esc(d.wc) : ""}</p><p class="login-seat">Seat ${esc(d.seat || "—")}${esc(machine)}</p></aside>`;
    const buttonLabel =
      st === "loading"
        ? '<span class="login-spinner" aria-hidden="true"></span>Đang kiểm tra…'
        : st === "success"
          ? "✓ Đăng nhập thành công"
          : locked
            ? "Mở khóa"
            : "Đăng nhập";
    const demoHint =
      d.demo && state.settings.demoMode !== false && !locked
        ? '<p class="login-demo">Mã nhân viên demo: 06312 · 05679 · 00887</p>'
        : "";
    const form = `<section class="login-form-panel"><form data-form="${locked ? "unlock" : "login"}" novalidate class="login-form"><h1>${locked ? "Màn hình đã khóa" : "Đăng nhập"}</h1><p class="login-desc">${locked ? `Nhập lại mã nhân viên của ${esc(worker().name)} để mở khóa. Bag và Timer được giữ nguyên.` : "Nhập mã số nhân viên để bắt đầu làm việc."}</p><label class="login-field${st === "error" ? " has-error" : ""}" for="employee-code"><span>Mã nhân viên</span><input id="employee-code" name="employee" type="text" inputmode="none" data-keyboard="off" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="${rule.maxLength}" placeholder="Nhập mã nhân viên" value="${esc(loginCode)}" aria-describedby="login-error" aria-invalid="${st === "error"}"></label><p class="page-error login-error" id="login-error" role="alert"${loginStatus.message ? "" : " hidden"}>${esc(loginStatus.message)}</p>${!isKiosk() ? `<p class="login-error" role="alert">${esc(loginMessages.kiosk)}</p>` : ""}${Sevago.Keypad.render("employee-code", { label: "Bàn phím số nhập mã nhân viên" })}<button type="submit" class="btn primary login-submit" data-state="${st}" ${ready && st !== "loading" && st !== "success" ? "" : "disabled"} aria-busy="${st === "loading"}">${buttonLabel}</button>${demoHint}${locked && !online() ? btn("Khôi phục MES mẫu", "auth-reconnect") : ""}</form></section>`;
    return `<main class="login-screen">${brand}${form}</main>`;
  }
  // Update the login form in place (no full re-render → no layout shift).
  function syncLogin() {
    const input = $("#employee-code");
    if (!input) return;
    if (input.value !== loginCode) input.value = loginCode;
    const btnEl = $(".login-submit");
    btnEl.disabled =
      !(codeValid(loginCode) && isKiosk()) ||
      ["loading", "success"].includes(loginStatus.state);
    const err = $("#login-error");
    err.textContent = loginStatus.message;
    err.hidden = !loginStatus.message;
    input
      .closest(".login-field")
      .classList.toggle("has-error", loginStatus.state === "error");
    input.setAttribute("aria-invalid", loginStatus.state === "error");
  }
  function setLoginCode(v) {
    loginCode = v;
    if (loginStatus.state === "error")
      loginStatus = { state: "idle", message: "" };
    syncLogin();
  }
  function filtered() {
    const rank = {
      on: 0,
      pause: 0,
      pending: 0,
      setup: 0,
      off: 1,
      ready: 2,
      in: 2,
      out: 3,
    };
    return assigned()
      .filter((b) => filter === "all" || Core.bagGroup(b) === filter)
      .filter((b) =>
        (b.id + " " + b.item).toLowerCase().includes(query.toLowerCase()),
      )
      .sort(
        (a, b) =>
          (a.dispatchRank ?? rank[a.state] * 1000) -
            (b.dispatchRank ?? rank[b.state] * 1000) ||
          (a.state === "out" ? b.outAt - a.outAt : 0),
      );
  }
  function rowsHtml() {
    return (
      filtered()
        .map(
          (b) =>
            `<tr tabindex="0" role="button" data-action="open-bag" data-id="${b.id}" aria-label="Mở Bag ${b.id}" class="${b.id === state.currentId && b.state !== "out" ? "current" : ""}${selection.ids.includes(b.id) ? " is-selected" : ""}">${selectCell(b)}<td><strong class="bag-code">${b.id}${b.priority ? '<span class="priority-dot" title="Ưu tiên"> · Ưu tiên</span>' : ""}</strong><small class="row-sub">${b.wc} · ${b.item}</small></td><td data-label="Số lượng">${b.receivedQty ?? b.qty} chiếc</td><td data-label="Trạng thái">${b.valid ? badge(b) : '<span class="badge error">Cần kiểm tra</span>'}</td><td data-label="Thời gian làm"><span ${b.state === "on" ? `data-table-timer="${b.id}"` : ""}>${b.startedAt ? elapsed(runTime(b)) : "—"}</span><small class="row-sub">${b.startedAt ? "ON " + time(b.startedAt) : b.receivedAt ? "IN " + time(b.receivedAt) : b.handoverWave ? `Chưa nhận · Đợt ${b.handoverWave} ${b.handoverAt && b.handoverAt <= Date.now() ? "MC đã giao" : "dự kiến " + time(b.handoverAt)}` : "Chưa nhận"}</small></td><td data-label="Bàn giao">${time(b.outAt)}<small class="row-sub">${b.outAt ? b.good + " chiếc đạt" : "Chưa OUT"}</small></td><td class="row-chevron">${Sevago.Scan.requires(state, b) ? `<span class="row-scan" title="Quét mã để mở">${icon("barcode")}</span>` : icon("chevron")}</td></tr>`,
        )
        .join("") ||
      '<tr><td colspan="7" class="table-empty">Không có Bag phù hợp. Xóa tìm kiếm hoặc chọn trạng thái khác.</td></tr>'
    );
  }
  // Unified Search & Scan: one input (#bag-search / `query`) shared by typing,
  // the virtual keyboard and the HID scanner. Scanning only opens a Bag.
  function searchScan() {
    return `<div class="search-scan" role="search"><span class="search-scan-icon" aria-hidden="true">${icon("search")}</span><input id="bag-search" data-keyboard="code" aria-label="Tìm hoặc quét mã Bag" placeholder="Tìm hoặc quét mã Bag..." inputmode="none" autocomplete="off" enterkeyhint="search" value="${esc(query)}">${btn(icon("close"), "clear-search", "icon", `aria-label="Xóa tìm kiếm"${query ? "" : " hidden"}`)}${btn(icon("keyboard"), "search-keyboard", "icon", 'aria-label="Mở bàn phím ảo"')}${btn(icon("barcode"), "scan-arm", "icon", 'aria-label="Quét mã Bag bằng Scanner"')}</div>`;
  }
  // Enter / keyboard OK / scanner input: an exact Bag code opens that Bag through
  // the existing scan checks; anything else stays a filter.
  // Keystroke timing on the search box: a HID scanner types a whole code in a
  // fast burst; a person does not. Only a burst counts as a physical scan.
  let searchBurst = { start: 0, last: 0, count: 0 };
  function lookupSearch(raw, scanned = false) {
    const code = String(raw || "").trim();
    if (!code) return;
    if (state.bags.some((b) => b.id === code)) {
      if (scanned) scan(code);
      else openOrScan(code); // typed code is not proof of the physical Bag
      return;
    }
    if (/^[A-Z0-9-]{6,}$/i.test(code) && !filtered().length)
      error(`Không tìm thấy Bag có mã ${code} trong phạm vi của bạn.`);
  }
  function setQuery(value) {
    query = value;
    state.ui.query = value;
    state.ui.scroll = 0;
    save();
  }
  function listView() {
    const rows = assigned(),
      count = (states) => rows.filter((b) => states.includes(b.state)).length;
    // [filter, full label, short label (narrow widths), count]
    const tabs = [
      ["all", "Tất cả", "", rows.length],
      ["in", "Chờ nhận", "", Sevago.Receiving.incoming(state).length],
      ["waiting", "Chờ làm", "", count(["ready"])],
      [
        "active",
        "Đang xử lý",
        "",
        rows.filter((b) => Core.bagGroup(b) === "active").length,
      ],
      ["off", "Chờ bàn giao", "Chờ OUT", count(["off"])],
      ["out", "Đã bàn giao", "Đã OUT", count(["out"])],
    ];
    const tab = ([k, l, short, n]) =>
      `<button type="button" role="tab" aria-selected="${filter === k}" aria-pressed="${filter === k}" aria-label="${l} · ${n} Bag" data-action="filter" data-filter="${k}">${short ? `<span class="label-long">${l}</span><span class="label-short" aria-hidden="true">${short}</span>` : `<span>${l}</span>`}<span class="tab-count">${n}</span></button>`;
    const requests = activeRequests().length;
    return `<main class="today list-page"><h1 class="sr-only">Danh sách Bag</h1><div class="list-toolbar"><div class="filters" role="tablist" aria-label="Trạng thái Bag">${tabs.map(tab).join("")}</div><div class="list-tools">${btn(icon("check") + (selection.mode ? "Xong" : "Chọn"), "select-mode", "select-mode-button", `aria-pressed="${selection.mode}" aria-label="${selection.mode ? "Thoát chế độ chọn Bag" : "Chọn nhiều Bag"}"`)}${btn(icon("clipboard") + '<span class="label-long">Yêu cầu của tôi</span><span class="label-short" aria-hidden="true">Yêu cầu</span><span class="tab-count">' + requests + "</span>", "requests", "requests-button", `aria-label="Yêu cầu của tôi · ${requests} đang mở"`)}</div></div><p class="page-error" role="alert" hidden></p><div class="table-wrap${listLoading ? " is-refreshing" : ""}" aria-busy="${listLoading}">${listError ? `<div class="empty" role="alert"><p>${esc(listError)}</p>${btn("Thử lại", "refresh", "primary")}</div>` : `<table class="${selection.mode ? "is-selecting" : ""}"><thead><tr>${selection.mode ? '<th class="select-col"><span class="sr-only">Chọn</span></th>' : ""}<th>Bag / Công đoạn</th><th>Số lượng</th><th>Trạng thái</th><th>Thời gian làm</th><th>Bàn giao</th><th aria-label="Mở Bag"></th></tr></thead><tbody id="bag-rows">${rowsHtml()}</tbody></table>`}</div>${selectionBar()}</main>`;
  }
  function executionContext(b = bag()) {
    const other = Core.active(state),
      op = Core.operation(state, b);
    return {
      b,
      state,
      other,
      op,
      readOnly:
        b.state === "out" || !b.valid || Boolean(other && other.id !== b.id),
      esc,
      icon,
      btn,
      badge,
      can,
      runTime,
      setupTime,
      pauseTime,
      time,
      requests: ownRequests(),
      requestStatus,
      contextActions: Sevago.BusinessActions.resolve(state, b).map((x) =>
        x.id === "mc-weigh"
          ? { ...x, count: Sevago.Mc.pending(state).length }
          : x,
      ),
      online: online(),
      line: "XSX · Line 01",
      seat: "Seat 08",
    };
  }
  function executionView() {
    return bag() ? Sevago.Execution.page(executionContext()) : listView();
  }
  function supportingView() {
    const title = {
      requests: "Yêu cầu của tôi",
      history: "Lịch sử sản xuất",
      productivity: "Năng suất cá nhân",
      devices: "Quản lý thiết bị",
    }[view];
    let content = "";
    if (view === "requests") {
      const rows = ownRequests().slice().reverse();
      content = rows.length
        ? rows
            .map(
              (r) =>
                `<button class="request-card" data-action="request-detail" data-id="${r.id}"><span><strong>${r.id} · ${esc(r.title)}</strong><small>Bag ${r.bagId} · ${time(r.at)}</small></span><span class="badge ${r.status === "done" ? "success" : r.status === "rejected" ? "error" : "warning"}">${requestStatus[r.status]}</span></button>`,
            )
            .join("")
        : '<div class="empty">Chưa có yêu cầu. Mở Bag để gửi yêu cầu gắn đúng công đoạn.</div>';
    }
    if (view === "history") {
      content = `<ol class="timeline">${assigned()
        .flatMap((b) => b.events.map((e) => ({ ...e, id: b.id })))
        .sort((a, b) => b.at - a.at)
        .map(
          (e) =>
            `<li><time>${time(e.at)}</time><p><button class="text-button" data-action="open-bag" data-id="${e.id}">Bag ${e.id}</button> · ${esc(e.text)}</p></li>`,
        )
        .join("")}</ol>`;
    }
    if (view === "productivity") {
      const rows = assigned(),
        out = rows.filter((b) => b.state === "out");
      content = `<p class="context-note">Số liệu demo của ${esc(worker().name)} trong ca hiện tại. Chưa tính hiệu suất theo định mức.</p><dl class="detail-list productivity"><div><dt>Bag đã hoàn thành</dt><dd>${out.length} Bag</dd></div><div><dt>Sản lượng đạt</dt><dd>${out.reduce((s, b) => s + b.good, 0)} chiếc</dd></div><div><dt>Thời gian thực thi</dt><dd>${elapsed(rows.reduce((s, b) => s + runTime(b), 0))}</dd></div><div><dt>Thời gian tạm dừng / chờ</dt><dd>${elapsed(rows.reduce((s, b) => s + pauseTime(b), 0))}</dd></div></dl>`;
    }
    if (view === "devices") {
      content = `<p class="context-note">Tất cả trạng thái bên dưới là mô phỏng. Chưa xác thực thiết bị vật lý hoặc MES thật.</p>${Object.entries(
        {
          mes: "MES Server",
          network: "Mạng nội bộ",
          scanner: "Barcode Scanner HID",
          scale: "Cân điện tử",
          machine: "Máy M-1233",
          printer: "Máy in tem",
        },
      )
        .filter(
          ([k]) => k !== "machine" || state.settings.model === "HUMAN_MACHINE",
        )
        .map(
          ([k, l]) =>
            `<div class="device-row"><div><strong>${l}</strong><small>${{ connected: "Connected · Mô phỏng", disconnected: "Disconnected · Mô phỏng", connecting: "Connecting · Mô phỏng", error: "Error · Mô phỏng" }[state.devices[k]]}</small></div>${btn("Chi tiết", "device-detail", "", `data-device="${k}"`)}${btn(state.devices[k] === "connected" ? "Ngắt mẫu" : "Kết nối lại", "device-toggle", "", `data-device="${k}"`)}</div>`,
        )
        .join("")}${btn("Cấu hình Kiosk thử nghiệm", "kiosk")}`;
    }
    return `<main class="support-page">${pageHeader(title, true)}<p class="page-error" role="alert" hidden></p><section class="support-body">${content}</section></main>`;
  }
  function render() {
    Keyboard.close();
    const ready =
      state.auth.authenticated &&
      state.auth.workspaceConfirmed &&
      !state.auth.locked;
    app.classList.toggle("is-execution", Boolean(ready && view === "work"));
    app.classList.toggle("is-list", Boolean(ready && view === "list"));
    document.body.dataset.motion =
      state.settings.motion === false ? "off" : "on";
    app.classList.toggle(
      "compact-shell",
      Boolean(ready && ["list", "work"].includes(view)),
    );
    document.body.classList.toggle(
      "execution-open",
      Boolean(ready && view === "work"),
    );
    app.innerHTML = ready
      ? header() +
        (!online()
          ? '<div class="offline" role="alert">Mất kết nối MES mô phỏng · Giao dịch mới bị chặn, dữ liệu đã lưu được giữ nguyên.</div>'
          : "") +
        `<div class="content">${view === "list" ? listView() : view === "work" ? executionView() : supportingView()}</div>` +
        footer()
      : authView();
    if (ready && view === "list") {
      $(".table-wrap").scrollTop = state.ui.scroll || 0;
    }
  }
  function navigate(next) {
    if (view === "list") {
      state.ui = { filter, query, scroll: $(".table-wrap")?.scrollTop || 0 };
      save();
    }
    closeDialog();
    view = next;
    render();
  }
  let lastRefreshAt = 0;
  async function refresh() {
    // Anti-repeat: ignore taps while syncing and within 800ms of the last sync.
    if (listLoading || Date.now() - lastRefreshAt < 800) return;
    lastRefreshAt = Date.now();
    if (view === "list" && $(".table-wrap"))
      state.ui = { filter, query, scroll: $(".table-wrap").scrollTop };
    listLoading = true;
    listError = "";
    render();
    try {
      await Services.api.list(state);
    } catch (e) {
      listError = e.message;
    } finally {
      listLoading = false;
      render();
    }
  }
  /* ---------------- V7 · Scan-first: Barcode Scan Modal ---------------- */
  // scanCtx: { mode: "single" | "batch", purpose: "open" | "receive",
  //            expectedId, items: [bagId], error, last, manual }
  let scanCtx = null;
  function openScanModal(opts = {}) {
    if (!state.auth.authenticated || state.auth.locked)
      throw Error("Đăng nhập trước khi quét Bag.");
    scanCtx = {
      mode: opts.mode || "single",
      purpose: opts.purpose || "open",
      expectedId: opts.expectedId || null,
      items: [],
      error: "",
      last: "",
      manual: false,
    };
    renderScanModal(true);
  }
  function scanItemsTotals() {
    const bags = scanCtx.items.map(bag),
      units = {};
    for (const b of bags) {
      const op = Core.operation(state, b);
      units[op.weightUnit] =
        (units[op.weightUnit] || 0) + (Number(b.previousWeight) || 0);
    }
    const prec = bags[0] ? Core.operation(state, bags[0]).weightPrecision : 3;
    return {
      count: bags.length,
      qty: bags.reduce((a, b) => a + (Number(b.qty) || 0), 0),
      weight:
        Object.entries(units)
          .map(([u, v]) => `${v.toFixed(prec)} ${esc(u)}`)
          .join(" · ") || "—",
    };
  }
  function renderScanModal(open = false) {
    if (!scanCtx) return;
    const c = scanCtx,
      scannerOk = state.devices.scanner === "connected",
      receive = c.purpose === "receive",
      expected = c.expectedId && bag(c.expectedId);
    const modeSwitch =
      receive || c.mode === "batch" || !c.expectedId
        ? `<div class="scan-modes" role="tablist">${[
            ["single", "Quét 1 Bag"],
            ["batch", "Quét nhiều Bag · IN"],
          ]
            .map(
              ([m, l]) =>
                `<button type="button" role="tab" class="sd-chip" data-action="scan-mode" data-mode="${m}" aria-pressed="${c.mode === m}">${l}</button>`,
            )
            .join("")}</div>`
        : "";
    const status = `<p class="scan-status" data-ok="${scannerOk}">${icon(scannerOk ? "check" : "alert")}Scanner ${scannerOk ? "sẵn sàng · Quét mã trên Bag vật lý" : "mất kết nối · dùng nhập mã dự phòng theo quyền"}</p>`;
    const art = `<div class="scan-art" aria-hidden="true">${icon("barcode")}<i></i></div>`;
    const target = expected
      ? `<p class="scan-expected">Bag dự kiến <strong>${esc(expected.id)}</strong><small>${esc(expected.item)} · ${esc(statusLabel(expected))}</small></p>`
      : `<p class="scan-expected">${receive ? "Quét Bag MC vừa bàn giao để kiểm tra và IN" : "Quét mã Bag bất kỳ trong phân công của bạn"}</p>`;
    const err = `<p class="scan-error" role="alert"${c.error ? "" : " hidden"}>${esc(c.error)}</p>`;
    const list =
      c.mode === "batch"
        ? (() => {
            const t = scanItemsTotals();
            return `<div class="scan-batch"><p class="scan-batch-sum"><strong>${t.count}</strong> Bag · SL <strong>${t.qty}</strong> chiếc · TL trước IN <strong>${t.weight}</strong></p><ul class="scan-batch-list">${
              c.items
                .map((id) => {
                  const b = bag(id);
                  return `<li><span><strong>${esc(id)}</strong><small>${esc(b.item)} · ${b.qty} chiếc · ${Number(b.previousWeight || 0).toFixed(Core.operation(state, b).weightPrecision)} ${esc(Core.operation(state, b).weightUnit)}</small></span>${btn(icon("close"), "scan-remove", "icon", `data-id="${esc(id)}" aria-label="Bỏ Bag ${esc(id)} khỏi danh sách"`)}</li>`;
                })
                .join("") ||
              '<li class="scan-batch-empty">Chưa có Bag. Quét lần lượt từng Bag.</li>'
            }</ul></div>`;
          })()
        : "";
    const manual = can("manualScan")
      ? c.manual
        ? `<div class="scan-manual"><p class="sub">Chỉ dùng khi Scanner lỗi. Nhập tay được ghi Audit Log, không thay cho quét khi Scanner hoạt động.</p><div class="fields">${field("Mã Bag", "manualCode", "", "text", 'data-keyboard="digits" maxlength="20" autocomplete="off"')}${field("Lý do nhập tay *", "manualReason", "", "text", 'data-keyboard="text" maxlength="120"')}</div>${btn("Xác nhận mã nhập tay", "scan-manual-confirm")}</div>`
        : btn("Nhập mã dự phòng", "scan-manual", "scan-manual-toggle")
      : "";
    const demo = `<div class="scan-demo"><span>Mô phỏng Scanner (Demo)</span>${[
      ...(c.expectedId ? [[c.expectedId, "Quét đúng Bag"]] : []),
      ...demoScanCodes(),
    ]
      .map(([code, label]) =>
        btn(esc(label), "scan-demo", "", `data-code="${esc(code)}"`),
      )
      .join("")}</div>`;
    const body = `${modeSwitch}${target}${art}${status}${err}${list}${manual}${demo}`;
    const foot =
      btn(
        receive ? "Danh sách chờ nhận" : "Hủy",
        receive ? "scan-open-list" : "scan-cancel",
      ) +
      (receive ? btn("Hủy", "scan-cancel") : "") +
      (c.mode === "batch"
        ? `<button type="button" class="btn primary" data-action="scan-batch-in" ${c.items.length ? "" : "disabled"}>Nhận IN · ${c.items.length} Bag</button>`
        : "");
    const title = `Quét mã Bag<small class="dialog-sub">${receive ? "Quick Receive · Bag đang làm giữ nguyên" : c.mode === "batch" ? "Batch Scan → Batch IN" : "Xác thực Bag vật lý trước khi tác nghiệp"}</small>`;
    if (open || !dialog.open || dialog.dataset.drawer !== "scan") {
      showDialog(title, body, foot, "", false, selectedId);
      dialog.classList.add("scan-modal");
      dialog.dataset.drawer = "scan";
    } else {
      dialog.querySelector(".dialog-body").innerHTML =
        body + '<p class="form-error" role="alert"></p>';
      dialog.querySelector(".dialog-foot").innerHTML = foot;
    }
    dialog.dataset.mode = c.mode;
    // Keep focus off inputs so the HID scanner is captured by the adapter.
    dialog
      .querySelector(".dialog-head [data-action=close]")
      ?.focus({ preventScroll: true });
  }
  // Demo-only scan codes for the trap cases (never Production data).
  function demoScanCodes() {
    const mine = (b) => b.ownerId === worker().id;
    const other = state.bags.find((b) => !mine(b) && b.wc === worker().wc);
    const wrongWc = state.bags.find((b) => mine(b) && b.wc !== worker().wc);
    const waiting = assigned().find(
      (b) => Core.bagGroup(b) === "in" && b.id !== scanCtx?.expectedId,
    );
    return [
      ...(waiting
        ? [
            [
              waiting.id,
              scanCtx?.expectedId
                ? "Quét Bag khác"
                : "Bag chờ nhận " + waiting.id.slice(-3),
            ],
          ]
        : []),
      ...(other ? [[other.id, "Bag công nhân khác"]] : []),
      ...(wrongWc ? [[wrongWc.id, "Bag sai công đoạn"]] : []),
      ["381799999", "Mã không tồn tại"],
    ];
  }
  // Single entry point for every scan while the modal is open.
  function handleModalScan(code, method = "scan") {
    const c = scanCtx;
    const res = Sevago.Scan.validate(state, code, {
      expectedId: c.mode === "single" ? c.expectedId : null,
      purpose:
        c.mode === "batch" || c.purpose === "receive" ? "receive" : "open",
    });
    c.last = code;
    if (!res.ok) {
      c.error = res.error;
      Sevago.Scan.audit(state, "scan-rejected", {
        code,
        kind: res.kind,
        method,
      });
      save();
      renderScanModal();
      return;
    }
    const b = res.bag;
    if (c.mode === "batch") {
      if (c.items.includes(b.id)) {
        c.error = `Bag ${b.id} đã có trong danh sách (quét trùng).`;
        renderScanModal();
        return;
      }
      c.items.push(b.id);
      c.error = "";
      Sevago.Scan.mark(state, b, method);
      Sevago.Scan.audit(state, "scan-verified", {
        code,
        method,
        mode: "batch",
      });
      save();
      renderScanModal();
      return;
    }
    Sevago.Scan.mark(state, b, method);
    Sevago.Scan.audit(state, "scan-verified", {
      code,
      method,
      mode: "single",
      purpose: c.purpose,
    });
    save();
    const purpose = c.purpose;
    scanCtx = null;
    closeDialog();
    if (purpose === "receive") {
      openReceive([b.id]); // compact IN confirmation; active Bag untouched
      return;
    }
    // Route to the Bag's real state; never transition here. The scanned code
    // shares the list search state (Unified Search & Scan).
    setQuery(b.id);
    openBag(b.id, true);
  }
  // Opening a Bag that needs a physical scan goes through the modal.
  function openOrScan(id) {
    const b = bag(id);
    if (b && Sevago.Scan.requires(state, b)) {
      openScanModal({ expectedId: id });
      return;
    }
    openBag(id);
  }
  function openBag(id, fromScan = false) {
    try {
      const b = bag(id);
      Core.assertBag(state, b);
      if (!b.valid && fromScan) throw Error(b.invalidReason);
      // V7: a verified scan routes to the Bag's detail. If another Bag is being
      // executed, the scanned Bag opens read-only (sequential rule unchanged);
      // receiving it stays available through Quick Receive.
      const other = fromScan && b.state !== "out" ? Core.active(state) : null;
      selectedId = id;
      navigate("work");
      if (fromScan)
        toast(
          other && other.id !== b.id
            ? `Đã xác thực Bag ${id} · Chỉ xem vì đang làm Bag ${other.id}. Dùng Nhận Bag để IN.`
            : "Đã xác thực Bag " + id + " · Chưa chuyển trạng thái.",
        );
    } catch (e) {
      error(e.message);
    }
  }
  function scan(code) {
    if (state.devices.scanner !== "connected") {
      error("Scanner mô phỏng mất kết nối. Dùng nhập mã thủ công.");
      return;
    }
    manualScan(code);
  }
  function manualScan(code) {
    if (busy) {
      toast("Đang ghi nhận thao tác. Quét lại sau khi hoàn tất.");
      return;
    }
    if (scanCtx && dialog.open && dialog.dataset.drawer === "scan") {
      handleModalScan(code);
      return;
    }
    // Scanning while the waiting list is open = Quick Receive of that Bag.
    if (drawerState?.kind === "incoming-list") {
      openScanModal({ purpose: "receive" });
      handleModalScan(code);
      return;
    }
    // A barcode must never land in another open business form.
    if (dialog.open) {
      toast(`Đang mở form · đã bỏ qua mã ${code}. Đóng form rồi quét lại.`);
      return;
    }
    if (code === lastScan && Date.now() - scanAt < 1200) {
      toast("Bỏ qua mã vừa quét trùng.");
      return;
    }
    lastScan = code;
    scanAt = Date.now();
    if (!state.auth.authenticated || state.auth.locked) {
      error("Đăng nhập và xác nhận vị trí trước khi quét Bag.");
      return;
    }
    if (state.settings.sound) {
      try {
        const a = new (window.AudioContext || window.webkitAudioContext)(),
          o = a.createOscillator(),
          g = a.createGain();
        o.connect(g);
        g.connect(a.destination);
        g.gain.value = 0.04;
        o.start();
        o.stop(a.currentTime + 0.08);
        o.onended = () => a.close();
      } catch {}
    }
    // Same input state as typing / virtual keyboard.
    setQuery(code);
    const input = $("#bag-search");
    if (input) input.value = code;
    const res = Sevago.Scan.validate(state, code);
    if (!res.ok) {
      Sevago.Scan.audit(state, "scan-rejected", {
        code,
        kind: res.kind,
        method: "scan",
      });
      save();
      error(res.error);
      return;
    }
    Sevago.Scan.mark(state, res.bag, "scan");
    Sevago.Scan.audit(state, "scan-verified", {
      code,
      method: "scan",
      mode: "header",
    });
    save();
    openBag(code, true);
  }
  function showScan() {
    showDialog(
      "Quét hoặc nhập mã Bag",
      `<p class="context-note">Đưa Barcode vào Scanner hoặc nhập mã bằng bàn phím ảo. Quét mã chỉ mở Bag.</p>${field("Mã Bag", "code", "", "text", 'data-keyboard="code" required maxlength="30"')}<div class="demo-options">${btn("Quét mẫu · 381746438", "scan-sample")}${btn("Thử mã không tồn tại", "scan-invalid")}${btn("Thử Bag ngoài quyền · 381746464", "scan-outside")}${btn("Thử sai công đoạn · 381746463", "scan-wrong")}</div>`,
      cancel() + submit("Mở Bag"),
      "scan",
    );
  }
  function showInfo() {
    showDrawer(
      "Thông tin Bag · " + bag().id,
      Sevago.Execution.info(executionContext()),
    );
    dialog.classList.add("bag-info-drawer");
  }
  function incomingRows() {
    return (
      Sevago.Receiving.incoming(state)
        .map((b) => {
          const p = Sevago.Receiving.policy(state, b);
          return `<article class="incoming-bag"><div><strong>Bag ${esc(b.id)}</strong><p>${esc(b.item)}</p><small>${esc(b.wc)} · ${b.qty} chiếc · ${Sevago.Receiving.format(b.previousWeight, p)} ${esc(p.unit)}</small></div>${b.blockingRequest ? btn("Xem yêu cầu", "request-detail", "", `data-id="${b.blockingRequest}"`) : btn(icon("barcode") + "Quét để nhận", "incoming-select", "", `data-id="${b.id}"`)}</article>`;
        })
        .join("") || '<p class="context-note">Không còn Bag chờ nhận.</p>'
    );
  }
  const qcButton = () =>
    btn("QC phân công thêm · Demo", "qc-assign", "demo-qc");
  function incomingList() {
    const rows = Sevago.Receiving.incoming(state);
    showDrawer(
      "Chờ nhận · " + rows.length,
      `<p class="context-note">Chọn Bag rồi quét mã trên Bag vật lý để xác nhận IN.</p><div class="incoming-bags">${incomingRows()}</div>`,
      btn("Đóng · Giữ Bag đang làm", "close"),
      "",
      selectedId,
      "incoming-list",
    );
  }
  function onQcAssignment(record) {
    if (busy) {
      pendingAssignments.push(record);
      return;
    }
    applyAssignment(record);
  }
  function applyAssignment(record) {
    if (state.bags.some((b) => b.id === record.id)) return;
    state.bags.push(record);
    state.revision++;
    save();
    refreshAssignmentUI();
    toast("QC phân công thêm Bag " + record.id + " · Chưa IN.");
  }
  // MES rule for stopping work to receive another Bag is not confirmed. Policy
  // comes from operation.receiving.interruption; "record-only" logs the interval
  // on the active Bag without changing its timers or state.
  function recordReceivingInterruption(received) {
    const session = receivingSession;
    receivingSession = null;
    const active = session && bag(session.activeBagId);
    if (!active || active.id === received.id || session.activeState !== "on")
      return;
    const policy = Core.operation(state, active).receiving?.interruption;
    if (policy !== "record-only") return;
    const now = Date.now(),
      ms = now - session.startedAt;
    active.receivingInterruptions = active.receivingInterruptions || [];
    active.receivingInterruptions.push({
      startedAt: session.startedAt,
      endedAt: now,
      ms,
      receivedBagId: received.id,
      policy,
    });
    event(
      active,
      `Nhận Bag ${received.id} trong lúc ON · ${Sevago.Execution.duration(ms)} · Chỉ ghi nhận, không trừ thời gian gia công`,
    );
  }
  function flushAssignments() {
    const queued = pendingAssignments.splice(0);
    for (const record of queued) applyAssignment(record);
  }
  function refreshAssignmentUI() {
    const count = Sevago.Receiving.incoming(state).length;
    document
      .querySelectorAll(".receive-count")
      .forEach((el) => (el.textContent = count));
    const header = app.querySelector("[data-action=incoming]");
    header?.setAttribute("aria-label", "Nhận thêm Bag · " + count);
    if (drawerState?.kind === "incoming-list") {
      dialog.querySelector(".incoming-bags").innerHTML = incomingRows();
      dialog.querySelector("#dialog-title").textContent = "Chờ nhận · " + count;
    }
    dialog
      .querySelectorAll(".receiving-incoming-count")
      .forEach((el) => (el.textContent = count + " Bag chờ nhận"));
    if (view === "list") {
      if ($("#bag-rows")) $("#bag-rows").innerHTML = rowsHtml();
      const counts = {
        all: assigned().length,
        in: count,
        waiting: assigned().filter((b) => b.state === "ready").length,
        active: assigned().filter((b) => Core.bagGroup(b) === "active").length,
        off: assigned().filter((b) => b.state === "off").length,
        out: assigned().filter((b) => b.state === "out").length,
      };
      for (const [k, n] of Object.entries(counts)) {
        const el = app.querySelector(`[data-filter="${k}"] .tab-count`);
        if (el) el.textContent = n;
      }
      if ($("#visible-count")) $("#visible-count").textContent = visibleCount();
    }
  }
  // "Từ chối IN" on the Bag Detail action bar (existing reject request).
  function receivingReject(id) {
    const target = bag(id);
    if (!target) return;
    showDrawer(
      "Từ chối IN",
      context(target) +
        '<p class="context-note">Gửi yêu cầu kiểm tra / từ chối IN. Bag chưa được IN; Bag đang sản xuất giữ nguyên.</p>' +
        choices("reason", [
          "Sai số lượng",
          "Sai trọng lượng",
          "Sai mã Bag",
          "Nguyên liệu không đúng",
          "Khác",
        ]) +
        noteField(),
      cancel() + submit("Gửi yêu cầu kiểm tra"),
      "receiving-reject",
      target.id,
      "incoming-reject",
    );
  }
  function showStart() {
    const b = bag();
    showDialog(
      b.requiresSetup || state.settings.setup
        ? "Bắt đầu chuẩn bị · SETUP"
        : "Bắt đầu gia công · ON",
      context(b) +
        `<p class="context-note">${esc(b.technical)}</p><p>Thời gian được ghi nhận khi xác nhận. ${b.requiresSetup || state.settings.setup ? "Công đoạn mẫu yêu cầu chuẩn bị trước ON." : ""}</p>`,
      cancel() + submit("Xác nhận bắt đầu"),
      "start",
    );
  }
  // Pause Action Center: choose reason or business task → confirm PAUSE →
  // the existing form for that task opens. Resume stays a manual worker action.
  // Adaptive Pause Action Center (center modal). Reasons come from config;
  // the footer action follows the selection; nothing is confirmed on tap.
  function showPause() {
    const b = bag(),
      paused = b.state === "pause";
    if (!["on", "pause"].includes(b.state))
      throw Error("Chỉ lựa chọn tác vụ khi đang ON hoặc PAUSE.");
    const tasks = b.pauseSession?.tasks || [],
      op = Core.operation(state, b),
      center = Sevago.Execution.pauseCenter(executionContext());
    const statusText = {
      draft: "Chưa hoàn thành",
      submitted: "Đã gửi yêu cầu",
      completed: "Hoàn tất",
      rejected: "Yêu cầu bị từ chối",
    };
    showDialog(
      `${paused ? "Thao tác trong phiên PAUSE" : "Tạm dừng · Chọn lý do"}<small class="dialog-sub">Bag ${esc(b.id)} · ${esc(op.name)} · ${esc(b.wc)}</small>`,
      (paused && tasks.length
        ? `<div class="pause-task-history">${tasks.map((t) => `<span class="badge">${esc(t.label)} · ${esc(statusText[t.status] || t.status)}</span>`).join("")}</div>`
        : "") +
        center.html +
        `<div class="pause-extra" hidden>${field("Ghi chú *", "note", "", "text", 'data-keyboard="text" maxlength="200"')}</div><div class="pause-evidence" hidden>${field("Bằng chứng (số biên bản / ảnh) *", "evidence", "", "text", 'data-keyboard="text" maxlength="120"')}</div>`,
      cancel() +
        `<button type="submit" class="btn primary" id="confirm-pause" disabled>${paused ? "Mở tác vụ" : "Xác nhận PAUSE"}</button>`,
      paused ? "pause-task" : "pause",
      false,
      b.id,
    );
    dialog.classList.add("pause-modal");
    dialog.dataset.size = center.layout;
    dialog.dataset.drawer = "pause-center";
    updatePauseModal();
  }
  function pauseSelection() {
    const id = dialog.querySelector("[name=pauseAction]")?.value;
    if (!id) return null;
    try {
      return Sevago.Pause.option(state, bag(modalBagId), id);
    } catch {
      return null;
    }
  }
  function updatePauseModal() {
    const btnEl = dialog.querySelector("#confirm-pause");
    if (!btnEl) return;
    const o = pauseSelection(),
      paused = bag(modalBagId)?.state === "pause",
      note = dialog.querySelector("[name=note]"),
      evidence = dialog.querySelector("[name=evidence]");
    dialog.querySelector(".pause-extra").hidden = !o?.requiredNote;
    dialog.querySelector(".pause-evidence").hidden = !o?.requiredEvidence;
    const ready =
      !!o &&
      (!o.requiredNote || note.value.trim()) &&
      (!o.requiredEvidence || evidence.value.trim());
    btnEl.textContent = !o
      ? paused
        ? "Mở tác vụ"
        : "Xác nhận PAUSE"
      : paused
        ? o.form
          ? "Mở " + o.label
          : "Mở tác vụ"
        : o.confirmLabel || (o.form ? "Dừng & " + o.label : "Xác nhận PAUSE");
    btnEl.disabled = !ready || busy;
  }
  function filterPause() {
    const q = (dialog.querySelector("[name=pauseSearch]")?.value || "")
        .trim()
        .toLowerCase(),
      cat =
        dialog.querySelector("[data-action=pause-filter][aria-pressed=true]")
          ?.dataset.category || "";
    for (const el of dialog.querySelectorAll(".pause-option"))
      el.hidden =
        (!!cat && el.dataset.category !== cat) ||
        (!!q && !el.dataset.search.includes(q));
    for (const g of dialog.querySelectorAll(".pause-group"))
      g.hidden = ![...g.querySelectorAll(".pause-option")].some(
        (x) => !x.hidden,
      );
    const none = dialog.querySelector(".pause-no-match");
    const empty = ![...dialog.querySelectorAll(".pause-option")].some(
      (x) => !x.hidden,
    );
    if (empty && !none)
      dialog
        .querySelector(".pause-options")
        ?.insertAdjacentHTML(
          "beforeend",
          '<p class="pause-no-match sub">Không có lý do khớp bộ lọc.</p>',
        );
    if (!empty) none?.remove();
  }
  function capturePauseDraft() {
    if (!pauseFormContext) return;
    const b = bag(pauseFormContext.bagId),
      t = b?.pauseSession?.tasks.find((t) => t.id === pauseFormContext.taskId);
    if (!t || t.status !== "draft") return;
    const form = dialog.querySelector("form");
    if (!form) return;
    t.draft = {};
    for (const input of form.querySelectorAll("input[name],textarea[name]"))
      t.draft[input.name] =
        input.type === "checkbox" ? input.checked : input.value;
    save();
  }
  function syncMaterialFields(id) {
    const m = Mock.materials.find((m) => m.id === id);
    if (!m || !$("#material-meta")) return;
    $("#material-meta").textContent = `${m.unit} · ${m.purity} · ${m.color}`;
    const n = dialog.querySelector("[name=amount]");
    if (n) {
      n.step = m.unit === "g" ? "0.001" : "1";
      n.min = m.unit === "g" ? "0.001" : "1";
      n.dataset.unit = m.unit;
    }
  }
  function restorePauseDraft() {
    if (!pauseFormContext) return;
    const b = bag(pauseFormContext.bagId),
      t = b?.pauseSession?.tasks.find((t) => t.id === pauseFormContext.taskId);
    for (const [name, value] of Object.entries(t?.draft || {})) {
      const el = dialog.querySelector(`[name="${name}"]`);
      if (!el) continue;
      if (el.type === "checkbox") el.checked = !!value;
      else el.value = value;
      if (el.type === "hidden")
        el.closest(".choice-group")
          ?.querySelectorAll("[data-action=choice]")
          .forEach((x) =>
            x.setAttribute("aria-pressed", x.dataset.value === value),
          );
    }
    const material = dialog.querySelector("[name=material]");
    if (material) syncMaterialFields(material.value);
  }
  /* ---------------- List selection · Batch IN · Quick OFF ---------------- */
  let selection = { mode: false, ids: [] },
    batchIn = null,
    batchBusy = false,
    offBagId = null;
  // Which list business action a Bag can join: IN (assigned, not received) or OFF (ON).
  const selectKind = (b) =>
    b?.state === "in" ? "in" : b?.state === "on" ? "off" : null;
  function selectable(b) {
    const kind = selectKind(b);
    if (!kind)
      return {
        ok: false,
        reason: "Không có thao tác hàng loạt cho trạng thái này.",
      };
    if (kind === "in" && !Sevago.Scan.verified(state, b.id))
      return {
        ok: false,
        reason: "Quét mã Bag vật lý trước khi chọn IN (Scan-first).",
      };
    try {
      if (kind === "in") Core.assertReceive(state, b);
      else {
        Core.assertBag(state, b, "execute");
        if (b.blockingRequest) throw Error("Bag còn yêu cầu chặn.");
      }
    } catch (e) {
      return { ok: false, reason: e.message };
    }
    // Note: bag() defaults to the open Bag, so never call it with undefined.
    const first = selection.ids.length ? bag(selection.ids[0]) : null;
    if (first && first.id !== b.id && selectKind(first) !== kind)
      return {
        ok: false,
        reason: `Chỉ chọn Bag cùng nghiệp vụ ${selectKind(first) === "in" ? "IN" : "OFF"}.`,
      };
    if (
      kind === "off" &&
      first &&
      first.id !== b.id &&
      !Core.operation(state, b).off?.batchOff
    )
      return { ok: false, reason: "Chưa cho phép OFF nhiều Bag cùng lúc." };
    return { ok: true };
  }
  function selectCell(b) {
    if (!selection.mode) return "";
    const on = selection.ids.includes(b.id),
      sel = on ? { ok: true } : selectable(b);
    return `<td class="select-cell"><button type="button" role="checkbox" class="select-box" data-action="select-bag" data-id="${b.id}" aria-checked="${on}" aria-label="Chọn Bag ${b.id}" ${sel.ok ? "" : `disabled title="${esc(sel.reason)}"`}>${icon("check")}</button></td>`;
  }
  function selectionBar() {
    selection.ids = selection.ids.filter((id) => selectKind(bag(id)));
    if (!selection.ids.length) return "";
    const bags = selection.ids.map(bag),
      kind = selectKind(bags[0]),
      units = {};
    let qty = 0;
    for (const b of bags) {
      const op = Core.operation(state, b);
      qty += Number(b.receivedQty ?? b.qty) || 0;
      const w = Number(kind === "in" ? b.previousWeight : b.input) || 0;
      units[op.weightUnit] = (units[op.weightUnit] || 0) + w;
    }
    const prec = Core.operation(state, bags[0]).weightPrecision;
    const weight = Object.entries(units)
      .map(([u, v]) => `${v.toFixed(prec)} ${esc(u)}`)
      .join(" · ");
    const primary =
      kind === "in"
        ? btn(
            icon("packagePlus") + `Nhận IN · ${bags.length} Bag`,
            "batch-in-open",
            "primary",
          )
        : btn(icon("check") + "Kết thúc OFF", "quick-off", "primary");
    return `<div class="selection-bar" role="region" aria-label="Bag đã chọn"><span class="sel-count"><strong>${bags.length}</strong> Bag đã chọn</span><span>SL <strong>${qty}</strong> chiếc</span><span>TL <strong>${weight}</strong></span>${btn("Bỏ chọn", "select-clear")}${primary}</div>`;
  }
  function listRerender() {
    if ($(".table-wrap"))
      state.ui = { filter, query, scroll: $(".table-wrap").scrollTop };
    render();
  }
  /* Shared IN confirmation (Single IN · Batch IN · Quick Receive · Batch Scan ·
     Bag Detail): compact centre modal, read-only handover data, confirm only. */
  function openReceive(ids) {
    batchIn = Sevago.BatchIn.create(state, ids);
    renderReceive(true);
  }
  // Kept for the list selection bar ("Nhận IN · n Bag").
  function openBatchIn() {
    openReceive(selection.ids.filter((id) => selectKind(bag(id)) === "in"));
  }
  function renderReceive(open = false) {
    if (!batchIn) return closeDialog();
    const res = Sevago.BatchIn.evaluate(state, batchIn),
      pending = res.filter((x) => !x.done),
      ready = pending.length && pending.every((x) => x.ok),
      single = batchIn.rows.length === 1;
    const body = Sevago.BatchIn.render({
      s: state,
      batch: batchIn,
      esc,
      btn,
      icon,
      time,
    });
    const foot =
      btn("Hủy", "bi-close", "", batchBusy ? "disabled" : "") +
      `<button type="submit" class="btn primary" id="confirm-batch-in" ${ready && !batchBusy ? "" : "disabled"} aria-busy="${batchBusy}">${batchBusy ? '<span class="login-spinner" aria-hidden="true"></span>Đang xác nhận…' : single ? "Xác nhận IN" : `Xác nhận IN · ${pending.length} Bag`}</button>`;
    const title = single
      ? "Tiếp nhận Bag"
      : `Tiếp nhận ${batchIn.rows.length} Bag`;
    if (open || !dialog.open || dialog.dataset.drawer !== "batch-in") {
      showDialog(title, body, foot, "batch-in", false, selectedId);
      dialog.classList.add("receive-modal");
      dialog.dataset.drawer = "batch-in";
    } else {
      dialog.querySelector("#dialog-title").textContent = title;
      dialog.querySelector(".dialog-body").innerHTML =
        body + '<p class="form-error" role="alert"></p>';
      dialog.querySelector(".dialog-foot").innerHTML = foot;
    }
    dialog.dataset.size = single ? "single" : "batch";
  }
  function receiveAction(a, el) {
    if (batchBusy) return;
    if (a === "bi-close") {
      batchIn = null;
      receivingSession = null;
      closeDialog();
      return;
    }
    if (a === "bi-remove") {
      batchIn.rows = batchIn.rows.filter((r) => r.bagId !== el.dataset.id);
      if (!batchIn.rows.length) {
        batchIn = null;
        closeDialog();
        return;
      }
      renderReceive();
    }
  }
  // One MES transaction per Bag (partial success is explicit; no duplicates).
  async function confirmReceive() {
    if (!batchIn || batchBusy) return;
    const res = Sevago.BatchIn.evaluate(state, batchIn).filter((x) => !x.done);
    const bad = res.find((x) => !x.ok);
    if (bad) throw Error(`Bag ${bad.r.bagId}: ${bad.messages[0]}`);
    batchBusy = true;
    renderReceive();
    let ok = 0,
      failed = 0;
    for (const x of res) {
      const rev = x.b.receivingRevision ?? 0;
      try {
        await Services.api.transact(`in:${x.b.id}:${rev}`, state);
        Sevago.Receiving.confirm(state, x.b, rev);
        recordReceivingInterruption(x.b);
        Sevago.Scan.audit(state, "in-confirmed", { bagId: x.b.id });
        Object.assign(x.r, { status: "done", error: "" });
        state.revision++;
        ok++;
      } catch (e) {
        Object.assign(x.r, { status: "failed", error: e.message });
        failed++;
      }
      save();
    }
    batchBusy = false;
    receivingSession = null;
    selection.ids = selection.ids.filter((id) => bag(id)?.state === "in");
    if (view === "list") listRerender();
    else render();
    if (failed) {
      renderReceive(true);
      const message = `${ok} Bag đã IN · ${failed} Bag lỗi, giữ nguyên Chờ nhận. Thử lại.`;
      error(message);
    } else {
      batchIn = null;
      closeDialog();
      toast(
        ok === 1
          ? "Đã IN · Bag chờ làm. Không tự ON."
          : `Đã IN ${ok} Bag · Chờ làm. Không tự ON.`,
      );
    }
  }
  /* Shared OFF form (Bag Detail + list Quick OFF) */
  function openOff(id) {
    const b = bag(id);
    if (b?.state !== "on") throw Error("Chỉ OFF Bag đang gia công (ON).");
    Core.assertBag(state, b, "execute");
    if (b.blockingRequest) throw Error("Yêu cầu chặn Bag chưa được xử lý.");
    const d = state.offDrafts[id];
    if (!d || d.bagId !== id) state.offDrafts[id] = Sevago.Off.create(state, b);
    offBagId = id;
    save();
    renderOff(true);
  }
  function renderOff(open = false) {
    const b = bag(offBagId),
      d = b && state.offDrafts[b.id];
    if (!d) return closeDialog();
    const list = Sevago.Off.steps(b),
      i = Math.max(0, list.indexOf(d.step));
    if (i < 0 || !list.includes(d.step)) d.step = list[0];
    const body = Sevago.Off.render({ s: state, b, d, esc, icon, btn, field });
    const foot =
      (i === 0 ? btn("Đóng", "close") : btn("Quay lại", "off-prev")) +
      (d.step === "review"
        ? submit("Xác nhận OFF")
        : btn("Tiếp tục", "off-next", "primary"));
    if (open || !dialog.open || dialog.dataset.drawer !== "off") {
      showDialog("Kết thúc OFF · Bag " + b.id, body, foot, "off", false, b.id);
      dialog.classList.add("fullscreen-form");
      dialog.dataset.drawer = "off";
    } else {
      const scroll = dialog.querySelector(".off-body")?.scrollTop || 0;
      dialog.querySelector(".dialog-body").innerHTML =
        body + '<p class="form-error" role="alert"></p>';
      dialog.querySelector(".dialog-foot").innerHTML = foot;
      const ob = dialog.querySelector(".off-body");
      if (ob) ob.scrollTop = scroll;
    }
  }
  function offAction(a, el) {
    const b = bag(offBagId),
      d = b && state.offDrafts[b.id];
    if (!d) throw Error("Form OFF đã đóng.");
    const list = Sevago.Off.steps(b),
      i = list.indexOf(d.step);
    switch (a) {
      case "off-step":
        d.step = el.dataset.step;
        break;
      case "off-next":
        d.step = list[Math.min(list.length - 1, i + 1)];
        break;
      case "off-prev":
        d.step = list[Math.max(0, i - 1)];
        break;
      case "off-reason":
        d.reason = el.dataset.value;
        break;
      case "off-child": {
        const id = el.dataset.id;
        d.children = d.children.includes(id)
          ? d.children.filter((x) => x !== id)
          : [...d.children, id];
        break;
      }
      case "off-check":
        d.results[el.dataset.key] = el.dataset.value;
        break;
    }
    save();
    renderOff();
  }
  async function submitOff() {
    const b = bag(offBagId),
      d = b && state.offDrafts[b.id];
    if (!d) throw Error("Form OFF đã đóng.");
    const errors = Sevago.Off.validate(state, b, d);
    if (errors.length) {
      d.step = "review";
      renderOff();
      throw Error(errors[0]);
    }
    const sc = Sevago.Off.scope(b, d),
      good = Number(d.good),
      ng = Number(d.ng),
      list = Sevago.Off.criteria(state, b);
    await commit(
      () => {
        const now = Date.now();
        const record = {
          id: d.id,
          at: now,
          workerId: worker().id,
          reason: d.reason,
          scope: sc.kind,
          children: sc.children.map((c) => c.id),
          good,
          ng,
          note: d.note,
          checklist: list.map((c) => ({
            key: c.key,
            step: c.step,
            name: c.name,
            result: d.results[c.key],
          })),
        };
        b.offRecords = [...(b.offRecords || []), record];
        for (const c of sc.children)
          Object.assign(c, { state: "off", offAt: now, offRecordId: d.id });
        if (sc.kind === "partial") {
          event(
            b,
            `OFF từng phần · ${record.children.join(", ")} · ${good} đạt / ${ng} lỗi · ${d.reason}`,
          );
        } else {
          stopRunning(b);
          b.good = b.offRecords.reduce((a, r) => a + r.good, 0);
          b.ng = b.offRecords.reduce((a, r) => a + r.ng, 0);
          b.offAt = now;
          transition(
            b,
            "off",
            `Kết thúc · OFF · ${b.good} đạt / ${b.ng} lỗi · ${d.reason}${d.note ? " · " + d.note : ""}`,
          );
        }
        delete state.offDrafts[b.id];
        selection.ids = selection.ids.filter((id) => id !== b.id);
      },
      sc.kind === "partial"
        ? "Đã OFF từng phần. Bag cha tiếp tục ON."
        : "Đã OFF. Kiểm tra cân trước bàn giao.",
      {
        guard: () => {
          Core.assertBag(state, b, "execute");
          if (b.state !== "on") throw Error("Bag không còn ở trạng thái ON.");
        },
        key: "off:" + d.id,
      },
    );
  }
  /* ---------------- V6 · Stone declaration ---------------- */
  const biz = () => state.businessContext;
  function stoneDraft(b) {
    const drafts = state.stoneDeclarationDrafts;
    if (!drafts[b.id])
      drafts[b.id] = Sevago.Stone.create(state, b, worker().id);
    return drafts[b.id];
  }
  function openStoneDeclaration(id = selectedId) {
    const b = bag(id);
    Core.assertBag(state, b, "view");
    Sevago.BusinessActions.assert(state, b, "broken-request");
    const d = stoneDraft(b),
      ctx = biz();
    if (
      ctx.declarationBagId !== b.id ||
      !Sevago.Stone.piece(d, ctx.selectedProductPiece)
    ) {
      ctx.declarationBagId = b.id;
      ctx.selectedProductPiece = d.pieces[0].no;
    }
    // Selection must always point at a stone of the Item's current BOM.
    const stones = Sevago.Stone.bom(b);
    if (!stones.some((x) => x.code === ctx.selectedStoneCode))
      ctx.selectedStoneCode = stones[0]?.code || null;
    save();
    renderStone(true);
  }
  function renderStone(open = false) {
    const b = bag(biz().declarationBagId),
      d = b && state.stoneDeclarationDrafts[b.id];
    if (!d) return closeDialog();
    const body = Sevago.Stone.render({
      s: state,
      b,
      d,
      ui: biz(),
      esc,
      icon,
      btn,
      workerName: worker().name + " · " + worker().id,
      date: (v) => new Date(v).toLocaleString("vi-VN"),
      submitted: state.stoneDeclarations,
    });
    const foot =
      d.step === "review"
        ? btn("Quay lại sửa", "sd-edit") + submit("Gửi phiếu đá")
        : btn("Đóng · Lưu nháp", "close") +
          btn("Kiểm tra phiếu", "sd-review", "primary");
    if (open || !dialog.open || dialog.dataset.drawer !== "stone") {
      showDialog(
        "Khai báo đổi bể đá · Bag " + b.id,
        body,
        foot,
        "stone-declaration",
        false,
        b.id,
      );
      dialog.classList.add("fullscreen-form");
      dialog.dataset.drawer = "stone";
    } else {
      const scroll = dialog.querySelector(".sd-stones")?.scrollTop || 0;
      dialog.querySelector(".dialog-body").innerHTML =
        body + '<p class="form-error" role="alert"></p>';
      dialog.querySelector(".dialog-foot").innerHTML = foot;
      const list = dialog.querySelector(".sd-stones");
      if (list) list.scrollTop = scroll;
    }
  }
  function stoneAction(a, el) {
    const b = bag(biz().declarationBagId),
      d = state.stoneDeclarationDrafts[b?.id];
    if (!d) throw Error("Phiếu đá không còn tồn tại. Mở lại khai báo.");
    const S = Sevago.Stone,
      ctx = biz();
    switch (a) {
      case "sd-piece":
        ctx.selectedProductPiece = Number(el.dataset.no);
        d.removeArmed = null;
        break;
      case "sd-stone":
        ctx.selectedStoneCode = el.dataset.code;
        if (d.quick) d.quick = null;
        break;
      case "sd-step": {
        if (!ctx.selectedStoneCode) throw Error("Chọn mã đá trong BOM trước.");
        const current = S.count(
          S.piece(d, ctx.selectedProductPiece),
          ctx.selectedStoneCode,
          el.dataset.group,
        );
        S.setCount(
          d,
          ctx.selectedProductPiece,
          ctx.selectedStoneCode,
          el.dataset.group,
          Math.max(0, current + Number(el.dataset.delta)),
        );
        break;
      }
      case "sd-supply":
        d.supplyOperation = el.dataset.id;
        break;
      case "sd-add-piece":
        ctx.selectedProductPiece = S.addPiece(d, b);
        break;
      case "sd-remove-piece": {
        const p = S.piece(d, ctx.selectedProductPiece);
        const hasData = Object.keys(p?.stones || {}).length > 0;
        if (hasData && d.removeArmed !== p.no) {
          d.removeArmed = p.no;
          renderStone();
          const button = dialog.querySelector("[data-action=sd-remove-piece]");
          button.textContent = "Chạm lại để xóa";
          button.classList.add("is-armed");
          return;
        }
        d.removeArmed = null;
        ctx.selectedProductPiece = S.removePiece(d, p.no);
        break;
      }
      case "sd-qa-toggle":
        d.quick = d.quick ? null : { code: ctx.selectedStoneCode, targets: [] };
        break;
      case "sd-qa-target": {
        const no = Number(el.dataset.no);
        d.quick.targets = d.quick.targets.includes(no)
          ? d.quick.targets.filter((x) => x !== no)
          : [...d.quick.targets, no];
        break;
      }
      case "sd-qa-apply":
        S.quickAllocate(
          d,
          ctx.selectedProductPiece,
          d.quick.code,
          d.quick.targets,
        );
        toast(
          `Đã phân bổ ${d.quick.code} cho ${d.quick.targets.length} chiếc.`,
        );
        d.quick = null;
        break;
      case "sd-review":
        d.step = "review";
        break;
      case "sd-edit":
        d.step = "edit";
        break;
    }
    save();
    renderStone();
  }
  /* ---------------- V6 · MC weight confirmation ---------------- */
  let mcBusy = false;
  const mcOpenBatches = () =>
    state.mcBatches.filter((x) =>
      x.rows.some(
        (r) =>
          r.status !== "confirmed" &&
          assigned().some((b) => b.id === r.bagId && b.state === "off"),
      ),
    );
  function mcBatch() {
    const list = mcOpenBatches();
    return (
      list.find((x) => x.id === biz().mcConfirmationBatchId) ||
      state.mcBatches.find((x) => x.id === biz().mcConfirmationBatchId) ||
      list[0]
    );
  }
  function openMcConfirmation(batchId) {
    if (!can("mcConfirm")) throw Error("Chưa được cấp quyền xác thực cân MC.");
    if (batchId) biz().mcConfirmationBatchId = batchId;
    else biz().mcConfirmationBatchId = mcOpenBatches()[0]?.id || null;
    save();
    renderMc(true);
  }
  function renderMc(open = false) {
    const x = mcBatch();
    let body, foot;
    if (!x) {
      body = `<div class="mc-empty"><p class="state-title">Chưa có dữ liệu cân MC chờ xác nhận</p><p class="sub">Dữ liệu do MC gửi qua MES. Nhận dữ liệu không tự động OUT Bag.</p>${btn("Nhận dữ liệu MC · Mô phỏng", "mc-receive")}</div>`;
      foot = btn("Đóng", "mc-close");
    } else {
      body = Sevago.Mc.render({
        s: state,
        x,
        batches: mcOpenBatches(),
        esc,
        icon,
        btn,
        time,
        can,
        busy: mcBusy,
        operatorName: worker().name + " · " + worker().id,
      });
      const open = x.rows.filter(
        (r) => r.status !== "confirmed" && !Sevago.Mc.validateRow(state, x, r),
      ).length;
      foot =
        btn("Đóng", "mc-close", "", mcBusy ? "disabled" : "") +
        (can("mcConfirmAll")
          ? btn(
              `Xác nhận OUT tất cả · ${open}`,
              "mc-confirm-all",
              "primary",
              open && !mcBusy && !Sevago.Mc.validateBatch(state, x)
                ? ""
                : "disabled",
            )
          : "");
    }
    if (open || !dialog.open || dialog.dataset.drawer !== "mc") {
      showDialog("Xác thực cân MC", body, foot, "", false, selectedId);
      dialog.classList.add("fullscreen-form", "mc-dialog");
      dialog.dataset.drawer = "mc";
    } else {
      dialog.querySelector(".dialog-body").innerHTML =
        body + '<p class="form-error" role="alert"></p>';
      dialog.querySelector(".dialog-foot").innerHTML = foot;
    }
  }
  // Demo · one worker, 20 Bags planned for the day, MC hands over in 3 waves.
  // Wave 1 (5) already received: OUT, Chờ OUT, ON (active), 2 ready.
  // Wave 2 (7) handed over now, wave 3 (8) planned for the afternoon: not IN.
  // Traps: Bag of another worker (PAUSE), Bag of another workcenter.
  function demoDaily20() {
    const me = worker(),
      now = Date.now(),
      at = (h, m) => {
        const d = new Date();
        d.setHours(h, m, 0, 0);
        return d.getTime();
      };
    state.bags = state.bags.filter(
      (b) => !(b.ownerId === me.id && b.wc === me.wc),
    );
    const make = (n, patch) =>
      Mock.enrich(
        {
          id: String(381750000 + n),
          ownerId: me.id,
          wc: me.wc,
          item: n % 4 === 0 ? "R_482016-Y-W-18" : "R_481983-Y-W-16",
          mo: "MO-2412" + String(n).padStart(2, "0"),
          qty: 2 + (n % 4),
          input: 12.5,
          previousWeight: 12.5,
          state: "in",
          receivedQty: null,
          receivedAt: null,
          startedAt: null,
          runSince: null,
          runMs: 0,
          pauseSince: null,
          pauseMs: 0,
          pendingMs: 0,
          setupMs: 0,
          setupSince: null,
          offAt: null,
          outAt: null,
          good: null,
          ng: null,
          weighing: null,
          weights: [],
          receivingRevision: 0,
          assignedAt: at(6, 30),
          events: [
            { at: at(6, 30), text: "Hệ thống phân công theo kế hoạch ngày" },
          ],
          ...patch,
        },
        n,
      );
    const received = (n, extra) => ({
      handoverWave: 1,
      handoverAt: at(7, 30),
      receivedQty: 2 + (n % 4),
      receivedAt: at(7, 45),
      ...extra,
    });
    const bags = [
      make(
        1,
        received(1, {
          state: "out",
          startedAt: at(8, 0),
          runMs: 1800000,
          offAt: at(8, 40),
          outAt: at(8, 50),
          good: 3,
          ng: 0,
        }),
      ),
      make(
        2,
        received(2, {
          state: "off",
          startedAt: at(9, 0),
          runMs: 1500000,
          offAt: at(9, 30),
          good: 4,
          ng: 0,
        }),
      ),
      make(
        3,
        received(3, {
          state: "on",
          startedAt: now - 1200000,
          runSince: now - 1200000,
        }),
      ),
      make(4, received(4, { state: "ready" })),
      make(5, received(5, { state: "ready" })),
      ...Array.from({ length: 7 }, (_, i) =>
        make(6 + i, { handoverWave: 2, handoverAt: Math.min(now, at(11, 30)) }),
      ),
      ...Array.from({ length: 8 }, (_, i) =>
        make(13 + i, {
          handoverWave: 3,
          handoverAt: Math.max(now + 3600000, at(15, 30)),
        }),
      ),
    ];
    state.bags.push(...bags);
    // Trap Bags (not part of the 20): other worker's PAUSE Bag, other workcenter.
    state.bags = state.bags.filter(
      (b) => !["381759901", "381759902"].includes(b.id),
    );
    state.bags.push(
      make(9901, {
        ownerId: "06313",
        state: "pause",
        receivedQty: 3,
        receivedAt: at(8, 0),
        startedAt: at(8, 10),
        pauseSince: now - 600000,
        reason: "Nghỉ giữa ca",
      }),
      make(9902, { wc: "B5" }),
    );
    state.activeExecutionBagId = "381750003";
    state.currentId = "381750003";
    state.scanVerifications = {};
    Sevago.Scan.audit(state, "demo-scenario", { name: "daily-20" });
    filter = "all";
    query = "";
    state.ui = { filter, query, scroll: 0 };
    save();
    closeDialog();
    view = "list";
    render();
    toast("Đã nạp ca 20 Bag: 5 đã nhận, 7 MC vừa bàn giao, 8 dự kiến chiều.");
  }
  // Demo: 3 Bags of the current worker finished (OFF) and MC sends their weights.
  async function demoMcCase() {
    const now = Date.now();
    const bags = [0, 1, 2].map((i) => {
      const b = Sevago.Mock.assignedBag(state, worker(), i);
      return Object.assign(b, {
        item: "R_481983-Y-W-16",
        state: "off",
        receivedQty: b.qty,
        receivedAt: now - 3600000,
        startedAt: now - 3000000,
        offAt: now - 600000 + i * 60000,
        runMs: 2400000,
        good: b.qty,
        ng: 0,
        events: [
          ...b.events,
          { at: now - 3600000, text: "Nhận Bag · IN" },
          { at: now - 600000, text: "Kết thúc gia công · OFF" },
        ],
      });
    });
    state.bags.push(...bags);
    save();
    closeDialog();
    await mcReceive();
  }
  async function mcReceive(options = {}) {
    const bags = assigned().filter(
      (b) => b.state === "off" && !Sevago.Mc.pendingForBag(state, b.id).length,
    );
    if (!bags.length)
      throw Error("Không có Bag Chờ OUT để MC gửi dữ liệu cân.");
    const batch = await Services.mc.receive(state, worker(), {
      bags,
      ...options,
    });
    batch.rows.forEach((r) => (r.status = "pending"));
    state.mcBatches.push(batch);
    biz().mcConfirmationBatchId = batch.id;
    save();
    render();
    toast(`Đã nhận dữ liệu cân MC · ${batch.rows.length} Bag · Chưa OUT.`);
    return batch;
  }
  async function mcConfirm(ids) {
    if (mcBusy) return;
    const x = mcBatch();
    if (!x) throw Error("Không còn dữ liệu MC chờ xác nhận.");
    if (!can("mcConfirm")) throw Error("Chưa được cấp quyền xác thực cân MC.");
    if (ids.length > 1 && !can("mcConfirmAll"))
      throw Error("Chưa được cấp quyền xác nhận toàn bộ Bag.");
    const batchError = Sevago.Mc.validateBatch(state, x);
    if (batchError) throw Error(batchError);
    const targets = x.rows.filter(
      (r) => ids.includes(r.bagId) && r.status !== "confirmed",
    );
    if (!targets.length) throw Error("Bag đã được xác nhận OUT.");
    mcBusy = true;
    targets.forEach((r) => (r.status = "saving"));
    renderMc();
    const keepCurrent = state.currentId,
      keepActive = state.activeExecutionBagId;
    let ok = 0,
      failed = 0;
    for (const r of targets) {
      const invalid = Sevago.Mc.validateRow(state, x, r);
      if (invalid) {
        Object.assign(r, { status: "failed", error: invalid });
        failed++;
        continue;
      }
      try {
        await Services.api.transact(`mc-out:${x.id}:${r.bagId}`, state);
        const b = bag(r.bagId);
        if (b.state !== "off")
          throw Error("Trạng thái Bag đã thay đổi trong lúc lưu.");
        const now = Date.now();
        b.weights.push({
          type: "mc",
          value: r.finishedWeight,
          source: "mc:" + x.mcId,
          at: now,
          workerId: worker().id,
          batchId: x.id,
        });
        b.mcConfirmation = {
          batchId: x.id,
          mcId: x.mcId,
          inWeight: r.inWeight,
          outWeight: r.outWeight,
          finishedWeight: r.finishedWeight,
          finishedQty: r.finishedQty,
          lossWeight: r.lossWeight,
          confirmedAt: now,
          confirmedBy: worker().id,
        };
        b.outAt = now;
        transition(b, "out", `Xác thực cân MC ${x.mcId} · OUT`);
        // Confirming another Bag must not move the worker's current / active Bag.
        state.currentId = keepCurrent;
        state.activeExecutionBagId = keepActive === b.id ? null : keepActive;
        Object.assign(r, { status: "confirmed", confirmedAt: now, error: "" });
        state.revision++;
        ok++;
      } catch (e) {
        Object.assign(r, { status: "failed", error: e.message });
        failed++;
      }
      save();
    }
    mcBusy = false;
    save();
    render();
    renderMc();
    if (failed) {
      const message = `${ok} Bag đã OUT · ${failed} Bag lỗi, giữ nguyên Chờ OUT. Kiểm tra và thử lại.`;
      error(message);
      const fe = dialog.querySelector(".form-error");
      if (fe) fe.textContent = message;
    } else toast(`Đã xác nhận OUT ${ok} Bag theo dữ liệu MC.`);
  }
  async function openPauseBusiness(actionId) {
    const b = bag();
    if (b.state !== "pause")
      throw Error("Nghiệp vụ chỉ mở sau khi PAUSE được lưu.");
    const t = Sevago.Pause.task(b);
    if (!t) return;
    if (t.requestId && ["submitted", "rejected"].includes(t.status)) {
      requestDetail(t.requestId);
      return;
    }
    // The reason was validated when chosen (ON); route by its linked form.
    const option = Sevago.Pause.catalog.find((o) => o.id === actionId);
    if (!option?.form) return;
    const form = option.form;
    const ctx = { bagId: b.id, taskId: t.id, sessionId: b.pauseSession.id };
    if (["weigh", "mc-weigh"].includes(form)) {
      showWeigh();
      if (form === "mc-weigh") {
        dialog.querySelector("[name=weightType]").value = "mc";
        dialog
          .querySelectorAll("[data-value]")
          .forEach((x) =>
            x.setAttribute("aria-pressed", x.dataset.value === "mc"),
          );
      }
    } else if (form === "broken-request") {
      // V6: dedicated stone declaration form; its submit finishes the pause task.
      openStoneDeclaration(b.id);
      return;
    } else if (form === "machine-issue") newRequest("issue", "Sự cố máy");
    else newRequest(form);
    pauseFormContext = ctx;
    restorePauseDraft();
  }
  function showWeigh() {
    const b = bag();
    if (b.state === "on")
      throw Error("Xác nhận PAUSE trước khi cân kiểm tra trong lúc sản xuất.");
    scale = { stable: false, tared: false, value: null, source: "mock-scale" };
    const type = b.state === "off" ? "output" : "process";
    if (b.state === "in") {
      receive();
      return;
    }
    showDialog(
      "Cân Bag",
      context(b) +
        choices(
          "weightType",
          [
            ...(b.state === "off"
              ? [["output", "Đầu ra"]]
              : [["process", "Cân kiểm tra"]]),
            ["residual", "Nguyên liệu dư"],
            ["recovery", "Thu hồi"],
            ...(can("mcWeigh") ? [["mc", "Cân MC"]] : []),
          ],
          type,
        ) +
        `<div class="scale-layout"><div class="scale-device"><span class="badge">Cân mô phỏng · ${state.devices.scale === "connected" ? "Sẵn sàng" : "Mất kết nối"}</span><strong id="scale-weight" class="scale-weight">— <small>g</small></strong><span id="scale-status" role="status">TARE / ZERO trước khi đọc</span><div class="scale-controls">${btn("TARE", "tare")}${btn("ZERO", "zero")}${btn("Đọc cân", "read-scale", "", "disabled")}</div></div><div>${field("Giá trị giả lập đặt lên cân", "simWeight", "12.350", "number", 'min="0" step="0.001" required data-unit="g"')}<p class="balance">Đối chiếu IN <strong>${grams(b.input)} g</strong></p><p class="balance">Chênh lệch trực tiếp <strong id="weight-diff">—</strong></p>${can("manualWeight") ? btn("Nhập cân thủ công", "manual-scale") : ""}<div id="manual-reason" hidden>${field("Lý do nhập thủ công *", "manualReason", "", "text")}</div></div></div><p class="sub">Chưa áp dụng công thức hao hụt hoặc ngưỡng định mức vì BA chưa xác nhận. Lưu cân không tự OUT.</p>`,
      cancel() + submit("Lưu kết quả cân"),
      "weigh",
      true,
    );
  }
  function scaleDisplay() {
    if (!$("#scale-status")) return;
    $("#scale-weight").innerHTML = grams(scale.value) + " <small>g</small>";
    $("#scale-status").textContent =
      scale.source === "manual"
        ? "Nhập thủ công · Cần lý do"
        : "Ổn định · Cân mô phỏng";
    $("#weight-diff").textContent = grams(scale.value - bag().input) + " g";
  }
  function handoff() {
    const b = bag();
    if (state.settings.requireOutputScale && !b.weighing) {
      error("Công đoạn mẫu yêu cầu cân đầu ra sau OFF trước khi OUT.");
      return;
    }
    if (b.blockingRequest) {
      error("Yêu cầu chặn Bag chưa hoàn tất.");
      return;
    }
    showDialog(
      "Bàn giao Bag · OUT",
      context(b) +
        `<dl class="detail-list"><div><dt>Sản lượng đạt / lỗi</dt><dd>${b.good} / ${b.ng} chiếc</dd></div><div><dt>Cân đầu ra</dt><dd>${b.weighing ? grams(b.weighing.output) + " g" : "Không bắt buộc theo cấu hình mẫu"}</dd></div><div><dt>Nơi nhận mẫu</dt><dd>B5 · Trạm tiếp theo</dd></div></dl><p class="context-note">Kết quả sẽ trở thành chỉ xem sau OUT. Bạn sẽ trở về danh sách để chọn Bag tiếp theo.</p>`,
      cancel() + submit("Xác nhận OUT"),
      "handoff",
    );
  }
  function newRequest(type, reason = "") {
    if (bag().state === "on")
      throw Error("Xác nhận PAUSE trước khi mở nghiệp vụ trong lúc sản xuất.");
    if (!can("request")) {
      error("Chưa được cấp quyền gửi yêu cầu.");
      return;
    }
    const material = ["return", "material", "solder"].includes(type);
    showDialog(
      requestNames[type],
      context(bag()) +
        (material
          ? `<p class="choice-heading">Chọn nguyên liệu</p>${choices(
              "material",
              Mock.materials.map((m) => [m.id, m.name]),
              type === "solder" ? "SOLDER-18K" : Mock.materials[0].id,
            )}<div class="fields">${field("Số lượng / Trọng lượng *", "amount", "", "number", type === "solder" ? 'min="0.001" step="0.001" required data-unit="g"' : 'min="1" step="1" required data-unit="viên"')}<div class="field"><label>Đơn vị · Hàm lượng · Màu</label><p id="material-meta">${type === "solder" ? "g · 18K · Vàng" : "viên · Không áp dụng · Trắng"}</p></div></div>`
          : "") +
        `<p class="choice-heading">Lý do</p>${choices("reason", type === "reject" ? ["Sai số lượng", "Sai trọng lượng", "Sai mã sản phẩm", "Khác"] : material ? ["Thiếu nguyên liệu", "Nguyên liệu lỗi", "Bổ sung sản xuất", "Khác"] : Mock.reasons, reason)}${noteField()}${type === "issue" && ["on", "ready", "setup", "pause"].includes(bag().state) ? '<label class="check"><input type="checkbox" name="block">Cần dừng Bag và chờ bộ phận phụ trách xử lý</label>' : ""}<p class="sub">Thông tin Worker, Seat, Bag, MO, Item và công đoạn được điền sẵn. Tách Bag / điều chuyển / hàng hồi chỉ gửi yêu cầu.</p>`,
      cancel() + submit("Gửi yêu cầu"),
      "request-" + type,
      true,
    );
  }
  function requestDetail(id) {
    const r = ownRequests().find((r) => r.id === id);
    if (!r) {
      error("Yêu cầu không thuộc công nhân hiện tại.");
      return;
    }
    const b = bag(r.bagId);
    showDialog(
      r.id + " · " + esc(r.title),
      context(b) +
        `<dl class="detail-list"><div><dt>Trạng thái</dt><dd>${requestStatus[r.status]}</dd></div><div><dt>Ngày tạo</dt><dd>${new Date(r.at).toLocaleString("vi-VN")}</dd></div>${r.material ? `<div><dt>Nguyên liệu</dt><dd>${esc(r.material)} · ${r.amount} ${r.unit}</dd></div>` : ""}<div><dt>Lý do</dt><dd>${esc(r.reason || r.note)}</dd></div></dl><p>${esc(r.note)}</p>${r.result ? `<p class="context-note">${esc(r.result)}</p>` : ""}${!["done", "rejected", "accept"].includes(r.status) ? `<div class="demo-sim">Mô phỏng phản hồi bộ phận phụ trách. Đây không phải quyền phê duyệt của công nhân.<div class="request-tools">${btn(r.status === "waiting" ? "Tiếp nhận mẫu" : "Hoàn tất xử lý mẫu", "request-advance", "", `data-id="${id}"`)}${btn("Từ chối mẫu", "request-reject", "", `data-id="${id}"`)}</div></div>` : ""}${r.status === "accept" ? (can("receiveMaterial") ? btn("Xác nhận đã nhận nguyên liệu", "request-accept", "primary", `data-id="${id}"`) : '<p class="context-note warning">Công nhân này chưa có quyền xác nhận tiếp nhận nguyên liệu.</p>') : ""}${r.status === "rejected" && r.block ? '<p class="context-note warning">Yêu cầu bị từ chối chưa giải phóng Bag. Cần MC xử lý tiếp.</p><div class="demo-sim">' + btn("Gửi lại bộ phận phụ trách", "request-retry", "", `data-id="${id}"`) + "</div>" : ""}`,
      btn("Quay lại Bag", "return-bag", "", `data-id="${r.bagId}"`) +
        btn("Về yêu cầu của tôi", "requests"),
      "",
      false,
      r.bagId,
    );
  }
  function releaseRequest(r) {
    const b = bag(r.bagId);
    Sevago.Pause.syncRequest(b, r);
    if (b.blockingRequest === r.id) {
      const previous = b.beforePending || "in";
      stopPause(b);
      if (previous === "in" && !b.receivedAt) {
        Core.validateState(state, b, "in");
        b.state = "in";
        event(b, "Đã xử lý yêu cầu " + r.id + " · Chờ kiểm tra lại trước IN");
      } else
        transition(
          b,
          previous === "on" ? "pause" : previous,
          "Đã xử lý yêu cầu " + r.id + " · Chờ công nhân tiếp tục",
        );
      if (b.state === "pause") {
        b.pauseSince = Date.now();
        b.reason = "Yêu cầu đã xử lý · Chờ tiếp tục";
      }
      if (b.state === "setup") b.setupSince = Date.now();
      delete b.blockingRequest;
      delete b.beforePending;
    }
    state.notifications.push({
      at: Date.now(),
      text: r.id + " · " + requestStatus[r.status],
    });
  }
  function account() {
    showDialog(
      "Tài khoản công nhân",
      `<dl class="detail-list"><div><dt>Họ tên / mã</dt><dd>${esc(worker().name)} · ${worker().id}</dd></div><div><dt>Vị trí</dt><dd>B4 · Seat 08</dd></div></dl><div class="account-menu">${[
        ["Danh sách Bag", "back"],
        ["Yêu cầu của tôi", "requests"],
        ["Lịch sử sản xuất", "history"],
        ["Năng suất cá nhân", "productivity"],
        ["Quản lý thiết bị", "devices"],
        ["Chuyển công nhân", "switch"],
        ["Khóa màn hình", "lock"],
        ["Đăng xuất", "logout"],
      ]
        .map(([t, a]) => btn(t, a))
        .join(
          "",
        )}</div><p class="choice-heading">Cài đặt giao diện</p><label class="check"><input type="checkbox" data-action="motion-toggle" ${state.settings.motion === false ? "" : "checked"}>Hiệu ứng chuyển động (Motion UI) trên Stepper</label><p class="sub">Chỉ ảnh hưởng hiển thị. Timer và trạng thái sản xuất không đổi.</p>`,
    );
  }
  function showDemo() {
    showDialog(
      "Chế độ thử nghiệm",
      `<p class="context-note">${state.bags.length} Bag trong registry · ${assigned().length} Bag thuộc ${esc(worker().code)} · Tất cả là Demo Data. Dữ liệu lưu tại trình duyệt, không gửi đến MES thật.</p><div class="demo-options">${btn(online() ? "Mô phỏng MES mất kết nối" : "Khôi phục MES mô phỏng", "toggle-online")}${btn("Giao dịch kế tiếp bị MES từ chối", "fail-next")}${btn("Tải danh sách lỗi", "list-failure")}${btn("Cấu hình Kiosk / WC mẫu", "kiosk")}${btn("Đặt lại dữ liệu demo", "reset-confirm")}</div>${btn("Nạp ca QC · 6 chờ nhận / 2 chờ làm / 1 ON / 1 OUT", "receiving-case")}${btn("QC phân công 10 Bag · Tất cả chưa IN", "receiving-assigned-case")}${btn("Ca 20 Bag · MC bàn giao 3 đợt (5/7/8)", "demo-daily-20")}${btn("Mô phỏng quét mã Bag", "scan")}${btn("Nạp MC · 3 Bag Chờ OUT + dữ liệu cân", "demo-mc-case")}${btn("MC gửi dữ liệu nhầm công nhân", "demo-mc-wrong-receiver")}${btn("Xác nhận MC kế tiếp: 1 Bag bị MES từ chối", "demo-mc-fail-one")}${qcButton()}<h3>Nạp tình huống cho Bag 381746438</h3><p class="sub">Thay trạng thái demo của Bag này và giải phóng các Bag đang hoạt động cùng công nhân. Chỉ dùng kiểm thử.</p><div class="choices">${["in", "ready", "setup", "on", "pause", "pending", "off"].map((s) => btn(labels[s], "scenario", "", `data-state="${s}"`)).join("")}</div>`,
      btn("Đóng", "close"),
      "",
      true,
    );
  }
  function kiosk() {
    showDialog(
      "Cấu hình thiết bị thử nghiệm",
      `<p class="context-note">Browser Fullscreen chỉ mở rộng trang. Kiosk khóa hệ điều hành cần cấu hình MDM / hệ điều hành thật; chưa được tích hợp.</p><p class="choice-heading">Mô hình Workcenter</p>${choices(
        "model",
        [
          ["HUMAN_MACHINE", "Người + máy"],
          ["HUMAN_ONLY", "Chỉ người"],
        ],
        state.settings.model,
      )}<label class="check"><input type="checkbox" name="kioskAuthorized" ${state.settings.kioskAuthorized !== false ? "checked" : ""}>Thiết bị Kiosk được cấp quyền · đăng nhập chỉ bằng mã nhân viên (tắt: yêu cầu mật khẩu)</label><label class="check"><input type="checkbox" name="demoMultiIn" ${state.settings.demoMultiIn ? "checked" : ""}>Cho phép Multi-IN mẫu (cần quyền công nhân)</label>${field("Giới hạn Bag đã tiếp nhận · Demo", "maxReceivedBags", state.settings.maxReceivedBags, "number", 'min="1" max="100" step="1" required')}<label class="check"><input type="checkbox" name="setup" ${state.settings.setup ? "checked" : ""}>Yêu cầu SETUP trước ON (quy tắc mẫu)</label><label class="check"><input type="checkbox" name="requireOutputScale" ${state.settings.requireOutputScale ? "checked" : ""}>Bắt buộc cân đầu ra trước OUT (quy tắc mẫu)</label><label class="check"><input type="checkbox" name="sound" ${state.settings.sound ? "checked" : ""}>Âm thanh quét mã</label>${field("Tự khóa sau số phút không thao tác", "idleMinutes", state.settings.idleMinutes, "number", 'min="1" max="120" step="1" required')}<p class="sub">Seat 08 được cấu hình cố định. Không có quyền cấu hình Admin Production trong demo.</p>`,
      cancel() + submit("Lưu cấu hình mẫu"),
      "kiosk",
    );
  }
  async function action(a, el) {
    if (busy) return;
    const b = bag();
    // Loading state on semantic execution buttons while their action runs.
    if (el?.dataset?.intent) {
      el.dataset.loading = "true";
      el.setAttribute("aria-busy", "true");
    }
    try {
      const guarded = [
        "receive",
        "start",
        "setup-done",
        "pause",
        "resume",
        "finish",
        "handoff",
        "weigh",
        "return",
        "material",
        "solder",
        "issue",
        "machine-issue",
      ];
      if (guarded.includes(a)) Core.assertBag(state, b, "execute");
      if (
        b?.state === "on" &&
        [
          "weigh",
          "return",
          "material",
          "solder",
          "issue",
          "machine-issue",
          "broken-request",
          "mc-weigh",
          "more",
        ].includes(a)
      )
        throw Error("Chọn Tạm dừng và xác nhận PAUSE trước khi mở nghiệp vụ.");
      switch (a) {
        case "more":
          showDrawer(
            b?.state === "pause" ? "Thao tác khác" : "Tác vụ khác",
            Sevago.Execution.more(executionContext()),
            btn("Đóng", "close"),
            "",
            selectedId,
            "more",
          );
          break;
        case "incoming":
          // Remember when the worker left the active Bag to receive another one.
          if (!receivingSession)
            receivingSession = {
              startedAt: Date.now(),
              activeBagId: state.activeExecutionBagId,
              activeState: bag(state.activeExecutionBagId)?.state || null,
            };
          {
            const act = bag(state.activeExecutionBagId);
            if (
              act?.state === "on" &&
              Core.operation(state, act).receiving?.interruption ===
                "pause-first"
            ) {
              receivingSession = null;
              throw Error(
                "Cấu hình công đoạn yêu cầu PAUSE Bag đang làm trước khi nhận Bag khác.",
              );
            }
          }
          openScanModal({ purpose: "receive" });
          break;
        case "incoming-select":
          // Scan-first: a waiting Bag is received only after its barcode scan.
          openScanModal({ purpose: "receive", expectedId: el.dataset.id });
          break;
        case "qc-assign":
          await Services.qc.assign(state, worker());
          break;
        case "broken-request":
          openStoneDeclaration(el?.dataset.id || selectedId);
          break;
        case "mc-weigh":
          openMcConfirmation();
          break;
        case "keypad":
          setLoginCode(
            Sevago.Keypad.apply(loginCode, el.dataset.kp, codeRule().maxLength),
          );
          break;
        case "motion-toggle":
          // UI preference only (local); never touches timers or Bag state.
          state.settings.motion = el.checked;
          save();
          document.body.dataset.motion = el.checked ? "on" : "off";
          break;
        case "select-mode":
          selection = { mode: !selection.mode, ids: [] };
          listRerender();
          break;
        case "select-bag": {
          const id = el.dataset.id;
          if (selection.ids.includes(id))
            selection.ids = selection.ids.filter((x) => x !== id);
          else {
            const ok = selectable(bag(id));
            if (!ok.ok) throw Error(ok.reason);
            selection.ids = [...selection.ids, id];
          }
          listRerender();
          break;
        }
        case "select-clear":
          selection.ids = [];
          listRerender();
          break;
        case "batch-in-open":
          openBatchIn();
          break;
        case "bi-remove":
        case "bi-close":
          receiveAction(a, el);
          break;
        case "quick-off": {
          const id = selection.ids.find((x) => selectKind(bag(x)) === "off");
          if (!id) throw Error("Chọn Bag đang ON để kết thúc OFF.");
          openOff(id);
          break;
        }
        case "off-step":
        case "off-next":
        case "off-prev":
        case "off-reason":
        case "off-child":
        case "off-check":
          offAction(a, el);
          break;
        case "zoom-image": {
          const z = dialog.querySelector(".image-zoom");
          z.querySelector("img").src = el.dataset.src;
          z.querySelector("img").alt = el.dataset.label;
          z.querySelector("span").textContent = el.dataset.label;
          z.hidden = false;
          break;
        }
        case "zoom-close":
          dialog.querySelector(".image-zoom").hidden = true;
          break;
        case "sd-piece":
        case "sd-stone":
        case "sd-step":
        case "sd-supply":
        case "sd-add-piece":
        case "sd-remove-piece":
        case "sd-qa-toggle":
        case "sd-qa-target":
        case "sd-qa-apply":
        case "sd-review":
        case "sd-edit":
          stoneAction(a, el);
          break;
        case "mc-batch":
          biz().mcConfirmationBatchId = el.dataset.id;
          renderMc();
          break;
        case "mc-receive":
          await mcReceive();
          renderMc(true);
          break;
        case "mc-confirm-one":
          await mcConfirm([el.dataset.bag]);
          break;
        case "mc-confirm-all":
          await mcConfirm(
            mcBatch()
              .rows.filter(
                (r) =>
                  r.status !== "confirmed" &&
                  !Sevago.Mc.validateRow(state, mcBatch(), r),
              )
              .map((r) => r.bagId),
          );
          break;
        case "mc-close":
          if (mcBusy)
            throw Error("Đang xác nhận OUT. Chờ hoàn tất trước khi đóng.");
          closeDialog();
          break;
        case "demo-daily-20":
          demoDaily20();
          break;
        case "demo-mc-case":
          await demoMcCase();
          break;
        case "demo-mc-wrong-receiver":
          await mcReceive({ receiverId: "06313", mcIndex: 1 });
          closeDialog();
          break;
        case "demo-mc-fail-one": {
          const row = Sevago.Mc.pending(state)[1]?.row;
          if (!row) throw Error("Cần ít nhất 2 Bag chờ xác nhận MC.");
          Services.api.failOnce(":" + row.bagId);
          toast(
            "Lần xác nhận kế tiếp của Bag " + row.bagId + " sẽ bị MES từ chối.",
          );
          closeDialog();
          break;
        }
        case "close":
          if (dialog.dataset.drawer === "mc" && mcBusy)
            throw Error("Đang xác nhận OUT. Chờ hoàn tất trước khi đóng.");
          receivingSession = null; // left Quick Receive without IN
          closeDialog();
          break;
        case "fullscreen":
          await fullscreen();
          break;
        case "auth-reconnect":
          state.online = true;
          state.devices.mes = "connected";
          state.devices.network = "connected";
          save();
          render();
          break;
        case "workspace":
          state.auth.workspaceConfirmed = true;
          state.auth.lastActivity = Date.now();
          save();
          view = "list";
          render();
          break;
        case "password-toggle": {
          const input = $("[name=password]");
          input.type = input.type === "password" ? "text" : "password";
          input.dataset.keyboard = "password";
          el.textContent =
            input.type === "password" ? "Hiện mật khẩu" : "Ẩn mật khẩu";
          break;
        }
        case "employee-card":
          showDialog(
            "Quét thẻ nhân viên mẫu",
            field(
              "Mã thẻ",
              "card",
              "",
              "text",
              'required data-keyboard="code"',
            ) +
              '<p class="sub">Mẫu: CARD-NV001. Xác thực thẻ thật chưa tích hợp.</p>' +
              btn("Quét thẻ NV001 mẫu", "card-sample"),
            cancel() + submit("Xác thực thẻ"),
            "card",
          );
          break;
        case "card-sample":
          await authenticate("CARD-NV001", "", true);
          break;
        case "account":
          account();
          break;
        case "back":
          navigate("list");
          break;
        case "requests":
        case "history":
        case "productivity":
        case "devices":
          navigate(a);
          break;
        case "open-bag":
        case "return-bag":
          openOrScan(el.dataset.id);
          break;
        case "scan-mode":
          scanCtx.mode = el.dataset.mode;
          scanCtx.error = "";
          renderScanModal();
          break;
        case "scan-demo":
          // Demo scanner: same path as a hardware HID scan.
          manualScan(el.dataset.code);
          break;
        case "scan-remove":
          scanCtx.items = scanCtx.items.filter((x) => x !== el.dataset.id);
          renderScanModal();
          break;
        case "scan-manual":
          scanCtx.manual = true;
          renderScanModal();
          break;
        case "scan-manual-confirm": {
          if (!can("manualScan"))
            throw Error("Chưa được cấp quyền nhập mã dự phòng.");
          const code = dialog.querySelector("[name=manualCode]").value.trim(),
            reason = dialog.querySelector("[name=manualReason]").value.trim();
          if (!reason) throw Error("Nhập lý do nhập mã thủ công.");
          Sevago.Scan.audit(state, "manual-code", { code, reason });
          handleModalScan(code, "manual");
          break;
        }
        case "scan-cancel":
          scanCtx = null;
          receivingSession = null;
          closeDialog();
          // Scans made in the modal change the list (verified rows, checkboxes).
          if (view === "list") listRerender();
          break;
        case "scan-open-list":
          scanCtx = null;
          incomingList();
          break;
        case "scan-batch-in": {
          const ids = [...scanCtx.items];
          scanCtx = null;
          closeDialog();
          openReceive(ids);
          break;
        }
        case "scan-arm":
          if (state.devices.scanner !== "connected")
            throw Error(
              "Scanner mô phỏng mất kết nối. Dùng nhập mã dự phòng theo quyền.",
            );
          openScanModal({});
          break;
        case "filter":
          filter = el.dataset.filter;
          state.ui.filter = filter;
          state.ui.scroll = 0;
          save();
          render();
          break;
        case "clear-search":
          setQuery("");
          render();
          $("#bag-search")?.focus({ preventScroll: true });
          break;
        case "search-keyboard":
          Keyboard.open($("#bag-search"));
          break;
        case "refresh":
          await refresh();
          break;
        case "scan":
          // Header scan icon / demo menu: the V7 scan modal (typed codes in the
          // old dialog are no proof of a physical Bag).
          openScanModal({});
          break;
        case "scan-sample":
          scan("381746438");
          break;
        case "scan-invalid":
          scan("000000000");
          break;
        case "scan-outside":
          scan("381746464");
          break;
        case "scan-wrong":
          scan("381746463");
          break;
        case "info":
          showInfo();
          break;
        case "guide": {
          const op = Core.operation(state, b),
            g = op.guide;
          showDrawer(
            "Hướng dẫn kỹ thuật",
            context(b) +
              `<p class="choice-heading">${esc(g?.title || "Hướng dẫn công đoạn " + op.name)}</p><p>${esc(b.technical)}</p>${g?.steps?.length ? `<ol>${g.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}<p class="context-note warning">Chưa có drawing / proto card chính thức. Không dùng hướng dẫn mẫu để sản xuất thật.</p>`,
          );
          break;
        }
        case "product-image":
          showDialog(
            "Hình sản phẩm",
            b.image
              ? `<div class="product-preview"><img src="${esc(b.image)}" alt="${esc(b.name)}" style="width:100%;max-height:70dvh;object-fit:contain"></div>`
              : `<div class="product-preview">${icon("gem")}</div><p class="context-note">Chưa có ảnh sản phẩm thật cho ${esc(b.item)}. Đây là ký hiệu nhận diện, không phải bản vẽ sản xuất.</p>`,
          );
          break;
        case "receive":
          if (b.state !== "in") throw Error("Bag không ở trạng thái chờ IN.");
          if (!Sevago.Scan.verified(state, b.id)) {
            openScanModal({ expectedId: b.id });
            break;
          }
          openReceive([b.id]);
          break;
        case "start":
          if (b.state !== "ready") throw Error("Cần nhận Bag trước khi ON.");
          showStart();
          break;
        case "setup-done":
          if (b.state === "setup")
            await commit(() => {
              stopSetup(b);
              b.startedAt = Date.now();
              b.runSince = Date.now();
              transition(b, "on", "Hoàn thành SETUP · Bắt đầu ON");
            }, "Đã bắt đầu gia công.");
          break;
        case "pause":
          if (b.state === "on") showPause();
          break;
        case "pause-actions":
          showPause();
          break;
        case "resume":
          Sevago.Pause.assertResume(state, b);
          if (b.state === "pause")
            await commit(() => {
              Sevago.Pause.assertResume(state, b);
              if (b.pauseSession) b.pauseSession.endedAt = Date.now();
              stopPause(b);
              b.runSince = Date.now();
              transition(b, "on", "Tiếp tục gia công · ON");
            }, "Đã tiếp tục gia công.");
          break;
        case "finish":
          if (b.state === "on") openOff(b.id);
          break;
        case "weigh":
          if (!can("weigh")) throw Error("Chưa được cấp quyền cân.");
          showWeigh();
          break;
        case "handoff":
          if (b.state === "off") handoff();
          break;
        case "return":
        case "material":
        case "solder":
        case "issue":
          newRequest(a);
          break;
        case "reject":
          if (b.state !== "in") throw Error("Chỉ từ chối IN trước khi nhận.");
          receivingReject(b.id);
          break;
        case "machine-issue":
          newRequest("issue", "Sự cố máy");
          break;
        case "pending-request":
          b.blockingRequest
            ? requestDetail(b.blockingRequest)
            : navigate("requests");
          break;
        case "pause-filter":
          dialog
            .querySelectorAll("[data-action=pause-filter]")
            .forEach((x) => x.setAttribute("aria-pressed", x === el));
          filterPause();
          break;
        case "choice": {
          const group = el.closest(".choice-group"),
            input = group.querySelector("input");
          input.value = el.dataset.value;
          group
            .querySelectorAll("[data-action=choice]")
            .forEach((x) => x.setAttribute("aria-pressed", x === el));
          if (input.name === "pauseAction") updatePauseModal();
          if (input.name === "material") syncMaterialFields(input.value);
          if (input.name === "weightType") {
            scale.stable = false;
            $("#scale-status").textContent =
              "Loại cân đã đổi · Đọc lại cân trước khi lưu";
          }
          capturePauseDraft();
          break;
        }
        case "tare":
        case "zero":
          await Services.scale.tare(state);
          scale = {
            tared: true,
            stable: false,
            value: 0,
            source: "mock-scale",
          };
          $("#scale-weight").innerHTML = "0.000 <small>g</small>";
          $("#scale-status").textContent = "Đặt Bag lên cân rồi đọc";
          dialog.querySelector("[data-action=read-scale]").disabled = false;
          break;
        case "read-scale": {
          if (!scale.tared) throw Error("TARE trước khi đọc cân.");
          const value = Core.numeric(
              dialog.querySelector("[name=simWeight]").value,
            ),
            ctx = modalBagId;
          el.disabled = true;
          $("#scale-status").textContent = "Đang chờ cân ổn định…";
          try {
            const reading = await Services.scale.read(state, value);
            if (!dialog.open || ctx !== modalBagId || !$("#scale-status"))
              return;
            scale = {
              ...scale,
              stable: reading.stable,
              value: reading.value,
              source: reading.source,
            };
            scaleDisplay();
          } finally {
            if (el.isConnected) el.disabled = false;
          }
          break;
        }
        case "manual-scale":
          if (!can("manualWeight"))
            throw Error("Không có quyền nhập cân thủ công.");
          scale = {
            stable: true,
            tared: false,
            value: Core.numeric(dialog.querySelector("[name=simWeight]").value),
            source: "manual",
          };
          $("#manual-reason").hidden = false;
          dialog.querySelector("[name=manualReason]").required = true;
          scaleDisplay();
          break;
        case "request-detail":
          requestDetail(el.dataset.id);
          break;
        case "request-advance":
        case "request-reject":
        case "request-accept":
        case "request-retry": {
          const r = ownRequests().find((r) => r.id === el.dataset.id);
          if (!r) throw Error("Không có quyền với yêu cầu này.");
          if (a === "request-accept" && !can("receiveMaterial"))
            throw Error("Không có quyền xác nhận tiếp nhận.");
          await commit(
            () => {
              if (a === "request-reject") {
                r.status = "rejected";
                r.result = "Bộ phận phụ trách từ chối · Phản hồi mẫu";
              } else if (a === "request-retry") {
                r.status = "waiting";
                r.result = "Đã gửi lại cho bộ phận phụ trách · Mẫu";
              } else if (a === "request-accept" && r.status === "accept") {
                r.status = "done";
                r.result = "Công nhân xác nhận đã nhận nguyên liệu";
                releaseRequest(r);
              } else if (a === "request-advance" && r.status === "waiting")
                r.status = "processing";
              else if (a === "request-advance" && r.status === "processing") {
                r.status = ["return", "material", "solder"].includes(r.type)
                  ? "accept"
                  : "done";
                r.result = "Đã xử lý · Phản hồi mẫu";
                if (r.status === "done") releaseRequest(r);
              } else throw Error("Trạng thái yêu cầu đã thay đổi.");
              Sevago.Pause.syncRequest(bag(r.bagId), r);
              event(bag(r.bagId), r.id + " · " + requestStatus[r.status]);
            },
            "Đã lưu phản hồi mẫu.",
            { guard: false },
          );
          break;
        }
        case "notifications":
          showDialog(
            "Thông báo",
            btn("Yêu cầu của tôi · " + activeRequests().length, "requests") +
              (state.notifications.length
                ? `<ol class="timeline">${state.notifications
                    .slice()
                    .reverse()
                    .map(
                      (n) =>
                        `<li><time>${time(n.at)}</time><p>${esc(n.text)}</p></li>`,
                    )
                    .join("")}</ol>`
                : "<p>Chưa có thông báo mới trong phiên demo.</p>"),
          );
          break;
        case "lock":
          closeDialog();
          state.auth.locked = true;
          save();
          render();
          break;
        case "switch":
        case "logout":
          if (assigned().some((x) => x.state === "on" || x.state === "setup"))
            throw Error(
              "Hãy tạm dừng hoặc hoàn thành chuẩn bị trước khi chuyển công nhân / đăng xuất.",
            );
          closeDialog();
          Sevago.Scan.audit(state, a === "logout" ? "logout" : "switch-worker");
          state.auth = Mock.makeSession();
          state.scanVerifications = {};
          loginCode = "";
          loginStatus = { state: "idle", message: "" };
          save();
          view = "list";
          render();
          break;
        case "devices-reconnect":
          navigate("devices");
          break;
        case "device-detail":
          showDialog(
            "Chi tiết kết nối mẫu",
            `<dl class="detail-list"><div><dt>Thiết bị</dt><dd>${esc(el.dataset.device)}</dd></div><div><dt>Adapter</dt><dd>Mock Device Adapter</dd></div><div><dt>Trạng thái</dt><dd>${state.devices[el.dataset.device]}</dd></div><div><dt>Seat</dt><dd>08 · Demo Data</dd></div></dl><p class="sub">Giao thức, cổng kết nối và cấu hình xác thực thiết bị thật đang chờ xác nhận.</p>`,
          );
          break;
        case "device-toggle": {
          const key = el.dataset.device;
          if (state.devices[key] === "connected") {
            state.devices[key] = "disconnected";
            if (key === "mes") state.online = false;
            save();
            render();
          } else {
            state.devices[key] = "connecting";
            render();
            await new Promise((r) => setTimeout(r, 450));
            state.devices[key] = "connected";
            if (key === "mes") state.online = true;
            save();
            render();
          }
          break;
        }
        case "demo":
          showDemo();
          break;
        case "kiosk":
          kiosk();
          break;
        case "toggle-online":
          await commit(
            () => {
              state.online = !state.online;
              state.devices.mes = state.online ? "connected" : "disconnected";
            },
            "Đã đổi kết nối mô phỏng.",
            { local: true, guard: false },
          );
          break;
        case "fail-next":
          Services.api.failNext();
          closeDialog();
          toast("Giao dịch MES kế tiếp sẽ bị từ chối mô phỏng.");
          break;
        case "list-failure":
          state.online = false;
          state.devices.mes = "error";
          save();
          closeDialog();
          view = "list";
          await refresh();
          break;
        case "reset-confirm":
          showDialog(
            "Đặt lại toàn bộ dữ liệu demo?",
            "<p>Các Bag, yêu cầu và lịch sử thao tác mẫu sẽ trở về ban đầu. Bạn cần đăng nhập lại.</p>",
            cancel() + btn("Đặt lại demo", "reset", "primary"),
          );
          break;
        case "reset":
          try {
            localStorage.removeItem(Core.KEY);
            localStorage.removeItem(STORAGE_KEY);
          } catch {}
          state = Core.load(seed);
          filter = "all";
          query = "";
          selectedId = state.currentId;
          view = "list";
          save();
          closeDialog();
          render();
          break;
        case "receiving-case":
        case "receiving-assigned-case":
          await commit(
            () => {
              const rows = Mock.receivingCase(
                state,
                worker(),
                a === "receiving-assigned-case",
              );
              state.bags = state.bags
                .filter((x) => x.ownerId !== worker().id)
                .concat(rows);
              state.requests = state.requests.filter(
                (r) => r.workerId !== worker().id,
              );
              state.settings.maxReceivedBags = 10;
              state.settings.demoMultiIn = true;
              state.currentId =
                rows.find((b) => b.state === "on")?.id || rows[0].id;
              state.activeExecutionBagId =
                rows.find((b) => b.state === "on")?.id || null;
              selectedId = state.currentId;
              view = "work";
            },
            "Đã nạp ca QC mô phỏng.",
            { local: true, guard: false },
          );
          break;
        case "scenario":
          await commit(
            () => {
              for (const x of assigned()) {
                if (
                  ["on", "pause", "pending", "setup", "off"].includes(x.state)
                ) {
                  stopRunning(x);
                  stopPause(x);
                  x.state = "ready";
                  delete x.blockingRequest;
                }
              }
              const x = bag("381746438");
              const phase = el.dataset.state;
              Object.assign(x, {
                state: phase,
                receivedQty: phase === "in" ? null : x.qty,
                receivedAt: phase === "in" ? null : Date.now() - 600000,
                startedAt: ["on", "pause", "pending", "off"].includes(phase)
                  ? Date.now() - 300000
                  : null,
                runMs: 120000,
                runSince: phase === "on" ? Date.now() : null,
                pauseSince: ["pause", "pending"].includes(phase)
                  ? Date.now()
                  : null,
                pauseMs: 0,
                pendingMs: 0,
                legacyWaitMs: 0,
                good: phase === "off" ? x.qty : null,
                ng: phase === "off" ? 0 : null,
                offAt: phase === "off" ? Date.now() : null,
                outAt: null,
                weighing: null,
                requiresSetup: phase === "setup",
                setupSince: phase === "setup" ? Date.now() : null,
                setupMs: 0,
                reason: "Tình huống mẫu · Chờ QC",
              });
              if (phase === "pending") {
                const r = {
                  id: "YC-" + String(state.nextRequest++).padStart(3, "0"),
                  bagId: x.id,
                  workerId: worker().id,
                  type: "issue",
                  title: "Chờ QC",
                  reason: "Chờ QC",
                  note: "Tình huống kiểm thử",
                  status: "waiting",
                  block: true,
                  at: Date.now(),
                };
                state.requests.push(r);
                x.blockingRequest = r.id;
                x.beforePending = "on";
              }
              state.currentId = x.id;
              selectedId = x.id;
              view = "work";
              event(x, "Nạp tình huống DEMO · " + phase);
            },
            "Đã nạp tình huống demo.",
            { local: true, guard: false },
          );
          break;
      }
    } catch (e) {
      error(e.message);
    } finally {
      // The button usually re-renders; clear the flag if it is still on screen.
      if (el?.dataset?.loading && el.isConnected) {
        delete el.dataset.loading;
        el.removeAttribute("aria-busy");
      }
    }
  }
  async function authenticate(code, password, card = false) {
    if (busy || loginStatus.state === "loading") return; // anti double tap
    busy = true;
    loginStatus = { state: "loading", message: "" };
    render();
    try {
      let result;
      try {
        if (!card && !String(code || "").trim())
          throw Object.assign(Error("empty"), { code: "empty" });
        result = card
          ? await Services.auth.card(code, state)
          : await Services.auth.loginByCode(code, state);
      } catch (e) {
        Sevago.Scan.audit(state, "login-failed", {
          code: String(code || "").trim(),
          reason: e.code || "system",
        });
        save();
        throw e;
      }
      state.auth = {
        authenticated: true,
        workerId: result.workerId,
        workspaceConfirmed: true,
        locked: false,
        lastActivity: Date.now(),
        loginAt: Date.now(),
        method: card ? "card" : "employee-code",
      };
      state.scanVerifications = {};
      Sevago.Scan.audit(state, "login", { method: state.auth.method });
      state.currentId =
        Core.active(state)?.id || assigned().find((b) => b.state !== "out")?.id;
      selectedId = state.currentId;
      state.activeExecutionBagId = Core.active(state)?.id || null;
      save();
      loginStatus = { state: "success", message: "" };
      const btnEl = $(".login-submit");
      if (btnEl) {
        btnEl.dataset.state = "success";
        btnEl.innerHTML = "✓ Đăng nhập thành công";
      }
      await new Promise((r) => setTimeout(r, 150));
      loginCode = "";
      loginStatus = { state: "idle", message: "" };
      closeDialog();
      view = "list";
      render();
    } catch (e) {
      // Keep the typed code so the worker can correct it; no technical detail.
      loginStatus = { state: "error", message: friendly(e) };
      render();
    } finally {
      busy = false;
    }
  }
  async function submitForm(form) {
    if (busy) return;
    Keyboard.close();
    const type = form.dataset.form,
      data = new FormData(form);
    const value = (name) => String(data.get(name) || "").trim();
    const invalid = [...form.querySelectorAll("input,textarea")].find(
      (el) => !el.checkValidity(),
    );
    if (invalid) {
      error("Kiểm tra các trường bắt buộc và giá trị hợp lệ.");
      invalid.focus();
      return;
    }
    try {
      if (type === "login") {
        await authenticate(loginCode);
        return;
      }
      if (type === "card") {
        await authenticate(value("card"), "", true);
        return;
      }
      if (type === "unlock") {
        try {
          const result = await Services.auth.loginByCode(loginCode, state);
          if (result.workerId !== state.auth.workerId)
            throw Object.assign(Error("mismatch"), { code: "mismatch" });
        } catch (e) {
          loginStatus = { state: "error", message: friendly(e) };
          render();
          return;
        }
        loginCode = "";
        loginStatus = { state: "idle", message: "" };
        state.auth.locked = false;
        state.auth.lastActivity = Date.now();
        save();
        render();
        return;
      }
      if (type === "scan") {
        manualScan(value("code"));
        return;
      }
      if (type === "batch-in") {
        await confirmReceive();
        return;
      }
      if (type === "off") {
        await submitOff();
        return;
      }
      if (type === "stone-declaration") {
        const sb = bag(biz().declarationBagId),
          d = sb && state.stoneDeclarationDrafts[sb.id];
        if (!d) throw Error("Phiếu đá không còn tồn tại.");
        Sevago.BusinessActions.assert(state, sb, "broken-request");
        const errors = Sevago.Stone.validate(
          state,
          sb,
          d,
          state.stoneDeclarations,
        );
        if (errors.length) throw Error(errors[0]);
        const payload = Sevago.Stone.payload(state, sb, d);
        await commit(
          () => {
            if (state.stoneDeclarations.some((x) => x.draftId === d.id))
              throw Error("Phiếu này đã được gửi. Không gửi trùng.");
            const id =
              "PD-" +
              String(state.stoneDeclarations.length + 1).padStart(4, "0");
            state.stoneDeclarations.push({
              id,
              ...payload,
              status: "submitted",
              submittedAt: Date.now(),
            });
            delete state.stoneDeclarationDrafts[sb.id];
            Object.assign(biz(), {
              declarationBagId: null,
              selectedProductPiece: null,
              selectedStoneCode: null,
            });
            event(
              sb,
              `Gửi phiếu đá ${id} · ${payload.affectedPieces} chiếc · ${payload.summary.length} mã đá`,
            );
            if (
              sb.state === "pause" &&
              Sevago.Pause.task(sb)?.action === "broken-request"
            )
              Sevago.Pause.finish(sb, { kind: "stone", id });
          },
          "Đã gửi phiếu đá lên MES · Bag giữ nguyên trạng thái.",
          {
            guard: () =>
              Sevago.BusinessActions.assert(state, sb, "broken-request"),
            key: "stone:" + d.id,
          },
        );
        return;
      }
      if (type === "kiosk") {
        const idle = Core.numeric(value("idleMinutes"), {
          integer: true,
          min: 1,
          max: 120,
        });
        await commit(
          () => {
            state.settings = {
              ...state.settings,
              model: value("model"),
              demoMultiIn: !!data.get("demoMultiIn"),
              kioskAuthorized: !!data.get("kioskAuthorized"),
              maxReceivedBags: Core.numeric(value("maxReceivedBags"), {
                integer: true,
                min: 1,
                max: 100,
              }),
              setup: !!data.get("setup"),
              requireOutputScale: !!data.get("requireOutputScale"),
              sound: !!data.get("sound"),
              idleMinutes: idle,
            };
          },
          "Đã lưu cấu hình demo.",
          { local: true, guard: false },
        );
        return;
      }
      if (type === "receiving-reject") {
        const target = bag(modalBagId),
          reason = value("reason");
        Core.assertBag(state, target, "view");
        if (target.state !== "in" || !can("request"))
          throw Error(
            "Không được gửi yêu cầu từ chối nhận ở trạng thái hiện tại.",
          );
        if (!reason || (reason === "Khác" && !value("note")))
          throw Error("Chọn lý do, lý do khác cần ghi chú.");
        await commit(
          () => {
            const r = {
              id: "YC-" + String(state.nextRequest++).padStart(3, "0"),
              workerId: worker().id,
              bagId: target.id,
              type: "reject",
              title: requestNames.reject,
              reason,
              note: value("note"),
              at: Date.now(),
              status: "waiting",
              block: true,
            };
            state.requests.push(r);
            Core.validateState(state, target, "pending");
            target.beforePending = "in";
            target.state = "pending";
            target.reason = reason;
            target.blockingRequest = r.id;
            event(target, "Từ chối IN · " + r.id + " · " + reason);
          },
          "Đã gửi yêu cầu kiểm tra. Bag chưa IN.",
          { guard: () => Core.assertBag(state, bag(modalBagId), "view") },
        );
        return;
      }
      if (modalBagId !== selectedId)
        throw Error("Ngữ cảnh Bag đã thay đổi. Đóng và mở lại thao tác.");
      const b = bag();
      Core.assertBag(state, b, "execute");
      if (type === "start") {
        if (b.state !== "ready") throw Error("Bag chưa sẵn sàng ON.");
        await commit(() => {
          if (b.requiresSetup || state.settings.setup) {
            b.setupSince = Date.now();
            transition(b, "setup", "Bắt đầu SETUP");
          } else {
            b.startedAt = Date.now();
            b.runSince = Date.now();
            transition(b, "on", "Bắt đầu gia công · ON");
          }
        }, "Đã bắt đầu.");
      } else if (type === "pause" || type === "pause-task") {
        const id = value("pauseAction");
        if (!id) throw Error("Chọn lý do tạm dừng.");
        const option = Sevago.Pause.option(state, b, id),
          evidence = value("evidence"),
          note = value("note") + (evidence ? " · Bằng chứng: " + evidence : "");
        if (option.requiredNote && !value("note"))
          throw Error("Lý do này cần ghi chú.");
        if (option.requiredEvidence && !evidence)
          throw Error("Lý do này cần bằng chứng.");
        if (type === "pause" && b.state !== "on")
          throw Error("Bag đã đổi trạng thái, không tạo trùng PAUSE.");
        if (type === "pause-task" && b.state !== "pause")
          throw Error("Bag không ở PAUSE.");
        // Anti double tap: the confirm button stays disabled while saving.
        const confirmBtn = dialog.querySelector("#confirm-pause");
        if (confirmBtn) confirmBtn.disabled = true;
        await commit(
          () => {
            if (type === "pause") {
              stopRunning(b);
              b.reason = option.label + (note ? " · " + note : "");
              b.pauseSince = Date.now();
              transition(b, "pause", "Tạm dừng · " + b.reason);
              Sevago.Pause.ensure(b);
            }
            Sevago.Pause.choose(state, b, id, note, Date.now(), option);
          },
          "Đã ghi nhận " +
            (type === "pause" ? "PAUSE" : "tác vụ trong phiên PAUSE") +
            ".",
          { afterSuccess: () => openPauseBusiness(id) },
        );
        // API failure keeps the modal (and ON) — re-enable the confirm button.
        if (dialog.querySelector("#confirm-pause")) updatePauseModal();
      } else if (type === "finish") {
        const good = Core.numeric(value("good"), {
            integer: true,
            max: b.receivedQty,
          }),
          ng = Core.numeric(value("ng"), { integer: true, max: b.receivedQty });
        if (good + ng !== b.receivedQty)
          throw Error("Đạt + lỗi phải bằng số lượng đã nhận trong luồng mẫu.");
        if (ng && !value("note")) throw Error("Có sản phẩm lỗi cần ghi chú.");
        await commit(() => {
          stopRunning(b);
          b.good = good;
          b.ng = ng;
          b.offAt = Date.now();
          transition(
            b,
            "off",
            "Kết thúc · OFF · " +
              good +
              " đạt / " +
              ng +
              " lỗi " +
              value("note"),
          );
        }, "Đã OFF. Kiểm tra cân trước bàn giao.");
      } else if (type === "weigh") {
        const kind = value("weightType");
        if (kind === "mc" && !can("mcWeigh"))
          throw Error("Không có quyền xác thực cân MC.");
        if (kind === "input")
          throw Error("Cân đầu vào thuộc quy trình tiếp nhận IN.");
        if (b.state === "on")
          throw Error("Cần xác nhận PAUSE trước nghiệp vụ cân kiểm tra.");
        if (
          b.state === "pause" &&
          !["process", "residual", "recovery", "mc"].includes(kind)
        )
          throw Error("Loại cân không thuộc nghiệp vụ PAUSE.");
        if (kind === "output" && b.state !== "off")
          throw Error(
            "Cân đầu ra để bàn giao chỉ được lưu sau OFF trong luồng mẫu.",
          );
        if (scale.source === "manual") {
          if (!can("manualWeight") || !value("manualReason"))
            throw Error("Nhập tay cần quyền và lý do.");
          scale.value = Core.numeric(value("simWeight"));
        } else if (!scale.stable || state.devices.scale !== "connected")
          throw Error("Cân chưa ổn định hoặc mất kết nối.");
        await commit(() => {
          const w = {
            type: kind,
            value: scale.value,
            source: scale.source,
            reason: value("manualReason"),
            at: Date.now(),
            workerId: worker().id,
          };
          b.weights.push(w);
          if (b.state === "pause")
            Sevago.Pause.finish(b, { kind: "weight", at: w.at });
          if (kind === "output")
            b.weighing = { output: scale.value, at: w.at, source: w.source };
          event(
            b,
            "Cân " + kind + " · " + grams(scale.value) + " g · " + scale.source,
          );
        }, "Đã lưu cân demo · Chưa OUT.");
      } else if (type === "handoff") {
        if (
          b.state !== "off" ||
          b.blockingRequest ||
          (state.settings.requireOutputScale && !b.weighing)
        )
          throw Error("Chưa đủ điều kiện bàn giao.");
        await commit(() => {
          b.outAt = Date.now();
          transition(b, "out", "Bàn giao tới B5 · OUT");
          view = "list";
        }, "Đã bàn giao Bag · OUT.");
      } else if (type.startsWith("request-")) {
        if (!can("request")) throw Error("Không có quyền gửi yêu cầu.");
        const rt = type.slice(8),
          reason = value("reason");
        if (!reason || (reason === "Khác" && !value("note")))
          throw Error("Chọn lý do. Lý do khác cần ghi chú.");
        if (rt === "reject" && b.state !== "in")
          throw Error("Bag đã nhận, không thể từ chối IN.");
        const m = Mock.materials.find((m) => m.id === value("material"));
        const amount = m
          ? Core.numeric(value("amount"), {
              integer: m.unit !== "g",
              min: m.unit === "g" ? 0.001 : 1,
            })
          : 0;
        await commit(() => {
          const r = {
            id: "YC-" + String(state.nextRequest++).padStart(3, "0"),
            workerId: worker().id,
            bagId: b.id,
            type: rt,
            title: requestNames[rt],
            reason,
            note: value("note"),
            material: m?.id || "",
            amount,
            unit: m?.unit || "",
            purity: m?.purity || "",
            color: m?.color || "",
            at: Date.now(),
            status: "waiting",
            block: rt === "reject" || !!data.get("block"),
          };
          state.requests.push(r);
          if (b.state === "pause") Sevago.Pause.request(b, r);
          event(b, "Tạo " + r.id + " · " + r.title + " · " + reason);
          if (r.block) {
            if (b.blockingRequest) throw Error("Bag đã có yêu cầu chặn.");
            b.beforePending = b.state;
            if (b.state === "pause") stopPause(b);
            stopRunning(b);
            if (b.state === "setup") stopSetup(b);
            b.pauseSince = Date.now();
            b.reason = reason;
            b.blockingRequest = r.id;
            transition(b, "pending", "Chờ xử lý · " + r.id);
          }
        }, "Đã gửi yêu cầu demo.");
      }
    } catch (e) {
      error(e.message);
    }
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("#virtual-keyboard")) return;
    const s = e.target.closest("button[type=submit]");
    if (s) {
      e.preventDefault();
      if (!s.disabled)
        s.form?.dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true }),
        );
      return;
    }
    const el = e.target.closest("[data-action]");
    if (el && !el.disabled) action(el.dataset.action, el);
  });
  document.addEventListener("submit", (e) => {
    const form = e.target.closest("[data-form]");
    if (form) {
      e.preventDefault();
      submitForm(form);
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target.closest('[data-form^="request-"],[data-form=weigh]'))
      capturePauseDraft();
    if (e.target.id === "employee-code") {
      // Physical keyboard: keep only allowed characters, as a string.
      const rule = codeRule(),
        clean = Sevago.Keypad.sanitize(
          e.target.value,
          rule.pattern,
          rule.maxLength,
        );
      if (clean !== e.target.value) e.target.value = clean;
      setLoginCode(clean);
    }
    if (e.target.name === "pauseSearch") filterPause();
    if (
      ["note", "evidence"].includes(e.target.name) &&
      dialog.querySelector("#confirm-pause")
    )
      updatePauseModal();
    const offDraft = offBagId && state.offDrafts[offBagId];
    if (offDraft && ["offGood", "offNg", "offNote"].includes(e.target.name)) {
      offDraft[
        { offGood: "good", offNg: "ng", offNote: "note" }[e.target.name]
      ] = e.target.value;
      save();
    }
    if (e.target.id === "bag-search") {
      setQuery(e.target.value);
      $("#bag-rows")?.replaceChildren();
      if ($("#bag-rows")) $("#bag-rows").innerHTML = rowsHtml();
      if ($("#visible-count")) $("#visible-count").textContent = visibleCount();
      const clear = $("[data-action=clear-search]");
      if (clear) clear.hidden = !query;
    }
    if (e.target.name === "simWeight" && $("#scale-status")) {
      scale.stable = false;
      $("#scale-status").textContent =
        "Giá trị đã thay đổi · Đọc / xác nhận nhập tay lại";
    }
  });
  document.addEventListener("focusout", (e) => {
    if (e.target.id !== "bag-search") return;
    e.target.closest(".search-scan")?.classList.remove("is-armed");
    e.target.placeholder = "Tìm hoặc quét mã Bag...";
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.id === "bag-search" && e.key.length === 1) {
      const now = performance.now();
      if (now - searchBurst.last > 60)
        searchBurst = { start: now, last: now, count: 0 };
      searchBurst.count++;
      searchBurst.last = now;
    }
    if (e.key === "Enter" && e.target.id === "bag-search") {
      e.preventDefault();
      const value = e.target.value.trim(),
        burst =
          searchBurst.count >= 6 &&
          searchBurst.count >= value.length &&
          (searchBurst.last - searchBurst.start) /
            Math.max(1, searchBurst.count - 1) <
            50;
      searchBurst = { start: 0, last: 0, count: 0 };
      lookupSearch(e.target.value, burst);
      return;
    }
    if (
      e.key === "Enter" &&
      e.target.matches("input:not([type=checkbox]):not([type=radio])") &&
      e.target.closest("[data-form]")
    ) {
      e.preventDefault();
      e.target
        .closest("[data-form]")
        .dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true }),
        );
      return;
    }
    const row = e.target.closest("tr[data-action]");
    if (row && ["Enter", " "].includes(e.key)) {
      e.preventDefault();
      action("open-bag", row);
    }
  });
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    if (dialog.dataset.drawer === "mc" && mcBusy) return;
    receivingSession = null;
    closeDialog();
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "bag-search") {
      // Only the virtual keyboard's OK (synthetic change) commits a lookup;
      // a native change on blur must not open a Bag.
      if (!e.isTrusted) lookupSearch(e.target.value);
      return;
    }
    if (e.target.name === "sd-count") {
      const d = state.stoneDeclarationDrafts[biz().declarationBagId];
      try {
        if (!biz().selectedStoneCode)
          throw Error("Chọn mã đá trong BOM trước.");
        Sevago.Stone.setCount(
          d,
          biz().selectedProductPiece,
          biz().selectedStoneCode,
          e.target.dataset.group,
          e.target.value === "" ? 0 : e.target.value,
        );
        save();
        renderStone();
      } catch (err) {
        const fe = dialog.querySelector(".form-error");
        if (fe) fe.textContent = err.message;
      }
      return;
    }
    capturePauseDraft();
  });
  Services.qc.subscribe(onQcAssignment);
  const scanner = new Services.HidScannerAdapter(scan);
  scanner.connect();
  for (const kind of ["pointerdown", "keydown"])
    document.addEventListener(
      kind,
      () => {
        state.auth.lastActivity = Date.now();
      },
      { passive: true },
    );
  setInterval(() => {
    if (
      state.auth.authenticated &&
      !state.auth.locked &&
      Date.now() - state.auth.lastActivity > state.settings.idleMinutes * 60000
    ) {
      state.auth.locked = true;
      save();
      closeDialog();
      render();
      return;
    }
    const b = bag();
    if (b)
      document
        .querySelectorAll("[data-execution-timer]")
        .forEach(
          (el) =>
            (el.textContent = Sevago.Execution.timerText(
              executionContext(b),
              el.dataset.executionTimer,
            )),
        );
    document.querySelectorAll("[data-timer]").forEach((el) => {
      el.textContent = elapsed(
        el.dataset.timer === "pause"
          ? pauseTime(b)
          : el.dataset.timer === "setup"
            ? setupTime(b)
            : runTime(b),
      );
    });
    document
      .querySelectorAll("[data-table-timer]")
      .forEach(
        (el) => (el.textContent = elapsed(runTime(bag(el.dataset.tableTimer)))),
      );
  }, 1000);
  const saving = document.createElement("div");
  saving.id = "saving";
  saving.hidden = true;
  saving.setAttribute("role", "status");
  saving.textContent = "Đang lưu giao dịch demo…";
  document.body.append(saving);
  render();
})();
