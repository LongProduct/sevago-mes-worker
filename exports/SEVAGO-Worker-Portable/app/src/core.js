/* Shared state, validation and workflow rules. Production must replace mock authority. */
window.Sevago = window.Sevago || {};
Sevago.Core = (() => {
  const KEY = "sevago-mes-worker-demo-v3" + (typeof location !== "undefined" && new URLSearchParams(location.search).get("demo") === "full" ? ":layout-full-v1" : ""),
    LEGACY = "sevago-mes-worker-demo-v1";
  let persistent = true;
  const clone = (value) => JSON.parse(JSON.stringify(value));
  function upgrade(raw) {
    const s = clone(raw);
    const production = s.settings?.demoMode === false || s.settings?.device?.demo === false;
    if (!production) {
      if (!s.modelVersion) {
        s.bags = Sevago.Mock.expand(s.bags);
        s.modelVersion = 3;
      }
      s.bags = s.bags.map((b, i) => Sevago.Mock.enrich(b, i));
      // Demo: independent daily lists for the other kiosk employees (added once).
      for (const [owner, base, count] of [
        ["05679", 381760000, 16],
        ["00887", 381770000, 12],
      ])
        if (!s.bags.some((b) => b.ownerId === owner))
          s.bags.push(...Sevago.Mock.workerBags(owner, base, count));
      // MES reference / synthetic Work Center scenarios (added once).
      if (!s.bags.some((b) => b.id === "K6F-F1821736-01935"))
        s.bags.push(...Sevago.Mock.scenarioBags("06312"));
      if (!s.bags.some((b) => b.id === "WAX-A-01"))
        s.bags.push(...Sevago.Mock.stationBags());
      Sevago.Mock.alignBagData(s);
    }
    s.auth = { ...Sevago.Mock.makeSession(), ...(s.auth || {}) };
    // Layer 01 · Authentication Session (no password, only session metadata).
    s.authSession = s.authSession || null;
    s.shiftId = s.shiftId || "CA1";
    s.settings = s.settings || {
      model: "HUMAN_MACHINE",
      setup: false,
      requireOutputScale: true,
      idleMinutes: 15,
      sound: false,
    };
    s.settings = {
      demoMode: true,
      demoMultiIn: true,
      maxReceivedBags: 10,
      // Authentication Session lifetime (demo-config, BA/CTO to confirm).
      authSessionMinutes: 480,
      // One machine runs one worker's Bag at a time (demo-config).
      machineExclusive: true,
      ...s.settings,
    };
    for (const b of production ? [] : s.bags) {
      if (b.pendingMs === undefined) {
        b.pendingMs = 0;
        b.legacyWaitMs = b.pauseMs || 0;
      }
    }
    s.devices = s.devices || (production ? Object.fromEntries(["mes","network","scanner","scale","machine","printer"].map(k=>[k,"disconnected"])) : {
      mes: "connected",
      network: "connected",
      scanner: "connected",
      scale: "connected",
      machine: "connected",
      printer: "disconnected",
    });
    s.ui = s.ui || { filter: "all", query: "", scroll: 0 };
    s.revision = s.revision || 0;
    s.weighHistory = s.weighHistory || [];
    normalizeWeights(s);
    for (const r of production ? [] : s.requests) {
      r.workerId = r.workerId || "06312";
      r.status = r.status === "done" ? "done" : r.status || "waiting";
    }
    s.activeExecutionBagId = s.activeExecutionBagId || active(s)?.id || null;
    // V6 · business contexts kept apart from the active execution Bag.
    s.businessContext = {
      mcConfirmationBatchId: null,
      ...(s.businessContext || {}),
    };
    // Seed MES parent/child relation once; never rewrite an existing relation.
    for (const b of production ? [] : s.bags)
      if (!b.childBags && Sevago.Mock.childBags?.[b.id])
        b.childBags = JSON.parse(JSON.stringify(Sevago.Mock.childBags[b.id]));
    s.stoneDeclarationDrafts = s.stoneDeclarationDrafts || {};
    s.offDrafts = s.offDrafts || {};
    // V7 · scan verifications live for the login session; audit log is capped.
    s.scanVerifications = s.scanVerifications || {};
    s.auditLog = s.auditLog || [];
    s.stoneDeclarations = s.stoneDeclarations || [];
    s.mcBatches = s.mcBatches || [];
    // A reload during confirmation leaves rows "saving": treat them as pending.
    for (const x of s.mcBatches)
      for (const r of x.rows) if (r.status === "saving") r.status = "pending";
    // US-12 demo Bags and tickets (added once).
    if (!production) Sevago.ExchangeService?.seed(s);
    Sevago.DemoLayout?.seed(s);
    return s;
  }
  function load(fallback) {
    let raw;
    try {
      localStorage.setItem(KEY + "-test", "1");
      localStorage.removeItem(KEY + "-test");
      raw = JSON.parse(
        localStorage.getItem(KEY) || (KEY.endsWith(":layout-full-v1") ? null : localStorage.getItem(LEGACY)) || "null",
      );
    } catch {
      persistent = false;
    }
    let s;
    try {
      s = upgrade(raw?.bags?.length ? raw : fallback());
    } catch {
      s = upgrade(fallback());
    }
    if (
      s.settings.demoMode !== false && s.settings.device?.demo !== false &&
      !raw?.modelVersion &&
      s.bags.some((b) => b.state === "pending" && b.ownerId !== "06312")
    ) {
      const b = s.bags.find(
        (b) => b.state === "pending" && b.ownerId !== "06312",
      );
      const id = "YC-" + String(s.nextRequest++).padStart(3, "0");
      b.blockingRequest = id;
      b.beforePending = "on";
      s.requests.push({
        id,
        bagId: b.id,
        workerId: b.ownerId,
        type: "issue",
        title: "Chờ QC",
        note: "Yêu cầu QC mô phỏng",
        status: "waiting",
        at: Date.now() - 60000,
        block: true,
      });
    }
    return s;
  }
  function persist(s) {
    if (persistent) localStorage.setItem(KEY, JSON.stringify(s));
  }
  /* Kiosk station: the device provisioning decides the Work Center, line,
     seat and machine. `??` keeps an explicitly empty value ("not set"). */
  function station(s) {
    const d = { ...Sevago.Mock.device, ...(s.settings?.device || {}) };
    return {
      ...d,
      wc: s.settings?.deviceWc ?? d.wc,
      seat: s.settings?.deviceSeat ?? d.seat,
      seatRequired: d.seatRequired !== false,
    };
  }
  // A worker may be qualified for several Work Centers (`wcs`); the station
  // decides which one this session operates.
  const workerWcs = (w) => w.wcs || [w.wc];
  function worker(s) {
    const w =
      Sevago.Mock.workers.find((w) => w.id === s.auth.workerId) ||
      Sevago.Mock.workers[0];
    const wc = station(s).wc;
    return wc && wc !== w.wc && workerWcs(w).includes(wc) ? { ...w, wc } : w;
  }
  const inScope = (s, b) =>
    Boolean(b && (!b.demoLayout || Sevago.DemoLayout?.enabled(s)) && b.ownerId === worker(s).id && b.wc === worker(s).wc);
  const assigned = (s) => s.bags.filter((b) => inScope(s, b));
  const active = (s) => {
    const occupied = (b) =>
      ["on", "pause", "setup", "off"].includes(b.state) ||
      (b.state === "pending" && Boolean(b.receivedAt));
    return (
      assigned(s).find((b) => b.id === s.activeExecutionBagId && occupied(b)) ||
      assigned(s).find(occupied)
    );
  };
  function assertBag(s, b, operation = "view") {
    if (!s.auth.authenticated || s.auth.locked || !s.auth.workspaceConfirmed)
      throw Error("Phiên chưa được xác thực hoặc đang khóa.");
    if (!b) throw Error("Không tìm thấy Bag.");
    if (b.assignmentRevoked)
      throw Error(`Bag ${b.id} đã bị thu hồi điều phối. Liên hệ quản lý ca.`);
    if (!inScope(s, b))
      throw Error(
        b.ownerId !== worker(s).id
          ? "Bag không thuộc phạm vi công nhân."
          : "Bag sai công đoạn được phân công.",
      );
    if (operation === "view") return;
    if (!b.valid) throw Error(b.invalidReason || "Bag chưa hợp lệ.");
    if (!worker(s).permissions.includes("execute"))
      throw Error("Bạn không có quyền thực thi công đoạn.");
    if (b.state === "out")
      throw Error("Bag đã OUT. Chỉ được xem dữ liệu và lịch sử.");
    const other = active(s);
    if (other && other.id !== b.id)
      throw Error(
        "Hoàn tất Bag " +
          other.id +
          " trước khi thực thi Bag khác trong quy trình tuần tự mẫu.",
      );
  }
  /* Shared touchscreen ≠ shared machine. Switching the worker on the screen
     never pauses anything; only starting / resuming production checks that
     the machine is not running another worker's Bag (demo-config
     `machineExclusive`, HUMAN_MACHINE model only). */
  function machineConflict(s, b) {
    if (s.settings.model !== "HUMAN_MACHINE" || !s.settings.machineExclusive)
      return null;
    const machine = station(s).machine;
    if (!machine) return null;
    return (
      s.bags.find(
        (x) =>
          x.id !== b.id &&
          x.state === "on" &&
          x.ownerId !== b.ownerId &&
          x.runStation?.machine === machine,
      ) || null
    );
  }
  function assertMachine(s, b) {
    const other = machineConflict(s, b);
    if (other)
      throw Error(
        `Máy ${other.runStation.machine} đang chạy Bag ${other.id} của nhân viên khác. Nhân viên đó cần tạm dừng hoặc OFF trước.`,
      );
  }
  function operation(s, b) {
    const cfg = {
      ...(Sevago.Mock.operations?.[b.wc] || {}),
      ...(b.operation || {}),
    };
    const precision = cfg.weightPrecision;
    return {
      ...cfg,
      name: cfg.name || b.wc,
      weightPrecision:
        Number.isInteger(precision) && precision >= 0 && precision <= 6
          ? precision
          : 4,
      // Unit of the stored values: the Bag (MES data) first, then the Work
      // Center config, else the project standard (Lượng). Display goes
      // through Sevago.Format, which converts only when this is g / kg.
      weightUnit: b.weightUnit || cfg.weightUnit || Sevago.Format.WEIGHT_UNIT,
      fields: cfg.fields || [],
      actions: cfg.actions || [
        "weigh",
        "return",
        "material",
        "solder",
        "issue",
        "guide",
      ],
    };
  }
  function bagGroup(b) {
    if (b.state === "in" || (b.state === "pending" && !b.receivedAt))
      return "in";
    if (b.state === "ready") return "waiting";
    if (["setup", "on", "pause", "pending"].includes(b.state)) return "active";
    return b.state;
  }
  const hasReceived = (b) =>
    ["ready", "setup", "on", "pause", "off"].includes(b.state) ||
    (b.state === "pending" && Boolean(b.receivedAt));
  function assertReceive(s, b) {
    assertBag(s, b, "view");
    if (!b.valid) throw Error(b.invalidReason || "Bag chưa hợp lệ.");
    if (!worker(s).permissions.includes("execute"))
      throw Error("Không có quyền nhận Bag.");
    if (b.state !== "in")
      throw Error("Bag đã được tiếp nhận hoặc trạng thái đã thay đổi.");
    const other = assigned(s).find((x) => x.id !== b.id && hasReceived(x));
    if (
      other &&
      (!s.settings.demoMultiIn || !worker(s).permissions.includes("multiIn"))
    )
      throw Error(
        "Chưa có quyền Multi-IN để nhận thêm khi đang thực hiện Bag khác. Multi-ON vẫn bị khóa.",
      );
    const limit = s.settings.maxReceivedBags;
    if (!Number.isInteger(limit) || limit < 1)
      throw Error("Chưa có giới hạn nhận Bag hợp lệ trong cấu hình demo.");
    const count = assigned(s).filter((x) => hasReceived(x)).length;
    if (count >= limit)
      throw Error(
        "Đã đạt giới hạn " + limit + " Bag được tiếp nhận trong cấu hình demo.",
      );
  }
  function waitTimes(b, now = Date.now()) {
    const live = b.pauseSince ? Math.max(0, now - b.pauseSince) : 0;
    const pending = (b.pendingMs || 0) + (b.state === "pending" ? live : 0);
    const legacy = b.legacyWaitMs || 0;
    const pause =
      Math.max(0, (b.pauseMs || 0) - (b.pendingMs || 0) - legacy) +
      (b.state === "pause" ? live : 0);
    return { pause, pending, legacy };
  }
  function validateState(s, b, next) {
    const legal = {
      in: ["ready", "pending"],
      ready: ["on", "setup", "pending"],
      setup: ["on", "pending"],
      on: ["pause", "pending", "off"],
      pause: ["on", "pending"],
      pending: ["pause", "ready", "in", "off", "setup"],
      off: ["out"],
    };
    if (!legal[b.state]?.includes(next))
      throw Error("Không được chuyển " + b.state + " → " + next + ".");
  }
  /* Weight unit standard (Lượng). Runs on every load (idempotent: after it
     every weight unit is "lượng", so nothing is converted twice).
     - Records from MES / API in g or kg: values converted once with
       Sevago.Format.toLuong (full precision kept, original kept in
       `weightSource`).
     - Synthetic demo records (and demo requests / MC batches / weighings):
       the demo values were declared in "g" only as a label; they are
       re-declared in Lượng with the same numbers (no physical source). */
  function normalizeWeights(s) {
    const F = Sevago.Format,
      LUONG = F.WEIGHT_UNIT;
    const foreign = (u) => {
      const k = F.weightUnitKey(u);
      return Boolean(k) && F.toLuong(1, k) !== 1;
    };
    const fromMes = (b) => /^mes/.test(String(b.dataOrigin || b.src || ""));
    for (const b of s.bags) {
      if (!foreign(b.weightUnit)) {
        if (F.weightUnitKey(b.weightUnit)) b.weightUnit = LUONG;
        continue;
      }
      if (fromMes(b)) {
        const u = b.weightUnit,
          conv = (v) => (F.isNil(v) ? v : F.toLuong(v, u)),
          pick = (o, keys) => {
            if (!o) return;
            for (const k of keys) if (k in o) o[k] = conv(o[k]);
          };
        b.weightSource = {
          unit: u,
          previousWeight: b.previousWeight ?? null,
          input: b.input ?? null,
        };
        pick(b, ["previousWeight", "input"]);
        for (const w of b.weights || []) pick(w, ["value"]);
        pick(b.weighing, ["output", "recovery", "added", "loss"]);
        pick(b.mcConfirmation, [
          "inWeight",
          "outWeight",
          "finishedWeight",
          "lossWeight",
        ]);
      }
      b.weightUnit = LUONG;
    }
    for (const r of s.requests || []) {
      // Legacy material requests had no unit and meant the weight unit.
      if (F.isNil(r.unit) || foreign(r.unit)) r.unit = LUONG;
    }
    for (const x of s.mcBatches || []) if (foreign(x.unit)) x.unit = LUONG;
  }
  function numeric(
    value,
    { integer = false, min = 0, max = Infinity, precision = 3 } = {},
  ) {
    const text = String(value ?? "").trim();
    if (!text || !/^\d+(?:\.\d+)?$/.test(text))
      throw Error("Nhập giá trị số hợp lệ.");
    const n = Number(text);
    if (
      !Number.isFinite(n) ||
      n < min ||
      n > max ||
      (integer && !Number.isInteger(n))
    )
      throw Error(
        "Giá trị phải " +
          (integer ? "là số nguyên và " : "") +
          "trong khoảng " +
          min +
          "–" +
          (Number.isFinite(max) ? max : "không giới hạn") +
          ".",
      );
    if (!integer && (text.split(".")[1] || "").length > precision)
      throw Error("Tối đa " + precision + " chữ số thập phân.");
    return n;
  }
  return {
    KEY,
    load,
    persist,
    worker,
    station,
    workerWcs,
    inScope,
    assigned,
    active,
    assertBag,
    validateState,
    assertReceive,
    machineConflict,
    assertMachine,
    bagGroup,
    operation,
    waitTimes,
    numeric,
    get persistent() {
      return persistent;
    },
  };
})();
