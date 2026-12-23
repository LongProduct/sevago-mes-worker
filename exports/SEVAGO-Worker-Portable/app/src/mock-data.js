/* Demo fixtures. Never use these records or credentials as production authority. */
window.Sevago = window.Sevago || {};
Sevago.Mock = (() => {
  const waxWc = "K6-1164031366-0002";
  // Exact MES reference identifiers. Additional test records must never look
  // like invented members of this reference set.
  const waxBagCodes = [
    "K6F-F1821736-01935",
    "K6F-F1821736-01842",
    "K6F-F1821736-01787",
    "K6F-F1821736-01742",
    "K6F-F1821736-01707",
    "K6F-F1821736-01633",
    "K6F-F1821736-01530",
    "K6F-F1821736-01476",
    "K6F-F1821736-01335",
    "K6F-F1821736-01249",
    "K6F-F1821736-01208",
  ];
  // Import/display mapping only; the execution state machine is unchanged.
  const mesStatusStates = {
    "Đã điều phối": "in",
    "Chờ ON": "ready",
    "Đang ON": "on",
    "Chờ OUT": "off",
    "Đã OUT": "out",
  };
  // Demo worker profiles. skillGrade / skillGradeMax = bậc nghề from the HR profile;
  // Production reads them from MES/HR and shows nothing when they are missing.
  const workers = [
    {
      id: "06312",
      skillGrade: 4,
      skillGradeMax: 7,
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
      seats: ["08", "M1"],
      // Work Centers this worker may operate (the kiosk station decides which
      // list is shown). Demo: B4 + the MES reference / synthetic centers.
      wcs: ["B4", "K6-1164031366-0002", "WC-0137", "WC-M01"],
    },
    {
      id: "06313",
      skillGrade: 3,
      skillGradeMax: 7,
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
      skillGrade: 2,
      skillGradeMax: 7,
      code: "NV003",
      name: "Trần Thị Mai",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh"],
    },
    {
      id: "06315",
      skillGrade: 3,
      skillGradeMax: 7,
      code: "NV004",
      name: "Lê Minh Hòa",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh"],
    },
    {
      id: "06316",
      skillGrade: 5,
      skillGradeMax: 7,
      code: "NV005",
      name: "Phạm Ngọc Lan",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh"],
    },
    {
      id: "06317",
      skillGrade: 2,
      skillGradeMax: 7,
      code: "NV006",
      name: "Đỗ Thành Nam",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh"],
    },
    // V7 login demo employees.
    {
      id: "05679",
      skillGrade: 3,
      skillGradeMax: 7,
      code: "NV007",
      name: "Mai Phương",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh", "mcConfirm"],
    },
    {
      id: "00887",
      skillGrade: 4,
      skillGradeMax: 7,
      code: "NV008",
      name: "Trần Thị Trang",
      wc: "B4",
      role: "worker",
      permissions: ["execute", "request", "weigh", "mcConfirm"],
    },
    {
      id: "04410",
      skillGrade: 3,
      skillGradeMax: 7,
      code: "NV009",
      name: "Lê Văn Hùng",
      wc: "B4",
      role: "worker",
      active: false, // ngừng hoạt động
      permissions: ["execute", "request", "weigh"],
    },
    // US-12 demo: Stone check worker and Tổ trưởng.
    {
      id: "02468",
      skillGrade: 3,
      skillGradeMax: 7,
      code: "NV010",
      name: "Nguyễn Thị Thu",
      wc: "WC-0137",
      role: "worker",
      permissions: ["execute", "request", "weigh", "mcConfirm"],
    },
    {
      id: "01001",
      skillGrade: 5,
      skillGradeMax: 7,
      code: "TT001",
      name: "Phạm Thị Hồng",
      wc: "B4",
      role: "leader",
      permissions: ["execute", "request", "weigh", "mcConfirm"],
      wcs: ["B4", "K6-1164031366-0002", "WC-0137", "WC-M01"],
    },
    // Workers of one station only, so each station can be shown on its own.
    {
      id: "03101",
      skillGrade: 2,
      skillGradeMax: 7,
      code: "NV011",
      name: "Lê Thị Cúc",
      wc: "K6-1164031366-0002",
      role: "worker",
      permissions: ["execute", "request", "weigh", "mcConfirm"],
    },
    {
      id: "03102",
      skillGrade: 3,
      skillGradeMax: 7,
      code: "NV012",
      name: "Võ Văn Tài",
      wc: "K6-1164031366-0002",
      role: "worker",
      permissions: ["execute", "request", "weigh", "mcConfirm"],
    },
    {
      id: "04201",
      skillGrade: 4,
      skillGradeMax: 7,
      code: "NV013",
      name: "Trần Văn Khoa",
      wc: "WC-M01",
      role: "worker",
      permissions: ["execute", "request", "weigh", "mcConfirm"],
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
      unit: "lượng",
      purity: "18K",
      color: "Vàng",
    },
    {
      id: "AU-18K-Y",
      name: "Vàng bổ sung 18K",
      unit: "lượng",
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
  // Local demo photography. Never an authoritative MES product/image mapping.
  const demoProductPhotos = {
    ring: {
      label: "Nhẫn vàng 18K",
      files: [
        "assets/products/ring-18k-square.webp",
        "assets/products/ring-18k-landscape.webp",
      ],
      license: "CC BY-SA 3.0",
    },
    pendant: {
      label: "Mặt dây vàng · Demo 18K",
      files: ["assets/products/pendant-gold.webp"],
      license: "CC BY-SA 3.0",
    },
    earrings: {
      label: "Bông tai",
      files: ["assets/products/earrings-portrait.webp"],
      license: "CC BY-SA 4.0",
    },
    bracelet: {
      label: "Vòng tay",
      files: ["assets/products/bracelet-landscape.webp"],
      license: "CC BY-SA 4.0",
    },
    wax: {
      label: "Mẫu sáp Wax",
      files: [
        "assets/products/wax-rings-landscape.webp",
        "assets/products/wax-master-square.webp",
      ],
      license: "CC BY-SA 3.0",
    },
    waxSquare: {
      label: "Mẫu sáp Wax",
      files: ["assets/products/wax-master-square.webp"],
      license: "CC BY-SA 3.0",
    },
    waxPortrait: {
      label: "Mẫu sáp Wax",
      files: ["assets/products/wax-master-portrait.webp"],
      license: "CC BY-SA 3.0",
    },
  };
  function demoMedia(b, s) {
    if (
      !s ||
      s.settings?.demoMode !== true ||
      !Sevago.Core.station(s).demo ||
      b.demoImageScenario === "none"
    )
      return null;
    if (!["synthetic", "mes-reference"].includes(b.dataOrigin)) return null;
    const empty = [waxBagCodes[9], "381746440"].includes(b.id);
    if (empty) return null;
    const broken =
      b.demoImageScenario === "broken" ||
      [waxBagCodes[10], "381746441"].includes(b.id);
    const wax = b.wc === waxWc;
    if (
      !wax &&
      !/Nhẫn|ring|Vòng|bracelet|Mặt dây|pendant|Bông|earring/i.test(
        b.name || "",
      )
    )
      return null;
    const key = wax
      ? b.id === waxBagCodes[1]
        ? "waxSquare"
        : b.id === waxBagCodes[2]
          ? "waxPortrait"
          : "wax"
      : /Vòng|bracelet/i.test(b.name || "")
        ? "bracelet"
        : /Mặt dây|pendant/i.test(b.name || "")
          ? "pendant"
          : /Bông|earring/i.test(b.name || "")
            ? "earrings"
            : "ring";
    const product = demoProductPhotos[key];
    return {
      demo: true,
      label: product.label,
      credit: "Mauro Cateb · " + product.license,
      scenario: broken
        ? "broken"
        : product.files.length > 1
          ? "multiple"
          : "single",
      images: (broken
        ? ["assets/products/broken-demo.webp"]
        : product.files
      ).map((src) => ({ src, alt: product.label + " · Ảnh mẫu Demo" })),
    };
  }
  function enrich(b, i = 0) {
    const wax = b.wc === waxWc;
    const record = {
      ownerId: "06312",
      valid: true,
      priority: wax ? null : i % 9 === 0,
      requiresSetup: false,
      name: wax
        ? null
        : ["Nhẫn vàng 18K", "Mặt dây vàng 18K", "Bông tai 14K"][i % 3],
      purity: wax ? null : i % 3 === 2 ? "14K" : "18K",
      color: wax ? null : i % 2 ? "Vàng" : "Trắng",
      bagType: wax
        ? "HTJ_ORDER"
        : i % 7 === 6
          ? "Bag sửa (rework)"
          : "Bag sản xuất",
      dataOrigin:
        wax && waxBagCodes.includes(b.id) ? "mes-reference" : "synthetic",
      dataLabel:
        wax && waxBagCodes.includes(b.id)
          ? "MES Reference · Demo Data"
          : "Synthetic Demo Data",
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
    // Explicit synthetic fixture for the bracelet category; quantities,
    // production state and official MES image fields remain untouched.
    if (
      b.id === "381746446" &&
      record.dataOrigin === "synthetic" &&
      b.nameSource !== "mes" &&
      !b.image &&
      !b.images?.length
    )
      record.name = "Vòng tay";
    return record;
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
    // Device identity used to scope the Authentication Session (demo value).
    deviceId: "KIOSK-XSX-B4-08",
    site: "XSX",
    line: "Line 01",
    wc: "B4",
    seat: "08",
    machine: "M-1233",
    // Employee code format: no Business Rule on length yet → generous limit.
    employeeCode: { pattern: "^[0-9]+$", maxLength: 20 },
    demo: true,
  };
  // Layer 02 · Worker Session (who is operating). Never holds credentials.
  function makeSession() {
    return {
      authenticated: false,
      workerId: null,
      workspaceConfirmed: false,
      locked: false,
      lastActivity: Date.now(),
      sessionId: null,
      authSessionId: null,
    };
  }
  // Layer 01 · demo system accounts (Authentication Session). DEMO ONLY:
  // credentials here exist for the offline prototype and must never be used
  // in Production. Production authenticates against the MES identity service.
  const accounts = [
    {
      account: "worker.demo",
      password: "123456",
      name: "Tài khoản trạm B4 (Demo)",
      modules: ["MES-EXECUTION"],
      scope: {
        sites: ["XSX", "Xưởng Wax - Resin"],
        wcs: ["B4", "K6-1164031366-0002", "WC-0137", "WC-M01"],
        devices: ["KIOSK-XSX-B4-08"],
      },
    },
    {
      account: "office.demo",
      password: "123456",
      name: "Văn phòng (Demo)",
      modules: ["REPORTS"],
      scope: { sites: ["XSX"], wcs: ["B4"], devices: ["KIOSK-XSX-B4-08"] },
    },
    {
      account: "locked.demo",
      password: "123456",
      name: "Tài khoản bị khóa (Demo)",
      locked: true,
      modules: ["MES-EXECUTION"],
      scope: { sites: ["XSX"], wcs: ["B4"], devices: ["KIOSK-XSX-B4-08"] },
    },
    {
      account: "b5.demo",
      password: "123456",
      name: "Trạm B5 (Demo)",
      modules: ["MES-EXECUTION"],
      scope: { sites: ["XSX"], wcs: ["B5"], devices: ["KIOSK-XSX-B5-01"] },
    },
  ];
  // One demo account per station: signing in assigns the kiosk to `station`
  // and only workers whose own Work Center is that station may enter.
  for (const [account, station, label, quick] of [
    ["giacong.demo", "B4", "Gia công", ["06312", "05679", "00887", "01001"]],
    ["wax.demo", waxWc, "Wax setting", ["03101", "03102"]],
    ["stone.demo", "WC-0137", "Stone check", ["02468"]],
    ["ducmay.demo", "WC-M01", "Đúc máy", ["04201"]],
  ])
    accounts.push({
      account,
      password: "123456",
      name: `Trạm ${label} (Demo)`,
      station,
      label,
      quick, // employee codes offered on the demo login
      modules: ["MES-EXECUTION"],
      scope: {
        sites: ["XSX", "Xưởng Wax - Resin", "Xưởng Sản xuất"],
        wcs: [station],
        devices: ["KIOSK-XSX-B4-08"],
      },
    });
  // Shift calendar (demo-config; the real calendar comes from MES).
  const shifts = [
    { id: "CA1", name: "Ca 1", from: "06:00", to: "14:00" },
    { id: "CA2", name: "Ca 2", from: "14:00", to: "22:00" },
    { id: "CA3", name: "Ca 3", from: "22:00", to: "06:00" },
  ];
  // Independent daily Bag lists for the other demo employees (05679: 16,
  // 00887: 12). Never shared with 06312.
  function workerBags(ownerId, base, count) {
    const now = Date.now();
    return Array.from({ length: count }, (_, i) => {
      const qty = 3 + (i % 5),
        done = i >= count - 2;
      return enrich(
        {
          id: String(base + i + 1),
          ownerId,
          wc: "B4",
          item: "R_" + ownerId.slice(-3) + String(5100 + i) + "-Y-W-16",
          mo: "MO-" + ownerId + "-" + String(i + 1).padStart(2, "0"),
          qty,
          input: 10 + (i % 4),
          previousWeight: 10 + (i % 4),
          state: done ? "out" : "in",
          receivedQty: done ? qty : null,
          receivedAt: done ? now - 7200000 : null,
          startedAt: done ? now - 6600000 : null,
          offAt: done ? now - 4000000 : null,
          outAt: done ? now - 3600000 : null,
          good: done ? qty : null,
          ng: done ? 0 : null,
          runMs: done ? 2600000 : 0,
          runSince: null,
          pauseSince: null,
          pauseMs: 0,
          reason: "",
          weighing: null,
          assignedAt: now - 9000000,
          assignedBy: "QC · Mô phỏng",
          events: done
            ? [
                { at: now - 7200000, text: "Đã nhận Bag · IN", type: "IN" },
                { at: now - 3600000, text: "Đã bàn giao · OUT", type: "OUT" },
              ]
            : [{ at: now - 9000000, text: "QC phân công · Chưa tiếp nhận" }],
        },
        i + 3,
      );
    });
  }

  /* ================= Work Center master data =================
     `src` marks where each value comes from:
       "mes-screenshot"  · read from the real MES screenshots,
       "synthetic"       · demo-only value (never a Production rule),
       "pending"         · not known yet (shown as Unknown).
     Tri-state values keep N/A, Disabled, Unknown and Required apart:
       { state: "na" | "disabled" | "enabled" | "required" | "unknown" }. */
  const T = (state, extra = {}) => ({ state, ...extra });
  const workCenters = {
    // Real Work Center (MES screenshot) · Wax setting.
    "K6-1164031366-0002": {
      src: "mes-screenshot",
      id: "3a2113f2-f012-4776-89bc-9cfd8c9f482a",
      code: "K6-1164031366-0002",
      standardCode: "WC-0006",
      standardName: "Wax setting",
      description: "Gắn đá trên sáp",
      status: "Hoạt động",
      operatorType: "Người vận hành",
      createdBy: null,
      createdAt: null,
      org: {
        site: null,
        productionUnit: "Xưởng Wax - Resin",
        line: "Sáp 1",
        seat: null,
        machine: null,
      },
      operation: {
        defaultHeadcount: "25.0000",
        utilization: "100.0000%",
        executionMode: "HUMAN_ONLY", // "Chỉ người"
        trackingMode: "1", // raw MES value, meaning not interpreted
        afterOutDomain: null,
        routingLinked: "0",
        processes: 0,
        skillHeadcount: null,
      },
      scope: {
        productGroups: ["Sản phẩm", "Mẫu"],
        productTypes: null,
        requiredPhases: ["IN", "OUT"],
      },
      control: {
        hasMachine: T("disabled"),
        materialControl: T("disabled"),
        finishedProductWeight: T("na"),
        finishedProductQuantity: T("na"),
        scrapWeight: T("na"),
        scrapQuantity: T("na"),
        carotWeight: T("na"),
        brokenStoneWeight: T("na"),
      },
      // Full / Partial OUT not readable in the screenshot: unknown.
      out: { full: T("unknown"), partial: T("unknown") },
    },
    // Stone check · only the fields visible in the IN popup screenshot.
    "WC-0137": {
      src: "mes-screenshot",
      id: null,
      code: "WC-0137", // real Work Center code unknown; standard code used as key
      standardCode: "WC-0137",
      standardName: "Stone check",
      description: null,
      status: null,
      operatorType: null,
      org: {
        site: null,
        productionUnit: "Xưởng Sản xuất",
        line: null,
        seat: null,
        machine: null,
      },
      operation: { executionMode: null, trackingMode: null },
      scope: { productGroups: null, productTypes: null, requiredPhases: null },
      control: {
        hasMachine: T("unknown"),
        materialControl: T("unknown"),
        finishedProductWeight: T("unknown"),
        finishedProductQuantity: T("unknown"),
        scrapWeight: T("unknown"),
        scrapQuantity: T("unknown"),
        carotWeight: T("unknown"),
        brokenStoneWeight: T("unknown"),
      },
      out: { full: T("unknown"), partial: T("unknown") },
    },
    // Synthetic machine Work Center (Scenario C).
    "WC-M01": {
      src: "synthetic",
      id: null,
      code: "WC-M01",
      standardCode: "WC-M01",
      standardName: "Đúc máy (Demo)",
      description: "Synthetic Demo Data",
      status: "Hoạt động",
      operatorType: "Người + Máy",
      org: {
        site: "XSX",
        productionUnit: "Xưởng Sản xuất",
        line: "Line 02",
        seat: "M1",
        machine: "M-2201",
      },
      operation: { executionMode: "HUMAN_MACHINE", trackingMode: null },
      scope: {
        productGroups: ["Sản phẩm"],
        productTypes: null,
        requiredPhases: ["IN", "SETUP", "ON", "OFF", "OUT"],
      },
      control: {
        hasMachine: T("enabled"),
        materialControl: T("unknown"),
        finishedProductWeight: T("required"),
        finishedProductQuantity: T("required"),
        scrapWeight: T("na"),
        scrapQuantity: T("na"),
        carotWeight: T("na"),
        brokenStoneWeight: T("na"),
      },
      out: { full: T("enabled"), partial: T("unknown") },
    },
    // Legacy demo station (all synthetic).
    B4: {
      src: "synthetic",
      id: null,
      code: "B4",
      standardCode: "B4",
      standardName: "Gia công",
      description: "Synthetic Demo Data",
      status: "Hoạt động",
      operatorType: "Người + Máy",
      org: {
        site: "XSX",
        productionUnit: "XSX",
        line: "Line 01",
        seat: "08",
        machine: "M-1233",
      },
      operation: { executionMode: null, trackingMode: null },
      scope: { productGroups: null, productTypes: null, requiredPhases: null },
      control: {
        hasMachine: T("enabled"),
        materialControl: T("unknown"),
        finishedProductWeight: T("required"),
        finishedProductQuantity: T("unknown"),
        scrapWeight: T("unknown"),
        scrapQuantity: T("unknown"),
        carotWeight: T("unknown"),
        brokenStoneWeight: T("unknown"),
      },
      out: { full: T("enabled"), partial: T("unknown") },
    },
  };
  // Kiosk stations (device provisioning, demo). The station decides the WC.
  const stations = {
    B4: {
      wc: "B4",
      site: "XSX",
      line: "Line 01",
      seat: "08",
      machine: "M-1233",
    },
    "K6-1164031366-0002": {
      wc: "K6-1164031366-0002",
      site: "Xưởng Wax - Resin",
      line: "Sáp 1",
      seat: "",
      machine: "",
      seatRequired: false,
    },
    "WC-0137": {
      wc: "WC-0137",
      site: "Xưởng Sản xuất",
      line: "—",
      seat: "",
      machine: "",
      seatRequired: false,
    },
    "WC-M01": {
      wc: "WC-M01",
      site: "XSX",
      line: "Line 02",
      seat: "M1",
      machine: "M-2201",
    },
  };
  /* Reject IN reasons (master data). The 14 names are read from the real MES
     screenshot; codes and categories are proposed grouping for the touch UI. */
  const rejectInReasons = [
    ["RJ01", "Cần điều phối lại (sai máy)", "Điều phối"],
    ["RJ02", "Máy đang bảo trì", "Máy móc"],
    ["RJ03", "Máy móc hư không vận hành được", "Máy móc"],
    ["RJ04", "Vắng mặt", "Nhân sự"],
    ["RJ05", "Cần điều phối lại (không đủ kỹ năng)", "Điều phối"],
    ["RJ06", "Đang bận (Hướng dẫn đào tạo nhân viên mới)", "Nhân sự"],
    ["RJ07", "Đang bận (Hỗ trợ WC khác)", "Nhân sự"],
    ["RJ08", "Màu kim loại, stamp tuổi không đúng với nhãn", "Vật tư"],
    ["RJ09", "Loại cast không đúng với bao hàng", "Vật tư"],
    ["RJ10", "Loại findings không đúng với bao hàng", "Vật tư"],
    ["RJ11", "Thiếu số lượng đá", "Vật tư"],
    ["RJ12", "Thiếu số lượng findings", "Vật tư"],
    ["RJ13", "Thiếu số lượng cast", "Vật tư"],
    [
      "RJ14",
      "Cast bị rỗ bọt nhiều / biến dạng nặng / thiếu chi tiết",
      "Vật tư",
    ],
  ].map(([code, name, category], i) => ({
    code,
    name,
    category,
    order: i + 1,
    noteRequired: false,
    src: "mes-screenshot",
  }));
  /* Bag fixtures for the Work Center scenarios. Values read from the MES
     screenshots are kept as-is; everything else is flagged `synthetic`. */
  function scenarioBags(ownerId = "06312") {
    const now = Date.now(),
      base = (b) =>
        enrich({
          ownerId,
          valid: true,
          priority: null,
          requiresSetup: false,
          name: null,
          purity: null,
          color: null,
          bagType: null,
          bagCategory: null,
          previousItem: null,
          mo: null,
          image: null,
          technical: "",
          productionNote: "",
          qtyUnit: "pcs",
          receivedQty: null,
          receivedAt: null,
          startedAt: null,
          offAt: null,
          outAt: null,
          runMs: 0,
          runSince: null,
          pauseSince: null,
          pauseMs: 0,
          pendingMs: 0,
          legacyWaitMs: 0,
          setupMs: 0,
          setupSince: null,
          good: null,
          ng: null,
          weighing: null,
          weights: [],
          receivingRevision: 0,
          state: mesStatusStates[b.originalMesStatus] || "in",
          assignedAt: null,
          events: [{ at: null, text: "Đã điều phối", type: "ASSIGNED" }],
          ...b,
        });
    const wax = waxWc;
    // Scenario A · Wax setting (MES screenshot). Only 01935 has full detail.
    const waxBags = [
      base({
        id: "K6F-F1821736-01935",
        wc: wax,
        bagType: "HTJ_ORDER",
        item: "K6-ITEM",
        qty: 1,
        input: 1,
        previousWeight: 1,
        weightUnit: "lượng",
        standardTimeDisplay: "01:00", // raw MES display; unit not confirmed
        src: "mes-screenshot",
        originalMesStatus: "Đã điều phối",
        bagGroup: null,
        dispatchRank: 0,
      }),
      ...waxBagCodes.slice(1).map((id, i) =>
        base({
          id,
          wc: wax,
          bagType: "HTJ_ORDER",
          item: "K6-ITEM",
          // Unknown in the supplied reference; never invent handover data.
          qty: null,
          input: null,
          previousWeight: null,
          weightUnit: null,
          originalMesStatus: "Đã điều phối",
          bagGroup: null,
          dispatchRank: i + 1,
          src: "mes-reference",
        }),
      ),
    ];
    // Scenario B · Stone check (IN popup screenshot).
    const stone = [
      base({
        id: "SO-261100012",
        wc: "WC-0137",
        bagType: "SALES_ORDER",
        item: "SO-261100012",
        purity: "61Y",
        qty: 4,
        input: 4.213,
        previousWeight: 4.213,
        weightUnit: "lượng",
        inWeightSource: "mc",
        src: "mes-screenshot",
      }),
    ];
    // Scenario C · machine execution (synthetic).
    const machine = [
      base({
        id: "MC-DEMO-0001",
        wc: "WC-M01",
        bagType: "Bag sản xuất",
        item: "R_DEMO-M01-0001",
        name: "Nhẫn đúc máy (Demo)",
        purity: "18K",
        qty: 6,
        input: 18.25,
        previousWeight: 18.25,
        // Synthetic demo record declared in Lượng (project weight standard).
        weightUnit: "lượng",
        requiresSetup: true,
        standardMs: 45 * 60000,
        src: "synthetic",
      }),
      // Scenario E · missing data (synthetic, long codes, nothing optional).
      base({
        id: "K6F-F1821736-LONGCODE-0000987650001-REWORK",
        wc: "WC-M01",
        bagType: null,
        item: "K6-ITEM-VERY-LONG-PRODUCT-CODE-0000000000987650001-ABCDEFG",
        qty: 2,
        input: null,
        previousWeight: null,
        weightUnit: null,
        src: "synthetic",
      }),
    ];
    return [...waxBags, ...stone, ...machine];
  }
  // Bags of the single-station demo workers (synthetic).
  function stationBags(now = Date.now()) {
    const list = (prefix, ownerId, wc, count, more = {}) =>
      Array.from({ length: count }, (_, i) => {
        const qty = 2 + (i % 4),
          ready = i < Math.ceil(count / 2),
          input = Number((qty * 1.25).toFixed(4));
        return enrich(
          {
            id: `${prefix}-${String(i + 1).padStart(2, "0")}`,
            ownerId,
            wc,
            mo: `MO-${prefix}`,
            item: `R_${prefix}-${String(i + 1).padStart(2, "0")}`,
            qty,
            input,
            previousWeight: input,
            weightUnit: "lượng",
            state: ready ? "ready" : "in",
            receivedQty: ready ? qty : null,
            receivedAt: ready ? now - 600000 : null,
            startedAt: null,
            offAt: null,
            outAt: null,
            good: null,
            ng: null,
            runMs: 0,
            runSince: null,
            pauseSince: null,
            pauseMs: 0,
            pendingMs: 0,
            legacyWaitMs: 0,
            reason: "",
            weighing: null,
            assignedAt: now - 900000,
            assignedBy: "QC · Mô phỏng",
            events: [{ at: now - 900000, text: "QC phân công · Demo" }],
            ...more,
          },
          i + 1,
        );
      });
    return [
      ...list("WAX-A", "03101", waxWc, 6),
      ...list("WAX-B", "03102", waxWc, 4),
      ...list("DUC", "04201", "WC-M01", 4, {
        name: "Nhẫn đúc máy (Demo)",
        requiresSetup: true,
        standardMs: 45 * 60000,
      }),
    ];
  }
  // One-time migration of the older Wax demo values. Runtime execution,
  // requests and measurements are retained; no state transition is inferred
  // from the immutable original MES status.
  function alignBagData(s) {
    if (s.bagDataVersion >= 1) return s;
    const references = scenarioBags().filter((b) => b.wc === waxWc);
    // Saved production identities are immutable, including legacy synthetic
    // records. Only fresh Wax fixtures/generators use the new identifiers.
    for (const b of s.bags) {
      const ref = references.find((x) => x.id === b.id && b.wc === waxWc);
      if (!ref) {
        b.dataOrigin = "synthetic";
        b.dataLabel = "Synthetic Demo Data";
        continue;
      }
      const oldGenerated = String(b.src || "").includes(
        "synthetic (qty / weight)",
      );
      // Only remove old fixture data, never a worker's saved receipt/output.
      if (oldGenerated && !b.receivedAt) {
        b.qty = ref.qty;
        b.input = ref.input;
        b.previousWeight = ref.previousWeight;
        b.weightUnit = ref.weightUnit;
      }
      Object.assign(b, {
        item: ref.item,
        bagType: ref.bagType,
        name: null,
        purity: null,
        color: null,
        mo: null,
        priority: b.prioritySource === "mes" ? b.priority : null,
        bagCategory: b.bagGroupSource === "mes" ? b.bagCategory : null,
        bagGroup: b.bagGroupSource === "mes" ? b.bagGroup : null,
        originalMesStatus: "Đã điều phối",
        dispatchRank: ref.dispatchRank,
        dataOrigin: "mes-reference",
        dataLabel: "MES Reference · Demo Data",
        src: ref.src,
      });
    }
    s.bagDataVersion = 1;
    return s;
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
    // Wax setting (WC-0006). Execution config: demo-config unless noted.
    "K6-1164031366-0002": {
      name: "Wax setting",
      weightPrecision: 4,
      weightUnit: null, // read from the Bag (MES): "lượng"
      machineId: null,
      executionMode: "HUMAN_ONLY",
      in: { mode: "handover", allowReject: true, src: "demo-config" },
      // MES flow screenshot: OUT without weighing; MC supervisor (demo rule).
      out: {
        weightMode: "none",
        mcSupervisor: "required",
        noteRequired: false,
        partial: "unknown",
        src: "mes-flow-screenshot · demo-config",
      },
      rejectIn: { reasons: "*" },
      fields: [],
      actions: ["guide", "mc-weigh", "issue"],
      contextualActions: {
        "mc-weigh": {
          states: ["off"],
          permission: "mcConfirm",
          source: "demo-config",
        },
      },
      technicalSpecs: [
        { label: "Đường kính Flask", key: "flaskDiameter", unit: "mm" },
      ],
      off: {
        reasons: ["Hoàn thành công đoạn", "Hết ca làm việc", "Khác"],
        batchOff: false,
        partialOff: false,
        checklistFailPolicy: "require-note",
        source: "demo-config",
      },
      checklists: [],
      guide: {
        title: "Hướng dẫn công đoạn Wax setting",
        steps: [
          "Quét mã Bag, kiểm tra thông tin bàn giao rồi xác nhận IN.",
          "Bắt đầu · ON khi gắn đá trên sáp.",
          "OFF khi hoàn tất; OUT không yêu cầu cân (theo luồng MES).",
        ],
        source: "demo-config",
      },
      receiving: { interruption: "record-only", source: "demo-config" },
    },
    // Stone check (WC-0137): IN uses the weight recorded by MC.
    "WC-0137": {
      name: "Stone check",
      // Presentation only: business permission and PAUSE rules remain in US-12.
      executionQuickActions: [{
        id: "stone-exchange", task: "broken-request", type: "stone",
        label: "Khai báo đổi trả đá", icon: "gem", states: ["on", "pause"],
      }],
      weightPrecision: 4,
      weightUnit: null,
      machineId: null,
      executionMode: null,
      in: { mode: "mc-weight", allowReject: true, src: "mes-screenshot" },
      out: {
        weightMode: "mc",
        mcSupervisor: "none",
        noteRequired: false,
        partial: "unknown",
        src: "demo-config",
      },
      rejectIn: { reasons: "*" },
      fields: [],
      actions: ["guide", "mc-weigh", "issue"],
      contextualActions: {
        "mc-weigh": {
          states: ["off"],
          permission: "mcConfirm",
          source: "demo-config",
        },
      },
      technicalSpecs: [],
      off: {
        reasons: ["Hoàn thành công đoạn", "Hết ca làm việc", "Khác"],
        batchOff: false,
        partialOff: false,
        checklistFailPolicy: "require-note",
        source: "demo-config",
      },
      receiving: { interruption: "record-only", source: "demo-config" },
    },
    // Synthetic machine Work Center (Scenario C / E).
    "WC-M01": {
      name: "Đúc máy (Demo)",
      weightPrecision: 4,
      weightUnit: "lượng",
      machineId: "M-2201",
      executionMode: "HUMAN_MACHINE",
      in: { mode: "handover", allowReject: true, src: "synthetic" },
      out: {
        weightMode: "station",
        mcSupervisor: "none",
        noteRequired: false,
        partial: "unknown",
        src: "synthetic",
      },
      rejectIn: { reasons: "*" },
      fields: [],
      actions: ["weigh", "issue", "machine-issue", "guide"],
      technicalSpecs: [
        { label: "Đường kính Flask", key: "flaskDiameter", unit: "mm" },
      ],
      off: {
        reasons: ["Hoàn thành công đoạn", "Hết ca làm việc", "Khác"],
        batchOff: false,
        partialOff: true,
        checklistFailPolicy: "require-note",
        source: "synthetic",
      },
      receiving: { interruption: "record-only", source: "synthetic" },
    },
    B4: {
      name: "Gia công",
      // Gold industry number format: 4 decimals (project standard).
      weightPrecision: 4,
      weightUnit: "lượng",
      machineId: "M-1233",
      // Receiving (IN) is a confirmation after the Scan-first barcode check:
      // no weighing, quantity / weight entry or checkboxes at IN.
      receiving: {
        // Stopping work to receive another Bag: log only, never change timers (BA to confirm).
        interruption: "record-only",
        source: "demo-config",
      },
      in: { mode: "handover", allowReject: true, src: "demo-config" },
      // Existing demo rule: output weighing after OFF before OUT
      // (settings.requireOutputScale).
      out: {
        weightMode: "station",
        mcSupervisor: "none",
        noteRequired: false,
        partial: "unknown",
        src: "demo-config",
      },
      rejectIn: { reasons: "*" },
      fields: [],
      actions: [
        "weigh",
        "return",
        "material",
        "solder",
        "issue",
        "machine-issue",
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
        // Simplified OFF Checklist: defect pieces are asked only when a criterion
        // is "Không đạt" ("on-fail"); omit to never ask. Pending BA confirmation.
        defectQty: "on-fail",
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
              // Several reference images per result are supported.
              okImages: [refImage("#2e7d5b", "Đ1"), refImage("#2e7d5b", "Đ2")],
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
        "mc-weigh": {
          states: ["off"],
          permission: "mcConfirm",
          source: "demo-config",
        },
      },
    },
  };
  // Pause reasons as configured by administrators (demo-config). Fields:
  // code, name, category, icon, order, sites, productionUnits, workcenters,
  // states, actionType ("reason-only" | "reason-with-action"), form (linked
  // business form), requiresPause (ON: confirm PAUSE before the form opens;
  // default false), requiredNote, requiredEvidence, resumeCondition,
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
    requiresPause: false,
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
    R("broken-request", "Khai báo đổi trả", "Sự cố & phát sinh", "gem", 120, {
      form: "broken-request",
      permission: "request",
      confirmLabel: "Dừng & Khai báo đổi trả",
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
    const wax = worker.wc === waxWc;
    const sequence =
      Math.max(
        381746470,
        ...state.bags.map(
          (b) => Number(b.id.replace(/^SYNTHETIC-WAX-/, "")) || 0,
        ),
      ) +
      1 +
      offset;
    const id = wax ? "SYNTHETIC-WAX-" + sequence : String(sequence),
      at = Date.now();
    return enrich({
      id,
      ownerId: worker.id,
      wc: worker.wc,
      item: wax ? "K6-ITEM" : "R_QC-DEMO-" + id.slice(-4),
      mo: wax ? null : "MO-QC-DEMO",
      dataOrigin: "synthetic",
      dataLabel: "Synthetic Demo Data",
      qty: 4,
      input: 12.5,
      previousWeight: 12.5,
      weightUnit:
        state.bags.find((b) => b.wc === worker.wc && b.weightUnit)
          ?.weightUnit ||
        operations[worker.wc]?.weightUnit ||
        null,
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
    demoProductPhotos,
    demoMedia,
    expand,
    makeSession,
    device,
    accounts,
    shifts,
    workerBags,
    workCenters,
    stations,
    rejectInReasons,
    scenarioBags,
    stationBags,
    waxWc,
    waxBagCodes,
    mesStatusStates,
    alignBagData,
    operations,
    assignedBag,
    receivingCase,
    stoneBom,
    mcStaff,
    childBags,
    pauseReasons,
  };
})();
