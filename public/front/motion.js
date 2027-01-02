/* Motion for proveo.in, from Proveo Studio's third edition.
   This file only styles and moves what the page already holds. Two things talk to the React parts of the page:
   the event "xp" on the opening box says whether the sample site is closed, moving or open, and nothing here ever
   changes text inside a part that React draws.
   Carried over from the liquid V2 look: a panel with a slowly moving wavy edge on one side of the screen
   that bulges toward the pointer; between two pages whose panel sits on opposite sides, the panel sweeps
   across (the middle of the edge leads, top and bottom follow) while the content fades back in; between
   pages on the same side, a liquid wipe. Also: a card that tilts toward the pointer with a foil sheen, a
   live check that ticks itself off, figures that count up, words that light up as they scroll in, tabs
   with a sliding underline, and a short "which service fits" picker. On the home page, the
   sample's own site opens out from behind its card to fill the screen as you scroll.
   Everything stops for people who ask for reduced motion. No libraries. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wideQ = window.matchMedia("(min-width: 1024px)");
  var ROWS = 14;
  var WIPE_KEY = "studio-wipe";
  var SWEEP_KEY = "studio-sweep";
  var WIPE_MS = 660;
  var SWEEP_MS = 1150;
  // Where each page's panel sits on large screens. A move between two different sides sweeps the panel.
  var SIDES = { "/": "right", "/clinics": "left", "/websites": "left", "/web-apps": "left", "/payments": "left", "/login": "left" };
  function sideOf(p) { return SIDES[p] || (p.indexOf("/for/") === 0 ? "right" : undefined); }

  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeOut(x) { return 1 - Math.pow(1 - x, 3); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function path(p) { p = (p || "/").replace(/\.html$/, "").replace(/\/index$/, "/"); return p.length > 1 ? p.replace(/\/$/, "") : "/"; }
  // Two summed sine waves per row, scaled 0..1, so neighbouring rows move together and the edge bends.
  function wave(t, pa, pb) {
    var a = t * 0.7 + pa, b = t * 1.1 + pb, raw = [], i, lo = Infinity, hi = -Infinity;
    for (i = 0; i < ROWS; i++) {
      var v = 0.65 * Math.sin(a + i * 0.62) + 0.35 * Math.sin(b + i * 1.45);
      raw.push(v); if (v < lo) lo = v; if (v > hi) hi = v;
    }
    return raw.map(function (v) { return (v - lo) / (hi - lo || 1); });
  }
  function curve(pts) {
    var d = "";
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      d += " C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + " " + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) +
        " " + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + " " + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) +
        " " + p2[0].toFixed(1) + " " + p2[1].toFixed(1);
    }
    return d;
  }
  function rowEase(p, u) { return ease(clamp(p * 1.45 - 0.45 * Math.abs(u - 0.5) * 2, 0, 1)); }
  function edgePath(t, phase, mid, amp, pA, pB) {
    var w = wave(t, pA, pB);
    var pts = w.map(function (v, i) { return [(i * 1000) / (ROWS - 1), mid + amp * (v - 0.5) * 2 + phase]; });
    return "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1) + curve(pts) + " L1000 100 L0 100 Z";
  }
  function store(key, val) { try { sessionStorage.setItem(key, val); } catch (x) { /* private mode */ } }
  function take(key) {
    try { var v = sessionStorage.getItem(key); sessionStorage.removeItem(key); return v; } catch (x) { return null; }
  }

  /* ---------------- The liquid stage ----------------
     F is 0 with the panel on the right and 1 with it on the left. The panel is a band with two wavy
     edges; the outer one sits well past the screen edge, so only the inner edge shows. */
  var stageNow = null;
  function shape(t, F, sw, out, pa, pb, near, my, swell) {
    var wl = wave(t, pa, pb), wr = wave(t + 2.3, pb, pa), L = [], R = [];
    for (var i = 0; i < ROWS; i++) {
      var y = -60 + i * (1120 / (ROWS - 1)), u = i / (ROWS - 1), f = F, bump = swell;
      if (sw) {
        var e = rowEase(sw.p, u);
        f = sw.from + (sw.to - sw.from) * e;
        bump = Math.max(bump, Math.sin(Math.PI * e));
      }
      var amp = 20 + 70 * bump;
      var lx = 540 * (1 - f) - 80 * f + amp * (wl[i] - 0.5) * 2 - out;
      var rx = 1080 * (1 - f) + 460 * f + amp * (wr[i] - 0.5) * 2 + out;
      if (near > 0.001 && !sw) {
        var g = Math.exp(-Math.pow((y - my) / 150, 2)) * 34 * near;
        if (f < 0.5) lx -= g; else rx += g;
      }
      L.push([lx, y]); R.push([rx, y]);
    }
    R.reverse();
    return "M" + L[0][0].toFixed(1) + " " + L[0][1].toFixed(1) + curve(L) + " L" + R[0][0].toFixed(1) + " " + R[0][1].toFixed(1) + curve(R) + " Z";
  }
  function liquidStage(stage) {
    var side = stage.getAttribute("data-side") === "left" ? "left" : "right";
    var target = side === "left" ? 1 : 0;
    var front = stage.querySelector(".lq-front"), back = stage.querySelector(".lq-back");
    var edgeF = stage.querySelector(".lq-edge-front"), edgeB = stage.querySelector(".lq-edge-back");
    var panel = stage.querySelector(".st-panel"), art = stage.querySelector(".st-art");
    var pa = Math.random() * 6.28, pb = Math.random() * 6.28, t0 = performance.now();
    var mouse = { near: 0, want: 0, my: 500 }, last = 0, inView = true, sweep = null;
    var swellUntil = reduce ? 0 : t0 + 1400;

    var raw = take(SWEEP_KEY), from = null;
    if (raw) { try { from = JSON.parse(raw); } catch (x) { from = null; } }
    if (from && from.at && Date.now() - from.at < 4000 && from.side !== side && !reduce && wideQ.matches) {
      sweep = { from: from.side === "left" ? 1 : 0, to: target, t0: t0 };
    }
    doc.classList.remove("sweeping");

    function place(F, fade) {
      panel.style.setProperty("--lx", ((54 * (1 - F)) / 46 * 100).toFixed(2) + "%");
      art.style.setProperty("--lx", ((46 * F) / 54 * 100).toFixed(2) + "%");
      [panel, art].forEach(function (el) {
        if (fade === null) { el.style.opacity = ""; el.style.filter = ""; return; }
        el.style.opacity = fade.toFixed(3);
        el.style.filter = fade < 0.99 ? "blur(" + ((1 - fade) * 6).toFixed(2) + "px)" : "";
      });
    }
    function frame(now) {
      var t = (now - t0) / 1000;
      if (!wideQ.matches) {
        if (edgeF) {
          edgeB.setAttribute("d", edgePath(t + 0.9, -12, 52, 18, pa + 1.3, pb + 0.7));
          edgeF.setAttribute("d", edgePath(t, 0, 58, 20, pa, pb));
        }
        place(target, null);
        return;
      }
      var F = target, fade = null, rows = null;
      if (sweep) {
        var p = clamp((now - sweep.t0) / SWEEP_MS, 0, 1), e = ease(p);
        F = sweep.from + (sweep.to - sweep.from) * e;
        rows = { from: sweep.from, to: sweep.to, p: p };
        fade = e < 0.5 ? 0 : 2 * e - 1;
        if (p >= 1) { F = target; fade = null; rows = null; sweep = null; }
      }
      var swell = now < swellUntil ? Math.sin(Math.PI * clamp((now - t0) / 1400, 0, 1)) * 0.55 : 0;
      mouse.near += (mouse.want - mouse.near) * 0.12;
      front.setAttribute("d", shape(t, F, rows, 0, pa, pb, mouse.near, mouse.my, swell));
      back.setAttribute("d", shape(t + 0.9, F, rows, 16, pa + 1.3, pb + 0.7, mouse.near, mouse.my, swell));
      place(F, fade);
    }
    stage.addEventListener("mousemove", function (e) {
      if (reduce) return;
      var r = stage.getBoundingClientRect();
      var mx = ((e.clientX - r.left) / r.width) * 1000;
      mouse.my = ((e.clientY - r.top) / r.height) * 1000;
      mouse.want = Math.abs(mx - (target > 0.5 ? 460 : 540)) > 220 ? 0 : 1;
    });
    stage.addEventListener("mouseleave", function () { mouse.want = 0; });
    stageNow = { side: side, open: 0 };
    if (reduce) { frame(t0 + 4000); wideQ.addEventListener("change", function () { frame(performance.now()); }); return; }
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }).observe(stage);
    frame(t0);
    (function loop(now) {
      requestAnimationFrame(loop);
      if (document.hidden || stageNow.open >= 1) return; // nothing to draw while the open site covers the stage
      var busy = sweep || now < swellUntil || mouse.near > 0.01 || mouse.want > 0;
      if (!busy && !inView) return;
      if (!busy && now - last < 32) return;
      last = now;
      frame(now);
    })(t0);
  }

  /* ---------------- The hero opens out ----------------
     The stage sticks. The site that the card belongs to grows out from behind it, from the card's outline to
     the whole screen, with the same two-layer liquid edge as the panel. Halfway, the card lifts away and leaves
     the site alone. The page scrolls as normal throughout: this only reads how far it has gone. */
  var openEnd = 0; // the scroll position where the opened hero lets go
  function framePath(x, y, w, h, r, amp, t) {
    // A rounded box whose sides swell outward like a drop, unevenly, between corners that stay clean.
    function side(ax, ay, bx, by, nx, ny, ph) {
      var pts = [], n = 6;
      for (var i = 0; i <= n; i++) {
        var u = i / n, s = Math.sin(Math.PI * u), d = amp * s * s * (0.55 + 0.45 * Math.sin(t + ph + u * 3.4)); // squared, so it leaves each corner without a kink
        pts.push([ax + (bx - ax) * u + nx * d, ay + (by - ay) * u + ny * d]);
      }
      return curve(pts);
    }
    var X = x + w, Y = y + h, a = function (px, py) { return " A" + r.toFixed(1) + " " + r.toFixed(1) + " 0 0 1 " + px.toFixed(1) + " " + py.toFixed(1); };
    return "M" + (x + r).toFixed(1) + " " + y.toFixed(1) +
      side(x + r, y, X - r, y, 0, -1, 0) + a(X, y + r) +
      side(X, y + r, X, Y - r, 1, 0, 1.7) + a(X - r, Y) +
      side(X - r, Y, x + r, Y, 0, 1, 3.1) + a(x, Y - r) +
      side(x, Y - r, x, y + r, -1, 0, 4.4) + a(x + r, y) + " Z";
  }
  function expandHero(box) {
    if (!doc.classList.contains("xp")) return;
    var q = function (s) { return box.querySelector(s); };
    var stage = q(".lstage"), panel = q(".st-panel"), inner = q(".st-panel-in"), wrap = q(".holo-wrap"), card = q(".holo"), tilt = q(".float");
    var scene = q(".xp-scene"), back = q(".xp-back"), nav = q(".xp-nav"), copy = q(".xp-copy"), cap = q(".xp-cap");
    var far = q(".xp-far"), art = q(".st-art-in"), fades = [q(".xp-stamp"), q(".live-wrap"), q(".xp-note")], phase = "";
    var header = document.querySelector(".site-header");
    var g = null, cur = -1, raf = 0, last = 0, flat = false, seed = Math.random() * 6.28;
    function on() { return getComputedStyle(scene).display !== "none"; }

    // Layout positions, without the tilt, float and entrance movements that are drawn on top of them.
    function measure() {
      if (!on()) { stage.style.top = ""; openEnd = 0; if (g) { g = null; cur = -1; clear(); } return; }
      var wide = wideQ.matches, W = stage.clientWidth, H = scene.offsetHeight, SH = stage.offsetHeight;
      var px = wide ? W - panel.offsetWidth : 0, py = wide ? 0 : panel.offsetTop;
      [back, scene].forEach(function (el) { el.style.left = -px + "px"; el.style.width = W + "px"; });
      var x = px + inner.offsetLeft + wrap.offsetLeft + tilt.offsetLeft;
      var y = py + inner.offsetTop + wrap.offsetTop + tilt.offsetTop - (SH - H);
      g = { W: W, H: H, x: x, y: y, w: tilt.offsetWidth, h: tilt.offsetHeight, lead: SH - H, travel: box.offsetHeight - SH };
      stage.style.top = Math.min(0, H - SH) + "px";
      openEnd = box.offsetTop + box.offsetHeight - H;
    }
    // Tells the page what to keep moving: the card while it is closed, nothing on the way, the whole site once it is open.
    function say(next) { if (next !== phase) { phase = next; box.setAttribute("data-xp", next); scene.classList.toggle("go", next === "open"); box.dispatchEvent(new CustomEvent("xp", { detail: next })); } }
    function clear() {
      [back, scene, nav, copy, cap, art, tilt].concat(fades).forEach(function (el) { el.style.opacity = ""; el.style.visibility = ""; el.style.transform = ""; el.style.clipPath = ""; });
      box.classList.remove("opened"); header.classList.remove("over"); say("closed");
    }
    function goal() {
      return clamp((-box.getBoundingClientRect().top - g.lead) / g.travel, 0, 1);
    }
    function fade(el, v, shift) {
      el.style.opacity = v >= 1 ? "" : v.toFixed(3);
      el.style.visibility = v <= 0 ? "hidden" : "";
      if (shift !== undefined) el.style.transform = v >= 1 ? "" : "translate3d(0," + shift.toFixed(1) + "px,0)";
    }
    // The menu turns solid before the light page gets near it, and goes back to glass once the hero has scrolled away.
    function menu() { header.classList.toggle("over", stageNow.open > 0.2 && box.getBoundingClientRect().bottom > 72); }
    function draw(u) {
      var p = clamp(u / 0.74, 0, 1), e = p * p * (3 - 2 * p), idle = u <= 0.001, full = p >= 1;
      stageNow.open = p;
      box.classList.toggle("opened", p > 0.42);
      menu();
      if (flat !== p > 0.25) { flat = !flat; card.style.setProperty("--k", flat ? "0" : "1"); } // the tilt eases out once, by its own transition, not on every frame
      // The hero's own words fade while the edge is still coming, and are gone by the time it passes.
      fade(art, 1 - clamp((p - 0.08) / 0.36, 0, 1), -34 * clamp(p / 0.44, 0, 1));
      fades.forEach(function (el, i) { if (el) fade(el, 1 - clamp((p - 0.02 - i * 0.03) / 0.2, 0, 1)); });
      // The card goes once its site is around it on every side.
      fade(tilt, 1 - clamp((p - 0.5) / 0.26, 0, 1));
      say(idle ? "closed" : p >= 0.98 ? "open" : "moving");
      scene.style.visibility = back.style.visibility = idle ? "hidden" : "visible";
      if (idle) { cap.style.visibility = "hidden"; return; }
      // From just inside the card to well past the screen edges.
      function box4(k, pad, over) {
        var l = (g.x + pad) + (-over - g.x - pad) * k, t = (g.y + pad) + (-over - g.y - pad) * k;
        var r = (g.x + g.w - pad) + (g.W + over - g.x - g.w + pad) * k, b = (g.y + g.h - pad) + (g.H + over - g.y - g.h + pad) * k;
        return [l, t, r - l, b - t];
      }
      var bend = Math.sin(Math.PI * e), amp = 54 * bend * Math.min(1, g.W / 1100), rad = 14 + 40 * bend;
      var f = box4(e, 12, 70), k2 = clamp(e * 1.06 + 0.02 * Math.min(1, p * 12), 0, 1), d = box4(k2, 12 - 26 * bend, 90);
      scene.style.clipPath = full ? "none" : 'path("' + framePath(f[0], f[1], f[2], f[3], rad, amp, seed + p * 4) + '")';
      back.style.clipPath = full ? "none" : 'path("' + framePath(d[0], d[1], d[2], d[3], rad + 6, amp * 1.3, seed + p * 4 + 0.9) + '")';
      far.style.transform = "translate3d(0," + ((1 - e) * 90).toFixed(1) + "px,0)";
      var c = easeOut(clamp((p - 0.6) / 0.36, 0, 1));
      nav.style.opacity = clamp((p - 0.66) / 0.24, 0, 1).toFixed(3);
      copy.style.opacity = c.toFixed(3);
      copy.style.transform = "translate3d(0," + ((1 - c) * 46).toFixed(1) + "px,0)";
      var m = clamp((u - 0.68) / 0.1, 0, 1);
      cap.style.opacity = m.toFixed(3);
      cap.style.visibility = m > 0 ? "visible" : "hidden";
      cap.style.transform = "translate3d(0," + ((1 - m) * 14).toFixed(1) + "px,0)";
    }
    // Follow the scroll closely, smoothing out the steps of a mouse wheel.
    function step(now) {
      raf = 0;
      if (!g) return;
      var to = goal(), dt = last ? clamp(now - last, 0, 64) : 16; // a frame's own time can be earlier than the scroll event's
      last = now;
      cur += (to - cur) * (1 - Math.exp(-dt / 55));
      if (Math.abs(to - cur) < 0.0008) cur = to;
      draw(cur);
      if (cur !== to) raf = requestAnimationFrame(step);
    }
    function wake() { if (g) menu(); if (g && !raf && goal() !== cur) { last = 0; raf = requestAnimationFrame(step); } }
    function reset() { measure(); if (g) { cur = goal(); draw(cur); } }
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", reset);
    window.addEventListener("load", reset);
    window.addEventListener("pageshow", function (e) { if (e.persisted) reset(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reset);
    if ("ResizeObserver" in window) new ResizeObserver(reset).observe(stage);
    reset();
  }

  /* A wave edge on its own (the closing band). */
  function waveBand(svg) {
    var f = svg.querySelector(".wv-front"), b = svg.querySelector(".wv-back");
    var pa = Math.random() * 6.28, pb = Math.random() * 6.28, t0 = performance.now(), last = 0, inView = false;
    function frame(now) {
      var t = (now - t0) / 1000;
      b.setAttribute("d", edgePath(t + 0.9, -12, 52, 18, pa + 1.3, pb + 0.7));
      f.setAttribute("d", edgePath(t, 0, 60, 20, pa, pb));
    }
    frame(t0);
    if (reduce) return;
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }).observe(svg);
    (function loop(now) {
      requestAnimationFrame(loop);
      if (document.hidden || !inView || now - last < 32) return;
      last = now; frame(now);
    })(t0);
  }

  /* ---------------- Liquid wipe between pages on the same side ---------------- */
  var wipeSvg = null, wipePath = null, wipeBack = null;
  function ensureWipe() {
    if (wipeSvg) return;
    var NS = "http://www.w3.org/2000/svg";
    wipeSvg = document.createElementNS(NS, "svg");
    wipeSvg.setAttribute("class", "wipe");
    wipeSvg.setAttribute("viewBox", "0 0 1000 1000");
    wipeSvg.setAttribute("preserveAspectRatio", "none");
    wipeSvg.setAttribute("aria-hidden", "true");
    wipeBack = document.createElementNS(NS, "path");
    wipeBack.setAttribute("fill", "#1c6e54");
    wipePath = document.createElementNS(NS, "path");
    wipePath.setAttribute("fill", "#0b3a2d");
    wipeSvg.appendChild(wipeBack); wipeSvg.appendChild(wipePath);
    document.body.appendChild(wipeSvg);
  }
  function wipeShape(cover, t, lag, pA, pB) {
    var w = wave(t, pA, pB), L = [];
    for (var i = 0; i < ROWS; i++) {
      var y = -60 + i * (1120 / (ROWS - 1)), c = cover(i / (ROWS - 1));
      var amp = 20 + 70 * Math.sin(Math.PI * c);
      L.push([1120 - c * 1400 + amp * (w[i] - 0.5) * 2 + lag, y]);
    }
    return "M" + L[0][0].toFixed(1) + " " + L[0][1].toFixed(1) + curve(L) + " L1120 1060 L1120 -60 Z";
  }
  function runWipe(grow, done) {
    ensureWipe();
    wipeSvg.style.display = "block";
    var t0 = performance.now(), pa = Math.random() * 6.28, pb = Math.random() * 6.28;
    (function step(now) {
      var p = clamp((now - t0) / WIPE_MS, 0, 1), t = (now - t0) / 1000;
      var cov = function (u) { return grow ? rowEase(p, u) : 1 - rowEase(p, u); };
      var covB = function (u) { return grow ? rowEase(clamp(p * 1.12, 0, 1), u) : 1 - rowEase(clamp(p * 0.9, 0, 1), u); };
      wipeBack.setAttribute("d", wipeShape(covB, t + 0.9, 0, pa + 1.3, pb + 0.7));
      wipePath.setAttribute("d", wipeShape(cov, t, 30, pa, pb));
      if (p < 1) requestAnimationFrame(step);
      else { if (!grow) wipeSvg.style.display = "none"; if (done) done(); }
    })(t0);
  }
  function isInternal(a, e) {
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if (a.target && a.target !== "_self") return false;
    if (a.hasAttribute("download")) return false;
    var href = a.getAttribute("href") || "";
    if (!href || href.charAt(0) === "#" || /^(mailto:|tel:|javascript:)/i.test(href)) return false;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return false;
    if (path(url.pathname) === path(location.pathname)) return false; // same page, perhaps an anchor
    return url;
  }
  function pageNav() {
    var leaving = false;
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a");
      var url = isInternal(a, e);
      if (!url || reduce || leaving) return;
      var to = sideOf(path(url.pathname));
      e.preventDefault();
      leaving = true;
      // Panel on the other side of the next page: let that page sweep the panel across.
      if (stageNow && to && to !== stageNow.side && wideQ.matches && window.scrollY < window.innerHeight * 0.9 && stageNow.open < 0.08) {
        store(SWEEP_KEY, JSON.stringify({ side: stageNow.side, at: Date.now() }));
        var go = function () { location.href = url.href; };
        if (window.scrollY > 4) { window.scrollTo({ top: 0, behavior: "smooth" }); setTimeout(go, 360); } else go();
        return;
      }
      store(WIPE_KEY, String(Date.now()));
      runWipe(true, function () { location.href = url.href; });
    });
    if (doc.classList.contains("wiping")) {
      take(WIPE_KEY);
      ensureWipe();
      doc.classList.remove("wiping");
      runWipe(false);
    }
    // A page restored from the back cache keeps its last frame: clear what was in flight.
    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      leaving = false;
      if (wipeSvg) wipeSvg.style.display = "none";
      doc.classList.remove("wiping", "sweeping");
    });
  }

  /* ---------------- Card that tilts toward the pointer ---------------- */
  function holo(el) {
    function set(x, y) {
      el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      el.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg");
      el.style.setProperty("--ry", ((x - 0.5) * 14).toFixed(2) + "deg");
    }
    if (reduce) return;
    var zone = el.closest("[data-holo-zone]") || el;
    zone.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var r = el.getBoundingClientRect();
      set(clamp((e.clientX - r.left) / r.width, -0.2, 1.2), clamp((e.clientY - r.top) / r.height, -0.2, 1.2));
      el.classList.add("holo-live");
    });
    zone.addEventListener("pointerleave", function () {
      ["--mx", "--my", "--rx", "--ry"].forEach(function (p) { el.style.removeProperty(p); });
      el.classList.remove("holo-live");
    });
  }

  /* ---------------- The rate card cycles through its three languages ---------------- */
  function cycle(el) {
    var tabs = el.querySelectorAll("[data-tab]"), panes = el.querySelectorAll("[data-pane]"), i = 0, timer = 0;
    function show(n) {
      i = n;
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === n ? "true" : "false"); });
      document.querySelectorAll(".xp-lang").forEach(function (p, k) { p.classList.toggle("on", k === n); });
      panes.forEach(function (p, k) { p.classList.toggle("on", k === n); });
      var stamp = el.querySelector("[data-stamp]");
      if (stamp) { stamp.classList.remove("pop"); void stamp.offsetWidth; stamp.classList.add("pop"); }
    }
    tabs.forEach(function (t, k) {
      t.addEventListener("click", function () { show(k); clearInterval(timer); timer = 0; });
    });
    if (!reduce) timer = setInterval(function () { show((i + 1) % panes.length); }, 3400);
  }

  /* ---------------- A live check that ticks itself off, then starts again ---------------- */
  function liveCheck(el) {
    var steps = el.querySelectorAll("[data-step]"), ring = el.querySelector(".lc-ring-on"), pct = el.querySelector("[data-pct]");
    var n = steps.length, s = 0, C = 2 * Math.PI * 22;
    function draw(done) {
      steps.forEach(function (li, k) { li.classList.toggle("done", k < done); li.classList.toggle("now", k === done); });
      var p = Math.round((done / n) * 100);
      if (ring) ring.style.strokeDashoffset = (C * (1 - done / n)).toFixed(1);
      if (pct) pct.textContent = p + "%";
      el.classList.toggle("is-live", done >= n);
    }
    if (ring) ring.style.strokeDasharray = C.toFixed(1);
    if (reduce) { draw(n); return; }
    draw(0);
    setInterval(function () { s = s >= n + 3 ? 0 : s + 1; draw(Math.min(s, n)); }, 950);
  }

  /* ---------------- Figures that count up when they come into view ---------------- */
  function countUps() {
    var els = document.querySelectorAll("[data-count]");
    function run(el) {
      var to = parseFloat(el.getAttribute("data-count")), t0 = performance.now(), ms = 1300;
      if (reduce) { el.textContent = to; return; }
      (function step(now) {
        var p = clamp((now - t0) / ms, 0, 1);
        el.textContent = Math.round(to * easeOut(p));
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }
    if (!("IntersectionObserver" in window)) { els.forEach(run); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.6 });
    els.forEach(function (e) { if (!reduce) e.textContent = "0"; io.observe(e); });
  }

  /* ---------------- Reveal on scroll ---------------- */
  function reveals() {
    var els = document.querySelectorAll("[data-reveal]");
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------------- Words that light up as they scroll in ---------------- */
  function lightWords(el) {
    var text = el.textContent.trim().replace(/\s+/g, " ");
    var accent = (el.getAttribute("data-words") || "").split("|").filter(Boolean);
    var words = text.split(" ");
    // Screen readers get the sentence once, from a hidden copy; the animated words are decoration.
    var plain = document.createElement("span");
    plain.className = "sr";
    plain.textContent = text;
    el.innerHTML = words.map(function (w, i) {
      var ac = accent.indexOf(w.replace(/[.,]/g, "")) >= 0 ? " ac" : "";
      return '<span class="lw' + ac + '" aria-hidden="true" style="--i:' + (i / words.length).toFixed(3) + '">' + w + "</span> ";
    }).join("");
    el.insertBefore(plain, el.firstChild);
    var native = window.CSS && CSS.supports && CSS.supports("animation-timeline: view()");
    if (reduce || native) { if (reduce) el.classList.add("lw-all"); return; }
    var spans = el.querySelectorAll(".lw"), n = spans.length, ticking = false;
    function update() {
      ticking = false;
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1);
      var lit = p * n * 1.15;
      spans.forEach(function (s, k) { s.style.opacity = (0.14 + 0.86 * clamp(lit - k, 0, 1)).toFixed(2); });
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------------- Service rows: a preview that follows the pointer ---------------- */
  function peek(list) {
    var box = list.querySelector(".peek");
    if (!box || reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var x = 0, y = 0, tx = 0, ty = 0, cx = -1, cy = -1, on = false, fresh = true, raf = 0;
    function loop() {
      x += (tx - x) * 0.16; y += (ty - y) * 0.16;
      box.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + ((tx - x) * 0.04).toFixed(2) + "deg)";
      raf = on || Math.abs(tx - x) > 0.5 ? requestAnimationFrame(loop) : 0;
    }
    function aim() {
      if (cx < 0) return;
      var r = list.getBoundingClientRect();
      tx = cx - r.left - 150; ty = cy - r.top - 105;
      if (fresh) { x = tx; y = ty; fresh = false; }
    }
    function track(e) { cx = e.clientX; cy = e.clientY; aim(); }
    list.querySelectorAll("[data-peek]").forEach(function (row) {
      row.addEventListener("mouseenter", function (e) {
        var id = row.getAttribute("data-peek");
        box.querySelectorAll("[data-peek-pane]").forEach(function (p) { p.classList.toggle("on", p.getAttribute("data-peek-pane") === id); });
        if (!on) fresh = true;
        track(e);
        box.classList.add("show"); on = true;
        if (!raf) raf = requestAnimationFrame(loop);
      });
      row.addEventListener("mouseleave", function () { box.classList.remove("show"); on = false; });
    });
    list.addEventListener("mousemove", track);
    window.addEventListener("scroll", function () { if (on) aim(); }, { passive: true });
  }

  /* ---------------- A bar that slides under the chosen item ---------------- */
  function slideTo(bar, el) {
    if (!el) { bar.style.opacity = "0"; return; }
    bar.style.opacity = "1";
    bar.style.transform = "translate3d(" + el.offsetLeft + "px,0,0) scaleX(" + el.offsetWidth + ")";
  }
  function navLine() {
    var nav = document.querySelector(".nav"), bar = nav && nav.querySelector(".nav-line");
    if (!bar) return;
    var cur = nav.querySelector('[aria-current="page"]');
    function home() { slideTo(bar, cur); }
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("mouseenter", function () { slideTo(bar, a); });
      a.addEventListener("focus", function () { slideTo(bar, a); });
    });
    nav.addEventListener("mouseleave", home);
    nav.addEventListener("focusout", function () { setTimeout(function () { if (!nav.contains(document.activeElement)) home(); }, 0); });
    window.addEventListener("resize", home);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(home);
    home();
  }
  function tabs(box) {
    var list = box.querySelector('[role="tablist"]'), bar = list.querySelector(".tab-line");
    var ts = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function pick(t, focus) {
      ts.forEach(function (x) {
        var on = x === t;
        x.setAttribute("aria-selected", on ? "true" : "false");
        x.tabIndex = on ? 0 : -1;
        var p = document.getElementById(x.getAttribute("aria-controls"));
        if (p) { p.hidden = !on; if (on) { p.classList.remove("swap"); void p.offsetWidth; p.classList.add("swap"); } }
      });
      if (focus) t.focus();
      slideTo(bar, t);
      var prog = box.querySelector("[data-progress]");
      if (prog) prog.style.setProperty("--p", "0");
      requestAnimationFrame(function () { window.dispatchEvent(new Event("scroll")); });
    }
    ts.forEach(function (t, i) {
      t.addEventListener("click", function () { pick(t, false); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, j = -1;
        if (k === "ArrowRight") j = (i + 1) % ts.length;
        else if (k === "ArrowLeft") j = (i - 1 + ts.length) % ts.length;
        else if (k === "Home") j = 0;
        else if (k === "End") j = ts.length - 1;
        if (j >= 0) { e.preventDefault(); pick(ts[j], true); }
      });
    });
    var start = ts.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0] || ts[0];
    slideTo(bar, start);
    window.addEventListener("resize", function () { slideTo(bar, list.querySelector('[aria-selected="true"]')); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { slideTo(bar, list.querySelector('[aria-selected="true"]')); });
  }

  /* ---------------- Which way fits: a 30-second picker ---------------- */
  var KINDS = {
    clinic: "Clinic, lab or hospital", salon: "Salon or beauty", classes: "Coaching or hobby classes", food: "Cafe, food or bakery",
    gym: "Gym, yoga or sports", shop: "Shop or boutique", home: "Repairs and home services", startup: "Startup or growing team",
  };
  var SERVICES = {
    self: { n: "AI", t: "Build it yourself" },
    clinics: { n: "01", t: "Clinic compliance page", href: "/clinics", need: "Clinic page" },
    websites: { n: "02", t: "Website, built for you", href: "/websites", need: "Website" },
    apps: { n: "03", t: "Web app", href: "/web-apps", need: "Web app" },
    payments: { n: "04", t: "Razorpay payments", href: "/payments", need: "Payments" },
  };
  function fit(box) {
    var state = { kind: null, hands: null, pay: null, logins: null };
    var out = box.querySelector("[data-fit-out]"), mail = box.querySelector("[data-fit-mail]");
    var price = box.getAttribute("data-price") || "", open = box.getAttribute("data-open") === "yes";
    function press(group, btn) {
      box.querySelectorAll('[data-' + group + ']').forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
    }
    box.querySelectorAll("[data-kind]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-kind");
        state.kind = state.kind === k ? null : k;
        press("kind", state.kind ? b : null);
        render();
      });
    });
    box.querySelectorAll("[data-q]").forEach(function (b) {
      b.addEventListener("click", function () {
        var q = b.getAttribute("data-q"), v = b.getAttribute("data-v") === "yes";
        state[q] = state[q] === v ? null : v;
        box.querySelectorAll('[data-q="' + q + '"]').forEach(function (x) {
          x.setAttribute("aria-pressed", state[q] !== null && (x.getAttribute("data-v") === "yes") === state[q] ? "true" : "false");
        });
        render();
      });
    });
    function render() {
      var picks = [], why = {}, small = state.kind && state.kind !== "startup", ours = false;
      // The site maker takes no online payments and gives customers no logins, so either of those means work by hand.
      if (small && !state.pay && !state.logins && state.hands !== false) {
        picks.push("self");
        why.self = (open ? "Give your prices and timings, and AI builds the site while you watch. " : "Building opens soon. Leave your name and you hear from us that day. ") + price;
      } else if (small) {
        ours = true;
        if (state.kind === "clinic") { picks.push("clinics"); why.clinics = "Rates in Marathi, Hindi and English, the itemised-bill promise and a privacy notice for the new clinic rules."; }
        else { picks.push("websites"); why.websites = "Pages for what you do, with call, WhatsApp and directions on each one. You get a written quote first."; }
      }
      if (state.kind === "startup" || state.logins) { ours = true; picks.push("apps"); why.apps = state.kind === "startup" ? "Logins, a database and dashboards for the product or tool you need." : "Logins for staff or customers, so bookings, orders or records live in one place."; }
      if (state.pay) { ours = true; picks.push("payments"); why.payments = "UPI, cards and netbanking on your site, paid straight into your bank through Razorpay."; }
      if (!picks.length) {
        out.innerHTML = '<p class="fit-empty">Pick your kind of business to see where we would start.</p>';
        mail.hidden = true;
        return;
      }
      out.innerHTML = '<p class="fit-lead">We would start with ' + (picks.length === 1 ? "this" : "these") + ":</p>" + picks.map(function (k, i) {
        var s = SERVICES[k], href = k === "self" ? (open ? "/register" : "/interest") + "?trade=" + state.kind : s.href;
        return '<a class="fit-card' + (k === "self" ? " fit-self" : "") + '" href="' + href + '" style="--d:' + i * 70 + 'ms"><span class="fit-n">' + s.n + '</span><span class="fit-t">' + s.t + '</span><span class="fit-w">' + why[k] + '</span><span class="fit-go" aria-hidden="true">&rarr;</span></a>';
      }).join("");
      var lines = ["Business type: " + (KINDS[state.kind] || "not chosen")];
      if (state.hands !== null) lines.push("Happy to build it myself: " + (state.hands ? "yes" : "no"));
      if (state.pay !== null) lines.push("Want online payments: " + (state.pay ? "yes" : "no"));
      if (state.logins !== null) lines.push("Staff or customers need logins: " + (state.logins ? "yes" : "no"));
      mail.href = "/enquire?need=" + encodeURIComponent(picks.filter(function (k) { return SERVICES[k].need; }).map(function (k) { return SERVICES[k].need; }).join(",")) + "&about=" + encodeURIComponent(lines.join("\n"));
      mail.hidden = !ours;
    }
    render();
  }

  /* ---------------- Enquiry form: sends straight to our inbox ---------------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function enquiry(form) {
    var f = form.elements, card = form.parentNode, done = card.querySelector(".enq-done");
    var send = form.querySelector(".enq-send"), label = form.querySelector(".enq-label"), formErr = form.querySelector(".form-err");
    var chips = Array.prototype.slice.call(form.querySelectorAll("[data-need]"));
    var params = new URLSearchParams(location.search);
    var want = (params.get("need") || "").split(",");
    chips.forEach(function (b) {
      if (want.indexOf(b.getAttribute("data-need")) > -1) b.setAttribute("aria-pressed", "true");
      b.addEventListener("click", function () { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true"); });
    });
    var about = params.get("about");
    if (about) f.message.value = about.slice(0, 1500) + "\n\n";
    var from = "";
    try { var ref = new URL(document.referrer); if (ref.host === location.host) from = ref.pathname; } catch (x) { /* no referrer */ }

    function fieldErr(name, msg) {
      var input = f[name], p = form.querySelector("#e-" + name);
      if (p) p.textContent = msg || "";
      if (msg) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
      return !msg;
    }
    ["name", "email", "message"].forEach(function (n) {
      f[n].addEventListener("input", function () { if (f[n].getAttribute("aria-invalid")) check(n); });
      f[n].addEventListener("blur", function () { if (f[n].value.trim()) check(n); });
    });
    function check(n) {
      var v = f[n].value.trim();
      if (n === "name") return fieldErr("name", v ? "" : "Please add your name.");
      if (n === "email") return fieldErr("email", !v ? "Please add your email, so we can reply." : EMAIL_RE.test(v) ? "" : "That email address doesn't look right.");
      return fieldErr("message", v.length >= 10 ? "" : "Please tell us a little about what you need.");
    }
    function busy(on) {
      form.classList.toggle("sending", on);
      send.disabled = on;
      label.textContent = on ? "Sending" : "Send enquiry";
    }
    function fail(msg) {
      busy(false);
      var body = "Name: " + f.name.value.trim() + "\nBusiness: " + f.business.value.trim() + "\nPhone: " + f.phone.value.trim() + "\n\n" + f.message.value.trim();
      formErr.innerHTML = "";
      formErr.appendChild(document.createTextNode(msg + " "));
      var a = document.createElement("a");
      a.href = "mailto:support@proveo.in?subject=" + encodeURIComponent("Enquiry from proveo.in") + "&body=" + encodeURIComponent(body);
      a.textContent = "Send it by email instead";
      formErr.appendChild(a);
      formErr.hidden = false;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.classList.contains("sending")) return;
      formErr.hidden = true;
      var ok = ["name", "email", "message"].map(check), first = ["name", "email", "message"][ok.indexOf(false)];
      if (first) { f[first].focus(); return; }
      busy(true);
      var payload = {
        name: f.name.value, business: f.business.value, email: f.email.value, phone: f.phone.value,
        message: f.message.value, company_site: f.company_site.value, page: from,
        needs: chips.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; }).map(function (b) { return b.getAttribute("data-need"); }),
      };
      // A test copy shows the last step without sending anything.
      if (form.getAttribute("data-api") === "none") { setTimeout(sent, 700); return; }
      var ctrl = "AbortController" in window ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      fetch(form.getAttribute("data-api"), {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined,
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.ok, error: j.error }; });
      }).then(function (res) {
        clearTimeout(timer);
        if (!res.ok) return fail(res.error || "We couldn't send your enquiry just now.");
        sent();
      }).catch(function () {
        clearTimeout(timer);
        fail("We couldn't reach our server just now.");
      });
    });
    function sent() {
        var first = f.name.value.trim().split(/\s+/)[0];
        done.querySelector("[data-done-name]").textContent = first ? ", " + first : "";
        done.querySelector("[data-done-email]").textContent = f.email.value.trim();
        form.hidden = true;
        done.hidden = false;
        card.classList.add("is-done");
        done.focus();
        if (done.getBoundingClientRect().top < 80) done.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    }
  }

  /* ---------------- Scroll-linked values ---------------- */
  function scrollLinked() {
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-progress], [data-tilt-in]"));
    var header = document.querySelector(".site-header"), cta = document.querySelector(".mcta");
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight, y = window.scrollY;
      if (header) header.classList.toggle("solid", y > 24);
      if (cta) {
        var nearEnd = y + vh > document.documentElement.scrollHeight - 900;
        var show = y > Math.max(vh * 0.8, openEnd + vh * 0.5) && !nearEnd;
        cta.classList.toggle("show", show);
        if (show) cta.removeAttribute("inert"); else cta.setAttribute("inert", "");
      }
      if (reduce) return;
      items.forEach(function (el) {
        if (el.offsetParent === null) return;
        var r = el.getBoundingClientRect();
        var p = clamp((vh * 0.9 - r.top) / (r.height * 0.9 + vh * 0.25), 0, 1);
        el.style.setProperty("--p", p.toFixed(3));
      });
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------------- Buttons that lean toward the pointer ---------------- */
  function magnets() {
    if (reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    document.querySelectorAll("[data-magnet]").forEach(function (b) {
      b.addEventListener("mousemove", function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) / r.width, dy = (e.clientY - r.top - r.height / 2) / r.height;
        b.style.transform = "translate(" + (dx * 10).toFixed(1) + "px," + (dy * 8).toFixed(1) + "px)";
      });
      b.addEventListener("mouseleave", function () { b.style.transform = ""; });
    });
  }

  /* ---------------- Cards: a soft light that follows the pointer ---------------- */
  function spotlights() {
    if (reduce) return;
    document.querySelectorAll(".card, .plan, .fit-box, .enq-card, .way").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--cx", (e.clientX - r.left) + "px");
        c.style.setProperty("--cy", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---------------- Someone who is signed in ----------------
     Most pages are ready-made files and can't know. The owner's own pages leave a mark in this browser, and the menu
     then says "My sites". It opens nothing by itself: the sign-in is checked where the sites are. */
  function signedIn() {
    var yes = false;
    try { yes = localStorage.getItem("proveo-owner") === "1"; } catch (x) { /* private mode */ }
    if (yes) document.querySelectorAll("a[data-signin]").forEach(function (a) { a.href = "/my"; a.textContent = "My sites"; });
  }

  /* ---------------- Small things ---------------- */
  function smalls() {
    document.querySelectorAll("[data-copy]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.getAttribute("data-copy"), o = b.textContent;
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () {
          b.textContent = "Copied"; b.classList.add("done");
          setTimeout(function () { b.textContent = o; b.classList.remove("done"); }, 1600);
        }, function () {});
      });
    });
    document.addEventListener("click", function (e) {
      var m = document.querySelector("details.menu[open]");
      if (m && !m.contains(e.target)) m.removeAttribute("open");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var m = document.querySelector("details.menu[open]");
      if (m) { m.removeAttribute("open"); m.querySelector("summary").focus(); }
    });
  }

  function init() {
    doc.classList.add("js");
    document.querySelectorAll("[data-year]").forEach((y) => { y.textContent = String(Math.max(+y.textContent, new Date().getFullYear())); });
    pageNav();
    document.querySelectorAll(".lstage[data-side]").forEach(liquidStage);
    doc.classList.remove("sweeping");
    document.querySelectorAll("[data-expand]").forEach(expandHero);
    document.querySelectorAll("[data-wave]").forEach(waveBand);
    document.querySelectorAll("[data-holo]").forEach(holo);
    document.querySelectorAll("[data-cycle]").forEach(cycle);
    document.querySelectorAll("[data-live]").forEach(liveCheck);
    document.querySelectorAll("[data-words]").forEach(lightWords);
    document.querySelectorAll("[data-peek-list]").forEach(peek);
    document.querySelectorAll("[data-tabs]").forEach(tabs);
    document.querySelectorAll("[data-fit]").forEach(fit);
    document.querySelectorAll("[data-enquiry]").forEach(enquiry);
    countUps();
    signedIn();
    navLine();
    reveals();
    scrollLinked();
    magnets();
    spotlights();
    smalls();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
