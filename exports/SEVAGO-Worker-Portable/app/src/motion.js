/* Motion layer. render() rebuilds the whole screen after every transaction, so
   this module compares the previous screen with the new one and animates only
   what really changed: another screen, another Bag state, another list tab.
   Presentation only: no data, no business rule, nothing waits for an animation. */
window.Sevago = window.Sevago || {};
Sevago.Motion = (() => {
  const EASE = "cubic-bezier(.2,.8,.2,1)";
  // Highlight for a changed row: the --row-flash token (styles.css), resolved for WAAPI.
  const flash = () =>
    getComputedStyle(document.documentElement).getPropertyValue("--row-flash").trim() || "#dbeafe";
  let prev = null,
    seen = null, // Bag states last shown on the list → "what changed while I was away"
    last = null; // running effect, resumed if the screen is redrawn meanwhile
  const enabled = () =>
    document.body.dataset.motion !== "off" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    typeof Element.prototype.animate === "function";
  const play = (el, frames, duration, delay = 0, skip = 0) => {
    if (!el) return;
    const a = el.animate(frames, {
      duration,
      delay,
      easing: EASE,
      fill: "backwards",
    });
    if (skip) a.currentTime = skip;
  };
  const rise = (y) => [
    { opacity: 0, transform: `translateY(${y}px)` },
    { opacity: 1, transform: "none" },
  ];
  const effects = {
    // List: rows come in one after another (only the ones on screen).
    list(root, { changed }, skip) {
      [...root.querySelectorAll(".bag-task")]
        .slice(0, 7)
        .forEach((row, i) => play(row, rise(10), 200, i * 28, skip));
      for (const row of root.querySelectorAll(".bag-task"))
        if (changed.includes(row.dataset.id))
          play(
            row,
            [{ backgroundColor: flash() }, { backgroundColor: flash(), offset: 0.35 }, {}],
            1100,
            160,
            skip,
          );
    },
    // Bag detail: panel content first, then the buttons.
    work(root, _, skip) {
      play(root.querySelector(".execution-surface"), rise(10), 200, 0, skip);
      play(root.querySelector(".execution-action-bar"), [{ opacity: 0 }, { opacity: 1 }], 180, 60, skip);
    },
    page(root, _, skip) {
      play(root.querySelector(".support-body, .support-page, .content > *"), rise(10), 200, 0, skip);
    },
    // Same Bag, new state (MES accepted): panel, finished step, next buttons.
    state(root, _, skip) {
      play(
        root.querySelector(".state-panel"),
        [
          { opacity: 0.2, transform: "scale(.96)" },
          { opacity: 1, transform: "none" },
        ],
        260,
        0,
        skip,
      );
      play(root.querySelector(".time-strip"), [{ opacity: 0 }, { opacity: 1 }], 220, 80, skip);
      const done = [...root.querySelectorAll('.chevron-step[data-state="completed"]')].pop();
      play(
        done?.querySelector(".chevron-number"),
        [
          { transform: "scale(.4)" },
          { transform: "scale(1.22)", offset: 0.6 },
          { transform: "none" },
        ],
        320,
        60,
        skip,
      );
      root
        .querySelectorAll(".execution-action-bar > .btn")
        .forEach((el, i) => play(el, rise(8), 200, 60 + i * 40, skip));
    },
  };
  const length = { list: 1300, work: 260, page: 220, state: 400 };
  // now: { screen, view, bagId, state, filter, loading, states: {bagId: state} }
  function sync(root, now) {
    const was = prev;
    prev = now;
    let kind = null,
      changed = [];
    if (now.screen !== "app") {
      seen = last = null;
      return;
    }
    const entered = !was || was.screen !== "app" || was.view !== now.view;
    if (now.view === "list") {
      if (seen && entered)
        changed = Object.keys(now.states).filter(
          (id) => seen[id] && seen[id] !== now.states[id],
        );
      seen = now.states;
      if (entered || was.filter !== now.filter) kind = "list";
    } else if (entered || (now.view === "work" && was.bagId !== now.bagId))
      kind = now.view === "work" ? "work" : "page";
    else if (now.view === "work" && was.state !== now.state) kind = "state";
    const t = performance.now();
    let skip = 0;
    if (kind) last = { kind, changed, at: t, view: now.view };
    else if (last && last.view === now.view && t - last.at < length[last.kind])
      skip = t - last.at;
    else last = null;
    if (last && enabled()) effects[last.kind](root, last, skip);
  }
  return { sync, enabled };
})();
