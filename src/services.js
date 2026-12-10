/* Replace these adapters with authenticated MES / hardware implementations. */
Sevago.Services = (() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const transactions = new Map();
  let failNext = false;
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
      this.listener = (e) => {
        const t = e.target;
        if (
          t.closest?.("#virtual-keyboard") ||
          t.matches?.("input,textarea,[contenteditable=true]")
        )
          return;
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
  return {
    api: new MockMesApi(),
    qc: new MockQcAssignments(),
    auth: new MockAuthAdapter(),
    scale: new MockScaleAdapter(),
    HidScannerAdapter,
  };
})();
