/* ============================================================
   For You, Yusro — Birthday Edition
   gift → flower rain → hero → cake → passkey → surprise
   ============================================================ */

(() => {
  "use strict";

  const PASSKEY = "2007";
  const AGE = "19";
  const NAME = "Yusro";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const FLOWERS = [
    "assets/flowers/flower-1.png",
    "assets/flowers/flower-2.png",
    "assets/flowers/flower-3.png",
    "assets/flowers/flower-1.png",
    "assets/flowers/flower-2.png",
    "assets/flowers/flower-3.png",
    "assets/flowers/flower-3.png",
    "assets/flowers/flower-1.png",
    "assets/flowers/flower-1.png",
    "assets/flowers/flower-2.png",
  ];

  /* ==========================================================
     SFX ENGINE  (synth — applause / blow / chime / pop)
     ========================================================== */
  const SFX = (() => {
    let ctx = null;
    let master = null;

    function ensure() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }

    function tone(freq, when, dur, type = "sine", vol = 0.3) {
      if (!ensure()) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, when);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(vol, when + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o.connect(g);
      g.connect(master);
      o.start(when);
      o.stop(when + dur + 0.05);
    }

    function applause(dur = 2.6) {
      if (!ensure()) return;
      const rate = ctx.sampleRate;
      const buf = ctx.createBuffer(1, Math.floor(rate * dur), rate);
      const d = buf.getChannelData(0);
      const claps = [];
      for (let i = 0; i < 110; i++) claps.push(Math.random() * dur);
      for (const c of claps) {
        const start = Math.floor(c * rate);
        const span = Math.floor(0.045 * rate);
        for (let i = 0; i < span && start + i < d.length; i++) {
          const env = Math.pow(1 - i / span, 3);
          d[start + i] += (Math.random() * 2 - 1) * env;
        }
      }
      for (let i = 0; i < d.length; i++) {
        const env = Math.min(1, i / (rate * 0.08)) * Math.pow(1 - i / d.length, 1.4);
        d[i] = d[i] * 0.9 + (Math.random() * 2 - 1) * 0.25 * env;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1700;
      bp.Q.value = 0.7;
      const g = ctx.createGain();
      g.gain.value = 0.7;
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start();
    }

    function blow() {
      if (!ensure()) return;
      const dur = 0.6;
      const rate = ctx.sampleRate;
      const buf = ctx.createBuffer(1, Math.floor(rate * dur), rate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.6);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(3200, ctx.currentTime);
      lp.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + dur);
      const g = ctx.createGain();
      g.gain.value = 0.6;
      src.connect(lp);
      lp.connect(g);
      g.connect(master);
      src.start();
    }

    function chime() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      [72, 76, 79, 84].forEach((m, i) => tone(440 * Math.pow(2, (m - 69) / 12), t + i * 0.09, 1.1, "sine", 0.25));
    }

    function error() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      tone(196, t, 0.16, "square", 0.1);
      tone(165, t + 0.16, 0.24, "square", 0.1);
    }

    function pop() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      tone(880, t, 0.1, "sine", 0.14);
      tone(1320, t + 0.05, 0.14, "sine", 0.1);
    }

    function slice() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const dur = 0.35;
      const rate = ctx.sampleRate;
      const buf = ctx.createBuffer(1, Math.floor(rate * dur), rate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const p = i / d.length;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - p, 1.4) * (p < 0.12 ? p / 0.12 : 1);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(4200, t);
      bp.frequency.exponentialRampToValueAtTime(900, t + dur);
      bp.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.value = 0.5;
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start();
      tone(520, t + 0.02, 0.16, "triangle", 0.12);
    }

    return { ensure, applause, blow, chime, error, pop, slice };
  })();

  /* ==========================================================
     CONFETTI
     ========================================================== */
  const Confetti = (() => {
    const cv = $("#confetti");
    const cx = cv.getContext("2d");
    let parts = [];
    let raf = null;
    const COLORS = ["#800000", "#c43850", "#ffd54f", "#ffffff", "#a0522d", "#2a5a3a", "#e8737a"];

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      cv.width = innerWidth * dpr;
      cv.height = innerHeight * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    addEventListener("resize", resize);
    resize();

    function burst(x = innerWidth / 2, y = innerHeight * 0.35, count = 100, spread = 1) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (2 + Math.random() * 8) * spread;
        parts.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 4,
          w: 5 + Math.random() * 7,
          h: 8 + Math.random() * 9,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.35,
          c: COLORS[(Math.random() * COLORS.length) | 0],
          life: 1,
        });
      }
      if (!raf) raf = requestAnimationFrame(loop);
    }

    function rain(dur = 3200) {
      const end = Date.now() + dur;
      const id = setInterval(() => {
        for (let i = 0; i < 8; i++) {
          parts.push({
            x: Math.random() * innerWidth,
            y: -20,
            vx: (Math.random() - 0.5) * 2,
            vy: 2 + Math.random() * 4,
            w: 5 + Math.random() * 7,
            h: 9 + Math.random() * 9,
            rot: Math.random() * Math.PI,
            vr: (Math.random() - 0.5) * 0.3,
            c: COLORS[(Math.random() * COLORS.length) | 0],
            life: 1,
          });
        }
        if (Date.now() > end) clearInterval(id);
      }, 90);
      if (!raf) raf = requestAnimationFrame(loop);
    }

    function loop() {
      cx.clearRect(0, 0, innerWidth, innerHeight);
      parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
      for (const p of parts) {
        p.vy += 0.18;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y > innerHeight * 0.8) p.life -= 0.01;
        cx.save();
        cx.translate(p.x, p.y);
        cx.rotate(p.rot);
        cx.globalAlpha = Math.max(0, p.life);
        cx.fillStyle = p.c;
        cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        cx.restore();
      }
      if (parts.length) raf = requestAnimationFrame(loop);
      else {
        raf = null;
        cx.clearRect(0, 0, innerWidth, innerHeight);
      }
    }
    return { burst, rain };
  })();

  /* ==========================================================
     LOADING
     ========================================================== */
  const loading = $("#loading-overlay");
  const hideLoading = () => loading.classList.add("done");
  // fast path: only the loading screen + gift box are needed to reveal (don't wait for below-fold images)
  const firstPaint = [...document.querySelectorAll(".wreath img, .gift-box-btn img")];
  Promise.all(
    firstPaint.map((img) =>
      img.complete && img.naturalWidth
        ? Promise.resolve()
        : new Promise((res) => {
            img.addEventListener("load", res, { once: true });
            img.addEventListener("error", res, { once: true });
          })
    )
  ).then(() => setTimeout(hideLoading, 450));
  setTimeout(hideLoading, 4500);

  /* ==========================================================
     MUSIC (real mp3)
     ========================================================== */
  const music = $("#bg-music");
  music.volume = 0.55;
  let musicStarted = false;
  function playMusic() {
    musicStarted = true;
    music.play().catch(() => {});
  }
  // if playback was ever lost (autoplay block, tab switch, interrupted load), retry on the next gesture
  ["pointerdown", "keydown", "touchstart"].forEach((ev) =>
    window.addEventListener(
      ev,
      () => {
        if (musicStarted && music.paused) music.play().catch(() => {});
      },
      { passive: true }
    )
  );
  // warm the music up in the background AFTER first paint (fast initial load)
  // — but NEVER call load() once the user already started it (load() stops playback)
  window.addEventListener("load", () =>
    setTimeout(() => {
      if (!musicStarted) {
        music.preload = "auto";
        music.load();
      }
    }, 1200)
  );

  /* ==========================================================
     1. GIFT — flower rain + curtain
     ========================================================== */
  const landing = $("#gift-landing");
  const giftBtn = $("#gift-box-btn");
  const bloomField = $("#bloom-field");
  const page2 = $("#page2");

  document.body.style.overflow = "hidden";

  let flowerId = 0;

  function spawnFlower(o) {
    const img = document.createElement("img");
    img.src = FLOWERS[flowerId++ % FLOWERS.length];
    img.alt = "";
    img.className = "bloom-flower in";
    img.decoding = "async";
    img.draggable = false;
    img.style.width = o.size + "px";
    img.style.height = o.size + "px";
    img.style.setProperty("--fx", o.x - o.size / 2 + "px");
    img.style.setProperty("--fy", o.y - o.size / 2 + "px");
    img.style.setProperty("--fall", o.fall.toFixed(0) + "px");
    img.style.setProperty("--sway1", o.sway1.toFixed(1) + "px");
    img.style.setProperty("--sway2", o.sway2.toFixed(1) + "px");
    img.style.setProperty("--rot-start", o.startRot.toFixed(1) + "deg");
    img.style.setProperty("--rot-end", o.restRot.toFixed(1) + "deg");
    img.style.setProperty("--ldelay", o.launchDelay.toFixed(2) + "s");
    img.style.setProperty("--rdur", o.rdur.toFixed(2) + "s");
    img.style.setProperty("--dur", o.floatDur.toFixed(2) + "s");
    img.style.setProperty("--fdelay", o.floatDelay.toFixed(2) + "s");
    img.dataset.x = o.x;
    bloomField.appendChild(img);
  }

  function startGiftOpen() {
    if (landing.classList.contains("state-bloom")) return;
    landing.classList.add("state-bloom");
    playMusic();
    SFX.pop();

    const w = window.innerWidth;
    const h = window.innerHeight;
    const isMobile = Math.min(w, h) < 640;
    const desiredCount = isMobile ? 160 : 300;
    const hardCap = isMobile ? 200 : 360;
    const rainWindow = isMobile ? 2000 : 2500;
    const speedMin = isMobile ? 230 : 270;
    const speedRange = isMobile ? 90 : 130;

    let spacing = Math.sqrt((w * h) / desiredCount);
    spacing = Math.max(16, Math.min(72, spacing));

    const baseSize = isMobile ? 112 : 160;
    const sizeVar = isMobile ? 60 : 92;

    let cells = [];
    for (let gy = -spacing; gy < h + spacing; gy += spacing) {
      for (let gx = -spacing; gx < w + spacing; gx += spacing) {
        cells.push({
          x: gx + (Math.random() - 0.5) * spacing * 0.85,
          y: gy + (Math.random() - 0.5) * spacing * 0.85,
        });
      }
    }
    if (cells.length > hardCap) {
      const stride = Math.ceil(cells.length / hardCap);
      cells = cells.filter((_, i) => i % stride === 0);
    }

    let maxFinish = 0;
    cells.forEach((c) => {
      const size = baseSize + Math.random() * sizeVar;
      const restRot = Math.random() * 32 - 16;
      const startRot = (Math.random() < 0.5 ? -1 : 1) * (28 + Math.random() * 35);
      const fall = c.y + size + 90 + Math.random() * 260;
      const speed = speedMin + Math.random() * speedRange;
      const rdur = fall / speed;
      const launchDelay = Math.random() * (rainWindow / 1000);
      const finish = launchDelay + rdur;
      if (finish > maxFinish) maxFinish = finish;
      const sway1 = (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 32);
      const sway2 = -sway1 * (0.5 + Math.random() * 0.35);

      spawnFlower({
        x: c.x, y: c.y, size, fall, rdur, launchDelay,
        sway1, sway2, restRot, startRot,
        floatDur: 3 + Math.random() * 4,
        floatDelay: finish + Math.random() * 1.5,
      });
    });

    setTimeout(openCurtain, maxFinish * 1000 + 550);
  }

  function openCurtain() {
    landing.classList.remove("state-bloom");
    landing.classList.add("state-curtain");

    const w = window.innerWidth;
    const cx = w / 2;
    const shiftX = w / 2 + 260;
    const maxDx = Math.max(cx, w - cx) + 200;

    const flowers = $$(".bloom-flower", bloomField);
    flowers.forEach((el) => {
      const x = parseFloat(el.dataset.x);
      const dir = x < cx ? -1 : 1;
      const dx = Math.abs(x - cx);
      const edgeFactor = Math.min(1, dx / maxDx);
      el.style.setProperty("--cx", dir * shiftX + "px");
      el.style.setProperty("--cy", Math.random() * 50 - 25 + "px");
      el.style.setProperty("--cdelay", ((1 - edgeFactor) * 0.16).toFixed(2) + "s");
      el.classList.remove("in");
    });

    void bloomField.offsetWidth;
    flowers.forEach((el) => el.classList.add("curtain-open"));

    setTimeout(goToPage2, 1650);
  }

  function goToPage2() {
    landing.classList.add("opened");
    document.body.style.overflow = "";
    page2.classList.add("visible");
    initPage2();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  giftBtn.addEventListener("click", startGiftOpen);

  /* ==========================================================
     PAGE 2 INIT — rose spring + scroll reveals
     ========================================================== */
  let page2Init = false;
  function initPage2() {
    if (page2Init) return;
    page2Init = true;

    setTimeout(() => $("#rose-deco").classList.add("spring"), 400);

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.25 }
    );
    $$(".reveal").forEach((el) => io.observe(el));
  }

  /* ==========================================================
     3. BIRTHDAY CAKE — 19 candles
     ========================================================== */
  const candlesG = $("#candles");
  const smokeG = $("#smoke");
  const blowBtn = $("#blow-btn");
  const bdayReveal = $("#bday-reveal");
  const cakeSvg = $("#cake-svg");

  const CANDLE_COLORS = ["#800000", "#a0522d", "#2a5a3a", "#c43850", "#8a6018", "#6b1f3a"];
  const COUNT = parseInt(AGE, 10);

  (function buildCandles() {
    const startX = 104;
    const endX = 216;
    const gap = (endX - startX) / (COUNT - 1);
    const baseY = 148;
    const NS = "http://www.w3.org/2000/svg";

    for (let i = 0; i < COUNT; i++) {
      const x = startX + gap * i;
      const h = 24 + (i % 2) * 5;
      const col = CANDLE_COLORS[i % CANDLE_COLORS.length];

      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "candle");
      g.style.animationDelay = (i * 0.11).toFixed(2) + "s";

      const body = document.createElementNS(NS, "rect");
      body.setAttribute("x", (x - 2).toFixed(1));
      body.setAttribute("y", baseY - h);
      body.setAttribute("width", "4");
      body.setAttribute("height", h);
      body.setAttribute("rx", "2");
      body.setAttribute("fill", col);
      g.appendChild(body);

      const stripe = document.createElementNS(NS, "rect");
      stripe.setAttribute("x", (x - 2).toFixed(1));
      stripe.setAttribute("y", baseY - h + 4);
      stripe.setAttribute("width", "4");
      stripe.setAttribute("height", "4");
      stripe.setAttribute("fill", "#fdf5e8");
      stripe.setAttribute("opacity", ".85");
      g.appendChild(stripe);

      const glow = document.createElementNS(NS, "circle");
      glow.setAttribute("cx", x.toFixed(1));
      glow.setAttribute("cy", baseY - h - 5);
      glow.setAttribute("r", "7");
      glow.setAttribute("fill", "#ffe082");
      glow.setAttribute("class", "flame-glow");
      glow.style.animationDelay = (i * 0.07).toFixed(2) + "s";
      g.appendChild(glow);

      const flame = document.createElementNS(NS, "path");
      const fy = baseY - h;
      flame.setAttribute(
        "d",
        `M ${x} ${fy - 12} c 3.4 3.4 4.6 6 4.6 8.2 a 4.6 4.6 0 0 1 -9.2 0 c 0 -2.2 1.2 -4.8 4.6 -8.2 z`
      );
      flame.setAttribute("fill", "url(#flameGrad)");
      flame.setAttribute("class", "flame");
      flame.style.animationDelay = (i * 0.05).toFixed(2) + "s";
      g.appendChild(flame);
      candlesG.appendChild(g);

      const sm = document.createElementNS(NS, "circle");
      sm.setAttribute("cx", x.toFixed(1));
      sm.setAttribute("cy", (baseY - h - 6).toFixed(1));
      sm.setAttribute("r", "4");
      sm.setAttribute("fill", "#b8a898");
      sm.setAttribute("opacity", "0");
      sm.style.transition = `opacity .5s ease ${(i * 0.03).toFixed(2)}s, transform 1.6s ease ${(i * 0.03).toFixed(2)}s`;
      smokeG.appendChild(sm);
    }
  })();

  let blown = false;
  function blowCandles() {
    if (blown) return;
    blown = true;

    SFX.blow();
    candlesG.classList.add("out");
    cakeSvg.classList.add("blown");

    $$("#smoke circle").forEach((c) => {
      c.setAttribute("opacity", "0.55");
      c.style.transform = "translateY(-34px) scale(1.9)";
      setTimeout(() => c.setAttribute("opacity", "0"), 1500);
    });

    blowBtn.classList.add("gone");

    setTimeout(() => {
      SFX.applause(2.6);
      Confetti.burst(innerWidth / 2, innerHeight * 0.3, 120, 1.2);
      Confetti.rain(4200);
      bdayReveal.classList.add("show");
      bdayReveal.setAttribute("aria-hidden", "false");
      setTimeout(() => bdayReveal.scrollIntoView({ behavior: "smooth", block: "center" }), 250);
      // offer the cake cut
      cutHint.hidden = false;
      syncLayerBox(); // pre-size the piece layer so the first drag measures correctly
      pieceLayer.classList.add("ready"); // NOW it can receive pointer/touch input
    }, 750);
  }
  blowBtn.addEventListener("click", blowCandles);

  /* ---- CAKE CUT: free drag cutting, unlimited pieces ---- */
  const cutHint = $("#cut-hint");
  const pieceLayer = $("#piece-layer");
  const slashLine = $("#slash-line");
  const cutMsg = $("#cut-msg");
  const cakeStage = $(".cake-stage");
  let cakeUrl = null;
  let pieces = [];
  let cutCount = 0;
  let dragFrom = null;

  function syncLayerBox() {
    const s = cakeSvg.getBoundingClientRect();
    const st = cakeStage.getBoundingClientRect();
    if (!s.width) return;
    pieceLayer.style.left = s.left - st.left + "px";
    pieceLayer.style.top = s.top - st.top + "px";
    pieceLayer.style.width = s.width + "px";
    pieceLayer.style.height = s.height + "px";
  }

  function serializeCake() {
    const clone = cakeSvg.cloneNode(true);
    clone.removeAttribute("id");
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const s = cakeSvg.getBoundingClientRect();
    clone.setAttribute("width", Math.round(s.width));
    clone.setAttribute("height", Math.round(s.height));
    // flames/glow/smoke rely on page CSS — strip them (candles are out by now anyway)
    clone.querySelectorAll(".flame, .flame-glow, #smoke").forEach((el) => el.remove());
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(clone));
  }

  function pctOf(e) {
    const r = pieceLayer.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
  }

  function makePiece(poly, push) {
    const el = document.createElement("div");
    el.className = "cake-piece";
    el.style.clipPath =
      "polygon(" + poly.map((p) => p[0].toFixed(2) + "% " + p[1].toFixed(2) + "%").join(", ") + ")";
    el.style.backgroundImage = 'url("' + cakeUrl + '")';
    if (push) {
      el.style.setProperty("--tx", push[0].toFixed(1) + "px");
      el.style.setProperty("--ty", push[1].toFixed(1) + "px");
      el.style.setProperty("--rot", push[2].toFixed(2) + "deg");
    }
    pieceLayer.appendChild(el);
    return { el, poly };
  }

  // split a convex polygon by line a->b (in layer % coords); null if it doesn't cross twice
  function splitPoly(poly, a, b) {
    const n = poly.length;
    const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const xs = [];
    for (let i = 0; i < n; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % n];
      const sp = side(p);
      const sq = side(q);
      if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) {
        const t = sp / (sp - sq);
        xs.push({ edge: i, pt: [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] });
      }
    }
    if (xs.length !== 2) return null;
    const walk = (X, Y) => {
      const out = [X.pt];
      let k = (X.edge + 1) % n;
      for (let g = 0; g <= n; g++) {
        out.push(poly[k]);
        if (k === Y.edge) break;
        k = (k + 1) % n;
      }
      out.push(Y.pt);
      return out;
    };
    return [walk(xs[0], xs[1]), walk(xs[1], xs[0])];
  }

  function centroid(poly) {
    let x = 0;
    let y = 0;
    for (const p of poly) {
      x += p[0];
      y += p[1];
    }
    return [x / poly.length, y / poly.length];
  }

  // shoelace area in layer-%^2 — used to drop microscopic crumbs from near-parallel cuts
  function polyArea(poly) {
    let s = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      s += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(s) / 2;
  }

  function tryCut(a, b) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 8) return false; // too short — treat as a tap
    const W = pieceLayer.clientWidth;
    const H = pieceLayer.clientHeight;
    // cut line + outward normal in pixel space
    const ax = (a[0] / 100) * W;
    const ay = (a[1] / 100) * H;
    const bx = (b[0] / 100) * W;
    const by = (b[1] / 100) * H;
    const dx = bx - ax;
    const dy = by - ay;
    const nl = Math.hypot(dx, dy) || 1;
    const nx = -dy / nl;
    const ny = dx / nl;

    const next = [];
    let any = false;
    for (const piece of pieces) {
      const res = splitPoly(piece.poly, a, b);
      if (res) {
        any = true;
        piece.el.remove();
        for (const poly of res) {
          if (polyArea(poly) < 25) continue; // skip crumbs (~5×5px)
          const c = centroid(poly);
          const dot = ((c[0] / 100) * W - ax) * nx + ((c[1] / 100) * H - ay) * ny;
          const dir = dot >= 0 ? 1 : -1;
          const push = [
            nx * dir * (6 + Math.random() * 5),
            ny * dir * (6 + Math.random() * 5) + 3,
            dir * (Math.random() * 3 - 1.5),
          ];
          next.push(makePiece(poly, push));
        }
      } else {
        next.push(piece);
      }
    }
    if (!any) return false;
    pieces = next;
    cutCount++;
    SFX.slice();
    cutHint.textContent = "✂ " + pieces.length + " pieces — keep cutting!";
    if (cutCount === 1) {
      SFX.pop();
      Confetti.burst(innerWidth / 2, innerHeight * 0.42, 70, 0.8);
      cutMsg.hidden = false;
      cutMsg.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    return true;
  }

  function ensureCutting() {
    if (pieces.length) return;
    syncLayerBox();
    cakeUrl = serializeCake();
    cakeSvg.style.visibility = "hidden";
    pieceLayer.classList.add("active");
    pieces = [makePiece([[0, 0], [100, 0], [100, 100], [0, 100]], null)];
  }

  function positionSlash(a, b) {
    const w = pieceLayer.clientWidth;
    const h = pieceLayer.clientHeight;
    const ax = (a[0] / 100) * w;
    const ay = (a[1] / 100) * h;
    const bx = (b[0] / 100) * w;
    const by = (b[1] / 100) * h;
    slashLine.style.left = ax + "px";
    slashLine.style.top = ay + "px";
    slashLine.style.width = Math.hypot(bx - ax, by - ay) + "px";
    slashLine.style.transform = "rotate(" + ((Math.atan2(by - ay, bx - ax) * 180) / Math.PI).toFixed(2) + "deg)";
  }

  function beginDrag(cx, cy) {
    if (!blown) return;
    ensureCutting();
    dragFrom = pctOf({ clientX: cx, clientY: cy });
    slashLine.style.display = "block";
    positionSlash(dragFrom, dragFrom);
  }
  function moveDrag(cx, cy) {
    if (!dragFrom) return;
    positionSlash(dragFrom, pctOf({ clientX: cx, clientY: cy }));
  }
  function endDrag(cx, cy) {
    if (!dragFrom) return;
    const from = dragFrom;
    dragFrom = null;
    slashLine.style.display = "none";
    tryCut(from, pctOf({ clientX: cx, clientY: cy }));
  }
  function cancelDrag() {
    dragFrom = null;
    slashLine.style.display = "none";
  }

  if (window.PointerEvent) {
    pieceLayer.addEventListener("pointerdown", (e) => {
      if (!blown) return;
      e.preventDefault();
      try {
        pieceLayer.setPointerCapture(e.pointerId);
      } catch (_) {
        /* synthetic/legacy pointers: capture is best-effort */
      }
      beginDrag(e.clientX, e.clientY);
    });
    pieceLayer.addEventListener("pointermove", (e) => moveDrag(e.clientX, e.clientY));
    pieceLayer.addEventListener("pointerup", (e) => endDrag(e.clientX, e.clientY));
    pieceLayer.addEventListener("pointercancel", cancelDrag);
  } else {
    // legacy browsers without PointerEvent: touch + mouse fallback
    const first = (t) => (t.touches && t.touches[0]) || (t.changedTouches && t.changedTouches[0]) || t;
    pieceLayer.addEventListener("touchstart", (e) => {
      if (!blown) return;
      e.preventDefault();
      const t = first(e);
      beginDrag(t.clientX, t.clientY);
    }, { passive: false });
    pieceLayer.addEventListener("touchmove", (e) => {
      if (!dragFrom) return;
      e.preventDefault();
      const t = first(e);
      moveDrag(t.clientX, t.clientY);
    }, { passive: false });
    pieceLayer.addEventListener("touchend", (e) => {
      const t = first(e);
      endDrag(t.clientX, t.clientY);
    });
    pieceLayer.addEventListener("touchcancel", cancelDrag);
    pieceLayer.addEventListener("mousedown", (e) => {
      if (!blown) return;
      e.preventDefault();
      beginDrag(e.clientX, e.clientY);
    });
    window.addEventListener("mousemove", (e) => {
      if (dragFrom) moveDrag(e.clientX, e.clientY);
    });
    window.addEventListener("mouseup", (e) => {
      if (dragFrom) endDrag(e.clientX, e.clientY);
    });
  }
  window.addEventListener("resize", () => {
    if (pieces.length || !cutHint.hidden) syncLayerBox();
  });

  cakeStage.addEventListener("click", (e) => {
    if (e.target.closest("#blow-btn")) return;
    if (!blown) blowCandles();
  });

  /* ==========================================================
     4. PASSKEY
     ========================================================== */
  const lockBtn = $("#lock-btn");
  const overlay = $("#passkey-overlay");
  const pkClose = $("#pk-close");
  const dotsWrap = $("#pk-dots");
  const dots = $$(".pk-dot", dotsWrap);
  const lines = $$(".pk-line", dotsWrap);
  const errMsg = $("#pk-error-msg");
  const keypad = $("#pk-keypad");
  const pkTitle = $("#pk-title");
  const pkParticles = $("#pk-particles");

  let entry = "";
  let busy = false;

  function buildParticles() {
    pkParticles.innerHTML = "";
    for (let i = 0; i < 24; i++) {
      const p = document.createElement("div");
      p.className = "pk-particle";
      const size = 1.5 + Math.random() * 3;
      p.style.left = Math.random() * 100 + "%";
      p.style.top = Math.random() * 100 + "%";
      p.style.width = size + "px";
      p.style.height = size + "px";
      p.style.opacity = 0.12 + Math.random() * 0.3;
      p.style.animationDuration = 5 + Math.random() * 7 + "s";
      p.style.animationDelay = Math.random() * -10 + "s";
      pkParticles.appendChild(p);
    }
  }

  function renderDots() {
    dots.forEach((d, i) => d.classList.toggle("filled", i < entry.length));
    lines.forEach((l, i) => l.classList.toggle("on", i + 1 <= entry.length));
  }

  function openOverlay() {
    entry = "";
    busy = false;
    overlay.classList.remove("error", "success");
    pkTitle.textContent = "Enter Passkey";
    errMsg.classList.remove("show");
    buildParticles();
    renderDots();
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("shown"));
    document.body.style.overflow = "hidden";
    SFX.pop();
  }

  function closeOverlay() {
    overlay.classList.remove("shown", "error", "success");
    document.body.style.overflow = "";
    setTimeout(() => (overlay.hidden = true), 450);
  }

  lockBtn.addEventListener("click", openOverlay);
  pkClose.addEventListener("click", closeOverlay);

  function press(key) {
    if (busy) return;
    if (key === "del") {
      entry = entry.slice(0, -1);
      renderDots();
      SFX.pop();
      return;
    }
    if (entry.length >= 4) return;
    entry += key;
    renderDots();
    SFX.pop();
    if (entry.length === 4) {
      busy = true;
      if (entry === PASSKEY) setTimeout(unlock, 220);
      else setTimeout(fail, 220);
    }
  }

  keypad.addEventListener("click", (e) => {
    const k = e.target.closest(".pk-key");
    if (k && k.dataset.key) press(k.dataset.key);
  });

  document.addEventListener("keydown", (e) => {
    if (overlay.hidden) return;
    if (e.key >= "0" && e.key <= "9") press(e.key);
    if (e.key === "Backspace") press("del");
    if (e.key === "Escape") closeOverlay();
  });

  function fail() {
    overlay.classList.add("error");
    dotsWrap.classList.add("shake", "error");
    errMsg.classList.add("show");
    SFX.error();
    setTimeout(() => {
      dotsWrap.classList.remove("shake", "error");
      overlay.classList.remove("error");
      errMsg.classList.remove("show");
      entry = "";
      renderDots();
      busy = false;
    }, 900);
  }

  let savedScrollY = 0;
  let unlocked = false;

  function unlock() {
    unlocked = true;
    overlay.classList.add("success");
    pkTitle.textContent = "Unlocked";
    SFX.chime();
    Confetti.burst(innerWidth / 2, innerHeight * 0.4, 150, 1.1);

    $("#lock-hint").hidden = true;
    $("#lock-unlocked-msg").hidden = false;

    const flash = document.createElement("div");
    flash.className = "pk-success";
    flash.textContent = "✓ Unlocked";
    document.body.appendChild(flash);
    requestAnimationFrame(() => flash.classList.add("show"));

    setTimeout(() => {
      closeOverlay();
      savedScrollY = window.scrollY;
      page2.classList.remove("visible");
      const p3 = $("#page3");
      p3.hidden = false;
      requestAnimationFrame(() => p3.classList.add("shown"));
      window.scrollTo(0, 0);
      revealLockedContent();
      Confetti.rain(3200);
    }, 1000);

    setTimeout(() => {
      flash.classList.remove("show");
      setTimeout(() => flash.remove(), 600);
    }, 1600);
  }

  $("#page3-back").addEventListener("click", () => {
    const p3 = $("#page3");
    p3.classList.remove("shown");
    setTimeout(() => {
      p3.hidden = true;
      page2.classList.add("visible");
      window.scrollTo(0, savedScrollY);
      unlocked = false;
      $("#lock-hint").hidden = false;
      $("#lock-unlocked-msg").hidden = true;
    }, 400);
  });

  /* ==========================================================
     5. SURPRISE — polaroids + letter + footer
     ========================================================== */
  const PHOTOS = [
    { s: "assets/photos/grid/p1.jpg", t: "your special day", bg: "linear-gradient(150deg,#f6d7c8,#e8a58c)" },
    { s: "assets/photos/grid/p2.jpg", t: "turning 19", bg: "linear-gradient(150deg,#f7e7c0,#e6c489)" },
    { s: "assets/photos/grid/p3.jpg", t: "new beginnings", bg: "linear-gradient(150deg,#dcebd6,#a9c9a0)" },
    { s: "assets/photos/grid/p4.jpg", t: "bright ahead", bg: "linear-gradient(150deg,#efe3d2,#cbb896)" },
    { s: "assets/photos/grid/p5.jpg", t: "sweet dreams", bg: "linear-gradient(150deg,#e6dcc9,#b9a781)" },
    { s: "assets/photos/grid/p6.jpg", t: "blooming year", bg: "linear-gradient(150deg,#f3d3d3,#cf8f8f)" },
    { s: "assets/photos/grid/p7.jpg", t: "peace & calm", bg: "linear-gradient(150deg,#e2ead9,#b2c3a4)" },
    { s: "assets/photos/grid/p8.jpg", t: "big smiles", bg: "linear-gradient(150deg,#f7e2d5,#dfb39a)" },
    { s: "assets/photos/grid/p9.jpg", t: "joyful days", bg: "linear-gradient(150deg,#f9eed0,#e3cf94)" },
    { s: "assets/photos/grid/p10.jpg", t: "wishes come true", bg: "linear-gradient(150deg,#f4d6d6,#d29797)" },
  ];
  const TILTS = [-5, 4, -3, 6, -6, 3, -4, 5, -3, 4];
  const SIZES = ["lg", "sm", "md", "lg", "sm", "md", "lg", "sm", "md", "lg"];

  const LETTER =
    `My Dearest ${NAME},\n\n` +
    `Happy 19th Birthday, my beautiful sister. Today is not just a celebration of the day you were born — it is a celebration of the light you bring into our lives every single day.\n\n` +
    `Watching you grow into the wonderful young woman you are has been one of the greatest joys of my life. Your kindness, your gentle heart, and your beautiful smile make this world a softer, brighter place. I am so proud of you, more than words could ever truly hold.\n\n` +
    `No matter where life takes us, always remember this: you are deeply loved, endlessly appreciated, and never alone. I will always be here for you — to cheer for you, to stand beside you, and to love you through every season of life.\n\n` +
    `May this new chapter of your life be filled with peace, happiness, and dreams that bloom bigger than you ever imagined. You deserve every beautiful thing this world has to offer.\n\n` +
    `With all my love, respect, and endless prayers,\nYour sister, always 🤍`;

  let built = false;
  function revealLockedContent() {
    if (!built) {
      buildPhotoGrid();
      buildLetter();
      built = true;
    }

    $$(".photo-card").forEach((c, i) => setTimeout(() => c.classList.add("in"), 300 + i * 130));

    // letter word-by-word
    const words = $$(".letter-card .word");
    let i = 0;
    const next = () => {
      if (i >= words.length) return;
      words[i++].classList.add("in");
      setTimeout(next, 70);
    };
    setTimeout(next, 700);

    setTimeout(() => {
      $("#footer-section h2").classList.add("in");
      $("#footer-section p").classList.add("in");
    }, 400);
  }

  function buildPhotoGrid() {
    const grid = $("#photo-grid");
    PHOTOS.forEach((p, n) => {
      const card = document.createElement("div");
      card.className = "photo-card size-" + SIZES[n % SIZES.length];
      card.style.setProperty("--rot", TILTS[n % TILTS.length] + "deg");
      const ph = document.createElement("div");
      ph.className = "ph";
      ph.style.background = p.bg;
      const img = document.createElement("img");
      img.src = p.s;
      img.alt = p.t;
      img.loading = "lazy";
      img.decoding = "async";
      img.draggable = false;
      ph.appendChild(img);
      const cap = document.createElement("span");
      cap.textContent = p.t;
      ph.appendChild(cap);
      card.appendChild(ph);
      grid.appendChild(card);
    });
  }

  function buildLetter() {
    const wrap = $("#letter-words");
    wrap.innerHTML = "";
    LETTER.split(/\n{2,}/).forEach((para, pi) => {
      if (pi) wrap.appendChild(document.createElement("br"));
      if (pi) wrap.appendChild(document.createElement("br"));
      para.trim().split(/\s+/).forEach((w) => {
        const span = document.createElement("span");
        span.className = "word";
        span.textContent = w;
        wrap.appendChild(span);
        wrap.appendChild(document.createTextNode(" "));
      });
    });
  }

  /* keep music in sync with tab visibility */
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) music.pause();
    else if (page2.classList.contains("visible") || unlocked) playMusic();
  });
})();
