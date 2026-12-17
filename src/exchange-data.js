/* US-12 · Đổi trả Đá / Finding: demo master data and configuration.
   Everything here is synthetic. Production reads MO, BOM, Stamp and stock from
   MES / Kho; rules marked `ba` are waiting for BA confirmation. */
window.Sevago = window.Sevago || {};
Sevago.ExchangeData = (() => {
  const svg = (body) =>
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${body}</svg>`,
    );
  const gem = (fill) =>
    svg(
      `<path d="M12 6h16l8 10-16 18L4 16z" fill="${fill}" stroke="#0003"/><path d="M4 16h32M12 6l8 28 8-28" fill="none" stroke="#fff8"/>`,
    );
  const part = (body) =>
    svg(
      `<g fill="none" stroke="#b08a2e" stroke-width="3" stroke-linecap="round">${body}</g>`,
    );
  // kind: "main" (Đá chủ, needs a Stamp) | "hand" (Đá gắn tay).
  // Weights keep the unit of their source: never converted here.
  const stoneBom = [
    { code: "RUBY-3MM", name: "Ruby tròn 3 mm", kind: "hand", perPiece: 2, weight: "0.1200 ct", image: gem("#c2185b") },
    { code: "SAPP-2MM", name: "Sapphire tròn 2 mm", kind: "hand", perPiece: 6, weight: "0.0400 ct", image: gem("#1e5aa8") },
    { code: "EMER-4MM", name: "Emerald 4 mm", kind: "main", perPiece: 2, weight: "", image: gem("#1f8a5b") },
    { code: "CZ-WH-1.5MM", name: "CZ trắng 1.5 mm", kind: "hand", perPiece: 4, weight: "0.0150 ct", image: gem("#dfe8ee") }, // demo: out of stock
  ];
  const findingBom = [
    { code: "DCP-08", name: "Khóa càng cua", group: "Khóa – Charm", size: "8 mm", perPiece: 2, image: part('<circle cx="20" cy="22" r="10"/><path d="M20 12V6"/>') },
    { code: "BALL-WH-2MM", name: "Dây bi trắng", group: "Dây", size: "2 mm", perPiece: 1, lengths: ["0.40", "0.45", "0.50"], image: part('<path d="M6 26c6-16 22-16 28 0" stroke-dasharray="1 5"/>') },
    { code: "POST-11", name: "Chốt bông tai", group: "Chốt", size: "11 mm", perPiece: 2, image: part('<path d="M10 20h20"/><circle cx="10" cy="20" r="4"/>') },
    { code: "BACK-05", name: "Nút chặn bông tai", group: "Chốt", size: "5 mm", perPiece: 2, image: part('<circle cx="14" cy="20" r="6"/><circle cx="26" cy="20" r="6"/>') }, // demo: out of stock
  ];
  const stamps = [
    { id: "ST-0451", stone: "EMER-4MM", weight: "0.3100 ct" },
    { id: "ST-0452", stone: "EMER-4MM", weight: "0.2950 ct" },
    { id: "ST-0453", stone: "EMER-4MM", weight: "0.3050 ct" },
  ];
  // qty = number of products of the MO (not of the Bag, which may be split).
  const mo = (item, extra = {}) => ({
    qty: 5,
    item,
    material: "Vàng",
    purity: "18K",
    color: "Trắng",
    stamps,
    ...extra,
  });
  const mos = {
    "MO-123": mo("R_US12-0123"),
    "MO-124": mo("R_US12-0124"),
    "MO-125": mo("R_US12-0125"),
    "MO-126": mo("R_US12-0126"),
    "MO-127": mo("R_US12-0127", { qty: 1 }),
    "MO-128": mo("R_US12-0128", { qty: 20 }),
    "MO-129": mo("R_US12-0129", { qty: 1 }),
    "MO-130": mo("R_US12-0130", { qty: 20 }),
    "MO-2400346": mo("R_482024-Y-W-16", { color: "Vàng" }),
  };
  const items = {};
  for (const m of Object.values(mos)) items[m.item] = { stone: stoneBom, finding: findingBom };
  // Requested five-product scenario; leave other demo BOMs unchanged.
  items[mos["MO-123"].item].stone = stoneBom.map(x => x.code === "SAPP-2MM" ? { ...x, perPiece: 4 } : x);
  const config = {
    source: "demo-config",
    // Bag states in which a declaration may start. ON is paused by the flow.
    states: ["on", "pause", "off"],
    // ba: BR-01 (Stone Check, Repair) vs AC-11 (adds Wax Set, Setting).
    stoneOperations: {
      "BR-01": ["Stone check", "Repair"],
      "AC-11": ["Stone check", "Repair", "Wax setting", "Wax set", "Setting"],
    },
    stoneRule: "BR-01",
    // A leader picks Bags of the team in these states (US-12.1: MO đang Paused).
    teamStates: ["pause"],
    supplyOperations: [
      { id: "K6-1164031366-0002", name: "Wax setting" },
      { id: "SETTING", name: "Setting" },
      { id: "WC-0137", name: "Stone check" },
      { id: "REPAIR", name: "Repair" },
      { id: "ASSEMBLING", name: "Assembling" },
      { id: "B4", name: "Gia công" },
      { id: "WC-M01", name: "Đúc máy" },
    ],
    findingSupplyDefault: "ASSEMBLING",
    // Allocation call: quick retries, then a slower schedule. Never a new ticket.
    retry: { callMs: 600, attempts: 3, delayMs: 1500, scheduleMs: 15000 },
    cancelReasons: ["Khai báo nhầm", "Đã xử lý tại chỗ", "Không còn nhu cầu", "Khác"],
    pageSize: 10,
    days: 30,
  };
  const stock = () => ({
    stone: { "RUBY-3MM": 4, "SAPP-2MM": 200, "EMER-4MM": 20, "CZ-WH-1.5MM": 0 },
    finding: { "DCP-08": 4, "BALL-WH-2MM": 20, "POST-11": 60, "BACK-05": 0 },
  });
  // Demo Bags: own list for the Stone Check worker and for the leader.
  function bags(now = Date.now()) {
    const bag = (id, ownerId, wc, moId, qty, state) =>
      Sevago.Mock.enrich(
        {
          id,
          ownerId,
          wc,
          mo: moId,
          item: mos[moId].item,
          name: "Nhẫn đính đá (Demo US-12)",
          purity: mos[moId].purity,
          color: mos[moId].color,
          qty,
          input: 12.5,
          previousWeight: 12.5,
          weightUnit: "lượng",
          state,
          receivedQty: state === "ready" ? qty : null,
          receivedAt: state === "ready" ? now - 600000 : null,
          startedAt: null,
          offAt: null,
          outAt: null,
          good: null,
          ng: null,
          runMs: 0,
          runSince: null,
          pauseSince: null,
          pauseMs: 0, pendingMs: 0, legacyWaitMs: 0,
          reason: "",
          weighing: null,
          assignedAt: now - 900000,
          assignedBy: "QC · Mô phỏng",
          events: [{ at: now - 900000, text: "QC phân công · Demo US-12" }],
        },
        1,
      );
    return [
      bag("US12-DEMO-01", "02468", "WC-0137", "MO-123", 5, "ready"),
      bag("US12-DEMO-02", "02468", "WC-0137", "MO-124", 3, "in"),
      bag("US12-DEMO-03", "01001", "B4", "MO-125", 5, "ready"),
      bag("US12-DEMO-04", "01001", "B4", "MO-126", 5, "in"),
      bag("US12-DEMO-05", "02468", "WC-0137", "MO-127", 1, "ready"),
      bag("US12-DEMO-06", "02468", "WC-0137", "MO-128", 20, "ready"),
      bag("US12-DEMO-07", "01001", "B4", "MO-129", 1, "ready"),
      bag("US12-DEMO-08", "01001", "B4", "MO-130", 20, "ready"),
    ];
  }
  return { config, mos, items, stock, bags };
})();
