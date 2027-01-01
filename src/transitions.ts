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
  // 800ms replays the click. Normal buttons are untouched.
  document.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
    if (!btn || btn.dataset.vzTxHeld === "1") return;
    const label = (btn.textContent || "").trim().toLowerCase();
    if (!/^(delete|remove)\b/.test(label)) return;
    e.preventDefault();
    e.stopPropagation();
    btn.classList.add("vz-tx-hold");
    const original = btn.textContent;
    btn.textContent = "Hold to confirm";
    let start = 0, raf = 0;
    const step = (t: number) => {
      if (!start) start = t;
      const p = Math.min(1, (t - start) / 800);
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
    const down = () => { start = 0; raf = requestAnimationFrame(step); };
    const up = () => { cancelAnimationFrame(raf); btn.style.setProperty("--vz-tx-hold", "0"); };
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
    // React re-renders tabs; re-scan lightly
    new MutationObserver(() => tabPillGlide())
      .observe(document.body, { childList: true, subtree: false });
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else run();
}
