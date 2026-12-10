/* Receiving checks are driven by MES/demo configuration, independently of the execution context. */
window.Sevago = window.Sevago || {};
Sevago.Receiving = (() => {
  const incoming = (s) =>
    Sevago.Core.assigned(s).filter((b) => Sevago.Core.bagGroup(b) === "in");
  function policy(s, b) {
    const op = Sevago.Core.operation(s, b);
    return {
      ...(op.receiving || {}),
      ...(b.receivingPolicy || {}),
      precision: op.weightPrecision,
      unit: op.weightUnit,
      requireScale: Boolean(
        op.requireInScale || b.receivingPolicy?.requireScale,
      ),
    };
  }
  const format = (value, p) =>
    value === null || value === undefined || value === ""
      ? "—"
      : Number(value).toFixed(p.precision);
  function create(b, p) {
    return {
      bagId: b.id,
      qty: String(b.qty),
      weight: "",
      physical: false,
      materials: false,
      code: "",
      verification: "",
      source: "",
      manualReason: "",
      reading: null,
      simWeight: format(b.previousWeight, p),
      tared: false,
      revision: b.receivingRevision ?? 0,
    };
  }
  function evaluate(s, b, form) {
    const messages = [];
    let qty = null,
      weight = null,
      delta = null;
    const p = policy(s, b);
    if (
      !s.online ||
      s.devices.mes !== "connected" ||
      s.devices.network !== "connected"
    )
      messages.push("Không thể kết nối MES; chưa thể xác nhận IN.");
    try {
      Sevago.Core.assertReceive(s, b);
    } catch (e) {
      messages.push(e.message);
    }
    if (!form.physical || form.code !== b.id)
      messages.push("Đối chiếu đúng mã và xác nhận đã nhận Bag vật lý.");
    if (p.materialCheckRequired && !form.materials)
      messages.push("Xác nhận đã kiểm tra nguyên liệu / thông số bàn giao.");
    try {
      qty = Sevago.Core.numeric(form.qty, { integer: true, min: 1 });
      if (p.quantityMode !== "exact")
        messages.push("Chưa có quy tắc đối soát số lượng hợp lệ từ MES.");
      else if (qty !== b.qty)
        messages.push("Số lượng thực nhận khác số lượng bàn giao.");
    } catch {
      messages.push("Nhập số lượng thực nhận hợp lệ.");
    }
    if (p.weightRequired) {
      try {
        weight = Sevago.Core.numeric(form.weight, {
          min: 0,
          precision: p.precision,
        });
      } catch {
        messages.push("Cần trọng lượng cân thực tế hợp lệ.");
      }
      if (form.source === "manual") {
        if (
          !p.manualAllowed ||
          p.requireScale ||
          !Sevago.Core.worker(s).permissions.includes("manualWeight")
        )
          messages.push(
            "Không có quyền nhập cân IN thủ công theo cấu hình hiện tại.",
          );
        if (!String(form.manualReason || "").trim())
          messages.push("Nhập lý do cân thủ công.");
      } else if (form.source === "scale") {
        if (
          !form.reading?.stable ||
          s.devices.scale !== "connected" ||
          form.reading.value !== weight
        )
          messages.push("Cân IN chưa ổn định hoặc mất kết nối.");
        if (form.reading?.unit !== p.unit)
          messages.push(
            "Đơn vị cân không khớp đơn vị MES; chưa có cấu hình chuyển đổi.",
          );
      } else
        messages.push("Đọc cân điện tử hoặc chọn nhập thủ công theo quyền.");
      if (weight !== null) {
        const factor = 10 ** p.precision;
        delta =
          Number.isFinite(Number(b.previousWeight)) && b.previousWeight !== null
            ? Math.round((weight - Number(b.previousWeight)) * factor) / factor
            : null;
        if (p.weightCheck?.mode === "absolute") {
          const tolerance = p.weightCheck.tolerance;
          if (delta === null)
            messages.push("Chưa có trọng lượng bàn giao để đối chiếu.");
          else if (
            typeof tolerance !== "number" ||
            !Number.isFinite(tolerance) ||
            tolerance < 0
          )
            messages.push("Chưa có dung sai hợp lệ từ cấu hình MES.");
          else if (
            Math.abs(Math.round(delta * factor)) >
            Math.round(tolerance * factor)
          )
            messages.push("Trọng lượng thực tế ngoài dung sai cấu hình.");
        } else if (p.weightCheck?.mode !== "measurement-only")
          messages.push("Chưa có quy tắc đối soát trọng lượng từ MES.");
      }
    }
    return {
      ok: messages.length === 0,
      messages: [...new Set(messages)],
      qty,
      weight,
      delta,
      policy: p,
    };
  }
  function apply(s, b, form, now = Date.now()) {
    const result = evaluate(s, b, form);
    if (!result.ok) throw Error(result.messages.join(" "));
    if ((b.receivingRevision ?? 0) !== form.revision)
      throw Error("Dữ liệu bàn giao đã thay đổi. Kiểm tra lại trước IN.");
    Sevago.Core.validateState(s, b, "ready");
    b.state = "ready";
    b.receivedAt = now;
    b.receivedQty = result.qty;
    if (result.weight !== null) b.input = result.weight;
    b.receivingRevision = (b.receivingRevision || 0) + 1;
    b.receivingCheck = {
      at: now,
      workerId: Sevago.Core.worker(s).id,
      activeExecutionBagId: s.activeExecutionBagId || null,
      physical: true,
      materials: form.materials,
      code: form.code,
      verification: form.verification,
      qty: result.qty,
      weight: result.weight,
      delta: result.delta,
      source: form.source,
      manualReason:
        form.source === "manual" ? String(form.manualReason || "").trim() : "",
      reading: form.source === "scale" ? { ...form.reading } : null,
      policy: JSON.parse(JSON.stringify(result.policy)),
    };
    if (result.weight !== null)
      b.weights.push({
        type: "input",
        value: result.weight,
        unit: result.policy.unit,
        source: form.source === "scale" ? "mock-scale" : "manual",
        reason:
          form.source === "manual"
            ? String(form.manualReason || "").trim()
            : "",
        at: now,
        workerId: Sevago.Core.worker(s).id,
      });
    b.events.push({
      at: now,
      text: "Đã nhận Bag vật lý · IN · " + result.qty + " chiếc",
      type: "IN",
      receivingCheck: b.receivingCheck,
    });
    return result;
  }
  return { incoming, policy, format, create, evaluate, apply };
})();
