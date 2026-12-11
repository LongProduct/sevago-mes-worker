/* V6 · MC weight confirmation (Xác thực cân MC).
   MC sends weight data for Bags waiting OUT. This module validates the data and
   renders the confirmation screen; receiving data NEVER confirms OUT by itself.
   The app performs one MES transaction per Bag so partial success is explicit. */
window.Sevago = window.Sevago || {};
Sevago.Mc = (() => {
  const decimals = (v) => (String(v).split(".")[1] || "").length;
  const workerName = (id) =>
    Sevago.Mock.workers.find((w) => w.id === id)?.name || id || "—";
  // Rows still waiting for OUT confirmation by the current worker.
  function pending(s) {
    const me = Sevago.Core.worker(s).id;
    return (s.mcBatches || [])
      .filter((x) => x.receiverId === me)
      .flatMap((x) =>
        x.rows
          .filter((r) => r.status !== "confirmed")
          .map((r) => ({ batch: x, row: r })),
      )
      .filter(
        ({ row }) => s.bags.find((b) => b.id === row.bagId)?.state === "off",
      );
  }
  const pendingForBag = (s, bagId) =>
    pending(s).filter((p) => p.row.bagId === bagId);
  function validateBatch(s, x) {
    if (x.receiverId !== Sevago.Core.worker(s).id)
      return `Dữ liệu MC gửi cho ${workerName(x.receiverId)}, không phải công nhân đang đăng nhập.`;
    if (!x.mcId) return "Thiếu thông tin MC gửi dữ liệu.";
    return "";
  }
  function validateRow(s, x, r) {
    const b = s.bags.find((b) => b.id === r.bagId);
    if (!b) return "Không tìm thấy Bag.";
    if (!Sevago.Core.assigned(s).some((a) => a.id === b.id))
      return "Bag ngoài phạm vi công nhân / công đoạn.";
    if (b.state === "out") return "Bag đã OUT.";
    if (b.state !== "off") return "Bag chưa ở trạng thái Chờ OUT.";
    if (b.blockingRequest) return "Bag còn yêu cầu chặn chưa xử lý.";
    const op = Sevago.Core.operation(s, b);
    const F = Sevago.Format;
    if (F.weightUnitKey(x.unit) !== F.weightUnitKey(op.weightUnit))
      return `Đơn vị MC (${F.unitLabel(x.unit)}) khác công đoạn (${F.unitLabel(op.weightUnit)}).`;
    for (const k of ["inWeight", "outWeight", "finishedWeight", "lossWeight"]) {
      const v = r[k];
      if (!Number.isFinite(v)) return `Thiếu ${k}.`;
      if (decimals(v) > op.weightPrecision)
        return `Trọng lượng vượt độ chính xác ${op.weightPrecision} chữ số.`;
    }
    if (r.inWeight < 0 || r.outWeight < 0 || r.finishedWeight < 0)
      return "Trọng lượng không được âm.";
    if (!Number.isInteger(r.finishedQty) || r.finishedQty < 0)
      return "Số lượng thành phẩm không hợp lệ.";
    if (r.finishedQty > (b.receivedQty ?? b.qty))
      return "Số lượng thành phẩm lớn hơn số lượng đã nhận.";
    return "";
  }
  function totals(x) {
    const rows = x.rows;
    const sum = (k) => rows.reduce((a, r) => a + (Number(r[k]) || 0), 0);
    return {
      bags: rows.length,
      // Missing values are not summed as 0 (→ "—").
      weight: Sevago.Format.sumWeights(rows.map((r) => [r.outWeight, x.unit]))
        .value,
      qty: sum("finishedQty"),
      pending: rows.filter((r) => r.status !== "confirmed").length,
    };
  }
  function render(c) {
    const { s, x, batches, esc, icon, btn, time, can, busy } = c,
      t = totals(x),
      // Shared Weight Formatter: Lượng, 4 decimals, "—" when missing.
      fmt = (v) => Sevago.Format.weightNumber(v, x.unit),
      batchError = validateBatch(s, x);
    const status = (r, err) =>
      r.status === "confirmed"
        ? `<span class="badge success">${icon("check")}Đã OUT</span>`
        : r.status === "saving"
          ? '<span class="badge accent">Đang xác nhận…</span>'
          : r.status === "failed"
            ? `<span class="badge error" title="${esc(r.error)}">Lỗi · thử lại</span>`
            : err
              ? `<span class="badge warning" title="${esc(err)}">Không hợp lệ</span>`
              : '<span class="badge">Chờ xác nhận</span>';
    const rows = x.rows
      .map((r) => {
        const err =
          r.status === "confirmed" ? "" : batchError || validateRow(s, x, r);
        return `<tr data-bag="${esc(r.bagId)}" data-status="${r.status || "pending"}"><td><strong>${esc(r.bagId)}</strong><small>${esc(workerName(r.operatorId))}</small></td><td>${fmt(r.inWeight)}</td><td>${fmt(r.outWeight)}</td><td>${fmt(r.finishedWeight)}</td><td>${r.finishedQty}</td><td>${fmt(r.lossWeight)}</td><td>${status(r, err)}${r.status === "failed" ? `<small class="mc-row-error" title="${esc(r.error)}">${esc(r.error)}</small>` : err ? `<small class="mc-row-error" title="${esc(err)}">${esc(err)}</small>` : ""}</td><td>${r.status === "confirmed" ? "" : btn("Xác nhận OUT", "mc-confirm-one", "mc-row-btn", `data-bag="${esc(r.bagId)}" ${err || busy ? "disabled" : ""}`)}</td></tr>`;
      })
      .join("");
    const tabs =
      batches.length > 1
        ? `<div class="mc-batches" role="tablist">${batches.map((b) => `<button type="button" role="tab" class="sd-chip" data-action="mc-batch" data-id="${esc(b.id)}" aria-pressed="${b.id === x.id}">${esc(b.mcId)} · ${time(b.sentAt)} · ${totals(b).pending} chờ</button>`).join("")}</div>`
        : "";
    return `<div class="mc">${tabs}<dl class="mc-summary"><div><dt>Tổng số Bag</dt><dd>${t.bags}</dd></div><div><dt>Tổng trọng lượng</dt><dd>${Sevago.Format.weightHtml(t.weight, x.unit)}</dd></div><div><dt>Tổng SL thành phẩm</dt><dd>${t.qty} <small>chiếc</small></dd></div><div><dt>Chờ xác nhận</dt><dd data-mc-pending>${t.pending}</dd></div></dl><dl class="mc-people"><div><dt>MC gửi dữ liệu</dt><dd>${esc(x.mcName)} · ${esc(x.mcId)} · ${time(x.sentAt)}</dd></div><div><dt>Công nhân đang thao tác</dt><dd>${esc(c.operatorName)}</dd></div><div><dt>Công nhân nhận dữ liệu</dt><dd${batchError ? ' class="warning-text"' : ""}>${esc(workerName(x.receiverId))}</dd></div></dl>${batchError ? `<p class="mc-batch-error" role="alert">${esc(batchError)}</p>` : ""}<div class="mc-table-wrap"><table class="mc-table"><thead><tr><th>Mã Bag</th><th>TL IN</th><th>Tổng TL OUT</th><th>TL thành phẩm</th><th>SL thành phẩm</th><th>TL hao hụt</th><th>Trạng thái</th><th aria-label="Thao tác"></th></tr></thead><tbody>${rows}</tbody></table></div>${!can("mcConfirmAll") ? '<p class="sub">Bạn chỉ có quyền xác nhận từng Bag.</p>' : ""}</div>`;
  }
  return {
    pending,
    pendingForBag,
    validateBatch,
    validateRow,
    totals,
    render,
    workerName,
  };
})();
