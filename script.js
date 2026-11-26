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

  /* ---------- Hero: reel with word-by-word kinetic text (synced to the cuts) ---------- */
  // start time (s) of each word, read frame-by-frame from the reel
  const BEATS = [
    [0.0, "You", 0], [0.3, "can’t", 1], [0.7, "add", 2], [0.9, "more", 3], [1.2, "days", 4], [1.4, "to", 5],
    [1.7, "your", 6], [2.1, "life,", 7], [2.5, "but", 8], [2.9, "you", 9], [3.3, "can", 10], [3.7, "add", 11],
    [4.1, "more", 12], [4.4, "life", 13], [4.8, "to", 14], [5.1, "your", 15], [5.4, "days", 16], [5.7, "so", 18],
    [6.0, "live", 19], [6.1, "with intention.", 20],
  ];
  const video = document.getElementById("heroVideo");
  const heroEl = document.querySelector(".hero");
  // HD file for wide screens, lighter SD file for phones
  video.src = innerWidth > 820 ? video.dataset.hd : video.dataset.sd;

  // The reel is portrait with small captions burned in at ~29–45% of its height.
  // On wide screens, crop to the part *below* the captions; where they can't be
  // avoided (phones, tablets), cover them with a frosted band instead.
  const frameVideo = () => {
    const W = heroEl.clientWidth, H = heroEl.clientHeight;
    const vw = video.videoWidth || 1080, vhh = video.videoHeight || 1920;
    const sc = Math.max(W / vw, H / vhh), vh = vhh * sc;
    const maxTop = Math.max(0, vh - H);
    const top = Math.min(0.46 * vh, maxTop);
    video.style.objectPosition = `50% ${maxTop > 0 ? (top / maxTop) * 100 : 50}%`;
    const y1 = 0.285 * vh - top, y2 = 0.455 * vh - top;
    const visible = y2 > 0 && y1 < H;
    kinetic.classList.toggle("is-band", visible);
    kinetic.classList.toggle("is-free", !visible);
    if (visible) { kinetic.style.top = `${y1}px`; kinetic.style.height = `${y2 - y1}px`; }
    else { kinetic.style.top = ""; kinetic.style.height = ""; }
  };
  const kinetic = document.getElementById("kinetic");
  const quote = document.getElementById("quote");
  const clipBar = document.getElementById("clipBar");
  const tc = document.getElementById("tc");
  frameVideo();
  video.addEventListener("loadedmetadata", frameVideo);
  addEventListener("resize", frameVideo);
  // wrap quote words in spans (index 17 is the em dash, 20 covers "with intention.")
  const qWords = quote.textContent.trim().split(/\s+/);
  quote.innerHTML = qWords.map((w, i) => `<span data-i="${i}">${w}</span>`).join(" ");
  const qSpans = [...quote.querySelectorAll("span")];
  let lastBeat = -1;
  const showBeat = (b) => {
    if (b === lastBeat) return;
    lastBeat = b;
    const [, word, qi] = BEATS[b];
    const el = document.createElement("span");
    el.className = "kinetic__word" + (b === BEATS.length - 1 ? " is-last" : "");
    el.textContent = word.replace(/[,.]$/, "");
    kinetic.replaceChildren(el);
    qSpans.forEach((s, i) => {
      const last = qi === 20 ? i >= 20 : i === qi;
      s.classList.toggle("now", last);
      s.classList.toggle("past", i < qi);
    });
  };
  if (reduce) {
    video.pause();
    video.currentTime = 3.4;
    kinetic.innerHTML = '<span class="kinetic__word is-last">Live with intention</span>';
    qSpans.forEach((s) => s.classList.add("past"));
  } else {
    const tick = () => {
      const t = video.currentTime || 0, d = video.duration || 6.47;
      let b = 0;
      for (let i = 0; i < BEATS.length; i++) if (t >= BEATS[i][0]) b = i;
      showBeat(b);
      clipBar.style.transform = `scaleX(${Math.min(t / d, 1)})`;
      tc.textContent = `00:0${t.toFixed(1)}`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // pause the videos when the hero is off-screen
    new IntersectionObserver(([e]) => {
      e.isIntersecting ? video.play().catch(() => {}) : video.pause();
    }).observe(video);
  }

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
      name.style.transform = `translateY(${y * 0.12}px)`;
      if (tilt) tilt.style.setProperty("--py", `${y * -0.18}px`);
    }
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
})();
