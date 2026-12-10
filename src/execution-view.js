/* V4 controlled execution components. This module renders UI; Core owns validation. */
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
      total: runTime(b) + setupTime(b) + pauseTime(b),
      ...wait,
    };
  }
  function timerText(c, type) {
    const m = metrics(c);
    return duration(m[type] || 0);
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
  function actionMap(c) {
    const { b, state } = c;
    return {
      in: [
        ["Từ chối IN", "reject"],
        ["Nhận Bag · IN", "receive"],
      ],
      ready: [
        ["Hướng dẫn kỹ thuật", "guide"],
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
        ["Xem lý do", "info"],
        ["Tiếp tục", "resume"],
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
        ["Thông tin Bag", "info"],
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
  function more(c) {
    const { btn, icon, esc, b } = c;
    const secondary = actionMap(c)?.[0]?.[1];
    const actions = [
      ["solder", "Cấp Solder", "package"],
      ["issue", "Báo phát sinh", "alert"],
      ["machine-issue", "Sự cố máy", "alert"],
      ["broken-request", "Khai báo đổi bể", "return"],
      ["mc-weigh", "Xác thực cân MC", "scale"],
      ["guide", "Hướng dẫn kỹ thuật", "book"],
    ].filter(([a]) => allowed(c, a) && a !== secondary);
    return `<p class="sub">Bag ${esc(b.id)} · Tác vụ theo công đoạn và quyền của bạn.</p><div class="execution-more-menu">${actions.map(([a, label, i]) => btn(icon(i) + esc(label), a)).join("") || "<p>Không có tác vụ bổ sung ở trạng thái hiện tại.</p>"}</div>`;
  }
  const fieldValue = (c, f) =>
    c.b[f.key] ?? c.op.values?.[f.key] ?? c.op[f.key];
  function page(c) {
    const { b, state, esc, icon, btn, badge, op, readOnly } = c,
      metricsData = metrics(c),
      incoming = Sevago.Core.assigned(state).filter(
        (x) => x.state === "in",
      ).length;
    const amount = Number(b.input || 0).toFixed(op.weightPrecision),
      isWarning = ["pause", "pending"].includes(b.state),
      standard = Number(op.standardMs || b.standardMs),
      validStandard = Number.isFinite(standard) && standard > 0;
    const fields = op.fields
      .filter(
        (f) =>
          fieldValue(c, f) !== undefined &&
          fieldValue(c, f) !== null &&
          fieldValue(c, f) !== "",
      )
      .slice(0, 2);
    let warning = !b.valid
      ? b.invalidReason
      : readOnly && b.state !== "out"
        ? `Đang thực hiện Bag ${c.other?.id}. Hoàn tất Bag đó trước khi gia công Bag này.`
        : isWarning
          ? b.reason
          : "";
    const mainActions =
      readOnly && b.state !== "out"
        ? [
            ["Thông tin Bag", "info"],
            ["Về danh sách", "back"],
          ]
        : actionMap(c);
    return `<main class="work exec-v4" data-state="${b.state}"><header class="bag-page-header">${btn('<span aria-hidden="true">←</span>', "back", "icon", 'aria-label="Về danh sách Bag"')}<h1>Bag ${esc(b.id)}</h1>${badge(b)}${btn('+ Nhận Bag <span class="receive-count">' + incoming + "</span>", "incoming", "quick-receive", 'aria-label="Nhận thêm Bag · ' + incoming + '"')}</header><div class="execution-progress">${stepper(c)}<p class="page-error" role="alert" hidden></p></div><section class="execution-surface" aria-label="Thông tin sản phẩm và thực thi"><div class="execution-product"><div class="execution-product-top"><button class="product-image" data-action="product-image" aria-label="Phóng to hình sản phẩm">${b.image ? `<img src="${esc(b.image)}" alt="${esc(b.name)}">` : icon("gem")}</button><div class="product-copy"><h2>${esc(b.name)}</h2><p class="product-item">${esc(b.item)}</p><p class="product-secondary">${esc(b.mo)} · ${esc(b.purity)} · ${esc(b.color)}</p>${btn("Thông tin Bag " + icon("chevron"), "info", "bag-info-button")}</div></div><dl class="bag-metrics"><div><dt>${b.receivedAt ? "Số lượng nhận" : "Số lượng bàn giao"}</dt><dd>${b.receivedQty ?? b.qty} <small>chiếc</small></dd></div><div><dt>${b.receivedAt ? "Trọng lượng IN" : "Trọng lượng OUT trước"}</dt><dd>${amount} <small>${esc(op.weightUnit)}</small></dd></div></dl></div><div class="execution-information"><div class="operation-heading"><h2>${esc(op.name)} · ${esc(b.wc)}</h2><p>${state.settings.model === "HUMAN_MACHINE" && op.machineId ? "Máy " + esc(op.machineId) : "Seat 08 · Chỉ người"}${fields.map((f) => " · " + esc(f.label) + ": " + esc(fieldValue(c, f)) + (f.unit ? " " + esc(f.unit) : "")).join("")}</p></div><div class="execution-clock"><p class="timer-label">THỜI GIAN THỰC THI</p><strong class="execution-timer" data-execution-timer="active">${duration(metricsData.active)}</strong><p class="timer-state ${isWarning ? "warning-text" : ""}">${esc(titles[b.state] + (isWarning && b.reason ? " · " + b.reason : ""))}</p><p class="execution-clock-detail">Gia công <span data-execution-timer="run">${duration(metricsData.run)}</span> · Thực tế <span data-execution-timer="total">${duration(metricsData.total)}</span></p></div><dl class="execution-time-metrics"><div><dt>Tạm dừng</dt><dd data-execution-timer="pause">${duration(metricsData.pause)}</dd></div><div><dt>Pending</dt><dd data-execution-timer="pending">${duration(metricsData.pending)}</dd></div><div><dt>Tiêu chuẩn</dt><dd>${validStandard ? duration(standard) : "—"}</dd></div></dl></div></section><div class="execution-quick-row" aria-label="Tác vụ Bag">${
      b.state !== "out" && !readOnly
        ? [
            ["weigh", "Cân Bag", "scale"],
            ["return", "Đổi trả", "return"],
            ["material", "Cấp NVL", "package"],
          ]
            .filter(([a]) => allowed(c, a))
            .map(([a, label, i]) => btn(icon(i) + label, a))
            .join("") +
          btn(
            '<span class="more-icon" aria-hidden="true">•••</span> Thêm',
            "more",
          )
        : `<p class="read-only-summary">${b.state === "out" ? `Đã OUT · ${b.good ?? 0} chiếc đạt · ${b.ng ?? 0} chiếc lỗi` : esc(warning || "Chỉ xem thông tin cho đến khi đủ điều kiện thực thi.")}</p>`
    }</div><div class="actions execution-action-bar">${mainActions.map(([t, a], i) => btn((i && a === "start" ? icon("play") : "") + t, a, i ? "primary" : "")).join("")}</div></main>`;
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
  };
})();
