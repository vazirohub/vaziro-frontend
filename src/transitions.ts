// Vaziro micro-transitions 2027-01-01 — JS half of transitions.css.
// Defensive: every enhancer no-ops when its elements are absent, and
// nothing here intercepts navigation or form submission data.
const reduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = () => window.matchMedia("(pointer: fine)").matches;

function tabPillGlide() {
  // 3 Tab pill glide
  document.querySelectorAll<HTMLElement>('[role="tablist"]').forEach((list) => {
    if (list.dataset.vzTx) return;
    list.dataset.vzTx = "1";
    list.classList.add("vz-tx-tabwrap");
    const pill = document.createElement("span");
    pill.className = "vz-tx-pill";
    list.prepend(pill);
    const move = () => {
      const active =
        list.querySelector<HTMLElement>('[aria-selected="true"]') ||
        list.querySelector<HTMLElement>('[role="tab"]');
      if (!active) return;
      pill.style.left = active.offsetLeft + "px";
      pill.style.top = active.offsetTop + "px";
      pill.style.width = active.offsetWidth + "px";
      pill.style.height = active.offsetHeight + "px";
    };
    move();
    list.addEventListener("click", () => requestAnimationFrame(move));
    new MutationObserver(move).observe(list, {
      attributes: true, subtree: true, attributeFilter: ["aria-selected", "class"],
    });
  });
}

function originAwareMenu() {
  // 5 Origin-aware menu: remember click point for menu transform-origin
  document.addEventListener("pointerdown", (e) => {
    document.documentElement.style.setProperty("--vz-tx-ox", e.clientX + "px");
    document.documentElement.style.setProperty("--vz-tx-oy", e.clientY + "px");
  }, { passive: true });
}

function magneticButtons() {
  // 6 Magnetic button (desktop only, primary CTAs)
  if (!fine() || reduced()) return;
  document.addEventListener("pointermove", (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>(
      ".vz-btn-primary, button[class*='bg-[#0b7a43]']");
    document.querySelectorAll<HTMLElement>(".vz-tx-magnetic").forEach((b) => {
      if (b !== el) b.style.transform = "";
    });
    if (!el) return;
    el.classList.add("vz-tx-magnetic");
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
    const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
    el.style.transform = `translate(${dx * 6}px, ${dy * 4}px)`;
  }, { passive: true });
}

function buttonToProgress() {
  // 7 Button to progress: visual only; submission proceeds normally.
  document.addEventListener("submit", (e) => {
    const form = e.target as HTMLFormElement;
    const btn = form.querySelector<HTMLButtonElement>(
      'button[type="submit"], button:not([type])');
    if (!btn) return;
    btn.classList.add("vz-tx-progress");
    btn.setAttribute("aria-busy", "true");
    setTimeout(() => {
      btn.classList.remove("vz-tx-progress");
      btn.removeAttribute("aria-busy");
    }, 6000);
  }, true);
}

function velocityTilt() {
  // 8 Velocity tilt on cards (desktop only)
  if (!fine() || reduced()) return;
  let lastX = 0, lastT = 0;
  document.addEventListener("pointermove", (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>(".vz-card");
    const now = performance.now();
    const v = lastT ? (e.clientX - lastX) / Math.max(1, now - lastT) : 0;
    lastX = e.clientX; lastT = now;
    if (!card) return;
    card.classList.add("vz-tx-tilt");
    const tilt = Math.max(-3, Math.min(3, v * 2.2));
    card.style.transform = `perspective(800px) rotateY(${tilt}deg)`;
    window.clearTimeout((card as any)._vzTxT);
    (card as any)._vzTxT = window.setTimeout(() => {
      card.style.transform = "";
    }, 180);
  }, { passive: true });
}

