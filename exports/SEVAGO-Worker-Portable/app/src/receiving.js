/* Bag receiving (IN) — simplified workflow.
   The Bag barcode is verified by the Scan-first workflow before IN, so IN is only
   the worker's confirmation that the physical Bag was received. No weighing,
   no quantity / weight entry, no checkboxes. Handover quantity and weight come
   from the system and are never changed or re-measured here. */
window.Sevago = window.Sevago || {};
Sevago.Receiving = (() => {
  // Assigned to the worker and not received yet (also PENDING before IN).
  const incoming = (s) =>
    Sevago.Core.assigned(s).filter((b) => Sevago.Core.bagGroup(b) === "in");
  // Display precision / unit of the operation (read-only information).
  function policy(s, b) {
    const op = Sevago.Core.operation(s, b);
    return { precision: op.weightPrecision, unit: op.weightUnit };
  }
  const format = (value, p) =>
    value === null || value === undefined || value === ""
      ? "—"
      : Number(value).toFixed(p.precision);
  // The only checks needed to confirm IN.
  function check(s, b) {
    const messages = [];
    if (!s.auth?.authenticated || s.auth.locked)
      messages.push("Phiên đăng nhập không hợp lệ.");
    if (!b) return { ok: false, messages: ["Không tìm thấy Bag."] };
    if (
      !s.online ||
      s.devices.mes !== "connected" ||
      s.devices.network !== "connected"
    )
      messages.push("Không thể kết nối MES; chưa thể xác nhận IN.");
    try {
      // Scope (worker / workcenter), valid Bag, state allowed for IN,
      // permission and the existing Multi-IN capacity rule.
      Sevago.Core.assertReceive(s, b);
    } catch (e) {
      messages.push(e.message);
    }
    if (!Sevago.Scan.verified(s, b.id))
      messages.push("Quét mã Bag vật lý trước khi xác nhận IN.");
    return { ok: messages.length === 0, messages: [...new Set(messages)] };
  }
  // Apply a confirmed IN. Call only after the MES transaction succeeded.
  function confirm(s, b, expectedRevision, now = Date.now()) {
    const result = check(s, b);
    if (!result.ok) throw Error(result.messages.join(" "));
    if ((b.receivingRevision ?? 0) !== expectedRevision)
      throw Error("Dữ liệu bàn giao đã thay đổi. Mở lại và xác nhận IN.");
    Sevago.Core.validateState(s, b, "ready");
    const worker = Sevago.Core.worker(s);
    b.state = "ready";
    b.receivedAt = now;
    // Received quantity = handover quantity from the system (not re-entered).
    b.receivedQty = b.qty;
    b.receivingRevision = (b.receivingRevision ?? 0) + 1;
    b.receivingCheck = {
      at: now,
      workerId: worker.id,
      method: "scan-confirmed",
      verification: { ...(s.scanVerifications?.[b.id] || {}) },
      handover: { qty: b.qty, weight: b.previousWeight ?? null },
      activeExecutionBagId: s.activeExecutionBagId || null,
    };
    b.events.push({
      at: now,
      text: `Đã tiếp nhận Bag · IN · ${worker.name} (${worker.id})`,
      type: "IN",
      receivingCheck: b.receivingCheck,
    });
    return b;
  }
  return { incoming, policy, format, check, confirm };
})();
