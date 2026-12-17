/* US-12 · Renderers for the exchange form, ticket detail and the leader's
   "Quản lý đổi trả" page. HTML strings only; app.js owns state and events. */
window.Sevago = window.Sevago || {};
Sevago.ExchangeView = (() => {
  const Ex = Sevago.Exchange;
  const pad = (n) => String(n).padStart(2, "0");
  const date = (at) => {
    if (!at) return "—";
    const d = new Date(at);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const badge = (status) =>
    `<span class="badge ${Ex.STATUS[status][1]}">${Ex.STATUS[status][0]}</span>`;
  const material = (m) => [m.material, m.purity, m.color].filter(Boolean).join(" · ") || "—";

  const facts = (rows, esc) =>
    `<dl class="ex-facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
  function bagStatus(c, b) {
    const list = Ex.tickets(c.s).filter(t => t.type === "stone" && t.bagId === b.id && Ex.canView(c.s,t)).sort((a,b)=>b.at-a.at);
    const t = list[0];
    if (!t) return "";
    const allocated = t.summary.every(r => r.allocated !== null),
      need = Ex.total(t), amount = t.summary.reduce((n,r)=>n+(r.allocated||0),0),
      missing = t.summary.reduce((n,r)=>n+(r.missing||0),0);
    return `<section class="ex-bag-status" aria-label="Yêu cầu đổi trả đá"><div><strong>${c.esc(t.id)}</strong> ${badge(t.status)}<p>Cần ${need} viên · ${allocated ? `Phân bổ ${amount} · Thiếu ${missing}` : "Chưa có kết quả phân bổ"}</p></div>${c.btn("Xem chi tiết", "ex-view", "", `data-id="${c.esc(t.id)}"`)}${list.length>1 ? c.btn(`Lịch sử · ${list.length}`, "ex-bag-history", "") : ""}</section>`;
  }
  function numberField(c, l, name, label, value, unit, extra = "") {
    const id = `ex-${name}-${l.id}`;
    if (c.d?.type === "stone") return `<div class="ex-field ${extra}"><label for="${id}">${label}</label><div class="ex-counter"><button type="button" data-action="ex-step" data-line="${l.id}" data-field="${name}" data-delta="-1" aria-label="Giảm ${label}">−</button><input id="${id}" name="ex-value" data-line="${l.id}" data-field="${name}" data-keyboard="integer" data-unit="${unit}" type="number" min="0" step="1" inputmode="none" autocomplete="off" value="${value === "" || value == null ? 0 : value}"><button type="button" data-action="ex-step" data-line="${l.id}" data-field="${name}" data-delta="1" aria-label="Tăng ${label}">+</button></div></div>`;
    return `<div class="ex-field${extra ? " " + extra : ""}"><label for="${id}">${label}</label><input id="${id}" name="ex-value" data-line="${l.id}" data-field="${name}" data-keyboard="integer" data-unit="${unit}" type="number" min="0" step="1" inputmode="none" autocomplete="off" value="${value ?? ""}"></div>`;
  }
  const readField = (label, value, extra = "") =>
    `<div class="ex-field is-read ${extra}"><span>${label}</span><strong>${value}</strong></div>`;
  const options = (c, l, name, label, list, used = []) =>
    `<div class="ex-options"><span>${label}</span><div>${list
      .map(
        (v) =>
          `<button type="button" class="sd-chip" data-action="ex-pick" data-line="${l.id}" data-field="${name}" data-value="${c.esc(v.id)}" aria-pressed="${l[name] === v.id}"${used.includes(v.id) ? " disabled" : ""}>${c.esc(v.label)}</button>`,
      )
      .join("")}</div></div>`;

  function messages(c, p, l) {
    const r = Ex.check(c.b, c.d, p, l),
      tone = Ex.untouched(l) ? "ex-hint" : "ex-error"; // a new row is not a mistake yet
    return (
      r.errors.map((e) => `<p class="${tone}">${c.esc(e)}</p>`).join("") +
      r.warnings.map((e) => `<p class="ex-warn">${c.esc(e)}</p>`).join("")
    );
  }
  function line(c, type, item, p, l) {
    const { esc, btn, icon, readonly } = c,
      m = Ex.bom(item, type).find((x) => x.code === l.code) || { code: l.code, name: "", image: "" },
      unit = Ex.unitOf(type, m),
      v = (x) => (x === null || x === "" || x === undefined ? "—" : esc(x));
    const stone = type === "stone",
      main = m.kind === "main",
      wire = m.group === "Dây";
    const weight = stone
      ? main
        ? l.stampWeight || (c.b && Ex.stampsOf(c.b, l.code).find((x) => x.id === l.stamp)?.weight) || ""
        : m.weight
      : "";
    const sub = stone
      ? [main ? "Đá chủ" : "Đá gắn tay", `BOM ${m.perPiece} viên / 1 sản phẩm`, weight && `${weight} / viên`]
      : [m.group, m.size, `BOM ${m.perPiece} ${unit} / 1 sản phẩm`];
    let fields;
    if (stone) {
      const cells = [...Ex.DEFECTS, ["loose", "Số viên lung lay"]];
      fields = `<div class="ex-fields">${cells
        .map(([k, label]) => (readonly ? readField(label, v(l[k])) : numberField(c, l, k, label, l[k], "viên")))
        .join("")}${readonly ? readField("Số viên cần đổi", v(l.need), "is-need") : numberField(c, l, "need", "Số viên cần đổi", Ex.need("stone", l) || "", "viên", "is-need")}</div>`;
    } else
      fields = `<div class="ex-fields ex-fields--finding">${readonly ? readField("Số lượng cần đổi", `${v(l.qty)} ${unit}`, "is-need") : numberField(c, l, "qty", `Số lượng cần đổi (${unit})`, l.qty, unit, "is-need")}${
        !wire
          ? ""
          : readonly
            ? readField("Chiều dài", `${v(l.length)} m`)
            : options(c, l, "length", "Chiều dài (m) *", m.lengths.map((x) => ({ id: x, label: x })))
      }</div>`;
    const stamp = !main
      ? ""
      : readonly
        ? readField("Mã Stamp", v(l.stamp))
        : options(
            c,
            l,
            "stamp",
            "Mã Stamp *",
            Ex.stampsOf(c.b, l.code).map((x) => ({ id: x.id, label: x.id })),
            p.lines.filter((x) => x.id !== l.id && x.code === l.code).map((x) => x.stamp),
          );
    return `<article class="ex-line" data-line="${l.id}"><header><img src="${m.image}" alt=""><div><strong>${esc(m.code)}</strong><small>${esc([m.name, ...sub].filter(Boolean).join(" · "))}</small></div>${readonly ? "" : btn(icon("close"), "ex-remove", "icon", `data-line="${l.id}" aria-label="Xóa ${esc(m.code)} khỏi Sản phẩm #${p.no}"`)}</header>${stamp}${fields}${readonly ? "" : `<div class="ex-line-foot"><div class="ex-messages" role="status">${messages(c, p, l)}</div>${copyButtons(c, p, l)}</div>`}</article>`;
  }
  function copyButtons(c, p, l) {
    if (c.d?.type === "stone" || !Ex.canCopy(c.b, c.d, l)) return "";
    const done = c.copied?.line === l.id ? c.copied.ids.length : 0;
    return `${
      done ? `<span class="ex-copied" role="status">Đã sao chép sang ${done} sản phẩm</span>${c.btn("Hoàn tác", "ex-copy-undo", "ex-copy")}` : ""
    }${c.btn("Sao chép sang sản phẩm khác", "ex-copy", "ex-copy", `data-line="${l.id}"${Ex.copyReady(c.b, c.d, p, l) ? "" : " disabled"}`)}`;
  }
  function pieceBadge(c, p) {
    if (!p.lines.length) return '<span class="badge">Chưa khai báo</span>';
    const bad = c.readonly ? [] : p.lines.filter((l) => Ex.check(c.b, c.d, p, l).errors.length);
    if ((c.d?.type || c.groupType) === "finding") return bad.length
      ? `<span class="badge error">Cần bổ sung</span>`
      : `<span class="badge success">Có khai báo · ${p.lines.length} mã</span>`;
    return bad.length
      ? `<span class="badge ${bad.every(Ex.untouched) ? "warning" : "error"}">Có khai báo · ${p.lines.length} mã · ${p.lines.reduce((n,l)=>n+(Ex.need(c.d?.type || "stone",l)||0),0)} viên · Cần bổ sung</span>`
      : `<span class="badge success">Có khai báo · ${p.lines.length} mã · ${p.lines.reduce((n,l)=>n+(Ex.need(c.d?.type || "stone",l)||0),0)} viên</span>`;
  }
  function groups(c, type, item, pieces, open) {
    const { btn, icon, readonly } = c,
      add = type === "stone" ? "Thêm mã đá cần đổi" : "Thêm mã Component HTJ cần đổi";
    return `<div class="ex-groups">${pieces
      .map((p) => {
        const on = open.includes(p.no);
        return `<section class="ex-group" data-no="${p.no}"><h3><button type="button" class="ex-group-head" data-action="ex-toggle" data-no="${p.no}" aria-expanded="${on}"><span>Sản phẩm ${type === "stone" ? pad(p.no) : "#" + p.no}</span><span data-ex-badge>${pieceBadge({...c,groupType:type}, p)}</span>${icon("chevron")}</button></h3>${
          on
            ? `<div class="ex-group-body">${p.lines.map((l) => line(c, type, item, p, l)).join("")}${readonly ? "" : btn("+ " + add, "ex-add", "ex-add", `data-no="${p.no}"`)}</div>`
            : ""
        }</section>`;
      })
      .join("")}</div>`;
  }
  function summaryTable(c, type, rows, sent) {
    const { esc } = c,
      T = Ex.TYPES[type],
      f = type === "finding",
      dash = (v) => (v === null || v === undefined ? "—" : v);
    const totals = !sent && type === "stone" ? `<p class="ex-live-summary">${c.d.pieces.filter(p => p.lines.length).length}/${c.d.pieces.length} sản phẩm có khai báo · ${rows.length} mã đá · <strong>${rows.reduce((n,r)=>n+r.need,0)} viên cần đổi</strong></p>` : "";
    const head = [T.code, f && "Nhóm", "Số sản phẩm", "Tổng cần đổi", sent && "Đã phân bổ", sent && "Thiếu", sent && "Phiếu báo thiếu"].filter(Boolean);
    return `<section class="ex-summary"><h3>Tổng hợp theo mã</h3>${totals}<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${
      rows
        .map(
          (r) =>
            `<tr data-code="${esc(r.code)}"><td><strong>${esc(r.code)}</strong></td>${f ? `<td>${esc(r.group)}</td>` : ""}<td>${r.pieces.length} <small>(${r.pieces.map((n) => "#" + n).join(", ")})</small></td><td><strong>${r.need}</strong> ${r.unit}</td>${
              sent
                ? `<td>${dash(r.allocated)}</td><td class="${r.missing ? "is-missing" : ""}">${dash(r.missing)}</td><td>${r.slipId ? `<button type="button" class="text-button" data-action="ex-slip" data-id="${r.slipId}">${r.slipId}</button>` : "—"}</td>`
                : ""
            }</tr>`,
        )
        .join("") || `<tr><td colspan="${head.length}" class="table-empty">Chưa khai báo mã nào.</td></tr>`
    }</tbody></table></section>`;
  }

  /* ---------- Declaration form ---------- */
  function form(c) {
    const { b, d, esc, workerName } = c,
      mo = Ex.mo(b);
    if (d.type === "stone") return `<div class="ex ex-stone" data-type="stone"><p class="ex-state-note">Bag đang ${esc(Sevago.Core.labels?.[b.state] || b.state.toUpperCase())}. Chỉ khai báo sản phẩm có phát sinh.</p>${groups(c, d.type, b.item, d.pieces, d.open)}<div data-ex-summary>${summaryTable(c, d.type, Ex.summary(b.item,d), false)}</div><div class="ex-options ex-supply"><span>Công đoạn cần cấp *</span><div>${Ex.cfg().supplyOperations.map(o => `<button type="button" class="sd-chip" data-action="ex-supply" data-value="${esc(o.id)}" aria-pressed="${d.supply===o.id}">${esc(o.name)}</button>`).join("")}</div></div><p class="sub">Sau khi gửi, hệ thống tự phân bổ từ kho. MC cấp đá thực tế theo nghiệp vụ.</p></div>`;
    return `<div class="ex" data-type="${d.type}">${facts(
      [
        ["Bag", b.id],
        ["MO", b.mo],
        ["Item", b.item],
        ["Số sản phẩm của MO", mo.qty],
        ["Nguyên liệu", material(mo)],
        ["Công đoạn khai báo", Ex.opName(b.wc)],
        ["Số lượng trong Bag", b.receivedQty ?? b.qty],
        ["Người khai báo", workerName],
      ],
      esc,
    )}<div class="ex-options ex-supply"><span>Công đoạn cần cấp *</span><div>${Ex.cfg()
      .supplyOperations.map(
        (o) =>
          `<button type="button" class="sd-chip" data-action="ex-supply" data-value="${esc(o.id)}" aria-pressed="${d.supply === o.id}">${esc(o.name)}</button>`,
      )
      .join("")}</div></div>${groups(c, d.type, b.item, d.pieces, d.open)}<div data-ex-summary>${summaryTable(c, d.type, Ex.summary(b.item, d), false)}</div></div>`;
  }
  // Footer text: why "Gửi phiếu" is off, or what is about to be sent.
  function footNote(c) {
    const { b, d } = c,
      used = d.pieces.filter((p) => p.lines.length),
      bad = used.filter((p) => p.lines.some((l) => Ex.check(b, d, p, l).errors.length));
    if (!used.length) return "Mở sản phẩm có phát sinh và thêm mã cần đổi.";
    if (bad.length)
      return `Cần bổ sung: Sản phẩm ${bad.slice(0, 4).map((p) => "#" + p.no).join(", ")}${bad.length > 4 ? "…" : ""}`;
    return `Có khai báo: ${used.length} sản phẩm · ${Ex.summary(b.item, d).length} mã`;
  }
  function pickerRows(c, p, q = "") {
    const { b, d, esc } = c,
      find = q.trim().toLowerCase();
    return (
      Ex.bom(b.item, d.type)
        .filter((x) => (x.code + " " + x.name).toLowerCase().includes(find))
        .map((x) => {
          const ok = Ex.available(b, d.type, p, x);
          return `<button type="button" class="ex-item" data-action="ex-choose" data-code="${esc(x.code)}"${ok ? "" : " disabled"}><img src="${x.image}" alt=""><span><strong>${esc(x.code)}</strong><small>${esc(x.name)}${x.kind ? " · " + (x.kind === "main" ? "Đá chủ" : "Đá gắn tay") : " · " + esc(x.group)}</small></span><span class="ex-item-bom">${ok ? `BOM ${x.perPiece} ${Ex.unitOf(d.type, x)}` : "Đã thêm"}</span></button>`;
        })
        .join("") || '<p class="sub">Không có mã phù hợp trong BOM.</p>'
    );
  }
  const picker = (c, p) =>
    `<div class="ex-picker" role="group" aria-label="Chọn mã từ BOM"><div class="ex-picker-panel"><header><strong>Chọn mã từ BOM · Sản phẩm #${p.no}</strong>${c.btn(c.icon("close"), "ex-picker-close", "icon", 'aria-label="Đóng danh sách mã"')}</header><input id="ex-search" data-keyboard="text" inputmode="none" autocomplete="off" placeholder="Tìm mã hoặc tên" aria-label="Tìm mã trong BOM"><div class="ex-items">${pickerRows(c, p)}</div></div></div>`;
  // Choose the products that get the same declaration.
  function copySheet(c, p, l) {
    const { b, d, esc, btn, icon } = c,
      list = Ex.copyTargets(b, d, l.id),
      taken = list.some((x) => !x.ok),
      detail = [...Ex.DEFECTS, ["loose", "Lung lay"]]
        .filter(([k]) => l[k])
        .map(([k, label]) => `${label}: ${l[k]}`);
    return `<div class="ex-picker" role="group" aria-label="Sao chép sang sản phẩm khác"><div class="ex-picker-panel ex-copy-panel"><header><strong>Sao chép ${esc(l.code)} từ Sản phẩm #${p.no}</strong>${btn(icon("close"), "ex-picker-close", "icon", 'aria-label="Đóng"')}</header><p class="ex-copy-what"><strong>Cần đổi ${Ex.need("stone", l)} viên / sản phẩm</strong>${detail.length ? `<span>${esc(detail.join(" · "))}</span>` : ""}</p><div class="ex-items ex-copy-grid">${list
      .map(
        (x) =>
          `<button type="button" class="sd-chip" data-action="ex-copy-pick" data-no="${x.no}" aria-label="Sản phẩm #${x.no}${x.ok ? "" : ", đã có mã này"}" aria-pressed="false"${x.ok ? "" : " disabled"}>#${x.no}${x.ok ? "" : "<small>Đã có</small>"}</button>`,
      )
      .join("")}</div>${taken ? '<p class="sub">Sản phẩm đã có mã này được giữ nguyên.</p>' : ""}<footer>${btn("Chọn tất cả", "ex-copy-all")}${btn("Chọn sản phẩm", "ex-copy-apply", "primary", `data-line="${l.id}" disabled`)}</footer></div></div>`;
  }

  /* ---------- Ticket detail (always read-only) ---------- */
  function detail(c, t, open) {
    const { esc } = c,
      ro = { ...c, readonly: true, b: null, d: null },
      idle = t.pieces.filter((p) => !p.lines.length),
      full = Ex.canManage(c.s), // workers see status changes, not system calls
      audit = full ? t.audit : t.audit.filter((a) => a.to);
    const notice = t.cancel
      ? `<div class="ex-banner is-error" role="status"><strong>Phiếu đã hủy</strong><span>${esc(t.cancel.workerId)} – ${esc(t.cancel.workerName)} · ${date(t.cancel.at)} · Lý do: ${esc(t.cancel.reason)}</span></div>`
      : t.connectionError
        ? '<div class="ex-banner is-warning" role="status"><strong>Chưa kết nối được Kho</strong><span>Hệ thống tự thử lại theo lịch. Không cần gửi lại phiếu.</span></div>'
        : "";
    return `<div class="ex" data-type="${t.type}" data-ticket="${t.id}">${notice}${facts(
      [
        ["Trạng thái cấp", Ex.STATUS[t.status][0]],
        ["Bag · MO", `${t.bagId} · ${t.mo}`],
        ["Item", t.item],
        ["Số sản phẩm của MO", t.moQty],
        ["Nguyên liệu", material(t)],
        ["Công đoạn khai báo", Ex.opName(t.declareOp)],
        ["Công đoạn cần cấp", Ex.opName(t.supply)],
        ["Người khai báo", `${t.workerId} – ${t.workerName}`],
        ["Ngày khai báo", date(t.at)],
        ...(full
          ? [
              ["Gọi phân bổ", date(t.allocationCalledAt)],
              ["Nhận kết quả phân bổ", date(t.allocationAt)],
            ]
          : []),
        ["Kết quả phân bổ", { allocated: "Phân bổ đủ", partial: "Thiếu nguyên liệu" }[t.allocationResult] || "Chưa có kết quả"],
      ],
      esc,
    )}${summaryTable(c, t.type, t.summary, true)}${
      t.slips.length
        ? `<section class="ex-slips"><h3>Phiếu báo thiếu</h3>${t.slips
            .map(
              (x) =>
                `<div id="slip-${x.id}" tabindex="-1" class="ex-slip"><strong>${x.id}</strong><span>${esc(x.code)} · thiếu ${x.missing} ${x.unit}</span><span>Sản phẩm có phát sinh: ${x.pieces.map((n) => "#" + n).join(", ")}</span><span>${esc(x.status)}${x.reworkId ? " · Rework Order " + x.reworkId : ""}</span></div>`,
            )
            .join("")}</section>`
        : ""
    }${groups(ro, t.type, t.item, t.pieces.filter((p) => p.lines.length), open)}${
      idle.length ? `<p class="sub">Không khai báo: ${idle.map((p) => "#" + p.no).join(", ")}</p>` : ""
    }<section class="ex-audit"><h3>Lịch sử hoạt động</h3><ol>${audit
      .map(
        (a) =>
          `<li><time>${date(a.at)}</time><span><strong>${esc(full || !a.auto ? a.actor : "Hệ thống")}</strong>${full && a.auto ? ' <small>Hệ thống tự động</small>' : ""}<br>${esc(a.action)}${a.to ? ` · ${a.from ? esc(a.from) + " → " : ""}<b>${esc(a.to)}</b>` : ""}</span></li>`,
      )
      .join("")}</ol></section></div>`;
  }

  /* ---------- Quản lý đổi trả ---------- */
  function chips(c, type, f, base) {
    const n = (k) => base.filter((t) => t.status === k).length;
    return `<button type="button" class="ex-chip" data-action="ex-status" data-value="" aria-pressed="${!f.status.length}">Tất cả <b>${base.length}</b></button>${Object.entries(
      Ex.STATUS,
    )
      .map(
        ([k, [label]]) =>
          `<button type="button" class="ex-chip" data-action="ex-status" data-value="${k}" aria-pressed="${f.status.includes(k)}">${label} <b>${n(k)}</b></button>`,
      )
      .join("")}`;
  }
  function rows(c, r) {
    const { esc, btn, w } = c;
    return (
      r.rows
        .map((t) => {
          const why = Ex.cancelBlocked(w, t),
            unit = t.type === "stone" ? "viên" : t.summary.every((x) => x.unit === t.summary[0].unit) ? t.summary[0].unit : "";
          return `<tr data-id="${t.id}"><td><button type="button" class="text-button" data-action="ex-view" data-id="${t.id}">${t.id}</button><small>${date(t.at)}</small></td><td><strong>${esc(t.mo)}</strong><small>${esc(t.item)}</small></td><td>${esc([t.material, t.purity].join(" · "))}<small>${esc(t.color)}</small></td><td>${esc(Ex.opName(t.supply))}</td><td><strong>${Ex.total(t)}</strong> ${unit}<small>${t.summary.length} mã</small></td><td>${esc(t.workerName)}<small>${esc(t.workerId)}</small></td><td>${badge(t.status)}${t.connectionError ? "<small>Lỗi kết nối Kho</small>" : ""}</td><td class="ex-actions">${btn("Chi tiết", "ex-view", "", `data-id="${t.id}" aria-label="Xem chi tiết ${t.id}"`)}${btn("Hủy", "ex-cancel", "", `data-id="${t.id}" aria-label="Hủy phiếu ${t.id}"${why ? ` disabled title="${esc(why)}"` : ""}`)}</td></tr>`;
        })
        .join("") ||
      '<tr><td colspan="8" class="table-empty">Không có phiếu phù hợp bộ lọc.</td></tr>'
    );
  }
  // One page needs no pager: the badges already show the count.
  const pager = (c, r) =>
    r.pages < 2 ? "" : `<span role="status">${r.total} phiếu · Trang ${r.page}/${r.pages}</span>${c.btn("‹ Trước", "ex-page", "", `data-delta="-1"${r.page <= 1 ? " disabled" : ""}`)}${c.btn("Sau ›", "ex-page", "", `data-delta="1"${r.page >= r.pages ? " disabled" : ""}`)}`;
  function manage(c, type, f) {
    const { s, esc, btn, icon, back } = c,
      r = Ex.list(s, type, f),
      people = [...new Map(Ex.visible(s, type).map((t) => [t.workerId, t.workerName]))];
    const select = (name, label, all, list) =>
      `<label><span>${label}</span><select name="ex-filter" data-field="${name}"><option value="">${all}</option>${list.map(([v, l]) => `<option value="${esc(v)}"${f[name] === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
    const input = (name, label, attrs) =>
      `<label><span>${label}</span><input name="ex-filter" data-field="${name}" value="${esc(f[name])}" autocomplete="off" ${attrs}></label>`;
    return `<main class="exchange-page"><div class="ex-bar">${back}<h1>Quản lý đổi trả</h1><div class="ex-tabs" role="tablist">${Object.entries(
      Ex.TYPES,
    )
      .map(
        ([k, T]) =>
          `<button type="button" role="tab" data-action="ex-tab" data-type="${k}" aria-selected="${k === type}">Đổi trả ${T.label}</button>`,
      )
      .join("")}</div>${type === "finding" ? btn("Yêu cầu đổi component HTJ", "ex-new-finding", "primary ex-create") : ""}</div><p class="page-error" role="alert" hidden></p><div class="ex-filters">${input("code", "Mã phiếu", `data-keyboard="code" inputmode="none" placeholder="${Ex.TYPES[type].prefix}-…"`)}${input("mo", "Mã MO", 'data-keyboard="code" inputmode="none" placeholder="MO-…"')}${select("worker", "Người khai báo", "Tất cả", people)}${select("supply", "Công đoạn cần cấp", "Tất cả", Ex.cfg().supplyOperations.map((o) => [o.id, o.name]))}${input("from", "Từ ngày", 'type="date" data-keyboard="off"')}${input("to", "Đến ngày", 'type="date" data-keyboard="off"')}</div><div class="ex-chips" data-ex-chips>${chips(c, type, f, r.base)}</div><div class="ex-table table-wrap"><table><thead><tr><th>Mã phiếu · Ngày</th><th>MO · Item</th><th>Nguyên liệu · Màu</th><th>CĐ cần cấp</th><th>Cần đổi</th><th>Người khai báo</th><th>Trạng thái cấp</th><th>Hành động</th></tr></thead><tbody data-ex-rows>${rows(c, r)}</tbody></table></div><div class="ex-pager" data-ex-pager>${pager(c, r)}</div></main>`;
  }
  const requestCard = (t, esc) =>
    `<button class="request-card" data-action="ex-view" data-id="${t.id}"><span><strong>${t.id} · Đổi trả ${Ex.TYPES[t.type].label}</strong><small>Bag ${esc(t.bagId)} · ${date(t.at)}</small></span>${badge(t.status)}</button>`;
  return { bagStatus, form, footNote, copySheet, picker, pickerRows, messages, pieceBadge, summaryTable, detail, manage, rows, chips, pager, requestCard, date, badge };
})();
