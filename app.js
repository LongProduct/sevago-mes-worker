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
    receivingBagId = null,
    receivingFormState = null,
    receivingDrafts = {},
    pauseFormContext = null,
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
  const badge = (b) =>
    `<span class="badge ${b.state === "out" ? "success" : ["pause", "pending", "off"].includes(b.state) ? "warning" : ["ready", "setup", "on"].includes(b.state) ? "accent" : ""}">${esc(labels[b.state])}</span>`;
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
    if (receivingBagId && receivingFormState)
      receivingDrafts[receivingBagId] = receivingFormState;
    Keyboard.close();
    if (dialog.open) dialog.close();
    dialog.innerHTML = "";
    modalBagId = null;
    drawerState = null;
    pauseFormContext = null;
    receivingBagId = null;
    receivingFormState = null;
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
    { local = false, guard = true, afterSuccess = null } = {},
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
  function header() {
    return `<header class="topbar"><div class="top-left"><div class="brand">SEVAGO<small>Thực thi sản xuất</small></div><div class="location"><strong>XSX · Line 01 · B4</strong><small>Seat 08${state.settings.model === "HUMAN_MACHINE" ? " · M-1233" : " · Chỉ người"}</small></div></div>${btn(icon("scan") + "Quét mã Bag", "scan", "scan-button")}<div class="worker">${fullViewButton()}${btn(icon("bell"), "notifications", "icon", 'aria-label="Thông báo"')}<button class="profile" data-action="account"><span><strong>${esc(worker().name)}</strong><small>${worker().id} · Công nhân</small></span>${icon("user")}</button></div></header>`;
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
    const done = assigned().filter((b) => b.state === "out"),
      good = done.reduce((s, b) => s + (b.good || 0), 0);
    return `<footer class="footer list-footer"><span class="today-total"><strong>${done.length} Bag</strong> đã bàn giao · <strong>${good} chiếc</strong> đạt</span><span class="footer-sep" aria-hidden="true"></span><span class="footer-count">Tổng <strong id="visible-count">${visibleCount()}</strong></span>${systemFooter()}<button type="button" class="footer-demo" data-action="demo">Chế độ thử · v3</button></footer>`;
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
      return `<footer class="footer system-footer">${systemFooter()}<button type="button" class="footer-demo" data-action="demo">Chế độ thử · v5</button></footer>`;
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
  function authView() {
    if (state.auth.locked)
      return `<main class="auth-wrap"><section class="auth-panel"><div class="brand">SEVAGO</div><h1>Màn hình đã khóa</h1><p>${esc(worker().name)} · Seat 08. Phiên Bag và thời gian được giữ lại.</p>${!online() ? btn("Khôi phục MES mẫu", "auth-reconnect") : ""}<form data-form="unlock" novalidate>${field("Mật khẩu", "password", "", "password", "required")}<p class="page-error" role="alert"></p>${submit("Mở khóa")}</form><p class="sub">Mật khẩu demo: 123456</p></section></main>`;
    if (state.auth.authenticated)
      return `<main class="auth-wrap"><section class="auth-panel"><span class="eyebrow">Vị trí đã cấu hình trên thiết bị</span><h1>Chào ${esc(worker().name)}</h1><dl class="detail-list"><div><dt>Xưởng / Line</dt><dd>XSX · Line 01</dd></div><div><dt>Workcenter / Seat</dt><dd>B4 · Seat 08</dd></div><div><dt>Máy được phân công</dt><dd>${state.settings.model === "HUMAN_MACHINE" ? "M-1233" : "Không áp dụng"}</dd></div><div><dt>Thiết bị</dt><dd>Cân & Scanner mô phỏng</dd></div></dl><p class="context-note">Kiểm tra vị trí làm việc trước khi tiếp nhận Bag.</p>${btn("Xác nhận vị trí · Vào danh sách", "workspace", "primary")}${btn("Chuyển công nhân", "switch")}</section></main>`;
    return `<main class="auth-wrap"><section class="auth-panel"><div class="brand">SEVAGO<small>Worker Execution · Demo</small></div><h1>Đăng nhập ca làm</h1><p>Thiết bị tại XSX · Line 01 · B4 · Seat 08</p><form data-form="login" novalidate><div class="fields">${field("Mã nhân viên", "employee", "", "text", 'data-keyboard="code" required maxlength="20"')}${field("Mật khẩu", "password", "", "password", 'required maxlength="64"')}</div><div class="auth-tools">${btn("Hiện mật khẩu", "password-toggle")}${btn("Quét thẻ nhân viên", "employee-card")}</div><p class="page-error" role="alert"></p>${submit("Đăng nhập")}</form><p class="context-note">Tài khoản mẫu: <strong>NV001</strong> · Mật khẩu <strong>123456</strong>. Có thể nhập hoàn toàn bằng bàn phím trên màn hình.</p></section></main>`;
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
            `<tr tabindex="0" role="button" data-action="open-bag" data-id="${b.id}" aria-label="Mở Bag ${b.id}" class="${b.id === state.currentId && b.state !== "out" ? "current" : ""}"><td><strong class="bag-code">${b.id}${b.priority ? '<span class="priority-dot" title="Ưu tiên"> · Ưu tiên</span>' : ""}</strong><small class="row-sub">${b.wc} · ${b.item}</small></td><td data-label="Số lượng">${b.receivedQty ?? b.qty} chiếc</td><td data-label="Trạng thái">${b.valid ? badge(b) : '<span class="badge error">Cần kiểm tra</span>'}</td><td data-label="Thời gian làm"><span ${b.state === "on" ? `data-table-timer="${b.id}"` : ""}>${b.startedAt ? elapsed(runTime(b)) : "—"}</span><small class="row-sub">${b.startedAt ? "ON " + time(b.startedAt) : b.receivedAt ? "IN " + time(b.receivedAt) : "Chưa nhận"}</small></td><td data-label="Bàn giao">${time(b.outAt)}<small class="row-sub">${b.outAt ? b.good + " chiếc đạt" : "Chưa OUT"}</small></td><td class="row-chevron">${icon("chevron")}</td></tr>`,
        )
        .join("") ||
      '<tr><td colspan="6" class="table-empty">Không có Bag phù hợp. Xóa tìm kiếm hoặc chọn trạng thái khác.</td></tr>'
    );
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
    return `<main class="today list-page"><h1 class="sr-only">Danh sách Bag</h1><div class="list-toolbar"><div class="filters" role="tablist" aria-label="Trạng thái Bag">${tabs.map(tab).join("")}</div><div class="list-tools"><label class="table-search">${icon("search")}<input id="bag-search" data-keyboard="code" aria-label="Tìm mã Bag hoặc sản phẩm" placeholder="Tìm Bag…" inputmode="none" value="${esc(query)}">${btn(icon("backspace"), "clear-search", "icon", `aria-label="Xóa tìm kiếm"${query ? "" : " hidden"}`)}${btn(icon("keyboard"), "search-keyboard", "icon", 'aria-label="Mở bàn phím tìm kiếm"')}</label>${btn(icon("refresh"), "refresh", "icon", `aria-label="Làm mới danh sách"${listLoading ? " disabled" : ""}`)}${btn(icon("clipboard") + '<span class="label-long">Yêu cầu của tôi</span><span class="label-short" aria-hidden="true">Yêu cầu</span><span class="tab-count">' + requests + "</span>", "requests", "requests-button", `aria-label="Yêu cầu của tôi · ${requests} đang mở"`)}</div></div><p class="page-error" role="alert" hidden></p><div class="table-wrap">${listLoading ? '<div class="empty" role="status">Đang tải danh sách Bag…</div>' : listError ? `<div class="empty" role="alert"><p>${esc(listError)}</p>${btn("Thử lại", "refresh", "primary")}</div>` : `<table><thead><tr><th>Bag / Công đoạn</th><th>Số lượng</th><th>Trạng thái</th><th>Thời gian làm</th><th>Bàn giao</th><th aria-label="Mở Bag"></th></tr></thead><tbody id="bag-rows">${rowsHtml()}</tbody></table>`}</div></main>`;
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
      online: online(),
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
  async function refresh() {
    if (listLoading) return;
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
  function openBag(id, fromScan = false) {
    try {
      const b = bag(id);
      Core.assertBag(state, b);
      if (!b.valid && fromScan) throw Error(b.invalidReason);
      if (fromScan && b.state !== "out") {
        const other = Core.active(state);
        if (other && other.id !== b.id)
          throw Error(
            "Bạn đang thực hiện Bag " +
              other.id +
              ". Quay lại danh sách để xem Bag khác; chưa cho phép thực thi đồng thời.",
          );
      }
      selectedId = id;
      navigate("work");
      if (fromScan) toast("Đã mở Bag " + id + " · Chưa chuyển trạng thái.");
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
    if (drawerState?.kind?.startsWith("incoming")) {
      incomingScan(code);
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
  }
  function incomingRows() {
    return (
      Sevago.Receiving.incoming(state)
        .map((b) => {
          const p = Sevago.Receiving.policy(state, b);
          let problem = "";
          try {
            Core.assertReceive(state, b);
          } catch (e) {
            problem = e.message;
          }
          return `<article class="incoming-bag"><div><strong>Bag ${esc(b.id)}</strong><p>${esc(b.item)}</p><small>${esc(b.wc)} · ${b.qty} chiếc · ${Sevago.Receiving.format(b.previousWeight, p)} ${esc(p.unit)}</small><small>Phân công: ${b.assignedAt ? new Date(b.assignedAt).toLocaleString("vi-VN") : "Chưa có dữ liệu"}</small></div>${b.blockingRequest ? btn("Xem yêu cầu", "request-detail", "", `data-id="${b.blockingRequest}"`) : btn("Kiểm tra & Nhận", "incoming-select", "", `data-id="${b.id}" ${problem ? "disabled" : ""}`)}${problem ? `<p class="incoming-restriction">${esc(problem)}</p>` : ""}</article>`;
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
      `<p class="context-note">QC phân công chưa phải IN. Chỉ xác nhận sau khi kiểm tra Bag vật lý.</p><div class="incoming-tools">${btn(icon("scan") + "Quét Bag vật lý", "incoming-scan")}${qcButton()}</div><div class="incoming-bags">${incomingRows()}</div>`,
      btn("Đóng · Giữ Bag đang làm", "close"),
      "",
      selectedId,
      "incoming-list",
    );
  }
  function incomingReceive(id, scanned = false) {
    const target = bag(id);
    Core.assertReceive(state, target);
    const policy = Sevago.Receiving.policy(state, target);
    let draft = receivingDrafts[id];
    if (!draft || draft.revision !== (target.receivingRevision ?? 0))
      draft = Sevago.Receiving.create(target, policy);
    if (draft.source === "scale") draft.reading = null;
    if (scanned) {
      draft.code = id;
      draft.verification = "barcode";
    }
    const step = Number((10 ** -policy.precision).toFixed(policy.precision));
    showDrawer(
      "Kiểm tra tiếp nhận · " + id,
      context(target) +
        `<div class="receiving-assignment"><span>Được phân công · Chưa IN</span><span class="receiving-incoming-count">${Sevago.Receiving.incoming(state).length} Bag chờ nhận</span></div><dl class="receiving-reference"><div><dt>Số lượng bàn giao</dt><dd>${target.qty} chiếc</dd></div><div><dt>Trọng lượng bàn giao</dt><dd>${Sevago.Receiving.format(target.previousWeight, policy)} ${esc(policy.unit)}</dd></div></dl><div class="receiving-code"><span id="receiving-code-result">${draft.code === id ? "Đã đối chiếu mã" : "Cần đối chiếu mã Bag vật lý"}</span>${btn("Đúng mã Bag này", "receiving-visual")}</div><div class="fields">${field("Số lượng thực nhận *", "qty", draft.qty, "number", 'min="1" step="1" required data-unit="chiếc"')}${field("Trọng lượng cân thực tế" + (policy.weightRequired ? " *" : ""), "weight", draft.weight, "number", `min="0" step="${step}" data-precision="${policy.precision}" data-unit="${esc(policy.unit)}" ${draft.source === "manual" ? "" : "readonly"}`)}</div><div class="receiving-scale"><p id="incoming-scale-status">${draft.source === "manual" ? "Nhập thủ công · Cần lý do" : "Lấy dữ liệu từ cân điện tử"}</p>${field("Giá trị đặt lên cân · Mô phỏng", "simIncomingWeight", draft.simWeight, "number", `min="0" step="${step}" data-precision="${policy.precision}" data-unit="${esc(policy.unit)}"`)}<div class="scale-controls">${btn("TARE", "incoming-tare")}${btn("Đọc cân IN", "incoming-read")}${policy.manualAllowed && !policy.requireScale && can("manualWeight") ? btn("Nhập thủ công", "incoming-manual") : ""}</div><div id="incoming-manual-reason" ${draft.source === "manual" ? "" : "hidden"}>${field("Lý do nhập cân thủ công *", "manualReason", draft.manualReason)}</div></div><div class="receiving-difference">Chênh lệch <strong id="receiving-delta">—</strong></div><div class="receiving-materials"><strong>Nguyên liệu / thông số bàn giao</strong><p>${esc(target.purity)} · ${esc(target.color)}${target.materials?.length ? " · " + target.materials.map((m) => esc(m.name || m.id)).join(", ") : " · Đối chiếu nguyên liệu trên Bag vật lý"}</p>${Core.operation(
          state,
          target,
        )
          .fields.map(
            (f) =>
              `<p>${esc(f.label)}: ${esc(target[f.key] ?? Core.operation(state, target).values?.[f.key] ?? "—")} ${esc(f.unit || "")}</p>`,
          )
          .join(
            "",
          )}</div><label class="check"><input type="checkbox" name="physical" ${draft.physical ? "checked" : ""}>Tôi đã nhận Bag vật lý và kiểm tra mã Bag.</label>${policy.materialCheckRequired ? `<label class="check"><input type="checkbox" name="materials" ${draft.materials ? "checked" : ""}>Đã kiểm tra nguyên liệu và thông số bàn giao.</label>` : ""}<div id="receiving-result" class="receiving-result" role="status"></div><div class="incoming-tools">${qcButton()}</div>`,
      btn("Quay lại", "incoming") +
        btn("Chưa đủ điều kiện nhận", "receiving-reject") +
        '<button type="submit" class="btn primary" id="confirm-receive" disabled>Xác nhận IN</button>',
      "incoming-receive",
      id,
      "incoming-receive",
    );
    receivingBagId = id;
    receivingFormState = draft;
    receivingDrafts[id] = draft;
    updateReceiving();
  }
  function updateReceiving() {
    if (
      !receivingBagId ||
      !receivingFormState ||
      !dialog.querySelector("[data-form=incoming-receive]")
    )
      return;
    const data = new FormData(dialog.querySelector("form"));
    for (const n of ["qty", "weight", "simIncomingWeight", "manualReason"])
      if (data.has(n))
        receivingFormState[n === "simIncomingWeight" ? "simWeight" : n] =
          String(data.get(n) || "");
    receivingFormState.physical = !!data.get("physical");
    receivingFormState.materials = !!data.get("materials");
    const result = Sevago.Receiving.evaluate(
      state,
      bag(receivingBagId),
      receivingFormState,
    );
    $("#receiving-delta").textContent =
      result.delta === null
        ? "—"
        : (result.delta > 0 ? "+" : "") +
          result.delta.toFixed(result.policy.precision) +
          " " +
          result.policy.unit;
    $("#receiving-result").classList.toggle("is-valid", result.ok);
    $("#receiving-result").innerHTML = result.ok
      ? "Đủ điều kiện tiếp nhận · Chưa IN"
      : result.messages.map((m) => "<p>" + esc(m) + "</p>").join("");
    $("#confirm-receive").disabled = !result.ok;
    receivingDrafts[receivingBagId] = receivingFormState;
  }
  function incomingScan(code) {
    try {
      if (receivingBagId) {
        if (code !== receivingBagId)
          throw Error(
            "Đang kiểm tra Bag " +
              receivingBagId +
              ". Quay lại danh sách chờ nhận để chọn Bag khác.",
          );
        receivingFormState.code = code;
        receivingFormState.verification = "barcode";
        $("#receiving-code-result").textContent = "Đã đối chiếu mã từ Barcode";
        updateReceiving();
        return;
      }
      const target = Sevago.Receiving.incoming(state).find(
        (b) => b.id === code,
      );
      if (!target)
        throw Error(
          "Mã không thuộc danh sách Bag chờ nhận trong phạm vi công nhân.",
        );
      incomingReceive(code, true);
    } catch (e) {
      error(e.message);
    }
  }
  function incomingScanForm() {
    showDrawer(
      "Quét Bag vật lý",
      field(
        "Mã Bag",
        "code",
        "",
        "text",
        'data-keyboard="code" required maxlength="30"',
      ) +
        '<p class="sub">Quét mã chỉ mở bước kiểm tra, không tự IN hoặc ON.</p>',
      btn("Quay lại", "incoming") + submit("Kiểm tra Bag"),
      "incoming-scan",
      selectedId,
      "incoming-scan",
    );
  }
  function receive() {
    incomingReceive(selectedId);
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
  function receivingReject() {
    const target = bag(receivingBagId);
    if (!target) return;
    updateReceiving();
    showDrawer(
      "Chưa đủ điều kiện nhận",
      context(target) +
        '<p class="context-note">Sử dụng yêu cầu kiểm tra / từ chối IN hiện có. Bag này chưa được IN, Bag đang sản xuất tiếp tục giữ nguyên.</p>' +
        choices("reason", [
          "Sai số lượng",
          "Sai trọng lượng",
          "Sai mã Bag",
          "Nguyên liệu không đúng",
          "Khác",
        ]) +
        noteField(),
      btn(
        "Quay lại kiểm tra",
        "receiving-return",
        "",
        `data-id="${target.id}"`,
      ) + submit("Gửi yêu cầu kiểm tra"),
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
  function showPause() {
    const b = bag(),
      paused = b.state === "pause";
    if (!["on", "pause"].includes(b.state))
      throw Error("Chỉ lựa chọn tác vụ khi đang ON hoặc PAUSE.");
    const tasks = b.pauseSession?.tasks || [];
    showDrawer(
      paused
        ? "Thao tác trong phiên PAUSE"
        : "Tạm dừng · Chọn lý do / nghiệp vụ",
      context(b) +
        `<p class="context-note">${paused ? "Bag vẫn đang PAUSE. Mở hoặc đổi tác vụ không tạo phiên dừng mới." : "Chỉ mở form sau khi xác nhận PAUSE đã lưu thành công."}</p>${paused && tasks.length ? `<div class="pause-task-history">${tasks.map((t) => `<p>${esc(t.label)} · ${esc({ draft: "Chưa hoàn thành", submitted: "Đã gửi yêu cầu", completed: "Hoàn tất", rejected: "Yêu cầu bị từ chối" }[t.status] || t.status)}</p>`).join("")}</div>` : ""}` +
        Sevago.Execution.pauseCenter(executionContext()) +
        noteField(),
      cancel() + submit(paused ? "Mở tác vụ" : "Xác nhận PAUSE"),
      paused ? "pause-task" : "pause",
      b.id,
      "pause-center",
    );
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
    const option = Sevago.Pause.option(state, b, actionId);
    if (!option.form) return;
    const ctx = { bagId: b.id, taskId: t.id, sessionId: b.pauseSession.id };
    if (["weigh", "mc-weigh"].includes(actionId)) {
      showWeigh();
      if (actionId === "mc-weigh") {
        dialog.querySelector("[name=weightType]").value = "mc";
        dialog
          .querySelectorAll("[data-value]")
          .forEach((x) =>
            x.setAttribute("aria-pressed", x.dataset.value === "mc"),
          );
      }
    } else if (actionId === "broken-request")
      newRequest("issue", "Sản phẩm lỗi");
    else if (actionId === "machine-issue") newRequest("issue", "Sự cố máy");
    else newRequest(actionId);
    pauseFormContext = ctx;
    restorePauseDraft();
  }
  function showFinish() {
    const b = bag();
    if (b.blockingRequest) {
      error("Yêu cầu chặn Bag chưa được xử lý.");
      return;
    }
    showDialog(
      "Kết thúc công đoạn · OFF",
      context(b) +
        `<div class="fields">${field("Sản lượng đạt *", "good", b.receivedQty, "number", `min="0" max="${b.receivedQty}" step="1" required data-unit="chiếc"`)}${field("Sản lượng lỗi *", "ng", 0, "number", `min="0" max="${b.receivedQty}" step="1" required data-unit="chiếc"`)}${noteField()}</div><p class="sub">Luồng mẫu: đạt + lỗi = số lượng đã nhận. Có sản phẩm lỗi cần ghi chú.</p>`,
      cancel() + submit("Xác nhận OFF"),
      "finish",
    );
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
        .join("")}</div>`,
    );
  }
  function showDemo() {
    showDialog(
      "Chế độ thử nghiệm",
      `<p class="context-note">${state.bags.length} Bag trong registry · ${assigned().length} Bag thuộc ${esc(worker().code)} · Tất cả là Demo Data. Dữ liệu lưu tại trình duyệt, không gửi đến MES thật.</p><div class="demo-options">${btn(online() ? "Mô phỏng MES mất kết nối" : "Khôi phục MES mô phỏng", "toggle-online")}${btn("Giao dịch kế tiếp bị MES từ chối", "fail-next")}${btn("Tải danh sách lỗi", "list-failure")}${btn("Cấu hình Kiosk / WC mẫu", "kiosk")}${btn("Đặt lại dữ liệu demo", "reset-confirm")}</div>${btn("Nạp ca QC · 6 chờ nhận / 2 chờ làm / 1 ON / 1 OUT", "receiving-case")}${btn("QC phân công 10 Bag · Tất cả chưa IN", "receiving-assigned-case")}${qcButton()}<h3>Nạp tình huống cho Bag 381746438</h3><p class="sub">Thay trạng thái demo của Bag này và giải phóng các Bag đang hoạt động cùng công nhân. Chỉ dùng kiểm thử.</p><div class="choices">${["in", "ready", "setup", "on", "pause", "pending", "off"].map((s) => btn(labels[s], "scenario", "", `data-state="${s}"`)).join("")}</div>`,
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
      )}<label class="check"><input type="checkbox" name="demoMultiIn" ${state.settings.demoMultiIn ? "checked" : ""}>Cho phép Multi-IN mẫu (cần quyền công nhân)</label>${field("Giới hạn Bag đã tiếp nhận · Demo", "maxReceivedBags", state.settings.maxReceivedBags, "number", 'min="1" max="100" step="1" required')}<label class="check"><input type="checkbox" name="setup" ${state.settings.setup ? "checked" : ""}>Yêu cầu SETUP trước ON (quy tắc mẫu)</label><label class="check"><input type="checkbox" name="requireOutputScale" ${state.settings.requireOutputScale ? "checked" : ""}>Bắt buộc cân đầu ra trước OUT (quy tắc mẫu)</label><label class="check"><input type="checkbox" name="sound" ${state.settings.sound ? "checked" : ""}>Âm thanh quét mã</label>${field("Tự khóa sau số phút không thao tác", "idleMinutes", state.settings.idleMinutes, "number", 'min="1" max="120" step="1" required')}<p class="sub">Seat 08 được cấu hình cố định. Không có quyền cấu hình Admin Production trong demo.</p>`,
      cancel() + submit("Lưu cấu hình mẫu"),
      "kiosk",
    );
  }
  async function action(a, el) {
    if (busy) return;
    const b = bag();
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
        "reject",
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
          incomingList();
          break;
        case "incoming-select":
          incomingReceive(el.dataset.id);
          break;
        case "incoming-scan":
          incomingScanForm();
          break;
        case "drawer-section":
          dialog
            .querySelector("#bag-section-" + el.dataset.section)
            ?.scrollIntoView({
              block: "start",
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            });
          break;
        case "receiving-visual":
          receivingFormState.code = receivingBagId;
          receivingFormState.verification = "visual";
          $("#receiving-code-result").textContent = "Đã đối chiếu mã bằng mắt";
          updateReceiving();
          break;
        case "incoming-manual": {
          const target = bag(receivingBagId),
            p = Sevago.Receiving.policy(state, target);
          if (!can("manualWeight") || !p.manualAllowed || p.requireScale)
            throw Error("Không có quyền nhập cân thủ công.");
          receivingFormState.source = "manual";
          receivingFormState.reading = null;
          dialog.querySelector("[name=weight]").readOnly = false;
          $("#incoming-manual-reason").hidden = false;
          $("#incoming-scale-status").textContent =
            "Nhập thủ công · Bắt buộc lý do";
          updateReceiving();
          break;
        }
        case "incoming-tare":
          await Services.scale.tare(state);
          receivingFormState.tared = true;
          receivingFormState.reading = null;
          receivingFormState.source = "scale";
          receivingFormState.weight = "";
          receivingFormState.manualReason = "";
          if (dialog.querySelector("[name=manualReason]"))
            dialog.querySelector("[name=manualReason]").value = "";
          $("#incoming-manual-reason").hidden = true;
          dialog.querySelector("[name=weight]").value = "";
          dialog.querySelector("[name=weight]").readOnly = true;
          $("#incoming-scale-status").textContent =
            "Đã TARE · Đặt Bag lên cân rồi đọc.";
          updateReceiving();
          break;
        case "incoming-read": {
          if (!receivingFormState.tared)
            throw Error("TARE trước khi đọc cân IN.");
          const targetId = receivingBagId,
            p = Sevago.Receiving.policy(state, bag(targetId)),
            value = Core.numeric(receivingFormState.simWeight, {
              min: 0,
              precision: p.precision,
            });
          el.disabled = true;
          receivingFormState.reading = null;
          updateReceiving();
          $("#incoming-scale-status").textContent = "Đang chờ cân ổn định…";
          try {
            const reading = await Services.scale.read(state, value);
            if (receivingBagId !== targetId) break;
            receivingFormState.reading = reading;
            receivingFormState.source = "scale";
            receivingFormState.weight = reading.value.toFixed(p.precision);
            dialog.querySelector("[name=weight]").value =
              receivingFormState.weight;
            dialog.querySelector("[name=weight]").readOnly = true;
            $("#incoming-scale-status").textContent =
              "Ổn định · Dữ liệu cân mô phỏng";
            updateReceiving();
          } finally {
            if (el.isConnected) el.disabled = false;
          }
          break;
        }
        case "qc-assign":
          await Services.qc.assign(state, worker());
          break;
        case "receiving-reject":
          receivingReject();
          break;
        case "receiving-return":
          incomingReceive(el.dataset.id);
          break;
        case "broken-request":
          Core.assertBag(state, b, "execute");
          if (!Sevago.Execution.allowed(executionContext(), a))
            throw Error("Không có quyền khai báo đổi bể tại công đoạn này.");
          newRequest("issue", "Sản phẩm lỗi");
          break;
        case "mc-weigh":
          Core.assertBag(state, b, "execute");
          if (!can("mcWeigh")) throw Error("Không có quyền xác thực cân MC.");
          showWeigh();
          dialog.querySelector("[name=weightType]").value = "mc";
          dialog
            .querySelectorAll("[data-value]")
            .forEach((x) =>
              x.setAttribute("aria-pressed", x.dataset.value === "mc"),
            );
          break;
        case "close":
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
          openBag(el.dataset.id);
          break;
        case "filter":
          filter = el.dataset.filter;
          state.ui.filter = filter;
          state.ui.scroll = 0;
          save();
          render();
          break;
        case "clear-search":
          query = "";
          state.ui.query = "";
          save();
          render();
          break;
        case "search-keyboard":
          Keyboard.open($("#bag-search"));
          break;
        case "refresh":
          await refresh();
          break;
        case "scan":
          showScan();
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
        case "guide":
          showDrawer(
            "Hướng dẫn kỹ thuật",
            context(b) +
              `<p>${esc(b.technical)}</p><p class="context-note warning">Chưa có drawing / proto card chính thức. Không dùng hướng dẫn mẫu để sản xuất thật.</p><ol><li>Đối chiếu mã Bag và kiểm đếm trước IN.</li><li>Chuẩn bị đúng công đoạn, xác nhận ON.</li><li>Tạm dừng khi ngừng làm; gửi phát sinh nếu cần.</li><li>OFF → Đối soát → OUT theo cấu hình công đoạn.</li></ol>`,
          );
          break;
        case "product-image":
          showDialog(
            "Hình sản phẩm",
            `<div class="product-preview">${icon("gem")}</div><p class="context-note">Chưa có ảnh sản phẩm thật cho ${esc(b.item)}. Đây là ký hiệu nhận diện, không phải bản vẽ sản xuất.</p>`,
          );
          break;
        case "receive":
          if (b.state !== "in") throw Error("Bag không ở trạng thái chờ IN.");
          receive();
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
          if (b.state === "on") showFinish();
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
          receivingBagId = b.id;
          receivingFormState =
            receivingDrafts[b.id] ||
            Sevago.Receiving.create(b, Sevago.Receiving.policy(state, b));
          receivingReject();
          break;
        case "machine-issue":
          newRequest("issue", "Sự cố máy");
          break;
        case "pending-request":
          b.blockingRequest
            ? requestDetail(b.blockingRequest)
            : navigate("requests");
          break;
        case "choice": {
          const group = el.closest(".choice-group"),
            input = group.querySelector("input");
          input.value = el.dataset.value;
          group
            .querySelectorAll("button")
            .forEach((x) => x.setAttribute("aria-pressed", x === el));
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
          state.auth = Mock.makeSession();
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
              receivingDrafts = {};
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
    }
  }
  async function authenticate(code, password, card = false) {
    if (busy) return;
    busy = true;
    $("#saving").hidden = false;
    try {
      const result = card
        ? await Services.auth.card(code, state)
        : await Services.auth.authenticate(code, password, state);
      state.auth = {
        authenticated: true,
        workerId: result.workerId,
        workspaceConfirmed: false,
        locked: false,
        lastActivity: Date.now(),
      };
      state.currentId =
        Core.active(state)?.id || assigned().find((b) => b.state !== "out")?.id;
      selectedId = state.currentId;
      state.activeExecutionBagId = Core.active(state)?.id || null;
      save();
      closeDialog();
      view = "list";
      render();
    } catch (e) {
      error(e.message);
    } finally {
      busy = false;
      $("#saving").hidden = true;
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
        await authenticate(value("employee"), value("password"));
        return;
      }
      if (type === "card") {
        await authenticate(value("card"), "", true);
        return;
      }
      if (type === "unlock") {
        const result = await Services.auth.authenticate(
          worker().code,
          value("password"),
          state,
        );
        if (result.workerId !== state.auth.workerId)
          throw Error("Không đúng công nhân của phiên đang khóa.");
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
      if (type === "incoming-scan") {
        incomingScan(value("code"));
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
      if (type === "incoming-receive") {
        updateReceiving();
        const target = bag(receivingBagId),
          draft = receivingFormState,
          checked = Sevago.Receiving.evaluate(state, target, draft);
        if (!checked.ok) throw Error(checked.messages.join(" "));
        const id = target.id;
        await commit(
          () => {
            Sevago.Receiving.apply(state, target, draft);
            delete receivingDrafts[id];
          },
          "Đã IN Bag " + id + " · Đã nhận, chờ làm.",
          {
            guard: () => Core.assertReceive(state, bag(id)),
            afterSuccess: () => {
              showDrawer(
                "Đã nhận Bag " + id,
                '<p class="context-note success">Đã lưu IN thành công. Bag mới chờ làm, chưa ON. Bag đang sản xuất giữ nguyên trạng thái và Timer.</p>',
                btn("Nhận tiếp Bag khác", "incoming") + btn("Đóng", "close"),
                "",
                selectedId,
                "incoming-success",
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
      if (type === "receive") {
        throw Error("Tiếp nhận Bag qua Drawer kiểm tra và cân IN.");
      } else if (type === "start") {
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
        const id = value("pauseAction"),
          option = Sevago.Pause.option(state, b, id),
          note = value("note");
        if (id === "other" && !note) throw Error("Lý do khác cần ghi chú.");
        if (type === "pause" && b.state !== "on")
          throw Error("Bag đã đổi trạng thái, không tạo trùng PAUSE.");
        if (type === "pause-task" && b.state !== "pause")
          throw Error("Bag không ở PAUSE.");
        await commit(
          () => {
            if (type === "pause") {
              stopRunning(b);
              b.reason = option.label + (note ? " · " + note : "");
              b.pauseSince = Date.now();
              transition(b, "pause", "Tạm dừng · " + b.reason);
              Sevago.Pause.ensure(b);
            }
            Sevago.Pause.choose(state, b, id, note);
          },
          "Đã ghi nhận " +
            (type === "pause" ? "PAUSE" : "tác vụ trong phiên PAUSE") +
            ".",
          { afterSuccess: () => openPauseBusiness(id) },
        );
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
    if (e.target.closest("[data-form=incoming-receive]")) updateReceiving();
    if (e.target.closest('[data-form^="request-"],[data-form=weigh]'))
      capturePauseDraft();
    if (e.target.id === "bag-search") {
      query = e.target.value;
      state.ui.query = query;
      state.ui.scroll = 0;
      save();
      $("#bag-rows")?.replaceChildren();
      if ($("#bag-rows")) $("#bag-rows").innerHTML = rowsHtml();
      if ($("#visible-count")) $("#visible-count").textContent = visibleCount();
      const clear = $("[data-action=clear-search]");
      if (clear) clear.hidden = !query;
    }
    if (e.target.name === "simIncomingWeight") {
      if (receivingFormState) receivingFormState.reading = null;
      if ($("#incoming-scale-status"))
        $("#incoming-scale-status").textContent =
          "Giá trị đã đổi · Đọc lại cân IN.";
      updateReceiving();
    }
    if (e.target.name === "simWeight" && $("#scale-status")) {
      scale.stable = false;
      $("#scale-status").textContent =
        "Giá trị đã thay đổi · Đọc / xác nhận nhập tay lại";
    }
  });
  document.addEventListener("keydown", (e) => {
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
    closeDialog();
  });
  document.addEventListener("change", (e) => {
    if (e.target.closest("[data-form=incoming-receive]")) updateReceiving();
    else capturePauseDraft();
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
