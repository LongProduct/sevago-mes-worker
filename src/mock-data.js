/* Demo fixtures. Never use these records or credentials as production authority. */
window.Sevago = window.Sevago || {};
Sevago.Mock = (() => {
  const workers = [
    {
      id: "06312",
      code: "NV001",
      name: "Thiên Bụt",
      wc: "B4",
      role: "worker",
      permissions: [
        "execute",
        "request",
        "weigh",
        "manualWeight",
        "multiIn",
        "receiveMaterial",
        // V6 demo permissions: receive MC weight data; confirm OUT per Bag / whole batch.
        "mcConfirm",
        "mcConfirmAll",
        // V7 · fallback manual Bag code entry when the scanner fails (audited).
        "manualScan",
      ],
      seats: ["08"],
    },
    {
      id: "06313",
      code: "NV002",
      name: "Nguyễn Văn An",
      wc: "B4",
      role: "worker",
      permissions: [
        "execute",
        "request",
        "weigh",
        "receiveMaterial",
        "mcConfirm",
      ],
    },
    {
      id: "06314",
      code: "NV003",
      name: "Trần Thị Mai",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh"],
    },
    {
      id: "06315",
      code: "NV004",
      name: "Lê Minh Hòa",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh"],
    },
    {
      id: "06316",
      code: "NV005",
      name: "Phạm Ngọc Lan",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh"],
    },
    {
      id: "06317",
      code: "NV006",
      name: "Đỗ Thành Nam",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh"],
    },
    // V7 login demo employees.
    {
      id: "05679",
      code: "NV007",
      name: "Mai Phương",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh"],
    },
    {
      id: "00887",
      code: "NV008",
      name: "Trần Thị Trang",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh"],
    },
    {
      id: "04410",
      code: "NV009",
      name: "Lê Văn Hùng",
      wc: "B4",
      role: "worker",
      active: false, // ngừng hoạt động
      permissions: ["execute", "request", "weigh"],
    },
    {
      id: "09999",
      code: "BLOCKED",
      name: "Tài khoản ngoài công đoạn",
      wc: "Z9",
      role: "worker",
      permissions: [],
    },
  ];
  const materials = [
    {
      id: "DA-CZ-12",
      name: "Đá CZ 1.2 mm",
      unit: "viên",
      purity: "Không áp dụng",
      color: "Trắng",
    },
    {
      id: "SOLDER-18K",
      name: "Solder 18K",
      unit: "g",
      purity: "18K",
      color: "Vàng",
    },
    {
      id: "AU-18K-Y",
      name: "Vàng bổ sung 18K",
      unit: "g",
      purity: "18K",
      color: "Vàng",
    },
    {
      id: "FIND-001",
      name: "Finding / khóa",
      unit: "chiếc",
      purity: "18K",
      color: "Trắng",
    },
  ];
  const reasons = [
    "Thiếu nguyên liệu",
    "Sai số lượng",
    "Sai trọng lượng",
    "Sản phẩm lỗi",
    "Lỗi kỹ thuật",
    "Sự cố máy",
    "Chờ QC",
    "Chờ nguyên liệu",
    "Hàng hồi",
    "Yêu cầu tách Bag",
    "Điều chuyển tạm",
    "Yêu cầu hỗ trợ",
    "Khác",
  ];
  function enrich(b, i = 0) {
    return {
      ownerId: "06312",
      valid: true,
      priority: i % 9 === 0,
      requiresSetup: false,
      name: ["Nhẫn vàng 18K", "Mặt dây vàng 18K", "Bông tai 14K"][i % 3],
      purity: i % 3 === 2 ? "14K" : "18K",
      color: i % 2 ? "Vàng" : "Trắng",
      bagType: i % 7 === 6 ? "Bag sửa (rework)" : "Bag sản xuất",
      technical:
        "Hướng dẫn mẫu: đối chiếu mã Item, kiểm tra bề mặt và kiểm đếm trước bàn giao.",
      productionNote: "Demo Data · Chưa có bản vẽ kỹ thuật đã phê duyệt.",
      ...b,
      weights: b.weights?.length
        ? b.weights
        : b.weighing
          ? ["output", "recovery"]
              .filter((type) => Number.isFinite(b.weighing[type]))
              .map((type) => ({
                type,
                value: b.weighing[type],
                source: b.weighing.source || "mock-scale",
                at: b.weighing.at,
                reason: "Bản ghi cân từ dữ liệu demo trước",
                workerId: b.ownerId || "06312",
              }))
          : [],
    };
  }
  function expand(bags) {
    const result = bags.map(enrich);
    for (let i = 0; i < 28; i++) {
      const id = String(381746441 + i),
        qty = 2 + (i % 8);
      result.push(
        enrich(
          {
            id,
            item: "R_48" + String(2000 + i) + "-Y-W-16",
            mo: "MO-2400" + String(322 + i),
            wc: "B4",
            qty,
            receivedQty: i % 4 === 0 ? qty : null,
            input: 12.5,
            previousWeight: 12.5,
            state: i % 4 === 0 ? "ready" : "in",
            good: null,
            ng: null,
            receivedAt: i % 4 === 0 ? Date.now() - 600000 : null,
            startedAt: null,
            offAt: null,
            outAt: null,
            runMs: 0,
            runSince: null,
            pauseSince: null,
            pauseMs: 0,
            reason: "",
            weighing: null,
            events: [{ at: Date.now() - 600000, text: "Điều phối Bag mẫu" }],
            requiresSetup: i === 7,
          },
          i + 8,
        ),
      );
    }
    // Other workers and exception fixtures stay in the registry, outside the first worker's list.
    ["on", "pause", "pending", "off", "setup"].forEach((phase, i) => {
      const b = result[31 + i];
      b.ownerId = ["06313", "06314", "06315", "06316", "06317"][i];
      b.state = phase;
      b.receivedQty = b.qty;
      b.receivedAt = Date.now() - 900000;
      b.startedAt = Date.now() - 600000;
      b.runMs = 300000;
      b.reason =
        phase === "pending"
          ? "Chờ QC · Dữ liệu mẫu"
          : phase === "pause"
            ? "Nghỉ giữa ca"
            : "";
      if (phase === "on") {
        b.runSince = Date.now() - 120000;
      }
      if (["pause", "pending"].includes(phase)) {
        b.pauseSince = Date.now() - 60000;
      }
      if (phase === "off") {
        b.good = b.qty;
        b.ng = 0;
        b.offAt = Date.now() - 60000;
      }
      if (phase === "setup") {
        b.requiresSetup = true;
        b.setupSince = Date.now() - 60000;
      }
    });
    result[29].valid = false;
    result[29].invalidReason = "Bag mẫu chưa hợp lệ, cần MC xác nhận";
    result[30].wc = "Z9";
    result[30].invalidReason = "Sai công đoạn";
    return result;
  }
  // Kiosk device / workstation configuration (demo). Production values come
  // from device provisioning; the login screen only reads them.
  const device = {
    site: "XSX",
    line: "Line 01",
    wc: "B4",
    seat: "08",
    machine: "M-1233",
    // Employee code format: no Business Rule on length yet → generous limit.
    employeeCode: { pattern: "^[0-9]+$", maxLength: 20 },
    demo: true,
  };
  function makeSession() {
    return {
      authenticated: false,
      workerId: null,
      workspaceConfirmed: false,
      locked: false,
      lastActivity: Date.now(),
    };
  }
  // Placeholder reference images (no real product photos in demo data).
  function refImage(color, mark) {
    return (
      "data:image/svg+xml," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48"><rect width="64" height="48" rx="6" fill="#f4f4f6"/><circle cx="32" cy="24" r="14" fill="none" stroke="${color}" stroke-width="3"/><text x="32" y="29" font-size="14" text-anchor="middle" fill="${color}" font-family="sans-serif">${mark}</text></svg>`,
      )
    );
  }
  const operations = {
    B4: {
      name: "Gia công",
      weightPrecision: 3,
      weightUnit: "g",
      machineId: "M-1233",
      // Receiving (IN) is a confirmation after the Scan-first barcode check:
      // no weighing, quantity / weight entry or checkboxes at IN.
      receiving: {
        // Stopping work to receive another Bag: log only, never change timers (BA to confirm).
        interruption: "record-only",
        source: "demo-config",
      },
      fields: [],
      actions: [
        "weigh",
        "return",
        "material",
        "solder",
        "issue",
        "machine-issue",
        "broken-request",
        "guide",
        "mc-weigh",
      ],
      // Product Information V6.2 · technical specs shown under production metrics.
      // Values are read from the Bag (MES), operation values or the stone BOM;
      // a spec without data is hidden — nothing here is illustrative data.
      technicalSpecs: [
        { label: "Kích thước", key: "size" },
        { label: "Đường kính Flask", key: "flaskDiameter", unit: "mm" },
        { label: "Độ dày", key: "thickness", unit: "mm" },
        { label: "Số mã đá", from: "bom.codes" },
        { label: "BOM đá / chiếc", from: "bom.perPiece", unit: "viên" },
        { label: "Kiểu gắn đá", from: "bom.settings" },
      ],
      // Operation guide shown in the shared right drawer (demo content).
      guide: {
        title: "Hướng dẫn công đoạn Gia công",
        steps: [
          "Quét mã Bag vật lý rồi xác nhận IN (không cân tại IN).",
          "Chuẩn bị đúng công đoạn, xác nhận ON.",
          "Tạm dừng khi ngừng làm; gửi phát sinh nếu cần.",
          "OFF → Đối soát → OUT theo cấu hình công đoạn.",
        ],
        source: "demo-config",
      },
      // OFF form (list Quick OFF + Bag Detail). Reasons, partial OFF and the
      // checklist-failure rule are demo configuration pending BA confirmation.
      off: {
        reasons: [
          "Hoàn thành công đoạn",
          "Hết ca làm việc",
          "Chuyển công đoạn khác",
          "Khác",
        ],
        batchOff: false,
        partialOff: true,
        checklistFailPolicy: "require-note",
        source: "demo-config",
      },
      // Worker self-inspection checklists, selected by operation + product.
      checklists: [
        {
          id: "CL-B4-GC",
          title: "Tự kiểm gia công",
          appliesTo: { items: "*" },
          criteria: [
            {
              step: 1,
              name: "Bề mặt sản phẩm",
              description:
                "Không trầy xước, không rỗ, không bavia sau gia công.",
              okImage: refImage("#2e7d5b", "Đ"),
              ngImage: refImage("#bb4d00", "K"),
            },
            {
              step: 2,
              name: "Kích thước / hình dáng",
              description: "Đúng dưỡng đo và bản vẽ của Item.",
            },
            {
              step: 3,
              name: "Số lượng chiếc",
              description: "Kiểm đếm đủ số chiếc theo Bag trước khi OFF.",
            },
          ],
        },
        {
          id: "CL-STONE",
          title: "Stone check",
          appliesTo: { stoneBom: true },
          criteria: [
            {
              step: 4,
              name: "Đá đủ số lượng",
              description: "Đủ số viên theo BOM / 1 chiếc.",
              okImage: refImage("#2e7d5b", "Đ"),
              ngImage: refImage("#bb4d00", "K"),
            },
            {
              step: 5,
              name: "Đá không bể / mẻ",
              description: "Không nứt, mẻ cạnh, trầy mặt đá.",
            },
            {
              step: 6,
              name: "Đá không lung lay",
              description: "Chấu / ổ giữ chắc, không xoay đá.",
            },
            {
              step: 7,
              name: "Đúng mã / màu đá",
              description: "Đúng mã đá, màu và kích thước theo BOM.",
            },
          ],
        },
      ],
      // V6 · Contextual business actions. Which states expose each action is NOT a
      // confirmed BA rule; it is demo configuration so the UI never hardcodes it.
      contextualActions: {
        "broken-request": {
          states: ["off", "pause"],
          permission: "request",
          source: "demo-config",
        },
        "mc-weigh": {
          states: ["off"],
          permission: "mcConfirm",
          source: "demo-config",
        },
      },
      // V6 · Stone declaration (Khai báo đổi bể đá). Groups, limits and the supply
      // total are configuration, never formulas in the UI.
      stoneDeclaration: {
        source: "demo-config",
        supplyOperations: [
          { id: "B3", name: "B3 · Gắn đá" },
          { id: "B4", name: "B4 · Gia công" },
          { id: "B5", name: "B5 · Đánh bóng" },
        ],
        defectGroups: [
          { id: "otherOperation", label: "Bể do công đoạn khác" },
          { id: "chisel", label: "Bể do đục đá" },
          { id: "dropped", label: "Số viên rớt" },
          { id: "loose", label: "Số viên lung lay" },
        ],
        // Groups summed into "Cần cấp". Unconfirmed: BA must confirm the formula.
        supplyGroups: ["otherOperation", "chisel", "dropped", "loose"],
        // "bomPerPiece": defects of one stone on one piece may not exceed BOM / 1 chiếc.
        // null disables the check. Unconfirmed rule.
        limitRule: "bomPerPiece",
      },
    },
  };
  // Pause reasons as configured by administrators (demo-config). Fields:
  // code, name, category, icon, order, sites, productionUnits, workcenters,
  // states, actionType ("reason-only" | "reason-with-action"), form (linked
  // business form), requiredNote, requiredEvidence, resumeCondition,
  // frequent, active, permission, confirmLabel.
  const R = (code, name, category, icon, order, extra = {}) => ({
    code,
    name,
    category,
    icon,
    order,
    sites: "*",
    productionUnits: "*",
    workcenters: "*",
    states: extra.form ? ["on", "pause"] : ["on"],
    actionType: extra.form ? "reason-with-action" : "reason-only",
    form: null,
    requiredNote: false,
    requiredEvidence: false,
    resumeCondition: "manual",
    frequent: false,
    active: true,
    permission: null,
    ...extra,
  });
  const pauseReasons = [
    R("break", "Nghỉ giữa ca", "Nghỉ & chờ", "clock", 10, { frequent: true }),
    R("waiting-material", "Chờ nguyên liệu", "Nghỉ & chờ", "clock", 20, {
      frequent: true,
    }),
    R("waiting-qc", "Chờ QC", "Nghỉ & chờ", "clock", 30),
    R("technical", "Chờ kỹ thuật", "Nghỉ & chờ", "book", 40),
    R("weigh", "Cân Bag", "Kiểm tra & cân", "scale", 50, {
      form: "weigh",
      permission: "weigh",
      frequent: true,
      confirmLabel: "Dừng & Cân Bag",
    }),
    R("mc-weigh", "Xác thực cân MC", "Kiểm tra & cân", "scale", 60, {
      form: "mc-weigh",
      permission: "mcConfirm",
      confirmLabel: "Dừng & Xác thực MC",
    }),
    R("return", "Đổi trả nguyên liệu", "Nguyên vật liệu", "return", 70, {
      form: "return",
      permission: "request",
      confirmLabel: "Dừng & Đổi trả",
    }),
    R("material", "Cấp nguyên vật liệu", "Nguyên vật liệu", "package", 80, {
      form: "material",
      permission: "request",
      confirmLabel: "Dừng & Cấp NVL",
    }),
    R("solder", "Cấp Solder", "Nguyên vật liệu", "package", 90, {
      form: "solder",
      permission: "request",
      confirmLabel: "Dừng & Cấp Solder",
    }),
    R("machine-issue", "Sự cố máy", "Sự cố & phát sinh", "alert", 100, {
      form: "machine-issue",
      permission: "request",
      confirmLabel: "Dừng & Báo sự cố máy",
    }),
    R("issue", "Báo phát sinh", "Sự cố & phát sinh", "alert", 110, {
      form: "issue",
      permission: "request",
      confirmLabel: "Dừng & Báo phát sinh",
    }),
    R("broken-request", "Khai báo đổi bể", "Sự cố & phát sinh", "return", 120, {
      form: "broken-request",
      permission: "request",
      confirmLabel: "Dừng & Khai báo đổi bể",
    }),
    R("other", "Lý do khác", "Khác", "clipboard", 999, { requiredNote: true }),
  ];
  // Parent/child Bags come from MES; this demo map only seeds the relation.
  const childBags = {
    381746438: [
      { id: "381746438-C1", qty: 1, state: "open" },
      { id: "381746438-C2", qty: 2, state: "open" },
    ],
  };
  // V6 demo BOM per Item. Real BOM comes from MES; Items without BOM are blocked.
  const stoneImage = (fill) =>
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M12 6h16l8 10-16 18L4 16z" fill="${fill}" stroke="#0003"/><path d="M4 16h32M12 6l8 28 8-28" fill="none" stroke="#fff8"/></svg>`,
    );
  const stoneBoms = {
    "R_481983-Y-W-16": [
      {
        code: "CZ-W-2.0",
        name: "CZ trắng Ø2.0",
        setting: "Gắn chấu",
        perPiece: 12,
        image: stoneImage("#e8eef5"),
      },
      {
        code: "CZ-W-1.2",
        name: "CZ trắng Ø1.2",
        setting: "Gắn pavé",
        perPiece: 24,
        image: stoneImage("#f4f6f9"),
      },
      {
        code: "RB-R-1.5",
        name: "Ruby Ø1.5",
        setting: "Gắn bezel",
        perPiece: 2,
        image: stoneImage("#c2185b"),
      },
    ],
  };
  const stoneBom = (item) =>
    stoneBoms[item] ||
    (/^R_48(19|20)\d\d/.test(item || "") && item !== "R_482016-Y-W-18"
      ? stoneBoms["R_481983-Y-W-16"]
      : []);
  // MC staff who send weight data (demo).
  const mcStaff = [
    { id: "MC-021", name: "Võ Thị Hạnh" },
    { id: "MC-034", name: "Huỳnh Quốc Bảo" },
  ];
  function assignedBag(state, worker, offset = 0) {
    const id = String(
        Math.max(381746470, ...state.bags.map((b) => Number(b.id) || 0)) +
          1 +
          offset,
      ),
      at = Date.now();
    return enrich({
      id,
      ownerId: worker.id,
      wc: worker.wc,
      item: "R_QC-DEMO-" + id.slice(-4),
      mo: "MO-QC-DEMO",
      qty: 4,
      input: 12.5,
      previousWeight: 12.5,
      state: "in",
      assignedAt: at,
      assignedBy: "QC · Mô phỏng",
      receivedQty: null,
      receivedAt: null,
      startedAt: null,
      runSince: null,
      runMs: 0,
      pauseSince: null,
      pauseMs: 0,
      pendingMs: 0,
      legacyWaitMs: 0,
      setupSince: null,
      setupMs: 0,
      offAt: null,
      outAt: null,
      good: null,
      ng: null,
      weighing: null,
      weights: [],
      receivingRevision: 0,
      events: [
        { at, text: "QC phân công · Chưa tiếp nhận vật lý", type: "ASSIGNED" },
      ],
    });
  }
  function receivingCase(state, worker, allAssigned = false) {
    const mine = Array.from({ length: 10 }, (_, i) =>
      assignedBag(state, worker, i),
    );
    if (!allAssigned) {
      for (const b of mine.slice(6, 9)) {
        b.state = "ready";
        b.receivedQty = b.qty;
        b.receivedAt = Date.now() - 600000;
      }
      const active = mine[8];
      active.state = "on";
      active.startedAt = Date.now() - 120000;
      active.runSince = Date.now() - 120000;
      const done = mine[9];
      Object.assign(done, {
        state: "out",
        receivedQty: done.qty,
        receivedAt: Date.now() - 1200000,
        startedAt: Date.now() - 1000000,
        offAt: Date.now() - 600000,
        outAt: Date.now() - 500000,
        good: done.qty,
        ng: 0,
        runMs: 400000,
      });
    }
    return mine;
  }
  return {
    workers,
    materials,
    reasons,
    enrich,
    expand,
    makeSession,
    device,
    operations,
    assignedBag,
    receivingCase,
    stoneBom,
    mcStaff,
    childBags,
    pauseReasons,
  };
})();
