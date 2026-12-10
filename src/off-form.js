/* Shared OFF form (Bag Detail "Kết thúc · OFF" and list Quick OFF).
   Flow: kết quả & lý do OFF → Bag con (only when the Bag has child Bags) →
   worker self-inspection checklist → review / validate → confirm.
   Reasons, partial OFF and the checklist-failure rule come from operation.off;
   checklists come from operation.checklists, matched by operation + product. */
window.Sevago = window.Sevago || {};
Sevago.Off = (() => {
  const config = (s, b) => {
    const cfg = Sevago.Core.operation(s, b).off;
    if (!cfg) throw Error("Công đoạn chưa cấu hình form OFF.");
    return cfg;
  };
  // Checklist(s) configured for this operation and product. Never hardcoded.
  function checklists(s, b) {
    const list = Sevago.Core.operation(s, b).checklists || [];
    return list.filter((cl) => {
      const a = cl.appliesTo || {};
      if (a.items && a.items !== "*" && !a.items.includes(b.item)) return false;
      if (a.stoneBom && !Sevago.Mock.stoneBom(b.item).length) return false;
      return true;
    });
  }
  const criteria = (s, b) =>
    checklists(s, b)
      .flatMap((cl) =>
        cl.criteria.map((c) => ({
          ...c,
          key: cl.id + ":" + c.step,
          checklist: cl.title,
        })),
      )
      .sort((a, b) => a.step - b.step);
  const eligibleChildren = (b) =>
    (b.childBags || []).filter((c) => c.state !== "off");
  function steps(b) {
    return [
      "result",
      ...(eligibleChildren(b).length ? ["children"] : []),
      "checklist",
      "review",
    ];
  }
  function create(s, b, now = Date.now()) {
    const kids = eligibleChildren(b);
    return {
      id: `OFF-${b.id}-${now.toString(36)}`,
      bagId: b.id,
      step: "result",
      reason: "",
      good: "",
      ng: "0",
      note: "",
      children: kids.map((c) => c.id), // default: all eligible = full OFF
      results: {},
      revision: s.revision,
    };
  }
  function scope(b, d) {
    const kids = eligibleChildren(b);
    if (!kids.length) {
      const doneQty = (b.childBags || [])
        .filter((c) => c.state === "off")
        .reduce((a, c) => a + c.qty, 0);
      return {
        kind: "full",
        qty: (b.receivedQty ?? b.qty) - doneQty,
        children: [],
      };
    }
    const chosen = kids.filter((c) => d.children.includes(c.id));
    return {
      kind: chosen.length === kids.length ? "full" : "partial",
      qty: chosen.reduce((a, c) => a + c.qty, 0),
      children: chosen,
    };
  }
  function progress(s, b, d) {
    const list = criteria(s, b);
    const done = list.filter((c) => d.results[c.key]).length,
      failed = list.filter((c) => d.results[c.key] === "ng").length;
    return { total: list.length, done, failed };
  }
  function validate(s, b, d) {
    const cfg = config(s, b),
      errors = [];
    if (b.state !== "on") errors.push("Chỉ OFF Bag đang gia công (ON).");
    if (b.blockingRequest) errors.push("Bag còn yêu cầu chặn chưa xử lý.");
    if (!cfg.reasons.includes(d.reason)) errors.push("Chọn lý do OFF.");
    if (d.reason === "Khác" && !String(d.note).trim())
      errors.push("Lý do khác cần ghi chú.");
    const sc = scope(b, d);
    if (eligibleChildren(b).length && !sc.children.length)
      errors.push("Chọn Bag con cần OFF.");
    if (sc.kind === "partial" && !cfg.partialOff)
      errors.push("Cấu hình chưa cho phép OFF từng phần.");
    const n = (v) => {
      const x = Number(v);
      return String(v).trim() !== "" && Number.isInteger(x) && x >= 0 ? x : NaN;
    };
    const good = n(d.good),
      ng = n(d.ng);
    if (Number.isNaN(good) || Number.isNaN(ng))
      errors.push("Nhập sản lượng đạt / lỗi là số nguyên ≥ 0.");
    else if (good + ng !== sc.qty)
      errors.push(`Đạt + lỗi phải bằng ${sc.qty} chiếc của phần OFF.`);
    if (ng > 0 && !String(d.note).trim())
      errors.push("Có sản phẩm lỗi cần ghi chú.");
    const p = progress(s, b, d);
    if (p.done < p.total)
      errors.push(
        `Checklist tự kiểm còn ${p.total - p.done} tiêu chí chưa đánh giá.`,
      );
    if (p.failed) {
      if (cfg.checklistFailPolicy === "block")
        errors.push("Có tiêu chí không đạt; chưa được OFF theo cấu hình.");
      else if (!String(d.note).trim())
        errors.push(
          "Có tiêu chí không đạt: ghi chú nguyên nhân / xử lý trước khi OFF.",
        );
    }
    return errors;
  }
  /* ---------------- Rendering ---------------- */
  const stepNames = {
    result: "Kết quả & lý do",
    children: "Bag con",
    checklist: "Tự kiểm",
    review: "Xác nhận",
  };
  function render(c) {
    const { s, b, d, esc, icon, btn, field } = c,
      cfg = config(s, b),
      list = steps(b),
      p = progress(s, b, d),
      sc = scope(b, d);
    const nav = `<ol class="off-steps">${list.map((k, i) => `<li><button type="button" data-action="off-step" data-step="${k}" aria-current="${d.step === k ? "step" : "false"}"><b>${i + 1}</b>${stepNames[k]}${k === "checklist" ? ` <span class="off-progress-mini">${p.done}/${p.total}</span>` : ""}</button></li>`).join("")}</ol>`;
    const product = `<p class="off-product"><strong>Bag ${esc(b.id)}</strong> · ${esc(b.name)} · ${esc(b.item)} · ${esc(b.purity)} · ${esc(b.color)}</p>`;
    let body = "";
    if (d.step === "result") {
      body = `<div class="off-result"><div class="fields">${field("Sản lượng đạt *", "offGood", d.good, "number", `min="0" step="1" data-unit="chiếc"`)}${field("Sản lượng lỗi *", "offNg", d.ng, "number", `min="0" step="1" data-unit="chiếc"`)}</div><p class="sub">Phần OFF: <strong>${sc.qty} chiếc</strong> · ${sc.kind === "full" ? "OFF toàn phần" : "OFF từng phần"}</p><p class="choice-heading">Lý do OFF</p><div class="choices off-reasons">${cfg.reasons.map((r) => btn(esc(r), "off-reason", "", `data-value="${esc(r)}" aria-pressed="${d.reason === r}"`)).join("")}</div>${field("Ghi chú", "offNote", d.note, "text", 'data-keyboard="text"')}</div>`;
    } else if (d.step === "children") {
      const all = b.childBags || [];
      body = `<div class="off-children"><p class="sub">Chỉ Bag con chưa OFF được chọn. Chọn tất cả = OFF toàn phần.</p>${all
        .map((k) => {
          const off = k.state === "off";
          return `<button type="button" class="off-child" data-action="off-child" data-id="${esc(k.id)}" aria-pressed="${off || d.children.includes(k.id)}" ${off ? "disabled" : ""}><span><strong>${esc(k.id)}</strong><small>${k.qty} chiếc${off ? " · Đã OFF" : ""}</small></span>${icon("check")}</button>`;
        })
        .join(
          "",
        )}<p class="off-scope">${sc.kind === "full" ? "OFF toàn phần: Bag cha chuyển Chờ OUT." : `OFF từng phần: ${sc.children.length} Bag con · Bag cha tiếp tục ON.`}</p></div>`;
    } else if (d.step === "checklist") {
      const items = criteria(s, b);
      body = `<div class="cl"><div class="cl-head">${product}<div class="cl-progress" aria-label="Tiến độ checklist"><span>${p.done}/${p.total} tiêu chí${p.failed ? ` · <b class="warning-text">${p.failed} không đạt</b>` : ""}</span><i style="--p:${p.total ? (p.done / p.total) * 100 : 0}%"></i></div></div><ol class="cl-list">${items
        .map((it) => {
          const v = d.results[it.key];
          const img = (src, label) =>
            src
              ? `<button type="button" class="cl-img" data-action="zoom-image" data-src="${esc(src)}" data-label="${esc(label + " · " + it.name)}"><img src="${src}" alt="${esc(label)}"><span>${label}</span></button>`
              : "";
          const imgs = img(it.okImage, "Đạt") + img(it.ngImage, "Không đạt");
          return `<li class="cl-item" data-result="${v || ""}"><span class="cl-step">${it.step}</span><div class="cl-text"><strong>${esc(it.name)}</strong><p>${esc(it.description)}</p><small>${esc(it.checklist)}</small></div><div class="cl-imgs">${imgs}</div><div class="cl-eval" role="group" aria-label="Đánh giá ${esc(it.name)}">${btn("Đạt", "off-check", "cl-ok", `data-key="${esc(it.key)}" data-value="ok" aria-pressed="${v === "ok"}"`)}${btn("Không đạt", "off-check", "cl-ng", `data-key="${esc(it.key)}" data-value="ng" aria-pressed="${v === "ng"}"`)}</div></li>`;
        })
        .join("")}</ol></div>`;
    } else {
      const errors = validate(s, b, d);
      body = `<div class="off-review">${product}<dl class="off-review-list"><div><dt>Phạm vi</dt><dd>${sc.kind === "full" ? "OFF toàn phần" : "OFF từng phần · " + sc.children.map((k) => esc(k.id)).join(", ")}</dd></div><div><dt>Sản lượng</dt><dd>${esc(d.good || "—")} đạt / ${esc(d.ng || "—")} lỗi · ${sc.qty} chiếc</dd></div><div><dt>Lý do OFF</dt><dd>${esc(d.reason || "—")}</dd></div><div><dt>Checklist</dt><dd>${p.done}/${p.total} đánh giá · ${p.failed} không đạt</dd></div>${d.note ? `<div><dt>Ghi chú</dt><dd>${esc(d.note)}</dd></div>` : ""}</dl>${errors.length ? `<ul class="sd-errors" role="alert">${errors.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>` : '<p class="sd-ok">Đủ điều kiện OFF. Kiểm tra lại trước khi xác nhận.</p>'}</div>`;
    }
    return `<div class="off" data-step="${d.step}">${nav}<div class="off-body">${body}</div><div class="image-zoom" hidden><button type="button" data-action="zoom-close" aria-label="Đóng ảnh phóng to"><img alt=""><span></span></button></div></div>`;
  }
  return {
    config,
    checklists,
    criteria,
    eligibleChildren,
    steps,
    create,
    scope,
    progress,
    validate,
    render,
  };
})();
