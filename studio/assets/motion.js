/* Proveo Studio motion.
   Ideas carried over from the liquid V2 look: a navy panel with a slowly moving wavy edge that bulges
   toward the pointer, a liquid wipe between pages (the middle of the edge leads, top and bottom follow),
   a card that tilts toward the pointer with a foil sheen, words that light up as they scroll in.
   Everything stops for people who ask for reduced motion. No libraries. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wideQ = window.matchMedia("(min-width: 1024px)");
  var ROWS = 14;
  var WIPE_KEY = "studio-wipe";
  var WIPE_MS = 680;

  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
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

  /* ---------------- Liquid hero panel ---------------- */
  function liquidStage(stage) {
    var front = stage.querySelector(".lq-front"), back = stage.querySelector(".lq-back");
    var edgeF = stage.querySelector(".lq-edge-front"), edgeB = stage.querySelector(".lq-edge-back");
    var base = parseFloat(stage.getAttribute("data-liquid")) || 540; // inner edge, in 0..1000 units
    var pa = Math.random() * 6.28, pb = Math.random() * 6.28, t0 = performance.now();
    var mouse = { near: 0, want: 0, my: 500 }, last = 0, inView = true;
    // Arrival: the panel swells in from the right edge once, then settles into its slow waves.
    var arrive = reduce ? null : { t0: t0, ms: 1100 };

    function shape(t, out, near, my, pA, pB) {
      var w = wave(t, pA, pB), L = [], i, grow = 0;
      if (arrive) {
        var p = clamp((performance.now() - arrive.t0) / arrive.ms, 0, 1);
        grow = p;
        if (p >= 1) arrive = null;
      } else grow = 1;
      for (i = 0; i < ROWS; i++) {
        var y = -60 + i * (1120 / (ROWS - 1)), u = i / (ROWS - 1);
        var g = arrive ? rowEase(grow, u) : 1;
        var bump = arrive ? Math.sin(Math.PI * g) : 0;
        var amp = 20 + 60 * bump;
        var x = 1100 - (1100 - base) * g + amp * (w[i] - 0.5) * 2 - out;
        if (near > 0.001) x -= Math.exp(-Math.pow((y - my) / 150, 2)) * 36 * near;
        L.push([x, y]);
      }
      return "M" + L[0][0].toFixed(1) + " " + L[0][1].toFixed(1) + curve(L) + " L1120 1060 L1120 -60 Z";
    }
    function edge(t, phase, mid, amp, pA, pB) {
      var w = wave(t, pA, pB);
      var pts = w.map(function (v, i) { return [(i * 1000) / (ROWS - 1), mid + amp * (v - 0.5) * 2 + phase]; });
      return "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1) + curve(pts) + " L1000 100 L0 100 Z";
    }
    function frame(now) {
      var t = (now - t0) / 1000;
      if (wideQ.matches) {
        mouse.near += (mouse.want - mouse.near) * 0.12;
        front.setAttribute("d", shape(t, 0, mouse.near, mouse.my, pa, pb));
        back.setAttribute("d", shape(t + 0.9, 18, mouse.near, mouse.my, pa + 1.3, pb + 0.7));
      } else if (edgeF) {
        edgeB.setAttribute("d", edge(t + 0.9, -12, 52, 18, pa + 1.3, pb + 0.7));
        edgeF.setAttribute("d", edge(t, 0, 58, 20, pa, pb));
      }
    }
    stage.addEventListener("mousemove", function (e) {
      if (reduce) return;
      var r = stage.getBoundingClientRect();
      var mx = ((e.clientX - r.left) / r.width) * 1000;
      mouse.my = ((e.clientY - r.top) / r.height) * 1000;
      mouse.want = Math.abs(mx - base) > 220 ? 0 : 1;
    });
    stage.addEventListener("mouseleave", function () { mouse.want = 0; });
    if (reduce) { frame(t0 + 4000); wideQ.addEventListener("change", function () { frame(performance.now()); }); return; }
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }).observe(stage);
    (function loop(now) {
      requestAnimationFrame(loop);
      if (document.hidden) return;
      var busy = arrive || mouse.near > 0.01 || mouse.want > 0;
      if (!busy && !inView) return;
      if (!busy && now - last < 32) return;
      last = now;
      frame(now);
    })(t0);
  }

  /* A wave edge on its own (the closing band and phones). */
  function waveBand(svg) {
    var f = svg.querySelector(".wv-front"), b = svg.querySelector(".wv-back");
    var pa = Math.random() * 6.28, pb = Math.random() * 6.28, t0 = performance.now(), last = 0, inView = false;
    function edge(t, phase, mid, amp, pA, pB) {
      var w = wave(t, pA, pB);
      var pts = w.map(function (v, i) { return [(i * 1000) / (ROWS - 1), mid + amp * (v - 0.5) * 2 + phase]; });
      return "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1) + curve(pts) + " L1000 100 L0 100 Z";
    }
    function frame(now) {
      var t = (now - t0) / 1000;
      b.setAttribute("d", edge(t + 0.9, -12, 52, 18, pa + 1.3, pb + 0.7));
      f.setAttribute("d", edge(t, 0, 60, 20, pa, pb));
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

  /* ---------------- Liquid wipe between pages ---------------- */
  var wipeSvg = null, wipePath = null, wipeBack = null;
  function ensureWipe() {
    if (wipeSvg) return;
    wipeSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    wipeSvg.setAttribute("class", "wipe");
    wipeSvg.setAttribute("viewBox", "0 0 1000 1000");
    wipeSvg.setAttribute("preserveAspectRatio", "none");
    wipeSvg.setAttribute("aria-hidden", "true");
    wipeBack = document.createElementNS("http://www.w3.org/2000/svg", "path");
    wipeBack.setAttribute("fill", "#1a6b52");
    wipePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    wipePath.setAttribute("fill", "#0b3a2d");
    wipeSvg.appendChild(wipeBack); wipeSvg.appendChild(wipePath);
    document.body.appendChild(wipeSvg);
  }
  function wipeShape(cover, t, lag, pA, pB) {
    var w = wave(t, pA, pB), L = [];
    for (var i = 0; i < ROWS; i++) {
      var y = -60 + i * (1120 / (ROWS - 1)), u = i / (ROWS - 1);
      var c = cover(u);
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
    if (url.pathname === location.pathname) return false; // same page, perhaps an anchor
    return url;
  }
  function wipeNav() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a");
      var url = isInternal(a, e);
      if (!url || reduce) return;
      e.preventDefault();
      try { sessionStorage.setItem(WIPE_KEY, String(Date.now())); } catch (x) { /* private mode */ }
      runWipe(true, function () { location.href = url.href; });
    });
    var arrived = doc.classList.contains("wiping");
    if (arrived) {
      try { sessionStorage.removeItem(WIPE_KEY); } catch (x) { /* nothing */ }
      ensureWipe();
      doc.classList.remove("wiping");
      runWipe(false);
    }
    // A page restored from the back cache keeps its last frame: clear a closed wipe.
    window.addEventListener("pageshow", function (e) {
      if (e.persisted && wipeSvg) { wipeSvg.style.display = "none"; doc.classList.remove("wiping"); }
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
    // Phones: follow the tilt of the device where the browser allows it without asking.
    var D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission !== "function" && window.matchMedia("(pointer: coarse)").matches) {
      window.addEventListener("deviceorientation", function (e) {
        if (e.gamma == null || e.beta == null) return;
        el.classList.add("holo-live");
        set(clamp((e.gamma + 30) / 60, 0, 1), clamp((e.beta - 20) / 60, 0, 1));
      });
    }
  }

  /* ---------------- The rate card cycles through its three languages ---------------- */
  function cycle(el) {
    var tabs = el.querySelectorAll("[data-tab]"), panes = el.querySelectorAll("[data-pane]"), i = 0, timer = 0;
    function show(n) {
      i = n;
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === n ? "true" : "false"); });
      panes.forEach(function (p, k) { p.classList.toggle("on", k === n); });
      var stamp = el.querySelector("[data-stamp]");
      if (stamp) { stamp.classList.remove("pop"); void stamp.offsetWidth; stamp.classList.add("pop"); }
    }
    tabs.forEach(function (t, k) {
      t.addEventListener("click", function () { show(k); clearInterval(timer); timer = 0; });
    });
    if (!reduce) timer = setInterval(function () { show((i + 1) % panes.length); }, 3200);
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
    el.setAttribute("aria-label", text);
    var words = text.split(" ");
    el.innerHTML = words.map(function (w, i) {
      return '<span class="lw" aria-hidden="true" style="--i:' + (i / words.length).toFixed(3) + '">' + w + "</span> ";
    }).join("");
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

  /* ---------------- Scroll-linked values ---------------- */
  function scrollLinked() {
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-progress], [data-tilt-in]"));
    var header = document.querySelector(".site-header");
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      if (header) header.classList.toggle("solid", window.scrollY > 24);
      if (reduce) return;
      items.forEach(function (el) {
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
    document.querySelectorAll(".card, .plan").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--cx", (e.clientX - r.left) + "px");
        c.style.setProperty("--cy", (e.clientY - r.top) + "px");
      });
    });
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
    wipeNav();
    document.querySelectorAll("[data-liquid]").forEach(liquidStage);
    document.querySelectorAll("[data-wave]").forEach(waveBand);
    document.querySelectorAll("[data-holo]").forEach(holo);
    document.querySelectorAll("[data-cycle]").forEach(cycle);
    document.querySelectorAll("[data-words]").forEach(lightWords);
    document.querySelectorAll("[data-peek-list]").forEach(peek);
    reveals();
    scrollLinked();
    magnets();
    spotlights();
    smalls();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
