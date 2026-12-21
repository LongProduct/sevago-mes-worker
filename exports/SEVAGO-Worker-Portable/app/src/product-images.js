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
    const demo = hasOfficial ? null : Sevago.DemoLayout?.media(b,state) || Sevago.Mock.demoMedia?.(b, state);
    const raw = hasOfficial ? official : demo?.images || [];
    const seen = new Set();
    const images = raw.flatMap((entry) => {
      const src = typeof entry === "string" ? entry : entry?.src || entry?.url;
      if (typeof src !== "string" || !src.trim() || seen.has(src)) return [];
      seen.add(src);
      return [
        {
          src,
          viewType: typeof entry === "object" && ["3d", "4d"].includes(String(entry.viewType || "").toLowerCase()) ? String(entry.viewType).toLowerCase() : "other",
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
  // Local presentation state only. Untyped media is never relabelled 3D/4D.
  const views = new Map(), viewers = new Map();
  function viewer(b, c) {
    viewers.set(b.id, { b, c });
    const source = media(b, c.state), all = available(b, c.state);
    const ui = views.get(b.id) || { type: !all.some(x => x.viewType === "3d") && all.some(x => x.viewType === "4d") ? "4d" : "3d", index: 0 };
    if (!["3d", "4d"].includes(ui.type)) { ui.type = "3d"; ui.index = 0; }
    views.set(b.id, ui);
    const list = all.filter(x => x.viewType === ui.type);
    ui.index = list.length ? ((ui.index % list.length) + list.length) % list.length : 0;
    const image = list[ui.index];
    ui.scale ??= 1; ui.x ??= 0; ui.y ??= 0;
    const zoomIcon = plus => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6M7 10h6${plus ? 'M10 7v6' : ''}"/></svg>`;
    return `<div class="product-viewer-content inline-viewer" data-viewer-id="${c.esc(b.id)}"><div class="image-slot" data-gallery-variant="three" data-product-media data-current-index="${ui.index}" data-image-sources="${c.esc(JSON.stringify(list))}" data-media-state="${image ? "loading" : "empty"}">${image ? `<div class="product-image inline-gesture-stage" data-media-stage tabindex="0" role="group" aria-label="Hình sản phẩm: vuốt để chuyển ảnh, chạm hai lần để zoom"><img data-product-photo src="${c.esc(image.src)}" alt="${c.esc(image.alt)}" draggable="false"></div>` : ""}<div class="product-image is-empty"><small data-image-message>${image ? "Đang tải hình ảnh" : `Chưa có ảnh ${ui.type.toUpperCase()}`}</small></div><div class="media-segments" role="group" aria-label="Loại hình sản phẩm">${[["3d","Ảnh 3D"],["4d","Ảnh 4D"]].map(([key,label])=>`<button type="button" data-media-action="type" data-value="${key}" aria-pressed="${ui.type===key}">${label}</button>`).join("")}</div><span class="viewer-overlay-counter" role="status">${source.demo ? 'Demo · ' : ''}${list.length ? `${ui.index+1}/${list.length}` : '0 ảnh'}</span><div class="viewer-overlay-tools"><button type="button" data-media-action="zoom-out" aria-label="Thu nhỏ ảnh"${!image || ui.scale<=1 ? ' disabled' : ''}>${zoomIcon(false)}</button><button type="button" data-media-action="zoom-in" aria-label="Phóng to ảnh"${!image ? ' disabled' : ''}>${zoomIcon(true)}</button><button type="button" data-action="product-image" aria-label="Xem ảnh toàn màn hình"${!image ? ' disabled' : ''}>${c.icon("maximize")}</button></div></div></div>`;
  }
  function inlineUi(root) { return views.get(root.dataset.viewerId); }
  function drawInline(root) {
    const ui=inlineUi(root), stage=root.querySelector('[data-media-stage]'), img=stage?.querySelector('img');
    if(!ui || !img) return;
    const fit=img.naturalWidth ? Math.min((stage.clientWidth-16)/img.naturalWidth,(stage.clientHeight-16)/img.naturalHeight) : 0;
    const maxX=Math.max(0,(img.naturalWidth*fit*ui.scale-stage.clientWidth)/2),maxY=Math.max(0,(img.naturalHeight*fit*ui.scale-stage.clientHeight)/2);
    ui.x=Math.max(-maxX,Math.min(maxX,ui.x));ui.y=Math.max(-maxY,Math.min(maxY,ui.y));
    img.style.transform=`translate(${ui.x}px, ${ui.y}px) scale(${ui.scale})`;
    stage.dataset.zoom=String(ui.scale);stage.dataset.zoomed=String(ui.scale>1);
    root.querySelector('[data-media-action="zoom-out"]').disabled=ui.scale<=1;
    root.querySelector('[data-media-action="zoom-in"]').disabled=ui.scale>=5;
  }
  function inlineZoom(root,scale) {
    const ui=inlineUi(root);ui.scale=Math.min(5,Math.max(1,scale));if(ui.scale===1)ui.x=ui.y=0;drawInline(root);
  }
  function changeInline(root,step) {
    const entry=viewers.get(root.dataset.viewerId),ui=inlineUi(root);ui.index+=step;ui.scale=1;ui.x=ui.y=0;ui.lastTap=0;
    root.outerHTML=viewer(entry.b,entry.c);mount(document);
  }
  function bindInline(root) {
    const stage=root.querySelector('[data-media-stage]');if(!stage || stage.dataset.bound) return;stage.dataset.bound='true';
    const ui=inlineUi(root),pointers=new Map();let gesture=null;
    stage.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse' && e.button!==0)return;e.preventDefault();stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pointers.size===2){const [a,b]=[...pointers.values()];gesture={kind:'pinch',distance:Math.hypot(a.x-b.x,a.y-b.y),scale:ui.scale};}
      else if(pointers.size===1)gesture={kind:ui.scale>1?'pan':'swipe',startX:e.clientX,startY:e.clientY,x:ui.x,y:ui.y,at:performance.now()};
    });
    stage.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId))return;e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pointers.size===2 && gesture?.kind==='pinch'){const [a,b]=[...pointers.values()];inlineZoom(root,gesture.scale*Math.hypot(a.x-b.x,a.y-b.y)/(gesture.distance||1));}
      else if(gesture?.kind==='pan'){ui.x=gesture.x+e.clientX-gesture.startX;ui.y=gesture.y+e.clientY-gesture.startY;drawInline(root);}
    });
    const end=e=>{
      if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(e.type==='pointercancel'){gesture=null;return;}
      if(gesture?.kind==='pinch'||gesture?.kind==='after-pinch'){gesture=pointers.size?{kind:'after-pinch'}:null;return;}
      const g=gesture;gesture=null;if(!g)return;const dx=e.clientX-g.startX,dy=e.clientY-g.startY;
      if(g.kind==='swipe' && Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.2){changeInline(root,dx<0?1:-1);return;}
      if(Math.hypot(dx,dy)<12 && performance.now()-g.at<350){const now=performance.now();if(ui.lastTap && now-ui.lastTap<300 && Math.hypot(e.clientX-(ui.lastTapX||0),e.clientY-(ui.lastTapY||0))<40){inlineZoom(root,ui.scale>1?1:2);ui.lastTap=0;}else {ui.lastTap=now;ui.lastTapX=e.clientX;ui.lastTapY=e.clientY;}}
    };
    stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
    stage.addEventListener('dblclick',e=>e.preventDefault());
    stage.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','+','-','0'].includes(e.key)){e.preventDefault();if(e.key.startsWith('Arrow'))changeInline(root,e.key==='ArrowRight'?1:-1);else inlineZoom(root,e.key==='0'?1:ui.scale+(e.key === '+' ? 0.5 : -0.5));}});
    drawInline(root);
  }
  document.addEventListener("click", e => {
    const control=e.target.closest('[data-media-action]');if(!control)return;
    const root=control.closest('[data-viewer-id]'),entry=viewers.get(root?.dataset.viewerId);if(!entry)return;
    const ui=inlineUi(root),action=control.dataset.mediaAction;
    if(action==='zoom-in'||action==='zoom-out'){inlineZoom(root,ui.scale+(action === 'zoom-in' ? 0.5 : -0.5));return;}
    if(action==='type'){ui.type=control.dataset.value;ui.index=0;ui.scale=1;ui.x=ui.y=0;ui.lastTap=0;root.outerHTML=viewer(entry.b,entry.c);mount(document);}
  });
  window.addEventListener('resize',()=>document.querySelectorAll('.inline-viewer').forEach(drawInline));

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
    const root=slot.closest(".inline-viewer");if(root)drawInline(root);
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
    for(const viewerRoot of root.querySelectorAll(".inline-viewer"))bindInline(viewerRoot);
    for (const img of root.querySelectorAll("[data-product-photo]"))
      if (img.complete) img.naturalWidth ? loaded(img) : failed(img);
  }
  function close() {
    disposePreview?.();
    disposePreview = null;
  }
  function open(b, { dialog, showDialog, esc, btn, icon, state, gallerySlot }) {
    const source = media(b, state);
    const list = gallerySlot ? JSON.parse(gallerySlot.dataset.imageSources).filter(x => status.get(x.src) !== "error") : available(b, state);
    const startIndex = Number(gallerySlot?.dataset.currentIndex || 0);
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
    show(Math.min(startIndex, list.length - 1));
  }
  return { items, media, panel, viewer, info, mount, open, close };
})();
