/* US-12 · Mock of IOOO / Kho / KHSX / MC. Demo only: Production replaces this
   file with real APIs (Kafka, row locks and unique sequences live there).
   Every function re-checks its own preconditions; the UI is never trusted. */
window.Sevago = window.Sevago || {};
Sevago.ExchangeService = (() => {
  const Ex = Sevago.Exchange;
  const AUTO = { ioo: "Module IOOO", kho: "Module Kho", khsx: "Module KHSX", mc: "MC" };
  const store = (s) =>
    (s.exchange = s.exchange || {
      tickets: [],
      seq: {},
      stock: Sevago.ExchangeData.stock(),
      scenario: "normal",
    });
  // PREFIX-YYMM-XXXXX, numbered per month.
  function nextId(s, prefix, at) {
    const d = new Date(at),
      key = `${prefix}-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}`,
      seq = store(s).seq;
    seq[key] = (seq[key] || 0) + 1;
    return `${key}-${String(seq[key]).padStart(5, "0")}`;
  }
  const log = (t, at, actor, action, from = "", to = "", auto = true) =>
    t.audit.push({ at, actor, auto, action, from, to });
  function setStatus(t, status, at, actor, action, auto = true) {
    const from = t.status;
    t.status = status;
    log(t, at, actor, action, from ? Ex.STATUS[from][0] : "", Ex.STATUS[status][0], auto);
  }
  const get = (s, id) => {
    const t = store(s).tickets.find((x) => x.id === id);
    if (!t) throw Error("Không tìm thấy phiếu.");
    return t;
  };
  // One ticket per request ID, whatever the number of retries.
  function submit(s, b, d, at = Date.now()) {
    const old = store(s).tickets.find((t) => t.requestId === d.id);
    if (old) return old;
    Ex.assertDeclare(s, b, d.type);
    const errors = Ex.validate(s, b, d);
    if (errors.length) throw Error(errors[0]);
    const w = Sevago.Core.worker(s),
      mo = Ex.mo(b);
    const t = {
      id: nextId(s, Ex.TYPES[d.type].prefix, at),
      requestId: d.id,
      demoLayout: Boolean(b.demoLayout),
      type: d.type,
      bagId: b.id,
      mo: b.mo,
      moQty: mo.qty,
      item: b.item,
      material: mo.material,
      purity: mo.purity,
      color: mo.color,
      declareOp: b.wc,
      supply: d.supply,
      workerId: w.id,
      workerName: w.name,
      context: { workerId: w.id, bagId: b.id, mo: b.mo, item: b.item,
        workspace: { ...Sevago.Core.station(s) }, operation: b.wc,
        bagQty: b.receivedQty ?? b.qty },
      at,
      status: "",
      allocationResult: null, // "allocated" | "partial"
      allocationCalledAt: null,
      allocationAt: null,
      attempts: 0,
      nextCallAt: at,
      connectionError: false,
      pieces: d.pieces.map((p) => ({
        no: p.no,
        lines: p.lines.map((l) =>
          d.type === "stone"
            ? { ...l, need: Ex.need("stone", l), stampWeight: Ex.stampsOf(b, l.code).find((x) => x.id === l.stamp)?.weight || "" }
            : { ...l },
        ),
      })),
      summary: Ex.summary(b.item, d).map((r) => ({ ...r, allocated: null, missing: null, slipId: null })),
      slips: [],
      audit: [],
      cancel: null,
    };
    setStatus(t, "processing", at, `${w.id} – ${w.name}`, "Gửi phiếu", false);
    store(s).tickets.push(t);
    return t;
  }
  // Atomic and idempotent: a ticket is allocated at most once.
  function allocate(s, id, at = Date.now()) {
    const t = get(s, id),
      stock = store(s).stock[t.type];
    if (t.status !== "processing" || t.allocationAt) return t;
    t.allocationAt = at;
    t.connectionError = false;
    t.nextCallAt = null;
    for (const r of t.summary) {
      r.allocated = Math.min(r.need, stock[r.code] || 0);
      r.missing = r.need - r.allocated;
      stock[r.code] = (stock[r.code] || 0) - r.allocated;
    }
    const short = t.summary.filter((r) => r.missing > 0);
    t.allocationResult = short.length ? "partial" : "allocated";
    setStatus(t, short.length ? "short" : "waiting", at, AUTO.ioo, "Phân bổ tự động");
    // Kafka → Kho: one shortage slip per missing code of this ticket.
    for (const r of short) {
      if (t.slips.some((x) => x.code === r.code)) continue;
      const slip = { originalTicketId: t.id, id: nextId(s, "RWK", at), code: r.code, missing: r.missing, unit: r.unit, pieces: r.pieces, status: "Chờ xử lý", reworkId: null };
      t.slips.push(slip);
      r.slipId = slip.id;
      log(t, at, AUTO.kho, `Tạo phiếu báo thiếu ${slip.id} · ${r.code} · thiếu ${r.missing} ${r.unit}, gửi KHSX`);
    }
    return t;
  }
  function failCall(s, id, at = Date.now()) {
    const t = get(s, id),
      retry = Ex.cfg().retry;
    if (t.status !== "processing" || t.allocationAt) return t;
    t.attempts++;
    const scheduled = t.attempts >= retry.attempts;
    t.nextCallAt = at + (scheduled ? retry.scheduleMs : retry.delayMs);
    if (t.attempts <= retry.attempts)
      log(t, at, AUTO.ioo, `Kho không phản hồi, lần ${t.attempts}${scheduled ? ". Tự thử lại theo lịch" : ""}`);
    if (scheduled) t.connectionError = true;
    return t;
  }
  const due = (s, at = Date.now()) =>
    store(s).tickets.filter((t) => t.status === "processing" && !t.allocationAt && t.nextCallAt <= at);
  function rework(s, id, at = Date.now()) {
    const t = get(s, id),
      open = t.slips.filter((x) => !x.reworkId && x.status === "Chờ xử lý");
    if (t.status !== "short" || !open.length)
      throw Error("Chỉ tạo Rework Order cho phiếu đang Thiếu nguyên liệu.");
    for (const x of open) {
      x.reworkId = nextId(s, "RO", at);
      x.status = "Chờ bổ sung";
    }
    setStatus(t, "producing", at, AUTO.khsx, `Tạo Rework Order ${open.map((x) => x.reworkId).join(", ")}`);
    return t;
  }
  function replenish(s, id, at = Date.now()) {
    const t = get(s, id);
    if (!["short", "producing"].includes(t.status))
      throw Error("Phiếu không còn thiếu nguyên liệu.");
    for (const r of t.summary) {
      r.allocated = r.need;
      r.missing = 0;
    }
    for (const x of t.slips) x.status = "Hoàn thành";
    t.allocationResult = "allocated";
    setStatus(t, "waiting", at, AUTO.ioo, "Đã bổ sung đủ toàn bộ mã");
    return t;
  }
  function supply(s, id, at = Date.now()) {
    const t = get(s, id);
    if (t.status !== "waiting" || t.summary.some((r) => r.missing !== 0))
      throw Error("Chỉ cấp khi toàn bộ mã đã đủ phân bổ.");
    setStatus(t, "done", at, AUTO.mc, "Chuyển trọng lượng / số lượng cấp cho Bag", false);
    return t;
  }
  function cancel(s, id, reason, at = Date.now()) {
    const t = get(s, id),
      w = Sevago.Core.worker(s),
      why = Ex.cancelBlocked(w, t);
    if (why) throw Error(why);
    if (!String(reason || "").trim()) throw Error("Nhập lý do hủy.");
    for (const r of t.summary)
      if (r.allocated) store(s).stock[t.type][r.code] += r.allocated;
    t.cancel = { workerId: w.id, workerName: w.name, at, reason: reason.trim() };
    t.nextCallAt = null;
    setStatus(t, "cancelled", at, `${w.id} – ${w.name}`, `Hủy phiếu · ${t.cancel.reason}`, false);
    if (t.summary.some((r) => r.allocated))
      log(t, at, AUTO.kho, "Trả phân bổ về tồn khả dụng");
    for (const x of t.slips)
      if (!x.reworkId) {
        x.status = "Đã hủy";
        log(t, at, AUTO.kho, `Hủy phiếu báo thiếu ${x.id}`);
      }
    return t;
  }
  /* Demo data, added once: Bags of the two US-12 workers and one sample ticket
     per status, produced by the functions above so their audit is consistent. */
  function seed(s) {
    const sample = Sevago.ExchangeData.bags();
    // Also reaches a browser that already holds an earlier demo state.
    s.bags.push(...sample.filter((x) => !s.bags.some((b) => b.id === x.id)));
    if (s.exchange) return;
    const st = store(s),
      day = 86400000,
      now = Date.now();
    st.stock = { stone: { "RUBY-3MM": 99, "SAPP-2MM": 99, "EMER-4MM": 1 }, finding: { "DCP-08": 99, "BALL-WH-2MM": 99, "POST-11": 1 } };
    const add = (type, owner, bagId, daysAgo, rows, steps = []) => {
      const at = now - daysAgo * day,
        bag = { ...sample.find((b) => b.id === bagId), state: "pause" },
        as = { ...s, bags: [bag], activeExecutionBagId: null, settings: { ...s.settings, device: null, deviceWc: bag.wc },
          auth: { ...s.auth, workerId: owner, authenticated: true, locked: false, workspaceConfirmed: true } },
        d = Ex.create(as, bag, type);
      for (const [no, code, values] of rows) {
        Ex.addLine(bag, d, no, code);
        Object.assign(d.pieces[no - 1].lines.at(-1), values);
      }
      const t = submit(as, bag, d, at);
      let step = at;
      for (const run of [allocate, ...steps]) run(as, t.id, (step += 60000));
      return t;
    };
    add("stone", "01001", "US12-DEMO-03", 6, [[1, "RUBY-3MM", { dropped: 1 }]], [supply]);
    add("stone", "02468", "US12-DEMO-01", 5, [[2, "SAPP-2MM", { chisel: 2, loose: 1 }]]);
    add("stone", "01001", "US12-DEMO-03", 4, [[1, "EMER-4MM", { stamp: "ST-0451", other: 2 }]]);
    add("stone", "01001", "US12-DEMO-04", 3, [[3, "EMER-4MM", { stamp: "ST-0452", chisel: 1 }]], [rework]);
    add("stone", "01001", "US12-DEMO-04", 2, [[1, "SAPP-2MM", { dropped: 3 }]], [(a, id, at) => cancel(a, id, "Khai báo nhầm", at)]);
    add("finding", "01001", "US12-DEMO-03", 4, [[1, "BALL-WH-2MM", { length: "0.45", qty: 1 }]]);
    add("finding", "01001", "US12-DEMO-04", 2, [[2, "POST-11", { qty: 2 }]], [rework]);
    st.stock = Sevago.ExchangeData.stock();
  }
  return { store, get, submit, allocate, failCall, due, rework, replenish, supply, cancel, seed };
})();
