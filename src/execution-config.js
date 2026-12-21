/* ExecutionConfigurationResolver + display formatting.
   One place decides, for a Bag at a Work Center, which phases / actions /
   fields / validations apply. Inputs: Work Center master data
   (Mock.workCenters), execution config (Mock.operations, via
   Core.operation), Bag state, worker permissions and demo settings.
   Never keyed on a Work Center *name*; a missing required config blocks the
   step instead of skipping its validation. */
window.Sevago = window.Sevago || {};

Sevago.Format = (() => {
  const EMPTY = "—";
  const isNil = (v) => v === null || v === undefined || v === "";
  const text = (v) => (isNil(v) ? EMPTY : String(v));
  // Quantity units are displayed as stored (MES), never converted.
  const unitLabels = { pcs: "chiếc", pc: "chiếc", chiếc: "chiếc" };
  const qtyUnit = (u) => (isNil(u) ? "chiếc" : unitLabels[u] || u);
  function qty(v, unit) {
    if (isNil(v) || !Number.isFinite(Number(v))) return EMPTY;
    return `${Number(v)} ${qtyUnit(unit)}`;
  }
  /* Shared Weight Formatter · project standard (MES): every Bag / material
     weight is shown in Lượng, 4 decimals, "." decimal, "," thousands.
     0 → "0.0000"; no data → "—". Values are stored as received (full
     precision) and rounded only here, at display time. */
  const WEIGHT_UNIT = "lượng",
    WEIGHT_LABEL = "Lượng",
    WEIGHT_PRECISION = 4,
    WEIGHT_STEP = "0.0001";
  // Grams per Lượng (1 Lượng = 10 chỉ = 37.5 g). Only used when a source
  // (MES / API / device) explicitly sends g or kg. Rule pending BA / API
  // contract confirmation (docs/WEIGHT_UNIT.md).
  const GRAMS_PER_LUONG = 37.5;
  const weightUnits = {
    lượng: 1,
    luong: 1,
    g: 1 / GRAMS_PER_LUONG,
    gr: 1 / GRAMS_PER_LUONG,
    gram: 1 / GRAMS_PER_LUONG,
    grams: 1 / GRAMS_PER_LUONG,
    kg: 1000 / GRAMS_PER_LUONG,
  };
  // Normalised unit key: "lượng", "g", "kg"… ; "" when absent; null when the
  // unit is not a weight unit (e.g. "viên", "mm").
  function weightUnitKey(u) {
    if (isNil(u)) return "";
    const k = String(u).normalize("NFC").trim().toLowerCase();
    return k in weightUnits ? k : null;
  }
  const isWeightUnit = (u) => Boolean(weightUnitKey(u));
  // Value in Lượng. Absent unit = already Lượng (project standard). One
  // conversion only: callers pass the unit the value was recorded in.
  function toLuong(v, unit) {
    if (isNil(v) || !Number.isFinite(Number(v))) return null;
    const k = weightUnitKey(unit);
    if (k === null) return null;
    const n = Number(v);
    if (!k || weightUnits[k] === 1) return n;
    return k === "kg" ? (n * 1000) / GRAMS_PER_LUONG : n / GRAMS_PER_LUONG;
  }
  const numberFormat = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: WEIGHT_PRECISION,
    maximumFractionDigits: WEIGHT_PRECISION,
    useGrouping: true,
  });
  // "1,250.0000" · "0.0000" · "—"
  function weightNumber(v, unit) {
    const n = toLuong(v, unit);
    if (n === null) return EMPTY;
    return numberFormat.format(
      Math.abs(n) < 0.5 / 10 ** WEIGHT_PRECISION ? 0 : n,
    );
  }
  // "12.5000 Lượng" · "—". `precision` kept for call compatibility; the
  // display standard is always 4 decimals.
  function weight(v, unit) {
    const n = weightNumber(v, unit);
    return n === EMPTY ? EMPTY : `${n} ${WEIGHT_LABEL}`;
  }
  // Highlighted value + smaller unit, tabular numbers (.weight-value).
  function weightHtml(v, unit) {
    const n = weightNumber(v, unit);
    return n === EMPTY
      ? `<span class="weight-value is-empty">${EMPTY}</span>`
      : `<span class="weight-value"><span class="weight-num">${n}</span> <small class="weight-unit">${WEIGHT_LABEL}</small></span>`;
  }
  // Sum of [value, unit] pairs in Lượng; any missing value → missing.
  function sumWeights(pairs) {
    let total = 0,
      missing = !pairs.length;
    for (const [v, unit] of pairs) {
      const n = toLuong(v, unit);
      if (n === null) missing = true;
      else total += n;
    }
    return { value: missing ? null : total, missing };
  }
  // Material / request amount: weight units → Lượng standard, other units
  // (viên, chiếc, mm…) unchanged.
  function measure(v, unit) {
    if (isWeightUnit(unit)) return weight(v, unit);
    if (isNil(v)) return EMPTY;
    return isNil(unit) ? String(v) : `${v} ${unit}`;
  }
  const unitLabel = (u) => (isWeightUnit(u) ? WEIGHT_LABEL : text(u));
  // Number-input attributes for a weight field (keypad + validation).
  // Used with type="text" + data-keyboard="decimal": a native number input
  // would show the browser locale separator (e.g. "12,35" in vi); the
  // virtual numeric keypad still treats it as a decimal field.
  const weightInputAttrs = (min = WEIGHT_STEP) =>
    `min="${min}" step="${WEIGHT_STEP}" data-precision="${WEIGHT_PRECISION}" data-unit="${WEIGHT_LABEL}" data-keyboard="decimal"`;
  const triLabels = {
    na: "N/A",
    disabled: "Tắt",
    enabled: "Bật",
    required: "Bắt buộc",
    unknown: "Chưa xác định",
  };
  // N/A and Unknown are never collapsed into false.
  const tri = (t) => triLabels[t?.state] || "Chưa xác định";
  const duration = (ms) => {
    if (!Number.isFinite(ms) || ms < 0) return EMPTY;
    const m = Math.floor(ms / 60000);
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  };
  return {
    EMPTY,
    isNil,
    text,
    qty,
    qtyUnit,
    weight,
    weightNumber,
    weightHtml,
    weightUnitKey,
    isWeightUnit,
    toLuong,
    sumWeights,
    weightInputAttrs,
    measure,
    unitLabel,
    WEIGHT_UNIT,
    WEIGHT_LABEL,
    WEIGHT_PRECISION,
    WEIGHT_STEP,
    GRAMS_PER_LUONG,
    tri,
    duration,
  };
})();

