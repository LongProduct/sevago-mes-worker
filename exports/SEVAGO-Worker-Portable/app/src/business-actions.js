/* V6 · Contextual business actions.
   Decides which business actions a Bag exposes from: operation config (actions +
   contextualActions), Bag status / execution state, worker permission and business
   guards. Rules come from configuration (currently demo-config); the UI never
   hardcodes which state shows which action. */
window.Sevago = window.Sevago || {};
Sevago.BusinessActions = (() => {
  const catalog = {
    "broken-request": { label: "Khai báo đổi trả", icon: "gem" },
    "mc-weigh": { label: "Xác thực cân MC", icon: "scale" },
  };
  // Returns { ok, reason } so callers can both filter and explain.
  function check(s, b, id) {
    const Core = Sevago.Core,
      op = Core.operation(s, b),
      worker = Core.worker(s),
      // US-12: who may declare depends on role and operation, not on the Bag's
      // own operation config.
      exchange = id === "broken-request",
      rule = exchange
        ? Sevago.Exchange.rule(s, b)
        : op.contextualActions?.[id];
    if (!b) return { ok: false, reason: "Không tìm thấy Bag." };
    if (!Core.assigned(s).some((x) => x.id === b.id))
      return { ok: false, reason: "Bag ngoài phạm vi công nhân / công đoạn." };
    if (!b.valid)
      return { ok: false, reason: b.invalidReason || "Bag chưa hợp lệ." };
    if (!exchange && !op.actions.includes(id))
      return { ok: false, reason: "Công đoạn không cấu hình nghiệp vụ này." };
    if (!rule)
      return {
        ok: false,
        reason: "Chưa có quy tắc hiển thị cho nghiệp vụ này.",
      };
    if (!rule.states.includes(b.state))
      return { ok: false, reason: "Không áp dụng ở trạng thái Bag hiện tại." };
    if (rule.permission && !worker.permissions.includes(rule.permission))
      return { ok: false, reason: "Công nhân chưa được cấp quyền." };
    return { ok: true, reason: "", source: rule.source || "config" };
  }
  function resolve(s, b) {
    return Object.keys(catalog)
      .map((id) => ({ id, ...catalog[id], ...check(s, b, id) }))
      .filter((a) => a.ok);
  }
  function assert(s, b, id) {
    const r = check(s, b, id);
    if (!r.ok) throw Error(r.reason);
  }
  // Work Center presentation config promotes existing tasks; never grants a
  // permission or changes their allowed states. Supports future task forms too.
  function quick(s, b) {
    if (!b) return [];
    try { Sevago.Core.assertBag(s, b, "execute"); } catch { return []; }
    const options = Sevago.Pause.options(s, b);
    return (Sevago.Core.operation(s, b).executionQuickActions || []).filter((a) => {
      if (!a.states?.includes(b.state) || !options.some(o => o.id === a.task)) return false;
      if (a.task === "broken-request") {
        try { Sevago.Exchange.assertDeclare(s, b, a.type); } catch { return false; }
      }
      return true;
    });
  }
  return { catalog, check, resolve, assert, quick };
})();
