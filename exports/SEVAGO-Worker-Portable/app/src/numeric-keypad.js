/* Integrated numeric keypad (always visible, no popup). Reusable: renders the
   3×4 grid 1–9 · Xóa · 0 · ⌫ for a given input and applies a key to a string
   value. Values stay strings, so leading zeros are never lost. */
window.Sevago = window.Sevago || {};
Sevago.Keypad = (() => {
  const esc = (v) =>
    String(v).replace(
      /[&<>"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
    );
  const backspace =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H8l-6 7 6 7h13V5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m11 9 6 6m0-6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  // target: id of the input the keypad writes to.
  function render(target, { label = "Bàn phím số" } = {}) {
    const keys = [
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "clear",
      "0",
      "back",
    ];
    return `<div class="numpad" role="group" aria-label="${esc(label)}" data-target="${esc(target)}">${keys
      .map((k) =>
        k === "clear"
          ? `<button type="button" class="numpad-key numpad-fn" data-action="keypad" data-kp="clear" aria-label="Xóa toàn bộ mã">Xóa</button>`
          : k === "back"
            ? `<button type="button" class="numpad-key numpad-fn" data-action="keypad" data-kp="back" aria-label="Xóa một ký tự">${backspace}</button>`
            : `<button type="button" class="numpad-key" data-action="keypad" data-kp="${k}">${k}</button>`,
      )
      .join("")}</div>`;
  }
  // Pure value update; maxLength from configuration (no hardcoded code length).
  function apply(value, key, maxLength = Infinity) {
    const v = String(value ?? "");
    if (key === "clear") return "";
    if (key === "back") return v.slice(0, -1);
    if (/^\d$/.test(key)) return v.length >= maxLength ? v : v + key;
    return v;
  }
  // Physical keyboard input: keep only characters allowed by the pattern.
  function sanitize(value, pattern, maxLength = Infinity) {
    const chars = String(value ?? "")
      .split("")
      .filter((c) =>
        new RegExp(pattern.replace(/^\^|\+\$$|\*\$$|\$$/g, "")).test(c),
      );
    return chars.join("").slice(0, maxLength);
  }
  return { render, apply, sanitize };
})();
