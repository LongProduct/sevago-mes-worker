/* Replace these adapters with authenticated MES / hardware implementations. */
Sevago.Services = (() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const transactions = new Map();
  let failNext = false;
  const failKeys = new Set();
  // Demo: MES-side changes that land while a transaction is in flight.
  const changes = new Map();
  const fail = (code, message) => Object.assign(Error(message), { code });
  /* Mock backend session registry. It stands in for the server: every
     transaction is checked against it, never against UI flags alone. It holds
     session metadata only (no password, no token secret). Production keeps
     sessions server-side (e.g. httpOnly cookie) and this file is replaced. */
  const SESSION_KEY = "sevago-mock-mes-sessions" + (Sevago.Core.KEY.endsWith(":layout-full-v1") ? ":layout-full-v1" : "");
  let registry = null;
  function sessions() {
    if (registry) return registry;
    try {
      registry = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch {}
    registry = registry || { auth: {}, worker: {} };
    return registry;
  }
  function persistSessions() {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessions()));
    } catch {}
  }
  const newId = (prefix) =>
    prefix +
    "-" +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8).toUpperCase();
  const deviceOf = (state) => Sevago.Core.station(state);
  // Backend check for every business call: Authentication Session valid and
  // bound to this device; Worker Session valid, bound to that Authentication
  // Session and to the worker the client claims (no identity spoofing).
  function verify(state, { worker = true } = {}) {
    const a = state.authSession,
      rec = a?.id && sessions().auth[a.id];
    if (!rec || rec.endedAt)
      throw fail("auth-required", "Phiên hệ thống không hợp lệ.");
    if (Date.now() >= rec.expiresAt)
      throw fail("auth-expired", "Phiên hệ thống đã hết hạn.");
    if (rec.deviceId !== deviceOf(state).deviceId)
      throw fail("device", "Thiết bị không thuộc phiên hệ thống.");
    if (!worker) return { auth: rec };
    const w = state.auth?.sessionId && sessions().worker[state.auth.sessionId];
    if (
      !w ||
      w.endedAt ||
      w.authSessionId !== a.id ||
      w.workerId !== state.auth.workerId
    )
      throw fail("worker-session", "Phiên nhân viên không hợp lệ.");
    return { auth: rec, worker: w };
  }
  class MockMesApi {
    async transact(key, state) {
      if (transactions.has(key)) return transactions.get(key);
      const promise = (async () => {
        await sleep(180);
        verify(state);
        for (const [k, change] of changes)
          if (key.includes(k)) {
            changes.delete(k);
            change(state);
          }
        if (
          state.devices.mes !== "connected" ||
          state.devices.network !== "connected" ||
          !state.online
        )
          throw Error(
            "Không thể kết nối MES mô phỏng. Giao dịch chưa được lưu.",
          );
        const match = [...failKeys].find((k) => key.includes(k));
        if (match) {
          failKeys.delete(match);
          throw Error("MES từ chối (mô phỏng). Dữ liệu cũ được giữ nguyên.");
        }
        if (failNext) {
          failNext = false;
          throw Error(
            "MES mô phỏng từ chối giao dịch. Dữ liệu cũ được giữ nguyên.",
          );
        }
        return { ok: true, demo: true, id: key };
      })();
      transactions.set(key, promise);
      try {
        return await promise;
      } catch (e) {
        transactions.delete(key);
        throw e;
      }
    }
    failNext() {
      failNext = true;
    }
    // Demo: make the next transaction whose key contains `match` fail once.
    failOnce(match) {
      failKeys.add(String(match));
    }
    // Demo: apply `change(state)` (e.g. MES re-dispatch / data update) while
    // the next transaction whose key contains `match` is in flight.
    changeDuring(match, change) {
      changes.set(String(match), change);
    }
    async list(state) {
      await sleep(180);
      verify(state);
      if (
        state.devices.mes !== "connected" ||
        state.devices.network !== "connected" ||
        !state.online
      )
        throw Error("Không tải được danh sách từ MES mô phỏng.");
      return Sevago.Core.assigned(state);
    }
  }
  class MockAuthAdapter {
    async authenticate(code, password, state) {
      await sleep(160);
      if (
        !state.online ||
        state.devices.mes !== "connected" ||
        state.devices.network !== "connected"
      )
        throw Error("Không kết nối được MES mô phỏng để xác thực.");
      const w = Sevago.Mock.workers.find((w) =>
        [w.id, w.code].includes(code.toUpperCase()),
      );
      if (!w || password !== "123456")
        throw Error("Mã nhân viên hoặc mật khẩu không đúng.");
      if (!w.permissions.includes("execute"))
        throw Error("Công nhân chưa có quyền tại Workcenter B4.");
      return { workerId: w.id, demo: true };
    }
    // V7 · Employee-code login, only on an authorised kiosk device (or demo).
    // The code is compared as a string: leading zeros are significant.
    // Employee-code login on an authorised kiosk. Errors carry a `code` the UI
    // maps to worker-friendly messages; the code is compared as a string.
    /* Layer 01 · Authentication Session: account + password, module
       access, device and Site / Workcenter scope. The password is only
       compared here and never stored, logged or returned. */
    async systemLogin(account, password, state) {
      await sleep(200);
      const dev = deviceOf(state);
      if (
        !state.online ||
        state.devices.mes !== "connected" ||
        state.devices.network !== "connected"
      )
        throw fail("offline", "Mất kết nối MES.");
      const name = String(account ?? "")
        .trim()
        .toLowerCase();
      if (!name || !password)
        throw fail("empty", "Thiếu tài khoản / mật khẩu.");
      const acc = Sevago.Mock.accounts.find((a) => a.account === name);
      if (!acc || acc.password !== String(password))
        throw fail("credentials", "Sai tài khoản hoặc mật khẩu.");
      if (acc.locked) throw fail("account-locked", "Tài khoản bị khóa.");
      if (!acc.modules.includes("MES-EXECUTION"))
        throw fail("module", "Không có quyền Module.");
      if (
        state.settings.kioskAuthorized === false ||
        !acc.scope.devices.includes(dev.deviceId) ||
        !acc.scope.sites.includes(dev.site)
      )
        throw fail("device", "Thiết bị không được cấp quyền.");
      const now = Date.now(),
        minutes = Number(state.settings.authSessionMinutes) || 480;
      const rec = {
        id: newId("AS"),
        account: acc.account,
        name: acc.name,
        deviceId: dev.deviceId,
        scope: JSON.parse(JSON.stringify(acc.scope)),
        startedAt: now,
        expiresAt: now + minutes * 60000,
        endedAt: null,
      };
      // One Authentication Session per device: older ones end.
      for (const r of Object.values(sessions().auth))
        if (r.deviceId === rec.deviceId && !r.endedAt) r.endedAt = now;
      sessions().auth[rec.id] = rec;
      persistSessions();
      const { id, name: display, scope, startedAt, expiresAt, deviceId } = rec;
      return {
        id,
        account: acc.account,
        name: display,
        deviceId,
        scope,
        startedAt,
        expiresAt,
        station: acc.station || null,
        demo: true,
      };
    }
    // Ends the Authentication Session and every Worker Session under it.
    systemLogout(state) {
      const now = Date.now(),
        id = state.authSession?.id;
      if (id && sessions().auth[id]) sessions().auth[id].endedAt = now;
      for (const w of Object.values(sessions().worker))
        if (w.authSessionId === id && !w.endedAt) w.endedAt = now;
      persistSessions();
    }
    endWorkerSession(state) {
      const w =
        state.auth?.sessionId && sessions().worker[state.auth.sessionId];
      if (w && !w.endedAt) {
        w.endedAt = Date.now();
        persistSessions();
      }
    }
    // Client-side check used by the route guard (the backend check runs on
    // every transaction regardless).
    status(state) {
      try {
        verify(state, { worker: false });
        try {
          verify(state);
          return { auth: true, worker: true };
        } catch {
          return { auth: true, worker: false };
        }
      } catch (e) {
        return { auth: false, worker: false, reason: e.code };
      }
    }
    // Demo tool: make the current Authentication Session expire now.
    expire(state) {
      const rec =
        state.authSession?.id && sessions().auth[state.authSession.id];
      if (rec) {
        rec.expiresAt = Date.now() - 1;
        persistSessions();
      }
    }
    verify(state, opts) {
      return verify(state, opts);
    }
    /* Layer 02 · Worker Session: employee code on an authorised kiosk, inside
       the Authentication Session scope. Creates the session on the backend. */
    async loginByCode(code, state, { create = true } = {}) {
      await sleep(160);
      if (create) verify(state, { worker: false });
      const dev = Sevago.Core.station(state),
        wc = dev.wc,
        seat = dev.seat;
      if (state.settings.kioskAuthorized === false)
        throw fail("kiosk", "Thiết bị chưa được cấp quyền Kiosk.");
      if (!wc || (!seat && dev.seatRequired))
        throw fail("station", "Trạm làm việc chưa được cấu hình.");
      if (
        !state.online ||
        state.devices.mes !== "connected" ||
        state.devices.network !== "connected"
      )
        throw fail("offline", "Mất kết nối MES.");
      const raw = String(code ?? "").trim();
      if (!raw) throw fail("empty", "Chưa nhập mã nhân viên.");
      const w = Sevago.Mock.workers.find(
        (w) => w.id === raw || w.code === raw.toUpperCase(),
      );
      if (!w) throw fail("not-found", "Mã nhân viên không tồn tại.");
      if (w.active === false)
        throw fail("inactive", "Nhân viên đã ngừng hoạt động.");
      if (
        !w.permissions.includes("execute") ||
        !Sevago.Core.workerWcs(w).includes(wc)
      )
        throw fail(
          "station-permission",
          `Công nhân chưa có quyền tại Workcenter ${wc}.`,
        );
      // Station account: only workers whose own Work Center is this station.
      if (state.authSession?.station && w.wc !== state.authSession.station)
        throw fail(
          "station-permission",
          `Công nhân không thuộc trạm ${wc}.`,
        );
      if (seat && w.seats && !w.seats.includes(seat))
        throw fail(
          "station-permission",
          `Công nhân chưa được phân công Seat ${seat}.`,
        );
      const scope = state.authSession?.scope;
      if (scope && !scope.wcs.includes(wc))
        throw fail("scope", "Ngoài phạm vi Authentication Session.");
      if (!create)
        return { workerId: w.id, demo: true, method: "employee-code" };
      const now = Date.now(),
        deviceId = deviceOf(state).deviceId;
      // One worker operates the screen at a time: end the previous session.
      for (const r of Object.values(sessions().worker))
        if (r.deviceId === deviceId && !r.endedAt) r.endedAt = now;
      const rec = {
        id: newId("WS"),
        authSessionId: state.authSession.id,
        workerId: w.id,
        deviceId,
        wc,
        seat,
        shiftId: state.shiftId || null,
        startedAt: now,
        endedAt: null,
      };
      sessions().worker[rec.id] = rec;
      persistSessions();
      return {
        workerId: w.id,
        sessionId: rec.id,
        demo: true,
        method: "employee-code",
      };
    }
    async card(code, state) {
      const w = Sevago.Mock.workers.find((w) =>
        [w.id, w.code, "CARD-" + w.code].includes(code.toUpperCase()),
      );
      if (!w) throw Error("Thẻ nhân viên không hợp lệ trong bộ dữ liệu mẫu.");
      return this.authenticate(w.code, "123456", state);
    }
  }
  class MockScaleAdapter {
    async read(state, value) {
      if (state.devices.scale !== "connected")
        throw Error("Cân mô phỏng mất kết nối.");
      await sleep(500);
      if (state.devices.scale !== "connected")
        throw Error("Mất kết nối cân trong lúc đọc.");
      return {
        value,
        // Demo scale reports in the project weight unit (Lượng).
        unit: Sevago.Format.WEIGHT_UNIT,
        stable: true,
        source: "mock-scale",
        at: Date.now(),
        demo: true,
      };
    }
    async tare(state) {
      if (state.devices.scale !== "connected")
        throw Error("Chưa kết nối cân mô phỏng.");
      return { zero: 0, demo: true };
    }
  }
  class HidScannerAdapter {
    constructor(onScan) {
      this.onScan = onScan;
      this.buffer = "";
      this.at = 0;
      this.lastCode = "";
      this.lastAt = 0;
      this.inputBurst = null;
      this.listener = (e) => {
        const t = e.target;
        if (t.closest?.("#virtual-keyboard")) return;
        if (t.matches?.("input,textarea,[contenteditable=true]")) {
          // The search box classifies its own bursts (search vs scan).
          if (t.id === "bag-search" || t.id === "employee-code") return;
          // Login screens (account / password) are never read as a scan.
          if (t.closest?.(".login-form")) return;
          // V7: a scanner burst typed into another field (a business form) is
          // removed from that field and routed as a scan instead.
          const now = performance.now();
          if (e.key === "Enter") {
            const b = this.inputBurst;
            this.inputBurst = null;
            if (
              b &&
              b.target === t &&
              b.chars.length >= 6 &&
              /^[A-Z0-9-]+$/i.test(b.chars) &&
              (b.last - b.start) / Math.max(1, b.chars.length - 1) < 35
            ) {
              e.preventDefault();
              e.stopImmediatePropagation();
              t.value = b.snapshot;
              t.dispatchEvent(new Event("input", { bubbles: true }));
              this.onScan(b.chars);
            }
            return;
          }
          if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
          const b = this.inputBurst;
          if (!b || b.target !== t || now - b.last > 35)
            this.inputBurst = {
              target: t,
              snapshot: t.value,
              chars: e.key,
              start: now,
              last: now,
            };
          else {
            b.chars += e.key;
            b.last = now;
          }
          return;
        }
        const now = performance.now();
        if (e.key === "Enter") {
          const code = this.buffer;
          this.buffer = "";
          if (code.length >= 6 && /^[A-Z0-9-]+$/i.test(code)) {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (code === this.lastCode && Date.now() - this.lastAt < 1200)
              return;
            this.lastCode = code;
            this.lastAt = Date.now();
            this.onScan(code);
          }
          return;
        }
        if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
        if (now - this.at > 80) this.buffer = "";
        this.buffer += e.key;
        this.at = now;
      };
    }
    connect() {
      document.addEventListener("keydown", this.listener, true);
    }
    disconnect() {
      document.removeEventListener("keydown", this.listener, true);
    }
  }
  class MockQcAssignments {
    constructor() {
      this.listeners = new Set();
      this.sequence = 0;
    }
    subscribe(listener) {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    }
    async assign(state, worker) {
      await sleep(80);
      if (
        !state.online ||
        state.devices.mes !== "connected" ||
        state.devices.network !== "connected"
      )
        throw Error(
          "Không nhận được phân công QC mô phỏng khi MES ngoại tuyến.",
        );
      const b = Sevago.Mock.assignedBag(state, worker, this.sequence++);
      for (const listener of this.listeners) listener(b);
      return b;
    }
  }
  // V6 · MC sends weight data for Bags waiting OUT. Receiving data never confirms OUT.
  class MockMcGateway {
    constructor() {
      this.sequence = 0;
    }
    async receive(state, worker, { bags, mcIndex = 0, receiverId } = {}) {
      await sleep(120);
      if (
        !state.online ||
        state.devices.mes !== "connected" ||
        state.devices.network !== "connected"
      )
        throw Error("Không nhận được dữ liệu cân MC khi MES ngoại tuyến.");
      const mc = Sevago.Mock.mcStaff[mcIndex % Sevago.Mock.mcStaff.length];
      const op = Sevago.Core.operation(state, bags[0]);
      const round = (v) => Number(v.toFixed(op.weightPrecision));
      return {
        id: `MCB-${Date.now().toString(36)}-${++this.sequence}`,
        mcId: mc.id,
        mcName: mc.name,
        sentAt: Date.now(),
        receiverId: receiverId || worker.id,
        unit: op.weightUnit,
        precision: op.weightPrecision,
        source: "mock-mc",
        dataLabel: "Synthetic Demo Data",
        rows: bags.map((b, i) => {
          const input = Sevago.Format.isNil(b.input) ? null : Number(b.input),
            finished = input === null ? null : round(input * 0.97 - i * 0.004),
            out = finished === null ? null : round(finished + 0.12);
          return {
            bagId: b.id,
            operatorId: b.ownerId,
            inWeight: input,
            outWeight: out,
            finishedWeight: finished,
            finishedQty: b.good ?? b.receivedQty ?? b.qty,
            lossWeight: input === null ? null : round(input - out),
          };
        }),
      };
    }
  }
  return {
    mc: new MockMcGateway(),
    api: new MockMesApi(),
    qc: new MockQcAssignments(),
    auth: new MockAuthAdapter(),
    scale: new MockScaleAdapter(),
    HidScannerAdapter,
  };
})();
