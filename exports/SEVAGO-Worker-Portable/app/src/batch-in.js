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
  // Totals in Lượng (each Bag converted from its own unit once, summed at
  // full precision, rounded only when displayed).
  function totals(s, batch) {
    let qty = 0,
      quantityMissing = false;
    const pairs = [];
    for (const r of batch.rows) {
      const b = s.bags.find((x) => x.id === r.bagId),
        p = R().policy(s, b);
      if (Sevago.Format.isNil(b.qty)) quantityMissing = true;
      else qty += Number(b.qty);
      pairs.push([b.previousWeight, p.unit]);
    }
    const w = Sevago.Format.sumWeights(pairs);
    return {
      count: batch.rows.length,
      qty: quantityMissing ? null : qty,
      weight: w.value,
      weightMissing: w.missing,
    };
  }
  const verifiedText = (s, b, time) => {
    const v = s.scanVerifications?.[b.id];
    return v
      ? `✓ ${v.method === "manual" ? "Mã nhập dự phòng" : "Đã quét Barcode"} · ${time(v.at)}`
      : "Chưa quét Barcode";
  };
  function render(c) {
    const { s, batch, esc, btn, icon, time, demo = "", demoAction = "" } = c,
      results = evaluate(s, batch),
      t = totals(s, batch);
    // Smart Scan strip: continuous scanning adds Bags; scan errors inline.
    const pendingCount = results.filter((x) => !x.done).length;
    const strip = `<div class="rc-scan${demoAction ? " has-demo" : ""}" data-count="${t.count}">${icon("scan")}<span>Quét tiếp để thêm Bag · <strong data-scan-count>${t.count}</strong> Bag đã quét${pendingCount !== t.count ? ` · còn ${pendingCount} chờ IN` : ""}</span>${demoAction}</div>${batch.notice ? `<p class="rc-notice" role="alert">${icon("alert")}${esc(batch.notice)}</p>` : ""}${demo}`;
    // Single Bag: compact read-only facts (Work Center aware).
    if (batch.rows.length === 1) {
      const { r, b, ok, messages, done } = results[0],
        p = R().policy(s, b),
        v = s.scanVerifications?.[b.id],
        cfg = Sevago.Config.resolve(s, b),
        F = Sevago.Format;
      if (batch.reject) return rejectStep({ ...c, b, cfg });
      const sub = [b.bagType, cfg.wc.name].filter(Boolean).join(" · ");
      const verified = v
        ? `${v.method === "manual" ? "Mã nhập dự phòng" : "Đã xác thực Barcode"} · ${time(v.at)}`
        : "Chưa quét Barcode";
      return `${strip}<div class="rc"><div class="rc-head"><span class="rc-icon" aria-hidden="true">${icon("packagePlus")}</span><div><strong class="rc-code">${esc(b.id)}</strong>${sub ? `<small>${esc(sub)}</small>` : ""}</div></div><p class="rc-verified" data-ok="${!!v}">${icon(v ? "check" : "alert")}${esc(verified)}</p><dl class="rc-facts"><div class="rc-wide"><dt>Mã sản phẩm</dt><dd>${esc(F.text(b.item))}</dd></div><div><dt>Số lượng bàn giao</dt><dd>${esc(F.qty(b.qty, b.qtyUnit))}</dd></div><div><dt>Trọng lượng trước IN</dt><dd>${F.weightHtml(b.previousWeight, p.unit)}</dd></div></dl>${cfg.in.mode === "mc-weight" ? `<p class="rc-note">${icon("scale")}Sử dụng trọng lượng do MC ghi nhận.</p>` : ""}${cfg.in.missing ? `<p class="rc-error" role="alert">${esc(cfg.in.message)}</p>` : ""}${done ? '<p class="sd-ok">Đã IN.</p>' : r.status === "failed" ? `<p class="rc-error" role="alert">${esc(r.error)}</p>` : !ok ? `<p class="rc-error" role="alert">${esc(messages[0])}</p>` : ""}</div>`;
    }
    const weight = Sevago.Format.weight(t.weight);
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
        return `<tr data-bag="${esc(b.id)}" data-done="${!!done}"><td><strong>${esc(b.id)}</strong><small>${esc(verifiedText(s, b, time))}</small></td><td>${esc(b.item)}</td><td class="num">${esc(Sevago.Format.text(b.qty))}</td><td class="num weight-cell">${esc(Sevago.Format.weightNumber(b.previousWeight, p.unit))}</td><td>${status}${!done && (r.status === "failed" || !ok) ? `<small class="bi-msg" title="${esc(r.error || messages.join(" "))}">${esc(r.error || messages[0])}</small>` : ""}</td><td class="bi-actions">${done ? "" : btn(icon("close"), "bi-remove", "icon", `data-id="${esc(b.id)}" aria-label="Bỏ Bag ${esc(b.id)} khỏi lượt IN"`)}</td></tr>`;
      })
      .join("");
    return `${strip}<div class="rc"><p class="rc-sum"><strong>${t.count}</strong> Bag · SL bàn giao <strong>${esc(Sevago.Format.text(t.qty))}</strong> chiếc · TL bàn giao <strong>${weight}</strong></p><div class="bi-table-wrap"><table class="bi-table"><thead><tr><th>Mã Bag / Barcode</th><th>Mã sản phẩm</th><th class="num">SL bàn giao</th><th class="num">TL bàn giao (${Sevago.Format.WEIGHT_LABEL})</th><th>Trạng thái</th><th aria-label="Bỏ"></th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  /* Reject IN · second step of the same modal (no stacked modal). Reasons
     are master data (Sevago.Config → Mock.rejectInReasons); search +
     category filter + single select; note when the reason requires it. */
  function rejectStep(c) {
    const { b, cfg, esc, icon, batch } = c,
      rj = batch.reject,
      reasons = cfg.in.reasons,
      q = (rj.query || "").trim().toLowerCase(),
      cats = [...new Set(reasons.map((x) => x.category))],
      shown = reasons.filter(
        (x) =>
          (!rj.category || x.category === rj.category) &&
          (!q || (x.name + " " + x.code).toLowerCase().includes(q)),
      ),
      picked = reasons.find((x) => x.code === rj.code);
    if (!reasons.length)
      return `<p class="rc-error" role="alert">Chưa cấu hình lý do từ chối IN cho Work Center này. Liên hệ quản lý ca.</p>`;
    return `<div class="rc rc-reject"><p class="rc-reject-bag">${icon("alert")}<span>Từ chối IN Bag <strong>${esc(b.id)}</strong> · Bag chưa được IN, chuyển chờ xử lý.</span></p><div class="pause-tools rj-tools"><label class="pause-search">${icon("search")}<input name="rejectSearch" data-keyboard="text" inputmode="none" placeholder="Tìm lý do…" aria-label="Tìm lý do từ chối" autocomplete="off" value="${esc(rj.query || "")}"></label><div class="pause-filters" role="tablist" aria-label="Nhóm lý do">${["", ...cats].map((cat) => `<button type="button" class="sd-chip" data-action="rj-filter" data-category="${esc(cat)}" aria-pressed="${(rj.category || "") === cat}">${esc(cat || "Tất cả")}</button>`).join("")}</div></div><div class="rj-list" role="radiogroup" aria-label="Lý do từ chối IN">${shown.map((x) => `<button type="button" class="rj-option" role="radio" data-action="rj-pick" data-value="${esc(x.code)}" aria-checked="${x.code === rj.code}"><span class="rj-dot" aria-hidden="true"></span><span>${esc(x.name)}</span><small>${esc(x.category)}</small></button>`).join("") || '<p class="info-none">Không có lý do phù hợp.</p>'}</div>${picked?.noteRequired || rj.code ? `<div class="field full rj-note"><label for="f-rj-note">Ghi chú${picked?.noteRequired ? " *" : ""}</label><textarea id="f-rj-note" name="rejectNote" inputmode="none" maxlength="500"${picked?.noteRequired ? " required" : ""}>${esc(rj.note || "")}</textarea></div>` : ""}</div>`;
  }
  return { create, row, evaluate, totals, render };
})();
