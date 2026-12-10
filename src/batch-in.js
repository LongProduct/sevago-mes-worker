/* Shared IN confirmation (Single IN, Batch IN, Quick Receive, Batch Scan,
   Bag Detail). Shows read-only handover data of Bags whose barcode was
   verified; the worker only confirms IN. No weighing, no entry fields. */
window.Sevago = window.Sevago || {};
Sevago.BatchIn = (() => {
  const R = () => Sevago.Receiving;
  function create(s, ids, now = Date.now()) {
    const unique = [...new Set(ids)];
    if (!unique.length) throw Error("Chọn ít nhất một Bag đã quét để IN.");
    return {
      id: "IN-" + now.toString(36),
      rows: unique.map((id) => ({ bagId: id, status: "pending", error: "" })),
    };
  }
  const row = (batch, id) => batch.rows.find((r) => r.bagId === id);
  function evaluate(s, batch) {
    return batch.rows.map((r) => {
      const b = s.bags.find((x) => x.id === r.bagId);
      if (r.status === "done")
        return { r, b, ok: true, messages: [], done: true };
      return { r, b, ...R().check(s, b) };
    });
  }
  function totals(s, batch) {
    const units = {};
    let qty = 0,
      precision = 3;
    for (const r of batch.rows) {
      const b = s.bags.find((x) => x.id === r.bagId),
        p = R().policy(s, b);
      precision = p.precision;
      qty += Number(b.qty) || 0;
      units[p.unit] = (units[p.unit] || 0) + (Number(b.previousWeight) || 0);
    }
    return { count: batch.rows.length, qty, units, precision };
  }
  const verifiedText = (s, b, time) => {
    const v = s.scanVerifications?.[b.id];
    return v
      ? `✓ ${v.method === "manual" ? "Mã nhập dự phòng" : "Đã quét Barcode"} · ${time(v.at)}`
      : "Chưa quét Barcode";
  };
  function render(c) {
    const { s, batch, esc, btn, icon, time } = c,
      results = evaluate(s, batch),
      t = totals(s, batch);
    // Single Bag: compact read-only facts.
    if (batch.rows.length === 1) {
      const { r, b, ok, messages, done } = results[0],
        p = R().policy(s, b),
        v = s.scanVerifications?.[b.id];
      return `<div class="rc"><dl class="rc-facts"><div><dt>Mã Bag</dt><dd>${esc(b.id)}</dd></div><div><dt>Mã sản phẩm</dt><dd>${esc(b.item)}</dd></div><div><dt>Số lượng bàn giao</dt><dd>${b.qty} <small>chiếc</small></dd></div><div><dt>Trọng lượng bàn giao</dt><dd>${R().format(b.previousWeight, p)} <small>${esc(p.unit)}</small></dd></div></dl><p class="rc-verified" data-ok="${!!v}">${icon(v ? "check" : "alert")}${esc(verifiedText(s, b, time).replace(/^✓ /, ""))}</p>${done ? '<p class="sd-ok">Đã IN.</p>' : r.status === "failed" ? `<p class="rc-error" role="alert">${esc(r.error)}</p>` : !ok ? `<p class="rc-error" role="alert">${esc(messages[0])}</p>` : ""}</div>`;
    }
    const weight = Object.entries(t.units)
      .map(([u, v]) => `${v.toFixed(t.precision)} ${esc(u)}`)
      .join(" · ");
    const rows = results
      .map(({ r, b, ok, messages, done }) => {
        const p = R().policy(s, b);
        const status = done
          ? '<span class="badge success">Đã IN</span>'
          : r.status === "failed"
            ? `<span class="badge error" title="${esc(r.error)}">Lỗi · thử lại</span>`
            : ok
              ? '<span class="badge success">Sẵn sàng IN</span>'
              : `<span class="badge warning" title="${esc(messages.join(" "))}">Chưa đủ điều kiện</span>`;
        return `<tr data-bag="${esc(b.id)}" data-done="${!!done}"><td><strong>${esc(b.id)}</strong><small>${esc(verifiedText(s, b, time))}</small></td><td>${esc(b.item)}</td><td class="num">${b.qty}</td><td class="num">${R().format(b.previousWeight, p)} <small>${esc(p.unit)}</small></td><td>${status}${!done && (r.status === "failed" || !ok) ? `<small class="bi-msg" title="${esc(r.error || messages.join(" "))}">${esc(r.error || messages[0])}</small>` : ""}</td><td class="bi-actions">${done ? "" : btn(icon("close"), "bi-remove", "icon", `data-id="${esc(b.id)}" aria-label="Bỏ Bag ${esc(b.id)} khỏi lượt IN"`)}</td></tr>`;
      })
      .join("");
    return `<div class="rc"><p class="rc-sum"><strong>${t.count}</strong> Bag · SL bàn giao <strong>${t.qty}</strong> chiếc · TL bàn giao <strong>${weight}</strong></p><div class="bi-table-wrap"><table class="bi-table"><thead><tr><th>Mã Bag / Barcode</th><th>Mã sản phẩm</th><th class="num">SL bàn giao</th><th class="num">TL bàn giao</th><th>Trạng thái</th><th aria-label="Bỏ"></th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  return { create, row, evaluate, totals, render };
})();
