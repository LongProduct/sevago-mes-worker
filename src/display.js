/* Worker display preferences only. No MES transactions, auth/session data or Bag writes. */
window.Sevago = window.Sevago || {};
Sevago.Display = (() => {
  const KEY = 'sevago-worker-display-v1';
  let prefs = {}, workerId = null;
  try { prefs = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  if (typeof prefs !== 'object' || Array.isArray(prefs)) prefs = {};
  const mode = () => (workerId ? prefs.workers?.[workerId] : prefs.guest) === 'large' ? 'large' : 'standard';
  function apply() {
    document.documentElement.dataset.workerDisplay = mode();
    document.querySelectorAll('[data-action="display-mode"]').forEach(b => {
      const selected = b.dataset.mode === mode();
      b.setAttribute('aria-pressed', String(selected));
      const marker = b.querySelector('.display-current');
      if (marker) marker.hidden = !selected;
    });
  }
  function setMode(value) {
    if (!['standard', 'large'].includes(value)) return;
    if (workerId) prefs.workers = { ...prefs.workers, [workerId]: value };
    else prefs.guest = value;
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* Session-only preference if storage is unavailable. */ }
    apply();
  }
  function sync(id) { workerId = id || null; apply(); }
  apply();
  return { sync, setMode, mode, KEY };
})();
