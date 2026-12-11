/* V7 · Scan-first workflow.
   A Bag that is assigned (not yet received) or received but not started may only
   be worked on after its physical barcode is verified. Typing / searching a code
   is never proof of a physical Bag; a manual fallback needs permission + reason
   and is audited. Verifications live for the current login session only. */
window.Sevago = window.Sevago || {};
Sevago.Scan = (() => {
  // States where opening the Bag requires a physical scan first.
  const needsScan = (b) =>
    ["in", "ready"].includes(b?.state) ||
    (b?.state === "pending" && !b.receivedAt);
  const verified = (s, id) => Boolean(s.scanVerifications?.[id]);
  const requires = (s, b) => needsScan(b) && !verified(s, b.id);
  // Validate a scanned / entered code. purpose: "open" | "receive".
  function validate(s, raw, { expectedId = null, purpose = "open" } = {}) {
    const Core = Sevago.Core,
      code = String(raw || "").trim();
    const fail = (kind, error) => ({ ok: false, kind, error, code });
    if (!s.auth?.authenticated || s.auth.locked)
      return fail(
        "session",
        "Phiên đăng nhập không hợp lệ. Đăng nhập lại trước khi quét.",
      );
    if (!/^[A-Z0-9-]{6,}$/i.test(code))
      return fail("format", `Mã "${code}" không đúng định dạng Barcode Bag.`);
    const b = s.bags.find((x) => x.id === code);
    if (!b)
      return fail("not-found", `Không tìm thấy Bag ${code} trong hệ thống.`);
    if (expectedId && code !== expectedId)
      return fail(
        "mismatch",
        `Mã không khớp: đang chọn Bag ${expectedId} nhưng quét Bag ${code}. Quét lại đúng Bag.`,
      );
    // MES revoked the assignment (re-dispatched): never act on the scan.
    if (b.assignmentRevoked)
      return fail(
        "revoked",
        `Bag ${code} đã bị thu hồi điều phối. Liên hệ quản lý ca.`,
      );
    const me = Core.worker(s);
    if (b.ownerId !== me.id)
      return fail(
        "other-worker",
        `Bag ${code} được phân công cho công nhân khác.`,
      );
    if (b.wc !== me.wc)
      return fail(
        "wrong-wc",
        `Bag ${code} thuộc công đoạn ${b.wc}, không phải ${me.wc}.`,
      );
    if (!b.valid)
      return fail("invalid", b.invalidReason || `Bag ${code} chưa hợp lệ.`);
    if (b.activeWorkerId && b.activeWorkerId !== me.id)
      return fail("busy", `Bag ${code} đang được công nhân khác thực thi.`);
    if (purpose === "receive" && Core.bagGroup(b) !== "in")
      return fail(
        "state",
        `Bag ${code} không ở trạng thái chờ nhận (${b.state.toUpperCase()}).`,
      );
    if (purpose === "receive") {
      try {
        Core.assertReceive(s, b);
      } catch (e) {
        return fail("receive", e.message);
      }
    }
    return { ok: true, bag: b, code };
  }
  function mark(s, b, method, extra = {}) {
    s.scanVerifications = s.scanVerifications || {};
    s.scanVerifications[b.id] = {
      at: Date.now(),
      method,
      workerId: Sevago.Core.worker(s).id,
      ...extra,
    };
  }
  function audit(s, type, detail = {}) {
    s.auditLog = s.auditLog || [];
    const d = Sevago.Core.station(s);
    // Who did what, under which sessions, where. Never credentials.
    s.auditLog.push({
      at: Date.now(),
      type,
      workerId: s.auth?.workerId || null,
      workerSessionId: s.auth?.sessionId || null,
      authAccount: s.authSession?.account || null,
      authSessionId: s.authSession?.id || null,
      shiftId: s.shiftId || null,
      device: {
        id: d.deviceId || null,
        site: d.site,
        line: d.line,
        wc: d.wc,
        seat: d.seat,
        machine: s.settings.model === "HUMAN_MACHINE" ? d.machine : null,
      },
      ...detail,
    });
    if (s.auditLog.length > 500) s.auditLog.splice(0, s.auditLog.length - 500);
  }
  return { needsScan, verified, requires, validate, mark, audit };
})();
