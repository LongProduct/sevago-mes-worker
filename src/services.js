/* Replace these adapters with authenticated MES / hardware implementations. */
Sevago.Services = (() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const transactions = new Map();
  let failNext = false;
  const failKeys = new Set();
  class MockMesApi {
    async transact(key, state) {
      if (transactions.has(key)) return transactions.get(key);
      const promise = (async () => {
        await sleep(180);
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
    async list(state) {
      await sleep(180);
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
    async loginByCode(code, state) {
      const fail = (c, m) => Object.assign(Error(m), { code: c });
      await sleep(160);
      const dev = { ...Sevago.Mock.device, ...(state.settings.device || {}) },
        wc = state.settings.deviceWc ?? dev.wc,
        seat = state.settings.deviceSeat ?? dev.seat;
      if (state.settings.kioskAuthorized === false)
        throw fail("kiosk", "Thiết bị chưa được cấp quyền Kiosk.");
      if (!wc || !seat)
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
      if (!w.permissions.includes("execute") || w.wc !== wc)
        throw fail(
          "station-permission",
          `Công nhân chưa có quyền tại Workcenter ${wc}.`,
        );
      if (w.seats && !w.seats.includes(seat))
        throw fail(
          "station-permission",
          `Công nhân chưa được phân công Seat ${seat}.`,
        );
      return { workerId: w.id, demo: true, method: "employee-code" };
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
        unit: "g",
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
      const round = (v) => Math.round(v * 1000) / 1000;
      return {
        id: `MCB-${Date.now().toString(36)}-${++this.sequence}`,
        mcId: mc.id,
        mcName: mc.name,
        sentAt: Date.now(),
        receiverId: receiverId || worker.id,
        unit: "g",
        precision: 3,
        source: "mock-mc",
        rows: bags.map((b, i) => {
          const input = Number(b.input || 0),
            finished = round(input * 0.97 - i * 0.004),
            out = round(finished + 0.12);
          return {
            bagId: b.id,
            operatorId: b.ownerId,
            inWeight: input,
            outWeight: out,
            finishedWeight: finished,
            finishedQty: b.good ?? b.receivedQty ?? b.qty,
            lossWeight: round(input - out),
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