function holdToConfirm() {
  // 9 Hold to confirm: ONLY destructive delete/remove buttons.
  // First click is swallowed and the button asks to hold; holding
  // 1000ms (fill drains on early release) replays the click.
  document.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
    if (!btn || btn.dataset.vzTxHeld === "1") return;
    const label = (btn.textContent || "").trim().toLowerCase();
    const title = (btn.getAttribute("title") || btn.getAttribute("aria-label") || "").trim().toLowerCase();
    if (!/^(delete|remove|deactivate)\b/.test(label) && !/^(delete|remove)\b/.test(title)) return;
    e.preventDefault();
    e.stopPropagation();
    btn.classList.add("vz-tx-hold");
    const original = btn.textContent;
    btn.textContent = "Hold to confirm";
    let start = 0, raf = 0;
    const step = (t: number) => {
      if (!start) start = t;
      const p = Math.min(1, (t - start) / 1000); // 1s fill
      btn.style.setProperty("--vz-tx-hold", String(p));
      if (p >= 1) {
        cleanup();
        btn.dataset.vzTxHeld = "1";
        btn.textContent = original;
        btn.click();
        delete btn.dataset.vzTxHeld;
        return;
      }
      raf = requestAnimationFrame(step);
    };
    const cleanup = () => {
      cancelAnimationFrame(raf);
      btn.style.setProperty("--vz-tx-hold", "0");
      btn.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      setTimeout(() => { btn.textContent = original; }, 2500);
    };
    const down = () => { btn.classList.remove("vz-lg-draining"); start = 0; raf = requestAnimationFrame(step); };
    const up = () => { // released early: fill drains back instead of snapping
      cancelAnimationFrame(raf);
      btn.classList.add("vz-lg-draining");
      requestAnimationFrame(() => btn.style.setProperty("--vz-tx-hold", "0"));
    };
    btn.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
  }, true);
}

function liquidHeart() {
  // 10 Liquid heart on favourite/save/like buttons
  document.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>(
      'button[aria-label*="favourite" i], button[aria-label*="favorite" i],' +
      'button[aria-label*="save" i], button[aria-label*="like" i]');
    if (!btn) return;
    btn.classList.add("vz-tx-heart");
    btn.classList.toggle("vz-tx-loved");
  });
}

function skeletonHandoff() {
  // 2 Skeleton handoff: fade content in when skeletons are replaced
  const mo = new MutationObserver((muts) => {
    muts.forEach((m) => {
      m.removedNodes.forEach((n) => {
        if (n instanceof HTMLElement && n.classList.contains("vz-skeleton")) {
          const parent = m.target as HTMLElement;
          parent.classList.remove("vz-tx-handoff");
          void parent.offsetWidth;
          parent.classList.add("vz-tx-handoff");
        }
      });
    });
  });
  mo.observe(document.body, { childList: true, subtree: true });
}


// =====================================================================
// Liquid-glass reel DhoFRd0xijT (2027-01-02) — see transitions.css.
// Every enhancer no-ops when its elements are absent (inert), never
// intercepts navigation or form data, and honours reduced motion.
// =====================================================================

