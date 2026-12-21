/* US-12 · Đổi trả Đá (SER) / Finding – Component HTJ (CER).
   Pure rules: permission, draft, validation, summary, list filters. No DOM and
   no writes outside the draft passed in. Tickets are written only by
   Sevago.ExchangeService, the stand-in for IOOO / Kho / KHSX / MC. */
window.Sevago = window.Sevago || {};
Sevago.Exchange = (() => {
  const Data = () => Sevago.ExchangeData,
    cfg = () => Data().config,
    worker = (s) => Sevago.Core.worker(s);
  const TYPES = {
    stone: { label: "Đá", title: "Khai báo đổi trả Đá", prefix: "SER", code: "Mã đá", unit: "viên" },
    finding: { label: "Finding", title: "Khai báo đổi trả Finding", prefix: "CER", code: "Mã Component HTJ", unit: "pcs" },
  };
  const STATUS = {
    processing: ["Chờ xử lý", "warning"],
    waiting: ["Chờ cấp", "accent"],
    short: ["Thiếu nguyên liệu", "error"],
    producing: ["Đang sản xuất", "warning"],
    done: ["Hoàn thành", "success"],
    cancelled: ["Đã hủy", ""],
  };
  const DEFECTS = [
    ["other", "Bể do công đoạn khác"],
    ["chisel", "Bể do đục đá"],
    ["dropped", "Số viên rớt"],
  ];
  const isLeader = (w) => w.role === "leader";
  const opName = (wc) =>
    cfg().supplyOperations.find((o) => o.id === wc)?.name ||
    Sevago.Mock.workCenters[wc]?.standardName ||
    wc;
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

  /* ---------- Permission ---------- */
  // Types this worker may declare for a Bag of their own.
  function types(s, b) {
    const w = worker(s);
    if (isLeader(w)) return ["stone", "finding"];
    const rule = cfg().stoneOperations[s.settings.exchangeStoneRule || cfg().stoneRule],
      name = Sevago.Mock.workCenters[b.wc]?.standardName || b.wc;
    return w.permissions.includes("request") && rule.some((x) => same(x, name))
      ? ["stone"]
      : [];
  }
  // Same shape as operation.contextualActions, for Sevago.BusinessActions.
  const rule = (s, b) =>
    b && types(s, b).length ? { states: cfg().states, source: cfg().source } : null;
  const canManage = (s) => isLeader(worker(s));
  const inTeam = (w, wc) => (w.wcs || [w.wc]).includes(wc);
  const mo = (b) => Data().mos[b.mo] || null;
  const bom = (item, type) => Data().items[item]?.[type] || [];
  // Why a declaration cannot start because of master data ("" when it can).
  function blocked(b, type) {
    if (!b.valid) return b.invalidReason || "Bag chưa hợp lệ.";
    if (!mo(b)) return "MES chưa có số lượng sản phẩm của MO. Liên hệ MC.";
    if (!bom(b.item, type).length)
      return `Item ${b.item} chưa có BOM ${TYPES[type].label}. Liên hệ kỹ thuật.`;
    return "";
  }
  // Paused Bags of the team a leader may declare Finding for. Ownership of the
  // Bag never changes.
  const teamBags = (s) =>
    canManage(s)
      ? s.bags.filter(
          (b) =>
            inTeam(worker(s), b.wc) &&
            cfg().teamStates.includes(b.state) &&
            !blocked(b, "finding"),
        )
      : [];
  function assertDeclare(s, b, type) {
    if (!b) throw Error("Không tìm thấy Bag.");
    if (!TYPES[type]) throw Error("Loại đổi trả không hợp lệ.");
    const w = worker(s);
    if (b.ownerId === w.id) {
      Sevago.Core.assertBag(s, b, "execute");
      if (!types(s, b).includes(type))
        throw Error(
          type === "finding"
            ? "Chỉ Tổ trưởng được khai báo đổi trả Finding. Báo Tổ trưởng."
            : "Công đoạn này không được khai báo đổi trả Đá.",
        );
      if (!cfg().states.includes(b.state))
        throw Error("Không khai báo đổi trả ở trạng thái Bag hiện tại.");
    } else if (type !== "finding" || !teamBags(s).some((x) => x.id === b.id))
      throw Error("Bag ngoài phạm vi khai báo của bạn.");
    const why = blocked(b, type);
    if (why) throw Error(why);
  }

  /* ---------- Draft ---------- */
  const draftKey = (s, b, type) => `${worker(s).id}:${b.id}:${b.mo}:${type}`;
  let seq = 0;
  const uid = () =>
    Date.now().toString(36) + (++seq).toString(36) + Math.random().toString(36).slice(2, 6);
  function create(s, b, type) {
    return {
      id: "EX-" + uid(),
      type,
      bagId: b.id,
      mo: b.mo,
      workerId: worker(s).id,
      supply: type === "finding" ? cfg().findingSupplyDefault : b.wc,
      pieces: Array.from({ length: mo(b).qty }, (_, i) => ({ no: i + 1, lines: [] })),
      open: type === "stone" ? [] : [1],
    };
  }
  const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));
  const broken = (l) => DEFECTS.reduce((a, [k]) => a + (num(l[k]) || 0), 0);
  // Đá: cần đổi = bể + rớt until the worker edits it.
  const need = (type, l) =>
    type === "finding" ? num(l.qty) : (num(l.need) ?? broken(l));
  const stampsOf = (b, code) =>
    (mo(b)?.stamps || []).filter((x) => x.stone === code);
  // A code can be added again only while a Stamp is still free (Đá chủ).
  function available(b, type, piece, item) {
    const used = piece.lines.filter((l) => l.code === item.code);
    if (type === "finding" || item.kind !== "main") return !used.length;
    return used.every((l) => l.stamp) && used.length < stampsOf(b, item.code).length;
  }
  function addLine(b, d, no, code) {
    const p = d.pieces.find((x) => x.no === no),
      item = bom(b.item, d.type).find((x) => x.code === code);
    if (!p || !item) throw Error("Mã không thuộc BOM của Item.");
    if (!available(b, d.type, p, item))
      throw Error(`Mã ${code} đã có trong Sản phẩm #${no}.`);
    p.lines.push(
      d.type === "finding"
        ? { id: uid(), code, length: "", qty: null }
        : { id: uid(), code, stamp: "", loose: 0, other: 0, chisel: 0, dropped: 0, need: null },
    );
  }
  const findLine = (d, id) => {
    for (const p of d.pieces) {
      const l = p.lines.find((x) => x.id === id);
      if (l) return { p, l };
    }
    throw Error("Dòng khai báo không còn tồn tại.");
  };
  function setValue(d, id, name, value) {
    const { l } = findLine(d, id);
    if (!(name in l) || ["id", "code"].includes(name)) throw Error("Trường không hợp lệ.");
    l[name] = ["stamp", "length"].includes(name) ? String(value) : num(value);
  }
  function removeLine(d, id) {
    const { p } = findLine(d, id);
    p.lines = p.lines.filter((l) => l.id !== id);
  }
  /* Sao chép sang sản phẩm khác: Đá gắn tay only, a Đá chủ needs its own Stamp.
     Products that already have the code are never overwritten. */
  const canCopy = (b, d, l) =>
    d.type === "stone" &&
    d.pieces.length > 1 &&
    bom(b.item, d.type).find((x) => x.code === l.code)?.kind === "hand";
  function copyTargets(b, d, id) {
    const { p, l } = findLine(d, id),
      item = bom(b.item, d.type).find((x) => x.code === l.code);
    return d.pieces
      .filter((x) => x.no !== p.no)
      .map((x) => ({ no: x.no, ok: available(b, d.type, x, item) }));
  }
  const copyReady = (b, d, p, l) =>
    !check(b, d, p, l).errors.length && copyTargets(b, d, l.id).some((x) => x.ok);
  // Returns the ids of the new lines, for "Hoàn tác".
  function copyLine(b, d, id, nos) {
    const { p, l } = findLine(d, id);
    if (!canCopy(b, d, l)) throw Error("Mã này không sao chép được.");
    const bad = check(b, d, p, l).errors[0];
    if (bad) throw Error(bad);
    const free = copyTargets(b, d, id).filter((x) => x.ok && nos.includes(x.no));
    if (!free.length) throw Error("Chọn ít nhất một sản phẩm.");
    return free.map(({ no }) => {
      const line = { ...l, id: uid() };
      d.pieces.find((x) => x.no === no).lines.push(line);
      return line.id;
    });
  }
  // Copies the worker has edited since are kept. `values` = the copied line.
  function undoCopy(d, ids, values) {
    let removed = 0;
    for (const p of d.pieces)
      p.lines = p.lines.filter((l) => {
        const same = ids.includes(l.id) && Object.keys(values).every((k) => k === "id" || l[k] === values[k]);
        removed += same ? 1 : 0;
        return !same;
      });
    return removed;
  }

  /* ---------- Validation ---------- */
  function check(b, d, p, l) {
    const errors = [],
      warnings = [],
      item = bom(b.item, d.type).find((x) => x.code === l.code);
    if (!item) return { errors: ["Mã không thuộc BOM của Item."], warnings };
    const whole = (v) => v === null || (Number.isInteger(v) && v >= 0),
      n = need(d.type, l),
      max = item.perPiece;
    if (d.type === "finding") {
      if (item.group === "Dây" && !item.lengths.includes(l.length))
        errors.push("Chọn chiều dài dây.");
      if (n === null) errors.push("Nhập số lượng cần đổi.");
      else if (!Number.isInteger(n) || n < 1)
        errors.push("Số lượng cần đổi phải là số nguyên từ 1.");
      else if (n > max) errors.push(`Cần đổi ${n} vượt định mức BOM ${max} / 1 sản phẩm.`);
      return { errors, warnings };
    }
    if (![...DEFECTS.map(([k]) => num(l[k])), num(l.loose), num(l.need)].every(whole))
      errors.push("Số viên phải là số nguyên từ 0.");
    if (item.kind === "main" && !stampsOf(b, l.code).some((x) => x.id === l.stamp))
      errors.push("Chọn Mã Stamp.");
    // ba: several Stamps of one code share the BOM limit of the piece.
    const group = p.lines.filter((x) => x.code === l.code),
      sumBroken = group.reduce((a, x) => a + broken(x), 0),
      sumNeed = group.reduce((a, x) => a + (need("stone", x) || 0), 0),
      shared = group.length > 1 ? " (cộng các Stamp)" : "";
    if (sumBroken > max)
      errors.push(`Bể + rớt ${sumBroken} viên vượt BOM ${max} viên / 1 sản phẩm${shared}.`);
    else if (sumNeed > max)
      errors.push(`Cần đổi ${sumNeed} viên vượt BOM ${max} viên / 1 sản phẩm${shared}.`);
    if (n < 1)
      errors.push(
        num(l.loose) && !broken(l)
          ? "Đá lung lay không tính vào cần đổi. Nhập số viên cần đổi từ 1 hoặc xóa dòng."
          : "Nhập số viên bể, rớt hoặc cần đổi.",
      );
    else if (n > broken(l))
      warnings.push(`Cần đổi ${n} viên, nhiều hơn bể + rớt (${broken(l)} viên).`);
    return { errors, warnings };
  }
  const untouched = (l) =>
    ["stamp", "length", "qty", "need", "loose", ...DEFECTS.map(([k]) => k)].every(
      (k) => l[k] === undefined || l[k] === null || l[k] === "" || l[k] === 0,
    );
  const lineCount = (d) => d.pieces.reduce((a, p) => a + p.lines.length, 0);
  function validate(s, b, d) {
    const errors = [];
    if (d.mo && d.mo !== b.mo) errors.push("MO đã thay đổi. Mở lại khai báo theo MO hiện tại.");
    if (d.pieces.length !== mo(b)?.qty)
      errors.push("Số sản phẩm không khớp số lượng MO.");
    if (!cfg().supplyOperations.some((o) => o.id === d.supply))
      errors.push("Chọn công đoạn cần cấp.");
    if (!lineCount(d)) errors.push("Chưa khai báo mã nào.");
    for (const p of d.pieces) {
      const keys = p.lines.map((l) => l.code + "|" + (l.stamp || ""));
      if (new Set(keys).size !== keys.length)
        errors.push(`Sản phẩm #${p.no}: trùng mã.`);
      for (const l of p.lines)
        for (const e of check(b, d, p, l).errors)
          errors.push(`Sản phẩm #${p.no} · ${l.code}: ${e}`);
    }
    return errors;
  }
  const unitOf = (type, item) =>
    type === "stone" ? "viên" : item?.group === "Dây" ? "sợi" : "pcs";
  // One row per code; `pieces` counts distinct products.
  function summary(item, d) {
    const rows = new Map();
    for (const p of d.pieces)
      for (const l of p.lines) {
        const m = bom(item, d.type).find((x) => x.code === l.code);
        const r = rows.get(l.code) || {
          code: l.code,
          group: m?.group || "",
          unit: unitOf(d.type, m),
          pieces: [],
          need: 0,
        };
        if (!r.pieces.includes(p.no)) r.pieces.push(p.no);
        r.need += need(d.type, l) || 0;
        rows.set(l.code, r);
      }
    return [...rows.values()];
  }

  /* ---------- Tickets ---------- */
  const tickets = (s) => (s.exchange?.tickets || []).filter(t => !t.demoLayout || Sevago.DemoLayout?.enabled(s));
  const mine = (s) => tickets(s).filter((t) => t.workerId === worker(s).id);
  const visible = (s, type) =>
    canManage(s)
      ? tickets(s).filter((t) => t.type === type && inTeam(worker(s), t.declareOp))
      : [];
  const canView = (s, t) =>
    t.workerId === worker(s).id || visible(s, t.type).some((x) => x.id === t.id);
  // BR-01 + BR-04. Returns the reason when cancelling is not allowed.
  function cancelBlocked(w, t) {
    if (!["processing", "waiting", "short"].includes(t.status))
      return `Phiếu ${STATUS[t.status][0].toLowerCase()}, không hủy được.`;
    if (isLeader(w))
      return t.workerId === w.id ? "" : "Tổ trưởng chỉ hủy phiếu do mình tạo.";
    if (["mc", "manager"].includes(w.role))
      return inTeam(w, t.declareOp) ? "" : "Phiếu ngoài phạm vi phụ trách.";
    return "Bạn không có quyền hủy phiếu.";
  }
  const dayText = (at) => {
    const d = new Date(at),
      p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  const filters = (now = Date.now()) => ({
    code: "",
    mo: "",
    status: [],
    worker: "",
    supply: "",
    from: dayText(now - cfg().days * 86400000),
    to: dayText(now),
    page: 1,
  });
  // `base` ignores the status filter: it feeds the quick badges.
  function list(s, type, f) {
    const has = (v, q) => v.toLowerCase().includes(q.trim().toLowerCase());
    const base = visible(s, type)
      .filter(
        (t) =>
          has(t.id, f.code) &&
          has(t.mo, f.mo) &&
          (!f.worker || t.workerId === f.worker) &&
          (!f.supply || t.supply === f.supply) &&
          (!f.from || dayText(t.at) >= f.from) &&
          (!f.to || dayText(t.at) <= f.to),
      )
      .sort((a, b) => b.at - a.at || b.id.localeCompare(a.id));
    const rows = f.status.length ? base.filter((t) => f.status.includes(t.status)) : base,
      pages = Math.max(1, Math.ceil(rows.length / cfg().pageSize)),
      page = Math.min(Math.max(1, f.page), pages);
    return {
      base,
      total: rows.length,
      pages,
      page,
      rows: rows.slice((page - 1) * cfg().pageSize, page * cfg().pageSize),
    };
  }
  const total = (t) => t.summary.reduce((a, r) => a + r.need, 0);
  return {
    TYPES, STATUS, DEFECTS, cfg, types, rule, canManage, isLeader, opName, mo, bom, blocked,
    teamBags, assertDeclare, draftKey, create, need, broken, stampsOf, available, addLine,
    setValue, removeLine, findLine, canCopy, copyTargets, copyReady, copyLine, undoCopy, check, untouched, lineCount, validate, unitOf, summary, tickets,
    mine, visible, canView, cancelBlocked, filters, list, total,
  };
})();
