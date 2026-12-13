/* Shared engine for the Pichwai Lotus, Marigold Mela and Moonlit Night designs.
   Content comes from js/data.js; each design's own script (js/lotus.js, js/marigold.js, js/midnight.js) builds its page.
   Performance rules followed everywhere: animate only transform and opacity, one canvas for particles,
   no endlessly repainting SVG, and nothing runs while it is off screen. */
window.Kit = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const enc = encodeURIComponent;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IST = s => new Date(s + ':00+05:30');
  const stamp = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const fmtTime = s => { let [h, m] = s.slice(11).split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; };
  const fmtDay = s => IST(s).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
  const fmtShort = s => IST(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
  const mapDir = v => v.mapLink || `https://www.google.com/maps/dir/?api=1&destination=${enc(v.query)}`;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  if (G && ST) G.registerPlugin(ST);
  if (G) G.globalTimeline.timeScale(1.2);
  const anim = !!(G && !reduce);
  const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* unsupported */ } };
  const params = new URLSearchParams(location.search);
  const guest = (params.get('to') || params.get('guest') || '').trim().slice(0, 60);
  const img = n => `img/${n}.jpg`, thumb = n => `img/sm/${n}.jpg`;
  const SHORT = { mehndi: 'Mehndi', raas: 'Raas', haldi: 'Haldi', grah: 'Grahshanti', wedding: 'Wedding' };
  const framed = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  const mapFrame = v => framed ? '' : `<iframe loading="lazy" title="Map to ${esc(v.name)}" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${enc(v.query)}&z=15&output=embed"></iframe>`;
  const split = (el, cls = 'ch') => { const t = el.textContent; el.setAttribute('aria-label', t); el.innerHTML = [...t].map(c => `<span class="${cls}" aria-hidden="true">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join(''); return $$('.' + cls, el); };

  /* ---------- calendar ---------- */
  const gcal = e => {
    const v = VENUES[e.venue], s = IST(e.start), end = new Date(s.getTime() + e.hours * 3600e3);
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${enc(e.name + ' · Liza & Krutarth')}&dates=${stamp(s)}/${stamp(end)}&details=${enc(e.line)}&location=${enc(v.name + ', ' + v.address)}&ctz=Asia/Kolkata`;
  };
  const ics = () => {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Liza & Krutarth//Wedding//EN', 'CALSCALE:GREGORIAN'];
    EVENTS.forEach((e, i) => {
      const v = VENUES[e.venue], s = IST(e.start), end = new Date(s.getTime() + e.hours * 3600e3);
      L.push('BEGIN:VEVENT', `UID:liza-krutarth-${i}@invite`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(s)}`, `DTEND:${stamp(end)}`, `SUMMARY:${e.name} · Liza & Krutarth`, `DESCRIPTION:${e.line}`, `LOCATION:${(v.name + ', ' + v.address).replace(/,/g, '\\,')}`, 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([L.join('\r\n')], { type: 'text/calendar' })); a.download = 'liza-krutarth-wedding.ics'; document.body.appendChild(a); a.click(); a.remove(); } catch (err) { /* blocked in previews */ }
  };
  const share = `https://wa.me/?text=${enc(`You're invited to the wedding of Liza & Krutarth · Sunday, 31st January 2027 · Someshwar Farm, Surat.\n${location.href.split(/[?#]/)[0]}`)}`;

  /* ---------- countdown ---------- */
  const countdown = cb => {
    const t = IST(CONFIG.weddingStart).getTime();
    const tick = () => {
      let s = Math.max(0, (t - Date.now()) / 1000);
      const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s = Math.floor(s - m * 60);
      cb({ d, h, m, s, done: t <= Date.now() });
    };
    tick(); return setInterval(tick, 1000);
  };
  const flip = (el, v) => {
    v = String(v); if (el.textContent === v) return; el.textContent = v;
    if (anim && el.dataset.ready) G.fromTo(el, { yPercent: -50, opacity: 0, rotateX: 70 }, { yPercent: 0, opacity: 1, rotateX: 0, duration: .45, ease: 'back.out(2)' });
    el.dataset.ready = 1;
  };
  const pad = n => String(n).padStart(2, '0');

  /* ---------- music: the song from CONFIG.music, or a soft santoor & tanpura melody ---------- */
  const synth = (() => {
    let C, master, timer, next = 0, tan = 0, mel = 0, idx = 7, phrase = 0;
    const SA = 146.83, SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
    const note = i => SA * 2 * SCALE[((i % 5) + 5) % 5] * 2 ** Math.floor(i / 5);
    const setup = () => {
      C = new (window.AudioContext || window.webkitAudioContext)();
      master = C.createGain(); master.gain.value = 0; master.connect(C.destination);
      const rev = C.createConvolver(), len = C.sampleRate * 3, ir = C.createBuffer(2, len, C.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
      rev.buffer = ir; const wet = C.createGain(); wet.gain.value = .5; rev.connect(wet); wet.connect(master);
      C.bus = C.createGain(); C.bus.connect(master); C.bus.connect(rev);
    };
    const voice = (f, t, dur, vol, type, cut) => {
      const o = C.createOscillator(), g = C.createGain(), lp = C.createBiquadFilter();
      o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = cut;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(lp); lp.connect(g); g.connect(C.bus); o.start(t); o.stop(t + dur + .05);
    };
    const pluck = (f, t, v) => { voice(f, t, 2.4, v, 'triangle', 3200); voice(f * 2, t, 1.2, v * .25, 'sine', 5000); voice(f * 3.01, t, .5, v * .08, 'sine', 6000); };
    const schedule = () => {
      while (next < C.currentTime + .6) {
        if (next >= tan) { [SA * .75, SA, SA, SA / 2].forEach((f, k) => { const t = tan + k * 1.3; voice(f, t, 4.5, .05, 'sawtooth', 900); voice(f * 1.003, t, 4.5, .03, 'sawtooth', 700); }); tan += 5.2; }
        if (next >= mel) {
          if (phrase <= 0) { phrase = 5 + Math.floor(Math.random() * 6); mel += 1.6; }
          else {
            idx = Math.max(3, Math.min(12, idx + [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)]));
            pluck(note(idx), mel, .11); if (Math.random() < .2) pluck(note(idx), mel + .12, .05);
            mel += [.45, .45, .9, .9, .3, 1.35][Math.floor(Math.random() * 6)]; phrase--;
          }
        }
        next = Math.min(tan, mel);
      }
    };
    return {
      play: async () => {
        if (!C) setup(); await C.resume();
        if (!timer) { next = tan = mel = C.currentTime + .1; timer = setInterval(schedule, 150); schedule(); }
        master.gain.cancelScheduledValues(C.currentTime); master.gain.setTargetAtTime(.9, C.currentTime, .8);
      },
      pause: () => { if (C) { master.gain.setTargetAtTime(0, C.currentTime, .25); setTimeout(() => { if (master.gain.value < .05) { clearInterval(timer); timer = null; } }, 1200); } },
    };
  })();
  let playing = false;
  const music = (() => {
    const M = CONFIG.music || {}, vol = Math.max(0, Math.min(1, M.volume ?? .7));
    let a = null, useSynth = !M.file, fade = 0, started = false;
    if (M.file) {
      a = new Audio(); a.preload = 'none'; a.loop = true; a.src = M.file; a.volume = 0;
      a.addEventListener('error', () => { if (!useSynth) { useSynth = true; if (playing) synth.play(); } });
    }
    const ramp = (to, ms, done) => {
      cancelAnimationFrame(fade); const from = a.volume, t0 = performance.now();
      const step = t => { const k = Math.max(0, Math.min(1, (t - t0) / ms)); a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) fade = requestAnimationFrame(step); else if (done) done(); };
      fade = requestAnimationFrame(step);
    };
    return {
      get title() { return useSynth ? '' : (M.title || ''); },
      async play() {
        if (useSynth) return synth.play();
        if (!started && M.start) { try { a.currentTime = M.start; } catch (e) { a.addEventListener('loadedmetadata', () => { a.currentTime = M.start; }, { once: true }); } }
        started = true;
        try { await a.play(); ramp(vol, 2000); }
        catch (err) { if (err && err.name === 'NotAllowedError') throw err; useSynth = true; return synth.play(); }
      },
      pause() { if (useSynth) return synth.pause(); if (document.hidden) { cancelAnimationFrame(fade); a.pause(); return; } ramp(0, 500, () => a.pause()); },   // hidden tabs get no animation frames, so stop at once
    };
  })();
  let mBtn = null, want = true, trying = false;   // want: the guest has not switched the music off
  try { if (sessionStorage.getItem('kit-music') === 'off') want = false; } catch (e) { /* private mode */ }
  const remember = () => { try { if (want) sessionStorage.removeItem('kit-music'); else sessionStorage.setItem('kit-music', 'off'); } catch (e) { /* private mode */ } };
  const setPlaying = on => {
    playing = on; if (!mBtn) return;
    mBtn.setAttribute('aria-pressed', on); mBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
    mBtn.classList.toggle('waiting', !on && want);
    const t = $('.m-txt', mBtn); if (t) t.textContent = on ? (music.title ? `♪ ${music.title}` : 'Music on') : want ? 'Tap for music' : 'Music off';
  };
  // Phones only allow sound from inside a tap or key handler, so play() is called right here, never after a delay.
  const startMusic = () => {
    if (playing || trying) return Promise.resolve(playing);
    want = true; remember(); trying = true;
    let p; try { p = music.play(); } catch (e) { p = Promise.reject(e); }
    return Promise.resolve(p).then(() => { trying = false; if (want) setPlaying(true); else music.pause(); return want; }, () => { trying = false; setPlaying(false); return false; });
  };
  const stopMusic = () => { want = false; remember(); music.pause(); setPlaying(false); };
  // The music stays on: it starts with the guest's first tap or key press anywhere on the page, and comes back
  // after they switch apps or take a call (on the next tap, if the phone will not allow it straight away).
  const onGesture = e => { if (!want || playing || trying || document.hidden || (mBtn && mBtn.contains(e.target))) return; startMusic(); };
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(t => document.addEventListener(t, onGesture, true));
  let hid = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (playing) { hid = true; music.pause(); setPlaying(false); } }
    else if (hid && want) { hid = false; startMusic(); }
  });
  const bindMusic = btn => {
    mBtn = btn; setPlaying(playing);
    btn.addEventListener('click', () => { if (playing || trying) stopMusic(); else startMusic(); });
  };

  /* ---------- particles: one canvas for petals, stars, confetti and sparks ---------- */
  const makeFx = ({ colors, kind = 'petal', sparks: SPARK = ['#f3dc9a', '#ffe9b0', '#ffffff'], z = 70 } = {}) => {
    const cv = document.createElement('canvas'); cv.className = 'kit-fx'; cv.style.zIndex = z; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    const cx = cv.getContext('2d');
    let W, H, dpr, parts = [], sparks = [], running = false, ambient = 0, burstAt = 0;
    const sprite = (c, blur) => {
      const s = 64, padd = 18, o = document.createElement('canvas'); o.width = o.height = s + padd * 2;
      const g = o.getContext('2d'); g.translate(o.width / 2, o.height / 2); if (blur) g.filter = `blur(${blur}px)`;
      if (kind === 'star') {
        const r = s * .46, gl = g.createRadialGradient(0, 0, 0, 0, 0, r); gl.addColorStop(0, c[1]); gl.addColorStop(.25, c[0]); gl.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gl; g.beginPath(); g.arc(0, 0, r, 0, 6.29); g.fill(); g.fillStyle = c[1]; g.beginPath();
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? s * .07 : s * .42; g.lineTo(Math.sin(a) * rr, -Math.cos(a) * rr); }
        g.closePath(); g.fill(); return o;
      }
      if (kind === 'confetti') { g.fillStyle = c[0]; g.fillRect(-s * .18, -s * .32, s * .36, s * .64); g.fillStyle = c[1]; g.fillRect(-s * .18, -s * .32, s * .36, s * .14); return o; }
      const gr = g.createLinearGradient(0, s * .45, 0, -s * .45); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.beginPath();
      if (kind === 'marigold') { g.ellipse(0, 0, s * .3, s * .42, 0, 0, 6.29); g.fill(); g.strokeStyle = 'rgba(120,40,0,.25)'; g.lineWidth = 1.4; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 4, s * .36); g.lineTo(k * 6, -s * .3); g.stroke(); } return o; }
      g.moveTo(0, s * .45); g.bezierCurveTo(-s * .5, s * .15, -s * .42, -s * .45, -s * .08, -s * .42); g.quadraticCurveTo(0, -s * .34, s * .08, -s * .42);
      g.bezierCurveTo(s * .42, -s * .45, s * .5, s * .15, 0, s * .45); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, s * .38); g.quadraticCurveTo(-3, 0, 0, -s * .3); g.stroke();
      return o;
    };
    const SPR = colors.map(c => [sprite(c, 0), sprite(c, 2.5), sprite(c, 7)]);
    const resize = () => { dpr = innerWidth < 760 ? 1 : Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const LAYERS = [{ s: [9, 14], v: [.35, .6], b: 0, a: .75 }, { s: [16, 24], v: [.7, 1.1], b: 1, a: .9 }, { s: [40, 58], v: [1.6, 2.3], b: 2, a: .8 }];
    const mk = (burst, layer) => {
      const L = LAYERS[layer], c = Math.floor(Math.random() * colors.length);
      return { L: layer, x: Math.random() * W, y: burst ? -Math.random() * H * 1.2 - 20 : -60, s: L.s[0] + Math.random() * (L.s[1] - L.s[0]), vy: L.v[0] + Math.random() * (L.v[1] - L.v[0]),
        vx: (Math.random() - .5) * .5, r: Math.random() * 6.28, vr: (Math.random() - .5) * .04, ph: Math.random() * 6.28, img: SPR[c][L.b], a: L.a };
    };
    const frame = () => {
      cx.clearRect(0, 0, W, H);
      const cap = ambient * (W < 700 ? 10 : 20), fading = !ambient && performance.now() - burstAt > 6000;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.ph += .02; p.x += p.vx + Math.sin(p.ph) * .6 * (p.L + 1) * .5; p.y += p.vy; p.r += p.vr;
        if (fading) { p.a -= .015; if (p.a <= 0) { parts.splice(i, 1); continue; } }
        if (p.y > H + 70) { if (parts.length > cap) { parts.splice(i, 1); continue; } Object.assign(p, mk(false, p.L)); }
        const k = p.s / 64, fl = kind === 'star' ? 1 : .35 + .65 * Math.abs(Math.cos(p.ph * 1.3));
        cx.setTransform(dpr * Math.cos(p.r), dpr * Math.sin(p.r), -dpr * Math.sin(p.r) * fl, dpr * Math.cos(p.r) * fl, p.x * dpr, p.y * dpr);
        cx.globalAlpha = p.a; cx.drawImage(p.img, -p.img.width * k / 2, -p.img.height * k / 2, p.img.width * k, p.img.height * k);
      }
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const k = sparks[i]; k.x += k.vx; k.y += k.vy; k.vy += k.g; k.vx *= .97; k.life -= k.dl;
        if (k.life <= 0) { sparks.splice(i, 1); continue; }
        cx.globalAlpha = k.life; cx.fillStyle = k.c; cx.beginPath(); cx.arc(k.x, k.y, k.r * (.4 + .6 * k.life), 0, 6.29); cx.fill();
      }
      cx.globalAlpha = 1;
      if (parts.length || sparks.length) requestAnimationFrame(frame); else { running = false; cx.clearRect(0, 0, W, H); }
    };
    const start = () => { if (reduce || running) return; running = true; requestAnimationFrame(frame); };
    resize(); addEventListener('resize', resize);
    return {
      burst(n = 1) { const sm = W < 700; burstAt = performance.now(); [[sm ? 26 : 50, 0], [sm ? 10 : 22, 1], [sm ? 3 : 6, 2]].forEach(([k, l]) => { for (let i = 0; i < k * n; i++) parts.push(mk(true, l)); }); start(); },
      setAmbient(v) { if (ambient === v) return; ambient = v; if (v && !parts.length) this.burst(.2); },
      pop(x, y, n = 16, cols = SPARK, spread = 1) {
        if (reduce) return;
        for (let i = 0; i < n; i++) { const a = Math.random() * 6.29, v = (1.5 + Math.random() * 4.5) * spread;
          sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, g: .12, r: 1.6 + Math.random() * 2.6, life: 1, dl: .018 + Math.random() * .02, c: cols[i % cols.length] }); }
        if (sparks.length > 400) sparks.splice(0, sparks.length - 400);
        start();
      },
      trail(x, y) {
        if (reduce || sparks.length > 160) return;
        sparks.push({ x, y, vx: (Math.random() - .5) * .8, vy: Math.random() * .6 + .2, g: .02, r: 1.2 + Math.random() * 1.8, life: 1, dl: .03, c: SPARK[Math.floor(Math.random() * SPARK.length)] });
        start();
      },
    };
  };
  /* sparkle trail behind the finger or mouse, and a tap shower on quiet areas */
  const playful = (fx, isOpen) => {
    let raf = 0, x = 0, y = 0;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (isOpen()) fx.trail(x, y); }); }, { passive: true });
    addEventListener('click', e => { if (!isOpen() || e.target.closest('a,button,input,canvas,iframe,[data-photo],[data-tap],.kit-lb')) return; fx.pop(e.clientX, e.clientY, 14); });
  };
  /* pointer / phone-tilt parallax: calls fn(nx, ny) with values from -0.5 to 0.5 */
  const tilt = fn => {
    if (!anim) return;
    let raf = 0, nx = 0, ny = 0;
    const go = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; fn(nx, ny); }); };
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; nx = e.clientX / innerWidth - .5; ny = e.clientY / innerHeight - .5; go(); }, { passive: true });
    addEventListener('deviceorientation', e => { if (e.gamma == null) return; nx = Math.max(-1, Math.min(1, e.gamma / 30)) * .5; ny = Math.max(-1, Math.min(1, (e.beta - 45) / 30)) * .5; go(); }, { passive: true });
  };

  /* ---------- the photo album (lightbox) ---------- */
  const album = (() => {
    let lb, track, n, built = false, last = null;
    const build = () => {
      lb = document.createElement('div'); lb.className = 'kit-lb'; lb.hidden = true;
      lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Photo album');
      lb.innerHTML = `<div class="kit-lb-top"><span class="kit-lb-n"></span><button class="kit-lb-x" type="button" aria-label="Close album">×</button></div>
        <div class="kit-lb-track" tabindex="0">${ALBUM.map((p, i) => `<figure><img src="${thumb(p)}" data-full="${img(p)}" alt="Photo ${i + 1} of ${ALBUM.length}" loading="lazy" decoding="async"></figure>`).join('')}</div>
        <button class="kit-lb-nav prev" type="button" aria-label="Previous photo">‹</button><button class="kit-lb-nav next" type="button" aria-label="Next photo">›</button>`;
      document.body.appendChild(lb); track = $('.kit-lb-track', lb); n = $('.kit-lb-n', lb);
      track.addEventListener('scroll', () => { const i = idx(); n.textContent = `${i + 1} / ${ALBUM.length}`; sharpen(i); }, { passive: true });
      bindZoom();
      $('.kit-lb-x', lb).addEventListener('click', close);
      $('.prev', lb).addEventListener('click', () => go(idx() - 1, true)); $('.next', lb).addEventListener('click', () => go(idx() + 1, true));
      addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(idx() + 1, true); if (e.key === 'ArrowLeft') go(idx() - 1, true); });
      built = true;
    };
    const idx = () => Math.round(track.scrollLeft / track.clientWidth);
    // double-tap (or double-click) a photo to zoom in on that spot, drag to look around, double-tap again to zoom out
    let zi = null, zk = 1, zt = [0, 0], zo = [0, 0], zdrag = null, ztap = null;
    const zDraw = () => { if (zi) zi.style.transform = zk > 1 ? `translate(${zt[0]}px,${zt[1]}px) scale(${zk})` : ''; };
    const zClamp = () => { const w = zi.offsetWidth, h = zi.offsetHeight; zt[0] = Math.max(-(zk - 1) * (w - zo[0]), Math.min(zo[0] * (zk - 1), zt[0])); zt[1] = Math.max(-(zk - 1) * (h - zo[1]), Math.min(zo[1] * (zk - 1), zt[1])); };
    const zOut = () => { if (!zi) return; zk = 1; zDraw(); zi = null; track.classList.remove('kit-zoomed'); };
    const bindZoom = () => {
      track.addEventListener('pointerdown', e => {
        const im = e.target.closest('img'); if (!im) return;
        zdrag = { id: e.pointerId, x: e.clientX, y: e.clientY, t0: [...zt], moved: 0, im };
        if (zi === im) { try { track.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } track.classList.add('kit-panning'); }
      });
      track.addEventListener('pointermove', e => {
        const d = zdrag; if (!d || d.id !== e.pointerId) return;
        d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x, e.clientY - d.y));
        if (zi === d.im && zk > 1) { zt = [d.t0[0] + e.clientX - d.x, d.t0[1] + e.clientY - d.y]; zClamp(); zDraw(); }
      });
      const end = e => {
        const d = zdrag; if (!d || d.id !== e.pointerId) return; zdrag = null; track.classList.remove('kit-panning');
        if (e.type !== 'pointerup' || d.moved > 10) return;
        const now = performance.now();
        if (ztap && now - ztap.t < 330 && Math.hypot(e.clientX - ztap.x, e.clientY - ztap.y) < 40) {
          ztap = null;
          if (zi) { zOut(); return; }
          const r = d.im.getBoundingClientRect(); zi = d.im; zk = 2.5; zt = [0, 0];
          zo = [Math.max(0, Math.min(r.width, e.clientX - r.left)), Math.max(0, Math.min(r.height, e.clientY - r.top))];
          zi.style.transformOrigin = `${zo[0]}px ${zo[1]}px`; track.classList.add('kit-zoomed'); zDraw();
          return;
        }
        ztap = { t: now, x: e.clientX, y: e.clientY };
      };
      track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
      track.addEventListener('scroll', () => { if (zi && track.children[idx()] && !track.children[idx()].contains(zi)) zOut(); }, { passive: true });
    };
    const sharpen = i => [i, i + 1, i - 1, i + 2].forEach(k => {   // full-size photo for this slide and its neighbours, swapped in once decoded
      const f = track.children[k], im = f && f.querySelector('img[data-full]'); if (!im) return;
      const url = im.dataset.full; delete im.dataset.full; im.loading = 'eager';
      const pre = new Image(); pre.src = url; (pre.decode ? pre.decode() : Promise.resolve()).catch(() => {}).then(() => { im.src = url; });
    });
    const go = (i, smooth) => { zOut(); i = Math.max(0, Math.min(ALBUM.length - 1, i)); sharpen(i); track.scrollTo({ left: i * track.clientWidth, behavior: smooth && !reduce ? 'smooth' : 'auto' }); n.textContent = `${i + 1} / ${ALBUM.length}`; };
    function open(name) { if (!built) build(); last = document.activeElement; lb.hidden = false; document.documentElement.style.overflow = 'hidden'; go(Math.max(0, ALBUM.indexOf(name)), false); $('.kit-lb-x', lb).focus(); }
    function close() { zOut(); lb.hidden = true; document.documentElement.style.overflow = ''; if (last) last.focus(); }
    return { open, close };
  })();
  const bindPhotos = (root = document) => $$('[data-photo]', root).forEach(f => {
    if (f.dataset.bound) return; f.dataset.bound = 1;
    f.addEventListener('click', () => { if (f.dataset.dragged) { delete f.dataset.dragged; return; } album.open(f.dataset.photo); });
  });

  /* ---------- loader: fonts + one key image, never longer than 3.5s ---------- */
  const ready = (imgSrc, cb) => {
    const loader = $('#loader'), bar = $('#ldBar');
    let done = false; const go = () => { if (done) return; done = true; if (loader) { loader.classList.add('done'); setTimeout(() => loader.remove(), 900); } cb(); };
    window.__startIntro = go;
    if (!loader || loader.classList.contains('done')) return go();
    const jobs = [document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = imgSrc; })];
    let k = 0; const step = () => { k++; if (bar) bar.style.transform = `scaleX(${.15 + .85 * k / jobs.length})`; };
    Promise.race([Promise.all(jobs.map(j => Promise.resolve(j).then(step, step))), new Promise(r => setTimeout(r, 3500))]).then(() => setTimeout(go, reduce ? 0 : 300));
  };

  /* ---------- run something only while it is on screen ---------- */
  const whenVisible = (el, on, off) => {
    if (!('IntersectionObserver' in window)) return on();
    new IntersectionObserver(es => es.forEach(e => (e.isIntersecting ? on : off)())).observe(el);
  };

  /* ---------- shared styles: particles, album, and the moving parts of the ceremony artwork ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .kit-fx{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
  .kit-lb{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:var(--lb-bg,#120b08);color:var(--lb-ink,#f3dc9a)}
  .kit-lb[hidden]{display:none}
  .kit-lb-top{display:flex;justify-content:space-between;align-items:center;padding:calc(10px + env(safe-area-inset-top)) max(4vw,16px) 10px;font:500 12px/1 var(--sans,system-ui);letter-spacing:.3em}
  .kit-lb-x{width:48px;height:48px;border-radius:50%;border:1px solid currentColor;background:none;color:inherit;font:300 30px/1 system-ui;cursor:pointer}
  .kit-lb-track{flex:1;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;outline:none}
  .kit-lb-track::-webkit-scrollbar{display:none}
  .kit-lb-track figure{flex:0 0 100%;margin:0;scroll-snap-align:center;display:grid;place-items:center;padding:0 max(4vw,12px) calc(20px + env(safe-area-inset-bottom))}
  .kit-lb-track img{max-width:100%;max-height:calc(100svh - 100px);object-fit:contain;box-shadow:0 30px 70px -20px #000;transition:transform .4s cubic-bezier(.2,.7,.2,1);cursor:zoom-in;-webkit-user-select:none;user-select:none;-webkit-user-drag:none}
  .kit-lb-track.kit-zoomed{overflow:hidden;touch-action:none}
  .kit-lb-track.kit-zoomed img{cursor:grab;position:relative;z-index:2}
  .kit-lb-track.kit-panning img{transition:none;cursor:grabbing}
  .kit-lb-nav{position:absolute;top:50%;width:54px;height:54px;margin-top:-27px;border-radius:50%;border:1px solid currentColor;background:rgba(0,0,0,.35);color:inherit;font:300 34px/1 system-ui;cursor:pointer}
  .kit-lb-nav.prev{left:max(2vw,10px)}.kit-lb-nav.next{right:max(2vw,10px)}
  @media (hover:none){.kit-lb-nav{display:none}}
  .spin-a{animation:kspin 160s linear infinite}.spin-b{animation:kspin 120s linear infinite reverse}
  @keyframes kspin{to{transform:rotate(360deg)}}
  .orbit{transform:rotate(var(--a));animation:korbit var(--d) linear infinite}
  @keyframes korbit{from{transform:rotate(var(--a))}to{transform:rotate(calc(var(--a) + 360deg))}}
  .flame{transform-box:fill-box;transform-origin:50% 100%;animation:kflick 1.4s ease-in-out infinite alternate}
  @keyframes kflick{0%{transform:scale(1,1)}50%{transform:scale(.96,1.07)}100%{transform:scale(1.03,.95)}}
  .phera{opacity:.35;animation:kphera 7s ease-in-out infinite;animation-delay:calc(var(--i)*1s)}
  @keyframes kphera{0%,100%{opacity:.35}12%{opacity:1}30%{opacity:.6}}
  .draw .dr{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 3s cubic-bezier(.45,.05,.25,1)}
  .draw circle[fill]{opacity:0;transition:opacity 1s 1.8s}
  .in .draw .dr{stroke-dashoffset:0}.in .draw circle[fill]{opacity:1}
  .paused .spin-a,.paused .spin-b,.paused .orbit,.paused .flame,.paused .phera{animation-play-state:paused}
  @media (prefers-reduced-motion:reduce){.spin-a,.spin-b,.orbit,.flame,.phera{animation:none}.draw .dr{stroke-dashoffset:0;transition:none}.draw circle[fill]{opacity:1}}`;
  document.head.appendChild(css);

  /* ceremony artwork that only animates while visible */
  const artFor = (e, cls = '') => `<div class="k-art ${e.art} ${cls} paused" data-tap>${Art[e.art]()}</div>`;
  const liveArt = (root = document) => $$('.k-art', root).forEach(a => whenVisible(a, () => a.classList.remove('paused'), () => a.classList.add('paused')));
  const playArt = (wrap, e, fx, ev) => {
    const r = wrap.getBoundingClientRect(), x = ev && ev.clientX ? ev.clientX : r.left + r.width / 2, y = ev && ev.clientY ? ev.clientY : r.top + r.height / 2;
    fx.pop(x, y, 28, [e.acc, e.ink, '#ffffff', '#f3dc9a'], 1.3); buzz(15);
    if (anim) G.fromTo(wrap, { scale: .88, rotate: -8 }, { scale: 1, rotate: 0, duration: 1.1, ease: 'elastic.out(1,.35)', overwrite: 'auto' });
    const host = wrap.closest('.in') || wrap.parentElement; host.classList.remove('in'); void host.offsetWidth; host.classList.add('in');
  };

  return { $, $$, esc, enc, IST, fmtTime, fmtDay, fmtShort, mapDir, reduce, fine, anim, G, ST, buzz, guest, img, SHORT, framed, mapFrame, split,
    gcal, ics, share, countdown, flip, pad, music, bindMusic, startMusic, stopMusic, makeFx, playful, tilt, album, bindPhotos, ready, whenVisible, artFor, liveArt, playArt };
})();