// 1 Liquid-glass pill tab lens — mobile bottom nav, [role=tablist],
//   hero Hire/Work capsule. Lens glides + stretches to the active tab.
function glassLens() {
  const containers = document.querySelectorAll<HTMLElement>(
    'nav[aria-label="Primary mobile navigation"] > div, [role="tablist"], ' +
    '[role="group"][aria-label="Marketplace Role Mode"]');
  containers.forEach((wrap) => {
    if (wrap.dataset.vzLgLens) return;
    const items = () => Array.from(wrap.querySelectorAll<HTMLElement>(
      ':scope > a, :scope > button, [role="tab"]'));
    if (items().length < 2) return;
    wrap.dataset.vzLgLens = "1";
    wrap.classList.add("vz-lg-tabwrap");
    const nav = wrap.closest('nav[aria-label="Primary mobile navigation"]');
    if (nav) nav.classList.add("vz-lg-glassbar");
    const lens = document.createElement("span");
    lens.className = "vz-lg-lens";
    lens.setAttribute("aria-hidden", "true");
    wrap.prepend(lens);
    let lastLeft = 0;
    const active = () =>
      items().find((el) => el.getAttribute("aria-current") === "page" ||
        el.getAttribute("aria-selected") === "true" ||
        /bg-neutral-900|bg-\[#108a00\]/.test(el.className) && el.tagName === "BUTTON") ||
      items()[0];
    const move = (target?: HTMLElement) => {
      const el = target || active();
      if (!el) return;
      const stretch = reduced() ? 1 :
        1 + Math.min(0.35, Math.abs(el.offsetLeft - lastLeft) / 600);
      lastLeft = el.offsetLeft;
      lens.classList.toggle("vz-lg-lens-over",
        /bg-neutral-900/.test(el.className));
      lens.style.left = el.offsetLeft + "px";
      lens.style.top = el.offsetTop + "px";
      lens.style.width = el.offsetWidth + "px";
      lens.style.height = el.offsetHeight + "px";
      lens.style.transform = `scaleX(${stretch}) scaleY(${2 - stretch > 0.8 ? 2 - stretch : 0.8})`;
      window.setTimeout(() => { lens.style.transform = ""; }, reduced() ? 0 : 240);
    };
    move();
    wrap.addEventListener("pointerdown", (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("a,button");
      if (el && wrap.contains(el)) move(el); // lens leads, route follows
    }, { passive: true });
    new MutationObserver(() => move()).observe(wrap, {
      attributes: true, subtree: true,
      attributeFilter: ["aria-current", "aria-selected", "class"],
    });
    window.addEventListener("resize", () => move(), { passive: true });
  });
}

// 2 Progressive-blur header — masked backdrop layers, 20px at top → 0.
function progressiveBlurHeader() {
  if (document.querySelector(".vz-lg-blurbar")) return;
  const header = document.querySelector<HTMLElement>("header.sticky, header[class*='sticky']");
  if (!header) return;
  header.classList.add("vz-lg-header");
  const bar = document.createElement("div");
  bar.className = "vz-lg-blurbar";
  bar.setAttribute("aria-hidden", "true");
  // each layer blurs harder and is masked to a higher band: 0→20px ramp
  [20, 14, 9, 5, 2].forEach((blur, i, arr) => {
    const layer = document.createElement("span");
    const top = (i / arr.length) * 100, bottom = ((i + 1.6) / arr.length) * 100;
    layer.style.backdropFilter = `blur(${blur}px) saturate(1.5)`;
    (layer.style as any).webkitBackdropFilter = layer.style.backdropFilter;
    const mask = `linear-gradient(180deg, transparent ${100 - bottom}%, #000 ${100 - top}%)`;
    layer.style.maskImage = mask;
    (layer.style as any).webkitMaskImage = mask;
    bar.appendChild(layer);
  });
  document.body.appendChild(bar);
  const size = () => { bar.style.height = header.offsetHeight + 28 + "px"; };
  size();
  window.addEventListener("resize", size, { passive: true });
}

// 4 Momentum projection + 5 Rubber banding — drag physics on real
//   horizontal rails (category strip, filter chips, tab rows). Mouse
//   drag only; touch keeps native momentum. Flick velocity projects
//   the landing point, then snaps to the nearest card/chip edge.
//   Past either edge the rail follows at half speed and springs back.
function railPhysics() {
  if (reduced()) return;
  document.querySelectorAll<HTMLElement>(".overflow-x-auto").forEach((rail) => {
    if (rail.dataset.vzLgRail || rail.scrollWidth <= rail.clientWidth + 8) return;
    rail.dataset.vzLgRail = "1";
    rail.classList.add("vz-lg-rail");
    let down = false, startX = 0, startScroll = 0, moved = 0;
    let lastX = 0, lastT = 0, velocity = 0, raf = 0;
    rail.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = true; moved = 0; velocity = 0;
      startX = lastX = e.clientX; startScroll = rail.scrollLeft;
      lastT = performance.now();
      cancelAnimationFrame(raf);
      rail.classList.remove("vz-lg-springback");
    });
    rail.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      if (moved < 4) return;
      rail.classList.add("vz-lg-dragging");
      const now = performance.now();
      velocity = (e.clientX - lastX) / Math.max(1, now - lastT); // px/ms
      lastX = e.clientX; lastT = now;
      const target = startScroll - dx;
      const max = rail.scrollWidth - rail.clientWidth;
      if (target < 0 || target > max) {
        // 5 rubber band: half-speed past the edge, capped
        const over = target < 0 ? -target : target - max;
        const pull = Math.min(56, over * 0.5);
        rail.scrollLeft = target < 0 ? 0 : max;
        rail.style.transform = `translateX(${target < 0 ? pull : -pull}px)`;
      } else {
        rail.style.transform = "";
        rail.scrollLeft = target;
      }
    });
    const release = () => {
      if (!down) return;
      down = false;
      rail.classList.remove("vz-lg-dragging");
      if (rail.style.transform) { // spring back from rubber-band pull
        rail.classList.add("vz-lg-springback");
        rail.style.transform = "";
        window.setTimeout(() => rail.classList.remove("vz-lg-springback"), 600);
        return;
      }
      if (moved < 4) return;
      // 4 momentum: project landing from flick speed, snap to card edge
      const max = rail.scrollWidth - rail.clientWidth;
      let landing = rail.scrollLeft - velocity * 190;
      const edges = Array.from(rail.children).map(
        (c) => (c as HTMLElement).offsetLeft - rail.offsetLeft);
      const near = edges.reduce((best, edge) =>
        Math.abs(edge - landing) < Math.abs(best - landing) ? edge : best,
        landing);
      if (Math.abs(near - landing) < 90) landing = near;
      landing = Math.max(0, Math.min(max, landing));
      const from = rail.scrollLeft, t0 = performance.now(), dur = 520;
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / dur);
        rail.scrollLeft = from + (landing - from) * (1 - Math.pow(1 - p, 3));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    rail.addEventListener("pointerup", release);
    rail.addEventListener("pointercancel", release);
    rail.addEventListener("click", (e) => {
      if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; }
    }, true);
  });
}

