/* One pause session can contain several business tasks; choosing a task never restarts the pause clock. */
window.Sevago = window.Sevago || {};
Sevago.Pause = (() => {
  // Normalised view of the configured reasons (read live: config may change).
  const normalise = (r) => ({
    ...r,
    id: r.code,
    label: r.name,
    form: r.actionType === "reason-with-action" ? r.form || r.code : null,
  });
  const catalog = () =>
    (Sevago.Mock.pauseReasons || [])
      .filter((r) => r.active !== false)
      .map(normalise);
  const matches = (list, value) =>
    !list || list === "*" || (Array.isArray(list) && list.includes(value));
  // Reasons for this worker, Workcenter, state and permissions, ordered by the
  // admin configuration (frequent first, then display order) — never by usage.
  function options(s, b) {
    const cfg = Sevago.Core.operation(s, b),
      worker = Sevago.Core.worker(s),
      site = s.settings.site || "XSX",
      unit = s.settings.productionUnit || "Line 01";
    return catalog()
      .filter((o) => {
        if (!matches(o.sites, site) || !matches(o.productionUnits, unit))
          return false;
        if (!matches(o.workcenters, b.wc)) return false;
        if (!o.states.includes(b.state)) return false;
        if (o.permission && !worker.permissions.includes(o.permission))
          return false;
        // Contextual business actions follow their own configured rules.
        if (Sevago.BusinessActions?.catalog[o.form])
          // A rule that allows PAUSE but not ON is still listed while ON: the
          // task then goes through the PAUSE confirmation (needsPause).
          return Sevago.BusinessActions.check(
            s,
            b.state === "on" ? { ...b, state: "pause" } : b,
            o.form,
          ).ok;
        // The operation must enable the linked business form.
        if (o.form && !cfg.actions.includes(o.form)) return false;
        if (
          o.form === "machine-issue" &&
          (!cfg.machineId ||
            (Sevago.Config
              ? !Sevago.Config.machine(s, b).applicable
              : s.settings.model !== "HUMAN_MACHINE"))
        )
          return false;
        return true;
      })
      .sort(
        (a, c) =>
          Number(!!c.frequent) - Number(!!a.frequent) || a.order - c.order,
      );
  }
  function option(s, b, id) {
    const o = options(s, b).find((o) => o.id === id);
    if (!o) throw Error("Tác vụ không được phép ở công đoạn / quyền hiện tại.");
    return o;
  }
  // Does this task have to PAUSE the Bag first when it is ON? Configuration only:
  // `requiresPause`, a mandatory note / evidence (collected by the PAUSE
  // confirmation), or a contextual rule that does not include ON.
  function needsPause(s, b, o) {
    return Boolean(
      o.requiresPause ||
        o.requiredNote ||
        o.requiredEvidence ||
        (Sevago.BusinessActions?.catalog[o.form] &&
          !Sevago.BusinessActions.check(s, b, o.form).ok),
    );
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
  // `preset` is the reason validated before the PAUSE transition (state ON);
  // re-validating after the transition would wrongly reject ON-only reasons.
  function choose(s, b, id, note = "", now = Date.now(), preset = null) {
    Sevago.Core.assertBag(s, b, "execute");
    if (b.state !== "pause")
      throw Error("Chỉ mở nghiệp vụ sau khi PAUSE đã được lưu thành công.");
    const o = preset && preset.id === id ? preset : option(s, b, id),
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
    const needTask = (b.pauseSession?.tasks || []).find((t) => {
      const r = catalog().find((r) => r.id === t.action);
      return (
        r?.resumeCondition === "task-completed" && t.status !== "completed"
      );
    });
    if (needTask)
      throw Error(
        `Hoàn tất "${needTask.label}" trước khi tiếp tục (cấu hình lý do).`,
      );
  }
  return {
    get catalog() {
      return catalog();
    },
    options,
    option,
    needsPause,
    ensure,
    task,
    choose,
    finish,
    request,
    syncRequest,
    assertResume,
  };
})();
