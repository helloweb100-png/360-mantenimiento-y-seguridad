/* =========================================================
   360 Mantenimiento y Seguridad — script.js
   Vanilla JS. La página es completa y legible aunque esto falle.
   ========================================================= */

/* Único lugar donde vive el número de WhatsApp (formato 52 + 10 dígitos). */
const WHATSAPP_NUMBER = "522491416875";

(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const root = document.documentElement;
  const mqReduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mqDesk = matchMedia('(min-width:1024px)');
  const mqFine = matchMedia('(hover:hover) and (pointer:fine)');
  const reduced = mqReduced.matches;
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const waUrl = (msg) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  const HAS_WA = /^\d{10,15}$/.test(WHATSAPP_NUMBER);
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- WhatsApp: enlaces data-wa ---------- */
  if (!HAS_WA) {
    root.classList.add('no-wa');
  } else {
    $$('[data-wa]').forEach((a) => {
      a.href = waUrl(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ---------- marcas generadas (anillos) ---------- */
  function buildMarks(g, cx, cy, r1, r2Long, r2Short, count, longEvery) {
    if (!g) return;
    let html = '';
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const long = i % longEvery === 0;
      const r2 = long ? r2Long : r2Short;
      html += `<line x1="${(cx + Math.sin(a) * r1).toFixed(2)}" y1="${(cy - Math.cos(a) * r1).toFixed(2)}" x2="${(cx + Math.sin(a) * r2).toFixed(2)}" y2="${(cy - Math.cos(a) * r2).toFixed(2)}"/>`;
    }
    g.innerHTML = html;
  }
  buildMarks($('#ld-marks'), 100, 100, 98, 90, 94, 360, 15);
  buildMarks($('#ring-marks'), 200, 200, 188, 172, 180, 360, 15);
  buildMarks($('#radar-marks'), 200, 200, 196, 184, 190, 72, 6);

  /* ---------- cargador ---------- */
  const loader = $('#loader');
  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    root.classList.add('ready');
    if (loader) {
      loader.classList.add('open');
      setTimeout(() => loader.classList.add('done'), 650);
    }
    setTimeout(waPillCycle, 4000);
  }
  (function runLoader() {
    const cnt = $('#ld-count');
    const prog = $('#ld-prog');
    if (!loader || !cnt) { finish(); return; }
    const dur = reduced ? 300 : 1400;
    const t0 = performance.now();
    function tick(now) {
      const t = clamp((now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      const deg = Math.round(e * 360);
      cnt.textContent = pad(deg, 3) + '°';
      if (prog) prog.setAttribute('stroke-dashoffset', String(360 - deg));
      if (t < 1) requestAnimationFrame(tick); else finish();
    }
    requestAnimationFrame(tick);
    setTimeout(finish, 2200); // tope forzado
  })();

  /* ---------- WhatsApp flotante: píldora ---------- */
  function waPillCycle() {
    const w = $('#wa-float');
    if (!w || !HAS_WA) return;
    w.classList.add('open');
    setTimeout(() => w.classList.remove('open'), 3000);
  }

  /* ---------- reveals ---------- */
  $$('[data-reveal="stagger"]').forEach((p) => [...p.children].forEach((c, i) => c.style.setProperty('--i', i)));
  const revealEls = $$('[data-reveal]');
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => {
        es.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -8%' })
    : null;
  if (reduced || !io) revealEls.forEach((el) => el.classList.add('in'));
  else revealEls.forEach((el) => io.observe(el));

  function revealVisible() {
    const vh = innerHeight;
    revealEls.forEach((el) => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94) el.classList.add('in');
    });
  }
  let revTick = false;
  function queueReveal() {
    if (revTick) return;
    revTick = true;
    requestAnimationFrame(() => { revTick = false; revealVisible(); });
  }
  addEventListener('scroll', queueReveal, { passive: true });
  addEventListener('resize', queueReveal);
  setTimeout(revealVisible, 2000);
  addEventListener('load', () => setTimeout(revealVisible, 400));

  /* ---------- galería «Trabajos reales» + visor ----------
     Los enlaces apuntan al archivo grande, así que sin JS (o sin <dialog>) se abren igual en otra pestaña. */
  (function gallery() {
    const tiles = $$('.g-tile');
    const lb = $('#lb');
    if (!tiles.length || !lb || typeof lb.showModal !== 'function') return;
    const stage = $('#lb-stage');
    const capEl = $('#lb-cap');
    const countEl = $('#lb-count');
    let idx = 0;
    let opener = null;

    function clearStage() {
      const v = stage.querySelector('video');
      if (v) v.pause();
      stage.replaceChildren();
    }

    function show(i) {
      idx = (i + tiles.length) % tiles.length;
      const t = tiles[idx];
      const cap = t.dataset.cap || '';
      clearStage();
      if (t.dataset.kind === 'video') {
        const v = document.createElement('video');
        v.controls = true;
        v.playsInline = true;
        v.autoplay = true;
        v.preload = 'auto';
        v.poster = t.dataset.poster || '';
        v.setAttribute('aria-label', cap);
        v.src = t.getAttribute('href');
        stage.append(v);
      } else {
        const im = new Image();
        im.alt = cap;
        im.decoding = 'async';
        im.src = t.getAttribute('href');
        stage.append(im);
      }
      capEl.textContent = cap;
      countEl.textContent = `${pad(idx + 1)} / ${pad(tiles.length)}`;
    }

    tiles.forEach((t, i) => t.addEventListener('click', (e) => {
      e.preventDefault();
      opener = t;
      show(i);
      lb.showModal();
      document.body.classList.add('lock');
    }));

    lb.addEventListener('close', () => {
      clearStage();
      document.body.classList.remove('lock');
      if (opener) opener.focus({ preventScroll: true });
    });
    $('#lb-close').addEventListener('click', () => lb.close());
    $('#lb-prev').addEventListener('click', () => show(idx - 1));
    $('#lb-next').addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', (e) => {
      if (e.target.closest('video') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return; // el video usa las flechas para adelantar
      if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
    });

    // deslizar con el dedo para pasar de foto
    let x0 = null;
    stage.addEventListener('pointerdown', (e) => { x0 = e.pointerType === 'touch' ? e.clientX : null; });
    stage.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 60) show(idx + (dx < 0 ? 1 : -1));
    });
  })();

  /* ---------- reloj vivo ---------- */
  const clocks = $$('.clk');
  function clock() {
    const d = new Date();
    const s = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    clocks.forEach((c) => { c.textContent = s; });
  }
  clock();
  setInterval(clock, 1000);

  /* ---------- máquina de escribir ---------- */
  (function typer() {
    const el = $('#typer');
    if (!el) return;
    const phrases = ['Formateo de sistema', 'Eliminación de virus y malware', 'Instalación de cámaras de seguridad', 'Acceso remoto a tus cámaras', 'Configuración de DVR'];
    if (reduced) { el.textContent = phrases[0]; return; }
    let p = 0, c = 0, del = false;
    function step() {
      const word = phrases[p];
      if (!del) {
        c++;
        el.textContent = word.slice(0, c);
        if (c === word.length) { del = true; return setTimeout(step, 1600); }
        return setTimeout(step, 45);
      }
      c--;
      el.textContent = word.slice(0, c);
      if (c === 0) { del = false; p = (p + 1) % phrases.length; return setTimeout(step, 300); }
      setTimeout(step, 25);
    }
    step();
  })();

  /* ---------- menú móvil ---------- */
  (function menu() {
    const btn = $('#menu-btn'), m = $('#menu');
    if (!btn || !m) return;
    function set(open) {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      m.classList.toggle('open', open);
      m.setAttribute('aria-hidden', String(!open));
      document.body.classList.toggle('lock', open);
    }
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    $$('a', m).forEach((a) => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    addEventListener('resize', () => { if (innerWidth >= 1100) set(false); });
  })();

  /* ---------- volver arriba ---------- */
  $('#to-top')?.addEventListener('click', () => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));

  /* ---------- canvas del hero ---------- */
  (function net() {
    const cv = $('#net');
    const hero = $('#inicio');
    if (!cv || !hero) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let W = 0, H = 0, dpr = 1, pts = [], packets = [];
    let running = false, inView = true;
    const mouse = { x: -999, y: -999 };

    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 768 ? 55 : 110;
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * .5, vy: (Math.random() - .5) * .5,
        c: Math.random() < .6 ? '63,210,255' : '31,139,255'
      }));
      packets = Array.from({ length: 6 }, () => makePacket());
    }
    function makePacket() {
      let x = Math.random() * W, y = Math.random() * H;
      const path = [{ x, y }];
      let horiz = Math.random() < .5;
      const segs = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < segs; i++) {
        const len = (80 + Math.random() * 180) * (Math.random() < .5 ? -1 : 1);
        if (horiz) x = clamp(x + len, 10, W - 10); else y = clamp(y + len, 10, H - 10);
        path.push({ x, y });
        horiz = !horiz;
      }
      const lens = []; let total = 0;
      for (let i = 1; i < path.length; i++) {
        const l = Math.abs(path[i].x - path[i - 1].x) + Math.abs(path[i].y - path[i - 1].y);
        lens.push(l); total += l;
      }
      return { path, lens, total: Math.max(total, 1), d: 0, speed: 1.1 + Math.random() * 1.2 };
    }
    function posAt(pk, d) {
      d = clamp(d, 0, pk.total);
      for (let i = 0; i < pk.lens.length; i++) {
        if (d <= pk.lens[i] || i === pk.lens.length - 1) {
          const t = pk.lens[i] ? d / pk.lens[i] : 0;
          return { x: lerp(pk.path[i].x, pk.path[i + 1].x, clamp(t)), y: lerp(pk.path[i].y, pk.path[i + 1].y, clamp(t)) };
        }
        d -= pk.lens[i];
      }
      return pk.path[0];
    }
    function frame(animate) {
      ctx.clearRect(0, 0, W, H);
      // trazas de circuito y paquetes
      packets.forEach((pk, idx) => {
        ctx.strokeStyle = 'rgba(63,210,255,.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        pk.path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.stroke();
        if (animate) pk.d += pk.speed;
        if (pk.d > pk.total + 60) packets[idx] = makePacket();
        for (let k = 0; k < 9; k++) {
          const p = posAt(pk, pk.d - k * 7);
          const a = (1 - k / 9) * .9;
          ctx.fillStyle = `rgba(63,210,255,${a})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, k === 0 ? 3 : 2.2 - k * .15, 0, 6.283); ctx.fill();
        }
        const h = posAt(pk, pk.d);
        const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, 14);
        g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.3, 'rgba(63,210,255,.5)'); g.addColorStop(1, 'rgba(63,210,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, 14, 0, 6.283); ctx.fill();
      });
      // partículas
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (animate) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > W) p.vx *= -1;
          if (p.y < 0 || p.y > H) p.vy *= -1;
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 12100 && d2 > 1) { const d = Math.sqrt(d2), f = (110 - d) / 110 * 1.6; p.x += dx / d * f; p.y += dy / d * f; }
        }
        ctx.fillStyle = `rgba(${p.c},.85)`;
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, 6.283); ctx.fill();
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
          if (d2 < 14400) {
            ctx.strokeStyle = `rgba(63,210,255,${(1 - Math.sqrt(d2) / 120) * .32})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
      }
    }
    function loop() {
      if (!running) return;
      frame(true);
      requestAnimationFrame(loop);
    }
    function sync() {
      const should = inView && !document.hidden && !reduced;
      if (should && !running) { running = true; requestAnimationFrame(loop); }
      else if (!should) running = false;
    }
    size();
    frame(false);
    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (!running) frame(false); }, 200); });
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { inView = es[0].isIntersecting; sync(); }).observe(hero);
    }
    hero.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    sync();
  })();

  /* ---------- manifiesto: palabras ---------- */
  const mfEl = $('[data-words]');
  let words = [];
  if (mfEl) {
    (function split(node) {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((tk) => {
            if (!tk) return;
            if (/^\s+$/.test(tk)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = tk;
            frag.appendChild(s); words.push(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) split(n);
      });
    })(mfEl);
    if (reduced) words.forEach((w) => w.style.setProperty('--p', 1));
    else words.forEach((w) => w.style.setProperty('--p', 0));
  }

  /* ---------- cámaras CCTV ---------- */
  const cctvSec = $('#camaras');
  const feeds = $$('.feed');
  const camItems = $$('.cam-item');
  const camList = $('#cam-list');
  const monitor = $('#monitor');
  const camLabel = $('#camlabel');
  let curCam = 0, glitchT, autoT, camInView = false;
  const stickyCctv = () => mqDesk.matches && !reduced;
  function setCam(i) {
    if (i === curCam) return;
    curCam = i;
    if (monitor) { monitor.classList.add('glitch'); clearTimeout(glitchT); glitchT = setTimeout(() => monitor.classList.remove('glitch'), 320); }
    feeds.forEach((f, k) => f.classList.toggle('on', k === i));
    camItems.forEach((it, k) => {
      it.classList.toggle('on', k === i);
      $('.cam-btn', it).setAttribute('aria-expanded', String(k === i));
    });
    if (camLabel) camLabel.textContent = 'CAM ' + pad(i + 1);
  }
  function startAuto() {
    clearInterval(autoT);
    if (stickyCctv() || reduced || !camInView) return;
    camList?.classList.add('auto');
    autoT = setInterval(() => setCam((curCam + 1) % 4), 4500);
  }
  function stopAuto() { clearInterval(autoT); camList?.classList.remove('auto'); }
  camItems.forEach((it, k) => {
    $('.cam-btn', it).addEventListener('click', () => {
      if (stickyCctv() && cctvSec) {
        const top = cctvSec.getBoundingClientRect().top + scrollY;
        const span = cctvSec.offsetHeight - innerHeight;
        scrollTo({ top: top + span * ((k + 0.5) / 4), behavior: 'smooth' });
      } else {
        setCam(k);
        if (!reduced) { stopAuto(); startAuto(); }
      }
    });
  });
  if (cctvSec && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      camInView = es[0].isIntersecting;
      if (camInView) startAuto(); else stopAuto();
    }, { threshold: 0.25 }).observe(cctvSec);
  }
  mqDesk.addEventListener?.('change', () => { stopAuto(); if (camInView) startAuto(); });

  /* ---------- cobertura 360° ---------- */
  const rnodes = $$('.rnode');
  const sweep = $('#sweep');
  const readout = $('#readout');
  const rtext = $('#rtext');
  let curNode = 0;
  function setNode(i) {
    if (i === curNode && rnodes[i]?.classList.contains('act')) return;
    curNode = i;
    rnodes.forEach((n, k) => n.classList.toggle('act', k === i));
    if (rtext && rnodes[i]) rtext.textContent = rnodes[i].dataset.txt;
  }
  setNode(0);

  /* ---------- antes / después ---------- */
  (function beforeAfter() {
    const s = $('#ba');
    if (!s) return;
    let pos = 50, touched = false, inView = false, dragging = false;
    function set(p) {
      pos = clamp(p, 0, 100);
      s.style.setProperty('--pos', pos + '%');
      s.setAttribute('aria-valuenow', String(Math.round(pos)));
      s.setAttribute('aria-valuetext', `Mostrando ${Math.round(pos)}% del estado anterior`);
    }
    const fromEvent = (e) => { const r = s.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    s.addEventListener('pointerdown', (e) => { dragging = true; touched = true; s.setPointerCapture(e.pointerId); fromEvent(e); });
    s.addEventListener('pointermove', (e) => { if (dragging) fromEvent(e); });
    const end = () => { dragging = false; };
    s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
    s.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 10 : 4;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { touched = true; set(pos - step); e.preventDefault(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { touched = true; set(pos + step); e.preventDefault(); }
      else if (e.key === 'Home') { touched = true; set(0); e.preventDefault(); }
      else if (e.key === 'End') { touched = true; set(100); e.preventDefault(); }
    });
    set(50);
    if (reduced) return;
    let t0 = null, started = false, raf = 0;
    function auto(now) {
      if (touched || !inView) { raf = 0; return; }
      if (t0 === null) t0 = now;
      const t = (now - t0) / 1000;
      if (t < 1.6) set(lerp(15, 85, 1 - Math.pow(1 - clamp(t / 1.6), 3)));
      else if (t < 3.2) set(lerp(85, 50, 1 - Math.pow(1 - clamp((t - 1.6) / 1.6), 3)));
      else set(50 + 30 * Math.sin((t - 3.2) * 0.55));
      raf = requestAnimationFrame(auto);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => {
        inView = es[0].isIntersecting;
        if (inView && !touched && !raf) { if (!started) { started = true; set(15); } raf = requestAnimationFrame(auto); }
      }, { threshold: 0.35 }).observe(s);
    }
  })();

  /* ---------- FAQ animado ---------- */
  $$('.qa').forEach((d) => {
    const sm = $('summary', d);
    sm.addEventListener('click', (e) => {
      if (reduced) return;
      e.preventDefault();
      if (d.open) {
        d.classList.remove('is-open');
        setTimeout(() => { d.open = false; }, 480);
      } else {
        d.open = true;
        requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
      }
    });
    if (d.open) d.classList.add('is-open');
  });

  /* ---------- formulario → WhatsApp ---------- */
  (function form() {
    const f = $('#wa-form');
    if (!f) return;
    const name = $('#f-nombre'), err = $('#e-nombre'), ok = $('#form-ok');
    name.addEventListener('input', () => { err.textContent = ''; name.removeAttribute('aria-invalid'); });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const n = name.value.trim();
      if (n.length < 2) {
        err.textContent = 'Escribe tu nombre para poder atenderte.';
        name.setAttribute('aria-invalid', 'true');
        name.focus();
        return;
      }
      if (!HAS_WA) { ok.textContent = 'Por ahora escríbenos por correo.'; return; }
      const svc = (f.querySelector('input[name="servicio"]:checked') || {}).value || 'Otro servicio';
      const extra = $('#f-msg').value.trim();
      const msg = `Hola, soy ${n}. Me interesa: ${svc}. ${extra}`.trim();
      ok.textContent = 'Abriendo WhatsApp…';
      window.open(waUrl(msg), '_blank', 'noopener');
      setTimeout(() => { ok.textContent = '¡Listo! Te respondemos por WhatsApp.'; }, 1800);
    });
  })();

  /* ---------- tilt de tarjetas (solo puntero fino) ---------- */
  if (mqFine.matches && !reduced) {
    $$('.card-pc').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', (px * 100) + '%');
        c.style.setProperty('--my', (py * 100) + '%');
        c.style.transform = `perspective(900px) rotateX(${((.5 - py) * 12).toFixed(2)}deg) rotateY(${((px - .5) * 12).toFixed(2)}deg)`;
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
  }

  /* ---------- cursor-halo e inclinación del núcleo ---------- */
  const halo = $('#halo');
  const scene = $('#scene');
  const ptr = { x: innerWidth / 2, y: innerHeight / 2, hx: innerWidth / 2, hy: innerHeight / 2, rx: 0, ry: 0, trx: 0, tr_y: 0, active: false };
  if (mqFine.matches && !reduced) {
    addEventListener('pointermove', (e) => {
      ptr.x = e.clientX; ptr.y = e.clientY; ptr.active = true;
      if (halo) halo.classList.add('on');
      if (scene && mqDesk.matches) {
        const r = scene.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        ptr.tr_y = clamp((e.clientX - cx) / (innerWidth / 2), -1, 1) * 8;
        ptr.trx = clamp(-(e.clientY - cy) / (innerHeight / 2), -1, 1) * 8;
      }
    }, { passive: true });
    document.addEventListener('pointerleave', () => halo?.classList.remove('on'));
  }

  /* =========================================================
     Bucle único de scroll
     ========================================================= */
  const bar = $('#pbar');
  const dialRing = $('#dial-ring');
  const dialN = $('#dial-n');
  const header = $('#top-header');
  const heroInner = $('#hero-inner');
  const core = $('#core');
  const ticker = $('#ticker');
  const mfSec = $('#manifiesto');
  const mfRing = $('#mf-ring');
  const covSec = $('#cobertura');
  const procSec = $('#proceso');
  const procTrack = $('#proc-track');
  const procFill = $('#proc-fill');
  const circuit = $('#circuit-path');
  const dot = $('#circuit-dot');
  const panels = $$('.panel');
  const whyCards = $$('.why-card');
  const footer = $('#footer');
  const f360 = $('#f360');

  const M = {};
  function metrics() {
    const vh = innerHeight;
    const get = (el) => el ? { top: el.getBoundingClientRect().top + scrollY, h: el.offsetHeight } : null;
    M.vh = vh;
    M.mf = get(mfSec); M.cctv = get(cctvSec); M.cov = get(covSec); M.proc = get(procSec); M.foot = get(footer);
    M.doc = document.documentElement.scrollHeight;
    if (procTrack) M.trackW = procTrack.scrollWidth;
    if (circuit) M.clen = circuit.getTotalLength ? circuit.getTotalLength() : 0;
  }
  metrics();
  addEventListener('resize', metrics);
  addEventListener('load', () => { metrics(); setTimeout(metrics, 600); });
  if (document.fonts?.ready) document.fonts.ready.then(metrics);
  setTimeout(metrics, 1500);

  const prog = (m) => (m && m.h > M.vh ? clamp((scrollY - m.top) / (m.h - M.vh)) : 0);
  let lastY = scrollY, sk = 0, lastWordP = [];
  let lastNode = -1;

  function frame() {
    const y = scrollY;
    const vh = M.vh;
    const docP = clamp(y / Math.max(1, M.doc - vh));

    // progreso global
    if (bar) bar.style.transform = `scaleX(${docP.toFixed(4)})`;
    if (dialRing) dialRing.setAttribute('stroke-dashoffset', String(360 - docP * 360));
    if (dialN) dialN.textContent = pad(Math.round(docP * 360), 3) + '°';
    if (header) header.classList.toggle('solid', y > 40);

    // hero: desvanecer y parallax
    if (!reduced && y < vh * 1.3) {
      const hp = clamp(y / (vh * 0.9));
      if (heroInner) heroInner.style.opacity = String(1 - hp * 0.95);
      if (core) core.style.transform = `translateY(${(y * 0.12).toFixed(1)}px) scale(${(1 - 0.15 * hp).toFixed(3)})`;
    }
    // inclinación del núcleo y halo
    if (scene && mqDesk.matches && !reduced) {
      ptr.rx = lerp(ptr.rx, ptr.trx, 0.06); ptr.ry = lerp(ptr.ry, ptr.tr_y, 0.06);
      scene.style.setProperty('--rx', ptr.rx.toFixed(2) + 'deg');
      scene.style.setProperty('--ry', ptr.ry.toFixed(2) + 'deg');
    }
    if (halo && mqFine.matches && !reduced) {
      ptr.hx = lerp(ptr.hx, ptr.x, 0.14); ptr.hy = lerp(ptr.hy, ptr.y, 0.14);
      halo.style.transform = `translate(${ptr.hx.toFixed(1)}px,${ptr.hy.toFixed(1)}px)`;
    }

    // ticker: inclinación por velocidad
    if (ticker && !reduced) {
      const v = y - lastY;
      sk = lerp(sk, clamp(v * 0.08, -3, 3), 0.12);
      ticker.style.setProperty('--sk', sk.toFixed(2) + 'deg');
    }
    lastY = y;

    // manifiesto
    if (M.mf && words.length && !reduced) {
      const p = prog(M.mf);
      const pp = clamp((p - 0.08) / 0.72);
      const n = words.length;
      for (let i = 0; i < n; i++) {
        const v = Math.round(clamp((pp * (n + 4) - i) / 4) * 50) / 50;
        if (lastWordP[i] !== v) { lastWordP[i] = v; words[i].style.setProperty('--p', v); }
      }
      if (mfRing) mfRing.style.setProperty('--rot', (p * 180).toFixed(1) + 'deg');
    }

    // cámaras CCTV (solo con sticky)
    if (M.cctv && stickyCctv()) {
      const p = prog(M.cctv);
      const idx = Math.min(3, Math.floor(p * 4));
      setCam(idx);
      const frac = clamp(p * 4 - idx);
      camItems.forEach((it, k) => it.style.setProperty('--cp', k === idx ? frac.toFixed(3) : (k < idx ? 1 : 0)));
    }

    // cobertura
    if (M.cov && sweep && !reduced) {
      const p = prog(M.cov);
      const ang = p * 360;
      sweep.style.setProperty('--ang', ang.toFixed(1) + 'deg');
      if (readout) readout.textContent = 'ÁNGULO ' + pad(Math.round(ang), 3) + '°';
      const ni = Math.round(ang / 60) % 6;
      if (ni !== lastNode) { lastNode = ni; setNode(ni); }
    }

    // proceso
    if (M.proc && procTrack && !reduced) {
      if (mqDesk.matches) {
        const p = prog(M.proc);
        const maxX = Math.max(0, (M.trackW || procTrack.scrollWidth) - innerWidth);
        procTrack.style.setProperty('--tx', (-p * maxX).toFixed(1) + 'px');
        if (circuit) circuit.setAttribute('stroke-dashoffset', String(1 - p));
        if (dot && circuit && M.clen) {
          const pt = circuit.getPointAtLength(p * M.clen);
          const svg = $('#proc-circuit');
          const w = svg.clientWidth, h = svg.clientHeight;
          dot.style.left = `calc(8vw + ${(pt.x / 1000 * w).toFixed(1)}px)`;
          dot.style.top = (pt.y / 40 * h).toFixed(1) + 'px';
        }
        const act = Math.round(p * (panels.length - 1));
        panels.forEach((pn, k) => pn.classList.toggle('act', k === act));
      } else {
        procTrack.style.removeProperty('--tx');
        const r = procTrack.getBoundingClientRect();
        const f = clamp((vh * 0.65 - r.top) / r.height);
        procFill?.parentElement && procTrack.style.setProperty('--pf', f.toFixed(3));
      }
    }

    // tarjetas apiladas (solo escritorio)
    if (mqDesk.matches && !reduced && whyCards.length) {
      const rects = whyCards.map((c) => c.getBoundingClientRect());
      whyCards.forEach((c, i) => {
        if (i === whyCards.length - 1) { c.style.setProperty('--sc', 1); c.style.setProperty('--dim', 0); return; }
        const nextTop = rects[i + 1].top;
        const stuck = 110 + (i + 1) * 22;
        const h = rects[i].height + 32;
        const p = clamp(1 - (nextTop - stuck) / h);
        c.style.setProperty('--sc', (1 - 0.06 * p).toFixed(3));
        c.style.setProperty('--dim', (0.5 * p).toFixed(3));
      });
    }

    // footer 360
    if (M.foot && f360 && !reduced) {
      const f = clamp((y + vh - M.foot.top) / (M.foot.h * 0.9));
      f360.style.setProperty('--fp', f.toFixed(3));
      f360.style.setProperty('--fy', ((1 - f) * 50).toFixed(1) + 'px');
    }
  }

  if (reduced) {
    frame();
    addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
  } else {
    (function loop() {
      if (!document.hidden) frame();
      requestAnimationFrame(loop);
    })();
  }
})();
