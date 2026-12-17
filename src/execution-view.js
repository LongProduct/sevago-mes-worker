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
  const F = () => Sevago.Format;
  // Resolved Work Center configuration (ExecutionConfigurationResolver).
  const cfgOf = (c) => c.cfg || Sevago.Config.resolve(c.state, c.b);
  const qtyText = (b, v) => F().qty(v, b.qtyUnit);
  const wText = (c, v) => F().weight(v, c.op.weightUnit, c.op.weightPrecision);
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
  // Chevron modes are derived ONLY from the persisted Bag state, so motion
  // follows MES results (failed API → state restored → same modes; reload → same).
  const lastModes = {};
  const modeColors = {
    completed: "#dcece6",
    ready: "#f0f7f4",
    running: "#07554b",
    paused: "#f7d892",
    pending: "#dde3ea",
    upcoming: "#e9ecee",
  };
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
    const index = codes.indexOf(phase);
    // Mode of the current step per state (running = the only animated mode).
    const currentMode = {
      in: "ready",
      ready: "ready",
      setup: "running",
      on: "running",
      pause: "paused",
      pending: "pending",
      off: "ready",
    }[b.state];
    const currentLabel = {
      in: "Chờ nhận",
      ready: "Chờ bắt đầu",
      setup: "Đang SETUP",
      on: "Đang gia công",
      pause: "Tạm dừng",
      pending: "Đang chờ xử lý",
      off: "Chờ bàn giao",
    }[b.state];
    const previous = lastModes[b.id] || {},
      now = {};
    const html = codes
      .map((code, i) => {
        const mode =
          b.state === "out" || i < index
            ? "completed"
            : i === index
              ? currentMode
              : "upcoming";
        now[code] = mode;
        const from =
          previous[code] && previous[code] !== mode
            ? ` data-from="${previous[code]}" style="--prev-bg:${modeColors[previous[code]]}"`
            : "";
        const marker =
          mode === "completed"
            ? icon("check")
            : mode === "paused"
              ? icon("pause")
              : i + 1;
        const live = i === index && b.state !== "out";
        return `<li class="chevron-step" data-step="${code}" data-state="${mode}"${mode === "running" ? ' data-motion="running"' : ""}${from} ${live ? 'aria-current="step"' : ""}><span class="chevron-inner"><span class="chevron-number" aria-hidden="true">${marker}</span><strong>${code}</strong><span class="chevron-state">${live ? esc(currentLabel || "") : ""}</span><span class="sr-only">${esc(mode === "completed" ? "Đã hoàn thành" : mode === "upcoming" ? "Sắp tới" : "")}</span></span></li>`;
      })
      .join("");
    lastModes[b.id] = now;
    return `<ol class="execution-chevron" aria-label="Tiến trình thực thi Bag" data-moving="${b.state === "on" || b.state === "setup"}">${html}</ol>`;
  }
  // Business tasks (configured reasons that open a form), reached from the
  // "Tác vụ khác" drawer or the Pause Action Center.
  const pauseTasks = () =>
    Sevago.Pause.catalog
      .filter((o) => o.form)
      .map((o) => [o.id, o.label, o.icon]);
  function actionMap(c) {
    const { b, state, other } = c;
    // A waiting Bag viewed while another Bag is executed: refusing IN stays
    // possible (receiving itself goes through Quick Receive).
    if (b.valid && c.readOnly && b.state === "in" && other && other.id !== b.id)
      return [
        ["Từ chối IN", "reject"],
        ["Mở Bag " + other.id, "open-bag", `data-id="${other.id}"`],
      ];
    if (!b.valid || (c.readOnly && b.state !== "out"))
      return [
        ["Thông tin Bag", "info"],
        other && other.id !== b.id
          ? ["Mở Bag " + other.id, "open-bag", `data-id="${other.id}"`]
          : ["Về danh sách", "back"],
      ];
    // Standard action labels (one per state + Work Center configuration).
    // "Từ chối IN" lives in the IN modal next to "Xác nhận IN".
    const out = cfgOf(c).out;
    return {
      in: [["Tiếp nhận · IN", "receive"]],
      ready: [
        [needsSetup(b, state) ? "Bắt đầu SETUP" : "Bắt đầu · ON", "start"],
      ],
      setup: [
        ["Báo phát sinh", "issue"],
        ["Bắt đầu · ON", "setup-done"],
      ],
      on: [
        ["Tạm dừng · PAUSE", "pause"],
        ["Kết thúc · OFF", "finish"],
      ],
      pause: [
        ["Thao tác khác", "pause-actions"],
        ["Tiếp tục · RESUME", "resume"],
      ],
      pending: [
        ["Thông tin Bag", "info"],
        ["Xem yêu cầu xử lý", "pending-request"],
      ],
      // Station weighing only when the OUT configuration uses the scale.
      off:
        out.weightMode === "station"
          ? [
              ["Cân / Đối soát", "weigh"],
              ["Bàn giao · OUT", "handoff"],
            ]
          : [["Bàn giao · OUT", "handoff"]],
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
    // Station weighing after OFF only when the OUT config uses the scale.
    if (action === "weigh" && b.state === "off")
      return can("weigh") && cfgOf(c).out.weightMode === "station";
    if (action === "weigh") return can("weigh");
    if (action === "mc-weigh") return can("weigh") && can("mcWeigh");
    if (action === "machine-issue")
      return (
        can("request") && Boolean(cfgOf(c).machine.applicable && op.machineId)
      );
    return can("request");
  }
  // "Tác vụ khác" drawer. The "•••" button is always on screen; what the drawer
  // offers still follows Work Center configuration, permission and Bag state:
  //   READY / SETUP / OFF → tasks open their form ·
  //   ON    → "more-task" opens the form directly, Timer keeps running ·
  //   PAUSE → recorded in the pause session first ("more-task") ·
  //   IN / PENDING / OUT / read-only → no task, only the reason.
  function moreBlocked(c) {
    const { b, other } = c;
    if (b.state === "out")
      return "Bag đã OUT. Chỉ được xem dữ liệu và lịch sử.";
    if (!b.valid) return b.invalidReason || "Bag chưa hợp lệ.";
    if (other && other.id !== b.id)
      return `Đang thực hiện Bag ${other.id}. Hoàn tất Bag đó trước khi thao tác Bag này.`;
    if (b.state === "in") return "Tiếp nhận · IN trước khi thực hiện tác vụ.";
    if (b.state === "pending")
      return "Bag đang chờ xử lý yêu cầu. Chưa thực hiện được tác vụ khác.";
    return "";
  }
  function more(c) {
    const { btn, icon, esc, b, state } = c,
      blocked = moreBlocked(c),
      head = (text) => `<p class="sub">Bag ${esc(b.id)} · ${esc(text)}</p>`,
      menu = (rows) =>
        `<div class="execution-more-menu">${rows.join("") || "<p>Không có tác vụ bổ sung ở trạng thái hiện tại.</p>"}</div>`;
    if (blocked) return head(blocked);
    if (["on", "pause"].includes(b.state)) {
      const promoted = Sevago.BusinessActions.quick(state, b);
      const tasks = Sevago.Pause.options(state, b).filter(o => o.form).flatMap(o => {
        const moved = promoted.filter(a => a.task === o.id);
        if (!moved.length) return [o];
        // Promoting Stone must not hide Finding for a leader who may declare both.
        if (o.form === "broken-request") return Sevago.Exchange.types(state, b)
          .filter(type => !moved.some(a => a.type === type))
          .map(type => ({ ...o, action: "ex-start", type,
            label: "Khai báo đổi trả " + Sevago.Exchange.TYPES[type].label }));
        return [];
      });
      return (
        head(
          b.state === "on"
            ? "Đang gia công · ON"
            : "Bag đang PAUSE. Hoàn tất nghiệp vụ rồi chủ động bấm Tiếp tục sản xuất.",
        ) +
        menu(
          tasks.map((o) =>
            btn(
              icon(o.icon) + esc(o.label),
              o.action || "more-task",
              "",
              `data-id="${esc(o.id)}"${o.type ? ` data-type="${esc(o.type)}"` : ""}`,
            ),
          ),
        )
      );
    }
    const primary = (actionMap(c) || []).map(([, a]) => a);
    return (
      head("Tác vụ theo công đoạn và quyền của bạn.") +
      menu(
        pauseTasks()
          .filter(
            ([a]) =>
              allowed(c, a) &&
              !primary.includes(a) &&
              !Sevago.BusinessActions.catalog[a],
          )
          .map(([a, label, i]) => btn(icon(i) + esc(label), a)),
      )
    );
  }
  // Adaptive Pause Action Center. Layout follows the number of configured
  // reasons that apply (never a hardcoded count):
  //   1–4 → 2 columns · 5–8 → 4 columns · 9–12 → grouped by category ·
  //   > 12 → large modal with category filter + search.
  function pauseLayout(n) {
    return !n
      ? "empty"
      : n <= 4
        ? "small"
        : n <= 8
          ? "medium"
          : n <= 12
            ? "grouped"
            : "large";
  }
  function pauseCenter(c) {
    const { btn, icon, esc } = c,
      opts = Sevago.Pause.options(c.state, c.b),
      layout = pauseLayout(opts.length);
    if (!opts.length)
      return {
        layout,
        html: '<p class="pause-empty" role="status">Không có lý do tạm dừng phù hợp với công đoạn, trạng thái và quyền hiện tại. Liên hệ quản lý ca để cấu hình.</p>',
      };
    const option = (o) =>
      `<button type="button" class="pause-option" data-action="choice" data-value="${esc(o.id)}" aria-pressed="false" data-category="${esc(o.category || "Khác")}" data-search="${esc((o.label + " " + o.id + " " + (o.category || "")).toLowerCase())}">${icon(o.icon)}<span class="pause-option-label">${esc(o.label)}</span>${o.form ? "<small>Mở form nghiệp vụ</small>" : o.requiredNote ? "<small>Cần ghi chú</small>" : ""}</button>`;
    const grid = (list) =>
      `<div class="pause-grid">${list.map(option).join("")}</div>`;
    let body;
    if (layout === "small" || layout === "medium") body = grid(opts);
    else {
      // Frequent group first (admin configuration), then categories in order.
      const groups = [];
      const push = (name, o) => {
        let g = groups.find((x) => x.name === name);
        if (!g) groups.push((g = { name, items: [] }));
        g.items.push(o);
      };
      for (const o of opts)
        push(o.frequent ? "Thường dùng" : o.category || "Khác", o);
      body = groups
        .map(
          (g) =>
            `<section class="pause-group" data-group="${esc(g.name)}"><h3>${esc(g.name)}</h3>${grid(g.items)}</section>`,
        )
        .join("");
    }
    const categories = [...new Set(opts.map((o) => o.category || "Khác"))];
    const tools =
      layout === "large"
        ? `<div class="pause-tools"><label class="pause-search">${icon("search")}<input name="pauseSearch" data-keyboard="text" inputmode="none" placeholder="Tìm lý do…" aria-label="Tìm lý do tạm dừng" autocomplete="off"></label><div class="pause-filters" role="tablist" aria-label="Nhóm lý do">${["Tất cả", ...categories].map((cat, i) => `<button type="button" class="sd-chip" data-action="pause-filter" data-category="${esc(i ? cat : "")}" aria-pressed="${!i}">${esc(cat)}</button>`).join("")}</div></div>`
        : "";
    return {
      layout,
      html: `<div class="choice-group pause-choice-group" data-layout="${layout}"><input type="hidden" name="pauseAction" value="">${tools}<div class="pause-options">${body}</div></div>`,
    };
  }
  const fieldValue = (c, f) =>
    c.b[f.key] ?? c.op.values?.[f.key] ?? c.op[f.key];
  const facts = (rows) =>
    `<dl class="state-facts">${rows.map(([dt, dd, cls = ""]) => `<div class="${cls}"><dt>${dt}</dt><dd>${dd}</dd></div>`).join("")}</dl>`;
  // V6 · business actions resolved from config / state / permission, shown in place.
  function contextual(c) {
    const { btn, icon, esc } = c,
      list = c.contextActions || [];
    return list.length
      ? `<div class="context-actions" aria-label="Nghiệp vụ theo trạng thái">${list.map((x) => btn(icon(x.icon) + esc(x.label) + (x.count !== undefined ? `<span class="receive-count">${x.count}</span>` : ""), x.id, "context-action", `data-id="${esc(c.b.id)}"`)).join("")}</div>`
      : "";
  }
  // Right column: one timer per state; secondary times appear once in the strip.
  function panelQuickActions(c) {
    if (c.readOnly) return "";
    const actions = Sevago.BusinessActions.quick(c.state, c.b);
    return actions.length ? `<div class="execution-panel-actions">${actions.map(a => c.btn(c.icon(a.icon) + c.esc(a.label), "execution-quick", "execution-panel-action", `data-id="${c.esc(a.id)}"`)).join("")}</div>` : "";
  }
  function statePanel(c, m) {
    const { b, esc, icon, op, time, state } = c,
      standard = Number(op.standardMs || b.standardMs),
      std = Number.isFinite(standard) && standard > 0 ? standard : 0,
      // Raw MES display (e.g. "01:00") when the unit is not confirmed: shown
      // as-is and never used for overtime warnings.
      stdText = std ? duration(std) : b.standardTimeDisplay || "—";
    const panel = (tone, eyebrow, body, strip = "") =>
      `<div class="state-panel" data-tone="${tone}"><p class="state-eyebrow">${eyebrow}</p>${body}</div>${strip}`;
    // Time strip: never repeats the time shown as the big timer.
    // Zero Pending and a missing standard time carry no information: left out.
    const strip = (items) =>
      `<dl class="time-strip">${items.filter(Boolean).map(([label, value, attr = "", cls = ""]) => `<div class="${cls}"><dt>${label}</dt><dd ${attr}>${value}</dd></div>`).join("")}</dl>`;
    const pauseItem = [
        "Tạm dừng",
        duration(m.pause),
        'data-execution-timer="pause"',
      ],
      pendingItem = m.pending >= 1000 && [
        "Pending",
        duration(m.pending),
        'data-execution-timer="pending"',
      ],
      runItem = [
        "Gia công",
        duration(m.active),
        'data-execution-timer="active"',
      ],
      stdItem = stdText !== "—" && ["Tiêu chuẩn", stdText],
      startItem = b.startedAt && ["Bắt đầu", time(b.startedAt)];
    const live = '<span class="state-live" aria-hidden="true"></span>';
    const warnings = [];
    if (
      std &&
      m.active > std &&
      ["on", "pause", "pending", "off"].includes(b.state)
    )
      warnings.push(`Vượt thời gian tiêu chuẩn ${duration(m.active - std)}`);
    const warn = warnings.length
      ? `<p class="state-warning" role="status">${icon("alert")}${warnings.map(esc).join(" · ")}</p>`
      : "";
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
        `<p class="state-title">Đang thực hiện Bag ${esc(c.other?.id)}</p><p class="state-note">Hoàn tất Bag đó trước khi gia công Bag này (quy trình tuần tự).</p>` +
          (b.state === "off" ? contextual(c) : ""),
      );
    switch (b.state) {
      case "in": {
        // Simplified IN: barcode verified by Scan-first, then confirm only.
        const verified = Sevago.Scan.verified(state, b.id);
        return panel(
          "neutral",
          "Chờ nhận Bag",
          `<p class="state-title">${verified ? "Đã quét Barcode · Xác nhận IN" : "Quét mã Bag trước khi IN"}</p><p class="state-note">Bàn giao ${esc(qtyText(b, b.qty))} · ${esc(wText(c, b.previousWeight ?? b.input))}${cfgOf(c).in.mode === "mc-weight" ? " · Dùng trọng lượng do MC ghi nhận" : " · Không cần cân hoặc nhập lại khi IN"}${stdText !== "—" ? " · Tiêu chuẩn " + esc(stdText) : ""}</p>`,
        );
      }
      case "ready":
        return panel(
          "ready",
          "Sẵn sàng sản xuất",
          `<p class="state-hero">${icon("check")}<span>Sẵn sàng sản xuất</span></p><p class="state-note">Đã IN lúc ${time(b.receivedAt)} · ${esc(qtyText(b, b.receivedQty ?? b.qty))}${needsSetup(b, state) ? " · Công đoạn yêu cầu SETUP trước ON" : ""}${std ? " · Tiêu chuẩn " + stdText : ""}</p>`,
        );
      case "setup":
        return panel(
          "active",
          live + "Đang chuẩn bị · SETUP",
          `<strong class="execution-timer" data-execution-timer="setup">${duration(m.setup)}</strong><p class="state-note">Hoàn tất chuẩn bị rồi bấm Bắt đầu · ON.</p>`,
          strip([pauseItem, pendingItem, stdItem]),
        );
      case "on":
        return panel(
          "active",
          live + "Đang gia công · ON",
          `<strong class="execution-timer" data-execution-timer="active">${duration(m.active)}</strong>${warn}`,
          strip([startItem, pauseItem, pendingItem, stdItem]),
        );
      case "pause":
        return panel(
          "warning",
          "Đang tạm dừng · PAUSE",
          `<p class="state-title">${esc(b.reason || "Chưa ghi lý do")}</p><strong class="execution-timer warning-text" data-execution-timer="pause">${duration(m.pause)}</strong><p class="state-note">Xong việc thì bấm Tiếp tục · RESUME</p>${warn}`,
          strip([runItem, pendingItem, stdItem]),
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
          `<p class="state-title">${esc(b.reason || "Chờ bộ phận phụ trách")}</p><strong class="execution-timer warning-text execution-timer-md" data-execution-timer="pending">${duration(m.pending)}</strong><ul class="state-conditions">${conditions.map(([t, ok]) => `<li data-ok="${ok}">${icon(ok ? "check" : "clock")}<span>${t}</span></li>`).join("")}</ul>`,
          strip([runItem, pauseItem, stdItem]),
        );
      }
      case "off": {
        const out = cfgOf(c).out,
          outNote = out.missing
            ? [true, out.message]
            : out.weightMode === "none"
              ? [
                  false,
                  "OUT không yêu cầu cân" +
                    (out.mcSupervisor === "required"
                      ? " · Cần MC giám sát xác nhận"
                      : ""),
                ]
              : out.weightMode === "mc"
                ? [false, "OUT dùng trọng lượng MC xác nhận"]
                : b.weighing
                  ? [
                      false,
                      `Cân đầu ra ${wText(c, b.weighing.output)} · Đã đối soát`,
                    ]
                  : out.weighRequired
                    ? [true, "Bắt buộc cân đầu ra trước khi OUT"]
                    : [false, "Cân / đối soát nếu công đoạn yêu cầu"];
        return panel(
          "ready",
          "Đã kết thúc · Chờ bàn giao",
          facts([
            [
              "Đạt",
              `${b.good ?? 0} <small>${esc(F().qtyUnit(b.qtyUnit))}</small>`,
            ],
            [
              "Lỗi",
              `${b.ng ?? 0} <small>${esc(F().qtyUnit(b.qtyUnit))}</small>`,
              b.ng ? "is-warning" : "",
            ],
          ]) +
            contextual(c) +
            `<p class="state-note${outNote[0] ? " warning-text" : ""}">${esc(outNote[1])}</p>${warn}`,
          strip([runItem, pauseItem, pendingItem, stdItem]),
        );
      }
      case "out":
        return panel(
          "done",
          "Đã bàn giao · Chỉ xem",
          facts([
            [
              "Đạt",
              `${b.good ?? 0} <small>${esc(F().qtyUnit(b.qtyUnit))}</small>`,
            ],
            [
              "Lỗi",
              `${b.ng ?? 0} <small>${esc(F().qtyUnit(b.qtyUnit))}</small>`,
            ],
          ]) + `<p class="state-note">OUT lúc ${time(b.outAt)}</p>`,
          strip([runItem, pauseItem, pendingItem, stdItem]),
        );
    }
    return "";
  }
  // Dynamic technical specs: configured per operation, values from Bag / MES
  // operation values / stone BOM. Specs without data are skipped.
  function technicalSpecs(c) {
    const { b, op } = c,
      bom = Sevago.Mock.stoneBom(b.item);
    const fromBom = {
      "bom.codes": bom.length ? String(bom.length) : "",
      "bom.perPiece": bom.length
        ? String(bom.reduce((a, x) => a + x.perPiece, 0))
        : "",
      "bom.settings": [...new Set(bom.map((x) => x.setting))].join(", "),
    };
    return (op.technicalSpecs || [])
      .map((f) => {
        const v = f.from ? fromBom[f.from] : (b[f.key] ?? op.values?.[f.key]);
        return v === undefined || v === null || v === ""
          ? null
          : [f.label, String(v) + (f.unit ? " " + f.unit : "")];
      })
      .filter(Boolean)
      .slice(0, 6);
  }
  // Semantic execution intents → shared tokens (--exec-*) in styles.css.
  const intentIcons = {
    in: "packagePlus",
    setup: "settings",
    on: "play",
    pause: "pause",
    resume: "play",
    off: "stop",
    out: "arrow",
  };
  function intentOf(c, a) {
    if (a === "start") return needsSetup(c.b, c.state) ? "setup" : "on";
    return {
      receive: "in",
      "setup-done": "on",
      pause: "pause",
      resume: "resume",
      finish: "off",
      handoff: "out",
    }[a];
  }
  function page(c) {
    const { b, state, esc, icon, btn, op } = c,
      m = metrics(c);
    const cfg = cfgOf(c),
      Fm = F(),
      weightValue = b.receivedAt ? b.input : (b.previousWeight ?? b.input),
      amount = Fm.weightNumber(weightValue, op.weightUnit),
      fields = op.fields.filter(
        (f) => ![undefined, null, ""].includes(fieldValue(c, f)),
      );
    const actions = actionMap(c) || [];
    // Last button leads, except while OUT is still blocked by the required
    // weighing: then "Cân / Đối soát" leads. Buttons never change places.
    const out = cfg.out,
      weighFirst =
        b.state === "off" &&
        actions[0]?.[1] === "weigh" &&
        !out.missing &&
        out.weighRequired &&
        !b.weighing,
      lead = weighFirst ? 0 : actions.length - 1;
    // Machine only when the Work Center has / may have one.
    const machine = cfg.machine.applicable
      ? cfg.machine.id
        ? "Máy " + esc(cfg.machine.id)
        : "Máy chưa xác định"
      : cfg.executionMode.value === "HUMAN_ONLY" || !cfg.machine.applicable
        ? "Chỉ người"
        : "";
    // Only fields with data; the product code is already in the header.
    // Reference fields remain in info(); only operation-facing material fields here.
    const attrs = [
      ["Hàm lượng", b.purity],
      ["Màu nguyên liệu", b.color],
    ]
      .filter(([, v]) => !Fm.isNil(v))
      .map(([k, v]) => [k, esc(v)]);
    // BOM references are in Info; keep configured non-BOM operation parameters on screen.
    const specs = technicalSpecs({ ...c, op: { ...op, technicalSpecs: (op.technicalSpecs || []).filter(f => !f.from?.startsWith("bom.")) } });
    const title = b.name || b.item || b.id,
      longCode = String(b.item || "").length > 24;
    const opMeta = [
      cfg.wc.standardCode && cfg.wc.standardCode !== b.wc
        ? esc(cfg.wc.standardCode)
        : "",
      cfg.wc.productionUnit ? esc(cfg.wc.productionUnit) : "",
      cfg.wc.line ? esc(cfg.wc.line) : "",
      "WC " + esc(b.wc),
      cfg.wc.seat ? "Seat " + esc(cfg.wc.seat) : "",
      machine,
      ...fields.map(
        (f) =>
          esc(f.label) +
          ": " +
          esc(fieldValue(c, f)) +
          (f.unit ? " " + esc(f.unit) : ""),
      ),
    ].filter(Boolean);
    return `<main class="work exec-v4 exec-v5 exec-v6" data-state="${b.state}"><div class="execution-progress">${stepper(c)}<p class="page-error" role="alert" hidden></p></div><section class="execution-surface" aria-label="Thông tin sản phẩm và thực thi"><div class="execution-product product-v62"><header class="product-head"><div><h2${longCode && !b.name ? ' class="is-code"' : ""}>${esc(title)}</h2>${b.name && b.item ? `<button type="button" class="product-item code-chip" data-action="show-code" data-code="${esc(b.item)}" aria-label="Xem đầy đủ mã sản phẩm">${esc(b.item)}</button>` : !b.name && longCode ? `<button type="button" class="product-item code-chip" data-action="show-code" data-code="${esc(b.item)}">Xem đầy đủ mã</button>` : ""}</div>${btn("Thông tin Bag " + icon("chevron"), "info", "bag-info-button")}</header><div class="product-main"><dl class="product-attrs"${attrs.length ? "" : " hidden"}>${attrs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>${Sevago.ProductImages.panel(b, { esc, icon, state })}</div><dl class="bag-metrics"><div><dt>${b.receivedAt ? "Số lượng nhận" : "SL bàn giao"}</dt><dd>${Fm.isNil(b.receivedQty ?? b.qty) ? Fm.EMPTY : (b.receivedQty ?? b.qty)} <small>${esc(Fm.qtyUnit(b.qtyUnit))}</small></dd></div><div><dt>${b.receivedAt ? "Trọng lượng IN" : "TL OUT trước"}</dt><dd class="weight-value">${amount}${amount !== Fm.EMPTY ? ` <small class="weight-unit">${Fm.WEIGHT_LABEL}</small>` : ""}</dd></div></dl>${specs.length ? `<section class="tech-specs" aria-label="Thông số kỹ thuật"><h3>Thông số kỹ thuật</h3><dl>${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></section>` : ""}</div><div class="execution-information"><div class="operation-heading"><div><h2>${esc(cfg.wc.name)}</h2><p>${opMeta.join(" · ")}</p></div>${btn(icon("book"), "guide", "icon guide-button", 'aria-label="Hướng dẫn kỹ thuật" title="Hướng dẫn kỹ thuật"')}${btn('<span class="more-icon" aria-hidden="true">•••</span>', "more", "icon more-button", 'aria-label="Tác vụ khác"')}</div>${statePanel(c, m)}${panelQuickActions(c)}<div data-ex-bag-status>${Sevago.ExchangeView.bagStatus({s:state,esc,btn},b)}</div></div></section><div class="actions execution-action-bar" data-count="${actions.length}" data-layout="${weighFirst ? "first" : actions.length > 1 && actions.every(([, a]) => intentOf(c, a)) ? "split" : "primary"}">${actions
      .map(([t, a, attrs = ""], i) => {
        const intent = weighFirst && i !== lead ? "" : intentOf(c, a);
        return btn(
          (intent ? icon(intentIcons[intent]) : weighFirst && i === lead ? icon("scale") : "") +
            `<span>${t}</span>`,
          a,
          i === lead ? "primary" : "",
          (intent ? `data-intent="${intent}" ` : "") + attrs,
        );
      })
      .join("")}</div></main>`;
  }
  // Bag information drawer: one continuous, read-only scroll. Every former tab
  // is an always-visible section (no navigation buttons, tabs or accordions).
  const wcLine = (c) => {
    const w = cfgOf(c).wc;
    return [w.name, w.standardCode !== c.b.wc ? w.standardCode : "", c.b.wc]
      .filter(Boolean)
      .map(c.esc)
      .join(" · ");
  };
  function info(c) {
    const { b, esc, badge, op, time } = c,
      m = metrics(c),
      kv = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`,
      grid = (rows) => `<dl class="info-grid">${rows.join("")}</dl>`,
      none = (text) => `<p class="info-none">${text}</p>`,
      records = b.weights || [];
    const materialRecords = c.requests.filter(
      (r) => r.bagId === b.id && r.material,
    );
    const weightSource = (w) =>
      w.source === "manual"
        ? "Nhập tay có lý do"
        : w.source === "batch-companion"
          ? "IN kèm · giữ TL hiện tại"
          : String(w.source || "").startsWith("mc:")
            ? "Dữ liệu cân MC"
            : "Cân mô phỏng";
    const specs = technicalSpecs(c);
    const sections = [
      [
        "Thông tin sản phẩm",
        (Sevago.ProductImages?.info(b, c) || "") +
          grid(
            [
              ["Tên sản phẩm", b.name],
              ["Mã Item", b.item],
              ["Mã Item cũ", b.previousItem],
              ["Mã MO", b.mo],
              ["Hàm lượng", b.purity],
              ["Màu nguyên liệu", b.color],
              ["Loại Bag", b.bagType],
              ["Nhóm Bag", b.bagCategory],
            ]
              .filter(([, v]) => !F().isNil(v))
              .map(([k, v]) => kv(k, esc(v))),
          ),
      ],
      [
        "Thông tin chung",
        grid([
          kv("Mã Bag", esc(b.id)),
          kv("Trạng thái", badge(b)),
          ...(b.originalMesStatus
            ? [kv("Trạng thái gốc MES", esc(b.originalMesStatus))]
            : []),
          ...(b.dataLabel ? [kv("Nguồn dữ liệu", esc(b.dataLabel))] : []),
          kv("Công đoạn", wcLine(c)),
          ...(cfgOf(c).wc.productionUnit || cfgOf(c).wc.line
            ? [
                kv(
                  "Xưởng / Line",
                  [cfgOf(c).wc.productionUnit, cfgOf(c).wc.line]
                    .filter(Boolean)
                    .map(esc)
                    .join(" · "),
                ),
              ]
            : []),
          kv("Số lượng nhận", esc(qtyText(b, b.receivedQty ?? b.qty))),
          kv(
            "Trọng lượng IN",
            esc(
              wText(c, b.receivedAt ? b.input : (b.previousWeight ?? b.input)),
            ),
          ),
          ...(b.reason ? [kv("Lý do / ghi chú chờ", esc(b.reason))] : []),
        ]),
      ],
      [
        "Nguyên vật liệu",
        materialRecords.length
          ? `<ul class="info-list">${materialRecords.map((r) => `<li><strong>${esc(r.material)}</strong> · ${esc(F().measure(r.amount, r.unit))} · ${esc(c.requestStatus[r.status] || r.status)}</li>`).join("")}</ul>`
          : none(
              "Chưa có danh sách định mức nguyên liệu chính thức cho Bag này.",
            ),
      ],
      [
        "Thông tin kỹ thuật",
        `${b.technical ? `<p class="info-text">${esc(b.technical)}</p>` : b.productionNote || op.fields.length || specs.length ? "" : none("Chưa có thông tin kỹ thuật.")}${b.productionNote ? `<p class="info-none">${esc(b.productionNote)}</p>` : ""}${
          op.fields.length || specs.length
            ? grid([
                ...op.fields.map((f) =>
                  kv(
                    esc(f.label),
                    fieldValue(c, f) !== undefined
                      ? esc(fieldValue(c, f)) + " " + esc(f.unit || "")
                      : "—",
                  ),
                ),
                ...specs.map(([k, v]) => kv(esc(k), esc(v))),
              ])
            : ""
        }`,
      ],
      [
        "Lịch sử sản xuất",
        grid([
          kv("IN / ON", time(b.receivedAt) + " / " + time(b.startedAt)),
          kv("OFF / OUT", time(b.offAt) + " / " + time(b.outAt)),
          kv("Gia công", duration(m.run)),
          kv(
            "Tạm dừng / Pending",
            duration(m.pause) + " / " + duration(m.pending),
          ),
          ...(m.legacy
            ? [
                kv(
                  "Chờ gộp trước V4",
                  duration(m.legacy) + " · Chưa đủ dữ liệu tách loại",
                ),
              ]
            : []),
        ]) +
          `<ol class="timeline">${b.events
            .slice()
            .reverse()
            .map(
              (e) => `<li><time>${time(e.at)}</time><p>${esc(e.text)}</p></li>`,
            )
            .join("")}</ol>`,
      ],
      [
        "Lịch sử cân",
        records.length
          ? `<ul class="info-list">${records
              .slice()
              .reverse()
              .map(
                (w) =>
                  `<li><strong>${esc(wText(c, w.value))} · ${esc(weightNames[w.type] || w.type)}</strong><small>${time(w.at)} · ${weightSource(w)}</small>${w.reason ? `<p>${esc(w.reason)}</p>` : ""}</li>`,
              )
              .join("")}</ul>`
          : none("Chưa có bản ghi cân."),
      ],
      [
        "Phát sinh",
        c.requests.filter((r) => r.bagId === b.id).length
          ? `<ul class="info-list">${c.requests
              .filter((r) => r.bagId === b.id)
              .map(
                (r) =>
                  `<li><strong>${esc(r.id)} · ${esc(r.title)}</strong><p>${esc(r.reason || r.note)} · ${esc(c.requestStatus[r.status] || r.status)}</p>${r.reason && r.note ? `<small>${esc(r.note)}</small>` : ""}</li>`,
              )
              .join("")}</ul>`
          : none("Chưa có phát sinh."),
      ],
    ];
    return `<div class="bag-info">${sections.map(([title, body]) => `<section class="info-section"><h3>${title}</h3>${body}</section>`).join("")}</div>`;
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
    pauseLayout,
    pauseTasks,
    actionMap,
  };
})();
