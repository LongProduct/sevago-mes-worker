/* Top-layer workspace: independent demo aside + existing business dialog as siblings.
   Native modal containment keeps BOTH interactive, while the application stays inert. */
window.Sevago = window.Sevago || {};
Sevago.ScannerDemoLayout = (() => {
  let host = null, panel = null;
  function release(dialog, reopen = false) {
    if (!host) return;
    const wasOpen = dialog.open;
    if (wasOpen) dialog.close();
    document.body.insertBefore(dialog, document.querySelector('#toast'));
    if (host.open) host.close();
    host.remove(); host = panel = null;
    if (reopen && wasOpen) dialog.showModal();
  }
  function sync(dialog, {enabled, content, onCancel, bindSurface}) {
    if (!enabled) return release(dialog, true);
    if (!host) {
      host = document.createElement('dialog');
      host.id = 'scanner-workspace';
      host.setAttribute('aria-label', 'Không gian quét Bag · công cụ Demo và popup nghiệp vụ');
      panel = document.createElement('aside');
      panel.className = 'scanner-demo-panel';
      panel.setAttribute('aria-labelledby','scanner-demo-title');
      document.body.append(host);
      host.append(panel);
      const wasOpen = dialog.open;
      if (wasOpen) dialog.close();
      host.append(dialog);
      host.addEventListener('cancel', e => { e.preventDefault(); onCancel(); });
      // The inner modeless dialog can consume native Escape close requests.
      // Preserve keyboard-first Escape, otherwise close the whole workspace.
      host.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        e.preventDefault(); e.stopPropagation();
        if (Sevago.Keyboard?.active) Sevago.Keyboard.close();
        else onCancel();
      });
      bindSurface(host, e => e.target === host);
      host.showModal();
      if (wasOpen) dialog.show();
    }
    const top = panel.querySelector('.scanner-demo-content')?.scrollTop || 0;
    panel.innerHTML = `<header class="scanner-demo-heading"><h2 id="scanner-demo-title">Mô phỏng Scanner</h2><span class="scanner-demo-badge">DEMO</span></header><div class="scanner-demo-content">${content}</div>`;
    panel.querySelector('.scanner-demo-content').scrollTop = top;
  }
  return {sync, release};
})();