Sevago.Config = (() => {
  const on = (t) => t?.state === "enabled" || t?.state === "required";
  const workCenter = (code) => Sevago.Mock.workCenters?.[code] || null;

  function wcInfo(s, b) {
    const m = workCenter(b.wc),
      st = Sevago.Core.station(s),
      atStation = st.wc === b.wc;
    return {
      code: b.wc,
      standardCode: m?.standardCode || null,
      name: m?.standardName || Sevago.Core.operation(s, b).name || b.wc,
      description: m?.description || null,
      productionUnit: (Sevago.DemoLayout?.enabled(s) && b.demoLayout ? b.demoWorkspace.productionUnit : null) || m?.org?.productionUnit || null,
      line: (Sevago.DemoLayout?.enabled(s) && b.demoLayout ? b.demoWorkspace.line : null) || m?.org?.line || (atStation ? st.line : null) || null,
      seat: (atStation ? st.seat : null) || m?.org?.seat || null,
      machine: (atStation ? st.machine : null) || m?.org?.machine || null,
      src: m?.src || "synthetic",
      known: Boolean(m),
    };
  }

  /* Execution mode: Work Center master data first, then the execution
     config, then the demo setting. `source` tells which one decided. */
  function executionMode(s, b) {
    const m = workCenter(b.wc),
      op = Sevago.Core.operation(s, b);
    if (m?.operation?.executionMode)
      return { value: m.operation.executionMode, source: "work-center" };
    if (op.executionMode)
      return { value: op.executionMode, source: "execution-config" };
    return {
      value: s.settings.model || "HUMAN_MACHINE",
      source: "demo-setting",
    };
  }

  function machine(s, b) {
    const m = workCenter(b.wc),
      mode = executionMode(s, b).value,
      op = Sevago.Core.operation(s, b),
      hasMachine = m?.control?.hasMachine || { state: "unknown" };
    // Disabled / N/A → never show a machine. Unknown → only when the
    // execution mode says a machine is involved.
    const applicable =
      hasMachine.state === "disabled" || hasMachine.state === "na"
        ? false
        : mode === "HUMAN_MACHINE";
    return {
      applicable,
      hasMachine,
      id: applicable ? op.machineId || wcInfo(s, b).machine || null : null,
    };
  }

  function setupRequired(s, b) {
    return Boolean(b.requiresSetup || s.settings.setup);
  }

  // Workflow is fixed (IN → [SETUP] → ON → OFF → OUT). Required Phases are
  // master data shown for reference; they never remove workflow steps.
  function workflow(s, b) {
    return [
      "IN",
      ...(setupRequired(s, b) ? ["SETUP"] : []),
      "ON",
      "OFF",
      "OUT",
    ];
  }

  function rejectReasons(op) {
    const all = Sevago.Mock.rejectInReasons || [],
      cfg = op.rejectIn?.reasons;
    if (cfg === "*") return all;
    if (Array.isArray(cfg)) return all.filter((r) => cfg.includes(r.code));
    return [];
  }

  function inConfig(s, b) {
    const op = Sevago.Core.operation(s, b),
      cfg = op.in;
    if (!cfg)
      return {
        mode: "unknown",
        missing: true,
        allowReject: false,
        reasons: [],
        message:
          "Thiếu cấu hình IN của Work Center. Liên hệ quản lý ca trước khi tiếp nhận.",
      };
    const reasons = cfg.allowReject ? rejectReasons(op) : [];
    return {
      mode: cfg.mode, // handover | mc-weight
      missing: false,
      // Reject IN needs at least one configured reason.
      allowReject: Boolean(cfg.allowReject && reasons.length),
      reasons,
      weightSource: cfg.mode === "mc-weight" ? "mc" : "handover",
      src: cfg.src || "demo-config",
    };
  }

  function outConfig(s, b) {
    const op = Sevago.Core.operation(s, b),
      cfg = op.out,
      m = workCenter(b.wc);
    if (!cfg || !["none", "station", "mc"].includes(cfg.weightMode))
      return {
        weightMode: "unknown",
        missing: true,
        message:
          "Thiếu cấu hình OUT của Work Center. Không thể bàn giao cho tới khi cấu hình được bổ sung.",
      };
    return {
      weightMode: cfg.weightMode,
      // Station scale: the existing demo toggle decides if weighing blocks OUT.
      weighRequired:
        cfg.weightMode === "station"
          ? Boolean(s.settings.requireOutputScale)
          : false,
      mcSupervisor: cfg.mcSupervisor || "none",
      noteRequired: Boolean(cfg.noteRequired),
      full: m?.out?.full || { state: "enabled" },
      partial: m?.out?.partial || { state: cfg.partial || "unknown" },
      missing: false,
      src: cfg.src || "demo-config",
    };
  }

  function offConfig(s, b) {
    const op = Sevago.Core.operation(s, b),
      off = op.off || {};
    return {
      reasons: off.reasons || [],
      partialOff: Boolean(off.partialOff),
      checklist: op.checklists || [],
      children: (Sevago.Mock.childBags?.[b.id] || []).length,
      missing: !off.reasons?.length,
    };
  }

  // Fields shown on Bag Detail: only those with data (0 is data).
  function fields(b) {
    const F = Sevago.Format;
    return [
      ["Loại Bag", b.bagType],
      ["Mã sản phẩm", b.item],
      ["Tuổi vàng", b.purity],
      ["Màu", b.color],
      ["Lệnh SX", b.mo],
      ["Nhóm", b.bagCategory],
    ].filter(([, v]) => !F.isNil(v));
  }

  function resolve(s, b) {
    if (!b) return null;
    const m = workCenter(b.wc),
      out = outConfig(s, b),
      inn = inConfig(s, b),
      mode = executionMode(s, b);
    return {
      wc: wcInfo(s, b),
      master: m,
      executionMode: mode,
      machine: machine(s, b),
      setupRequired: setupRequired(s, b),
      workflow: workflow(s, b),
      requiredPhases: m?.scope?.requiredPhases || null,
      control: m?.control || null,
      in: inn,
      out,
      off: offConfig(s, b),
      fields: fields(b),
      missing: [
        ...(inn.missing ? ["in"] : []),
        ...(out.missing ? ["out"] : []),
      ],
    };
  }

  // MC supervisor code: must be an MC staff code, never a Bag code and never
  // the logged-in worker (who cannot supervise their own OUT).
  function checkSupervisor(s, code) {
    const raw = String(code ?? "")
      .trim()
      .toUpperCase();
    if (!raw)
      return { ok: false, code: "empty", message: "Quét mã MC giám sát." };
    if (s.bags.some((b) => b.id.toUpperCase() === raw))
      return {
        ok: false,
        code: "bag-code",
        message: "Đây là mã Bag, không phải mã MC. Quét thẻ MC giám sát.",
      };
    if (raw === String(Sevago.Core.worker(s).id).toUpperCase())
      return {
        ok: false,
        code: "self",
        message: "Công nhân đang đăng nhập không thể tự giám sát OUT.",
      };
    const mc = (Sevago.Mock.mcStaff || []).find(
      (x) => String(x.id).toUpperCase() === raw,
    );
    if (!mc)
      return {
        ok: false,
        code: "not-found",
        message: "Mã MC không hợp lệ hoặc không có quyền giám sát.",
      };
    return { ok: true, mc };
  }

  return {
    workCenter,
    resolve,
    executionMode,
    machine,
    inConfig,
    outConfig,
    offConfig,
    checkSupervisor,
    on,
  };
})();
