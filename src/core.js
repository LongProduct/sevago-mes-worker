/* Shared state, validation and workflow rules. Production must replace mock authority. */
window.Sevago = window.Sevago || {};
Sevago.Core = (() => {
  const KEY = "sevago-mes-worker-demo-v3",
    LEGACY = "sevago-mes-worker-demo-v1";
  let persistent = true;
  const clone = (value) => JSON.parse(JSON.stringify(value));
  function upgrade(raw) {
    const s = clone(raw);
    if (!s.modelVersion) {
      s.bags = Sevago.Mock.expand(s.bags);
      s.modelVersion = 3;
    }
    s.bags = s.bags.map((b, i) => Sevago.Mock.enrich(b, i));
    s.auth = s.auth || Sevago.Mock.makeSession();
    s.settings = s.settings || {
      model: "HUMAN_MACHINE",
      setup: false,
      requireOutputScale: true,
      idleMinutes: 15,
      sound: false,
    };
    s.settings = { demoMultiIn: true, maxReceivedBags: 10, ...s.settings };
    for (const b of s.bags) {
      if (b.pendingMs === undefined) {
        b.pendingMs = 0;
        b.legacyWaitMs = b.pauseMs || 0;
      }
    }
    s.devices = s.devices || {
      mes: "connected",
      network: "connected",
      scanner: "connected",
      scale: "connected",
      machine: "connected",
      printer: "disconnected",
    };
    s.ui = s.ui || { filter: "all", query: "", scroll: 0 };
    s.revision = s.revision || 0;
    s.weighHistory = s.weighHistory || [];
    for (const r of s.requests) {
      r.workerId = r.workerId || "06312";
      r.unit = r.unit || "g";
      r.status = r.status === "done" ? "done" : r.status || "waiting";
    }
    s.activeExecutionBagId = s.activeExecutionBagId || active(s)?.id || null;
    // V6 · business contexts kept apart from the active execution Bag.
    s.businessContext = {
      declarationBagId: null,
      selectedProductPiece: null,
      selectedStoneCode: null,
      mcConfirmationBatchId: null,
      ...(s.businessContext || {}),
    };
    // Seed MES parent/child relation once; never rewrite an existing relation.
    for (const b of s.bags)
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
    return s;
  }
  function load(fallback) {
    let raw;
    try {
      localStorage.setItem(KEY + "-test", "1");
      localStorage.removeItem(KEY + "-test");
      raw = JSON.parse(
        localStorage.getItem(KEY) || localStorage.getItem(LEGACY) || "null",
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
  function worker(s) {
    return (
      Sevago.Mock.workers.find((w) => w.id === s.auth.workerId) ||
      Sevago.Mock.workers[0]
    );
  }
  const inScope = (s, b) =>
    Boolean(b && b.ownerId === worker(s).id && b.wc === worker(s).wc);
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
          : 3,
      weightUnit: cfg.weightUnit || "g",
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
    inScope,
    assigned,
    active,
    assertBag,
    validateState,
    assertReceive,
    bagGroup,
    operation,
    waitTimes,
    numeric,
    get persistent() {
      return persistent;
    },
  };
})();
