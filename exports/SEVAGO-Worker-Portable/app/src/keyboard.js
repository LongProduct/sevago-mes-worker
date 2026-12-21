/* Shared touch keyboard: drafts remain in their inputs; passwords never enter persisted state. */
Sevago.Keyboard = (() => {
  const root = document.createElement("section");
  root.id = "virtual-keyboard";
  root.hidden = true;
  root.setAttribute("aria-label", "Bàn phím ảo");
  document.body.append(root);
  let target = null,
    original = "",
    draft = "",
    accent = false,
    symbols = false,
    shift = true,
    replace = false,
    writing = false,
    pad = null; // Floating Numeric Keypad config while a numeric field is active

  const escape = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const eligible = (el) =>
    el?.matches(
      "input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea",
    ) &&
    !el.readOnly &&
    !el.disabled &&
    // Screens with their own integrated keypad opt out of the popup keyboard.
    el.dataset.keyboard !== "off";
  const numeric = () =>
    target?.type === "number" ||
    ["integer", "decimal"].includes(target?.dataset.keyboard);
  // "digits": numeric keypad layout but the value stays a string, so codes
  // such as employee ID 06312 keep their leading zeros (no number parsing).
  const digits = () => target?.dataset.keyboard === "digits";
  function height() {
    if (pad && !root.hidden) {
      // Floating keypad: no reserved height, no layout shift, modal stays put.
      document.documentElement.style.setProperty("--keyboard-height", "0px");
      document.body.classList.remove("keyboard-open");
      place();
      return;
    }
    document.documentElement.style.setProperty(
      "--keyboard-height",
      root.hidden ? "0px" : root.offsetHeight + "px",
    );
    document.body.classList.toggle("keyboard-open", !root.hidden);
    // Screens that position their own form (Authentication login) listen to
    // this event instead of being scrolled.
    document.dispatchEvent(
      new CustomEvent("keyboard:layout", {
        detail: { open: !root.hidden, height: root.offsetHeight },
      }),
    );
    if (target?.closest(".auth-screen")) return;
    setTimeout(
      () => target?.scrollIntoView({ block: "nearest", behavior: "instant" }),
      30,
    );
  }
  let closing = null;
  function hide() {
    clearTimeout(closing);
    closing = null;
    root.classList.remove("is-closing");
    root.hidden = true;
    document.body.append(root);
    height();
  }
  function close() {
    const wasOpen = !root.hidden,
      // Slide-down only on the Authentication screen (other forms unchanged).
      animate =
        wasOpen &&
        !closing &&
        document.querySelector(".auth-screen") &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches;
    target = null;
    pad = null;
    root.classList.remove("numeric-pad");
    if (!animate) return hide();
    root.classList.add("is-closing");
    document.dispatchEvent(
      new CustomEvent("keyboard:layout", {
        detail: { open: false, height: 0 },
      }),
    );
    closing = setTimeout(hide, 160);
  }
  function open(el, cfg = {}) {
    if (!eligible(el)) return;
    if (target !== el) {
      target = el;
      original = el.value;
      draft = el.value;
      replace = numeric();
      const { forceNumeric, ...config } = cfg;
      pad =
        numeric() || digits() || forceNumeric ? padConfig(el, config) : null;
      if (pad) replace = true; // first key replaces the current value
      accent = false;
      symbols = false;
      shift = el.dataset.keyboard === "code";
      // Account / password start in lower case (Shift for upper case).
      if (["account", "password"].includes(el.dataset.keyboard)) shift = false;
    }
    el.inputMode = "none";
    if (closing) {
      // Re-opened during the slide-down: keep the keyboard, no flicker.
      clearTimeout(closing);
      closing = null;
      root.classList.remove("is-closing");
    }
    const host = el.closest("dialog") || document.body;
    host.append(root);
    root.hidden = false;
    root.classList.toggle("numeric-pad", !!pad);
    if (!pad) {
      // The floating keypad leaves its position behind: the text keyboard is
      // docked, full width.
      root.style.left = root.style.top = "";
      root.classList.remove("is-overlay");
    }
    draw();
  }
  function set(value) {
    if (!target) return;
    draft = value;
    writing = true;
    target.value =
      numeric() && value.endsWith(".") ? value.slice(0, -1) : value;
    target.dispatchEvent(new Event("input", { bubbles: true }));
    writing = false;
    preview();
  }
  function preview() {
    const out = root.querySelector(".keyboard-value");
    if (out && target)
      out.textContent =
        // Passwords are never shown in the preview (even with Show Password).
        (target.type === "password" || target.dataset.keyboard === "password"
          ? "•".repeat(draft.length)
          : draft) || "Chưa nhập";
  }
  function draw() {
    if (!target) return;
    if (pad) return drawPad();
    // Numeric fields use the Floating Numeric Keypad (drawPad); this is the
    // QWERTY / Vietnamese / symbols / code keyboard only.
    const num = false,
      code = target.dataset.keyboard === "code",
      pass =
        target.type === "password" || target.dataset.keyboard === "password",
      account = target.dataset.keyboard === "account";
    const label =
      document.querySelector(`label[for="${target.id}"]`)?.textContent ||
      target.getAttribute("aria-label") ||
      "Nhập dữ liệu";
    const keys = symbols
      ? Array.from("!@#$%^&*()[]{}<>:;\"'=+\\|~€₫.,?/_-")
      : accent
        ? Array.from(
            "àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđĐ.,?!",
          )
        : "1234567890 QWERTYUIOP ASDFGHJKL ZXCVBNM.-_"
            .replaceAll(" ", "")
            .split("");
    const keyButton = (k) =>
      `<button type="button" data-key="${escape(k)}">${escape(!shift && k.length === 1 ? k.toLowerCase() : k)}</button>`;
    const keyHTML =
      !num && !accent && !symbols
        ? ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM.-_"]
            .map(
              (row) =>
                `<div class="keyboard-row">${Array.from(row).map(keyButton).join("")}</div>`,
            )
            .join("")
        : keys
            .filter(
              (k) =>
                k !== "." ||
                (target.step !== "1" &&
                  !["integer", "digits"].includes(target.dataset.keyboard)),
            )
            .map(keyButton)
            .join("");
    root.innerHTML = `<div class="keyboard-top"><strong>${escape(label)} ${escape(target.dataset.unit || "")}</strong><output class="keyboard-value" aria-live="polite"></output><button type="button" data-key="cancel">Hủy nhập</button><button type="button" data-key="hide">Ẩn ⌄</button></div><div class="keyboard-layout ${num ? "numeric" : accent || symbols ? "accent" : "alpha"}"><div class="keyboard-keys">${keyHTML}</div><div class="keyboard-tools">${!num ? `<button type="button" data-key="shift">${shift ? "ABC" : "abc"}</button>${!code && !pass && !account ? `<button type="button" data-key="accent">${accent ? "ABC" : "Tiếng Việt"}</button>` : ""}${!code ? `<button type="button" data-key="space">Dấu cách</button>` : ""}${target.tagName === "TEXTAREA" ? '<button type="button" data-key="enter">Xuống dòng ↵</button>' : target.dataset.enter ? '<button type="button" data-key="enter">Enter ↵</button>' : ""}${!code ? '<button type="button" data-key="symbols">Ký hiệu</button>' : ""}<button type="button" data-key="back">⌫ Xóa</button>` : ""}<button type="button" data-key="clear">Xóa tất cả</button><button type="button" class="primary" data-key="ok">Xác nhận</button></div></div><p class="keyboard-error" role="alert"></p>`;
    preview();
    height();
  }
  /* ---------------- Floating Numeric Keypad (business forms) ----------------
     One shared component for every numeric business field (quantities and
     weights). The login employee-code keypad (Sevago.Keypad) and the QWERTY /
     alphanumeric keyboards are separate and unchanged.
       | 7 | 8  | 9 | ⌫        |
       | 4 | 5  | 6 | Xóa      |
       | 1 | 2  | 3 | Xác nhận |  (row span 2)
       | 0 | 00 | . |          |
     Config (per call or from the input's attributes):
       inputMode  "integer" | "decimal"   data-keyboard / step
       precision  decimals (decimal mode) data-precision (default 4)
       min / max                          min / max attributes
       unit                               data-unit
       allowZero                          data-allow-zero="false" to forbid 0
       initialValue, onConfirm(value), onCancel()
     Business rules (limits, units) stay in the form configuration; the
     component only applies what it is given. Values are typed straight into the
     input (no second preview field). Confirming never submits the form. */
  function padConfig(el, cfg = {}) {
    // Integer unless the field is declared decimal (weights) or has a
    // fractional step; codes ("digits") are always integer strings.
    const integer =
      digits() ||
      el.dataset.keyboard === "integer" ||
      (el.dataset.keyboard !== "decimal" &&
        (el.step === "" || el.step === "1"));
    const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
    const c = {
      inputMode: integer ? "integer" : "decimal",
      precision: integer ? 0 : +(el.dataset.precision || 4),
      min: num(el.min),
      max: num(el.max),
      unit: el.dataset.unit || "",
      allowZero: el.dataset.allowZero !== "false",
      keepString: digits(), // codes keep leading zeros, no number formatting
      onConfirm: null,
      onCancel: null,
      ...cfg,
    };
    if (c.inputMode === "integer") c.precision = 0;
    if (cfg.initialValue != null) {
      el.value = String(cfg.initialValue);
      original = draft = el.value;
    }
    return c;
  }
  const padIcon =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H8l-6 7 6 7h13V5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m11 9 6 6m0-6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  function drawPad() {
    const label =
      document.querySelector(`label[for="${target.id}"]`)?.textContent ||
      target.getAttribute("aria-label") ||
      "Nhập số";
    const dec = pad.inputMode === "decimal";
    const k = (key, text = key, extra = "") =>
      `<button type="button" data-key="${key}" ${extra}>${text}</button>`;
    root.innerHTML = `<div class="np-head"><strong>${escape(label.replace(/\s*\*\s*$/, ""))}${pad.unit ? ` <small>${escape(pad.unit)}</small>` : ""}</strong><button type="button" class="np-cancel" data-key="cancel" aria-label="Hủy nhập, khôi phục giá trị cũ">Hủy</button></div><div class="np-grid" role="group" aria-label="Bàn phím số">${k("7")}${k("8")}${k("9")}${k("back", padIcon, 'class="np-tool" aria-label="Xóa một ký tự"')}${k("4")}${k("5")}${k("6")}${k("clear", "Xóa", 'class="np-tool" aria-label="Xóa tất cả"')}${k("1")}${k("2")}${k("3")}${k("ok", "Xác nhận", 'class="np-ok primary"')}${k("0", "0", dec ? "" : 'class="np-wide"')}${k("00")}${dec ? k(".", ".", 'aria-label="Dấu thập phân"') : ""}</div><p class="keyboard-error np-error" role="alert"></p>`;
    root.dataset.mode = pad.inputMode;
    height();
  }
  // Place the keypad next to the field: right → left → below → above, else a
  // compact overlay inside the viewport. Never covers the field, never moves
  // the modal and never resizes the page.
  function place() {
    if (!pad || !target || root.hidden) return;
    const gap = 8,
      vw = innerWidth,
      vh = innerHeight;
    root.classList.remove("is-overlay");
    root.style.left = "0px";
    root.style.top = "0px";
    let w = root.offsetWidth,
      h = root.offsetHeight;
    const r = target.getBoundingClientRect();
    const clampY = (y) => Math.max(gap, Math.min(y, vh - h - gap));
    const clampX = (x) => Math.max(gap, Math.min(x, vw - w - gap));
    let x, y, side;
    if (r.right + gap + w <= vw - gap) {
      [x, y, side] = [r.right + gap, clampY(r.top - 12), "right"];
    } else if (r.left - gap - w >= gap) {
      [x, y, side] = [r.left - gap - w, clampY(r.top - 12), "left"];
    } else if (r.bottom + gap + h <= vh - gap) {
      [x, y, side] = [clampX(r.right - w), r.bottom + gap, "below"];
    } else if (r.top - gap - h >= gap) {
      [x, y, side] = [clampX(r.right - w), r.top - gap - h, "above"];
    } else {
      // Compact overlay: smaller keys, on the side of the viewport away from the field.
      root.classList.add("is-overlay");
      w = root.offsetWidth;
      h = root.offsetHeight;
      const roomRight = vw - r.right,
        roomLeft = r.left;
      x = roomRight >= roomLeft ? vw - w - gap : gap;
      y = r.top + r.height / 2 < vh / 2 ? vh - h - gap : gap;
      side = "overlay";
    }
    root.dataset.side = side;
    root.style.left = x + "px";
    root.style.top = y + "px";
    // Correct for a transformed ancestor (e.g. an animating drawer).
    const got = root.getBoundingClientRect();
    if (Math.abs(got.left - x) > 0.5 || Math.abs(got.top - y) > 0.5) {
      root.style.left = x - (got.left - x) + "px";
      root.style.top = y - (got.top - y) + "px";
    }
  }
  const padError = (text = "") => {
    const e = root.querySelector(".np-error");
    if (e) e.textContent = text;
  };
  const fmtNum = (n, p = 0) =>
    Number(n).toLocaleString("en-US", {
      minimumFractionDigits: p,
      maximumFractionDigits: p,
    });
  // Applies one key to the draft; returns the new string or null when refused.
  function padNext(value, key) {
    const dec = pad.inputMode === "decimal";
    if (key === ".") {
      if (!dec) return null;
      if (value.includes(".")) {
        padError("Chỉ được một dấu thập phân.");
        return null;
      }
      return (value || "0") + ".";
    }
    if (!/^\d+$/.test(key)) return null;
    if (key === "00" && (value === "" || value === "0")) return value || "0";
    let next = value + key;
    if (!pad.keepString && /^0\d/.test(next))
      next = next.replace(/^0+(?=\d)/, "");
    const frac = next.split(".")[1];
    if (frac && frac.length > pad.precision) {
      padError(`Tối đa ${pad.precision} chữ số thập phân.`);
      return null;
    }
    if (target.maxLength > 0 && next.length > target.maxLength) return null;
    return next;
  }
  function padValidate(raw) {
    if (raw === "") return target.required ? "Nhập giá trị." : null;
    if (pad.keepString) return /^\d+$/.test(raw) ? null : "Chỉ nhập chữ số.";
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return "Giá trị không hợp lệ.";
    if (pad.inputMode === "integer" && !Number.isInteger(n))
      return "Chỉ nhập số nguyên.";
    if (!pad.allowZero && n === 0) return "Giá trị phải lớn hơn 0.";
    const u = pad.unit ? " " + pad.unit : "";
    const show = (v) => fmtNum(v, pad.precision);
    if (pad.min != null && n < pad.min)
      return `Tối thiểu ${show(pad.min)}${u}.`;
    if (pad.max != null && n > pad.max) return `Tối đa ${show(pad.max)}${u}.`;
    return null;
  }
  function padConfirm() {
    const el = target,
      cfg = pad,
      raw = draft.endsWith(".") ? draft.slice(0, -1) : draft;
    const err = padValidate(raw);
    if (err) {
      padError(err);
      return false;
    }
    if (raw !== "" && cfg.inputMode === "decimal")
      set(Number(raw).toFixed(cfg.precision)); // 12.5 → 12.5000
    else set(raw);
    const value = el.value;
    close();
    el.dispatchEvent(new Event("change", { bubbles: true }));
    cfg.onConfirm?.(value);
    return true;
  }
  function padCancel() {
    const cfg = pad;
    set(original);
    close();
    cfg?.onCancel?.();
  }
  function padKey(k) {
    padError();
    if (k === "ok") return padConfirm();
    if (k === "cancel" || k === "hide") return padCancel();
    if (k === "clear") {
      replace = false;
      return set("");
    }
    if (k === "back" || k === "⌫") {
      replace = false;
      return set(draft.slice(0, -1));
    }
    const next = padNext(replace ? "" : draft, k);
    replace = false;
    if (next != null) set(next);
  }
  // Physical keyboard while the numeric keypad is open: same rules as the keys.
  document.addEventListener(
    "keydown",
    (e) => {
      if (!pad || e.target !== target || e.ctrlKey || e.metaKey || e.altKey)
        return;
      const map = {
        Enter: "ok",
        Escape: "cancel",
        Backspace: "back",
        Delete: "clear",
        ",": ".",
      };
      const k = map[e.key] || (/^[0-9.]$/.test(e.key) ? e.key : null);
      if (k) {
        e.preventDefault();
        e.stopPropagation();
        padKey(k);
      } else if (e.key.length === 1) e.preventDefault();
    },
    true,
  );
  // Tap outside the keypad and the field: keep the typed value, close.
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!pad || root.hidden || root.contains(e.target)) return;
      if (e.target === target || eligible(e.target)) return;
      close();
    },
    true,
  );
  // Another viewport while typing (fullscreen on / off): the field stays in view.
  addEventListener("resize", () => {
    if (target && !root.hidden && !target.closest(".auth-screen"))
      target.scrollIntoView({ block: "nearest", behavior: "instant" });
    place();
  });
  // Drawers / modals that animate in: re-anchor once they settle.
  document.addEventListener(
    "animationend",
    (e) => e.target !== root && place(),
  );
  document.addEventListener(
    "transitionend",
    (e) => e.target !== root && place(),
  );
  document.addEventListener("scroll", () => place(), true);
  root.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) e.preventDefault();
  });
  root.addEventListener("click", (e) => {
    const k = e.target.closest("[data-key]")?.dataset.key;
    if (!k || !target) return;
    if (pad) return padKey(k);
    const el = target;
    if (k === "hide") {
      close();
      return;
    }
    if (k === "cancel") {
      set(original);
      close();
      return;
    }
    if (k === "shift") {
      shift = target.dataset.keyboard === "code" ? true : !shift;
      draw();
      return;
    }
    if (k === "accent") {
      accent = !accent;
      symbols = false;
      draw();
      return;
    }
    if (k === "symbols") {
      symbols = !symbols;
      accent = false;
      draw();
      return;
    }
    if (k === "ok") {
      if (!el.checkValidity()) {
        root.querySelector(".keyboard-error").textContent =
          "Kiểm tra trường bắt buộc, khoảng giá trị và độ chính xác.";
        return;
      }
      if (numeric()) {
        try {
          Sevago.Core.numeric(el.value, {
            integer: el.step === "1" || el.dataset.keyboard === "integer",
            min: el.min ? +el.min : 0,
            max: el.max ? +el.max : Infinity,
            precision: el.dataset.precision ? +el.dataset.precision : 3,
          });
        } catch (err) {
          root.querySelector(".keyboard-error").textContent = err.message;
          return;
        }
      }
      close();
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }
    if (k === "clear") {
      replace = false;
      set("");
      return;
    }
    if (k === "back" || k === "⌫") {
      replace = false;
      set(draft.slice(0, -1));
      return;
    }
    if (k === "enter" && el.tagName !== "TEXTAREA") {
      const next =
        el.dataset.enter === "next" && document.getElementById(el.dataset.next);
      close();
      if (next) next.focus();
      else if (el.dataset.enter === "submit") el.form?.requestSubmit();
      return;
    }
    let char = k === "space" ? " " : k === "enter" ? "\n" : k;
    if (!numeric() && char.length === 1)
      char = shift ? char.toUpperCase() : char.toLowerCase();
    let value = (replace ? "" : draft) + char;
    replace = false;
    if (numeric() && !/^\d*\.?\d*$/.test(value)) return;
    if (numeric() && char === "." && value === ".") value = "0.";
    if (el.maxLength > 0 && value.length > el.maxLength) return;
    set(value);
  });
  document.addEventListener("input", (e) => {
    if (e.target === target && !writing) {
      draft = target.value;
      if (pad) padError();
      replace = false;
      preview();
    }
  });
  document.addEventListener("focusin", (e) => {
    if (eligible(e.target)) open(e.target);
  });
  document.addEventListener("click", (e) => {
    if (eligible(e.target)) open(e.target);
  });
  new ResizeObserver(height).observe(root);
  // Shared API: Sevago.NumericPad.open(input, { inputMode, precision, min,
  // max, unit, allowZero, initialValue, onConfirm, onCancel }).
  Sevago.NumericPad = {
    open: (el, cfg = {}) => {
      if (target === el) close();
      open(el, { ...cfg, forceNumeric: true });
    },
    close,
    get active() {
      return pad ? target : null;
    },
  };
  return {
    open,
    close,
    get active() {
      return target;
    },
  };
})();
