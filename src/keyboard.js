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
    writing = false;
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
    if (!animate) return hide();
    root.classList.add("is-closing");
    document.dispatchEvent(
      new CustomEvent("keyboard:layout", {
        detail: { open: false, height: 0 },
      }),
    );
    closing = setTimeout(hide, 160);
  }
  function open(el) {
    if (!eligible(el)) return;
    if (target !== el) {
      target = el;
      original = el.value;
      draft = el.value;
      replace = numeric();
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
    const num = numeric() || digits(),
      code = target.dataset.keyboard === "code",
      pass =
        target.type === "password" || target.dataset.keyboard === "password",
      account = target.dataset.keyboard === "account";
    const label =
      document.querySelector(`label[for="${target.id}"]`)?.textContent ||
      target.getAttribute("aria-label") ||
      "Nhập dữ liệu";
    const keys = num
      ? "7 8 9 4 5 6 1 2 3 0 . ⌫".split(" ")
      : symbols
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
  root.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) e.preventDefault();
  });
  root.addEventListener("click", (e) => {
    const k = e.target.closest("[data-key]")?.dataset.key;
    if (!k || !target) return;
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
  return {
    open,
    close,
    get active() {
      return target;
    },
  };
})();