// 6 Specular tracking highlight — light follows the pointer across
//   pro/service cards; device tilt where the platform allows it
//   without a permission prompt (iOS tilt stays inert).
function specularCards() {
  if (reduced()) return;
  const cards = document.querySelectorAll<HTMLElement>(
    'main div[class*="rounded-2xl"][class*="border"], ' +
    'section div[class*="rounded-2xl"][class*="border"]');
  cards.forEach((card) => {
    if (card.dataset.vzLgSpec || card.closest("header,footer,[role='dialog']")) return;
    if (card.offsetWidth < 180 || card.offsetHeight < 90) return;
    card.dataset.vzLgSpec = "1";
    card.classList.add("vz-lg-spec");
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      card.style.setProperty("--vz-lg-mx", x + "%");
      card.style.setProperty("--vz-lg-my", y + "%");
      card.classList.add("vz-lg-lit");
      if (e.pointerType === "mouse") {
        card.style.transform =
          `perspective(900px) rotateY(${(x - 50) / 28}deg) rotateX(${(50 - y) / 32}deg)`;
      }
    }, { passive: true });
    card.addEventListener("pointerleave", () => {
      card.classList.remove("vz-lg-lit");
      card.style.transform = "";
    });
  });
  // tilt: only where no permission gate exists
  const DOE = window.DeviceOrientationEvent as any;
  if (DOE && typeof DOE.requestPermission !== "function") {
    window.addEventListener("deviceorientation", (e) => {
      if (e.gamma == null || e.beta == null) return;
      document.querySelectorAll<HTMLElement>(".vz-lg-spec").forEach((card) => {
        const r = card.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        card.style.setProperty("--vz-lg-mx",
          Math.max(0, Math.min(100, 50 + e.gamma! * 1.6)) + "%");
        card.style.setProperty("--vz-lg-my",
          Math.max(0, Math.min(100, 50 + (e.beta! - 45) * 1.2)) + "%");
        card.classList.add("vz-lg-lit");
      });
    }, { passive: true });
  }
}

