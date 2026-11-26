/* Marta Álvarez — interactions (vanilla JS, no dependencies) */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Floating nav: hide on scroll down, show on scroll up ---------- */
  const nav = document.getElementById("nav");
  let lastY = 0;
  addEventListener("scroll", () => {
    const y = scrollY;
    nav.classList.toggle("is-scrolled", y > 40);
    nav.classList.toggle("is-hidden", y > lastY && y > 400 && drawer.hidden);
    lastY = y;
  }, { passive: true });

  /* ---------- Mobile drawer ---------- */
  const menuBtn = document.getElementById("menuBtn");
  const drawer = document.getElementById("drawer");
  const setDrawer = (open) => {
    drawer.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? "Close" : "Menu";
    document.body.style.overflow = open ? "hidden" : "";
  };
  menuBtn.addEventListener("click", () => setDrawer(drawer.hidden));
  drawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setDrawer(false)));

  /* ---------- Hero: animated topographic contour lines ---------- */
  const canvas = document.getElementById("topo");
  const ctx = canvas.getContext("2d");
  let W, H, t = 0;
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.offsetWidth; H = canvas.offsetHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const field = (x, y, t) =>
    Math.sin(x * 0.0045 + t * 0.6) * Math.cos(y * 0.006 - t * 0.4) +
    0.6 * Math.sin((x + y) * 0.003 + t * 0.3) +
    0.4 * Math.cos(Math.hypot(x - W * 0.75, y - H * 0.3) * 0.008 - t * 0.5);

  // marching squares on a coarse grid
  const drawTopo = () => {
    ctx.clearRect(0, 0, W, H);
    const s = 14, cols = Math.ceil(W / s) + 1, rows = Math.ceil(H / s) + 1;
    const g = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) g[j * cols + i] = field(i * s, j * s, t);
    const levels = [-1.4, -1.0, -0.6, -0.2, 0.2, 0.6, 1.0, 1.4];
    levels.forEach((lv, k) => {
      ctx.beginPath();
      ctx.strokeStyle = k === 5 ? "rgba(201,242,58,.55)" : "rgba(237,232,221,.16)";
      ctx.lineWidth = k === 5 ? 1.2 : 1;
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const a = g[j * cols + i], b = g[j * cols + i + 1], c = g[(j + 1) * cols + i + 1], d = g[(j + 1) * cols + i];
          const idx = (a > lv) * 8 + (b > lv) * 4 + (c > lv) * 2 + (d > lv);
          if (idx === 0 || idx === 15) continue;
          const x = i * s, y = j * s;
          const lerp = (p, q) => (lv - p) / (q - p);
          const top = [x + s * lerp(a, b), y], right = [x + s, y + s * lerp(b, c)];
          const bottom = [x + s * lerp(d, c), y + s], left = [x, y + s * lerp(a, d)];
          const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
          switch (idx) {
            case 1: case 14: seg(left, bottom); break;
            case 2: case 13: seg(bottom, right); break;
            case 3: case 12: seg(left, right); break;
            case 4: case 11: seg(top, right); break;
            case 5: seg(left, top); seg(bottom, right); break;
            case 6: case 9: seg(top, bottom); break;
            case 7: case 8: seg(left, top); break;
            case 10: seg(left, bottom); seg(top, right); break;
          }
        }
      }
      ctx.stroke();
    });
  };
  let heroVisible = true;
  new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)).observe(canvas);
  const loop = () => {
    if (heroVisible) { t += 0.004; drawTopo(); }
    requestAnimationFrame(loop);
  };
  resize();
  addEventListener("resize", resize);
  reduce ? drawTopo() : loop();

  /* ---------- Hero: cursor stamp trail (inspired by "cursor image trail") ---------- */
  const trail = document.getElementById("trail");
  const hero = document.querySelector(".hero");
  const words = ["Málaga", "Bikepacking", "+2,000 m", "Ultra", "Altriman ★", "CAFYD", "Titan Desert", "Long way round", "Madrid–Lisboa", "Strength", "Keep pedalling"];
  let wi = 0, lx = null, ly = null;
  if (fine && !reduce) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (lx !== null && Math.hypot(x - lx, y - ly) < 110) return;
      lx = x; ly = y;
      const el = document.createElement("span");
      el.className = "stamp" + (wi % 3 === 2 ? " alt" : "");
      el.textContent = words[wi++ % words.length];
      el.style.left = x + "px"; el.style.top = y + "px";
      el.style.setProperty("--r", (Math.random() * 24 - 12).toFixed(1) + "deg");
      trail.appendChild(el);
      setTimeout(() => el.classList.add("out"), 450);
      setTimeout(() => el.remove(), 1400);
      while (trail.children.length > 8) trail.firstChild.remove();
    });
  }

  /* ---------- Count-up stats ---------- */
  const countUp = (el) => {
    const end = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0), plain = el.dataset.plain;
    const start = plain ? end - 40 : 0, dur = 1600, t0 = performance.now();
    const fmt = (v) => plain ? Math.round(v).toString() : v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (reduce) return (el.textContent = fmt(end));
    const step = (now) => {
      const p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(start + (end - start) * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  /* ---------- Scroll reveals ---------- */
  document.querySelectorAll(".section-head, .about__right, .about__gallery, .cards, .steps, .results, .feature, .list, .partner-grid, .acc, .contact__sub")
    .forEach((el) => el.setAttribute("data-reveal", ""));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      if (e.target.dataset.count) countUp(e.target);
      io.unobserve(e.target);
    });
  }, { threshold: 0.2 });
  document.querySelectorAll("[data-reveal], .reveal-text, [data-count]").forEach((el) => io.observe(el));

  /* ---------- Disciplines: hover (desktop) / tap to open ---------- */
  // Hover-expand list: mouse hover opens a row (with a short intent delay so
  // sweeping across doesn't flicker), leaving the list closes it; tap/keyboard toggle.
  const list = document.getElementById("rows");
  const rows = [...list.querySelectorAll(".row")];
  let hoverTimer;
  const openRow = (row) => rows.forEach((r) => {
    const on = r === row;
    r.classList.toggle("open", on);
    r.querySelector(".row__head").setAttribute("aria-expanded", String(on));
  });
  rows.forEach((row) => {
    const head = row.querySelector(".row__head");
    head.addEventListener("click", (e) => {
      if (e.pointerType === "mouse" && row.classList.contains("open")) return; // already opened by hover
      openRow(row.classList.contains("open") ? null : row);
    });
    head.addEventListener("focus", () => openRow(row));
    row.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => openRow(row), 90);
    });
    // photo drifts with the cursor while the row is open
    const img = row.querySelector(".row__inner img");
    if (img) row.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || !row.classList.contains("open")) return;
      const r = row.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      img.style.transform = `scale(1.08) translate(${(-x * 14).toFixed(1)}px, ${(-y * 10).toFixed(1)}px)`;
    });
  });
  list.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => openRow(null), 120);
  });
  if (!fine) openRow(rows[0]); // touch: show the first one so people see rows open

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll(".acc__item").forEach((item) => {
    const q = item.querySelector(".acc__q");
    q.addEventListener("click", () => {
      const open = !item.classList.contains("open");
      item.classList.toggle("open", open);
      q.setAttribute("aria-expanded", String(open));
    });
  });

  if (!fine || reduce) return;

  /* ---------- Tilt cards ---------- */
  document.querySelectorAll(".tilt").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transition = "transform .1s linear";
      el.style.transform = `perspective(900px) rotateX(${(-py * 8).toFixed(2)}deg) rotateY(${(px * 10).toFixed(2)}deg)`;
    });
    el.addEventListener("pointerleave", () => { el.style.transition = ""; el.style.transform = ""; });
  });

  /* ---------- Spotlight glow following the pointer ---------- */
  document.querySelectorAll(".result, .partner").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", e.clientX - r.left + "px");
      el.style.setProperty("--my", e.clientY - r.top + "px");
    });
  });

  /* ---------- Magnetic buttons ---------- */
  document.querySelectorAll(".magnetic, .hero__ctas .btn").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
    });
    el.addEventListener("pointerleave", () => (el.style.transform = ""));
  });
})();

