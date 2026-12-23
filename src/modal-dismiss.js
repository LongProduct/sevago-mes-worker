/* Shared dismissal policy. Programmatic transaction success uses closeDialog directly. */
window.Sevago = window.Sevago || {};
Sevago.ModalDismiss = (() => {
  function attach(dialog, {close, isBusy, draft, keyboard}) {
    let policy = {}, baseline = '', key = '', generation = 0, prompt = null;
    const values = () => JSON.stringify(draft?.() ?? [...dialog.querySelectorAll('input,select,textarea')]
      .filter(e => !e.disabled && !['ex-filter','stone-search'].includes(e.name))
      .map(e => [e.name || e.id, ['checkbox','radio'].includes(e.type) ? e.checked : e.value]));
    function clearPrompt() {
      if (!prompt) return;
      const p = prompt; prompt = null; p.close(); p.remove();
    }
    function reset() { generation++; clearPrompt(); baseline = ''; key = ''; }
    function checkpoint(identity) { return key && key === identity ? {baseline} : null; }
    function begin(options = {}, identity = '', preserved = null) {
      const same = key && key === identity, old = baseline;
      policy = {closeOnOutsideClick: true, ...options}; key = identity;
      dialog.dataset.closeOnOutsideClick = String(policy.closeOnOutsideClick);
      const g = ++generation;
      queueMicrotask(() => { if (g === generation && dialog.open) baseline = preserved ? preserved.baseline : same ? old : values(); });
    }
    function request(source = 'button') {
      if (!dialog.open || isBusy() || prompt) return;
      if (source === 'outside' && !policy.closeOnOutsideClick) return;
      if (keyboard?.active) keyboard.close();
      if (baseline !== values()) {
        const previous = document.activeElement;
        prompt = document.createElement('dialog'); prompt.className = 'dismiss-confirm';
        prompt.setAttribute('aria-labelledby','dismiss-title');
        prompt.setAttribute('aria-describedby','dismiss-description');
        prompt.innerHTML = '<div class="dialog-head"><h2 id="dismiss-title">Đóng khi chưa gửi dữ liệu?</h2></div><div class="dialog-body"><p id="dismiss-description">Bạn đã thay đổi nội dung. Đóng sẽ không gửi dữ liệu. Bản nháp được giữ nếu nghiệp vụ hiện tại hỗ trợ lưu nháp.</p></div><div class="dialog-foot"><button type="button" class="btn" data-dismiss="stay">Tiếp tục nhập</button><button type="button" class="btn danger" data-dismiss="close">Đóng form</button></div>';
        document.body.append(prompt);
        const stay = () => { clearPrompt(); if (previous?.isConnected) previous.focus({preventScroll:true}); };
        prompt.addEventListener('cancel', e => { e.preventDefault(); stay(); });
        prompt.addEventListener('click', e => {
          const a = e.target.closest('[data-dismiss]')?.dataset.dismiss;
          if (!a) return;
          e.preventDefault(); e.stopPropagation();
          if (a === 'stay') stay();
          else if (!isBusy()) { clearPrompt(); close(); }
        });
        prompt.showModal(); prompt.querySelector('[data-dismiss=stay]').focus();
      } else close();
    }
    // Require BOTH ends of the same pointer gesture on the backdrop. A drag
    // starting in content must never dismiss. Consume the click before closing
    // so touch compatibility clicks cannot activate the application behind it.
    function bindSurface(surface, outside) {
      let down = null;
      surface.addEventListener('pointerdown', e => {
        down = e.isPrimary !== false && e.button === 0 && outside(e) ? e.pointerId : null;
      });
      surface.addEventListener('pointercancel', () => { down = null; });
      surface.addEventListener('click', e => {
        const hit = down !== null && outside(e); down = null;
        if (!hit) return;
        e.preventDefault(); e.stopImmediatePropagation(); request('outside');
      }, true);
    }
    const outsideRect = (el, e) => { const r=el.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
    bindSurface(dialog, e => e.target === dialog && outsideRect(dialog,e));
    // Capture ESC ahead of business handlers, including the Scanner workspace.
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !dialog.open || prompt) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (keyboard?.active) keyboard.close(); else request('escape');
    }, true);
    dialog.addEventListener('cancel', e => {e.preventDefault(); request('escape');});
    return {begin, reset, request, bindSurface, checkpoint};
  }
  return {attach};
})();