// 7 Origin-aware menu — menus/dropdowns/dialogs grow from click point.
let lastPointer = { x: 0, y: 0 };
function originMenus() {
  document.addEventListener("pointerdown", (e) => {
    lastPointer = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  if (reduced()) return;
  const seen = new WeakSet<HTMLElement>();
  const apply = (el: HTMLElement) => {
    if (seen.has(el)) return;
    seen.add(el);
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    el.style.transformOrigin =
      `${Math.max(0, Math.min(r.width, lastPointer.x - r.left))}px ` +
      `${Math.max(0, Math.min(r.height, lastPointer.y - r.top))}px`;
    el.classList.add("vz-lg-menu-in");
  };
  new MutationObserver((muts) => {
    muts.forEach((m) => m.addedNodes.forEach((n) => {
      if (!(n instanceof HTMLElement)) return;
      const sel = '[role="menu"],[role="listbox"],[role="dialog"],' +
        'header div[class*="absolute"][class*="z-50"]';
      if (n.matches(sel)) apply(n);
      n.querySelectorAll<HTMLElement>(sel).forEach(apply);
    }));
  }).observe(document.body, { childList: true, subtree: true });
}

// 10 Island morph — when a success feedback banner appears after an
//    action, mirror it as a floating island that expands, holds,
//    then shrinks to a dot. Inert where no success banner renders.
function islandMorph() {
  const shown = new WeakSet<HTMLElement>();
  let island: HTMLElement | null = null;
  const show = (message: string) => {
    if (!message || message.length > 140) return;
    island?.remove();
    island = document.createElement("div");
    island.className = "vz-lg-island";
    island.setAttribute("role", "status");
    const dot = document.createElement("span");
    dot.className = "vz-lg-dot";
    const text = document.createElement("span");
    text.textContent = message;
    island.append(dot, text);
    document.body.appendChild(island);
    const el = island;
    window.setTimeout(() => el.classList.add("vz-lg-island-shrink"),
      reduced() ? 1200 : 2600);
    window.setTimeout(() => el.remove(), reduced() ? 1400 : 3300);
  };
  new MutationObserver((muts) => {
    muts.forEach((m) => m.addedNodes.forEach((n) => {
      if (!(n instanceof HTMLElement) || n.classList.contains("vz-lg-island")) return;
      const candidates = [n, ...Array.from(n.querySelectorAll<HTMLElement>("div,span,p"))];
      for (const el of candidates) {
        if (shown.has(el)) continue;
        const text = (el.textContent || "").trim();
        if (/successfully|success/i.test(text) && text.length < 140 &&
            el.children.length <= 2 &&
            /emerald|green|success/i.test(el.className)) {
          shown.add(el);
          show(text);
          break;
        }
      }
    }));
  }).observe(document.body, { childList: true, subtree: true });
}

function initLiquidGlass() {
  const scan = () => {
    glassLens();
    progressiveBlurHeader();
    railPhysics();
    specularCards();
  };
  scan();
  originMenus();
  islandMorph();
  // React route changes swap rails/cards/tabs; rescan debounced
  let t = 0;
  new MutationObserver(() => {
    window.clearTimeout(t);
    t = window.setTimeout(scan, 350);
  }).observe(document.body, { childList: true, subtree: false });
}

export function initTransitions() {
  const run = () => {
    tabPillGlide();
    originAwareMenu();
    magneticButtons();
    buttonToProgress();
    velocityTilt();
    holdToConfirm();
    liquidHeart();
    skeletonHandoff();
    initLiquidGlass();
    // React re-renders tabs; re-scan lightly
    new MutationObserver(() => tabPillGlide())
      .observe(document.body, { childList: true, subtree: false });
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else run();
}
