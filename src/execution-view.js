/* V5 state-based execution components (V4 Chevron/Drawer kept). This module renders UI; Core owns validation. */
window.Sevago = window.Sevago || {};
Sevago.Execution = (() => {
  const duration = (ms) => {
    const n = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    return `${String(Math.floor(n / 3600)).padStart(2, "0")}:${String(Math.floor(n / 60) % 60).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  };
  const titles = {
    in: "Nhận Bag",
    ready: "Chưa bắt đầu sản xuất",
    setup: "Đang chuẩn bị",
    on: "Đang gia công",
    pause: "Đã tạm dừng",
    pending: "Chờ xử lý",
    off: "Đã kết thúc · Chờ bàn giao",
    out: "Đã bàn giao · Chỉ xem",
  };
  const weightNames = {
    input: "Đầu vào",
    output: "Đầu ra",
    recovery: "Thu hồi",
    residual: "Nguyên liệu dư",
    mc: "Cân MC",
  };
  const needsSetup = (b, state) =>
    Boolean(
      b.requiresSetup || state.settings.setup || b.setupMs || b.setupSince,
    );
  function metrics(c) {
    const { b, runTime, setupTime, pauseTime } = c,
      wait = Sevago.Core.waitTimes(b);
    return {
      active: runTime(b) + setupTime(b),
      run: runTime(b),
      setup: setupTime(b),
      total: runTime(b) + setupTime(b) + pauseTime(b),
      ...wait,
    };
  }
  function timerText(c, type) {
    const m = metrics(c);
    return duration(type === "stopped" ? m.pause + m.pending : m[type] || 0);
  }
  function stepper(c) {
    const { b, state, esc, icon } = c,
      setup = needsSetup(b, state),
      codes = setup
        ? ["IN", "SETUP", "ON", "OFF", "OUT"]
        : ["IN", "ON", "OFF", "OUT"];
    let phase =
      b.state === "in"
        ? "IN"
        : b.state === "ready"
          ? setup
            ? "SETUP"
            : "ON"
          : b.state === "setup"
            ? "SETUP"
            : ["on", "pause"].includes(b.state)
              ? "ON"
              : b.state === "pending"
                ? !b.receivedAt
                  ? "IN"
                  : b.beforePending === "setup"
                    ? "SETUP"
                    : "ON"
                : "OUT";
    const index = codes.indexOf(phase),
      ready = ["in", "ready", "off"].includes(b.state),
      warning = ["pause", "pending"].includes(b.state);
    return `<ol class="execution-chevron" aria-label="Tiến trình thực thi Bag" data-moving="false">${codes
      .map((code, i) => {
        const mode =
          b.state === "out" || i < index
            ? "completed"
            : i === index
              ? warning
                ? "warning"
                : ready
                  ? "ready"
                  : "current"
              : "upcoming";
        return `<li class="chevron-step" data-step="${code}" data-state="${mode}" ${i === index && b.state !== "out" ? 'aria-current="step"' : ""}><span class="chevron-inner"><span class="chevron-number" aria-hidden="true">${mode === "completed" ? icon("check") : i + 1}</span><strong>${code}</strong><span class="chevron-state">${mode === "ready" ? "Chưa bắt đầu" : mode === "warning" ? (b.state === "pause" ? "Tạm dừng" : "Chờ xử lý") : ""}</span><span class="sr-only">${esc(mode === "completed" ? "Đã hoàn thành" : mode === "current" ? "Đang thực hiện" : mode === "upcoming" ? "Sắp tới" : "")}</span></span></li>`;
      })
      .join("")}</ol>`;
  }
  // Business tasks that stop production. In ON they are reached only through
  // the Pause Action Center (PAUSE first, then the existing form opens).
  const pauseTasks = Sevago.Pause.catalog
    .filter((o) => o.form)
    .map((o) => [o.id, o.label, o.icon]);
  function actionMap(c) {
    const { b, state, other } = c;
    if (!b.valid || (c.readOnly && b.state !== "out"))
      return [
        ["Thông tin Bag", "info"],
        other && other.id !== b.id
          ? ["Mở Bag " + other.id, "open-bag", `data-id="${other.id}"`]
          : ["Về danh sách", "back"],
      ];
    return {
      in: [
        ["Từ chối IN", "reject"],
        ["Nhận Bag · IN", "receive"],
      ],
      ready: [
        [needsSetup(b, state) ? "Chuẩn bị · SETUP" : "Bắt đầu · ON", "start"],
      ],
      setup: [
        ["Báo phát sinh", "issue"],
        ["Bắt đầu · ON", "setup-done"],
      ],
      on: [
        ["Tạm dừng", "pause"],
        ["Kết thúc · OFF", "finish"],
      ],
      pause: [
        ["Thao tác khác", "pause-actions"],
        ["Tiếp tục sản xuất", "resume"],
      ],
      pending: [
        ["Thông tin Bag", "info"],
        ["Xem yêu cầu xử lý", "pending-request"],
      ],
      off: [
        ["Cân / Đối soát", "weigh"],
        ["Bàn giao · OUT", "handoff"],
      ],
      out: [
        ["Lịch sử Bag", "info"],
        ["Về danh sách", "back"],
      ],
    }[b.state];
  }
  function allowed(c, action) {
    const { b, state, can, readOnly, op } = c;
    if (action === "guide" || action === "info") return true;
    if (readOnly || b.state === "out") return false;
    if (!op.actions.includes(action)) return false;
    if (action === "weigh") return can("weigh");
    if (action === "mc-weigh") return can("weigh") && can("mcWeigh");
    if (action === "machine-issue")
      return (
        can("request") &&
        state.settings.model === "HUMAN_MACHINE" &&
        Boolean(op.machineId)
      );
    return can("request");
  }
  // Secondary tasks outside the main layout ("Tác vụ khác" / "Thao tác khác").
  // ON has none: stopping tasks go through the Pause Action Center.
  function more(c) {
    const { btn, icon, esc, b } = c;
    const primary = (actionMap(c) || []).map(([, a]) => a);
    const actions =
      b.state === "on"
        ? []
        : pauseTasks.filter(([a]) => allowed(c, a) && !primary.includes(a));
    const intro =
      b.state === "pause"
        ? "Bag đang PAUSE. Hoàn tất nghiệp vụ rồi chủ động bấm Tiếp tục sản xuất."
        : "Tác vụ theo công đoạn và quyền của bạn.";
    return `<p class="sub">Bag ${esc(b.id)} · ${intro}</p><div class="execution-more-menu">${actions.map(([a, label, i]) => btn(icon(i) + esc(label), a)).join("") || "<p>Không có tác vụ bổ sung ở trạng thái hiện tại.</p>"}</div>`;
  }
  // Pause Action Center body: 1 reason/task → 2 confirm PAUSE → 3 form → 4 worker resumes.
  function pauseCenter(c) {
    const { btn, icon, esc } = c;
    return `<div class="choice-group pause-choice-group"><input type="hidden" name="pauseAction" value=""><div class="choices pause-selection">${Sevago.Pause.options(
      c.state,
      c.b,
    )
      .map((o) =>
        btn(
          icon(o.icon) + esc(o.label),
          "choice",
          "",
          `data-value="${o.id}" aria-pressed="false"`,
        ),
      )
      .join("")}</div></div>`;
  }
  const fieldValue = (c, f) =>
    c.b[f.key] ?? c.op.values?.[f.key] ?? c.op[f.key];
  const facts = (rows) =>
    `<dl class="state-facts">${rows.map(([dt, dd, cls = ""]) => `<div class="${cls}"><dt>${dt}</dt><dd>${dd}</dd></div>`).join("")}</dl>`;
  // Right column: content changes with the execution state.
  function statePanel(c, m) {
    const { b, esc, icon, op, time, state } = c,
      standard = Number(op.standardMs || b.standardMs),
      std = Number.isFinite(standard) && standard > 0 ? duration(standard) : "",
      stopped = m.pause + m.pending;
    const panel = (tone, eyebrow, body) =>
      `<div class="state-panel" data-tone="${tone}"><p class="state-eyebrow">${eyebrow}</p>${body}</div>`;
    if (!b.valid)
      return panel(
        "warning",
        "Cần kiểm tra",
        `<p class="state-title">${esc(b.invalidReason || "Bag chưa hợp lệ.")}</p><p class="state-note">Liên hệ MC trước khi thực thi.</p>`,
      );
    if (c.readOnly && b.state !== "out")
      return panel(
        "neutral",
        "Chỉ xem",
        `<p class="state-title">Đang thực hiện Bag ${esc(c.other?.id)}</p><p class="state-note">Hoàn tất Bag đó trước khi gia công Bag này (quy trình tuần tự).</p>`,
      );
    switch (b.state) {
      case "in":
        return panel(
          "neutral",
          "Chờ nhận Bag",
          `<p class="state-title">Kiểm đếm và cân trước khi IN</p><ol class="state-checklist"><li>Đối chiếu mã Bag ${esc(b.id)}</li><li>Kiểm đếm ${b.qty} chiếc</li><li>Cân xác nhận ${Number(b.previousWeight ?? b.input ?? 0).toFixed(op.weightPrecision)} ${esc(op.weightUnit)}</li></ol>`,
        );
      case "ready":
        return panel(
          "ready",
          "Sẵn sàng sản xuất",
          `<p class="state-hero">${icon("check")}<span>Sẵn sàng sản xuất</span></p><p class="state-note">Đã IN lúc ${time(b.receivedAt)} · ${b.receivedQty ?? b.qty} chiếc${needsSetup(b, state) ? " · Công đoạn yêu cầu SETUP trước ON" : ""}${std ? " · Tiêu chuẩn " + std : ""}</p>`,
        );
      case "setup":
        return panel(
          "active",
          "Đang chuẩn bị · SETUP",
          `<p class="timer-label">Thời gian chuẩn bị</p><strong class="execution-timer" data-execution-timer="setup">${duration(m.setup)}</strong><p class="state-note">Hoàn tất chuẩn bị rồi bấm Bắt đầu · ON.</p>`,
        );
      case "on":
        return panel(
          "active",
          "Đang gia công · ON",
          `<p class="timer-label">Thời gian gia công</p><strong class="execution-timer" data-execution-timer="active">${duration(m.active)}</strong><p class="state-note">ON từ ${time(b.startedAt)}${std ? " · Tiêu chuẩn " + std : ""}${stopped ? ` · Đã dừng <span data-execution-timer="stopped">${duration(stopped)}</span>` : ""}</p>`,
        );
      case "pause":
        return panel(
          "warning",
          "Đang tạm dừng · PAUSE",
          `<p class="state-title">${esc(b.reason || "Chưa ghi lý do")}</p><p class="timer-label">Thời gian tạm dừng</p><strong class="execution-timer warning-text" data-execution-timer="pause">${duration(m.pause)}</strong><p class="state-note">Gia công đã chạy <span data-execution-timer="active">${duration(m.active)}</span> · Không tự tiếp tục</p>`,
        );
      case "pending": {
        const r = c.requests.find((r) => r.id === b.blockingRequest);
        const conditions = [
          [
            r
              ? `${esc(r.id)} · ${esc(r.title)} — ${esc(c.requestStatus[r.status] || r.status)}`
              : "Yêu cầu xử lý",
            false,
          ],
          ["Kết nối MES", c.online],
        ];
        return panel(
          "warning",
          "Chờ xử lý · PENDING",
          `<p class="state-title">${esc(b.reason || "Chờ bộ phận phụ trách")}</p><p class="state-note">Chờ <span data-execution-timer="pending">${duration(m.pending)}</span></p><p class="choice-heading">Điều kiện trước khi tiếp tục</p><ul class="state-conditions">${conditions.map(([t, ok]) => `<li data-ok="${ok}">${icon(ok ? "check" : "clock")}<span>${t}</span></li>`).join("")}</ul>`,
        );
      }
      case "off":
        return panel(
          "ready",
          "Đã kết thúc · Chờ bàn giao",
          facts([
            ["Đạt", `${b.good ?? 0} <small>chiếc</small>`],
            [
              "Lỗi",
              `${b.ng ?? 0} <small>chiếc</small>`,
              b.ng ? "is-warning" : "",
            ],
            ["Gia công", duration(m.active)],
          ]) +
            `<p class="state-note${!b.weighing && state.settings.requireOutputScale ? " warning-text" : ""}">${b.weighing ? `Cân đầu ra ${Number(b.weighing.output).toFixed(op.weightPrecision)} ${esc(op.weightUnit)} · Đã đối soát` : state.settings.requireOutputScale ? "Bắt buộc cân đầu ra trước khi OUT" : "Cân / đối soát nếu công đoạn yêu cầu"}</p>`,
        );
      case "out":
        return panel(
          "done",
          "Đã bàn giao · Chỉ xem",
          facts([
            ["Đạt", `${b.good ?? 0} <small>chiếc</small>`],
            ["Lỗi", `${b.ng ?? 0} <small>chiếc</small>`],
            ["Gia công", duration(m.active)],
          ]) +
            `<p class="state-note">OUT lúc ${time(b.outAt)}${stopped ? " · Tổng dừng " + duration(stopped) : ""}</p>`,
        );
    }
    return "";
  }
  function page(c) {
    const { b, state, esc, icon, btn, badge, op, readOnly } = c,
      m = metrics(c),
      incoming = Sevago.Receiving.incoming(state).length;
    const amount = Number(b.input || 0).toFixed(op.weightPrecision),
      fields = op.fields
        .filter((f) => ![undefined, null, ""].includes(fieldValue(c, f)))
        .slice(0, 2);
    const actions = actionMap(c) || [];
    const showMore =
      !readOnly &&
      ["ready", "setup", "off"].includes(b.state) &&
      more(c).includes("data-action=");
    const machine =
      state.settings.model === "HUMAN_MACHINE" && op.machineId
        ? "Máy " + esc(op.machineId)
        : "Chỉ người";
    return `<main class="work exec-v4 exec-v5" data-state="${b.state}"><header class="bag-page-header">${btn('<span aria-hidden="true">←</span>', "back", "icon", 'aria-label="Về danh sách Bag"')}<h1>Bag ${esc(b.id)}</h1>${badge(b)}${btn('+ Nhận Bag <span class="receive-count">' + incoming + "</span>", "incoming", "quick-receive", 'aria-label="Nhận thêm Bag · ' + incoming + '"')}</header><div class="execution-progress">${stepper(c)}<p class="page-error" role="alert" hidden></p></div><section class="execution-surface" aria-label="Thông tin sản phẩm và thực thi"><div class="execution-product"><div class="execution-product-top"><button class="product-image" data-action="product-image" aria-label="Phóng to hình sản phẩm">${b.image ? `<img src="${esc(b.image)}" alt="${esc(b.name)}">` : icon("gem")}</button><div class="product-copy"><h2>${esc(b.name)}</h2><p class="product-item">${esc(b.item)}</p><p class="product-secondary">${esc(b.mo)} · ${esc(b.purity)} · ${esc(b.color)}</p></div></div><dl class="bag-metrics"><div><dt>${b.receivedAt ? "Số lượng" : "SL bàn giao"}</dt><dd>${b.receivedQty ?? b.qty} <small>chiếc</small></dd></div><div><dt>${b.receivedAt ? "Trọng lượng IN" : "TL OUT trước"}</dt><dd>${amount} <small>${esc(op.weightUnit)}</small></dd></div>${btn("Thông tin Bag " + icon("chevron"), "info", "bag-info-button")}</dl><div class="product-guide">${icon("book")}<div><strong>Hướng dẫn kỹ thuật</strong><p>${esc(b.technical || "Chưa có hướng dẫn kỹ thuật.")}</p></div>${btn("Xem " + icon("chevron"), "guide", "guide-button", 'aria-label="Xem hướng dẫn kỹ thuật"')}</div></div><div class="execution-information"><div class="operation-heading"><div><h2>${esc(op.name)} · ${esc(b.wc)}</h2><p>${machine}${fields.map((f) => " · " + esc(f.label) + ": " + esc(fieldValue(c, f)) + (f.unit ? " " + esc(f.unit) : "")).join("")}</p></div>${showMore ? btn('<span class="more-icon" aria-hidden="true">•••</span>Tác vụ khác', "more", "more-button") : ""}</div>${statePanel(c, m)}</div></section><div class="actions execution-action-bar" data-count="${actions.length}">${actions.map(([t, a, attrs = ""], i) => btn((["start", "resume"].includes(a) ? icon("play") : a === "pause" ? icon("pause") : "") + t, a, i === actions.length - 1 ? "primary" : "", attrs)).join("")}</div></main>`;
  }
  function info(c) {
    const { b, esc, badge, op, time } = c,
      m = metrics(c),
      kv = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`,
      records = b.weights || [];
    const materialRecords = c.requests.filter(
      (r) => r.bagId === b.id && r.material,
    );
    const sections = [
      [
        "general",
        "Thông tin chung",
        `<dl class="detail-list">${kv("Mã Bag", esc(b.id))}${kv("Trạng thái", badge(b))}${b.reason ? kv("Lý do / ghi chú chờ", esc(b.reason)) : ""}${kv("Sản phẩm", esc(b.name))}${kv("Item / MO", esc(b.item) + "<br>" + esc(b.mo))}${kv("Công đoạn", esc(b.wc) + " · " + esc(op.name))}${kv("Số lượng nhận", String(b.receivedQty ?? b.qty) + " chiếc")}${kv("Trọng lượng IN", Number(b.input || 0).toFixed(op.weightPrecision) + " " + esc(op.weightUnit))}${kv("Hàm lượng / Màu", esc(b.purity) + " · " + esc(b.color))}</dl>`,
      ],
      [
        "materials",
        "Nguyên vật liệu",
        materialRecords.length
          ? materialRecords
              .map(
                (r) =>
                  `<p>${esc(r.material)} · ${r.amount} ${esc(r.unit)} · ${esc(c.requestStatus[r.status] || r.status)}</p>`,
              )
              .join("")
          : '<p class="sub">Chưa có danh sách định mức nguyên liệu chính thức cho Bag này.</p>',
      ],
      [
        "technical",
        "Thông tin kỹ thuật",
        `<p>${esc(b.technical)}</p><p class="sub">${esc(b.productionNote)}</p><dl class="detail-list">${op.fields.map((f) => kv(esc(f.label), fieldValue(c, f) !== undefined ? esc(fieldValue(c, f)) + " " + esc(f.unit || "") : "—")).join("")}</dl>`,
      ],
      [
        "history",
        "Lịch sử sản xuất",
        `<dl class="detail-list">${kv("IN / ON", time(b.receivedAt) + " / " + time(b.startedAt))}${kv("OFF / OUT", time(b.offAt) + " / " + time(b.outAt))}${kv("Gia công", duration(m.run))}${kv("Tạm dừng / Pending", duration(m.pause) + " / " + duration(m.pending))}${m.legacy ? kv("Chờ gộp trước V4", duration(m.legacy) + " · Chưa đủ dữ liệu tách loại") : ""}</dl><ol class="timeline">${b.events
          .slice()
          .reverse()
          .map(
            (e) => `<li><time>${time(e.at)}</time><p>${esc(e.text)}</p></li>`,
          )
          .join("")}</ol>`,
      ],
      [
        "weights",
        "Lịch sử cân",
        records.length
          ? records
              .slice()
              .reverse()
              .map(
                (w) =>
                  `<div class="weight-history-row"><strong>${Number(w.value).toFixed(op.weightPrecision)} ${esc(op.weightUnit)} · ${esc(weightNames[w.type] || w.type)}</strong><small>${time(w.at)} · ${w.source === "manual" ? "Nhập tay có lý do" : "Cân mô phỏng"}</small>${w.reason ? `<p>${esc(w.reason)}</p>` : ""}</div>`,
              )
              .join("")
          : '<p class="sub">Chưa có bản ghi cân.</p>',
      ],
      [
        "issues",
        "Phát sinh",
        c.requests
          .filter((r) => r.bagId === b.id)
          .map(
            (r) =>
              `<div class="weight-history-row"><strong>${esc(r.id)} · ${esc(r.title)}</strong><p>${esc(r.reason || r.note)} · ${esc(c.requestStatus[r.status] || r.status)}</p></div>`,
          )
          .join("") || '<p class="sub">Chưa có phát sinh.</p>',
      ],
    ];
    return `<nav class="drawer-section-links" aria-label="Nhóm thông tin Bag">${sections.map(([id, title]) => `<button type="button" data-action="drawer-section" data-section="${id}">${title}</button>`).join("")}</nav>${sections.map(([id, title, body]) => `<section class="drawer-section" id="bag-section-${id}"><h3>${title}</h3>${body}</section>`).join("")}`;
  }
  return {
    page,
    stepper,
    more,
    info,
    duration,
    metrics,
    timerText,
    allowed,
    needsSetup,
    pauseCenter,
    pauseTasks,
  };
})();