/* ---------- v2: cycling motion ---------- */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Rider dot travels along the elevation profile on a loop, with a KM readout
  const line = document.getElementById("profileLine");
  const rider = document.getElementById("rider");
  const km = document.getElementById("km");
  const svg = line && line.ownerSVGElement;
  if (line && rider && svg) {
    const len = line.getTotalLength();
    const LAP_MS = 14000, KM_TOTAL = 200;
    const place = (p) => {
      const pt = line.getPointAtLength(p * len);
      const box = svg.getBoundingClientRect();
      const host = svg.parentElement.getBoundingClientRect();
      rider.style.transform = `translate(${(pt.x / 1440) * box.width + box.left - host.left}px, ${(pt.y / 120) * box.height + box.top - host.top}px)`;
      km.textContent = Math.round(p * KM_TOTAL);
    };
    if (reduce) place(0.42);
    else {
      const t0 = performance.now() + 2600; // start after the profile line has drawn
      const tick = (now) => {
        const p = Math.max(0, ((now - t0) % LAP_MS) / LAP_MS);
        if (now >= t0) place(p); else place(0);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  // Scroll: parallax on the hero name + reel, and the ride-progress bar
  const name = document.querySelector(".hero__name");
  const tilt = document.querySelector(".reel__tilt");
  const bar = document.getElementById("rideBar");
  const bike = document.getElementById("rideBike");
  const wrap = bar.parentElement;
  let ticking = false;
  const onScroll = () => {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? y / max : 0;
    bar.style.width = p * 100 + "%";
    bike.style.left = p * 100 + "%";
    wrap.classList.toggle("on", y > 60);
    if (!reduce && y < innerHeight * 1.2) {
      name.style.transform = `translateY(${y * 0.25}px)`;
      tilt.style.setProperty("--py", `${y * -0.18}px`);
    }
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
})();
