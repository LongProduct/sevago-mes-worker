/* One pause session can contain several business tasks; choosing a task never restarts the pause clock. */
window.Sevago = window.Sevago || {};
Sevago.Pause = (() => {
  const catalog = [
    { id: "weigh", label: "Cân Bag", icon: "scale", form: "weigh" },
    { id: "return", label: "Đổi trả", icon: "return", form: "return" },
    { id: "material", label: "Cấp NVL", icon: "package", form: "material" },
    { id: "solder", label: "Cấp Solder", icon: "package", form: "solder" },
    {
      id: "machine-issue",
      label: "Sự cố máy",
      icon: "alert",
      form: "machine-issue",
    },
    { id: "issue", label: "Báo phát sinh", icon: "alert", form: "issue" },
    {
      id: "broken-request",
      label: "Khai báo đổi bể",
      icon: "return",
      form: "issue",
    },
    { id: "mc-weigh", label: "Xác thực cân MC", icon: "scale", form: "weigh" },
    { id: "technical", label: "Chờ kỹ thuật", icon: "book" },
    { id: "break", label: "Nghỉ giữa ca", icon: "clock" },
    { id: "waiting-material", label: "Chờ nguyên liệu", icon: "clock" },
    { id: "waiting-qc", label: "Chờ QC", icon: "clock" },
    { id: "other", label: "Lý do khác", icon: "clipboard" },
  ];
  function options(s, b) {
    const cfg = Sevago.Core.operation(s, b),
      worker = Sevago.Core.worker(s);
    return catalog.filter((o) => {
      if (o.form && !cfg.actions.includes(o.id)) return false;
      if (o.id === "mc-weigh" && !worker.permissions.includes("mcWeigh"))
        return false;
      if (
        o.id === "machine-issue" &&
        (s.settings.model !== "HUMAN_MACHINE" || !cfg.machineId)
      )
        return false;
      return (
        !o.form ||
        worker.permissions.includes(
          ["weigh", "mc-weigh"].includes(o.id) ? "weigh" : "request",
        )
      );
    });
  }
  function option(s, b, id) {
    const o = options(s, b).find((o) => o.id === id);
    if (!o) throw Error("Tác vụ không được phép ở công đoạn / quyền hiện tại.");
    return o;
  }
  function ensure(b, now = Date.now()) {
    if (!b.pauseSession || b.pauseSession.endedAt) {
      if (b.pauseSession) {
        b.pauseSessions = b.pauseSessions || [];
        if (!b.pauseSessions.some((s) => s.id === b.pauseSession.id))
          b.pauseSessions.push(JSON.parse(JSON.stringify(b.pauseSession)));
      }
      b.pauseSession = {
        id: `PS-${b.id}-${b.pauseSince || now}`,
        startedAt: b.pauseSince || now,
        reason: b.reason,
        tasks: [],
        activeTaskId: null,
        endedAt: null,
      };
    }
    return b.pauseSession;
  }
  function task(b) {
    return b.pauseSession?.tasks.find(
      (t) => t.id === b.pauseSession.activeTaskId,
    );
  }
  function choose(s, b, id, note = "", now = Date.now()) {
    Sevago.Core.assertBag(s, b, "execute");
    if (b.state !== "pause")
      throw Error("Chỉ mở nghiệp vụ sau khi PAUSE đã được lưu thành công.");
    const o = option(s, b, id),
      session = ensure(b, now);
    let t = session.tasks.find(
      (t) =>
        t.action === id &&
        ["draft", "submitted", "rejected"].includes(t.status),
    );
    if (!t) {
      t = {
        id: session.id + "-T" + (session.tasks.length + 1),
        action: id,
        label: o.label,
        status: o.form ? "draft" : "completed",
        draft: {},
        createdAt: now,
      };
      session.tasks.push(t);
    }
    session.activeTaskId = t.id;
    b.events.push({
      at: now,
      text: "PAUSE · Chọn " + o.label + (note ? " · " + note : ""),
      pauseSessionId: session.id,
      pauseTaskId: t.id,
    });
    return t;
  }
  function finish(b, result) {
    const t = task(b);
    if (t && t.status === "draft") {
      t.status = "completed";
      t.completedAt = Date.now();
      t.result = result;
      t.draft = {};
    }
  }
  function request(b, r) {
    const t = task(b);
    if (t && t.status === "draft") {
      t.status = "submitted";
      t.requestId = r.id;
      r.pauseSessionId = b.pauseSession.id;
      r.pauseTaskId = t.id;
      t.draft = {};
    }
  }
  function syncRequest(b, r) {
    const t = [b.pauseSession, ...(b.pauseSessions || [])]
      .filter(Boolean)
      .flatMap((s) => s.tasks)
      .find((t) => t.id === r.pauseTaskId);
    if (t) {
      t.status =
        r.status === "done"
          ? "completed"
          : r.status === "rejected"
            ? "rejected"
            : "submitted";
      t.result = r.result || r.status;
    }
  }
  function assertResume(s, b) {
    Sevago.Core.assertBag(s, b, "execute");
    if (b.state !== "pause") throw Error("Bag chưa ở trạng thái PAUSE.");
    const policy = Sevago.Core.operation(s, b).resumeRequirements || {};
    const blocked = s.requests.find(
      (r) =>
        r.bagId === b.id &&
        (r.block ||
          policy.waitForAllRequests === true ||
          policy.requestTypes?.includes(r.type)) &&
        !["done", "cancelled"].includes(r.status),
    );
    if (b.blockingRequest || blocked)
      throw Error("Yêu cầu chặn Bag chưa được xử lý; chưa được tiếp tục.");
  }
  return {
    catalog,
    options,
    option,
    ensure,
    task,
    choose,
    finish,
    request,
    syncRequest,
    assertResume,
  };
})();
