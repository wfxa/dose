// Home page motion: reading progress, a top bar that tucks away, headings that rise word by word,
// kickers that decode like a label printer, a cursor spotlight and tilting bottle in the hero,
// and slow parallax on the big section numbers. Everything stops for reduced motion.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // extra layers
  const spot = document.createElement("div"); spot.className = "home-spot"; document.body.prepend(spot);
  const bar = document.createElement("div"); bar.className = "home-progress"; bar.setAttribute("aria-hidden", "true"); document.body.appendChild(bar);

  // top bar + progress + parallax, all from one scroll handler
  const top = $(".top"), nums = $$(".secno");
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : 0);
    if (top) {
      top.classList.toggle("scrolled", y > 12);
      // hide while scrolling down past the hero, show again on any scroll up
      if (!reduce) top.classList.toggle("away", y > 500 && y > lastY + 4 && !top.contains(document.activeElement));
      if (y < lastY - 4) top.classList.remove("away");
    }
    if (!reduce) nums.forEach((n) => { const r = n.parentElement.getBoundingClientRect(); n.style.setProperty("--par", Math.max(-40, Math.min(40, Math.round((r.top - innerHeight / 2) * -0.04))) + "px"); });
    lastY = y;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // background: twinkling stars that drift with the scroll, and now and then a shooting star with a red tail
  (() => {
    const cv = document.createElement("canvas"); cv.className = "home-stars"; cv.setAttribute("aria-hidden", "true"); document.body.prepend(cv);
    const g = cv.getContext("2d"); let W, H, dpr, stars = [], shoot = null, nextShot = performance.now() + 3000, raf;
    const size = () => {
      dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(220, Math.round((W * H) / 7000));
      stars = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H * 3, r: Math.random() < 0.08 ? 1.3 + Math.random() * 0.6 : 0.3 + Math.random() * 0.9, d: 0.15 + Math.random() * 0.85, t: Math.random() * 6.28, s: 0.4 + Math.random() * 1.6 }));
    };
    const draw = (now) => {
      g.clearRect(0, 0, W, H);
      const sy = scrollY;
      for (const st of stars) {
        // far stars (small d) move less with the scroll than near ones
        const y = (((st.y - sy * st.d * 0.25) % (H * 3)) + H * 3) % (H * 3); if (y > H) continue;
        const a = reduce ? 0.6 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(st.t + now * 0.001 * st.s));
        g.globalAlpha = a * (0.4 + st.d * 0.6); g.fillStyle = "#fff"; g.beginPath(); g.arc(st.x, y, st.r, 0, 6.283); g.fill();
        if (st.r > 1.3) { g.globalAlpha = a * 0.15; g.beginPath(); g.arc(st.x, y, st.r * 4, 0, 6.283); g.fill(); }
      }
      if (!reduce) {
        if (!shoot && now > nextShot) { const fromLeft = Math.random() < 0.5; shoot = { x: fromLeft ? Math.random() * W * 0.5 : W * 0.5 + Math.random() * W * 0.5, y: Math.random() * H * 0.4, vx: (fromLeft ? 1 : -1) * (7 + Math.random() * 4), vy: 2.5 + Math.random() * 2, life: 0 }; }
        if (shoot) {
          shoot.life++; shoot.x += shoot.vx; shoot.y += shoot.vy;
          const tail = 14, fade = Math.min(1, shoot.life / 8) * Math.max(0, 1 - shoot.life / 70);
          const grd = g.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * tail, shoot.y - shoot.vy * tail);
          grd.addColorStop(0, `rgba(255,255,255,${fade})`); grd.addColorStop(0.3, `rgba(224,36,63,${fade * 0.7})`); grd.addColorStop(1, "rgba(224,36,63,0)");
          g.globalAlpha = 1; g.strokeStyle = grd; g.lineWidth = 1.6; g.lineCap = "round"; g.beginPath(); g.moveTo(shoot.x, shoot.y); g.lineTo(shoot.x - shoot.vx * tail, shoot.y - shoot.vy * tail); g.stroke();
          if (shoot.life > 70 || shoot.x < -200 || shoot.x > W + 200 || shoot.y > H + 100) { shoot = null; nextShot = now + 5000 + Math.random() * 9000; }
        }
      }
      g.globalAlpha = 1;
    };
    const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
    size(); addEventListener("resize", size);
    if (reduce) { draw(0); addEventListener("scroll", () => draw(0), { passive: true }); addEventListener("resize", () => draw(0)); }
    else { raf = requestAnimationFrame(loop); document.addEventListener("visibilitychange", () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(loop); }); }
  })();

  if (reduce || !("IntersectionObserver" in window)) return;

  // headings rise in word by word as they scroll into view
  const rise = (el) => {
    if (el.dataset.risen) return; el.dataset.risen = 1;
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.innerHTML = words.map((w, i) => `<span class="rw" aria-hidden="true" style="transition-delay:${i * 70}ms">${w.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</span>`).join(" ");
    el.classList.add("rise");
  };
  // kickers print in like a label printer: scrambled characters settle into the text
  const GLYPHS = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789#/·";
  const decode = (el) => {
    const node = [...el.childNodes].reverse().find((n) => n.nodeType === 3 && n.textContent.trim()); if (!node) return;
    const final = node.textContent; let f = 0;
    const step = () => {
      f++; const done = Math.floor(f / 2);
      node.textContent = [...final].map((c, i) => (c === " " || i < done ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
      if (done < final.length) setTimeout(step, 28); else node.textContent = final;
    };
    step();
  };
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    if (!en.isIntersecting) return; const el = en.target; io.unobserve(el);
    if (el.classList.contains("rise")) el.classList.add("in");
    else if (el.classList.contains("fadeup")) el.classList.add("in");
    else if (el.classList.contains("kicker")) decode(el);
  }), { rootMargin: "0px 0px -10% 0px" });
  $$("section h2").forEach((h) => { if (h.closest(".cta-box")) return; rise(h); io.observe(h); });
  $$("section .kicker").forEach((k) => io.observe(k));
  $$(".sub, .mix, .mixbar, .facts, .shelf, .cta-box, .fresh").forEach((el, i) => { el.classList.add("fadeup"); el.style.transitionDelay = (el.matches(".sub") ? 120 : 60) + "ms"; io.observe(el); });


  // showcase: the tile glow follows the cursor, the Discord timer ticks, and the stats line draws when seen
  $$(".tile").forEach((tl) => tl.addEventListener("pointermove", (e) => { const r = tl.getBoundingClientRect(); tl.style.setProperty("--mx", e.clientX - r.left + "px"); tl.style.setProperty("--my", e.clientY - r.top + "px"); }));
  // lyrics: step one line every 2 seconds, lighting the current one
  const lyr = $(".lyrin"); if (lyr) { const ps = [...lyr.children]; let li = 0; const show = () => { lyr.style.setProperty("--li", li); ps.forEach((p, k) => p.classList.toggle("on", k === li)); }; show(); setInterval(() => { li = (li + 1) % (ps.length - 1); show(); }, 2000); }
  const tick = $(".tick"); if (tick) { let s = Number(tick.dataset.start) || 0; setInterval(() => { s++; tick.textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }, 1000); }
  const sio = new IntersectionObserver((es) => es.forEach((en) => { en.target.style.animationPlayState = en.isIntersecting ? "running" : "paused"; }));
  $$(".spark .line, .spark .area, .rbar i, .top i").forEach((el) => { el.style.animationPlayState = "paused"; sio.observe(el); });

  // hero: a spotlight follows the cursor across the display case, and the bottle tilts toward it
  const cab = $(".cabinet"), bottle = $(".bottle");
  if (cab && !coarse) {
    cab.addEventListener("pointermove", (e) => {
      const r = cab.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      cab.style.setProperty("--sx", (x * 100).toFixed(1) + "%"); cab.style.setProperty("--sy", (y * 100).toFixed(1) + "%");
      if (bottle) { bottle.style.setProperty("--ry", ((x - 0.5) * 18).toFixed(1) + "deg"); bottle.style.setProperty("--rx2", ((0.5 - y) * 12).toFixed(1) + "deg"); }
    });
    cab.addEventListener("pointerleave", () => { if (bottle) { bottle.style.setProperty("--ry", "0deg"); bottle.style.setProperty("--rx2", "0deg"); } });
  }
})();
