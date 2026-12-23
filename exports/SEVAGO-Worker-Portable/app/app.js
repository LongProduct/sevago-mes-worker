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
    circleUser:
      '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.6 18.4a6 6 0 0 1 10.8 0"/>',
    logout:
      '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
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
    arrowLeft: '<path d="M20 12H4m7-7-7 7 7 7"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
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
    swap: '<path d="M4 7h16m-5-5 5 5-5 5M20 17H4m5-5-5 5 5 5"/>',
    switchUser:
      '<circle cx="9" cy="8" r="3.5"/><path d="M3 20v-1a6 6 0 0 1 9.5-4.9M15 13h6l-2.5-2.5M21 18h-6l2.5 2.5"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff:
      '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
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
  const backButton = (svg = false) =>
    btn(
      svg ? icon("arrowLeft") : '<span aria-hidden="true">←</span>',
      "back",
      "icon header-back",
      'aria-label="Về danh sách Bag"',
    );
  const time = (value) =>
    value
      ? new Date(value).toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";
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
      currentId: "SO-261100037",
      // Fresh demo sessions start on the supplied MES reference dataset.
      // A saved kiosk station / running session is never overwritten.
      settings: {
        model: "HUMAN_ONLY",
        setup: false,
        requireOutputScale: true,
        idleMinutes: 15,
        sound: false,
        device: { ...Mock.stations["WC-0137"], site:"XSX", line:"Line 01", seat:"08" },
        demoFullLayout: true,
      },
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
    `<span class="badge ${b.state === "out" ? "success" : ["pause", "pending", "off"].includes(b.state) ? "warning" : ["setup", "on"].includes(b.state) ? "processing" : ""}">${esc(statusLabel(b))}</span>`;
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
  const dismiss = Sevago.ModalDismiss.attach(dialog, {
    close: () => {
      scanCtx = null;
      batchIn = null;
      receivingSession = null;
      closeDialog();
      if (view === "list") listRerender();
    },
    isBusy: () => busy || batchBusy || mcBusy || authBusy,
    keyboard: Keyboard,
    draft: () => {
      if (exForm) {
        const d = exchangeFormCtx().d;
        return {pieces:d.pieces, supply:d.supply};
      }
      if (dialog.dataset.drawer === "scan") return {items:scanCtx?.items || [], manual: [...dialog.querySelectorAll("input,textarea")].map(e=>[e.name,e.value])};
      if (dialog.querySelector('[data-form="batch-in"]')) return batchIn;
      if (dialog.dataset.drawer === "off") {
        const d = state.offDrafts[offBagId];
        if (d) { const {step, ...content} = d; return content; }
      }
      return null;
    },
  });
  function closeDialog() {
    dismiss.reset();
    Sevago.ProductImages?.close();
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
    Sevago.ScannerDemoLayout.release(dialog);
    dialog.innerHTML = "";
    modalBagId = null;
    drawerState = null;
    pauseFormContext = null;
    exForm = null;
    exDetail = null;
    delete dialog.dataset.ticket;
    delete dialog.dataset.drawer;
    delete dialog.dataset.offStep;
    dialog.removeAttribute("aria-label");
  }
  function showDialog(
    title,
    body,
    footer = btn("Đóng", "close"),
    form = "",
    wide = false,
    contextId = selectedId,
    options = {},
  ) {
    const identity = form ? `${form}:${contextId}` : "";
    const swap = dialog.open;
    const preserved = dismiss.checkpoint(identity);
    closeDialog();
    dialog.toggleAttribute("data-swap", swap);
    modalBagId = contextId;
    dialog.className =
      (wide ? "wide " : "") + (view === "work" ? "execution-context" : "");
    dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2>${btn(icon("close"), "close", "icon", 'aria-label="Đóng hộp thoại"')}</div>${form ? `<form class="dialog-form" data-form="${form}" novalidate>` : ""}<div class="dialog-body">${body}<p class="form-error" role="alert"></p></div><div class="dialog-foot">${footer}</div>${form ? "</form>" : ""}`;
    dialog.showModal();
    dismiss.begin({closeOnOutsideClick: !["off", "batch-in", "handoff", "pause", "exchange-cancel", "shift-change"].includes(form), ...options}, identity, preserved);
  }
  function showDrawer(
    title,
    body,
    footer = btn("Đóng", "close"),
    form = "",
    contextId = selectedId,
    kind = "info",
    options = {},
  ) {
    showDialog(title, body, footer, form, false, contextId, options);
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
    `<div class="dialog-context"><strong>Bag ${b.id}</strong> · ${esc(b.item)} · ${b.wc}<small>${esc(worker().name)} · Seat ${esc(deviceInfo().seat || "—")} · ${b.mo} · ${new Date().toLocaleDateString("vi-VN")}</small></div>`;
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
      if (sessionError(e)) {
        busy = false;
        handleSessionError(e);
      } else error(e.message);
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
      return `<header class="topbar topbar-execution" data-variant="execution">${backButton()}<div class="header-bag"><h1>Bag ${esc(b.id)}</h1>${badge(b)}</div><div class="header-tools">${btn(icon("scan"), "scan", "icon", 'aria-label="Quét mã Bag"')}${fullViewButton()}${btn(icon("bell"), "notifications", "icon", 'aria-label="Thông báo"')}${workerSwitch()}</div></header>`;
    }
    const wcCode =
      Mock.workCenters[deviceInfo().wc]?.standardCode || deviceInfo().wc || "—";
    const noSeat = !deviceInfo().seat && !stationMachine();
    const locationText = [
      deviceInfo().site,
      deviceInfo().line,
      ...(noSeat ? [] : [wcCode]),
    ]
      .filter(Boolean)
      .join(" · ");
    const locationMeta = (noSeat ? esc(wcCode) + " · " : "") + stationMeta();
    return `<header class="topbar"><div class="top-left"><div class="brand">SEVAGO<small>Thực thi sản xuất</small></div><div class="location"><strong title="${esc(locationText)}">${esc(locationText)}</strong><small>${locationMeta}</small></div></div>${searchScan()}<div class="worker">${btn(icon("refresh"), "refresh", "icon refresh-button" + (listLoading ? " is-loading" : ""), `aria-label="${listLoading ? "Đang đồng bộ danh sách Bag" : "Làm mới danh sách Bag"}" aria-busy="${listLoading}"${listLoading ? " disabled" : ""}`)}${fullViewButton()}${btn(icon("bell"), "notifications", "icon", 'aria-label="Thông báo"')}${workerSwitch()}</div></header>`;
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
      good = done.reduce((s, b) => s + (b.good || 0), 0);
    // Daily workload in one compact line (no statistic cards).
    return `<footer class="footer list-footer"><span class="today-total daily-summary">Hôm nay: <strong>${done.length} Bag</strong> đã bàn giao · <strong>${good} chiếc</strong> đạt</span><span class="footer-sep" aria-hidden="true"></span><span class="footer-count">Tổng <strong id="visible-count">${visibleCount()}</strong></span>${systemFooter()}${footerDemo()}</footer>`;
  }
  // Version next to "Chế độ thử" on every screen: <meta name="sevago-build">
  // in index.html; the Portable build stamps its own version and date there.
  function appVersion() {
    const build = document
      .querySelector('meta[name="sevago-build"]')
      ?.content.trim()
      .split(/\s+/)[0];
    return /^v[\w.-]+$/.test(build || "") ? build : "v-dev";
  }
  function footerDemo() {
    return `<button type="button" class="footer-demo" data-action="demo">Chế độ thử · ${esc(appVersion())}</button>`;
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
    // My Requests reuses the Home system footer (device strip + demo/version).
    if (["requests", "exchange"].includes(view))
      return `<footer class="footer system-footer page-footer">${systemFooter()}${footerDemo()}</footer>`;
    if (view === "work")
      return `<footer class="footer system-footer">${systemFooter()}${footerDemo()}</footer>`;
    const status = (k) =>
      state.devices[k] === "connected"
        ? "Sẵn sàng mẫu"
        : state.devices[k] === "connecting"
          ? "Đang nối mẫu"
          : "Mất kết nối mẫu";
    return `<footer class="footer"><button data-action="devices">${icon(online() ? "wifi" : "alert")} MES: ${online() ? "Mô phỏng" : "Ngoại tuyến"}</button><span>Scanner: ${status("scanner")} · Cân: ${status("scale")}</span><span class="footer-location">${esc(deviceInfo().wc || "—")}${deviceInfo().seat ? " · Seat " + esc(deviceInfo().seat) : ""} · ${Core.persistent ? "Demo Data" : "Demo · Chỉ lưu phiên"}</span><button data-action="demo">${view === "work" ? "Chế độ thử · v4" : "Chế độ thử · v3"}</button></footer>`;
  }
  function pageHeader(title, back = false) {
    return `<div class="toolbar toolbar-compact"><div class="page-copy">${back ? (view === "requests" ? backButton(true) : btn("‹ Danh sách Bag", "back", "back-button")) : ""}<h1>${title}</h1>${!back ? "<p>Ca làm hiện tại · Dữ liệu minh họa</p>" : ""}</div>${view === "requests" ? "" : `<div class="toolbar-controls">${btn(icon("clipboard") + "Yêu cầu · " + activeRequests().length, "requests")}</div>`}</div>`;
  }
  // V7 · Industrial kiosk login (employee code + integrated numeric keypad).
  // The typed code lives only in memory (never Local Storage) and is cleared on
  // logout, so a previous worker is never logged in again automatically.
  const isKiosk = () => state.settings.kioskAuthorized !== false;
  // Station provisioning (Core.station): `??` keeps an explicitly empty
  // value as "not configured".
  const deviceInfo = () => Core.station(state);
  // Machine of the station only when its Work Center runs with a machine.
  const stationMachine = () => {
    const d = deviceInfo();
    return Sevago.Config.machine(state, { wc: d.wc }).applicable
      ? d.machine || null
      : null;
  };
  const stationMeta = () =>
    [
      deviceInfo().seat ? "Seat " + esc(deviceInfo().seat) : "",
      stationMachine() ? esc(stationMachine()) : "Chỉ người",
    ]
      .filter(Boolean)
      .join(" · ");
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
    scope: "Nhân viên không thuộc phạm vi được cấp quyền của trạm này.",
    "worker-session":
      "Phiên nhân viên không còn hợp lệ. Nhập lại mã nhân viên.",
    "auth-expired": "Phiên hệ thống đã hết hạn. Đăng nhập lại.",
    "auth-required": "Cần đăng nhập hệ thống trước.",
    device: "Thiết bị chưa được cấp quyền. Liên hệ bộ phận IT.",
  };
  // Layer 01 · Authentication Login messages (never raw API text).
  const authMessages = {
    empty: "Nhập tài khoản và mật khẩu.",
    credentials: "Sai tài khoản hoặc mật khẩu.",
    module: "Tài khoản chưa có quyền truy cập Thực thi sản xuất.",
    "account-locked": "Tài khoản đang bị khóa. Liên hệ quản trị hệ thống.",
    device:
      "Thiết bị chưa được cấp quyền cho tài khoản này. Liên hệ bộ phận IT.",
    offline: "Mất kết nối MES. Kiểm tra mạng rồi thử lại.",
    "auth-expired": "Phiên hệ thống đã hết hạn. Đăng nhập lại.",
  };
  /* ---------------- Two-layer sessions ----------------
     Layer 01 Authentication Session (state.authSession): account, module,
     device and scope. Layer 02 Worker Session (state.auth): who operates.
     The UI gate below is convenience only; the mock backend checks both
     sessions on every transaction (Services.auth.verify). */
  let authStatus = { state: "idle", message: "" },
    authAccount = "",
    authShowPassword = false,
    authBusy = false,
    // "login": first worker after system login (Bước 2 / 2) · "switch".
    workerLoginMode = "login";
  function resetWorkerContext() {
    // Nothing from the previous worker stays on screen (toast included).
    clearTimeout(toastTimer);
    $("#toast")?.classList.remove("show");
    state.auth = Mock.makeSession();
    state.scanVerifications = {};
    state.currentId = null;
    state.activeExecutionBagId = null;
    state.ui = { filter: "all", query: "", scroll: 0 };
    filter = "all";
    query = "";
    selectedId = null;
    modalBagId = null;
    batchIn = null;
    offBagId = null;
    scanCtx = null;
    drawerState = null;
    pauseFormContext = null;
    receivingSession = null;
    exUi = null;
    listError = "";
    loginCode = "";
    loginStatus = { state: "idle", message: "" };
    view = "list";
  }
  // Ends the Worker Session only (Authentication Session kept).
  function endWorker(reason, message = "") {
    if (dialog.open) closeDialog();
    if (state.auth.authenticated) {
      Sevago.Scan.audit(state, "worker-session-end", { reason });
      Services.auth.endWorkerSession(state);
    }
    resetWorkerContext();
    workerLoginMode = "switch";
    if (message) loginStatus = { state: "error", message };
    save();
    render();
  }
  function switchWorker() {
    // Never end a session under an in-flight MES transaction.
    if (busy || batchBusy || mcBusy || listLoading || authBusy)
      throw Error("Đang lưu giao dịch. Chờ hoàn tất rồi đổi nhân viên.");
    Sevago.Scan.audit(state, "worker-switch", {});
    endWorker("switch");
  }
  // Ends both sessions (system logout or Authentication Session expiry).
  function endSystem(reason, notice = "") {
    if (dialog.open) closeDialog();
    if (state.auth.authenticated) {
      Sevago.Scan.audit(state, "worker-session-end", { reason });
      Services.auth.endWorkerSession(state);
    }
    if (state.authSession) {
      Sevago.Scan.audit(
        state,
        reason === "auth-expired" ? "auth-expired" : "auth-logout",
        {},
      );
      Services.auth.systemLogout(state);
    }
    resetWorkerContext();
    state.authSession = null;
    authAccount = "";
    authShowPassword = false;
    authStatus = notice
      ? { state: "error", message: notice }
      : { state: "idle", message: "" };
    workerLoginMode = "login";
    save();
    render();
  }
  const sessionError = (e) =>
    ["auth-expired", "auth-required", "device", "worker-session"].includes(
      e?.code,
    );
  function handleSessionError(e) {
    if (e.code === "worker-session")
      endWorker("worker-session-invalid", loginMessages["worker-session"]);
    else
      endSystem(
        e.code === "auth-expired" ? "auth-expired" : "auth-invalid",
        authMessages[e.code] || loginMessages[e.code] || loginMessages.session,
      );
  }
  // Route guard: which screen may be shown. Invalid sessions are cleaned up
  // here so no business screen renders without both layers valid.
  function gate() {
    const st = Services.auth.status(state);
    if (!st.auth) {
      if (state.authSession || state.auth.authenticated) {
        const expired = st.reason === "auth-expired";
        if (state.auth.authenticated)
          Sevago.Scan.audit(state, "worker-session-end", {
            reason: expired ? "auth-expired" : "auth-invalid",
          });
        if (expired) Sevago.Scan.audit(state, "auth-expired", {});
        resetWorkerContext();
        state.authSession = null;
        workerLoginMode = "login";
        if (expired)
          authStatus = {
            state: "error",
            message: authMessages["auth-expired"],
          };
        save();
      }
      return "auth";
    }
    if (state.auth.authenticated && !st.worker) {
      resetWorkerContext();
      workerLoginMode = "switch";
      save();
    }
    if (!state.auth.authenticated) return "worker";
    return state.auth.locked ? "locked" : "app";
  }
  // Demo only: station accounts and the workers of each station.
  const demoStations = () =>
    deviceInfo().demo && state.settings.demoMode !== false
      ? Mock.accounts.filter((a) => a.station)
      : [];
  const demoStation = () =>
    demoStations().find((a) => a.station === deviceInfo().wc);
  function demoPick() {
    if (!demoStations().length || state.auth.locked) return "";
    const item = (action, value, title, sub) =>
      `<button type="button" data-action="${action}" data-value="${esc(value)}"><strong>${esc(title)}</strong><small>${esc(sub)}</small></button>`;
    if (!state.authSession)
      return `<div class="demo-pick"><p>Demo · Chọn trạm</p>${demoStations()
        .map((a) => item("demo-station", a.account, a.label, a.account))
        .join("")}</div>`;
    const here = demoStation();
    return `<div class="demo-pick"><p>Demo · ${esc(here?.label || deviceInfo().wc || "")} · Chọn nhân viên</p>${(here?.quick || [])
      .map((id) => Mock.workers.find((w) => w.id === id))
      .map((w) =>
        item("demo-worker", w.id, w.name, w.id + (w.role === "leader" ? " · Tổ trưởng" : "")),
      )
      .join("")}<button type="button" class="demo-back" data-action="demo-station-change">Đổi trạm khác</button></div>`;
  }
  // The account decides the station (demo provisioning of the same kiosk).
  function assignStation(wc) {
    state.settings.device = {
      ...Mock.stations[wc],
      deviceId: Mock.device.deviceId,
    };
    delete state.settings.deviceWc;
    delete state.settings.deviceSeat;
    state.settings.model = Mock.stations[wc].machine
      ? "HUMAN_MACHINE"
      : "HUMAN_ONLY";
    Sevago.Scan.audit(state, "station-change", { wc });
  }
  function brandPanel() {
    const d = deviceInfo(),
      machine = stationMachine() ? " · " + stationMachine() : " · Chỉ người";
    return `<aside class="login-brand" aria-label="Trạm làm việc"><div class="login-logo">SEVAGO</div><svg class="login-factory" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 40V10h6v14l8-6v6l8-6v22H8Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M15 33h2m6 0h2m6 0h2" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg><h2>Thực thi sản xuất</h2><p class="login-sub">Worker Execution System</p><hr><p class="login-station">${esc(d.site)} · ${esc(d.line)}${d.wc ? " · " + esc(d.wc) : ""}</p><p class="login-seat">${d.seat ? "Seat " + esc(d.seat) : esc(d.wc || "—")}${esc(machine)}</p>${demoPick()}</aside>`;
  }
  // Screen 01 · Authentication Login (account + password, Bước 1 / 2).
  function systemLoginView() {
    const st = authStatus.state,
      d = deviceInfo();
    const label =
      st === "loading"
        ? '<span class="login-spinner" aria-hidden="true"></span>Đang xác thực…'
        : st === "success"
          ? "✓ Đăng nhập thành công"
          : "Đăng nhập";
    const kb = (id) =>
      `<button type="button" class="auth-icon" data-action="auth-keyboard" data-target="${id}" aria-label="Mở bàn phím ảo">${icon("keyboard")}</button>`;
    const demoHint =
      d.demo && state.settings.demoMode !== false
        ? '<p class="login-demo">Chạm một trạm ở bên trái, hoặc nhập tài khoản trạm. Mật khẩu: 123456</p>'
        : "";
    return `<main class="login-screen auth-screen">${brandPanel()}<section class="login-form-panel"><form data-form="system-login" novalidate class="login-form auth-form"><p class="login-step">Bước 1 / 2</p><h1>Đăng nhập hệ thống</h1><p class="login-desc">Xác thực tài khoản để truy cập thực thi sản xuất.</p><div class="auth-field${st === "error" ? " has-error" : ""}"><label for="auth-account"><span>Tài khoản</span><input id="auth-account" name="account" type="text" autocomplete="username" autocapitalize="off" spellcheck="false" data-keyboard="account" data-enter="next" data-next="auth-password" maxlength="64" placeholder="Nhập tài khoản" value="${esc(authAccount)}" aria-describedby="auth-error"></label>${kb("auth-account")}</div><div class="auth-field${st === "error" ? " has-error" : ""}"><label for="auth-password"><span>Mật khẩu</span><input id="auth-password" name="password" type="${authShowPassword ? "text" : "password"}" autocomplete="current-password" autocapitalize="off" spellcheck="false" data-keyboard="password" data-enter="submit" maxlength="128" placeholder="Nhập mật khẩu" aria-describedby="auth-error"></label><button type="button" class="auth-icon" data-action="auth-toggle-password" aria-pressed="${authShowPassword}" aria-label="${authShowPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}">${icon(authShowPassword ? "eyeOff" : "eye")}</button>${kb("auth-password")}</div><p class="page-error login-error" id="auth-error" role="alert"${authStatus.message ? "" : " hidden"}>${esc(authStatus.message)}</p><button type="submit" class="btn primary login-submit" data-state="${st}" disabled aria-busy="${st === "loading"}">${label}</button>${demoHint}</form></section></main>`;
  }
  // Update the Authentication form in place (keeps the password in the DOM
  // only; nothing is re-rendered or stored).
  function syncSystemLogin() {
    const acc = $("#auth-account"),
      pw = $("#auth-password"),
      b = $(".auth-form .login-submit");
    if (!acc || !pw || !b) return;
    b.disabled =
      !acc.value.trim() ||
      !pw.value ||
      ["loading", "success"].includes(authStatus.state);
    b.dataset.state = authStatus.state;
    b.setAttribute("aria-busy", authStatus.state === "loading");
    b.innerHTML =
      authStatus.state === "loading"
        ? '<span class="login-spinner" aria-hidden="true"></span>Đang xác thực…'
        : authStatus.state === "success"
          ? "✓ Đăng nhập thành công"
          : "Đăng nhập";
    const err = $("#auth-error");
    err.textContent = authStatus.message;
    err.hidden = !authStatus.message;
    // Inline error changes the form height: keep it above the keyboard.
    fitAuthForm();
    document
      .querySelectorAll(".auth-field")
      .forEach((f) =>
        f.classList.toggle("has-error", authStatus.state === "error"),
      );
  }
  /* Authentication login + bottom-docked virtual keyboard. The layout never
     resizes; the form is translated only when the keyboard would cover the
     fields / inline error / "Đăng nhập", by the measured amount:
       - whole form fits above the keyboard → centred in that area;
       - otherwise → moved just enough for "Đăng nhập" to clear the keyboard,
         never pushing the first field above the top edge.
     The shift does not depend on the focused field, so moving between
     Tài khoản and Mật khẩu never jumps. Closing restores the position. */
  function fitAuthForm() {
    const form = document.querySelector(".auth-screen .login-form");
    if (!form) return;
    const kb = document.getElementById("virtual-keyboard"),
      open =
        kb &&
        !kb.hidden &&
        !kb.classList.contains("is-closing") &&
        kb.offsetHeight;
    let shift = 0;
    if (open) {
      const gap = 12,
        // Docked at bottom 0: use offsetHeight (not the animated rect).
        avail = window.innerHeight - kb.offsetHeight,
        // Natural (untransformed) positions: offsetTop ignores transforms,
        // and offsets inside the form are unaffected by its own transform.
        fr = form.getBoundingClientRect(),
        base =
          form.offsetTop +
          (form.offsetParent?.getBoundingClientRect().top || 0),
        nat = (el) => {
          const r = el.getBoundingClientRect();
          return {
            top: base + r.top - fr.top,
            bottom: base + r.bottom - fr.top,
          };
        },
        f = nat(form),
        first = nat(form.querySelector(".auth-field") || form),
        bottom = Math.max(
          ...[form.querySelector(".login-submit"), $("#auth-error")]
            .filter((e) => e && !e.hidden && e.offsetHeight)
            .map((e) => nat(e).bottom),
        );
      if (bottom + gap > avail) {
        const h = f.bottom - f.top;
        shift =
          h + 2 * gap <= avail ? (avail - h) / 2 - f.top : avail - gap - bottom;
        if (first.top + shift < gap) shift = gap - first.top;
        shift = Math.round(shift);
      }
    }
    // A re-rendered form takes its position at once (no slide from 0).
    const fresh = form.dataset.shift === undefined;
    if (fresh) form.style.transition = "none";
    form.dataset.shift = shift;
    form.style.transform = shift ? `translateY(${shift}px)` : "";
    if (fresh) {
      void form.offsetHeight;
      form.style.transition = "";
    }
  }
  document.addEventListener("keyboard:layout", fitAuthForm);
  window.addEventListener("resize", fitAuthForm);
  async function systemLogin() {
    if (authBusy || authStatus.state === "loading") return; // anti double tap
    const acc = $("#auth-account"),
      pw = $("#auth-password");
    const account = acc.value.trim();
    authAccount = account;
    // Enter in the account field moves on to the password (no error yet).
    if (account && !pw.value) {
      pw.focus();
      return;
    }
    if (!account) {
      authStatus = { state: "error", message: authMessages.empty };
      syncSystemLogin();
      acc.focus();
      return;
    }
    authBusy = true;
    authStatus = { state: "loading", message: "" };
    syncSystemLogin();
    try {
      // The password is read from the field and passed straight through;
      // it is never kept in state, logs or storage.
      const session = await Services.auth.systemLogin(account, pw.value, state);
      state.authSession = session;
      if (session.station && session.station !== deviceInfo().wc)
        assignStation(session.station);
      Sevago.Scan.audit(state, "auth-login", {});
      pw.value = "";
      authStatus = { state: "success", message: "" };
      syncSystemLogin();
      await new Promise((r) => setTimeout(r, 150));
      authStatus = { state: "idle", message: "" };
      resetWorkerContext();
      workerLoginMode = "login";
      save();
      render();
    } catch (e) {
      Sevago.Scan.audit(state, "auth-login-failed", {
        account,
        reason: e.code || "system",
      });
      save();
      if (e.code === "credentials" && $("#auth-password"))
        $("#auth-password").value = "";
      authStatus = {
        state: "error",
        message:
          authMessages[e.code] || "Lỗi hệ thống. Thử lại hoặc báo quản lý ca.",
      };
      syncSystemLogin();
    } finally {
      authBusy = false;
    }
  }
  const friendly = (e) =>
    loginMessages[e?.code] || "Lỗi hệ thống. Thử lại hoặc báo quản lý ca.";
  // Screen 02 · Worker Login (LOGIN / SWITCH share one UI) and the lock
  // screen (UNLOCK). Same layout, brand panel and numeric keypad.
  function authView() {
    const d = deviceInfo(),
      locked = state.auth.locked,
      st = loginStatus.state,
      ready = codeValid(loginCode) && isKiosk(),
      rule = codeRule();
    const buttonLabel =
      st === "loading"
        ? '<span class="login-spinner" aria-hidden="true"></span>Đang kiểm tra…'
        : st === "success"
          ? "✓ Đăng nhập thành công"
          : locked
            ? "Mở khóa"
            : "Đăng nhập";
    const demoHint =
      // Demo codes only on the first login, never after a switch (they could
      // reveal who used the screen before).
      d.demo &&
      state.settings.demoMode !== false &&
      !locked &&
      workerLoginMode === "login"
        ? `<p class="login-demo">Mã nhân viên demo: ${(demoStation()?.quick || []).join(" · ")}</p>`
        : "";
    // Minimal system line: authenticated status + system logout (no card).
    const system = locked
      ? `<p class="login-system">${btn(icon("switchUser") + "Đổi nhân viên", "switch", "login-link")}</p>`
      : `<p class="login-system"><span>${icon("check")}Đã xác thực hệ thống</span></p>`;
    // System actions live in a compact account icon (top right, outside the
    // form). Only on Worker Login with a valid Authentication Session.
    const account = !locked && state.authSession ? systemAccountMenu() : "";
    const form = `<section class="login-form-panel"><form data-form="${locked ? "unlock" : "login"}" data-mode="${locked ? "unlock" : workerLoginMode}" novalidate class="login-form">${!locked && workerLoginMode === "login" ? '<p class="login-step">Bước 2 / 2</p>' : ""}<h1>${locked ? "Màn hình đã khóa" : "Đăng nhập nhân viên"}</h1><p class="login-desc">${locked ? `Nhập lại mã nhân viên của ${esc(worker().name)} để mở khóa. Bag và Timer được giữ nguyên.` : "Nhập mã nhân viên để bắt đầu làm việc."}</p><label class="login-field${st === "error" ? " has-error" : ""}" for="employee-code"><span>Mã nhân viên</span><input id="employee-code" name="employee" type="text" inputmode="none" data-keyboard="off" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="${rule.maxLength}" placeholder="Nhập mã nhân viên" value="${esc(loginCode)}" aria-describedby="login-error" aria-invalid="${st === "error"}"></label><p class="page-error login-error" id="login-error" role="alert"${loginStatus.message ? "" : " hidden"}>${esc(loginStatus.message)}</p>${!isKiosk() ? `<p class="login-error" role="alert">${esc(loginMessages.kiosk)}</p>` : ""}${Sevago.Keypad.render("employee-code", { label: "Bàn phím số nhập mã nhân viên" })}<button type="submit" class="btn primary login-submit" data-state="${st}" ${ready && st !== "loading" && st !== "success" ? "" : "disabled"} aria-busy="${st === "loading"}">${buttonLabel}</button>${system}${demoHint}${locked && !online() ? btn("Khôi phục MES mẫu", "auth-reconnect") : ""}</form></section>`;
    return `<main class="login-screen">${brandPanel()}${form}${account}</main>`;
  }
  // Update the login form in place (no full re-render → no layout shift).
  /* SystemAccountMenu: round account icon + popover with one action
     (Đăng xuất hệ thống). Shared by Worker Login (top-right) and the Global
     Header (Bag List / Bag Detail). Only one exists on screen at a time. */
  const systemAccountMenu = (variant = "login") =>
    `<div class="sys-account sys-account--${variant}"><button type="button" class="sys-account-btn" data-action="sys-menu" aria-haspopup="menu" aria-expanded="false" aria-controls="sys-menu" aria-label="Tài khoản hệ thống">${icon("circleUser")}</button><div class="sys-menu" id="sys-menu" role="menu" aria-label="Tài khoản hệ thống" hidden><button type="button" role="menuitem" data-action="display-settings">${icon("settings")}<span>Cỡ chữ</span></button><button type="button" role="menuitem" data-action="system-logout">${icon("logout")}<span>Đăng xuất hệ thống</span></button></div></div>`;
  /* Worker information = the switch button (one clickable component):
     tap → end the Worker Session → Worker Login. No dropdown. */
  // Line 2 = bậc nghề from the worker profile. No grade in the profile → name only;
  // the employee code is never shown here.
  const skillGrade = (w = worker()) =>
    Number.isFinite(w?.skillGrade)
      ? `Bậc nghề ${w.skillGrade}${Number.isFinite(w.skillGradeMax) ? "/" + w.skillGradeMax : ""}`
      : "";
  const workerSwitch = () =>
    `<button type="button" class="profile worker-switch" data-action="switch" aria-label="Đổi người · ${esc(worker().name)}${skillGrade() ? " · " + skillGrade() : ""}"><span class="worker-switch-copy"><strong>${esc(worker().name)}</strong>${skillGrade() ? `<small>${skillGrade()}</small>` : ""}</span>${icon("swap")}</button><span class="header-divider" aria-hidden="true"></span>${systemAccountMenu("header")}`;
  // System account popover (Worker Login). Toggled in place: no re-render,
  // so the typed employee code and the form position never change.
  function sysMenu(open, focusButton = false) {
    const b = $(".sys-account-btn"),
      m = $("#sys-menu");
    if (!b || !m) return;
    b.setAttribute("aria-expanded", String(open));
    m.hidden = !open;
    if (open) m.querySelector("[role=menuitem]")?.focus();
    else if (focusButton) b.focus();
  }
  document.addEventListener("pointerdown", (e) => {
    if ($("#sys-menu:not([hidden])") && !e.target.closest(".sys-account"))
      sysMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("#sys-menu:not([hidden])")) {
      e.preventDefault();
      e.stopPropagation();
      sysMenu(false, true);
    }
  });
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
    return Sevago.TaskList.render(filtered(), { state, esc, icon,
      format: Sevago.Format, operation: b => Core.operation(state,b),
      runTime, setupTime, time, duration: Sevago.Execution.duration,
      needsSetup: b => Sevago.Execution.needsSetup(b,state), statusLabel });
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
    const requests =
      activeRequests().length +
      Ex.mine(state).filter((t) => !["done", "cancelled"].includes(t.status)).length;
    return `<main class="today list-page"><h1 class="sr-only">Danh sách Bag</h1><div class="list-toolbar"><div class="filters" role="tablist" aria-label="Trạng thái Bag">${tabs.map(tab).join("")}</div><div class="list-tools">${Ex.canManage(state) ? btn(icon("return") + "Đổi trả", "ex-manage", "requests-button", 'aria-label="Quản lý đổi trả"') : ""}${btn(icon("clipboard") + '<span class="label-long">Yêu cầu của tôi</span><span class="label-short" aria-hidden="true">Yêu cầu</span><span class="tab-count">' + requests + "</span>", "requests", "requests-button", `aria-label="Yêu cầu của tôi · ${requests} đang mở"`)}</div></div><p class="page-error" role="alert" hidden></p><div class="table-wrap task-scroll${listLoading ? " is-refreshing" : ""}" aria-busy="${listLoading}">${listError ? `<div class="empty" role="alert"><p>${esc(listError)}</p>${btn("Thử lại", "refresh", "primary")}</div>` : `<ul id="bag-rows" class="task-list" aria-label="Danh sách Bag">${rowsHtml()}</ul>`}</div></main>`;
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
      cfg: Sevago.Config.resolve(state, b),
    };
  }
  function executionView() {
    return bag() ? Sevago.Execution.page(executionContext()) : listView();
  }
  function supportingView() {
    if (view === "exchange") {
      if (Ex.canManage(state)) return exchangePage();
      view = "list";
      return listView();
    }
    const title = {
      requests: "Yêu cầu của tôi",
      history: "Lịch sử sản xuất",
      productivity: "Năng suất cá nhân",
      devices: "Quản lý thiết bị",
    }[view];
    let content = "";
    if (view === "requests") {
      // SER / CER tickets of this worker, newest first with the other requests.
      const rows = [...ownRequests(), ...Ex.mine(state)].sort((a, b) => b.at - a.at);
      content = rows.length
        ? rows
            .map(
              (r) =>
                r.requestId ? ExView.requestCard(r, esc) : `<button class="request-card" data-action="request-detail" data-id="${r.id}"><span><strong>${r.id} · ${esc(r.title)}</strong><small>Bag ${r.bagId} · ${time(r.at)}</small></span><span class="badge ${r.status === "done" ? "success" : r.status === "rejected" ? "error" : "warning"}">${requestStatus[r.status]}</span></button>`,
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
    return `<main class="support-page${view === "requests" ? " requests-page" : ""}">${pageHeader(title, true)}<p class="page-error" role="alert" hidden></p><section class="support-body">${content}</section></main>`;
  }
  function render() {
    Keyboard.close();
    const screen = gate();
    const ready = screen === "app" && state.auth.workspaceConfirmed;
    Sevago.Display.sync(state.auth.authenticated ? worker().id : null);
    app.classList.toggle("is-execution", Boolean(ready && view === "work"));
    app.classList.toggle("is-list", Boolean(ready && view === "list"));
    document.body.dataset.motion =
      state.settings.motion === false ? "off" : "on";
    app.classList.toggle(
      "compact-shell",
      Boolean(ready && ["list", "work", "requests", "exchange"].includes(view)),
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
      : screen === "auth"
        ? systemLoginView()
        : authView();
    Sevago.ProductImages.mount(app);
    if (screen === "auth") syncSystemLogin();
    if (ready && view === "list") {
      $(".table-wrap").scrollTop = state.ui.scroll || 0;
    }
    Sevago.Motion.sync(app, {
      screen: ready ? "app" : screen,
      view,
      filter,
      bagId: selectedId,
      state: bag()?.state,
      states: Object.fromEntries(state.bags.map((b) => [b.id, b.state])),
    });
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
    const t = Sevago.BatchIn.totals(state, {
      rows: scanCtx.items.map((bagId) => ({ bagId })),
    });
    return {
      count: t.count,
      qty: Sevago.Format.text(t.qty),
      weight: Sevago.Format.weight(t.weight),
    };
  }

  function renderScanModal(open = false) {
    if (!scanCtx) return;
    const c = scanCtx,
      scannerOk = state.devices.scanner === "connected",
      receive = c.purpose === "receive",
      expected = c.expectedId && bag(c.expectedId);
    // Smart Scan: no scan-mode choice (the Bag state decides).
    const modeSwitch = false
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
      : `<p class="scan-expected">Quét mã Bag · Bag mới → tiếp nhận IN · Bag đã IN → mở thực thi</p>`;
    const err = `<p class="scan-error" role="alert"${c.error ? "" : " hidden"}>${esc(c.error)}</p>`;
    const list =
      c.mode === "batch"
        ? (() => {
            const t = scanItemsTotals();
            return `<div class="scan-batch"><p class="scan-batch-sum"><strong>${t.count}</strong> Bag · SL <strong>${t.qty}</strong> chiếc · TL trước IN <strong>${t.weight}</strong></p><ul class="scan-batch-list">${
              c.items
                .map((id) => {
                  const b = bag(id);
                  return `<li><span><strong>${esc(id)}</strong><small>${esc(b.item)} · ${esc(Sevago.Format.qty(b.qty, b.qtyUnit))} · ${esc(Sevago.Format.weight(b.previousWeight, Core.operation(state, b).weightUnit, Core.operation(state, b).weightPrecision))}</small></span>${btn(icon("close"), "scan-remove", "icon", `data-id="${esc(id)}" aria-label="Bỏ Bag ${esc(id)} khỏi danh sách"`)}</li>`;
                })
                .join("") ||
              '<li class="scan-batch-empty">Chưa có Bag. Quét lần lượt từng Bag.</li>'
            }</ul></div>`;
          })()
        : "";
    const manual = can("manualScan")
      ? c.manual
        ? `<div class="scan-manual"><p class="sub">Chỉ dùng khi Scanner lỗi. Nhập tay được ghi Audit Log, không thay cho quét khi Scanner hoạt động.</p><div class="fields">${field("Mã Bag", "manualCode", "", "text", 'data-keyboard="code" maxlength="64" autocomplete="off"')}${field("Lý do nhập tay *", "manualReason", "", "text", 'data-keyboard="text" maxlength="120"')}</div>${btn("Xác nhận mã nhập tay", "scan-manual-confirm")}</div>`
        : btn("Nhập mã dự phòng", "scan-manual", "scan-manual-toggle")
      : "";
    const body = `${modeSwitch}${target}${art}${status}${err}${list}${manual}`;
    const foot =
      btn(
        receive ? "Danh sách chờ nhận" : "Hủy",
        receive ? "scan-open-list" : "scan-cancel",
      ) +
      (receive ? btn("Hủy", "scan-cancel") : "") +
      (c.mode === "batch"
        ? `<button type="button" class="btn primary" data-action="scan-batch-in" ${c.items.length ? "" : "disabled"}>Nhận IN · ${c.items.length} Bag</button>`
        : "");
    const title = `Quét mã Bag<small class="dialog-sub">${receive ? "Nhận thêm Bag · Bag đang làm giữ nguyên" : "Xác thực Bag vật lý trước khi tác nghiệp"}</small>`;
    if (open || !dialog.open || dialog.dataset.drawer !== "scan") {
      showDialog(title, body, foot, "", false, selectedId);
      dialog.classList.add("scan-modal");
      dialog.dataset.drawer = "scan";
      dialog.toggleAttribute("data-demo", demoMode());
    } else {
      dialog.querySelector(".dialog-body").innerHTML =
        body + '<p class="form-error" role="alert"></p>';
      dialog.querySelector(".dialog-foot").innerHTML = foot;
    }
    dialog.dataset.mode = c.mode;
    syncScannerDemo({ expectedId: c.expectedId });
    // Keep focus off inputs so the HID scanner is captured by the adapter.
    dialog
      .querySelector(".dialog-head [data-action=close]")
      ?.focus({ preventScroll: true });
  }
  function syncScannerDemo({ expectedId = null, rows = [], hidden = false } = {}) {
    const total = assigned().filter(b => b.state === "in").length;
    const content = `<p>Bag chờ nhận · ${total}</p>${demoScanPanel({ expectedId, head: false, rows })}${demoScanAllButton({ expectedId, rows })}`;
    Sevago.ScannerDemoLayout.sync(dialog, { enabled: demoMode() && !hidden,
      content, onCancel: () => dismiss.request("escape"), bindSurface: dismiss.bindSurface });
  }
  // Demo-only scan codes for the trap cases (never Production data).
  /* ---------------- Scanner simulation (Demo Mode only) ----------------
     Every button is one physical scan: it goes through scan() → the same
     Smart Scan handler as a HID scanner (validation, duplicates, routing).
     Codes come from the current Mock Data: the logged-in worker's Bags that
     are "Đã điều phối – Chưa IN" in this station. Hidden outside Demo Mode. */
  const DEMO_SCAN_MAX = 10;
  const demoMode = () =>
    state.settings.demoMode !== false && Core.station(state).demo !== false;
  const demoWaiting = () =>
    assigned()
      .filter((b) => b.state === "in")
      .slice(0, DEMO_SCAN_MAX);
  const demoScannedIds = () =>
    batchIn && dialog.open && dialog.dataset.drawer === "batch-in"
      ? batchIn.rows.filter((r) => r.status !== "done").map((r) => r.bagId)
      : [];
  let demoScanning = false;
  function demoScanAllButton({ expectedId = null, rows = [] } = {}) {
    if (!demoMode() || expectedId) return "";
    const scanned = new Set(rows),
      waiting = demoWaiting(),
      rest = waiting.filter((b) => !scanned.has(b.id));
    if (!waiting.length) return "";
    return `<button type="button" class="btn demo-scan-all" data-action="scan-demo-all" ${rest.length && !demoScanning ? "" : "disabled"}>${icon("scan")}${demoScanning ? "Đang quét…" : `Quét tất cả Bag mẫu (${rest.length})`}</button>`;
  }
  // `head: false` inside the Receiving Interface (the scan-all button sits on
  // its scan strip to keep the Bag list visible at 1024×600).
  function demoScanPanel({ expectedId = null, head = true, rows = [] } = {}) {
    if (!demoMode()) return "";
    const scanned = new Set(rows),
      waiting = demoWaiting(),
      rest = waiting.filter((b) => !scanned.has(b.id)),
      total = assigned().filter((b) => b.state === "in").length,
      mine = (b) => b.ownerId === worker().id,
      other = state.bags.find((b) => !mine(b) && b.wc === worker().wc),
      wrongWc = state.bags.find((b) => mine(b) && b.wc !== worker().wc),
      received = assigned().find((b) => b.state === "ready"),
      dup = [...scanned][0];
    const bagBtn = (b) => {
      const on = scanned.has(b.id);
      return `<button type="button" class="btn demo-bag" data-action="scan-demo" data-code="${esc(b.id)}" aria-pressed="${on}" title="${esc(b.id)}${on ? " · Đã quét" : ""}">${icon(on ? "check" : "barcode")}<span><b>${esc(b.id)}</b><small>${on ? "Đã quét" : "Chờ nhận"}</small></span></button>`;
    };
    const cases = [
      ...((expectedId || rest[0]?.id) ? [[expectedId || rest[0].id, "Quét đúng Bag"]] : []),
      ...(dup ? [[dup, "Quét trùng Bag"]] : []),
      ...(received ? [[received.id, "Quét lại Bag đã IN"]] : []),
      ...(other ? [[other.id, "Bag công nhân khác"]] : []),
      ...(wrongWc ? [[wrongWc.id, "Bag sai công đoạn"]] : []),
      ["381799999", "Mã không tồn tại"],
    ];
    const label = `Mô phỏng Scanner (Demo) · ${waiting.length}${total > waiting.length ? `/${total}` : ""} Bag chờ nhận`;
    return `<div class="scan-demo demo-scan">${head ? `<div class="demo-scan-head"><span>${label}</span>${demoScanAllButton({ expectedId })}</div>` : ""}${waiting.length ? `<div class="demo-scan-grid" aria-label="${esc(label)}">${waiting.map(bagBtn).join("")}</div>` : '<p class="demo-scan-empty">Không còn Bag chờ nhận trong Mock Data.</p>'}<div class="demo-scan-cases">${head ? "" : '<span class="demo-scan-tag">Demo</span>'}${cases
      .map(([code, label]) =>
        btn(esc(label), "scan-demo", "", `data-code="${esc(code)}"`),
      )
      .join("")}</div></div>`;
  }
  // "Quét tất cả Bag mẫu": one simulated scan after another through scan()
  // (no shortcut to the IN API, every scan validated).
  async function demoScanAll() {
    if (demoScanning || !demoMode()) return;
    const scanned = new Set(demoScannedIds()),
      codes = demoWaiting()
        .map((b) => b.id)
        .filter((id) => !scanned.has(id));
    demoScanning = true;
    try {
      for (const code of codes) {
        if (!dialog.open || batchBusy) break;
        scan(code);
        await new Promise((r) => setTimeout(r, 160));
      }
    } finally {
      demoScanning = false;
      if (batchIn && dialog.open && dialog.dataset.drawer === "batch-in")
        renderReceive();
      else if (scanCtx && dialog.open && dialog.dataset.drawer === "scan")
        renderScanModal();
    }
  }
  // Single entry point for every scan while the scan modal is open: the same
  // Smart Scan (a tapped row keeps its "expected Bag" check).
  function handleModalScan(code, method = "scan") {
    smartScan(code, method, { expectedId: scanCtx?.expectedId || null });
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
    // Receiving Interface open: keep scanning (new Bag → add; IN'd → blocked).
    if (batchIn && dialog.open && dialog.dataset.drawer === "batch-in") {
      if (batchBusy || batchIn.reject) {
        toast(`Đang xác nhận / từ chối IN · đã bỏ qua mã ${code}.`);
        return;
      }
      smartScan(code, "scan");
      return;
    }
    // Scanning while the waiting list is open = Smart Scan of that Bag.
    if (drawerState?.kind === "incoming-list") {
      closeDialog();
      smartScan(code, "scan");
      return;
    }
    // OUT modal with MC supervisor: the scan is the supervisor code.
    if (dialog.open && dialog.dataset.drawer === "handoff") {
      if (dialog.querySelector("[name=mcSupervisor]")) setSupervisor(code);
      else toast(`Đang mở form · đã bỏ qua mã ${code}.`);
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
    smartScan(code, "scan");
  }
  /* ---------------- Unified Smart Scan ----------------
     One scanner, no scan mode: the Bag state decides what a verified scan does.
       Bag chưa IN (state "in")   → Receiving Interface (add to the IN list)
       Bag đã IN (ready / setup / on / pause / pending / off / out)
                                  → its Execution Detail, actions by state
     Never transitions a Bag; IN only happens on "Xác nhận IN". */
  const smartKind = (b) => (b.state === "in" ? "receive" : "open");
  function smartScan(code, method = "scan", { expectedId = null } = {}) {
    const res = Sevago.Scan.validate(state, code, { expectedId });
    const receiving =
      batchIn && dialog.open && dialog.dataset.drawer === "batch-in";
    const reject = (message, kind) => {
      Sevago.Scan.audit(state, "scan-rejected", { code, kind, method });
      save();
      if (receiving) return receiveNotice(message);
      if (scanCtx && dialog.open && dialog.dataset.drawer === "scan") {
        scanCtx.error = message;
        scanCtx.last = code;
        return renderScanModal();
      }
      error(message);
    };
    if (!res.ok) return reject(res.error, res.kind);
    const b = res.bag;
    // A tapped row (expected Bag) is an explicit "open this Bag": the scan
    // only verifies it. A free scan is routed by the Bag state.
    // A Bag picked in the waiting list (Nhận thêm Bag) is received.
    const receivePick = scanCtx?.purpose === "receive";
    if ((!expectedId || receivePick) && smartKind(b) === "receive") {
      if (receiving && batchIn.rows.some((r) => r.bagId === b.id))
        return reject(
          `Bag ${b.id} đã có trong danh sách tiếp nhận (quét trùng).`,
          "duplicate",
        );
      try {
        Core.assertReceive(state, b);
      } catch (e) {
        return reject(e.message, "receive");
      }
      try {
        beginReceivingSession();
      } catch (e) {
        return reject(e.message, "receive-config");
      }
      Sevago.Scan.mark(state, b, method);
      Sevago.Scan.audit(state, "scan-verified", {
        code,
        method,
        mode: "smart",
        route: "receive",
      });
      save();
      if (receiving) {
        batchIn.rows.push({ bagId: b.id, status: "pending", error: "" });
        batchIn.notice = "";
        batchIn.justAdded = true;
        renderReceive();
        return;
      }
      scanCtx = null;
      if (dialog.open) closeDialog();
      openReceive([b.id]);
      return;
    }
    // Bag đã IN → Execution Detail. An open receiving list must be finished
    // (Xác nhận IN) or cancelled first.
    const pending = receiving
      ? batchIn.rows.filter((r) => r.status !== "done").length
      : 0;
    if (pending)
      return reject(
        `Bag ${b.id} đã IN. Hoàn tất hoặc hủy danh sách tiếp nhận (${pending} Bag) trước khi mở Bag này.`,
        "receiving-open",
      );
    Sevago.Scan.mark(state, b, method);
    Sevago.Scan.audit(state, "scan-verified", {
      code,
      method,
      mode: "smart",
      route: "open",
    });
    save();
    if (receiving) batchIn = null;
    scanCtx = null;
    if (dialog.open) closeDialog();
    setQuery(b.id);
    const input = $("#bag-search");
    if (input) input.value = b.id;
    openBag(b.id, true);
  }
  // Inline message inside the Receiving Interface (scan errors).
  function receiveNotice(message) {
    if (!batchIn) return error(message);
    batchIn.notice = message;
    renderReceive();
  }
  // Leaving an active Bag to receive another one (Quick Receive): remember it
  // so the interruption is recorded; never touches the active Bag or timer.
  function beginReceivingSession() {
    const act = bag(state.activeExecutionBagId);
    if (
      act?.state === "on" &&
      Core.operation(state, act).receiving?.interruption === "pause-first"
    )
      throw Error(
        "Cấu hình công đoạn yêu cầu PAUSE Bag đang làm trước khi nhận Bag khác.",
      );
    if (!receivingSession && act)
      receivingSession = {
        startedAt: Date.now(),
        activeBagId: act.id,
        activeState: act.state,
      };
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
          return `<article class="incoming-bag"><div><strong>Bag ${esc(b.id)}</strong><p>${esc(b.item)}</p><small>${esc(Core.operation(state, b).name)} · ${esc(Sevago.Format.qty(b.qty, b.qtyUnit))} · ${esc(Sevago.Format.weight(b.previousWeight, p.unit, p.precision))}${b.dataOrigin === "synthetic" ? " · Synthetic Demo Data" : ""}</small></div>${b.blockingRequest ? btn("Xem yêu cầu", "request-detail", "", `data-id="${b.blockingRequest}"`) : btn(icon("barcode") + "Quét để nhận", "incoming-select", "", `data-id="${b.id}"`)}</article>`;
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
  /* Direct ON (14/12/2026): one tap on "Bắt đầu · ON" sends the transaction —
     no confirmation modal. Every business rule is checked before sending
     (Bag received, permission, Work Center, active-Bag conflict, machine /
     device, SETUP) and again by the backend; the button shows a loading state
     and stays disabled so a double tap never sends a duplicate. */
  let starting = false;
  async function startDirect(b, el) {
    if (starting || busy) return;
    if (b.state !== "ready") throw Error("Cần nhận Bag trước khi ON.");
    const setup = !!(b.requiresSetup || state.settings.setup);
    const check = () => {
      Core.assertBag(state, b, "execute");
      if (b.state !== "ready") throw Error("Bag chưa sẵn sàng ON.");
      if (!setup) Core.assertMachine(state, b);
    };
    check(); // fail fast: no loading, no transaction when a rule blocks ON
    const label = el?.innerHTML;
    starting = true;
    if (el) {
      el.disabled = true;
      el.setAttribute("aria-busy", "true");
      el.dataset.loading = "true"; // shared action-bar spinner (execution.css)
      el.innerHTML = setup ? "Đang bắt đầu SETUP…" : "Đang bắt đầu…";
    }
    app.querySelector(".page-error")?.setAttribute("hidden", "");
    try {
      const ok = await commit(
        () => {
          // Timer starts at the moment MES acknowledged the transaction.
          const at = Date.now();
          if (setup) {
            b.setupSince = at;
            transition(b, "setup", "Bắt đầu SETUP");
          } else {
            Core.assertMachine(state, b);
            b.startedAt = at;
            b.runSince = at;
            b.runStation = station();
            transition(b, "on", "Bắt đầu gia công · ON");
          }
        },
        null, // no success popup / toast: the screen itself switches to ON
        { guard: check, key: `start:${b.id}:${state.revision}` },
      );
      // Failure: state and timer were restored by commit(); bring the button back.
      if (!ok && el?.isConnected) {
        el.disabled = false;
        el.removeAttribute("aria-busy");
        delete el.dataset.loading;
        el.innerHTML = label;
      }
    } finally {
      starting = false;
    }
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
    const F = Sevago.Format,
      weighed = F.isWeightUnit(m.unit);
    $("#material-meta").textContent =
      `${F.unitLabel(m.unit)} · ${m.purity} · ${m.color}`;
    const n = dialog.querySelector("[name=amount]");
    if (n) {
      n.step = weighed ? F.WEIGHT_STEP : "1";
      n.min = weighed ? F.WEIGHT_STEP : "1";
      n.dataset.unit = F.unitLabel(m.unit);
      n.type = weighed ? "text" : "number";
      if (weighed) {
        n.dataset.precision = F.WEIGHT_PRECISION;
        n.dataset.keyboard = "decimal";
      } else {
        delete n.dataset.precision;
        delete n.dataset.keyboard;
      }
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
  /* ---------------- Shared receiving / OFF dialogs ---------------- */
  let batchIn = null,
    batchBusy = false,
    offBagId = null;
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
  function renderReceive(open = false) {
    if (!batchIn) return closeDialog();
    const res = Sevago.BatchIn.evaluate(state, batchIn),
      pending = res.filter((x) => !x.done),
      ready = pending.length && pending.every((x) => x.ok),
      single = batchIn.rows.length === 1;
    // Bags in this receiving list (not yet IN) = "Đã quét" in the demo grid.
    const inList = batchIn.rows
      .filter((r) => r.status !== "done")
      .map((r) => r.bagId);
    const body = Sevago.BatchIn.render({
      s: state,
      batch: batchIn,
      esc,
      btn,
      icon,
      time,
      demo: "",
      demoAction: "",
    });
    const row0 = single && bag(batchIn.rows[0].bagId),
      inCfg = row0 && Sevago.Config.inConfig(state, row0),
      rj = single && batchIn.reject,
      rjReason = rj && inCfg.reasons.find((x) => x.code === rj.code),
      rjReady = rjReason && (!rjReason.noteRequired || (rj.note || "").trim()),
      dis = batchBusy ? "disabled" : "";
    // Single Bag: "Từ chối IN" (danger outline) + "Xác nhận IN" in one modal;
    // the reason list is a second step of the same modal (no stacked modal).
    const foot = rj
      ? btn("Quay lại", "rj-back", "", dis) +
        `<button type="submit" class="btn danger" id="confirm-reject-in" ${rjReady && !batchBusy ? "" : "disabled"} aria-busy="${batchBusy}">${batchBusy ? '<span class="login-spinner" aria-hidden="true"></span>Đang gửi…' : "Xác nhận từ chối"}</button>`
      : (single &&
        inCfg.allowReject &&
        row0.state === "in" &&
        can("request") &&
        !pending.every((x) => x.done)
          ? btn("Từ chối IN", "rj-open", "danger-outline", dis)
          : btn("Hủy", "bi-close", "", dis)) +
        `<button type="submit" class="btn primary" data-intent="in" id="confirm-batch-in" ${ready && !batchBusy && !inCfg?.missing ? "" : "disabled"} aria-busy="${batchBusy}">${batchBusy ? '<span class="login-spinner" aria-hidden="true"></span>Đang xác nhận…' : single ? "Xác nhận IN" : `Xác nhận IN (${pending.length} Bag)`}</button>`;
    const title = rj
      ? "Từ chối IN · Chọn lý do"
      : single
        ? "Tiếp nhận Bag"
        : `Tiếp nhận ${batchIn.rows.length} Bag`;
    if (open || !dialog.open || dialog.dataset.drawer !== "batch-in") {
      showDialog(title, body, foot, "batch-in", false, selectedId);
      dialog.classList.add("receive-modal");
      dialog.dataset.drawer = "batch-in";
      // Header close also clears the IN session (same as "Hủy").
      dialog
        .querySelector(".dialog-head [data-action=close]")
        ?.setAttribute("data-action", "bi-close");
    } else {
      dialog.querySelector("#dialog-title").textContent = title;
      const bodyEl = dialog.querySelector(".dialog-body"),
        keep = bodyEl.scrollTop;
      bodyEl.innerHTML = body + '<p class="form-error" role="alert"></p>';
      bodyEl.scrollTop = keep; // continuous scanning keeps the position
      dialog.querySelector(".dialog-foot").innerHTML = foot;
    }
    dialog.dataset.size = single ? (rj ? "reject" : "single") : "batch";
    dialog.toggleAttribute("data-demo", !rj && demoMode());
    syncScannerDemo({ rows: inList, hidden: Boolean(rj) });
    // Newest scanned Bag stays visible in a long list.
    if (batchIn.justAdded) {
      batchIn.justAdded = false;
      const wrap = dialog.querySelector(".bi-table-wrap");
      if (wrap) wrap.scrollTop = wrap.scrollHeight;
    }
  }
  function receiveAction(a, el) {
    if (batchBusy) return;
    if (a === "bi-close") {
      dismiss.request("button");
      return;
    }
    if (a === "rj-open") {
      batchIn.reject = { code: "", category: "", query: "", note: "" };
      renderReceive();
      return;
    }
    if (a === "rj-back") {
      batchIn.reject = null;
      renderReceive();
      return;
    }
    if (a === "rj-filter" || a === "rj-pick") {
      const rj = batchIn.reject;
      if (!rj) return;
      rj.note = dialog.querySelector("[name=rejectNote]")?.value ?? rj.note;
      rj.query = dialog.querySelector("[name=rejectSearch]")?.value ?? rj.query;
      if (a === "rj-filter") rj.category = el.dataset.category || "";
      else rj.code = el.dataset.value;
      renderReceive();
      return;
    }
    if (a === "bi-remove") {
      batchIn.rows = batchIn.rows.filter((r) => r.bagId !== el.dataset.id);
      batchIn.notice = "";
      if (!batchIn.rows.length) {
        batchIn = null;
        receivingSession = null;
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
  /* Reject IN (single Bag): reason from master data, request blocks the Bag
     (PENDING, beforePending "in"); the Bag is never received. */
  async function rejectIn() {
    const target = bag(batchIn.rows[0].bagId),
      rj = batchIn.reject,
      cfg = Sevago.Config.inConfig(state, target),
      reason = cfg.reasons.find((x) => x.code === rj.code),
      note = (
        dialog.querySelector("[name=rejectNote]")?.value ??
        rj.note ??
        ""
      ).trim();
    Core.assertBag(state, target, "view");
    if (target.state !== "in" || !can("request") || !cfg.allowReject)
      throw Error("Không được từ chối IN ở trạng thái hiện tại.");
    if (!reason) throw Error("Chọn một lý do từ chối IN.");
    if (reason.noteRequired && !note) throw Error("Lý do này yêu cầu ghi chú.");
    const ok = await commit(
      () => {
        const r = {
          id: "YC-" + String(state.nextRequest++).padStart(3, "0"),
          workerId: worker().id,
          bagId: target.id,
          type: "reject",
          title: requestNames.reject,
          reason: reason.name,
          reasonCode: reason.code,
          reasonCategory: reason.category,
          note,
          at: Date.now(),
          status: "waiting",
          block: true,
        };
        state.requests.push(r);
        Core.validateState(state, target, "pending");
        target.beforePending = "in";
        target.state = "pending";
        target.reason = reason.name;
        target.blockingRequest = r.id;
        event(target, "Từ chối IN · " + r.id + " · " + reason.name);
        Sevago.Scan.audit(state, "in-rejected", {
          bagId: target.id,
          reason: reason.code,
        });
      },
      "Đã từ chối IN · Bag chuyển Chờ xử lý.",
      {
        key: `reject-in:${target.id}:${target.receivingRevision ?? 0}`,
        guard: () => Core.assertBag(state, bag(target.id), "view"),
      },
    );
    if (!ok) return;
    batchIn = null;
    receivingSession = null;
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
    Sevago.Off.normalize(d);
    const reasonStep = d.step === "result";
    const body = Sevago.Off.render({ s: state, b, d, esc, icon, btn, field });
    const ready =
      reasonStep ||
      ["ok", "ng", "none"].includes(Sevago.Off.conclusion(state, b, d).kind);
    const foot = reasonStep
      ? btn("Hủy", "close") +
        btn("Tiếp tục tự kiểm " + icon("arrow"), "off-next", "primary")
      : btn("Quay lại", "off-prev") +
        `<button type="submit" class="btn primary" data-off-complete ${ready ? "" : 'disabled aria-disabled="true"'}>Hoàn thành OFF</button>`;
    // Unified fullscreen OFF modal: one dialog for both steps. Changing step
    // only swaps the active step, the body and the footer labels; the dialog,
    // its head and footer keep the same size and position (no layout shift).
    if (open || !dialog.open || dialog.dataset.drawer !== "off") {
      showDialog("Kết thúc OFF · Bag " + b.id, body, foot, "off", false, b.id);
      dialog.classList.add("fullscreen-form", "off-dialog");
      dialog.dataset.drawer = "off";
      dialog.dataset.offStep = d.step;
      return;
    }
    const stepChanged = dialog.dataset.offStep !== d.step;
    const scroll = stepChanged
      ? 0
      : dialog.querySelector(".off-body")?.scrollTop || 0;
    dialog.querySelector(".dialog-body").innerHTML =
      body + '<p class="form-error" role="alert"></p>';
    dialog.querySelector(".dialog-foot").innerHTML = foot;
    dialog.dataset.offStep = d.step;
    const ob = dialog.querySelector(".off-body");
    if (ob) {
      ob.scrollTop = scroll;
      if (stepChanged) ob.classList.add("off-fade");
    }
  }
  // Prototype: no checklist API yet, so the retry only simulates a reload.
  function retryChecklist(b) {
    if (!demoMode()) throw Error("Chưa tải được checklist. Báo Tổ trưởng để được hỗ trợ.");
    b.checklistStatus = "loading";
    setTimeout(() => {
      const x = bag(b.id);
      if (x?.checklistStatus !== "loading") return;
      delete x.checklistStatus;
      save();
      if (dialog.open && dialog.dataset.drawer === "off" && offBagId === x.id) renderOff();
    }, 900);
  }
  function offAction(a, el) {
    const b = bag(offBagId),
      d = b && state.offDrafts[b.id];
    if (!d) throw Error("Form OFF đã đóng.");
    Sevago.Off.normalize(d);
    const toChecklist = () => {
      const errors = Sevago.Off.validateReason(state, b, d);
      if (errors.length) throw Error(errors[0]);
      d.step = "checklist";
    };
    switch (a) {
      case "off-step":
        if (el.dataset.step === "checklist") toChecklist();
        else d.step = "result";
        break;
      case "off-next":
        toChecklist();
        break;
      case "off-prev":
        d.step = "result";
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
      case "off-checklist-retry":
        retryChecklist(b);
        break;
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
    if (errors.length) throw Error(errors[0]);
    const sc = Sevago.Off.scope(b, d),
      { good, ng } = Sevago.Off.quantities(state, b, d),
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
          conclusion: Sevago.Off.conclusion(state, b, d).kind,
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
  /* ---------------- US-12 · Đổi trả Đá / Finding ---------------- */
  const biz = () => state.businessContext;
  const Ex = Sevago.Exchange,
    ExService = Sevago.ExchangeService,
    ExView = Sevago.ExchangeView;
  // exForm: open declaration { bagId, type } · exDetail: open ticket
  // { id, open: [piece no] } · exUi: page state, separate for each tab.
  let exForm = null,
    exDetail = null,
    exUi = null;
  const exchangeUi = () =>
    (exUi = exUi || {
      type: "stone",
      stone: Ex.filters(),
      finding: Ex.filters(),
    });
  const exchangeCtx = (more = {}) => ({ s: state, w: worker(), esc, icon, btn, ...more });
  const exchangeTicket = (id) => {
    const t = Ex.tickets(state).find((x) => x.id === id);
    if (!t || !Ex.canView(state, t))
      throw Error("Phiếu không thuộc phạm vi của bạn.");
    return t;
  };
  // Entry from "Tác vụ khác", the Pause Center or the OFF panel.
  function openExchange(b) {
    Sevago.BusinessActions.assert(state, b, "broken-request");
    const types = Ex.types(state, b);
    if (types.length === 1) return startExchange(b, types[0]);
    showDialog(
      "Khai báo đổi trả · Bag " + esc(b.id),
      `<p class="sub">Chọn loại vật liệu cần đổi.${b.state === "on" ? " Bag sẽ chuyển sang PAUSE trước khi mở form." : ""}</p><div class="ex-types">${btn(icon("gem") + "Đổi trả Đá", "ex-start", "", 'data-type="stone"')}${btn(icon("layers") + "Đổi trả Finding", "ex-start", "", 'data-type="finding"')}</div>`,
      cancel(),
      "",
      false,
      b.id,
    );
  }
  // Own Bag that is ON: PAUSE is saved first and the form opens only after it
  // succeeds. A leader declaring for a team Bag never changes that Bag.
  async function startExchange(b, type) {
    if (!demoMode()) throw Error("Chưa kết nối API đổi trả MES. Chỉ có adapter Demo; không ghi giao dịch giả trong Production Mode.");
    Ex.assertDeclare(state, b, type);
    if (b.ownerId === worker().id && ["on", "pause"].includes(b.state)) {
      const option = Sevago.Pause.option(state, b, "broken-request"),
        note = Ex.TYPES[type].label,
        task = b.state === "pause" ? Sevago.Pause.task(b) : null;
      if (b.state === "on") {
        const ok = await commit(
          () => {
            stopRunning(b);
            b.reason = `${option.label} · ${note}`;
            b.pauseSince = Date.now();
            transition(b, "pause", "Tạm dừng · " + b.reason);
            Sevago.Pause.ensure(b);
            Sevago.Pause.choose(state, b, option.id, note, Date.now(), option);
          },
          "",
          {
            guard: () => {
              Ex.assertDeclare(state, b, type);
              if (b.state !== "on") throw Error("Bag đã đổi trạng thái. Mở lại tác vụ.");
            },
            key: `exchange-pause:${b.id}:${b.runSince}`,
          },
        );
        if (!ok) return;
      } else if (task?.action !== option.id || task.status !== "draft") {
        Sevago.Pause.choose(state, b, option.id, note, Date.now(), option);
        save();
      }
    }
    openExchangeForm(b, type);
  }
  function exchangeDraft(b, type) {
    const all = (state.exchangeDrafts = state.exchangeDrafts || {}),
      key = Ex.draftKey(state, b, type);
    // A draft only fits the MO it was started for.
    if (all[key]?.pieces.length !== Ex.mo(b).qty) all[key] = Ex.create(state, b, type);
    return all[key];
  }
  function openExchangeForm(b, type) {
    Ex.assertDeclare(state, b, type);
    exchangeDraft(b, type);
    save();
    showDialog(
      type === "stone" ? "Khai báo đổi trả đá" : `${Ex.TYPES[type].title} · Bag ${esc(b.id)}`,
      "",
      cancel() +
        '<p class="ex-foot-note" data-ex-note role="status"></p>' +
        submit("Gửi phiếu"),
      "exchange",
      false,
      b.id,
    );
    dialog.classList.add("fullscreen-form", "ex-dialog");
    dialog.dataset.drawer = "exchange";
    if (type === "stone") {
      dialog.classList.add("ex-stone-dialog");
      dialog.querySelector(".dialog-head").insertAdjacentHTML("beforeend", `<p class="ex-header-context">Bag ${esc(b.id)} · ${esc(b.mo)} · ${esc(Ex.opName(b.wc))} · ${Ex.mo(b).qty} sản phẩm</p>`);
    }
    exForm = { bagId: b.id, type };
    renderExchangeForm();
  }
  function exchangeFormCtx() {
    const b = exForm && bag(exForm.bagId);
    if (!b) throw Error("Form đã đóng. Mở lại khai báo.");
    return exchangeCtx({
      b,
      d: exchangeDraft(b, exForm.type),
      copied: exForm.copied,
      workerName: `${worker().id} – ${worker().name}`,
    });
  }
  function syncExchangeSubmit(c) {
    const b = dialog.querySelector(".dialog-foot [type=submit]");
    if (b) b.disabled = busy || Ex.validate(state, c.b, c.d).length > 0;
    const note = dialog.querySelector("[data-ex-note]"),
      text = ExView.footNote(c);
    if (note && note.textContent !== text) note.textContent = text;
  }
  function renderExchangeForm() {
    const c = exchangeFormCtx(),
      body = dialog.querySelector(".dialog-body"),
      top = body.scrollTop;
    body.innerHTML = ExView.form(c) + '<p class="form-error" role="alert"></p>';
    body.scrollTop = top;
    syncExchangeSubmit(c);
  }
  // While typing only texts around the input change: the field, the keypad and
  // the scroll position stay where they are.
  function exchangeInput(el) {
    if (el.name === "ex-filter") {
      const ui = exchangeUi(),
        f = ui[ui.type];
      // The native change on blur repeats the last input; redrawing then would
      // swallow the tap that caused the blur.
      if (f[el.dataset.field] === el.value) return;
      f[el.dataset.field] = el.value;
      f.page = 1;
      refreshExchangePage();
      return;
    }
    const c = exchangeFormCtx(),
      { line, field } = el.dataset;
    Ex.setValue(c.d, line, field, el.value);
    save();
    const { p, l } = Ex.findLine(c.d, line);
    const need = dialog.querySelector(`#ex-need-${line}`);
    if (need && need !== el) need.value = Ex.need("stone", l) ?? 0;
    // Lines of one code share the BOM limit: refresh the whole product.
    for (const x of p.lines)
      dialog.querySelector(`.ex-line[data-line="${x.id}"] .ex-messages`).innerHTML =
        ExView.messages(c, p, x);
    const copy = dialog.querySelector(`[data-action="ex-copy"][data-line="${line}"]`);
    if (copy) copy.disabled = !Ex.copyReady(c.b, c.d, p, l);
    dialog.querySelector(`.ex-group[data-no="${p.no}"] [data-ex-badge]`).innerHTML =
      ExView.pieceBadge(c, p);
    dialog.querySelector("[data-ex-summary]").innerHTML = ExView.summaryTable(
      c,
      c.d.type,
      Ex.summary(c.b.item, c.d),
      false,
    );
    syncExchangeSubmit(c);
  }
  async function submitExchange() {
    if (!demoMode()) throw Error("Chưa kết nối API đổi trả MES. Không thể gửi bằng adapter Demo trong Production Mode.");
    const { b, d } = exchangeFormCtx(),
      key = Ex.draftKey(state, b, d.type),
      own = b.ownerId === worker().id,
      errors = Ex.validate(state, b, d);
    if (errors.length) throw Error(errors[0]);
    let ticket = null;
    const button = dialog.querySelector(".dialog-foot [type=submit]");
    button.disabled = true;
    // Demo panel · "Lỗi khi gửi phiếu": refuses this submit once.
    const demo = ExService.store(state);
    if (demo.scenario === "reject") {
      demo.scenario = "normal";
      Services.api.failNext();
    }
    const ok = await commit(
      () => {
        ticket = ExService.submit(state, b, d);
        delete state.exchangeDrafts[key];
        event(b, `Gửi phiếu đổi trả ${ticket.id} · ${Ex.total(ticket)} ${Ex.TYPES[d.type].unit}`);
        if (own && b.state === "pause" && Sevago.Pause.task(b)?.action === "broken-request")
          Sevago.Pause.finish(b, { kind: "exchange", id: ticket.id });
      },
      "",
      { guard: () => Ex.assertDeclare(state, b, d.type), key: "exchange:" + d.id },
    );
    if (!ok) {
      if (exForm) syncExchangeSubmit(exchangeFormCtx());
      return;
    }
    toast(`Đã gửi phiếu ${ticket.id}.`);
    if (ticket.type === "stone") {
      view = "work"; selectedId = b.id; render();
    } else openExchangeDetail(ticket.id);
  }
  function openExchangeDetail(id) {
    const t = exchangeTicket(id);
    showDialog(
      `Phiếu ${t.id} · Đổi trả ${Ex.TYPES[t.type].label}`,
      "",
      btn("Đóng", "close"),
    );
    dialog.classList.add("fullscreen-form", "ex-dialog");
    dialog.dataset.drawer = "exchange-detail";
    exDetail = { id, open: t.pieces.filter((p) => p.lines.length).map((p) => p.no) };
    renderExchangeDetail();
  }
  function renderExchangeDetail() {
    const body = dialog.querySelector(".dialog-body"),
      top = body.scrollTop;
    body.innerHTML =
      ExView.detail(exchangeCtx(), exchangeTicket(exDetail.id), exDetail.open) +
      '<p class="form-error" role="alert"></p>';
    body.scrollTop = top;
  }
  function exchangePage() {
    const ui = exchangeUi();
    return ExView.manage(
      exchangeCtx({ back: backButton(true) }),
      ui.type,
      ui[ui.type],
    );
  }
  function refreshExchangePage() {
    const ui = exchangeUi(),
      f = ui[ui.type],
      c = exchangeCtx(),
      r = Ex.list(state, ui.type, f);
    if (!$("[data-ex-rows]")) return;
    f.page = r.page;
    $("[data-ex-rows]").innerHTML = ExView.rows(c, r);
    $("[data-ex-chips]").innerHTML = ExView.chips(c, ui.type, f, r.base);
    $("[data-ex-pager]").innerHTML = ExView.pager(c, r);
  }
  // A ticket changed outside the worker's own action (Kho, KHSX, MC).
  function exchangeChanged(ids) {
    if (dialog.open) {
      if (exDetail && ids.includes(exDetail.id)) renderExchangeDetail();
    } else if (view === "requests") render();
    if (view === "exchange") refreshExchangePage();
    if (!dialog.open && view === "work") {
      const slot = document.querySelector("[data-ex-bag-status]");
      if (slot) slot.innerHTML = ExView.bagStatus(exchangeCtx(), bag());
    }
  }
  // Stands in for the IOOO worker: calls the allocation API for sent tickets,
  // retries by schedule and continues after a reload. No user action needed.
  const exCalls = new Map();
  function exchangeTick() {
    if (!demoMode() || busy || batchBusy || mcBusy) return;
    const now = Date.now(),
      changed = [];
    for (const t of ExService.due(state, now))
      if (!exCalls.has(t.id)) {
        exCalls.set(t.id, now + Ex.cfg().retry.callMs);
        t.allocationCalledAt = t.allocationCalledAt || now;
      }
    for (const [id, at] of exCalls) {
      if (now < at) continue;
      exCalls.delete(id);
      if (!Ex.tickets(state).some((t) => t.id === id)) continue;
      const ok = online() && ExService.store(state).scenario !== "timeout";
      (ok ? ExService.allocate : ExService.failCall)(state, id, now);
      changed.push(id);
    }
    if (!changed.length) return;
    save();
    exchangeChanged(changed);
  }
  setInterval(exchangeTick, 300);
  function openExchangeCancel(id) {
    const t = exchangeTicket(id),
      why = Ex.cancelBlocked(worker(), t);
    if (why) throw Error(why);
    showDialog(
      "Hủy phiếu " + t.id,
      `<p class="context-note warning">Phiếu đã hủy không khôi phục được. Số lượng đã phân bổ được trả về Kho.</p><p class="choice-heading">Lý do hủy *</p>${choices("reason", Ex.cfg().cancelReasons)}<div class="field full"><label for="f-note">Ghi chú (bắt buộc khi chọn Khác)</label><textarea id="f-note" name="note" inputmode="none" maxlength="500"></textarea></div>`,
      btn("Quay lại", "close") + submit("Xác nhận hủy phiếu"),
      "exchange-cancel",
    );
    dialog.dataset.ticket = t.id;
  }
  async function cancelExchange(reason, note) {
    const id = dialog.dataset.ticket;
    if (!reason || (reason === "Khác" && !note))
      throw Error("Chọn lý do hủy. Lý do khác cần ghi chú.");
    const text = reason === "Khác" ? note : reason + (note ? " · " + note : "");
    await commit(
      // Status is checked again here: KHSX may have created a Rework Order.
      () => ExService.cancel(state, id, text),
      `Đã hủy phiếu ${id}.`,
      { guard: () => exchangeTicket(id), key: "exchange-cancel:" + id },
    );
  }
  // Demo panel only: plays the part of Kho, KHSX and MC.
  function exchangeDemo(selected = "") {
    if (state.settings.demoMode === false) throw Error("Chỉ dùng trong chế độ thử.");
    const st = ExService.store(state),
      open = st.tickets.filter((t) => !["done", "cancelled"].includes(t.status)).reverse(),
      rule = state.settings.exchangeStoneRule || Ex.cfg().stoneRule,
      bags = assigned().filter((b) => b.id.startsWith("US12-DEMO")),
      opt = (label, a, value, on) =>
        btn(label, "ex-demo-set", "", `data-field="${a}" data-value="${value}" aria-pressed="${on}"`);
    showDialog(
      "Mô phỏng đổi trả Đá / Finding",
      `<p class="context-note">Đóng vai Kho, KHSX và MC. Không gửi đến hệ thống thật.</p>${
        bags.length
          ? `<p class="choice-heading">Mở Bag demo ở trạng thái ON</p><div class="choices">${bags.map((b) => btn(`${b.id} · MO ${Ex.mo(b).qty} sản phẩm`, "scenario", "", `data-state="on" data-bag="${b.id}"`)).join("")}</div>`
          : '<p class="sub">Đăng nhập 02468 tại Stone check hoặc 01001 tại B4 để mở Bag demo.</p>'
      }<p class="choice-heading">Kho phản hồi phân bổ</p><div class="choices">${opt("Tồn mẫu (có mã thiếu, mã hết)", "stock", "sample", false)}${opt("Đủ tồn", "stock", "full", false)}${opt("Bình thường", "scenario", "normal", !["timeout", "reject"].includes(st.scenario))}${opt("Không phản hồi", "scenario", "timeout", st.scenario === "timeout")}${opt("Lỗi khi gửi phiếu (1 lần)", "scenario", "reject", st.scenario === "reject")}</div><p class="choice-heading">Công đoạn công nhân được khai báo Đá (chờ BA)</p><div class="choices">${Object.entries(
        Ex.cfg().stoneOperations,
      )
        .map(([k, v]) => opt(`${k}: ${v.join(", ")}`, "rule", k, rule === k))
        .join("")}</div><p class="choice-heading">Phiếu đang mở</p>${
        open.length
          ? `<div class="field full"><label for="ex-demo-ticket">Chọn phiếu</label><select id="ex-demo-ticket" name="ex-demo-ticket">${open.map((t) => `<option value="${t.id}"${t.id === selected ? " selected" : ""}>${t.id} · ${Ex.STATUS[t.status][0]}</option>`).join("")}</select></div><div class="choices">${btn("KHSX tạo Rework Order", "ex-demo-run", "", 'data-step="rework"')}${btn("Bổ sung đủ mã thiếu", "ex-demo-run", "", 'data-step="replenish"')}${btn("MC chuyển trọng lượng", "ex-demo-run", "", 'data-step="supply"')}</div>`
          : '<p class="sub">Chưa có phiếu đang mở.</p>'
      }`,
      btn("Đóng", "close"),
      "",
      true,
    );
  }
  async function exchangeAction(a, el) {
    if (a.startsWith("ex-demo") && !demoMode()) throw Error("Công cụ mô phỏng chỉ có trong Demo Mode.");
    const v = el?.dataset || {};
    switch (a) {
      case "ex-start":
        await startExchange(bag(modalBagId), v.type);
        break;
      case "ex-manage":
        if (!Ex.canManage(state)) throw Error("Chỉ Tổ trưởng được mở Quản lý đổi trả.");
        navigate("exchange");
        break;
      case "ex-tab":
        exchangeUi().type = v.type;
        render();
        break;
      case "ex-status": {
        const ui = exchangeUi(),
          f = ui[ui.type];
        f.status = !v.value
          ? []
          : f.status.includes(v.value)
            ? f.status.filter((x) => x !== v.value)
            : [...f.status, v.value];
        f.page = 1;
        refreshExchangePage();
        break;
      }
      case "ex-page": {
        const ui = exchangeUi();
        ui[ui.type].page += Number(v.delta);
        refreshExchangePage();
        $(".ex-table").scrollTop = 0;
        break;
      }
      case "ex-view":
        openExchangeDetail(v.id);
        break;
      case "ex-slip": {
        const slip = dialog.querySelector("#slip-" + CSS.escape(v.id));
        slip?.scrollIntoView({ block: "center" });
        slip?.focus({ preventScroll: true });
        break;
      }
      case "ex-cancel":
        openExchangeCancel(v.id);
        break;
      case "ex-new-finding": {
        const bags = Ex.teamBags(state);
        showDialog(
          "Yêu cầu đổi component HTJ",
          bags.length
            ? `<p class="sub">Chọn Bag đang PAUSE của tổ. Bag vẫn thuộc công nhân hiện tại.</p><div class="ex-bags">${bags
                .map((b) =>
                  btn(
                    `<span><strong>Bag ${esc(b.id)}</strong><br><small>${esc(b.mo)} · ${esc(b.item)}</small></span><small>${esc(Mock.workers.find((w) => w.id === b.ownerId)?.name || b.ownerId)} · ${esc(Ex.opName(b.wc))}</small>`,
                    "ex-team-bag",
                    "",
                    `data-id="${esc(b.id)}"`,
                  ),
                )
                .join("")}</div>`
            : '<p class="context-note warning">Không có Bag đang PAUSE đủ dữ liệu MO và BOM Finding trong tổ. Công nhân cần Tạm dừng Bag trước.</p>',
          cancel(),
        );
        break;
      }
      case "ex-team-bag":
        openExchangeForm(bag(v.id), "finding");
        break;
      case "ex-toggle": {
        const no = Number(v.no),
          d = exForm ? exchangeFormCtx().d : exDetail;
        d.open = d.open.includes(no) ? d.open.filter((x) => x !== no) : [...d.open, no];
        if (exForm) {
          save();
          renderExchangeForm();
        } else renderExchangeDetail();
        break;
      }
      case "ex-bag-history": {
        const b = bag();
        const tickets = Ex.tickets(state).filter(t => t.type === "stone" && t.bagId === b.id && Ex.canView(state,t)).sort((a,b)=>b.at-a.at);
        showDrawer("Đổi trả đá · Bag " + esc(b.id), tickets.map(t => ExView.requestCard(exchangeCtx(),t)).join(""), btn("Đóng", "close"), "", b.id, "exchange-history");
        break;
      }
      case "ex-step": {
        const input = dialog.querySelector(`#ex-${CSS.escape(v.field)}-${CSS.escape(v.line)}`);
        input.value = Math.max(0, (Number(input.value) || 0) + Number(v.delta));
        exchangeInput(input);
        break;
      }
      case "ex-supply":
      case "ex-pick":
      case "ex-remove": {
        const { d } = exchangeFormCtx();
        if (a === "ex-supply") d.supply = v.value;
        else if (a === "ex-pick") Ex.setValue(d, v.line, v.field, v.value);
        else Ex.removeLine(d, v.line);
        save();
        renderExchangeForm();
        break;
      }
      case "ex-add": {
        const c = exchangeFormCtx();
        exForm.piece = Number(v.no);
        dialog
          .querySelector(".dialog-body")
          .insertAdjacentHTML("beforeend", ExView.picker(c, c.d.pieces[exForm.piece - 1]));
        dialog.querySelector(".ex-picker [data-action=ex-picker-close]").focus();
        break;
      }
      case "ex-picker-close":
        Keyboard.close();
        dialog.querySelector(".ex-picker")?.remove();
        break;
      case "ex-copy": {
        if (exchangeFormCtx().d.type === "stone") throw Error("Khai báo hàng loạt chưa áp dụng cho Đá.");
        const c = exchangeFormCtx(),
          { p, l } = Ex.findLine(c.d, v.line);
        Keyboard.close();
        dialog
          .querySelector(".dialog-body")
          .insertAdjacentHTML("beforeend", ExView.copySheet(c, p, l));
        dialog.querySelector(".ex-picker [data-action=ex-picker-close]").focus();
        break;
      }
      case "ex-copy-pick":
      case "ex-copy-all": {
        const free = [...dialog.querySelectorAll("[data-action=ex-copy-pick]:not(:disabled)")],
          on = (x) => x.getAttribute("aria-pressed") === "true";
        if (a === "ex-copy-pick") el.setAttribute("aria-pressed", String(!on(el)));
        else {
          const all = !free.every(on);
          free.forEach((x) => x.setAttribute("aria-pressed", String(all)));
        }
        const n = free.filter(on).length,
          apply = dialog.querySelector("[data-action=ex-copy-apply]");
        apply.disabled = !n;
        apply.textContent = n ? `Áp dụng cho ${n} sản phẩm` : "Chọn sản phẩm";
        dialog.querySelector("[data-action=ex-copy-all]").textContent =
          n === free.length ? "Bỏ chọn tất cả" : "Chọn tất cả";
        break;
      }
      case "ex-copy-apply": {
        const { b, d } = exchangeFormCtx(),
          nos = [...dialog.querySelectorAll('[data-action=ex-copy-pick][aria-pressed="true"]')].map((x) =>
            Number(x.dataset.no),
          ),
          ids = Ex.copyLine(b, d, v.line, nos);
        exForm.copied = { line: v.line, ids, values: { ...Ex.findLine(d, v.line).l } };
        save();
        renderExchangeForm();
        break;
      }
      case "ex-copy-undo": {
        const { d } = exchangeFormCtx(),
          { ids, values } = exForm.copied,
          kept = ids.length - Ex.undoCopy(d, ids, values);
        exForm.copied = null;
        save();
        renderExchangeForm();
        toast(kept ? `Đã hoàn tác. Sản phẩm bạn đã sửa được giữ nguyên.` : "Đã hoàn tác sao chép.");
        break;
      }
      case "ex-choose": {
        const { b, d } = exchangeFormCtx();
        Keyboard.close();
        Ex.addLine(b, d, exForm.piece, v.code);
        save();
        renderExchangeForm();
        dialog
          .querySelector(`.ex-group[data-no="${exForm.piece}"] .ex-line:last-of-type`)
          ?.scrollIntoView({ block: "nearest" });
        break;
      }
      case "ex-demo":
        exchangeDemo();
        break;
      case "ex-demo-set":
        if (v.field === "rule") state.settings.exchangeStoneRule = v.value;
        else if (v.field === "scenario") ExService.store(state).scenario = v.value;
        else {
          const stock = Sevago.ExchangeData.stock();
          if (v.value === "full")
            for (const type of Object.values(stock))
              for (const code of Object.keys(type)) type[code] = 999;
          ExService.store(state).stock = stock;
          toast(v.value === "full" ? "Kho mẫu: đủ tồn." : "Kho mẫu: RUBY-3MM và DCP-08 còn 4; CZ-WH-1.5MM và BACK-05 hết.");
        }
        save();
        exchangeDemo();
        break;
      case "ex-demo-run": {
        const id = dialog.querySelector("#ex-demo-ticket").value;
        ExService[v.step](state, id);
        save();
        render();
        exchangeDemo(id);
        toast(`${id} · ${Ex.STATUS[ExService.get(state, id).status][0]}`);
        break;
      }
    }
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
    if (!can("mcConfirm")) throw Error("Bạn chưa có quyền xác nhận OUT. Báo Tổ trưởng để được hỗ trợ.");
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
      showDialog("Xác thực cân MC", body, foot, "", false, selectedId, {closeOnOutsideClick:false});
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
    const demoId = (n) =>
      me.wc === Mock.waxWc ? "SYNTHETIC-WAX-DAY-" + n : String(381750000 + n);
    const make = (n, patch) =>
      Mock.enrich(
        {
          id: demoId(n),
          ownerId: me.id,
          wc: me.wc,
          item:
            me.wc === Mock.waxWc
              ? "K6-ITEM"
              : n % 4 === 0
                ? "R_482016-Y-W-18"
                : "R_481983-Y-W-16",
          mo:
            me.wc === Mock.waxWc
              ? null
              : "MO-2412" + String(n).padStart(2, "0"),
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
      (b) => ![demoId(9901), demoId(9902)].includes(b.id),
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
    state.activeExecutionBagId = demoId(3);
    state.currentId = demoId(3);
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
        item:
          assigned().find((x) => Mock.stoneBom(x.item).length)?.item || b.item,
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
    if (!can("mcConfirm")) throw Error("Bạn chưa có quyền xác nhận OUT. Báo Tổ trưởng để được hỗ trợ.");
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
    const ctx = { bagId: b.id, taskId: t.id, sessionId: b.pauseSession.id };
    openTaskForm(b, option.form);
    // The exchange form keeps its own draft; its submit finishes the task.
    if (option.form === "broken-request") return;
    pauseFormContext = ctx;
    restorePauseDraft();
  }
  // Opens the existing form of a business task. Never changes the Bag state.
  function openTaskForm(b, form) {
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
      openExchange(b);
    } else if (form === "machine-issue") newRequest("issue", "Sự cố máy");
    else newRequest(form);
  }
  function showWeigh() {
    const b = bag();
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
        `<div class="scale-layout"><div class="scale-device"><span class="badge">Cân mô phỏng · ${state.devices.scale === "connected" ? "Sẵn sàng" : "Mất kết nối"}</span><strong id="scale-weight" class="scale-weight weight-value">— <small class="weight-unit">${Sevago.Format.WEIGHT_LABEL}</small></strong><span id="scale-status" role="status">TARE / ZERO trước khi đọc</span><div class="scale-controls">${btn("TARE", "tare")}${btn("ZERO", "zero")}${btn("Đọc cân", "read-scale", "", "disabled")}</div></div><div>${field("Giá trị giả lập đặt lên cân", "simWeight", "12.3500", "text", Sevago.Format.weightInputAttrs("0") + " required")}<p class="balance">Đối chiếu IN <strong>${esc(Sevago.Format.weight(b.input, Core.operation(state, b).weightUnit))}</strong></p><p class="balance">Chênh lệch trực tiếp <strong id="weight-diff">—</strong></p>${can("manualWeight") ? btn("Nhập cân thủ công", "manual-scale") : ""}<div id="manual-reason" hidden>${field("Lý do nhập thủ công *", "manualReason", "", "text")}</div></div></div><p class="sub">Chưa áp dụng công thức hao hụt hoặc ngưỡng định mức vì BA chưa xác nhận. Lưu cân không tự OUT.</p>`,
      cancel() + submit("Lưu kết quả cân"),
      "weigh",
      true,
    );
  }
  function scaleDisplay() {
    if (!$("#scale-status")) return;
    const F = Sevago.Format,
      inLuong = F.toLuong(bag().input, Core.operation(state, bag()).weightUnit);
    $("#scale-weight").innerHTML =
      F.weightNumber(scale.value) +
      ` <small class="weight-unit">${F.WEIGHT_LABEL}</small>`;
    $("#scale-status").textContent =
      scale.source === "manual"
        ? "Nhập thủ công · Cần lý do"
        : "Ổn định · Cân mô phỏng";
    // Scale readings are in Lượng; IN weight converted from its own unit.
    $("#weight-diff").textContent =
      inLuong === null || F.isNil(scale.value)
        ? F.EMPTY
        : F.weight(scale.value - inLuong);
  }
  /* OUT · driven by the Work Center OUT configuration (Sevago.Config):
       none    · no weighing (e.g. Wax setting flow), optional MC supervisor
       station · station scale (existing demo rule decides if it blocks)
       mc      · weight confirmed by MC (Xác thực cân MC performs the OUT)
     Missing configuration blocks OUT; validation is never skipped. */
  let outSupervisor = null;
  function handoff() {
    const b = bag(),
      out = Sevago.Config.outConfig(state, b);
    if (out.missing) return error(out.message);
    if (b.blockingRequest) return error("Yêu cầu chặn Bag chưa hoàn tất.");
    if (out.weightMode === "mc") {
      const sent = Sevago.Mc.pendingForBag(state, b.id)[0];
      if (sent || !can("mcConfirm")) return openMcConfirmation(sent?.batch.id);
      // Demo: nobody plays MC, so the data is simulated here. It never OUTs.
      if (demoMode()) return mcReceive().then((x) => openMcConfirmation(x.id));
      return error(
        "Work Center yêu cầu trọng lượng do MC xác nhận. Chưa có dữ liệu cân MC cho Bag này — chờ MC gửi dữ liệu.",
      );
    }
    if (out.weightMode === "station" && out.weighRequired && !b.weighing)
      return error("Công đoạn yêu cầu cân đầu ra sau OFF trước khi OUT.");
    outSupervisor = null;
    showDialog(
      "Bàn giao Bag · OUT",
      handoffBody(b, out),
      handoffFoot(out),
      "handoff",
    );
    dialog.classList.add("out-modal");
    dialog.dataset.drawer = "handoff";
  }
  function handoffBody(b, out) {
    const F = Sevago.Format,
      op = Core.operation(state, b),
      unit = F.qtyUnit(b.qtyUnit),
      w = (v) => F.weight(v, op.weightUnit, op.weightPrecision),
      weightRow =
        out.weightMode === "none"
          ? `<div><dt>Cân OUT</dt><dd>Không yêu cầu cân</dd></div><div><dt>Trọng lượng trước IN</dt><dd>${esc(w(b.previousWeight ?? b.input))}</dd></div>`
          : `<div><dt>Cân đầu ra</dt><dd>${b.weighing ? esc(w(b.weighing.output)) : "Không bắt buộc theo cấu hình mẫu"}</dd></div>`,
      partialNote =
        out.partial.state === "unknown"
          ? '<p class="sub">OUT toàn bộ Bag · cấu hình OUT một phần của Work Center chưa xác định.</p>'
          : "";
    const sup =
      out.mcSupervisor === "none"
        ? ""
        : `<div class="out-supervisor" data-ok="${!!outSupervisor}"><div class="field"><label for="f-mcSupervisor">MC giám sát${out.mcSupervisor === "required" ? " *" : ""}</label><input id="f-mcSupervisor" name="mcSupervisor" data-keyboard="text" inputmode="none" autocomplete="off" placeholder="Quét thẻ MC hoặc nhập mã" value="${esc(outSupervisor?.id || "")}"></div>${demoMode() && !outSupervisor ? btn(`Dùng thẻ MC mẫu · ${Mock.mcStaff[0].id}`, "demo-mc-card") : ""}<p class="out-sup-status" role="status">${outSupervisor ? icon("check") + "Đã xác thực · " + esc(outSupervisor.id) + " · " + esc(outSupervisor.name) : icon("scan") + "Chưa quét mã MC giám sát"}</p></div>`;
    return (
      context(b) +
      `<dl class="detail-list"><div><dt>Sản lượng đạt / lỗi</dt><dd>${b.good ?? 0} / ${b.ng ?? 0} ${esc(unit)}</dd></div><div><dt>Số lượng bàn giao</dt><dd>${esc(F.qty(b.receivedQty ?? b.qty, b.qtyUnit))}</dd></div>${weightRow}</dl>${partialNote}${sup}${out.noteRequired ? noteField(true) : ""}<p class="context-note">Kết quả chỉ xem sau OUT. Bạn sẽ trở về danh sách để chọn Bag tiếp theo.</p>`
    );
  }
  const handoffFoot = (out) =>
    cancel() +
    `<button type="submit" class="btn primary" data-intent="out" id="confirm-out" ${out.mcSupervisor === "required" && !outSupervisor ? "disabled" : ""}>Xác nhận OUT</button>`;
  // MC supervisor code (scan or typed): never a Bag code, never the worker.
  function setSupervisor(code) {
    const b = bag(),
      out = Sevago.Config.outConfig(state, b),
      r = Sevago.Config.checkSupervisor(state, code);
    outSupervisor = r.ok ? r.mc : null;
    dialog.querySelector(".dialog-body").innerHTML =
      handoffBody(b, out) + '<p class="form-error" role="alert"></p>';
    dialog.querySelector(".dialog-foot").innerHTML = handoffFoot(out);
    if (!r.ok) {
      const el = dialog.querySelector(".form-error");
      if (el) el.textContent = r.message;
    }
    Sevago.Scan.audit(
      state,
      r.ok ? "out-supervisor" : "out-supervisor-failed",
      {
        bagId: b.id,
        code: r.ok ? r.mc.id : r.code,
      },
    );
    save();
    return r.ok;
  }

  function newRequest(type, reason = "") {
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
            )}<div class="fields">${field("Số lượng / Trọng lượng *", "amount", "", type === "solder" ? "text" : "number", type === "solder" ? Sevago.Format.weightInputAttrs() + " required" : 'min="1" step="1" required data-unit="viên"')}<div class="field"><label>Đơn vị · Hàm lượng · Màu</label><p id="material-meta">${type === "solder" ? Sevago.Format.WEIGHT_LABEL + " · 18K · Vàng" : "viên · Không áp dụng · Trắng"}</p></div></div>`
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
        `<dl class="detail-list"><div><dt>Trạng thái</dt><dd>${requestStatus[r.status]}</dd></div><div><dt>Ngày tạo</dt><dd>${new Date(r.at).toLocaleString("vi-VN")}</dd></div>${r.material ? `<div><dt>Nguyên liệu</dt><dd>${esc(r.material)} · ${esc(Sevago.Format.measure(r.amount, r.unit))}</dd></div>` : ""}<div><dt>Lý do</dt><dd>${esc(r.reason || r.note)}</dd></div></dl><p>${esc(r.note)}</p>${r.result ? `<p class="context-note">${esc(r.result)}</p>` : ""}${!["done", "rejected", "accept"].includes(r.status) ? `<div class="demo-sim">Mô phỏng phản hồi bộ phận phụ trách. Đây không phải quyền phê duyệt của công nhân.<div class="request-tools">${btn(r.status === "waiting" ? "Tiếp nhận mẫu" : "Hoàn tất xử lý mẫu", "request-advance", "", `data-id="${id}"`)}${btn("Từ chối mẫu", "request-reject", "", `data-id="${id}"`)}</div></div>` : ""}${r.status === "accept" ? (can("receiveMaterial") ? btn("Xác nhận đã nhận nguyên liệu", "request-accept", "primary", `data-id="${id}"`) : '<p class="context-note warning">Công nhân này chưa có quyền xác nhận tiếp nhận nguyên liệu.</p>') : ""}${r.status === "rejected" && r.block ? '<p class="context-note warning">Yêu cầu bị từ chối chưa giải phóng Bag. Cần MC xử lý tiếp.</p><div class="demo-sim">' + btn("Gửi lại bộ phận phụ trách", "request-retry", "", `data-id="${id}"`) + "</div>" : ""}`,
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
        // Blocked directly from ON: this PAUSE needs its own session.
        Sevago.Pause.ensure(b);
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
  /* ---------------- Đổi ca (separate from Đổi nhân viên) ---------------- */
  const shiftName = (id) => {
    const s = Mock.shifts.find((x) => x.id === id);
    return s ? `${s.name} · ${s.from}–${s.to}` : "—";
  };
  function shiftCheck() {
    const open = assigned().filter((b) => b.state !== "out"),
      by = (...st) => open.filter((b) => st.includes(b.state));
    return {
      open,
      running: by("on", "setup"),
      pause: by("pause"),
      pending: by("pending"),
      off: by("off"),
      waiting: by("ready", "in"),
    };
  }
  function showShiftChange() {
    const c = shiftCheck(),
      i = Mock.shifts.findIndex((x) => x.id === state.shiftId),
      next = Mock.shifts[(i + 1) % Mock.shifts.length];
    // Bag IDs only for in-progress states; waiting Bags as a count.
    const row = (label, list, tone = "", ids = true) =>
      `<div><dt>${label}</dt><dd class="${tone}">${list.length ? list.length + " Bag" + (ids ? " · " + list.map((b) => esc(b.id)).join(", ") : "") : "0"}</dd></div>`;
    showDialog(
      "Đổi ca",
      `<dl class="detail-list"><div><dt>Ca hiện tại</dt><dd>${esc(shiftName(state.shiftId))}</dd></div>${row("Đang ON / SETUP", c.running, c.running.length ? "warning" : "")}${row("Đang PAUSE", c.pause)}${row("Đang PENDING", c.pending)}${row("Chờ OUT", c.off)}${row("Chờ làm / chờ nhận", c.waiting, "", false)}</dl><p class="choice-heading">Ca mới</p>${choices(
        "shift",
        Mock.shifts
          .filter((x) => x.id !== state.shiftId)
          .map((x) => [x.id, shiftName(x.id)]),
        next.id,
      )}<p class="context-note">Không tự OFF, không chuyển quyền sở hữu Bag. Bag chưa hoàn thành vẫn thuộc ${esc(worker().name)}. Sau khi xác nhận, nhân viên ca mới tự nhập mã nhân viên.</p>${c.running.length ? '<p class="context-note warning" role="alert">Tạm dừng hoặc hoàn thành SETUP / ON trước khi bàn giao ca.</p>' : ""}`,
      `${btn("Hủy", "close")}<button type="submit" class="btn primary" ${c.running.length ? "disabled" : ""}>Xác nhận bàn giao ca</button>`,
      "shift-change",
      false,
      null,
    );
  }
  async function confirmShiftChange(nextId) {
    const c = shiftCheck(),
      from = state.shiftId;
    if (c.running.length)
      throw Error("Tạm dừng hoặc hoàn thành SETUP / ON trước khi bàn giao ca.");
    if (!Mock.shifts.some((x) => x.id === nextId) || nextId === from)
      throw Error("Chọn ca mới.");
    const ok = await commit(
      () => {
        state.shiftId = nextId;
        Sevago.Scan.audit(state, "shift-change", {
          from,
          to: nextId,
          openBags: c.open.map((b) => ({ id: b.id, state: b.state })),
        });
      },
      "",
      {
        guard: () => Services.auth.verify(state),
        key: `shift:${state.auth.sessionId}:${nextId}`,
      },
    );
    if (ok) endWorker("shift-change");
  }
  // Where production runs (recorded at ON / RESUME; used for machine conflicts).
  const station = () => ({
    deviceId: deviceInfo().deviceId || null,
    seat: deviceInfo().seat || null,
    machine: stationMachine(),
  });
  function account() {
    showDialog(
      "Tài khoản công nhân",
      `<dl class="detail-list"><div><dt>Họ tên / mã</dt><dd>${esc(worker().name)} · ${worker().id}</dd></div><div><dt>Vị trí</dt><dd>${esc(deviceInfo().wc || "—")} · Seat ${esc(deviceInfo().seat || "—")}</dd></div><div><dt>Ca</dt><dd>${esc(shiftName(state.shiftId))}</dd></div><div><dt>Tài khoản hệ thống</dt><dd>${esc(state.authSession?.account || "—")}</dd></div></dl><div class="account-menu">${[
        ["Danh sách Bag", "back"],
        ["Yêu cầu của tôi", "requests"],
        ["Lịch sử sản xuất", "history"],
        ["Năng suất cá nhân", "productivity"],
        ["Quản lý thiết bị", "devices"],
        ["Đổi nhân viên", "switch"],
        ["Đổi ca", "shift"],
        ["Khóa màn hình", "lock"],
        ["Đăng xuất hệ thống", "system-logout"],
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
      `<p class="context-note">${state.bags.length} Bag trong registry · ${assigned().length} Bag thuộc ${esc(worker().code)} · Tất cả là Demo Data. Dữ liệu lưu tại trình duyệt, không gửi đến MES thật.</p><div class="demo-options">${Sevago.DemoLayout.enabled(state) && state.demoLayoutBank?.length ? `<p class="choice-heading">Bộ dữ liệu đầy đủ · từng tình huống độc lập</p>${state.demoLayoutBank.map(b=>btn(b.demoScenarioLabel,"demo-layout-scene","",`data-id="${b.id}"`)).join("")}` : ""}${btn("Đổi trả Đá / Finding (Kho, KHSX, MC)", "ex-demo")}${btn("Cấu hình Kiosk / WC mẫu", "kiosk")}${btn(online() ? "Mô phỏng MES mất kết nối" : "Khôi phục MES mô phỏng", "toggle-online")}${btn("Giao dịch kế tiếp bị MES từ chối", "fail-next")}${btn("Tải danh sách lỗi", "list-failure")}${btn("Checklist OFF: đang tải", "demo-checklist", "", 'data-value="loading"')}${btn("Checklist OFF: lỗi tải", "demo-checklist", "", 'data-value="error"')}${btn("Checklist OFF: bình thường", "demo-checklist", "", 'data-value=""')}${btn("Mô phỏng phiên hệ thống hết hạn", "demo-auth-expire")}${btn("Đặt lại dữ liệu demo", "reset-confirm")}</div>${btn("Nạp ca QC · 6 chờ nhận / 2 chờ làm / 1 ON / 1 OUT", "receiving-case")}${btn("QC phân công 10 Bag · Tất cả chưa IN", "receiving-assigned-case")}${btn("Ca 20 Bag · MC bàn giao 3 đợt (5/7/8)", "demo-daily-20")}${btn("Mô phỏng quét mã Bag", "scan")}${btn("Nạp MC · 3 Bag Chờ OUT + dữ liệu cân", "demo-mc-case")}${btn("MC gửi dữ liệu nhầm công nhân", "demo-mc-wrong-receiver")}${btn("Xác nhận MC kế tiếp: 1 Bag bị MES từ chối", "demo-mc-fail-one")}${qcButton()}<h3>Nạp tình huống cho Bag ${esc((assigned().find((b) => b.id === selectedId) || assigned()[0])?.id || "—")}</h3><p class="sub">Thay trạng thái demo của Bag này và giải phóng các Bag đang hoạt động cùng công nhân. Chỉ dùng kiểm thử.</p><div class="choices">${["in", "ready", "setup", "on", "pause", "pending", "off"].map((s) => btn(labels[s], "scenario", "", `data-state="${s}"`)).join("")}</div>`,
      btn("Đóng", "close"),
      "",
      true,
    );
  }
  function kiosk() {
    showDialog(
      "Cấu hình thiết bị thử nghiệm",
      `<p class="context-note">Browser Fullscreen chỉ mở rộng trang. Kiosk khóa hệ điều hành cần cấu hình MDM / hệ điều hành thật; chưa được tích hợp.</p><p class="choice-heading">Trạm demo · Work Center (đổi trạm kết thúc phiên nhân viên)</p>${choices(
        "station",
        Object.entries(Mock.stations).map(([k, s]) => {
          const m = Mock.workCenters[s.wc];
          return [
            k,
            (m?.standardCode && m.standardCode !== s.wc
              ? m.standardCode + " · "
              : "") + (m?.standardName || s.wc),
          ];
        }),
        deviceInfo().wc,
      )}<p class="choice-heading">Mô hình Workcenter (dùng khi Work Center chưa khai báo Execution Mode)</p>${choices(
        "model",
        [
          ["HUMAN_MACHINE", "Người + máy"],
          ["HUMAN_ONLY", "Chỉ người"],
        ],
        state.settings.model,
      )}<label class="check"><input type="checkbox" name="kioskAuthorized" ${state.settings.kioskAuthorized !== false ? "checked" : ""}>Thiết bị Kiosk được cấp quyền · đăng nhập chỉ bằng mã nhân viên (tắt: yêu cầu mật khẩu)</label><label class="check"><input type="checkbox" name="demoMultiIn" ${state.settings.demoMultiIn ? "checked" : ""}>Cho phép Multi-IN mẫu (cần quyền công nhân)</label>${field("Giới hạn Bag đã tiếp nhận · Demo", "maxReceivedBags", state.settings.maxReceivedBags, "number", 'min="1" max="100" step="1" required')}<label class="check"><input type="checkbox" name="setup" ${state.settings.setup ? "checked" : ""}>Yêu cầu SETUP trước ON (quy tắc mẫu)</label><label class="check"><input type="checkbox" name="requireOutputScale" ${state.settings.requireOutputScale ? "checked" : ""}>Bắt buộc cân đầu ra trước OUT (quy tắc mẫu)</label><label class="check"><input type="checkbox" name="sound" ${state.settings.sound ? "checked" : ""}>Âm thanh quét mã</label>${field("Tự khóa sau số phút không thao tác", "idleMinutes", state.settings.idleMinutes, "number", 'min="1" max="120" step="1" required')}<p class="sub">Trạm / Seat do cấu hình thiết bị quyết định. Không có quyền cấu hình Admin Production trong demo.</p>`,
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
      // ON: every business task goes through "more-task", the single place that
      // checks Work Center configuration, permission and the PAUSE rule.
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
        ].includes(a)
      ) {
        el = { dataset: { id: a } };
        a = "more-task";
      }
      if (a.startsWith("ex-")) {
        await exchangeAction(a, el);
        return;
      }
      switch (a) {
        case "execution-quick": {
          const quick = Sevago.BusinessActions.quick(state, b).find(x => x.id === el.dataset.id);
          if (!quick) throw Error("Tác vụ không được phép ở trạng thái / quyền hiện tại.");
          if (quick.task === "broken-request") await startExchange(b, quick.type);
          else await action("more-task", { dataset: { id: quick.task } });
          break;
        }
        case "more":
          showDrawer(
            "Tác vụ khác",
            Sevago.Execution.more(executionContext()),
            btn("Đóng", "close"),
            "",
            selectedId,
            "more",
          );
          break;
        case "more-task": {
          // ON: the form opens directly; state and Timer are untouched. A task
          // configured to need PAUSE goes through the PAUSE confirmation (task
          // already selected) and its form opens right after.
          // PAUSE: same path as the Pause Action Center — the task is recorded
          // in the pause session, then its existing form opens.
          const id = el.dataset.id,
            option = Sevago.Pause.option(state, b, id);
          if (b.state === "on" && !Sevago.Pause.needsPause(state, b, option)) {
            openTaskForm(b, option.form);
            break;
          }
          if (
            b.state === "on" ||
            option.requiredNote ||
            option.requiredEvidence
          ) {
            showPause();
            dialog
              .querySelector(`.pause-option[data-value="${CSS.escape(id)}"]`)
              ?.click();
            break;
          }
          await commit(
            () =>
              Sevago.Pause.choose(state, b, id, "", Date.now(), option),
            "Đã ghi nhận tác vụ trong phiên PAUSE.",
            { afterSuccess: () => openPauseBusiness(id) },
          );
          break;
        }
        case "incoming":
          // Shared receiving entry (no header button since 15/12/2026): same
          // Smart Scan, plus the waiting-Bag list.
          beginReceivingSession();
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
          openExchange(bag(el?.dataset.id || selectedId));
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
        case "bi-remove":
        case "bi-close":
        case "rj-open":
        case "rj-back":
        case "rj-filter":
        case "rj-pick":
          receiveAction(a, el);
          break;
        case "off-step":
        case "off-next":
        case "off-prev":
        case "off-reason":
        case "off-child":
        case "off-check":
        case "off-checklist-retry":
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
        case "mc-batch":
          biz().mcConfirmationBatchId = el.dataset.id;
          renderMc();
          break;
        case "demo-mc-card":
          if (demoMode()) setSupervisor(Mock.mcStaff[0].id);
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
        case "mc-close":
          dismiss.request("button");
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
          scan(el.dataset.code);
          break;
        case "scan-demo-all":
          demoScanAll();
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
          dismiss.request("button");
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
        case "show-code":
          showDialog(
            "Mã sản phẩm",
            `<p class="code-full">${esc(el.dataset.code || "")}</p>`,
            btn("Đóng", "close"),
          );
          break;
        case "product-image":
          Sevago.ProductImages.open(b, {
            gallerySlot: el.closest("[data-product-media]"),
            dialog,
            showDialog,
            esc,
            btn,
            icon,
            state,
          });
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
          await startDirect(b, el);
          break;
        case "setup-done":
          if (b.state === "setup")
            await commit(() => {
              Core.assertMachine(state, b);
              stopSetup(b);
              b.startedAt = Date.now();
              b.runSince = Date.now();
              b.runStation = station();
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
              Core.assertMachine(state, b);
              if (b.pauseSession) b.pauseSession.endedAt = Date.now();
              stopPause(b);
              b.runSince = Date.now();
              b.runStation = station();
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
          if (b.state === "off") await handoff();
          break;
        case "return":
        case "material":
        case "solder":
        case "issue":
          newRequest(a);
          break;
        case "reject":
          if (b.state !== "in") throw Error("Chỉ từ chối IN trước khi nhận.");
          openReceive([b.id]);
          batchIn.reject = { code: "", category: "", query: "", note: "" };
          renderReceive();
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
          if (input.name === "pauseAction") {
            updatePauseModal();
            // The note / evidence field opens under the list: bring it into view.
            dialog
              .querySelector(".pause-extra:not([hidden]), .pause-evidence:not([hidden])")
              ?.scrollIntoView({ block: "end" });
          }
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
          $("#scale-weight").innerHTML =
            Sevago.Format.weightNumber(0) +
            ` <small class="weight-unit">${Sevago.Format.WEIGHT_LABEL}</small>`;
          $("#scale-status").textContent = "Đặt Bag lên cân rồi đọc";
          dialog.querySelector("[data-action=read-scale]").disabled = false;
          break;
        case "read-scale": {
          if (!scale.tared) throw Error("TARE trước khi đọc cân.");
          const value = Core.numeric(
              dialog.querySelector("[name=simWeight]").value,
              { precision: Sevago.Format.WEIGHT_PRECISION },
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
            value: Core.numeric(
              dialog.querySelector("[name=simWeight]").value,
              { precision: Sevago.Format.WEIGHT_PRECISION },
            ),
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
          Sevago.Scan.audit(state, "screen-lock", { reason: "manual" });
          loginCode = "";
          loginStatus = { state: "idle", message: "" };
          save();
          render();
          break;
        // Đổi nhân viên: end the Worker Session only, straight to Worker
        // Login. No confirmation popup, no previous-worker info, no auto
        // PAUSE / OFF — Bag states and timers are untouched.
        case "switch":
          switchWorker();
          break;
        case "shift":
          showShiftChange();
          break;
        case "display-settings":
          sysMenu(false);
          showDialog("Cỡ chữ & hiển thị", `<p>Chọn cách hiển thị dễ đọc với bạn. Tùy chọn được nhớ riêng cho từng mã nhân viên trên thiết bị này.</p><div class="display-options">${[ ["standard", "Tiêu chuẩn · Worker Standard", "Chữ rõ, ưu tiên không gian làm việc."], ["large", "Chữ lớn · Large Text", "Chữ và vùng chạm lớn hơn; nội dung dài cuộn riêng."] ].map(([mode, title, text]) => `<button type="button" class="btn" data-action="display-mode" data-mode="${mode}" aria-pressed="${Sevago.Display.mode() === mode}"><strong>${title}</strong><small>${text}</small><span class="display-current" ${Sevago.Display.mode() === mode ? "" : "hidden"}>✓ Đang dùng</span></button>`).join("")}</div>`);
          break;
        case "display-mode":
          Sevago.Display.setMode(el.dataset.mode);
          break;
        case "sys-menu":
          sysMenu(el.getAttribute("aria-expanded") !== "true");
          break;
        // Đăng xuất hệ thống: ends both sessions.
        case "logout":
        case "demo-station":
          $("#auth-account").value = el.dataset.value;
          $("#auth-password").value = Mock.accounts.find(
            (x) => x.account === el.dataset.value,
          ).password;
          await systemLogin();
          break;
        case "demo-worker":
          setLoginCode(el.dataset.value);
          document.querySelector('.login-form[data-form="login"]').requestSubmit();
          break;
        case "demo-station-change":
        case "system-logout":
          if (busy || batchBusy || mcBusy || authBusy)
            throw Error("Đang lưu giao dịch. Chờ hoàn tất rồi đăng xuất.");
          endSystem("logout");
          break;
        case "auth-toggle-password": {
          authShowPassword = !authShowPassword;
          const pw = $("#auth-password");
          if (pw) pw.type = authShowPassword ? "text" : "password";
          el.setAttribute("aria-pressed", authShowPassword);
          el.setAttribute(
            "aria-label",
            authShowPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu",
          );
          el.innerHTML = icon(authShowPassword ? "eyeOff" : "eye");
          break;
        }
        case "auth-keyboard": {
          const input = document.getElementById(el.dataset.target);
          if (input) {
            input.focus();
            Keyboard.open(input);
          }
          break;
        }
        case "demo-auth-expire":
          closeDialog();
          Services.auth.expire(state);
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
            "", false, selectedId, {closeOnOutsideClick:false},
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
        case "demo-layout-scene":
          if (worker().id !== state.demoLayoutBank?.[0]?.ownerId) throw Error("Đăng nhập công nhân Stone Check của bộ Demo để xem tình huống.");
          Sevago.DemoLayout.activate(state,el.dataset.id);selectedId=state.currentId;view="work";save();closeDialog();render();
          break;
        case "demo-checklist": {
          const x = assigned().find((b) => b.state === "on");
          if (!x) throw Error("Cần một Bag đang ON để mô phỏng checklist OFF.");
          if (el.dataset.value) x.checklistStatus = el.dataset.value;
          else delete x.checklistStatus;
          save();
          closeDialog();
          toast("Đã đổi trạng thái checklist mô phỏng của Bag " + x.id + ".");
          break;
        }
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
              const x =
                assigned().find((b) => b.id === (el.dataset.bag || selectedId)) ||
                assigned()[0];
              if (!x)
                throw Error("Không có Bag thuộc phạm vi để nạp tình huống.");
              const phase = el.dataset.state;
              delete x.pauseSession; // a new situation starts without old PAUSE tasks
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
        if (sessionError(e)) throw e;
        Sevago.Scan.audit(state, "login-failed", {
          code: String(code || "").trim(),
          reason: e.code || "system",
        });
        save();
        throw e;
      }
      // New Worker Session: no context of the previous worker survives.
      resetWorkerContext();
      state.auth = {
        authenticated: true,
        workerId: result.workerId,
        workspaceConfirmed: true,
        locked: false,
        lastActivity: Date.now(),
        loginAt: Date.now(),
        method: card ? "card" : "employee-code",
        sessionId: result.sessionId || null,
        authSessionId: state.authSession?.id || null,
        shiftId: state.shiftId,
      };
      Sevago.Scan.audit(state, "worker-login", {
        method: state.auth.method,
        mode: workerLoginMode,
      });
      // Restore from MES (Bag states, timers, requests come from the record).
      try {
        await Services.api.list(state);
        listError = "";
      } catch (e) {
        if (sessionError(e)) throw e;
        listError = "Không tải được danh sách Bag. Thử lại.";
      }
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
      workerLoginMode = "switch";
      closeDialog();
      view = "list";
      render();
    } catch (e) {
      if (sessionError(e)) {
        busy = false;
        handleSessionError(e);
        return;
      }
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
      if (type === "system-login") {
        await systemLogin();
        return;
      }
      if (type === "login") {
        await authenticate(loginCode);
        return;
      }
      if (type === "shift-change") {
        await confirmShiftChange(value("shift"));
        return;
      }
      if (type === "card") {
        await authenticate(value("card"), "", true);
        return;
      }
      if (type === "unlock") {
        try {
          // UNLOCK restores only the locked worker's session; it never
          // switches worker (use "Đổi nhân viên" for that).
          const result = await Services.auth.loginByCode(loginCode, state, {
            create: false,
          });
          if (result.workerId !== state.auth.workerId)
            throw Object.assign(Error("mismatch"), { code: "mismatch" });
          Services.auth.verify(state);
        } catch (e) {
          if (sessionError(e)) {
            handleSessionError(e);
            return;
          }
          Sevago.Scan.audit(state, "screen-unlock-failed", {
            reason: e.code || "system",
          });
          save();
          loginStatus = { state: "error", message: friendly(e) };
          render();
          return;
        }
        Sevago.Scan.audit(state, "screen-unlock", {});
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
        if (batchIn?.reject) await rejectIn();
        else await confirmReceive();
        return;
      }
      if (type === "off") {
        await submitOff();
        return;
      }
      if (type === "exchange") {
        await submitExchange();
        return;
      }
      if (type === "exchange-cancel") {
        await cancelExchange(value("reason"), value("note"));
        return;
      }
      if (type === "kiosk") {
        const idle = Core.numeric(value("idleMinutes"), {
          integer: true,
          min: 1,
          max: 120,
        });
        const nextStation = Mock.stations[value("station")],
          stationChanged = nextStation && nextStation.wc !== deviceInfo().wc;
        await commit(
          () => {
            if (stationChanged) {
              // Demo provisioning: the same kiosk is assigned another station.
              state.settings.device = {
                ...nextStation,
                deviceId: Mock.device.deviceId,
              };
              delete state.settings.deviceWc;
              delete state.settings.deviceSeat;
              Sevago.Scan.audit(state, "station-change", {
                wc: nextStation.wc,
              });
            }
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
          {
            local: true,
            guard: false,
            afterSuccess: () => {
              // A station account belongs to its station: sign in again.
              if (stationChanged && state.authSession?.station)
                endSystem(
                  "station-change",
                  "Đã đổi trạm. Đăng nhập bằng tài khoản của trạm mới.",
                );
              else if (stationChanged)
                endWorker(
                  "station-change",
                  "Đã đổi trạm sang " + nextStation.wc + ". Đăng nhập lại.",
                );
            },
          },
        );
        return;
      }
      if (modalBagId !== selectedId)
        throw Error("Ngữ cảnh Bag đã thay đổi. Đóng và mở lại thao tác.");
      const b = bag();
      Core.assertBag(state, b, "execute");
      if (type === "pause" || type === "pause-task") {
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
        if (
          ["on", "pause"].includes(b.state) &&
          !["process", "residual", "recovery", "mc"].includes(kind)
        )
          throw Error("Loại cân không áp dụng khi Bag đang ON / PAUSE.");
        if (kind === "output" && b.state !== "off")
          throw Error(
            "Cân đầu ra để bàn giao chỉ được lưu sau OFF trong luồng mẫu.",
          );
        if (scale.source === "manual") {
          if (!can("manualWeight") || !value("manualReason"))
            throw Error("Nhập tay cần quyền và lý do.");
          scale.value = Core.numeric(value("simWeight"), {
            precision: Sevago.Format.WEIGHT_PRECISION,
          });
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
            "Cân " +
              kind +
              " · " +
              Sevago.Format.weight(scale.value) +
              " · " +
              scale.source,
          );
        }, "Đã lưu cân demo · Chưa OUT.");
      } else if (type === "handoff") {
        const out = Sevago.Config.outConfig(state, b);
        if (out.missing) throw Error(out.message);
        if (
          b.state !== "off" ||
          b.blockingRequest ||
          out.weightMode === "mc" ||
          (out.weightMode === "station" && out.weighRequired && !b.weighing)
        )
          throw Error("Chưa đủ điều kiện bàn giao.");
        // Typed (not scanned) supervisor code is validated on submit too.
        const typed = value("mcSupervisor");
        if (
          typed &&
          typed.toUpperCase() !== outSupervisor?.id &&
          !setSupervisor(typed)
        )
          return;
        if (out.mcSupervisor === "required" && !outSupervisor)
          throw Error("Quét mã MC giám sát trước khi OUT.");
        if (out.noteRequired && !value("note"))
          throw Error("Nhập ghi chú OUT.");
        const sup = outSupervisor;
        await commit(
          () => {
            b.outAt = Date.now();
            b.outCheck = {
              at: b.outAt,
              workerId: worker().id,
              weightMode: out.weightMode,
              supervisorId: sup?.id || null,
              note: value("note") || "",
            };
            transition(
              b,
              "out",
              "Bàn giao · OUT" + (sup ? " · MC giám sát " + sup.id : ""),
            );
            view = "list";
            selectedId = null;
          },
          "Bag OUT thành công",
          {
            key: `out:${b.id}`,
            afterSuccess: async () => {
              outSupervisor = null;
              await refresh();
            },
          },
        );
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
              integer: !Sevago.Format.isWeightUnit(m.unit),
              min: Sevago.Format.isWeightUnit(m.unit)
                ? Number(Sevago.Format.WEIGHT_STEP)
                : 1,
              precision: Sevago.Format.WEIGHT_PRECISION,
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
    if (["ex-value", "ex-filter"].includes(e.target.name)) {
      exchangeInput(e.target);
      return;
    }
    if (e.target.id === "ex-search") {
      const c = exchangeFormCtx();
      dialog.querySelector(".ex-items").innerHTML = ExView.pickerRows(
        c,
        c.d.pieces[exForm.piece - 1],
        e.target.value,
      );
      return;
    }
    if (e.target.closest('[data-form^="request-"],[data-form=weigh]'))
      capturePauseDraft();
    if (e.target.closest(".auth-form")) {
      if (e.target.id === "auth-account") authAccount = e.target.value;
      if (authStatus.state === "error")
        authStatus = { state: "idle", message: "" };
      syncSystemLogin();
    }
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
    if (e.target.name === "rejectSearch" && batchIn?.reject) {
      batchIn.reject.query = e.target.value;
      const q = e.target.value.trim().toLowerCase();
      for (const o of dialog.querySelectorAll(".rj-option"))
        o.hidden = q && !o.textContent.toLowerCase().includes(q);
    }
    if (e.target.name === "mcSupervisor") {
      // Typed code: enable submit; the code is validated on submit.
      const sb = dialog.querySelector("#confirm-out");
      if (sb) sb.disabled = !e.target.value.trim() && !outSupervisor;
    }
    if (e.target.name === "rejectNote" && batchIn?.reject) {
      batchIn.reject.note = e.target.value;
      const r = Sevago.Config.inConfig(
          state,
          bag(batchIn.rows[0].bagId),
        ).reasons.find((x) => x.code === batchIn.reject.code),
        sb = dialog.querySelector("#confirm-reject-in");
      if (sb && r) sb.disabled = r.noteRequired && !e.target.value.trim();
    }
    if (
      ["note", "evidence"].includes(e.target.name) &&
      dialog.querySelector("#confirm-pause")
    )
      updatePauseModal();
    const offDraft = offBagId && state.offDrafts[offBagId];
    if (offDraft && ["offNg", "offNote"].includes(e.target.name)) {
      offDraft[{ offNg: "ng", offNote: "note" }[e.target.name]] =
        e.target.value;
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
  document.addEventListener("change", (e) => {
    if (e.target.id === "bag-search") {
      // Only the virtual keyboard's OK (synthetic change) commits a lookup;
      // a native change on blur must not open a Bag.
      if (!e.isTrusted) lookupSearch(e.target.value);
      return;
    }
    if (["ex-value", "ex-filter"].includes(e.target.name)) {
      exchangeInput(e.target);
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
    // Authentication Session expiry: lock out business actions, go to
    // Authentication Login. Bag states and timers are not touched.
    if (
      state.authSession &&
      Date.now() >= state.authSession.expiresAt &&
      !busy
    ) {
      endSystem("auth-expired", authMessages["auth-expired"]);
      return;
    }
    if (
      state.auth.authenticated &&
      !state.auth.locked &&
      Date.now() - state.auth.lastActivity > state.settings.idleMinutes * 60000
    ) {
      state.auth.locked = true;
      Sevago.Scan.audit(state, "screen-lock", { reason: "idle" });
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
        (el) => (el.textContent = Sevago.Execution.duration(runTime(bag(el.dataset.tableTimer)))),
      );
    document.querySelectorAll("[data-task-setup]").forEach(el => {
      const b = bag(el.dataset.taskSetup);
      if (b) el.textContent = Sevago.Execution.duration(setupTime(b));
    });
  }, 1000);
  const saving = document.createElement("div");
  saving.id = "saving";
  saving.hidden = true;
  saving.setAttribute("role", "status");
  saving.textContent = "Đang lưu giao dịch demo…";
  document.body.append(saving);
  render();
})();
