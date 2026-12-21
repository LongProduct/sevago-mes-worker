/* Shared OFF form (Bag Detail "Kết thúc · OFF" and list Quick OFF).
   Simplified OFF Checklist: exactly 2 steps, no intermediate confirmation screen.
     1 · "result"    Compact Center Modal: lý do OFF, ghi chú, phạm vi Bag con.
     2 · "checklist" One continuous self-inspection list for the Bag scope being OFF
                     (no product tabs / matrix), automatic conclusion, sticky footer
                     Quay lại · Hoàn thành OFF.
   Reasons, partial OFF, the checklist-failure rule and the optional defect-quantity
   capture come from operation.off; criteria from operation.checklists. */
window.Sevago = window.Sevago || {};
Sevago.Off = (() => {
  const STEPS = ["result", "checklist"];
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
  // Reference images: one (okImage / ngImage) or many (okImages / ngImages).
  const images = (one, many) =>
    [...(Array.isArray(many) ? many : []), ...(one ? [one] : [])].filter(
      Boolean,
    );
  const criteria = (s, b) =>
    checklists(s, b)
      .flatMap((cl) =>
        cl.criteria.map((c) => ({
          ...c,
          key: cl.id + ":" + c.step,
          checklist: c.group || cl.title,
          okImages: images(c.okImage, c.okImages),
          ngImages: images(c.ngImage, c.ngImages),
        })),
      )
      .sort((a, b) => a.step - b.step);
  // Why there is (or is not) a checklist. An empty list alone never says which:
  //   ready · none (operation has no self-inspection) · loading · error ·
  //   missing (operation requires one but nothing is configured for this product)
  // b.checklistStatus comes from the MES adapter; anything but ready / none blocks OFF.
  function checklistState(s, b) {
    if (["loading", "error"].includes(b.checklistStatus)) return b.checklistStatus;
    if (criteria(s, b).length) return "ready";
    return config(s, b).checklistRequired ? "missing" : "none";
  }
  const stateText = {
    loading: ["Đang tải checklist tự kiểm…", "Chờ tải xong rồi đánh giá. Chưa thể hoàn thành OFF."],
    error: ["Không tải được checklist tự kiểm", "Kiểm tra kết nối rồi bấm Thử lại. Chưa thể hoàn thành OFF."],
    missing: ["Thiếu checklist bắt buộc cho sản phẩm này", "Báo Tổ trưởng để được bổ sung checklist trước khi OFF."],
    none: ["Công đoạn này không có checklist tự kiểm", "Bấm Hoàn thành OFF để kết thúc."],
  };
  const eligibleChildren = (b) =>
    (b.childBags || []).filter((c) => c.state !== "off");
  const steps = () => STEPS.slice();
  function create(s, b, now = Date.now()) {
    const kids = eligibleChildren(b);
    return {
      id: `OFF-${b.id}-${now.toString(36)}`,
      bagId: b.id,
      step: "result",
      reason: "",
      ng: "", // defect pieces: only asked when a criterion fails and config requires it
      note: "",
      children: kids.map((c) => c.id), // default: all eligible = full OFF
      results: {}, // never pre-filled: no default "Đạt"
      revision: s.revision,
    };
  }
  // Drafts saved by the former 4-step form (children / review) keep working.
  function normalize(d) {
    if (d.step === "children") d.step = "result";
    if (d.step === "review") d.step = "checklist";
    if (!STEPS.includes(d.step)) d.step = "result";
    if (d.results == null) d.results = {};
    if (d.ng == null) d.ng = "";
    return d;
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
    const failedItems = list.filter((c) => d.results[c.key] === "ng");
    return {
      total: list.length,
      done: list.filter((c) => d.results[c.key]).length,
      failed: failedItems.length,
      failedItems,
    };
  }
  // pending | none (no criteria configured) | ok | ng
  function conclusion(s, b, d) {
    const p = progress(s, b, d),
      state = checklistState(s, b);
    if (state !== "ready") return { kind: state, ...p };
    if (p.done < p.total) return { kind: "pending", ...p };
    return { kind: p.failed ? "ng" : "ok", ...p };
  }
  // Defect-quantity capture: only when a criterion fails AND the operation asks for
  // it (off.defectQty = "on-fail"). Never inferred from the failed-criteria count.
  const asksDefectQty = (s, b, d) =>
    config(s, b).defectQty === "on-fail" && progress(s, b, d).failed > 0;
  const needsFailNote = (s, b, d) =>
    config(s, b).checklistFailPolicy !== "block" &&
    progress(s, b, d).failed > 0;
  // Step 1 validation (before "Tiếp tục tự kiểm").
  function validateReason(s, b, d) {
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
    return errors;
  }
  // Full validation before "Hoàn thành OFF".
  function validate(s, b, d) {
    const cfg = config(s, b),
      errors = validateReason(s, b, d),
      p = progress(s, b, d),
      sc = scope(b, d),
      state = checklistState(s, b);
    if (["loading", "error", "missing"].includes(state))
      errors.push(stateText[state].join(". ").replace("….", "…"));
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
    if (asksDefectQty(s, b, d)) {
      const raw = String(d.ng ?? "").trim(),
        x = Number(raw);
      if (raw === "" || !Number.isInteger(x) || x < 0 || x > sc.qty)
        errors.push(`Nhập số chiếc lỗi (0 – ${sc.qty}).`);
    }
    return errors;
  }
  // Output quantities recorded with the OFF. Defects are only what the worker
  // entered (0 when not asked); everything else in the OFF scope counts as good.
  function quantities(s, b, d) {
    const sc = scope(b, d),
      ng = asksDefectQty(s, b, d) ? Number(d.ng) || 0 : 0;
    return { qty: sc.qty, good: sc.qty - ng, ng };
  }
  /* ---------------- Rendering ---------------- */
  // Shared fullscreen shell (Unified OFF Modal): stepper → shared Bag info →
  // dynamic body (only this scrolls) → [conclusion on step 2]. The dialog head
  // and footer are owned by app.js and never change size between steps.
  function stepper(c, cn) {
    const { d, icon } = c,
      first = d.step === "result";
    return `<ol class="off-steps" aria-label="Các bước OFF"><li><button type="button" data-action="off-step" data-step="result" aria-current="${first ? "step" : "false"}">${first ? "<b>1</b>" : icon("checkCircle")}Lý do OFF</button></li><li><button type="button" data-action="off-step" data-step="checklist" aria-current="${first ? "false" : "step"}"><b>2</b>Tự kiểm <span class="off-progress-mini">${{ none: "· Không có", loading: "· Đang tải", error: "· Lỗi tải", missing: "· Thiếu" }[cn.kind] || `${cn.done}/${cn.total}`}</span></button></li></ol>`;
  }
  function bagInfo(c, cn) {
    const { b, d, esc } = c,
      sc = scope(b, d);
    const meta = [
      `Bag ${b.id}`,
      b.item,
      b.purity,
      b.color,
      sc.kind === "partial"
        ? `OFF từng phần · ${sc.children.length} Bag con`
        : "",
    ].filter(Boolean);
    const right =
      d.step === "checklist" && cn.total && !stateText[cn.kind]
        ? `<div class="cl-progress" aria-label="Tiến độ tự kiểm"><span>${cn.done}/${cn.total} tiêu chí${cn.failed ? ` · <b class="warning-text">${cn.failed} không đạt</b>` : ""}</span><i style="--p:${cn.total ? (cn.done / cn.total) * 100 : 0}%"></i></div>`
        : `<div class="off-bag-qty"><span>Số lượng</span><strong>${sc.qty} chiếc</strong></div>`;
    return `<div class="cl-head off-baginfo"><div class="cl-product"><strong>${esc(b.name || b.item)}</strong><span>${meta.map(esc).join(" · ")}</span></div>${right}</div>`;
  }
  function reasonBody(c) {
    const { s, b, d, esc, icon } = c,
      cfg = config(s, b),
      kids = b.childBags || [],
      sc = scope(b, d);
    const reasons = `<p class="off-label">Lý do OFF *</p><div class="off-reasons" role="radiogroup" aria-label="Lý do OFF">${cfg.reasons
      .map(
        (r) =>
          `<button type="button" class="off-reason" role="radio" data-action="off-reason" data-value="${esc(r)}" aria-checked="${d.reason === r}" aria-pressed="${d.reason === r}"><span>${esc(r)}</span>${icon("checkCircle")}</button>`,
      )
      .join("")}</div>`;
    const children = eligibleChildren(b).length
      ? `<p class="off-label">Phạm vi OFF · Bag con</p><div class="off-children">${kids
          .map((k) => {
            const off = k.state === "off";
            return `<button type="button" class="off-child" data-action="off-child" data-id="${esc(k.id)}" aria-pressed="${off || d.children.includes(k.id)}" ${off ? "disabled" : ""}><span><strong>${esc(k.id)}</strong><small>${k.qty} chiếc${off ? " · Đã OFF" : ""}</small></span>${icon("check")}</button>`;
          })
          .join(
            "",
          )}</div><p class="off-scope">${sc.kind === "full" ? "OFF toàn phần: Bag cha chuyển Chờ OUT." : `OFF từng phần: ${sc.children.length} Bag con · Bag cha tiếp tục ON.`}</p>`
      : "";
    const noteLabel =
      d.reason === "Khác" ? "Ghi chú *" : "Ghi chú (không bắt buộc)";
    const note = `<div class="field off-note"><label for="f-offNote">${noteLabel}</label><textarea id="f-offNote" name="offNote" inputmode="none" maxlength="500" data-keyboard="text" placeholder="Nhập ghi chú...">${esc(d.note)}</textarea></div>`;
    return `<div class="off-step-reason">${reasons}${children}${note}</div>`;
  }
  function checklistBody(c) {
    const { s, b, esc, d } = c,
      items = criteria(s, b),
      state = checklistState(s, b);
    if (state !== "ready")
      return `<section class="cl-state" data-kind="${state}" role="${state === "error" || state === "missing" ? "alert" : "status"}">${c.icon({ loading: "refresh", none: "checkCircle" }[state] || "alert")}<div><strong>${stateText[state][0]}</strong><p>${stateText[state][1]}</p></div>${{ error: c.btn("Thử lại", "off-checklist-retry"), loading: c.btn("Tải lại", "off-checklist-retry") }[state] || ""}</section>`;
    const thumbs = (list, label, name, kind) =>
      list
        .map(
          (src, i) =>
            `<button type="button" class="cl-img" data-kind="${kind}" data-action="zoom-image" data-src="${esc(src)}" data-label="${esc(`${label}${list.length > 1 ? " " + (i + 1) : ""} · ${name}`)}" aria-label="Xem ảnh ${esc(label.toLowerCase())} · ${esc(name)}"><img src="${esc(src)}" alt=""><span>${label}</span></button>`,
        )
        .join("");
    return `<ol class="cl-list">${items
          .map((it) => {
            const v = d.results[it.key];
            const imgs =
              thumbs(it.okImages, "Đạt", it.name, "ok") +
              thumbs(it.ngImages, "Không đạt", it.name, "ng");
            return `<li class="cl-item" data-result="${v || ""}"><span class="cl-step">${it.step}</span><div class="cl-text"><strong>${esc(it.name)}</strong>${it.description ? `<p>${esc(it.description)}</p>` : ""}<small>${esc(it.checklist)}</small></div>${imgs ? `<div class="cl-imgs">${imgs}</div>` : ""}<div class="cl-eval" role="group" aria-label="Đánh giá ${esc(it.name)}"><button type="button" class="btn cl-ok" data-action="off-check" data-key="${esc(it.key)}" data-value="ok" aria-pressed="${v === "ok"}">Đạt</button><button type="button" class="btn cl-ng" data-action="off-check" data-key="${esc(it.key)}" data-value="ng" aria-pressed="${v === "ng"}">Không đạt</button></div></li>`;
          })
          .join("")}</ol>`;
  }
  function conclusionBox(c, cn) {
    const { s, b, d, esc, icon, field } = c,
      cfg = config(s, b),
      sc = scope(b, d);
    const text = {
      pending: [
        "Chưa hoàn thành tự kiểm",
        `Còn ${cn.total - cn.done} tiêu chí chưa kiểm tra.`,
      ],
      ok: ["Tất cả tiêu chí đạt", "Đủ điều kiện hoàn thành OFF."],
      ng: [
        "Có tiêu chí không đạt",
        `${cn.failed} tiêu chí không đạt: ${cn.failedItems.map((x) => esc(x.name)).join(", ")}.${cfg.checklistFailPolicy === "block" ? " Chưa được OFF theo cấu hình công đoạn." : ""}`,
      ],
    }[cn.kind];
    const failFields =
      cn.failed && cfg.checklistFailPolicy !== "block"
        ? `<div class="cl-fail-fields">${asksDefectQty(s, b, d) ? field("Số chiếc lỗi *", "offNg", d.ng, "number", `min="0" max="${sc.qty}" step="1" data-unit="chiếc"`) : ""}${field("Ghi chú nguyên nhân / xử lý *", "offNote", d.note, "text", 'data-keyboard="text" maxlength="500"')}</div>`
        : "";
    const concl = `<section class="cl-conclusion" data-kind="${cn.kind}" aria-live="polite"><span class="cl-conclusion-icon">${icon(cn.kind === "ng" ? "alert" : cn.kind === "pending" ? "clipboard" : "checkCircle")}</span><div class="cl-conclusion-text"><strong>Kết luận tự kiểm · ${text[0]}</strong><span>${text[1]}</span></div>${failFields}</section>`;
    return concl;
  }
  function render(c) {
    normalize(c.d);
    const cn = conclusion(c.s, c.b, c.d),
      step2 = c.d.step === "checklist";
    return `<div class="off off-unified" data-step="${c.d.step}">${stepper(c, cn)}${bagInfo(c, cn)}<div class="off-body" data-step="${c.d.step}">${step2 ? checklistBody(c) : reasonBody(c)}</div>${step2 && !stateText[cn.kind] ? conclusionBox(c, cn) : ""}<div class="image-zoom" hidden><button type="button" data-action="zoom-close" aria-label="Đóng ảnh phóng to"><img alt=""><span></span></button></div></div>`;
  }
  return {
    config,
    checklists,
    criteria,
    checklistState,
    eligibleChildren,
    steps,
    create,
    normalize,
    scope,
    progress,
    conclusion,
    asksDefectQty,
    needsFailNote,
    validateReason,
    validate,
    quantities,
    render,
  };
})();
