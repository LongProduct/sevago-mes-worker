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
      ],
    },
    {
      id: "06313",
      code: "NV002",
      name: "Nguyễn Văn An",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh", "receiveMaterial"],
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
  function makeSession() {
    return {
      authenticated: false,
      workerId: null,
      workspaceConfirmed: false,
      locked: false,
      lastActivity: Date.now(),
    };
  }
  const operations = {
    B4: {
      name: "Gia công",
      weightPrecision: 3,
      weightUnit: "g",
      machineId: "M-1233",
      requireInScale: false,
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
    },
  };
  return {
    workers,
    materials,
    reasons,
    enrich,
    expand,
    makeSession,
    operations,
  };
})();
