/* V6 · Stone declaration (Khai báo đổi bể đá).
   Pure draft model + fullscreen renderer. The app owns transactions and state
   persistence. Defect groups, the supply total and the per-piece limit come from
   operation.stoneDeclaration configuration; nothing here hardcodes them. */
window.Sevago = window.Sevago || {};
Sevago.Stone = (() => {
  const config = (s, b) => {
    const cfg = Sevago.Core.operation(s, b).stoneDeclaration;
    if (!cfg) throw Error("Công đoạn chưa cấu hình khai báo đổi bể đá.");
    return cfg;
  };
  const bom = (b) => Sevago.Mock.stoneBom(b.item);
  const pieceCount = (b) => Number(b.receivedQty ?? b.qty) || 0;
  const int = (v) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 ? n : NaN;
  };
  function create(s, b, workerId, now = Date.now()) {
    return {
      id: `SD-${b.id}-${now.toString(36)}`,
      bagId: b.id,
      mo: b.mo,
      item: b.item,
      previousItem: b.previousItem || "",
      declaredAt: now,
      workerId,
      declareOperation: b.wc,
      supplyOperation: "",
      pieces: [{ no: 1, stones: {} }],
      step: "edit",
      quick: null,
    };
  }
  const piece = (d, no) => d.pieces.find((p) => p.no === Number(no));
  const count = (p, code, group) => p?.stones?.[code]?.[group] || 0;
  const pieceStoneTotal = (p, code) =>
    Object.values(p?.stones?.[code] || {}).reduce((a, n) => a + n, 0);
  const pieceTotal = (p) =>
    Object.keys(p?.stones || {}).reduce((a, c) => a + pieceStoneTotal(p, c), 0);
  function setCount(d, no, code, group, value) {
    const n = int(value);
    if (Number.isNaN(n)) throw Error("Số lượng phải là số nguyên ≥ 0.");
    const p = piece(d, no);
    if (!p) throw Error("Chưa chọn chiếc.");
    p.stones[code] = p.stones[code] || {};
    if (n) p.stones[code][group] = n;
    else delete p.stones[code][group];
    if (!Object.keys(p.stones[code]).length) delete p.stones[code];
  }
  function addPiece(d, b, no) {
    const max = pieceCount(b);
    const next =
      no ??
      Array.from({ length: max }, (_, i) => i + 1).find((n) => !piece(d, n));
    if (!next) throw Error(`Đã thêm đủ ${max} chiếc của Bag.`);
    if (next < 1 || next > max) throw Error("Số chiếc ngoài phạm vi Bag.");
    if (piece(d, next)) throw Error(`Chiếc ${next} đã có trong phiếu.`);
    d.pieces.push({ no: next, stones: {} });
    d.pieces.sort((a, b) => a.no - b.no);
    return next;
  }
  function removePiece(d, no) {
    if (d.pieces.length <= 1) throw Error("Phiếu cần ít nhất một chiếc.");
    d.pieces = d.pieces.filter((p) => p.no !== Number(no));
    return d.pieces[0].no;
  }
  // "Phân bổ nhanh": copy one stone's defect counts from a piece to other pieces.
  // The copy semantics are a demo interpretation pending BA confirmation.
  function quickAllocate(d, fromNo, code, targetNos) {
    const src = piece(d, fromNo)?.stones?.[code] || {};
    if (!Object.keys(src).length)
      throw Error("Nhập số lỗi cho mã đá này trước khi phân bổ.");
    if (!targetNos.length) throw Error("Chọn ít nhất một chiếc để phân bổ.");
    for (const no of targetNos) {
      const p = piece(d, no);
      if (!p || p.no === Number(fromNo)) continue;
      p.stones[code] = { ...src };
    }
  }
  function summary(s, b, d) {
    const cfg = config(s, b);
    return bom(b)
      .map((st) => {
        const groups = Object.fromEntries(
          cfg.defectGroups.map((g) => [
            g.id,
            d.pieces.reduce((a, p) => a + count(p, st.code, g.id), 0),
          ]),
        );
        return {
          ...st,
          groups,
          total: Object.values(groups).reduce((a, n) => a + n, 0),
          supply: cfg.supplyGroups.reduce((a, g) => a + (groups[g] || 0), 0),
          pieces: d.pieces.filter((p) => pieceStoneTotal(p, st.code) > 0)
            .length,
        };
      })
      .filter((r) => r.total > 0);
  }
  const affectedPieces = (d) =>
    d.pieces.filter((p) => pieceTotal(p) > 0).length;
  function validate(s, b, d, submitted = []) {
    const cfg = config(s, b),
      errors = [],
      stones = bom(b),
      max = pieceCount(b);
    if (!stones.length)
      errors.push("Item " + b.item + " chưa có BOM đá trong MES.");
    if (!cfg.supplyOperations.some((o) => o.id === d.supplyOperation))
      errors.push("Chọn công đoạn cần cấp stone.");
    if (!affectedPieces(d))
      errors.push("Chưa nhập số lượng lỗi cho chiếc nào.");
    if (submitted.some((x) => x.draftId === d.id))
      errors.push("Phiếu này đã được gửi. Không gửi trùng.");
    for (const p of d.pieces) {
      if (p.no < 1 || p.no > max)
        errors.push(`Chiếc ${p.no} ngoài phạm vi Bag.`);
      for (const [code, groups] of Object.entries(p.stones)) {
        const st = stones.find((x) => x.code === code);
        if (!st) {
          errors.push(`Chiếc ${p.no}: mã đá ${code} không thuộc BOM.`);
          continue;
        }
        for (const [g, n] of Object.entries(groups)) {
          if (!cfg.defectGroups.some((x) => x.id === g))
            errors.push(`Chiếc ${p.no}: nhóm lỗi ${g} không hợp lệ.`);
          if (Number.isNaN(int(n)))
            errors.push(`Chiếc ${p.no} · ${code}: số lượng không hợp lệ.`);
        }
        if (
          cfg.limitRule === "bomPerPiece" &&
          pieceStoneTotal(p, code) > st.perPiece
        )
          errors.push(
            `Chiếc ${p.no} · ${code}: ${pieceStoneTotal(p, code)} viên lỗi vượt BOM ${st.perPiece} viên / 1 chiếc.`,
          );
      }
    }
    return errors;
  }
  // Payload sent to MES (mock). Field names map 1:1 to the documented Data Mapping.
  function payload(s, b, d) {
    return {
      draftId: d.id,
      bagId: b.id,
      mo: b.mo,
      item: b.item,
      previousItem: d.previousItem || null,
      declaredAt: d.declaredAt,
      workerId: d.workerId,
      declareOperation: d.declareOperation,
      supplyOperation: d.supplyOperation,
      affectedPieces: affectedPieces(d),
      pieces: d.pieces
        .filter((p) => pieceTotal(p) > 0)
        .map((p) => ({ no: p.no, stones: p.stones })),
      summary: summary(s, b, d).map(({ code, groups, total, supply }) => ({
        code,
        groups,
        total,
        supply,
      })),
      configSource: config(s, b).source,
    };
  }

  /* ---------------- Rendering ---------------- */
  function render(c) {
    const { s, b, d, ui, esc, icon, btn, workerName, date } = c,
      cfg = config(s, b),
      stones = bom(b),
      p = piece(d, ui.selectedProductPiece) || d.pieces[0],
      st = stones.find((x) => x.code === ui.selectedStoneCode) || stones[0],
      max = pieceCount(b);
    const ticket = [
      ["MO / Bag", `${esc(b.mo)} · ${esc(b.id)}`],
      ["Mã Item", esc(b.item)],
      ["Mã Item cũ", esc(d.previousItem || "—")],
      ["Ngày khai báo", esc(date(d.declaredAt))],
      ["NV khai báo", esc(workerName)],
      ["CĐ khai báo", esc(d.declareOperation)],
    ];
    const ticketHtml = `<dl class="sd-ticket">${ticket.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
    if (d.step === "review") {
      const rows = summary(s, b, d),
        errors = validate(s, b, d, c.submitted);
      return `<div class="sd" data-step="review">${ticketHtml}<div class="sd-review-meta"><span>Công đoạn cần cấp stone: <strong>${esc(cfg.supplyOperations.find((o) => o.id === d.supplyOperation)?.name || "Chưa chọn")}</strong></span><span>Số chiếc có phát sinh: <strong>${affectedPieces(d)}/${max}</strong></span></div><div class="sd-table-wrap"><table class="sd-summary"><thead><tr><th>Mã đá</th><th>Phương thức gắn</th>${cfg.defectGroups.map((g) => `<th>${esc(g.label)}</th>`).join("")}<th>Tổng lỗi</th><th>Cần cấp<small>${esc(cfg.source)}</small></th><th>Số chiếc</th></tr></thead><tbody>${rows.map((r) => `<tr><td><strong>${esc(r.code)}</strong><small>${esc(r.name)}</small></td><td>${esc(r.setting)}</td>${cfg.defectGroups.map((g) => `<td>${r.groups[g.id] || 0}</td>`).join("")}<td><strong>${r.total}</strong></td><td><strong>${r.supply}</strong></td><td>${r.pieces}</td></tr>`).join("") || `<tr><td colspan="${cfg.defectGroups.length + 5}" class="table-empty">Chưa có mã đá nào phát sinh.</td></tr>`}</tbody></table></div>${errors.length ? `<ul class="sd-errors" role="alert">${errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>` : '<p class="sd-ok">Phiếu hợp lệ theo cấu hình hiện tại. Kiểm tra lại trước khi gửi.</p>'}</div>`;
    }
    const pieceChips = d.pieces
      .map((x) => {
        const n = pieceTotal(x);
        return `<button type="button" class="sd-chip" data-action="sd-piece" data-no="${x.no}" aria-pressed="${x.no === p.no}">Chiếc ${x.no}${n ? `<span class="sd-chip-count">${n}</span>` : ""}</button>`;
      })
      .join("");
    const stoneList = stones.length
      ? stones
          .map((x) => {
            const n = pieceStoneTotal(p, x.code);
            return `<button type="button" class="sd-stone" data-action="sd-stone" data-code="${esc(x.code)}" aria-pressed="${x.code === st?.code}"><img src="${x.image}" alt=""><span><strong>${esc(x.code)}</strong><small>${esc(x.setting)} · BOM ${x.perPiece}/chiếc</small></span>${n ? `<b class="sd-chip-count">${n}</b>` : ""}</button>`;
          })
          .join("")
      : `<p class="sd-empty" role="alert">Item ${esc(b.item)} chưa có BOM đá. Không thể khai báo; liên hệ MC / kỹ thuật.</p>`;
    const limit = cfg.limitRule === "bomPerPiece" && st ? st.perPiece : null;
    const stoneTotal = st ? pieceStoneTotal(p, st.code) : 0;
    const groups = st
      ? cfg.defectGroups
          .map((g) => {
            const v = count(p, st.code, g.id);
            return `<div class="sd-group"><label for="sd-${g.id}">${esc(g.label)}</label><div class="sd-stepper">${btn("−", "sd-step", "icon", `data-group="${g.id}" data-delta="-1" aria-label="Giảm ${esc(g.label)}" ${v ? "" : "disabled"}`)}<input id="sd-${g.id}" name="sd-count" data-group="${g.id}" data-keyboard="integer" inputmode="none" type="number" min="0" step="1" value="${v}" aria-label="${esc(g.label)} · ${esc(st.code)} · Chiếc ${p.no}">${btn("+", "sd-step", "icon", `data-group="${g.id}" data-delta="1" aria-label="Tăng ${esc(g.label)}"`)}</div></div>`;
          })
          .join("")
      : "";
    const quick = d.quick && st && d.quick.code === st.code;
    const quickHtml = quick
      ? `<div class="sd-quick"><p>Sao chép số lỗi <strong>${esc(st.code)}</strong> của Chiếc ${p.no} sang:</p><div class="sd-quick-targets">${
          d.pieces
            .filter((x) => x.no !== p.no)
            .map(
              (x) =>
                `<button type="button" class="sd-chip" data-action="sd-qa-target" data-no="${x.no}" aria-pressed="${d.quick.targets.includes(x.no)}">Chiếc ${x.no}</button>`,
            )
            .join("") ||
          '<span class="sub">Thêm chiếc khác vào phiếu trước.</span>'
        }</div>${btn("Áp dụng", "sd-qa-apply", "primary")}</div>`
      : "";
    return `<div class="sd" data-step="edit">${ticketHtml}<div class="sd-row"><span class="sd-label">Công đoạn cần cấp stone</span><div class="sd-supply">${cfg.supplyOperations.map((o) => `<button type="button" class="sd-chip" data-action="sd-supply" data-id="${esc(o.id)}" aria-pressed="${d.supplyOperation === o.id}">${esc(o.name)}</button>`).join("")}</div></div><div class="sd-row"><span class="sd-label">Chiếc cần đổi <small>${affectedPieces(d)}/${max} có phát sinh</small></span><div class="sd-pieces">${pieceChips}</div>${btn("+ Thêm", "sd-add-piece", "sd-mini", d.pieces.length >= max ? "disabled" : "")}${btn("Xóa", "sd-remove-piece", "sd-mini", `aria-label="Xóa Chiếc ${p.no} khỏi phiếu" ${d.pieces.length <= 1 ? "disabled" : ""}`)}</div><div class="sd-main"><aside class="sd-stones" aria-label="BOM đá · Chiếc ${p.no}">${stoneList}</aside><section class="sd-defects" aria-label="Lỗi đá">${st ? `<header class="sd-stone-head"><img src="${st.image}" alt="Hình ảnh đá ${esc(st.code)}"><div><strong>${esc(st.code)} · ${esc(st.name)}</strong><small>Chiếc ${p.no} · ${esc(st.setting)} · BOM ${st.perPiece} viên / 1 chiếc</small></div><span class="sd-total${limit !== null && stoneTotal > limit ? " is-over" : ""}">${stoneTotal}${limit !== null ? "/" + limit : ""}</span></header><div class="sd-groups">${groups}</div><div class="sd-defect-foot">${btn(icon("layers") + "Phân bổ nhanh", "sd-qa-toggle", "sd-mini", `aria-expanded="${quick}"`)}</div>${quickHtml}` : ""}</section></div></div>`;
  }
  return {
    config,
    bom,
    pieceCount,
    create,
    piece,
    setCount,
    count,
    addPiece,
    removePiece,
    quickAllocate,
    summary,
    affectedPieces,
    validate,
    payload,
    render,
  };
})();
