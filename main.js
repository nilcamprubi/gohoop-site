/*
 * GoHoop scroll story.
 * The page scrolls normally; the scroll position scrubs the Figma Smart Animate
 * transitions between scenes, forwards and backwards.
 */
(() => {
  const STAGE_W = 1440;
  const STAGE_H = 1024;
  const MAX_STAGE_W = 2400;

  const SCENES = [
    "hero",                 // 0 · 01 Hero
    "any-court",            // 1 · 02 Any court
    "shooting-ring",        // 2 · 04 Features · Shooting Ring
    "shot-tracking",        // 3 · 05 Features · Shot tracking
    "alone-or-together",    // 4 · 06 Features · Alone or together
    "stats-and-highlights", // 5 · 07 Features · Stats and highlights
    "privacy",              // 6 · 08 Privacy
    "team",                 // 7 · 09 Team
    "beta",                 // 8 · 10 Recap & beta
  ];
  const PRIVACY = 6;

  // Figma durations for each step into scene 1..8. 800 ms = one window height of scroll.
  const STEP_MS = [800, 800, 600, 600, 600, 800, 800, 800];
  // Part of each step, at both ends, where the scene holds still so it can be read.
  const HOLD = 0.15;

  const $ = (sel) => document.querySelector(sel);
  const stage = $("#stage");
  const scrollTrack = $(".scroll-track");
  const counter = $("#progress-count");
  const el = {
    glow: $(".glow"),
    court: $(".court"),
    hero: $(".hero"),
    tagline: $(".tagline"),
    features: $(".features"),
    privacy: $(".privacy"),
    team: $(".team"),
    recap: $(".recap"),
    policy: $(".policy"),
  };
  const features = [...document.querySelectorAll(".feature")];
  const progressFills = [...document.querySelectorAll(".progress__fill")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let stepPx = [];
  let offsets = []; // offsets[k] = scroll position where scene k sits
  let currentScene = -1;
  let policyOpen = false;
  let layoutWidth = 0, layoutHeight = 0;

  /* ---------- Maths ---------- */

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Figma "ease in and out" = cubic-bezier(0.42, 0, 0.58, 1)
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t;
    const sy = (t) => ((ay * t + by) * t + cy) * t;
    const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      let t = x;
      for (let i = 0; i < 8; i++) {
        const err = sx(t) - x;
        const d = dx(t);
        if (Math.abs(err) < 1e-5 || Math.abs(d) < 1e-6) break;
        t -= err / d;
      }
      return sy(clamp(t, 0, 1));
    };
  }
  const ease = cubicBezier(0.42, 0, 0.58, 1);

  // Piecewise-linear value over scene position, e.g. [[0, 1], [1, 0]]
  function track(p, points) {
    if (p <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      const [p1, v1] = points[i];
      if (p <= p1) {
        const [p0, v0] = points[i - 1];
        return v0 + ((v1 - v0) * (p - p0)) / (p1 - p0);
      }
    }
    return points[points.length - 1][1];
  }

  /* ---------- Layout ---------- */

  function layout() {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    layoutWidth = vw;
    layoutHeight = vh;
    // Scale to the window height; the stage then widens to fill the window
    // (design is 1440 wide, grows up to MAX_STAGE_W on very wide screens).
    const scale = Math.min(vw / STAGE_W, vh / STAGE_H);
    const width = clamp(vw / scale, STAGE_W, MAX_STAGE_W);
    stage.style.setProperty("--scale", String(scale));
    stage.style.setProperty("--extra", `${width - STAGE_W}px`);

    stepPx = STEP_MS.map((ms) => (vh * ms) / 800);
    offsets = [0];
    for (const px of stepPx) offsets.push(offsets[offsets.length - 1] + px);
    scrollTrack.style.height = `${offsets[offsets.length - 1] + vh}px`;
  }

  // Raw position: step index + linear fraction (used to keep place on resize)
  function rawPosition(y) {
    y = clamp(y, 0, offsets[offsets.length - 1]);
    let k = 0;
    while (k < stepPx.length - 1 && y >= offsets[k + 1]) k++;
    return { k, t: clamp((y - offsets[k]) / stepPx[k], 0, 1) };
  }

  // Eased scene position, 0..8
  function scenePosition(y) {
    const { k, t } = rawPosition(y);
    return k + ease(clamp((t - HOLD) / (1 - 2 * HOLD), 0, 1));
  }

  /* ---------- Render ---------- */

  function setStyle(node, property, value) {
    if (node.style[property] !== value) node.style[property] = value;
  }

  function setLayer(node, opacity, transform) {
    setStyle(node, "opacity", String(opacity));
    if (transform !== undefined) setStyle(node, "transform", transform);
    const inert = opacity < 0.5;
    if (node.inert !== inert) node.inert = inert;
  }

  function updateGlow() {
    el.glow.classList.toggle("is-paused", document.hidden || Number(el.glow.style.opacity) === 0);
  }

  function render() {
    const p = scenePosition(window.scrollY);

    // Court: 2.5x into the free-throw line, then 4x while fading out
    const cx = track(p, [[0, 0], [1, -1080], [2, -2160]]);
    const cy = track(p, [[0, 0], [1, -560], [2, -1268]]);
    const cs = track(p, [[0, 1], [1, 2.5], [2, 4]]);
    const courtOpacity = track(p, [[1, 1], [2, 0]]);
    setStyle(el.court, "transform", `translate(${cx}px, ${cy}px) scale(${cs})`);
    setStyle(el.court, "opacity", String(courtOpacity));
    setStyle(el.court, "visibility", courtOpacity > 0 ? "visible" : "hidden");

    setStyle(el.glow, "opacity", String(track(p, [[5, 1], [6, 0]])));
    updateGlow();

    setLayer(el.hero, track(p, [[0, 1], [1, 0]]), `translateY(${track(p, [[0, 0], [1, -160]])}px)`);
    setLayer(el.tagline, track(p, [[0, 0], [1, 1], [2, 0]]), `translateY(${track(p, [[0, 60], [1, 0], [2, -160]])}px)`);
    setLayer(el.features, track(p, [[1, 0], [2, 1], [5, 1], [6, 0]]), `translateY(${track(p, [[1, 120], [2, 0]])}px)`);

    const featureOpacity = [
      track(p, [[2, 1], [3, 0]]),
      track(p, [[2, 0], [3, 1], [4, 0]]),
      track(p, [[3, 0], [4, 1], [5, 0]]),
      track(p, [[4, 0], [5, 1]]),
    ];
    features.forEach((node, i) => setLayer(node, featureOpacity[i]));
    progressFills.forEach((node, i) => setStyle(node, "opacity", String(featureOpacity[i])));
    const progress = `0${clamp(Math.round(p) - 1, 1, 4)} / 04`;
    if (counter.textContent !== progress) counter.textContent = progress;

    setLayer(el.privacy, track(p, [[5, 0], [6, 1], [7, 0]]));
    setLayer(el.team, track(p, [[6, 0], [7, 1], [8, 0]]));
    setLayer(el.recap, track(p, [[7, 0], [8, 1]]));

    const scene = Math.round(p);
    if (scene !== currentScene) {
      currentScene = scene;
      if (!policyOpen) history.replaceState(null, "", `#${SCENES[scene]}`);
    }
  }

  let frame = 0;
  function requestRender() {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; render(); });
  }

  /* ---------- Navigation ---------- */

  function goTo(scene, smooth = true) {
    if (policyOpen) closePolicy({ restoreHash: false });
    window.scrollTo({
      top: offsets[scene],
      behavior: smooth && !reduceMotion.matches ? "smooth" : "auto",
    });
  }

  function openPolicy() {
    if (policyOpen) return;
    policyOpen = true;
    window.addEventListener("wheel", onPolicyWheel, { passive: false });
    if (Math.abs(window.scrollY - offsets[PRIVACY]) > 2) window.scrollTo(0, offsets[PRIVACY]);
    document.documentElement.classList.add("is-locked");
    stage.classList.add("is-policy");
    stage.querySelector(".scenes").inert = true;
    el.policy.inert = false;
    history.replaceState(null, "", "#privacy-policy");
  }

  function closePolicy({ restoreHash = true } = {}) {
    if (!policyOpen) return;
    policyOpen = false;
    window.removeEventListener("wheel", onPolicyWheel);
    document.documentElement.classList.remove("is-locked");
    stage.classList.remove("is-policy");
    stage.querySelector(".scenes").inert = false;
    el.policy.inert = true;
    if (restoreHash) history.replaceState(null, "", `#${SCENES[currentScene]}`);
  }

  function navigateTo(name, smooth = true) {
    if (name === "privacy-policy") { openPolicy(); return true; }
    const scene = SCENES.indexOf(name);
    if (scene === -1) return false;
    goTo(scene, smooth);
    return true;
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link) {
      if (navigateTo(link.getAttribute("href").slice(1))) event.preventDefault();
      return;
    }
    if (policyOpen && event.target.closest(".policy")) closePolicy();
  });

  window.addEventListener("hashchange", () => navigateTo(window.location.hash.slice(1)));

  // Privacy Policy placeholder: scroll up, up arrow, Esc or swipe down goes back
  function onPolicyWheel(event) {
    event.preventDefault();
    if (event.deltaY < -4) closePolicy();
  }

  window.addEventListener("keydown", (event) => {
    if (!policyOpen) return;
    if (["ArrowUp", "PageUp", "Escape"].includes(event.key)) {
      event.preventDefault();
      closePolicy();
    } else if (["ArrowDown", "PageDown", " ", "Home", "End"].includes(event.key)) {
      event.preventDefault();
    }
  });

  let touchY = null;
  window.addEventListener("touchstart", (e) => { touchY = policyOpen ? e.touches[0].clientY : null; }, { passive: true });
  window.addEventListener("touchend", (e) => {
    if (touchY !== null && e.changedTouches[0].clientY - touchY > 50) closePolicy();
    touchY = null;
  });

  /* ---------- Start ---------- */

  window.addEventListener("scroll", requestRender, { passive: true });
  document.addEventListener("visibilitychange", updateGlow);
  let resizeFrame = 0;
  window.addEventListener("resize", () => {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      if (document.documentElement.clientWidth === layoutWidth && window.innerHeight === layoutHeight) return;
      const { k, t } = rawPosition(window.scrollY);
      layout();
      window.scrollTo(0, offsets[k] + t * stepPx[k]);
      render();
    });
  });

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  layout();
  const start = window.location.hash.slice(1);
  window.scrollTo(0, offsets[Math.max(0, SCENES.indexOf(start === "privacy-policy" ? "privacy" : start))]);
  render();
  if (start === "privacy-policy") openPolicy();
})();
