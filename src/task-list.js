/* List presentation only: open-bag retains the existing physical scan guards. */
window.Sevago = window.Sevago || {};
Sevago.TaskList = (() => {
  function render(rows, c) {
    const {state, esc, icon, operation, format, runTime, setupTime, time, duration, needsSetup} = c;
    if (!rows.length) return '<li class="task-empty" role="status">Không có Bag phù hợp. Xóa tìm kiếm hoặc chọn trạng thái khác.</li>';
    return rows.map(b => {
      const status = !b.valid ? 'Cần kiểm tra' : {
        in:'Chờ nhận', ready:needsSetup(b) ? 'Chờ làm · SETUP' : 'Chờ làm',
        setup:'Đang chuẩn bị · SETUP', on:'Đang gia công', pause:'Tạm dừng',
        pending:/QC/i.test(c.statusLabel(b)) ? 'Chờ QC · PENDING' : 'Chờ xử lý · PENDING',
        off:'Chờ bàn giao', out:'Đã bàn giao'
      }[b.state] || 'Cần kiểm tra';
      const action = ['in','ready'].includes(b.state) ? 'Quét Bag' : b.state === 'out' ? 'Xem Bag' : 'Mở Bag';
      const glyph = ['in','ready'].includes(b.state) ? 'barcode' : b.state === 'out' ? 'chevron' : 'arrow';
      const qty = b.receivedQty ?? b.qty;
      const secondary = [operation(b).name, format.isNil(qty) ? '' : format.qty(qty,b.qtyUnit)].filter(Boolean);
      let clock = '';
      if (b.state === 'setup') clock = `<span class="task-time" data-task-setup="${esc(b.id)}" aria-label="Thời gian chuẩn bị">${duration(setupTime(b))}</span>`;
      else if (b.startedAt && ['on','pause','pending'].includes(b.state)) clock = `<span class="task-time"${b.state === 'on' ? ` data-table-timer="${esc(b.id)}"` : ''} aria-label="Thời gian gia công">${duration(runTime(b))}</span>`;
      else if (b.state === 'out' && b.outAt) clock = `<span class="task-event">OUT ${time(b.outAt)}</span>`;
      else if (b.state === 'off' && b.offAt) clock = `<span class="task-event">OFF ${time(b.offAt)}</span>`;
      return `<li class="bag-task${b.id === state.currentId && b.state !== 'out' ? ' current' : ''}" data-id="${esc(b.id)}" data-state="${esc(b.state)}" data-invalid="${!b.valid}"><button type="button" class="task-open" data-action="open-bag" data-id="${esc(b.id)}" aria-label="${action} ${esc(b.id)} · ${esc(status)}"><span class="task-information"><strong class="task-code">${esc(b.id)}</strong><span class="task-secondary">${esc(secondary.join(' · '))}${b.priority ? '<span class="task-priority"> · ↑ Ưu tiên</span>' : ''}</span></span><span class="task-execution"><span class="task-status">${esc(status)}</span>${clock}</span><span class="task-action">${icon(glyph)}<span>${action}</span></span></button></li>`;
    }).join('');
  }
  return {render};
})();
