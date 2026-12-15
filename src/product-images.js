/* Product media UI only. Never writes Bag, requests, production clocks or MES state. */
window.Sevago = window.Sevago || {};
Sevago.ProductImages = (() => {
  const status = new Map();
  let disposePreview = null;
  function media(b, state) {
    const official = [
      ...(Array.isArray(b.images) ? b.images : []),
      ...(b.image ? [b.image] : []),
    ];
    const hasOfficial = official.some(x => typeof x === "string" ? x.trim() : x?.src || x?.url);
    const demo = hasOfficial ? null : Sevago.Mock.demoMedia?.(b, state);
    const raw = hasOfficial ? official : demo?.images || [];
    const seen = new Set();
    const images = raw.flatMap((entry) => {
      const src = typeof entry === "string" ? entry : entry?.src || entry?.url;
      if (typeof src !== "string" || !src.trim() || seen.has(src)) return [];
      seen.add(src);
      return [
        {
          src,
          alt:
            typeof entry === "object"
              ? entry.alt || b.name || b.item || b.id
              : b.name || b.item || b.id,
        },
      ];
    });
    return { images, demo: Boolean(demo), label: demo?.label || "", credit: demo?.credit || "" };
  }
  const items = (b, state) => media(b, state).images;
  const available = (b, state) =>
    items(b, state).filter((x) => status.get(x.src) !== "error");
  function panel(b, { esc, icon, state, variant = "detail" }) {
    const source = media(b, state);
    const list = available(b, state),
      first = list[0];
    return `<div class="image-slot" data-gallery-variant="${variant === "drawer" ? "drawer" : "detail"}" data-product-media data-media-demo="${source.demo}" data-image-sources="${esc(JSON.stringify(list))}" data-media-state="${first ? (status.get(first.src) === "ready" ? "ready" : "loading") : "empty"}">${first ? `<button type="button" class="product-image" data-action="product-image" aria-label="Phóng to hình sản phẩm ${esc(first.alt)}"><img data-product-photo src="${esc(first.src)}" alt="${esc(first.alt)}" decoding="async" draggable="false">${source.demo && variant !== "drawer" ? '<span class="product-photo-label">Ảnh mẫu Demo</span>' : ""}<span class="product-zoom" aria-hidden="true">${icon("maximize")}</span></button>` : ""}<div class="product-image is-empty" role="img" aria-label="Chưa có hình ảnh">${icon("package")}<small data-image-message>${first ? "Đang tải hình ảnh" : "Chưa có hình ảnh"}</small></div></div>`;
  }
  function info(b, c) {
    const source = media(b, c.state);
    return `<div class="bag-info-media">${panel(b, { ...c, variant: "drawer" })}<div class="bag-info-media-caption"><strong>${c.esc(b.name || b.item || b.id)}</strong>${b.name && b.item ? `<span>${c.esc(b.item)}</span>` : ""}${source.demo ? `<span>Ảnh mẫu Demo</span><small>${c.esc(source.label)} · ${c.esc(source.credit)} · Không phải ảnh kỹ thuật MES.</small>` : ""}</div></div>`;
  }
  function syncPanel(slot, ready) {
    slot.dataset.mediaState = ready ? "ready" : "empty";
    slot
      .closest(".execution-product")
      ?.classList.toggle("has-product-image", ready);
    slot.closest(".product-main")?.classList.toggle("has-valid-image", ready);
    if (!ready)
      slot.querySelector("[data-image-message]").textContent =
        "Chưa có hình ảnh";
  }
  function loaded(img) {
    const slot = img.closest("[data-product-media]");
    if (!slot) return;
    const good = img.naturalWidth > 0 && img.naturalHeight > 0;
    if (!good) return failed(img);
    status.set(img.getAttribute("src"), "ready");
    syncPanel(slot, true);
  }
  function failed(img) {
    const slot = img.closest("[data-product-media]");
    if (!slot) return;
    status.set(img.getAttribute("src"), "error");
    const list = JSON.parse(
      slot.dataset.imageSources,
    );
    const next = list.find((x) => status.get(x.src) !== "error");
    if (next) {
      slot.dataset.mediaState = "loading";
      img.alt = next.alt;
      img.src = next.src;
    } else syncPanel(slot, false);
  }
  // Capture media events; no inline error handlers and no per-render listeners.
  document.addEventListener(
    "load",
    (e) => {
      if (e.target.matches?.("[data-product-photo]")) loaded(e.target);
    },
    true,
  );
  document.addEventListener(
    "error",
    (e) => {
      if (e.target.matches?.("[data-product-photo]")) failed(e.target);
    },
    true,
  );
  function mount(root) {
    for (const img of root.querySelectorAll("[data-product-photo]"))
      if (img.complete) img.naturalWidth ? loaded(img) : failed(img);
  }
  function close() {
    disposePreview?.();
    disposePreview = null;
  }
  function open(b, { dialog, showDialog, esc, btn, icon, state }) {
    const source = media(b, state);
    const list = available(b, state);
    if (!list.length) return;
    showDialog(
      `Hình sản phẩm · ${esc(b.name || b.item || b.id)}${source.demo ? ' · Ảnh mẫu Demo' : ''}`,
      `<div class="image-viewer-stage" aria-label="Chạm hai ngón để phóng to, kéo để xem chi tiết"><img class="image-viewer-photo" alt="" draggable="false"><p class="image-viewer-error" role="status" hidden>Không tải được hình ảnh này. Chọn ảnh khác hoặc đóng.</p></div>`,
      `<div class="image-viewer-gallery"${list.length < 2 ? " hidden" : ""}>${btn("‹", "image-prev", "icon", 'aria-label="Ảnh trước"')}<span class="image-viewer-count" role="status"></span>${btn("›", "image-next", "icon", 'aria-label="Ảnh tiếp theo"')}</div><div class="image-viewer-zoom">${btn("−", "image-zoom-out", "icon", 'aria-label="Thu nhỏ ảnh"')}<output class="image-viewer-percent" aria-live="polite">100%</output>${btn("+", "image-zoom-in", "icon", 'aria-label="Phóng to ảnh"')}${btn("Vừa màn hình", "image-reset")}</div>`,
    );
    dialog.classList.add("image-viewer");
    dialog.dataset.drawer = "product-image";
    const ctrl = new AbortController(),
      signal = ctrl.signal;
    disposePreview = () => ctrl.abort();
    const stage = dialog.querySelector(".image-viewer-stage"),
      img = dialog.querySelector(".image-viewer-photo"),
      error = dialog.querySelector(".image-viewer-error");
    let index = 0,
      scale = 1,
      x = 0,
      y = 0,
      gesture = null;
    const pointers = new Map();
    function draw() {
      const rect = stage.getBoundingClientRect();
      const fit =
        img.naturalWidth && img.naturalHeight
          ? Math.min(
              rect.width / img.naturalWidth,
              rect.height / img.naturalHeight,
            )
          : 0;
      const maxX = Math.max(
          0,
          (img.naturalWidth * fit * scale - rect.width) / 2,
        ),
        maxY = Math.max(0, (img.naturalHeight * fit * scale - rect.height) / 2);
      x = Math.max(-maxX, Math.min(maxX, x));
      y = Math.max(-maxY, Math.min(maxY, y));
      img.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
      stage.dataset.zoomed = String(scale > 1);
      dialog.querySelector(".image-viewer-percent").textContent =
        `${Math.round(scale * 100)}%`;
      dialog.querySelector('[data-action="image-zoom-out"]').disabled =
        scale <= 1 || img.hidden;
      dialog.querySelector('[data-action="image-zoom-in"]').disabled =
        scale >= 5 || img.hidden;
    }
    function reset() {
      scale = 1;
      x = y = 0;
      gesture = null;
      draw();
    }
    function show(i) {
      index = (i + list.length) % list.length;
      img.hidden = true;
      error.hidden = true;
      reset();
      img.alt = list[index].alt;
      img.src = list[index].src;
      dialog.querySelector(".image-viewer-count").textContent =
        `Ảnh ${index + 1} / ${list.length}`;
    }
    img.addEventListener(
      "load",
      () => {
        img.hidden = false;
        error.hidden = true;
        status.set(list[index].src, "ready");
        reset();
      },
      { signal },
    );
    img.addEventListener(
      "error",
      () => {
        img.hidden = true;
        error.hidden = false;
        status.set(list[index].src, "error");
        draw();
      },
      { signal },
    );
    dialog.addEventListener(
      "click",
      (e) => {
        const a = e.target.closest("[data-action]")?.dataset.action;
        if (a === "image-prev") show(index - 1);
        if (a === "image-next") show(index + 1);
        if (a === "image-reset") reset();
        if (["image-zoom-in", "image-zoom-out"].includes(a)) {
          scale = Math.max(
            1,
            Math.min(5, scale + (a.endsWith("in") ? 0.5 : -0.5)),
          );
          draw();
        }
      },
      { signal },
    );
    function begin() {
      const p = [...pointers.values()],
        rect = stage.getBoundingClientRect();
      if (p.length >= 2) {
        const cx = (p[0].x + p[1].x) / 2 - rect.left - rect.width / 2,
          cy = (p[0].y + p[1].y) / 2 - rect.top - rect.height / 2;
        gesture = {
          distance: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y),
          scale,
          focalX: (cx - x) / scale,
          focalY: (cy - y) / scale,
        };
      } else
        gesture = p[0] ? { x: p[0].x, y: p[0].y, startX: x, startY: y } : null;
    }
    stage.addEventListener(
      "pointerdown",
      (e) => {
        if (img.hidden || (e.pointerType === "mouse" && e.button !== 0)) return;
        e.preventDefault();
        if (e.isTrusted) stage.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        begin();
      },
      { signal },
    );
    stage.addEventListener(
      "pointermove",
      (e) => {
        if (!pointers.has(e.pointerId) || !gesture) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const p = [...pointers.values()];
        if (p.length >= 2 && gesture.distance) {
          const rect = stage.getBoundingClientRect();
          scale = Math.max(
            1,
            Math.min(
              5,
              (gesture.scale * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)) /
                gesture.distance,
            ),
          );
          x =
            (p[0].x + p[1].x) / 2 -
            rect.left -
            rect.width / 2 -
            gesture.focalX * scale;
          y =
            (p[0].y + p[1].y) / 2 -
            rect.top -
            rect.height / 2 -
            gesture.focalY * scale;
        } else if (scale > 1 && gesture.startX !== undefined) {
          x = gesture.startX + p[0].x - gesture.x;
          y = gesture.startY + p[0].y - gesture.y;
        }
        draw();
      },
      { signal },
    );
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
      stage.addEventListener(
        name,
        (e) => {
          pointers.delete(e.pointerId);
          begin();
        },
        { signal },
      );
    stage.addEventListener(
      "wheel",
      (e) => {
        if (img.hidden) return;
        e.preventDefault();
        scale = Math.max(
          1,
          Math.min(5, scale * (e.deltaY < 0 ? 1.1 : 1 / 1.1)),
        );
        draw();
      },
      { signal, passive: false },
    );
    stage.addEventListener(
      "dblclick",
      () => {
        scale = scale > 1 ? 1 : 2;
        x = y = 0;
        draw();
      },
      { signal },
    );
    dialog.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "ArrowLeft" && list.length > 1) {
          e.preventDefault();
          show(index - 1);
        }
        if (e.key === "ArrowRight" && list.length > 1) {
          e.preventDefault();
          show(index + 1);
        }
      },
      { signal },
    );
    const resize = new ResizeObserver(draw);
    resize.observe(stage);
    signal.addEventListener("abort", () => resize.disconnect(), { once: true });
    show(0);
  }
  return { items, media, panel, info, mount, open, close };
})();
