/* Pop-up Storybook: a velvet book on a candle-lit table. Turn a page (drag it with a finger, swipe, or use the
   arrows) and that ceremony pops up in 3D. three.js draws the scene with soft shadows and a glow pass, GSAP runs
   the tweens, and Kit (js/kit.js) plays the song from CONFIG.music and runs the album, countdown and calendar.
   Every 3D scene is built in code below (one build… function per page), so there are no model files to manage. */
(() => {
  const K = Kit, { $, $$, esc } = K, I = INVITE, G = window.gsap, T = window.THREE;
  const guestName = K.guest || CONFIG.defaultGuest;
  const reduce = K.reduce;
  const DEBUG = /[?&]debug\b/.test(location.search);
  const FX = K.makeFx({ colors: [['#c8102e', '#ff6f91'], ['#f08a1c', '#ffc15e'], ['#e0245e', '#ffb3c8']], sparks: ['#f6d77e', '#ffffff', '#ffb3c8'], z: 40 });
  $('#stGuest').textContent = guestName;

  /* ================= the pages (spreads) ================= */
  const cols = e => e.bg.match(/#[0-9a-f]{6}/gi);
  const HINT = {
    invite: 'Tap the diyas to light them all, and ring the bells', story: 'Tap the camera, or any photo on the string',
    mehndi: 'Tap the hand to draw the mehndi', raas: 'Tap the dancers to speed up the garba', haldi: 'Tap the urli to splash the haldi',
    grah: 'Tap the havan to line up the nine planets', wedding: 'Tap the mandap for the seven pheras', date: 'Tap the calendar',
    venues: 'Tap the car, or a pin', family: 'Tap the heart to light up the sky',
  };
  const SP = [
    { id: 'cover', chip: 'Cover' },
    { id: 'invite', chip: 'Invitation', hint: HINT.invite },
    { id: 'story', chip: 'Our story', hint: HINT.story },
    ...EVENTS.map(e => ({ id: e.id, chip: K.SHORT[e.id] || e.name, ev: e, hint: HINT[e.id] || 'Tap the scene' })),
    { id: 'date', chip: 'Save the date', hint: HINT.date },
    { id: 'venues', chip: 'Venues', hint: HINT.venues },
    { id: 'family', chip: 'Family', hint: HINT.family },
  ];
  const NS = SP.length, NL = NS - 1;
  let cur = 0, view = 0, busy = false;

  /* ---------- the HTML panel: every word of every page, with working buttons ---------- */
  const btn = (href, label, cls = 'btn-line') => `<a class="btn ${cls}" href="${href}" target="_blank" rel="noopener">${label}</a>`;
  const panelHTML = sp => {
    const e = sp.ev;
    if (e) {
      const v = VENUES[e.venue];
      return `<p class="pk">${K.fmtDay(e.start)} · ${K.fmtTime(e.start)}</p><h2>${e.title}</h2><p class="pl">${esc(e.line)}</p>
        <p class="pv"><b>${esc(v.name)}</b><br>${esc(v.address)}</p><div class="pa">${btn(K.gcal(e), 'Add to calendar', 'btn-gold')}${btn(K.mapDir(v), 'Directions')}</div>`;
    }
    switch (sp.id) {
      case 'cover': return '';
      case 'invite': return `<p class="pk deva" lang="sa">${I.ganesh}</p><p class="psk" lang="sa">${I.shloka}</p><p class="pl">${esc(I.lede)}</p><h2 class="nm">${esc(I.bride)} <i>&amp;</i> ${esc(I.groom)}</h2>
        <p class="ps">${esc(I.bride)}, daughter of ${esc(I.brideParents)}</p><p class="ps">${esc(I.groom)}, son of ${esc(I.groomParents)}</p><p class="pq">“${esc(I.quote)}”</p>
        <div class="pa"><button class="btn btn-line" type="button" data-album>Open the photo album</button></div>`;
      case 'story': return `<p class="pk">Our story</p><h2>Five seasons, <em>one love</em></h2><ol class="pst">${STORY.map(s => `<li><span>${esc(s.season)}</span>${s.title}</li>`).join('')}</ol>
        <div class="pa"><button class="btn btn-gold" type="button" data-album>Open the full album · ${ALBUM.length} photos</button></div>`;
      case 'date': return `<p class="pk">Save the date</p><h2>Sunday, <em>31 January 2027</em></h2><p class="pl">7:30 pm · Someshwar Farm, Surat</p>
        <p class="pcd" role="timer"><span><b id="cdD">0</b>days</span><span><b id="cdH">0</b>hours</span><span><b id="cdM">0</b>min</span><span><b id="cdS">0</b>sec</span></p>
        <div class="pa"><button class="btn btn-gold" type="button" id="icsB">Add all events to calendar</button>${btn(K.share, 'Share on WhatsApp')}</div>`;
      case 'venues': return `<p class="pk">Where to find us</p>${Object.values(VENUES).map(v => `<div class="pven"><p class="pk2">${esc(v.forText)}</p><h3>${esc(v.name)}</h3><p class="pv">${esc(v.address)}</p>${btn(K.mapDir(v), 'Get directions', 'btn-gold')}</div>`).join('')}
        <p class="pnote">The map in the book is an illustration, not to scale.</p>`;
      case 'family': return `<p class="pk">With love from</p><h2>The <em>${esc(I.familyName)}</em></h2><p class="ps">Host: ${esc(I.host)}<br>${esc(I.hostAddress)}</p>
        <div class="pa">${I.phones.map(([t, l]) => `<a class="btn btn-line" href="tel:${t}">Call ${l}</a>`).join('')}</div>
        <ul class="pfam">${I.family.map(r => `<li>${r.map(esc).join(' &amp; ')}</li>`).join('')}</ul><p class="ps">Waiting to dance with you: ${esc(I.kids)}</p>
        <div class="pa"><button class="btn btn-line" type="button" data-album>Photo album</button>${btn(K.share, 'Share on WhatsApp')}</div>`;
    }
    return '';
  };
  const chips = $('#chips'), dots = $('#dots');
  chips.innerHTML = SP.map((s, i) => `<button class="chip" type="button" role="tab" data-i="${i}">${esc(s.chip)}</button>`).join('');
  dots.innerHTML = SP.map((s, i) => `<button class="dot" type="button" data-i="${i}" aria-label="${esc(s.chip)}"></button>`).join('');
  const seen = new Set([0]);
  let cdv = null;
  const tickCountdown = () => { if (!cdv) return; const m = { cdD: cdv.d, cdH: cdv.h, cdM: cdv.m, cdS: cdv.s }; for (const k in m) { const el = document.getElementById(k); if (el) el.textContent = k === 'cdD' ? m[k] : K.pad(m[k]); } };
  const setPanel = s => {
    const sp = SP[s];
    $('#pnIn').innerHTML = panelHTML(sp);
    $$('[data-album]', $('#pnIn')).forEach(b => b.addEventListener('click', () => K.album.open(ALBUM[0])));
    const ib = $('#icsB'); if (ib) ib.addEventListener('click', K.ics);
    $$('.chip', chips).forEach((c, i) => { c.setAttribute('aria-selected', i === s); if (i === s) c.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' }); });
    $('#pg').textContent = s ? `Page ${s} of ${NS - 1}: ${sp.chip}` : '';
    seen.add(s); $$('.dot', dots).forEach((d, i) => { d.setAttribute('aria-current', i === s); d.classList.toggle('seen', seen.has(i)); });
    const bt = $('#barT'), bk = $('#barK'), title = s ? sp.chip : `${I.bride} & ${I.groom}`;
    if (bt.textContent !== title) {
      bt.textContent = title; bt.classList.toggle('nm', !s); bk.textContent = s ? `Page ${s} of ${NS - 1}` : '31 · 01 · 2027';
      const c = bt.parentNode; c.classList.remove('swap'); void c.offsetWidth; c.classList.add('swap');
    }
    $('#prev').disabled = s === 0; $('#next').disabled = s === NS - 1;
    document.body.classList.toggle('at-cover', s === 0);
    const h = $('#hint'); h.textContent = sp.hint || ''; h.classList.remove('show'); if (sp.hint) setTimeout(() => h.classList.add('show'), 900);
    tickCountdown();
  };
  $('#pnMore').addEventListener('click', () => { const p = $('#panel'), o = !p.classList.contains('open'); p.classList.toggle('open', o); $('#pnMore').setAttribute('aria-expanded', o); $('#pnMore span').textContent = o ? 'Less' : 'Details'; if (gl) layout(); });

  /* ================= WebGL, or every page as text ================= */
  let gl = null;
  const canvas = $('#gl');
  const webgl2 = (() => { try { const x = document.createElement('canvas').getContext('webgl2'); if (x) { const l = x.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } return !!x; } catch (e) { return false; } })();
  try { if (T) gl = new T.WebGLRenderer({ canvas, antialias: !webgl2, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  if (!gl) {
    document.body.classList.add('flat'); document.body.classList.remove('at-cover'); $('#flatNote').hidden = false;
    $('#pnIn').innerHTML = SP.slice(1).map(s => `<section class="flat-sec">${panelHTML(s)}</section>`).join('');
    $$('[data-album]').forEach(b => b.addEventListener('click', () => K.album.open(ALBUM[0])));
    const ib = $('#icsB'); if (ib) ib.addEventListener('click', K.ics);
    K.countdown(t => { cdv = t; tickCountdown(); });
    K.bindMusic($('#music'));
    const l = $('#loader'); l.classList.add('done'); setTimeout(() => l.remove(), 900);
    return;
  }

  /* ================= renderer, scene, light ================= */
  const isPhone = Math.min(innerWidth, innerHeight) < 600;
  // Draw at the screen's own sharpness (up to 2.5x on phones, 2x on computers) within a pixel budget;
  // if a device can't keep up, adapt() below gives up other things before it gives up sharpness.
  const budget = isPhone ? 2.4e6 : 5.6e6;   // drawn pixels per frame
  const Q = { dpr: Math.max(1, Math.min(devicePixelRatio || 1, isPhone ? 2.5 : 2, Math.sqrt(budget / (innerWidth * innerHeight)))), post: true };
  gl.setPixelRatio(Q.dpr);
  gl.outputColorSpace = T.SRGBColorSpace;
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1;
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.fog = new T.Fog('#13060a', 6.5, 16);
  const camera = new T.PerspectiveCamera(30, 1, .05, 60);
  const MAXANI = Math.min(16, gl.capabilities.getMaxAnisotropy());   // pages seen at a slant stay crisp

  /* ---------- small helpers ---------- */
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hexA = (h, a) => { const n = parseInt(h.slice(1, 7), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  const HDR = (c, k) => new T.Color(c).multiplyScalar(k);
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const cvsK = (w, h, k) => { const [c, g] = cvs(Math.round(w * k), Math.round(h * k)); g.setTransform(k, 0, 0, k, 0, 0); return [c, g]; };   // draw in w×h units at k× pixels
  const ctex = (c, flipU, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = MAXANI; if (flipU) { t.repeat.x = -1; t.offset.x = 1; } return t; };
  const IMG = {}, IMGOK = {};
  const loadImg = src => IMG[src] || (IMG[src] = new Promise(res => { const i = new Image(); i.decoding = 'async'; i.onload = () => { const ok = () => { IMGOK[src] = i; res(i); }; if (i.decode) i.decode().then(ok, ok); else ok(); }; i.onerror = () => res(null); i.src = src; }));
  const TH = n => `img/sm/${n}.jpg`;
  const svgImg = (svg, color) => loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" style="color:${color}" `)));
  const cover = (g, img, x, y, w, h) => { if (!img) { g.fillStyle = '#ccc'; g.fillRect(x, y, w, h); return; } const ia = img.width / img.height, a = w / h; let sw = img.width, sh = img.height, sx = 0, sy = 0; if (ia > a) { sw = sh * a; sx = (img.width - sw) / 2; } else { sh = sw / a; sy = (img.height - sh) / 2; } g.drawImage(img, sx, sy, sw, sh, x, y, w, h); };
  const plain = s => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  const radial = (g, x, y, r0, r1, stops) => { const r = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => r.addColorStop(o, c)); return r; };
  const glowTex = (() => { const [c, g] = cvs(128, 128); g.fillStyle = radial(g, 64, 64, 0, 64, [[0, 'rgba(255,255,255,1)'], [.22, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, 0, 128, 128); return ctex(c); })();
  const shadowTex = (() => { const [c, g] = cvs(128, 128); g.fillStyle = radial(g, 64, 64, 8, 64, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, 128, 128); return ctex(c); })();
  const starTex = (() => { const [c, g] = cvs(128, 128); g.fillStyle = radial(g, 64, 64, 0, 40, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#fff'; [0, Math.PI / 2].forEach(a => { g.save(); g.translate(64, 64); g.rotate(a); g.beginPath(); g.moveTo(-64, 0); g.quadraticCurveTo(0, -5, 64, 0); g.quadraticCurveTo(0, 5, -64, 0); g.fill(); g.restore(); }); return ctex(c); })();
  const flameTex = (() => { const [c, g] = cvs(64, 128); g.fillStyle = radial(g, 32, 96, 2, 70, [[0, 'rgba(255,255,245,1)'], [.3, 'rgba(255,214,120,.95)'], [.65, 'rgba(255,110,25,.55)'], [1, 'rgba(255,60,0,0)']]);
    g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(52, 50, 60, 96, 32, 126); g.bezierCurveTo(4, 96, 12, 50, 32, 2); g.fill(); return ctex(c); })();

  /* ---------- environment for reflections, and the lights ---------- */
  (() => {
    const es = new T.Scene(); es.background = new T.Color('#2a1216');
    const panel = (c, k, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: HDR(c, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
    panel('#fff0d6', 2.4, 0, 6, 2, 6, 3); panel('#ffb36b', 1.8, 5, 2, -3, 3, 4); panel('#ff7a5c', .9, -5, 1.5, -2, 4, 3); panel('#ffe2b0', 1.3, -2, 3, 5, 3, 2); panel('#9fb0ff', .5, 0, -4, -4, 6, 2);
    const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(es, .03).texture; pm.dispose();
  })();
  scene.background = new T.Color('#13060a');
  scene.add(new T.HemisphereLight('#ffd9b0', '#2c0c14', .32));
  const key = new T.SpotLight('#ffe9cc', 3.1, 0, .5, .5, 0); key.position.set(1.5, 4.6, 2.9); key.target.position.set(.15, 0, -.05); scene.add(key, key.target);   // a warm pool of light on the book
  key.castShadow = true; key.shadow.mapSize.setScalar(isPhone ? 1024 : 2048); key.shadow.camera.near = 2; key.shadow.camera.far = 9;
  key.shadow.bias = -.0004; key.shadow.normalBias = .01;
  const rim = new T.DirectionalLight('#a9b6ff', .45); rim.position.set(-3, 2.4, -3.2); scene.add(rim);
  const candleLight = new T.PointLight('#ff9a48', 2.2, 0, 2); candleLight.position.set(-1.4, .7, -1.1); scene.add(candleLight);
  const fireLight = new T.PointLight('#ff8a30', 0, 0, 2); scene.add(fireLight);
  let fireOn = 0;

  /* ================= the glow (bloom) pass, vignette and film grain ================= */
  const post = (() => {
    if (!gl.capabilities.isWebGL2) return null;
    const hdr = gl.extensions.has('EXT_color_buffer_float');
    const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
    const main = new T.WebGLRenderTarget(4, 4, { type, samples: isPhone ? 2 : 4 });
    const mk = () => new T.WebGLRenderTarget(4, 4, { type, depthBuffer: false });
    const A = [mk(), mk()], B = [mk(), mk()];
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    const mat = (fs, uniforms) => new T.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false });
    const bright = mat(`uniform sampler2D t; uniform float th; varying vec2 vUv;
      void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + .8, l), 1.); }`, { t: { value: null }, th: { value: hdr ? 1.15 : .86 } });
    const blur = mat(`uniform sampler2D t; uniform vec2 d; varying vec2 vUv;
      void main(){ vec3 c = texture2D(t, vUv).rgb * .227027;
        c += (texture2D(t, vUv + d * 1.3846).rgb + texture2D(t, vUv - d * 1.3846).rgb) * .316216;
        c += (texture2D(t, vUv + d * 3.2308).rgb + texture2D(t, vUv - d * 3.2308).rgb) * .070270;
        gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, d: { value: new T.Vector2() } });
    const comp = mat(`uniform sampler2D t, b1, b2; uniform float k, ex, tm, sharp; uniform vec2 px; varying vec2 vUv;
      vec3 rrt(vec3 v){ vec3 a = v * (v + .0245786) - .000090537; vec3 b = v * (.983729 * v + .4329510) + .238081; return a / b; }
      vec3 aces(vec3 c){
        const mat3 i = mat3(vec3(.59719, .07600, .02840), vec3(.35458, .90834, .13383), vec3(.04823, .01566, .83777));
        const mat3 o = mat3(vec3(1.60475, -.10208, -.00327), vec3(-.53108, 1.10813, -.07276), vec3(-.07367, -.00605, 1.07602));
        c *= ex / .6; c = o * rrt(i * c); return clamp(c, 0., 1.); }
      float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec3 c = texture2D(t, vUv).rgb;
        vec3 n1 = texture2D(t, vUv + vec2(px.x, 0.)).rgb, n2 = texture2D(t, vUv - vec2(px.x, 0.)).rgb, n3 = texture2D(t, vUv + vec2(0., px.y)).rgb, n4 = texture2D(t, vUv - vec2(0., px.y)).rgb;
        vec3 lo = min(c, min(min(n1, n2), min(n3, n4))), hi = max(c, max(max(n1, n2), max(n3, n4)));
        c = clamp(c + (c * 4. - n1 - n2 - n3 - n4) * sharp, lo, hi);   // crisper edges and print, never a halo
        c += (texture2D(b1, vUv).rgb * .45 + texture2D(b2, vUv).rgb * .8) * k;
        vec2 q = vUv - .5; c *= 1. - .7 * dot(q, q);
        c = aces(c);
        c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
        c += (hs(vUv * 937. + tm) - .5) * (1.2 / 255.);
        gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, b1: { value: null }, b2: { value: null }, k: { value: hdr ? 1 : .8 }, ex: { value: 1.1 }, tm: { value: 0 }, sharp: { value: .22 }, px: { value: new T.Vector2(1, 1) } });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), bright); quad.frustumCulled = false;
    const qs = new T.Scene(); qs.add(quad); const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const pass = (m, target) => { quad.material = m; gl.setRenderTarget(target); gl.render(qs, oc); };
    const bl = (src, dst, dx, dy) => { blur.uniforms.t.value = src.texture; blur.uniforms.d.value.set(dx, dy); pass(blur, dst); };
    return {
      setSize(W, H) { main.setSize(W, H); comp.uniforms.px.value.set(1 / W, 1 / H); A.forEach(r => r.setSize(Math.max(1, W >> 2), Math.max(1, H >> 2))); B.forEach(r => r.setSize(Math.max(1, W >> 3), Math.max(1, H >> 3))); },
      noMSAA() { main.samples = 0; main.dispose(); },
      render(time, bloom) {
        gl.setRenderTarget(main); gl.render(scene, camera);
        comp.uniforms.k.value = bloom ? (hdr ? 1 : .8) : 0;
        if (bloom) {
        bright.uniforms.t.value = main.texture; pass(bright, A[0]);
        const aw = 1 / A[0].width, ah = 1 / A[0].height, bw = 1 / B[0].width, bh = 1 / B[0].height;
        bl(A[0], A[1], aw, 0); bl(A[1], A[0], 0, ah);
        bl(A[0], B[0], bw, 0); bl(B[0], B[1], 0, bh); bl(B[1], B[0], bw * 2, 0); bl(B[0], B[1], 0, bh * 2);
        }
        comp.uniforms.t.value = main.texture; comp.uniforms.b1.value = A[0].texture; comp.uniforms.b2.value = B[1].texture; comp.uniforms.tm.value = time % 50;
        pass(comp, null);
      },
    };
  })();

  /* ---------- glowing points: fairy lights, out-of-focus bokeh, dust, firework sparks ---------- */
  const pointsMat = (frag, tw) => new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, sc: { value: 600 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float size; attribute vec4 col; uniform float t, sc; varying vec4 vC;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = size * sc / -mv.z;
        vC = col; vC.a *= ${tw ? '.62 + .38 * sin(t * 1.4 + position.x * 7. + position.z * 5.)' : '1.'}; }`,
    fragmentShader: `varying vec4 vC; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); if (r > 1.) discard; ${frag}
      gl_FragColor = vec4(vC.rgb * a * vC.a, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const ptsMats = [];
  const pointCloud = (P, C, S, frag, tw = true) => {
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('col', new T.Float32BufferAttribute(C, 4)); geo.setAttribute('size', new T.Float32BufferAttribute(S, 1));
    const m = pointsMat(frag, tw); ptsMats.push(m); const pts = new T.Points(geo, m); pts.frustumCulled = false; scene.add(pts); return pts;
  };
  (() => {   // strings of fairy lights lying on the table behind the book, and soft out-of-focus lights further back
    const R = rng(21), P = [], C = [], S = [], P2 = [], C2 = [], S2 = [];
    const put = (A, B, Cc, x, y, z, c, k, s, a = 1) => { A.push(x, y, z); const cc = HDR(c, k); B.push(cc.r, cc.g, cc.b, a); Cc.push(s); };
    [[-1.72, .22, 1.3, 0], [-2.45, .3, 1.1, 1.2]].forEach(([z0, amp, f, ph], k) => {
      for (let x = -3; x <= 3; x += .075) put(P, C, S, x, .012, z0 + amp * Math.sin(x * f + ph) + (R() - .5) * .03, R() < .8 ? '#ffd59a' : '#ff9ab8', 2.4, .03 + R() * .008);
    });
    for (let i = 0; i < (isPhone ? 18 : 26); i++) put(P2, C2, S2, (R() - .5) * 7, .04 + R() * .26, -2.9 - R() * 1.1, ['#ffcf7a', '#ff9a5a', '#ffb08a', '#ffe8b8'][R() * 4 | 0], .3 + R() * .3, .05 + R() * .06, .55);
    pointCloud(P, C, S, 'float a = exp(-r * 3.2) + .25 * exp(-r * 25.);');
    pointCloud(P2, C2, S2, 'float a = smoothstep(1., .7, r) * (.75 + .25 * smoothstep(.5, .95, r));');
  })();

  /* ---------- sounds (made on the fly, no files) ---------- */
  let ac;
  const AC = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } };
  const sfx = (kind, f = 660) => {
    const a = AC(); if (!a) return; const t = a.currentTime;
    const env = (tt, peak, dur, att = .005) => { const g = a.createGain(); g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(peak, tt + att); g.gain.exponentialRampToValueAtTime(.0001, tt + dur); g.connect(a.destination); return g; };
    const osc = (fr, type, tt, dur, peak) => { const o = a.createOscillator(); o.type = type; o.frequency.value = fr; o.connect(env(tt, peak, dur)); o.start(tt); o.stop(tt + dur + .05); };
    const noise = dur => { const len = Math.max(1, Math.floor(a.sampleRate * dur)), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; const n = a.createBufferSource(); n.buffer = b; return n; };
    const filt = (type, fr, q = 1) => { const b = a.createBiquadFilter(); b.type = type; b.frequency.value = fr; b.Q.value = q; return b; };
    try {
      switch (kind) {
        case 'tone': osc(f, 'sine', t, 1.2, .08); osc(f * 2, 'sine', t, .5, .02); break;
        case 'bell': [[1, .08, 2.6], [2.01, .035, 1.7], [2.76, .03, 1.2], [5.4, .018, .6]].forEach(([m, p, d]) => osc(f * m, 'sine', t, d, p)); break;
        case 'chime': [0, 4, 7, 12, 16].forEach((s, i) => osc(523.25 * Math.pow(2, s / 12), 'triangle', t + i * .09, 1.1, .045)); break;
        case 'pheras': [0, 2, 4, 5, 7, 9, 11].forEach((s, i) => osc(440 * Math.pow(2, s / 12), 'sine', t + i * .14, 1.2, .05)); break;
        case 'ghungroo': for (let i = 0; i < 7; i++) { const tt = t + i * .035 + Math.random() * .03, n = noise(.06), hp = filt('highpass', 6000); n.connect(hp); hp.connect(env(tt, .1, .06, .002)); n.start(tt); osc(4200 + Math.random() * 1800, 'sine', tt, .12, .012); } break;
        case 'clack': { const n = noise(.05), bp = filt('bandpass', 2300, 3); n.connect(bp); bp.connect(env(t, .3, .05, .001)); n.start(t); osc(900, 'triangle', t, .05, .05); break; }
        case 'page': { const n = noise(.5), bp = filt('bandpass', 900, .7); bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(2600, t + .35); n.connect(bp); bp.connect(env(t, .14, .5, .12)); n.start(t); break; }
        case 'whoosh': { const n = noise(.8), bp = filt('bandpass', 400, 2); bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(3200, t + .7); n.connect(bp); bp.connect(env(t, .04, .8, .3)); n.start(t); break; }
        case 'boom': { const n = noise(1.2), lp = filt('lowpass', 900); lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(110, t + .8); n.connect(lp); lp.connect(env(t, .18, 1.1, .004)); n.start(t);
          for (let i = 0; i < 9; i++) { const tt = t + .25 + Math.random() * .9, c = noise(.02), hp = filt('highpass', 4000); c.connect(hp); hp.connect(env(tt, .035, .02, .001)); c.start(tt); } break; }
        case 'splash': { const n = noise(.6), lp = filt('lowpass', 2400); lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(300, t + .5); n.connect(lp); lp.connect(env(t, .16, .6, .01)); n.start(t); break; }
        case 'honk': osc(f, 'square', t, .14, .03); osc(f * 1.26, 'square', t + .18, .16, .03); break;
      }
    } catch (e) { /* no audio */ }
  };

  /* ---------- fireworks and sparkle fountains ---------- */
  const FWK = (() => {
    const N = 1800, pos = new Float32Array(N * 3), col = new Float32Array(N * 4), size = new Float32Array(N), vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), base = new Float32Array(N * 3), grav = new Float32Array(N);
    const geo = new T.BufferGeometry();
    const aPos = new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage), aCol = new T.BufferAttribute(col, 4).setUsage(T.DynamicDrawUsage), aSize = new T.BufferAttribute(size, 1).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position', aPos); geo.setAttribute('col', aCol); geo.setAttribute('size', aSize);
    const m = pointsMat('float a = exp(-r * 3.5) + .4 * exp(-r * 30.);', true); ptsMats.push(m);
    const pts = new T.Points(geo, m); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    let head = 0, alive = 0; const rockets = [];
    const spawn = (x, y, z, vx, vy, vz, c, s, l, g = .55) => { const i = head; head = (head + 1) % N; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; base[i * 3] = c.r; base[i * 3 + 1] = c.g; base[i * 3 + 2] = c.b; size[i] = s; life[i] = max[i] = l; grav[i] = g; alive = 90; };
    const COLS = ['#ff4d6d', '#ffd36e', '#7ad8ff', '#c77dff', '#7dffb0', '#ff9a3c', '#ffffff'];
    const burst = (x, y, z, hex, n = 110, sp = .48) => {
      const c = HDR(hex, 2.4), w = HDR('#fff1c8', 2.6), ring = Math.random() < .3;
      for (let k = 0; k < n; k++) {
        let u = Math.random() * 2 - 1; const a = Math.random() * 6.283; if (ring) u *= .12;
        const s = Math.sqrt(1 - u * u), v = sp * (.8 + Math.random() * .25);
        spawn(x, y, z, s * Math.cos(a) * v, u * v, s * Math.sin(a) * v, k % 6 ? c : w, .016 + Math.random() * .01, 1.1 + Math.random() * .8);
      }
    };
    const launch = (x, z, hex, delay = 0) => setTimeout(() => { rockets.push({ x, y: .08, z, vy: 1.25 + Math.random() * .2, c: hex }); sfx('whoosh'); }, delay);
    return {
      show(n = 4, cx = .5, cz = -.2) { if (reduce) return; for (let k = 0; k < n; k++) launch(cx + (Math.random() - .5) * .9, cz + (Math.random() - .5) * .4, COLS[(k + (Math.random() * 7 | 0)) % 7], k * 420 + Math.random() * 200); },
      fountain(x, y, z, n = 90, hex = '#ffd27a') { if (reduce) return; const c = HDR(hex, 3); for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, r = Math.random() * .25; spawn(x + (Math.random() - .5) * .3, y, z + (Math.random() - .5) * .8, Math.cos(a) * r, .5 + Math.random() * .7, Math.sin(a) * r, c, .016 + Math.random() * .012, .9 + Math.random() * .9, .7); } },
      update(dt) {
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i]; r.y += r.vy * dt; r.vy -= 1.55 * dt;
          spawn(r.x + (Math.random() - .5) * .006, r.y, r.z, (Math.random() - .5) * .04, -.05, (Math.random() - .5) * .04, HDR('#ffc070', 2.4), .013, .45, .2);
          if (r.vy < .22) { burst(r.x, r.y, r.z, r.c); sfx('boom'); rockets.splice(i, 1); }
        }
        if (alive <= 0) return; alive--;
        let any = false;
        for (let i = 0; i < N; i++) {
          if (life[i] <= 0) continue;
          life[i] -= dt; if (life[i] <= 0) { col[i * 4 + 3] = 0; size[i] = 0; continue; }
          any = true; const d = 1 - Math.min(1, 1.7 * dt);
          vel[i * 3] *= d; vel[i * 3 + 1] = vel[i * 3 + 1] * d - grav[i] * dt; vel[i * 3 + 2] *= d;
          pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
          const k = Math.pow(life[i] / max[i], 1.4); col[i * 4] = base[i * 3]; col[i * 4 + 1] = base[i * 3 + 1]; col[i * 4 + 2] = base[i * 3 + 2]; col[i * 4 + 3] = k;
        }
        if (any || rockets.length) alive = 90;
        aPos.needsUpdate = aCol.needsUpdate = aSize.needsUpdate = true;
      },
    };
  })();

  /* ================= the table: velvet cloth, brocade runner, candles, diyas, kalash, petals ================= */
  const MS = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .65, metalness: 0, envMapIntensity: o.metalness ? 1 : .5, ...o });
  const GOLD = MS('#e0b25a', { metalness: .9, roughness: .26 });
  const BRASS = MS('#c9932f', { metalness: .92, roughness: .32 });
  const add = (p, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); p.add(o); return o; };
  const mesh = (geo, mat) => new T.Mesh(geo, mat);
  const glow = (color, s, op = .8) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false })); sp.scale.set(s, s, 1); return sp; };
  const blob = (w, d, op = .5) => { const m = mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .002; return m; };
  const shade = m => { m.traverse(o => { if (o.isMesh && !(o.material && o.material.blending === T.AdditiveBlending) && !(o.material && o.material.map === shadowTex)) { o.castShadow = !o.userData.noCast; o.receiveShadow = true; } }); return m; };

  (() => {
    const S = 512, [c, g] = cvs(S, S), R = rng(7);
    g.fillStyle = '#3f0818'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9000; i++) { g.fillStyle = R() < .5 ? 'rgba(255,120,150,.035)' : 'rgba(0,0,0,.07)'; g.fillRect(R() * S, R() * S, 2, 2); }
    const buti = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.strokeStyle = 'rgba(230,186,108,.55)'; g.fillStyle = 'rgba(230,186,108,.38)'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(-26, 12, -22, -26, 4, -30); g.bezierCurveTo(22, -32, 26, -12, 12, -6); g.bezierCurveTo(2, -2, 4, 10, 12, 8); g.bezierCurveTo(14, 22, 8, 28, 0, 30); g.stroke();
      g.beginPath(); g.arc(4, -14, 5, 0, 7); g.fill(); for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(-12 + k * 2, 18 - k * 6, 1.7, 0, 7); g.fill(); } g.restore(); };
    const flower = (x, y) => { g.save(); g.translate(x, y); g.fillStyle = 'rgba(230,186,108,.4)'; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(0, -9, 4, 8, 0, 0, 7); g.fill(); } g.beginPath(); g.arc(0, 0, 3.5, 0, 7); g.fill(); g.restore(); };
    buti(128, 128, 1.3, -.4); buti(384, 384, 1.3, 2.7); flower(384, 128); flower(128, 384); [0, S].forEach(x => [0, S].forEach(y => flower(x, y)));
    const t = ctex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(16, 16);
    const mat = isPhone ? MS('#d8c8cc', { map: t, roughness: .9, envMapIntensity: .3 }) : new T.MeshPhysicalMaterial({ map: t, color: '#d8c8cc', roughness: .88, sheen: .6, sheenColor: new T.Color('#b0405e'), sheenRoughness: .5, envMapIntensity: .3 });
    const m = mesh(new T.PlaneGeometry(16, 16), mat); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
  })();
  (() => {
    const [c, g] = cvs(512, 512), R = rng(9);
    g.fillStyle = '#86561f'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5000; i++) { g.fillStyle = R() < .5 ? 'rgba(255,230,160,.08)' : 'rgba(60,30,0,.08)'; g.fillRect(R() * 512, R() * 512, 3, 1); }
    g.strokeStyle = 'rgba(255,226,150,.5)'; g.lineWidth = 2;
    for (let y = 90; y < 430; y += 56) for (let x = (y / 56 % 2) * 28; x < 512; x += 56) { g.save(); g.translate(x, y); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -9, 4, 9, 0, 0, 7); g.stroke(); } g.restore(); }
    [[0, 1], [512, -1]].forEach(([y0, s]) => {
      g.fillStyle = '#5a0a1e'; g.fillRect(0, s > 0 ? 0 : 512 - 64, 512, 64);
      g.fillStyle = '#f0cf86'; g.fillRect(0, y0 + s * 8 - (s < 0 ? 4 : 0), 512, 4); g.fillRect(0, y0 + s * 54 - (s < 0 ? 3 : 0), 512, 3);
      g.fillStyle = '#1f5a3a'; g.fillRect(0, y0 + s * 60 - (s < 0 ? 4 : 0), 512, 4);
      for (let x = 16; x < 512; x += 32) { g.fillStyle = '#f0cf86'; g.beginPath(); g.arc(x, y0 + s * 31, 6, 0, 7); g.fill(); g.fillStyle = '#5a0a1e'; g.beginPath(); g.arc(x, y0 + s * 31, 2.5, 0, 7); g.fill(); }
      for (let x = 0; x < 512; x += 24) { g.fillStyle = '#f0cf86'; g.beginPath(); g.moveTo(x, y0 + s * 64); g.lineTo(x + 12, y0 + s * 78); g.lineTo(x + 24, y0 + s * 64); g.fill(); }
    });
    const t = ctex(c); t.wrapS = T.RepeatWrapping; t.repeat.set(11, 1);
    const m = mesh(new T.PlaneGeometry(16, 1.95), MS('#d9c7b0', { map: t, metalness: .5, roughness: .45, envMapIntensity: .6 })); m.rotation.x = -Math.PI / 2; m.position.y = .0015; m.receiveShadow = true; scene.add(m);
  })();
  const flames = [];
  const flame = (s = 1) => {
    const g = new T.Group();
    const f = new T.Sprite(new T.SpriteMaterial({ map: flameTex, color: HDR('#ffd08a', 2.8), blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
    f.center.set(.5, .08); f.scale.set(.03 * s, .07 * s, 1); g.add(f);
    const gw = add(g, glow(HDR('#ff9a40', 1.4), .3 * s, .55), 0, .03 * s, 0);
    flames.push({ f, gw, s, ph: Math.random() * 9 }); return g;
  };
  const props = new T.Group(); scene.add(props);
  (() => {
    const wax = MS('#f3e4cc', { roughness: .5, emissive: '#ff9a40', emissiveIntensity: .1 });
    const candle = (x, z, h, r) => { const g = new T.Group(); add(g, mesh(new T.CylinderGeometry(r, r, h, 28), wax), 0, h / 2, 0); add(g, mesh(new T.TorusGeometry(r * .82, r * .18, 8, 24), wax), 0, h, 0).rotation.x = Math.PI / 2;
      add(g, mesh(new T.CylinderGeometry(.003, .003, .02, 6), MS('#222')), 0, h + .01, 0); add(g, flame(1.1), 0, h + .016, 0); add(g, blob(r * 5, r * 5, .5)); g.position.set(x, 0, z); props.add(g); };
    add(props, mesh(new T.CylinderGeometry(.3, .28, .014, 40), BRASS), -1.42, .007, -1.06);
    candle(-1.42, -1.04, .42, .07); candle(-1.25, -1.17, .28, .06); candle(-1.6, -.95, .2, .055);
    /* little tealights twinkling along the back of the table */
    const cup = new T.CylinderGeometry(.034, .03, .022, 18), cupM = MS('#d9b46a', { metalness: .8, roughness: .3 });
    [[-2.1, -1.5], [-1.2, -1.75], [-.35, -1.52], [.55, -1.68], [1.35, -1.45], [2.15, -1.7], [-2.6, -.6], [2.6, -.4]].forEach(([x, z]) => { const g = new T.Group(); add(g, mesh(cup, cupM), 0, .011, 0); add(g, flame(.7), 0, .022, 0); g.position.set(x, 0, z); props.add(g); });
    const diyaGeo = new T.LatheGeometry([[0, 0], [.07, .008], [.1, .04], [.11, .064], [.09, .06]].map(p => new T.Vector2(p[0], p[1])), 28);
    const clay = MS('#a54a24', { roughness: .62 });
    [[1.3, .84], [1.55, .62], [1.1, 1.04]].forEach(([x, z]) => { const d = new T.Group(); add(d, mesh(diyaGeo, clay)); add(d, mesh(new T.CircleGeometry(.075, 20), MS('#7a3a10', { roughness: .3 })), 0, .055, 0).rotation.x = -Math.PI / 2; add(d, flame(1), .06, .06, 0); add(d, blob(.36, .36, .5)); d.position.set(x, 0, z); props.add(d); });
    /* kalash with mango leaves and a coconut */
    const kal = new T.Group(); kal.position.set(1.5, 0, -.98); props.add(kal);
    add(kal, mesh(new T.LatheGeometry([[0, 0], [.08, .004], [.13, .05], [.15, .11], [.135, .17], [.075, .21], [.062, .235], [.085, .255], [.08, .262]].map(p => new T.Vector2(p[0], p[1])), 36), BRASS));
    add(kal, mesh(new T.TorusGeometry(.064, .006, 8, 32), MS('#c8102e')), 0, .225, 0).rotation.x = Math.PI / 2;
    const [lc, lg] = cvs(128, 256); lg.fillStyle = '#2f7a34'; lg.beginPath(); lg.moveTo(64, 250); lg.bezierCurveTo(4, 170, 20, 50, 64, 4); lg.bezierCurveTo(108, 50, 124, 170, 64, 250); lg.fill(); lg.strokeStyle = '#a9d98a'; lg.lineWidth = 3; lg.beginPath(); lg.moveTo(64, 250); lg.lineTo(64, 14); lg.stroke();
    const leafM = MS('#ffffff', { map: ctex(lc), alphaTest: .4, side: T.DoubleSide, roughness: .5 });
    for (let i = 0; i < 7; i++) { const geo = new T.PlaneGeometry(.07, .16); geo.translate(0, .08, 0); const lf = mesh(geo, leafM); const p = new T.Group(); p.rotation.y = i / 7 * 6.283; lf.rotation.x = .95; lf.position.z = .05; p.add(lf); add(kal, p, 0, .245, 0); }
    add(kal, mesh(new T.SphereGeometry(.07, 24, 18), MS('#6b3a1e', { roughness: .95 })), 0, .31, 0).scale.y = 1.15;
    add(kal, mesh(new T.ConeGeometry(.03, .06, 10), MS('#8a5a2a', { roughness: 1 })), 0, .395, 0);
    add(kal, blob(.5, .5, .55));
    /* scattered rose petals and marigolds around the book */
    const R = rng(13), n = isPhone ? 80 : 130, petalGeo = new T.PlaneGeometry(1, 1.25, 2, 2);
    { const p = petalGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) ** 2) * .35); petalGeo.rotateX(-Math.PI / 2); petalGeo.computeVertexNormals(); }
    const [pc, pg] = cvs(64, 80); pg.fillStyle = radial(pg, 32, 50, 4, 44, [[0, '#ffffff'], [1, '#c9c9c9']]); pg.beginPath(); pg.moveTo(32, 78); pg.bezierCurveTo(2, 60, 0, 10, 32, 4); pg.bezierCurveTo(64, 10, 62, 60, 32, 78); pg.fill();
    const petals = new T.InstancedMesh(petalGeo, MS('#ffffff', { map: ctex(pc), alphaTest: .5, side: T.DoubleSide, roughness: .55 }), n);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3();
    const PC = ['#b0102a', '#d81b48', '#ff6f91', '#8a0a22', '#e23b5b'];
    for (let k = 0; k < n;) {
      const x = (R() - .5) * 5.2, z = -1.6 + R() * 3.2; if (Math.abs(x) < 1.12 && Math.abs(z) < .8) continue;
      e.set((R() - .5) * .3, R() * 6.28, (R() - .5) * .3); q.setFromEuler(e); const sz = .035 + R() * .02;
      m4.compose(v.set(x, .006 + R() * .004, z), q, s3.set(sz, sz, sz)); petals.setMatrixAt(k, m4); petals.setColorAt(k, new T.Color(PC[R() * 5 | 0])); k++;
    }
    petals.receiveShadow = true; props.add(petals);
    const mg = new T.IcosahedronGeometry(1, 1); mg.scale(1, .55, 1);
    const mari = new T.InstancedMesh(mg, MS('#ffffff', { flatShading: true, roughness: .8 }), 18);
    for (let k = 0; k < 18;) { const x = (R() - .5) * 4.6, z = -1.4 + R() * 2.9; if (Math.abs(x) < 1.15 && Math.abs(z) < .82) continue; const sz = .03 + R() * .012; m4.compose(v.set(x, sz * .5, z), q.identity(), s3.set(sz, sz, sz)); mari.setMatrixAt(k, m4); mari.setColorAt(k, new T.Color(['#f08a1c', '#ffb12a', '#e9661a'][k % 3])); k++; }
    props.children.forEach(c => { if (c !== petals) shade(c); });
  })();
  const dust = (() => { const n = 160, P = [], C = [], S = [], R = rng(5); for (let i = 0; i < n; i++) { P.push((R() - .5) * 4, R() * 1.8, (R() - .5) * 3); const c = HDR('#ffd9a0', 1.3); C.push(c.r, c.g, c.b, .5); S.push(.012 + R() * .012); }
    return pointCloud(P, C, S, 'float a = exp(-r * 4.);'); })();

  /* ---------- fire for the havan, garbo and mandap ---------- */
  const fires = [];
  const fire = (s = 1) => {
    const g = new T.Group();
    const cone = (c, k, r, h, op) => { const geo = new T.ConeGeometry(r, h, 12, 1, true); geo.translate(0, h / 2, 0); const m = mesh(geo, new T.MeshBasicMaterial({ color: HDR(c, k), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); g.add(m); return m; };
    const cs = [cone('#ff4a00', 1.8, .05, .16, .7), cone('#ff9a1a', 2.3, .034, .12, .8), cone('#fff0b0', 3, .016, .075, .95)];
    const gl0 = add(g, glow(HDR('#ff9a40', 1.6), .45, .7), 0, .07, 0);
    g.scale.setScalar(s); g.userData.boost = 0;
    g.userData.tick = t => { const b = 1 + g.userData.boost; cs.forEach((c, i) => { const f = (1 + .2 * Math.sin(t * 13 + i * 2) + .12 * Math.sin(t * 27 + i * 5)) * b; c.scale.set(1 / Math.sqrt(f), f, 1 / Math.sqrt(f)); c.rotation.y = t * (i + 1); }); gl0.material.opacity = (.55 + .15 * Math.sin(t * 9)) * Math.min(b, 1.6); };
    fires.push(g); return g;
  };
  /* ---------- beads (garlands, strings of lights, marigolds) as one instanced mesh ---------- */
  const _m4 = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3();
  const beads = (pts, r, colors, kind) => {
    const geo = kind === 'flower' ? (() => { const g = new T.IcosahedronGeometry(1, 1); g.scale(1, .62, 1); return g; })() : new T.SphereGeometry(1, 10, 8);
    const m = kind === 'flower' ? MS('#ffffff', { flatShading: true, roughness: .8 }) : kind === 'light' ? new T.MeshBasicMaterial({ color: '#ffffff' }) : MS('#ffffff', { roughness: .5 });
    const im = new T.InstancedMesh(geo, m, pts.length), v = new T.Vector3();
    pts.forEach((p, i) => { _m4.compose(v.set(p[0], p[1], p[2]), _q.identity(), _s.set(r, r, r)); im.setMatrixAt(i, _m4); im.setColorAt(i, kind === 'light' ? HDR(colors[i % colors.length], 2.6) : new T.Color(colors[i % colors.length])); });
    return im;
  };
  const catenary = (a, b, sag, n) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; });
  const MARI = ['#f08a1c', '#ffb12a', '#e9661a'];

  /* ---------- shapes: arch and heart, with photo UVs cropped like object-fit: cover ---------- */
  const archShape = (w, h) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0); return s; };
  const heartShape = s => { const h = new T.Shape(); h.moveTo(0, -.9 * s); h.bezierCurveTo(-.25 * s, -.65 * s, -1 * s, -.3 * s, -1 * s, .25 * s); h.bezierCurveTo(-1 * s, .8 * s, -.35 * s, 1.05 * s, 0, .55 * s); h.bezierCurveTo(.35 * s, 1.05 * s, 1 * s, .8 * s, 1 * s, .25 * s); h.bezierCurveTo(1 * s, -.3 * s, .25 * s, -.65 * s, 0, -.9 * s); return h; };
  const photoShape = (shape, img) => {
    const geo = new T.ShapeGeometry(shape, 24); geo.computeBoundingBox();
    const b = geo.boundingBox, sw = b.max.x - b.min.x, sh = b.max.y - b.min.y, ia = img ? img.width / img.height : 1, sa = sw / sh;
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { let u = (p.getX(i) - b.min.x) / sw, v = (p.getY(i) - b.min.y) / sh; if (ia > sa) u = .5 + (u - .5) * sa / ia; else v = .5 + (v - .5) * ia / sa; uv.setXY(i, u, v); }
    const t = new T.Texture(img || undefined); t.colorSpace = T.SRGBColorSpace; t.anisotropy = MAXANI; t.needsUpdate = !!img;
    return mesh(geo, new T.MeshStandardMaterial({ map: t, roughness: .5, side: T.DoubleSide }));
  };
  const frameOf = (shape, holeShape, depth = .014) => { const ring = new T.Shape(shape.getPoints(48)); ring.holes.push(new T.Path(holeShape.getPoints(48).reverse())); return mesh(new T.ExtrudeGeometry(ring, { depth, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 24 }), GOLD); };
  /* a flat paper cut-out drawn on a canvas; the optional second canvas glows (lamps, stars, fairy lights) */
  const cutout = (c, w, h, ec, gk = 2.2) => { const g = new T.Group(), m = mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: ctex(c), alphaTest: .4, side: T.DoubleSide, roughness: .8, envMapIntensity: .5, emissive: ec ? '#ffffff' : '#000000', emissiveMap: ec ? ctex(ec) : null, emissiveIntensity: ec ? gk : 0 })); m.position.y = h / 2; g.add(m); return g; };

  /* ================= painted scenery (the paper layers behind each pop-up) ================= */
  const domePath = (g, x0, x1, base, sh, top) => { const cx = (x0 + x1) / 2, w = x1 - x0, hh = sh - top;
    g.moveTo(x0, base); g.lineTo(x0, sh); g.bezierCurveTo(x0, sh - hh * .62, cx - w * .2, top + hh * .2, cx, top); g.bezierCurveTo(cx + w * .2, top + hh * .2, x1, sh - hh * .62, x1, sh); g.lineTo(x1, base); g.closePath(); };
  const heartPath = (g, x, y, s) => { g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * .25, y + s * .65, x - s, y + s * .3, x - s, y - s * .25); g.bezierCurveTo(x - s, y - s * .8, x - s * .35, y - s * 1.05, x, y - s * .55); g.bezierCurveTo(x + s * .35, y - s * 1.05, x + s, y - s * .8, x + s, y - s * .25); g.bezierCurveTo(x + s, y + s * .3, x + s * .25, y + s * .65, x, y + s * .9); };
  const SKW = 1000, SKH = 920, SCN = isPhone ? .85 : 1.2;
  const skyPanel = (kind, c1, c2) => {
    const [c, g] = cvsK(SKW, SKH, SCN), [ec, eg] = cvsK(SKW, SKH, SCN / 2), R = rng(kind.length * 31 + 7);
    eg.fillStyle = '#000'; eg.fillRect(0, 0, SKW, SKH);
    g.save(); g.beginPath(); domePath(g, 12, SKW - 12, SKH, 330, 16); g.clip();
    const lg = g.createLinearGradient(0, 0, 0, SKH); lg.addColorStop(0, c1); lg.addColorStop(1, c2); g.fillStyle = lg; g.fillRect(0, 0, SKW, SKH);
    const dot = (x, y, r, col, glowCol) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (glowCol) { eg.fillStyle = glowCol; eg.beginPath(); eg.arc(x, y, r, 0, 7); eg.fill(); } };
    const hills = (y, col, amp, seed) => { const r2 = rng(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, SKH); for (let x = 0; x <= SKW; x += 40) g.lineTo(x, y + Math.sin(x * .006 + seed) * amp + r2() * 10); g.lineTo(SKW, SKH); g.fill(); };
    if (kind === 'night') {
      for (let i = 0; i < 170; i++) { const r = R() * 2.2 + .7; dot(R() * SKW, R() * SKH * .75, r, 'rgba(255,248,230,.95)', r > 2.1 ? '#fff1c8' : null); }
      const mx = 745, my = 185; g.fillStyle = radial(g, mx, my, 50, 190, [[0, 'rgba(255,240,200,.5)'], [1, 'rgba(255,240,200,0)']]); g.fillRect(mx - 190, my - 190, 380, 380);
      dot(mx, my, 62, '#fff2cf', '#fff6dc'); g.fillStyle = 'rgba(190,170,130,.3)'; [[-18, -10, 12], [20, 14, 9], [6, -26, 6]].forEach(([a, b, r]) => { g.beginPath(); g.arc(mx + a, my + b, r, 0, 7); g.fill(); });
      hills(640, 'rgba(10,6,34,.55)', 30, 2); hills(700, 'rgba(6,3,22,.75)', 22, 5);
    }
    if (kind === 'sun' || kind === 'temple') {
      const sx = 500, sy = kind === 'temple' ? 470 : 520;
      g.save(); g.translate(sx, sy); for (let i = 0; i < 36; i++) { g.rotate(Math.PI / 18); g.fillStyle = i % 2 ? 'rgba(255,240,190,.22)' : 'rgba(255,190,90,.18)'; g.beginPath(); g.moveTo(-30, 0); g.lineTo(0, -900); g.lineTo(30, 0); g.fill(); } g.restore();
      g.fillStyle = radial(g, sx, sy, 60, 260, [[0, 'rgba(255,240,180,.8)'], [1, 'rgba(255,240,180,0)']]); g.fillRect(0, 0, SKW, SKH);
      dot(sx, sy, 120, '#ffe7a0', '#5a3c10'); dot(sx, sy, 96, '#fff6d8', '#8a6a30');
      if (kind === 'temple') {
        g.fillStyle = '#5a1a10'; g.beginPath(); g.moveTo(330, SKH); g.lineTo(330, 610); g.lineTo(380, 600); g.bezierCurveTo(390, 470, 450, 400, 500, 330); g.bezierCurveTo(550, 400, 610, 470, 620, 600); g.lineTo(670, 610); g.lineTo(670, SKH); g.fill();
        g.fillRect(496, 290, 8, 44); g.beginPath(); g.moveTo(504, 292); g.lineTo(540, 302); g.lineTo(504, 312); g.fill();
        for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,200,120,.4)'; g.fillRect(392 + k * 4, 600 - k * 40, 216 - k * 8, 4); }
        hills(700, 'rgba(90,26,16,.75)', 18, 3);
      } else { for (let i = 0; i < 9; i++) { const x = 60 + i * 110; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(x, 150 + (i % 3) * 50, 60, 18, 0, 0, 7); g.fill(); } }
    }
    if (kind === 'dusk') {
      hills(600, 'rgba(60,20,60,.45)', 26, 4); hills(690, 'rgba(30,10,30,.65)', 18, 9);
      for (let k = 0; k < 4; k++) { const y0 = 120 + k * 110; g.strokeStyle = 'rgba(255,230,190,.35)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 20; i++) { const x = i * 50, y = y0 + Math.sin(i / 20 * Math.PI) * 60; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
        for (let i = 1; i < 20; i++) dot(i * 50, y0 + Math.sin(i / 20 * Math.PI) * 60 + 8, 7, ['#ffe2a0', '#ffb3c8', '#ffd27a'][i % 3], ['#ffd8a0', '#ffa0bc', '#ffcc70'][i % 3]); }
    }
    if (kind === 'curtain') {
      for (let x = 30; x < SKW; x += 38) { g.strokeStyle = 'rgba(255,220,170,.22)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, SKH); g.stroke(); for (let y = 30 + (x % 76 ? 20 : 0); y < SKH; y += 44) dot(x, y, 5.5, '#ffe6b0', '#9a7a48'); }
      g.fillStyle = radial(g, 500, 420, 40, 520, [[0, 'rgba(255,190,140,.35)'], [1, 'rgba(255,190,140,0)']]); g.fillRect(0, 0, SKW, SKH);
    }
    if (kind === 'hearts') {
      for (let i = 0; i < 40; i++) { const x = R() * SKW, y = R() * SKH, s = 10 + R() * 26; g.fillStyle = `rgba(255,255,255,${.25 + R() * .4})`; g.beginPath(); heartPath(g, x, y, s); g.fill(); }
      for (let i = 0; i < 70; i++) dot(R() * SKW, R() * SKH, 2 + R() * 2, '#fff6f8', '#ffe0ea');
    }
    g.restore();
    [[g, '#d9b25c'], [eg, '#3a2a10']].forEach(([x, s]) => { x.lineWidth = 16; x.strokeStyle = s; x.beginPath(); domePath(x, 12, SKW - 12, SKH, 330, 16); x.stroke(); });
    g.lineWidth = 3; g.strokeStyle = '#fff1c4'; g.beginPath(); domePath(g, 34, SKW - 34, SKH, 342, 44); g.stroke();
    return [c, ec];
  };
  const FCW = 1000, FCH = 700;
  const facade = ({ c1, c2, trim = '#e8c37a', dome = 'onion', toran = true }) => {
    const [c, g] = cvsK(FCW, FCH, SCN), [ec, eg] = cvsK(FCW, FCH, SCN / 2); eg.fillStyle = '#000'; eg.fillRect(0, 0, FCW, FCH);
    const wt = 210;
    const onion = (x, cx, base, w, h) => { x.moveTo(cx - w * .42, base); x.bezierCurveTo(cx - w * .64, base - h * .36, cx - w * .5, base - h * .72, cx, base - h * .94); x.bezierCurveTo(cx + w * .5, base - h * .72, cx + w * .64, base - h * .36, cx + w * .42, base); x.closePath(); };
    const sil = x => { x.beginPath(); x.rect(0, wt, FCW, FCH - wt); for (let px = 0; px < FCW; px += 40) x.rect(px + 9, wt - 20, 22, 22);
      if (dome === 'onion') { onion(x, 500, wt + 4, 260, 200); onion(x, 140, wt + 2, 118, 100); onion(x, 860, wt + 2, 118, 100); x.rect(497, wt - 228, 6, 34); x.rect(138, wt - 118, 4, 22); x.rect(858, wt - 118, 4, 22); } };
    g.save(); sil(g); g.clip();
    const lg = g.createLinearGradient(0, 0, 0, FCH); lg.addColorStop(0, c1); lg.addColorStop(1, c2); g.fillStyle = lg; g.fillRect(0, 0, FCW, FCH);
    g.strokeStyle = hexA(trim, .16); g.lineWidth = 1.5; for (let k = -FCH; k < FCW; k += 26) { g.beginPath(); g.moveTo(k, FCH); g.lineTo(k + FCH, 0); g.stroke(); g.beginPath(); g.moveTo(k, 0); g.lineTo(k + FCH, FCH); g.stroke(); }
    g.fillStyle = trim; g.fillRect(0, wt, FCW, 9); g.fillRect(0, wt + 18, FCW, 3); g.fillRect(0, FCH - 28, FCW, 12);
    g.restore();
    g.lineWidth = 4; g.strokeStyle = trim; sil(g); g.stroke();
    if (dome === 'onion') [[500, wt - 232], [140, wt - 122], [860, wt - 122]].forEach(([x, y]) => { g.fillStyle = trim; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); });
    /* three arched windows cut right through, so the painted sky shows behind */
    const wins = [[500, 300, 420, 270], [200, 190, 480, 380], [800, 190, 480, 380]];
    const arch = (x, [cx, w, sh, top], grow = 0) => { x.beginPath(); domePath(x, cx - w / 2 - grow, cx + w / 2 + grow, FCH - 40, sh, top - grow); };
    g.save(); g.globalCompositeOperation = 'destination-out'; wins.forEach(w => { arch(g, w); g.fill(); }); g.restore();
    wins.forEach(w => { arch(g, w, 8); g.lineWidth = 10; g.strokeStyle = trim; g.stroke(); arch(g, w, 20); g.lineWidth = 2.5; g.strokeStyle = hexA(trim, .7); g.stroke(); });
    [350, 650].forEach(x => { g.fillStyle = hexA(trim, .85); g.fillRect(x - 7, 300, 14, FCH - 340); g.beginPath(); g.ellipse(x, 296, 22, 12, 0, 0, 7); g.fill(); g.fillRect(x - 16, FCH - 52, 32, 14); });
    if (toran) for (let x = 20; x < FCW - 20; x += 64) {
      for (let k = 0; k <= 8; k++) { const t = k / 8, px = x + t * 64, py = wt + 34 + Math.sin(t * Math.PI) * 24; g.fillStyle = MARI[(k + x / 64 | 0) % 3]; g.beginPath(); g.arc(px, py, 6.5, 0, 7); g.fill(); }
      g.fillStyle = '#2f7a34'; g.beginPath(); g.moveTo(x - 7, wt + 32); g.lineTo(x, wt + 62); g.lineTo(x + 7, wt + 32); g.fill();
    }
    /* lanterns hanging in the side arches and little diyas along the base: these glow */
    [200, 800].forEach(x => { const y = 480; g.strokeStyle = trim; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 386); g.lineTo(x, y - 22); g.stroke();
      g.fillStyle = trim; g.beginPath(); g.moveTo(x - 18, y - 20); g.lineTo(x + 18, y - 20); g.lineTo(x + 12, y + 26); g.lineTo(x - 12, y + 26); g.fill();
      g.fillStyle = '#ffd890'; g.fillRect(x - 9, y - 12, 18, 30); eg.fillStyle = '#ffc870'; eg.fillRect(x - 10, y - 13, 20, 32);
      eg.fillStyle = radial(eg, x, y, 2, 60, [[0, 'rgba(255,190,100,.55)'], [1, 'rgba(255,190,100,0)']]); eg.fillRect(x - 60, y - 60, 120, 120); });
    for (let x = 60; x < FCW; x += 110) { if (Math.abs(x - 500) < 170) continue; g.fillStyle = '#ffcf6b'; g.beginPath(); g.ellipse(x, FCH - 44, 5, 9, 0, 0, 7); g.fill(); eg.fillStyle = '#ffc060'; eg.beginPath(); eg.ellipse(x, FCH - 44, 6, 10, 0, 0, 7); eg.fill(); }
    return [c, ec];
  };

  /* ================= page textures ================= */
  const PW = 720, PH = 1008, RES = isPhone ? 1.4 : 1.8;
  const F = { caps: 'Cinzel, Georgia, serif', serif: '"Cormorant Garamond", Georgia, serif', script: '"Great Vibes", cursive', deva: 'Sahitya, "Noto Serif Devanagari", serif', devaD: 'Eczar, Sahitya, serif', guj: '"Noto Serif Gujarati", serif' };
  const txt = (g, s, x, y, font, color, align = 'center', ls = 0) => { g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; if (ls && 'letterSpacing' in g) g.letterSpacing = ls + 'px'; g.fillText(s, x, y); if ('letterSpacing' in g) g.letterSpacing = '0px'; };
  const wrap = (g, s, x, y, maxW, lh, font, color, align = 'center') => {
    g.font = font; const words = String(s).split(/\s+/); let line = '', yy = y;
    words.forEach(w => { const test = line ? line + ' ' + w : w; if (g.measureText(test).width > maxW && line) { txt(g, line, x, yy, font, color, align); line = w; yy += lh; } else line = test; });
    if (line) txt(g, line, x, yy, font, color, align); return yy + lh;
  };
  const ART = {};
  const gutter = (g, side) => { const gx = side === 'L' ? PW : 0, d = side === 'L' ? -1 : 1, lg = g.createLinearGradient(gx, 0, gx + d * 110, 0); lg.addColorStop(0, 'rgba(70,40,15,.32)'); lg.addColorStop(1, 'rgba(70,40,15,0)'); g.fillStyle = lg; g.fillRect(Math.min(gx, gx + d * 110), 0, 110, PH); };
  const paper = (g, side, tint, seed = 1) => {
    const R = rng(seed);
    g.fillStyle = '#fbf3e1'; g.fillRect(0, 0, PW, PH);
    g.fillStyle = radial(g, PW / 2, PH * .45, 60, PW * .95, [[0, 'rgba(255,252,240,0)'], [1, tint ? hexA(tint, .3) : 'rgba(170,120,50,.25)']]); g.fillRect(0, 0, PW, PH);
    g.strokeStyle = 'rgba(130,95,50,.06)'; g.lineWidth = 1; for (let i = 0; i < 900; i++) { const x = R() * PW, y = R() * PH, a = R() * 6.28, l = 4 + R() * 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    gutter(g, side);
  };
  const border = (g, ink = '#c19a45') => {
    g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(30, 30, PW - 60, PH - 60); g.lineWidth = 1.2; g.strokeRect(44, 44, PW - 88, PH - 88);
    if (ART.mandalaInk) [[0, 0, 0], [PW, 0, 1], [PW, PH, 2], [0, PH, 3]].forEach(([x, y, r]) => { g.save(); g.translate(x, y); g.rotate(r * Math.PI / 2); g.beginPath(); g.rect(30, 30, 120, 120); g.clip(); g.globalAlpha = .9; g.drawImage(ART.mandalaInk, 30 - 120, 30 - 120, 240, 240); g.restore(); });
  };
  const divider = (g, y, ink = '#c19a45', w = 160) => { g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(PW / 2 - w, y); g.lineTo(PW / 2 - 14, y); g.moveTo(PW / 2 + 14, y); g.lineTo(PW / 2 + w, y); g.stroke(); g.fillStyle = ink; g.save(); g.translate(PW / 2, y); g.rotate(Math.PI / 4); g.fillRect(-6, -6, 12, 12); g.restore(); };
  const footer = (g, s, color = '#a07d3a') => txt(g, s, PW / 2, PH - 66, `500 17px ${F.caps}`, color, 'center', 4);
  const rangoli = (g, [c1, c2, c3], acc) => {
    g.save(); g.translate(PW / 2, PH * .6);
    const ring = (n, r, len, w, col, rot = 0) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.save(); g.rotate(rot + i * Math.PI * 2 / n); g.beginPath(); g.ellipse(0, -r - len / 2, w, len / 2, 0, 0, 7); g.fill(); g.restore(); } };
    g.fillStyle = hexA(c3, .14); g.beginPath(); g.arc(0, 0, 320, 0, 7); g.fill();
    g.strokeStyle = hexA(acc, .7); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 305, 0, 7); g.stroke();
    ring(28, 205, 92, 24, hexA(c2, .85)); ring(28, 214, 58, 12, acc, Math.PI / 28); ring(16, 118, 82, 30, hexA(c1, .9)); ring(16, 128, 50, 13, '#fff4e0', Math.PI / 16);
    g.fillStyle = acc; for (let i = 0; i < 56; i++) { const a = i / 56 * 6.283; g.beginPath(); g.arc(Math.cos(a) * 292, Math.sin(a) * 292, 5, 0, 7); g.fill(); }
    ring(8, 30, 74, 22, acc); g.fillStyle = c3; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.fill(); g.fillStyle = '#fff4e0'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill();
    g.restore();
  };
  const LEFT = {
    invite: g => {
      paper(g, 'L', '#b3203f', 11); border(g);
      txt(g, plain(I.ganesh), PW / 2, 130, `600 36px ${F.devaD}`, '#a3203a');
      I.shloka.split('<br>').forEach((l, i) => txt(g, l, PW / 2, 182 + i * 40, `700 25px ${F.deva}`, '#6e4a2c'));
      wrap(g, I.bless.toUpperCase(), PW / 2, 270, 540, 27, `500 14px ${F.caps}`, '#8a6a3a');
      let y = wrap(g, I.lede, PW / 2, 342, 530, 35, `italic 27px ${F.serif}`, '#4a3a30');
      txt(g, I.bride, PW / 2, y + 76, `98px ${F.script}`, '#7a1430');
      y = wrap(g, 'daughter of ' + I.brideParents, PW / 2, y + 124, 520, 27, `500 16px ${F.caps}`, '#6a5a4a');
      divider(g, y + 6); txt(g, 'with', PW / 2, y + 44, `italic 30px ${F.serif}`, '#b08a3a');
      txt(g, I.groom, PW / 2, y + 130, `98px ${F.script}`, '#7a1430');
      y = wrap(g, 'son of ' + I.groomParents, PW / 2, y + 176, 520, 27, `500 16px ${F.caps}`, '#6a5a4a');
      wrap(g, '“' + I.quote + '”', PW / 2, Math.min(y + 46, PH - 150), 430, 33, `italic 26px ${F.serif}`, '#a3203a');
    },
    story: g => {
      paper(g, 'L', '#c2456f', 12); border(g);
      txt(g, 'OUR STORY', PW / 2, 132, `600 22px ${F.caps}`, '#a3203a', 'center', 8);
      txt(g, 'Five seasons, one love', PW / 2, 200, `italic 48px ${F.serif}`, '#3a2a30'); divider(g, 236);
      STORY.forEach((s, i) => {
        const y = 330 + i * 128, im = IMGOK[TH(s.big)];
        g.save(); g.beginPath(); g.arc(150, y - 8, 46, 0, 7); g.clip(); cover(g, im, 104, y - 54, 92, 92); g.restore();
        g.strokeStyle = '#c19a45'; g.lineWidth = 3; g.beginPath(); g.arc(150, y - 8, 48, 0, 7); g.stroke();
        txt(g, s.season.toUpperCase(), 222, y - 16, `500 15px ${F.caps}`, '#a07d3a', 'left', 4); txt(g, plain(s.title), 222, y + 24, `33px ${F.serif}`, '#3a2a30', 'left');
      });
      footer(g, 'TAP A PHOTO ON THE STRING');
    },
    event: (g, e) => {
      const [c1, c2, c3] = cols(e), ink = e.ink, acc = e.acc;
      g.fillStyle = radial(g, PW * .42, PH * .3, 40, PH * .8, [[0, c1], [.6, c2], [1, c3]]); g.fillRect(0, 0, PW, PH);
      const R = rng(e.id.length * 17); g.fillStyle = hexA(acc, .14); for (let y = 70; y < PH; y += 52) for (let x = (y / 52 % 2) * 26 + 40; x < PW; x += 52) { g.beginPath(); g.arc(x, y, 3 + R(), 0, 7); g.fill(); }
      gutter(g, 'L'); border(g, '#e2c27a');
      g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.arc(PW / 2, 250, 132, 0, 7); g.fill();
      g.strokeStyle = '#e2c27a'; g.lineWidth = 4; g.beginPath(); g.arc(PW / 2, 250, 132, 0, 7); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.arc(PW / 2, 250, 144, 0, 7); g.stroke();
      const a = ART[e.art]; if (a) g.drawImage(a, PW / 2 - 118, 132, 236, 236);
      txt(g, K.fmtDay(e.start).toUpperCase(), PW / 2, 448, `600 18px ${F.caps}`, acc, 'center', 5);
      txt(g, e.wm, PW / 2, 560, `118px ${F.script}`, ink);
      let y = wrap(g, plain(e.name).toUpperCase(), PW / 2, 620, 560, 30, `500 22px ${F.caps}`, ink); divider(g, y - 2, acc, 120);
      y = wrap(g, e.line, PW / 2, y + 44, 520, 37, `italic 29px ${F.serif}`, ink);
      txt(g, `${K.fmtTime(e.start)}  ✦  ${VENUES[e.venue].name}`.toUpperCase(), PW / 2, y + 30, `500 17px ${F.caps}`, acc, 'center', 2);
      wrap(g, VENUES[e.venue].address, PW / 2, y + 72, 500, 28, `21px ${F.serif}`, ink);
    },
    date: g => {
      paper(g, 'L', '#b3203f', 13); border(g);
      txt(g, 'SAVE THE DATE', PW / 2, 140, `600 24px ${F.caps}`, '#a3203a', 'center', 8);
      txt(g, 'Sunday', PW / 2, 218, `italic 44px ${F.serif}`, '#5a4a44');
      txt(g, '31', PW / 2, 420, `220px ${F.serif}`, '#7a1430');
      txt(g, 'JANUARY 2027', PW / 2, 488, `600 34px ${F.caps}`, '#3a2a30', 'center', 6);
      const v = cdv || { d: 0, h: 0, m: 0, s: 0 };
      [[v.d, 'DAYS'], [K.pad(v.h), 'HOURS'], [K.pad(v.m), 'MIN'], [K.pad(v.s), 'SEC']].forEach(([n, l], i) => { const x = 135 + i * 150; g.fillStyle = 'rgba(179,32,63,.07)'; g.fillRect(x - 58, 560, 116, 130); g.strokeStyle = '#c19a45'; g.lineWidth = 2; g.strokeRect(x - 58, 560, 116, 130); txt(g, String(n), x, 650, `64px ${F.serif}`, '#2e2226'); txt(g, l, x, 676, `500 14px ${F.caps}`, '#a07d3a', 'center', 3); });
      txt(g, 'until we say “I do”', PW / 2, 760, `italic 34px ${F.serif}`, '#a3203a'); divider(g, 800);
      txt(g, '7:30 PM  ✦  SOMESHWAR FARM, SURAT', PW / 2, 850, `500 19px ${F.caps}`, '#7a5a3a', 'center', 2);
    },
    venues: g => {
      paper(g, 'L', '#2f6fd6', 14); border(g);
      txt(g, 'WHERE TO FIND US', PW / 2, 134, `600 22px ${F.caps}`, '#a3203a', 'center', 8);
      Object.values(VENUES).forEach((v, i) => { const y = 260 + i * 330; txt(g, v.forText.toUpperCase(), PW / 2, y, `500 17px ${F.caps}`, '#a07d3a', 'center', 4); txt(g, v.name, PW / 2, y + 66, `58px ${F.serif}`, '#2e2226'); wrap(g, v.address, PW / 2, y + 120, 520, 34, `italic 27px ${F.serif}`, '#5a4a44'); if (!i) divider(g, y + 250); });
      footer(g, 'DIRECTIONS ARE IN THE PANEL');
    },
    family: g => {
      paper(g, 'L', '#7a2a5a', 15); border(g);
      txt(g, 'WITH LOVE FROM', PW / 2, 124, `600 20px ${F.caps}`, '#a3203a', 'center', 8);
      txt(g, I.familyName, PW / 2, 204, `74px ${F.script}`, '#7a1430'); divider(g, 240);
      let y = 290; I.family.forEach(r => { y = wrap(g, r.join(' & '), PW / 2, y, 580, 31, `25px ${F.serif}`, '#3a2a30') + 6; });
      txt(g, 'WAITING TO DANCE WITH YOU', PW / 2, y + 30, `500 15px ${F.caps}`, '#a07d3a', 'center', 4);
      txt(g, I.kids, PW / 2, y + 90, `54px ${F.script}`, '#7a1430');
      y += 142; I.tahuko.forEach(([a, b]) => { txt(g, `${a} ${b.toUpperCase()}`, PW / 2, y, `italic 24px ${F.serif}`, '#5a4a44'); y += 33; });
    },
  };
  const RIGHT = (g, sp) => {
    const e = sp.ev;
    paper(g, 'R', e ? cols(e)[1] : '#c9a14a', 30 + SP.indexOf(sp));
    if (e) rangoli(g, cols(e), e.acc); else if (ART.mandalaInk) { g.globalAlpha = .16; g.drawImage(ART.mandalaInk, PW / 2 - 270, PH * .58 - 270, 540, 540); g.globalAlpha = 1; }
    border(g); footer(g, (sp.hint || '').toUpperCase());
  };
  /* the cover: velvet, with gold foil that really shines (a second canvas says where the metal and the emboss go) */
  const COVER = (g, m) => {
    const R = rng(3);
    g.fillStyle = radial(g, PW / 2, PH * .4, 60, PW, [[0, '#3d2f8c'], [1, '#160e38']]); g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 6000; i++) { g.fillStyle = R() < .5 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.08)'; g.fillRect(R() * PW, R() * PH, 2, 2); }
    m.fillStyle = 'rgb(0,224,0)'; m.fillRect(0, 0, PW, PH);   // red = emboss height, green = roughness, blue = metal
    const gold = g.createLinearGradient(0, 0, PW, PH); gold.addColorStop(0, '#f8e09a'); gold.addColorStop(.5, '#c99a3c'); gold.addColorStop(1, '#f4d483');
    const both = f => { f(g, gold, false); f(m, 'rgb(255,70,255)', true); };
    both((x, s) => { x.strokeStyle = s; x.lineWidth = 6; x.strokeRect(34, 34, PW - 68, PH - 68); x.lineWidth = 2.5; x.strokeRect(52, 52, PW - 104, PH - 104); });
    both((x, s, mk) => { const im = mk ? ART.mandalaMask : ART.mandala; if (!im) return; x.drawImage(im, PW / 2 - 205, 78, 410, 410);
      [[0, 0, 0], [PW, 0, 1], [PW, PH, 2], [0, PH, 3]].forEach(([cx, cy, r]) => { x.save(); x.translate(cx, cy); x.rotate(r * Math.PI / 2); x.beginPath(); x.rect(52, 52, 120, 120); x.clip(); x.drawImage(im, 52 - 120, 52 - 120, 240, 240); x.restore(); }); });
    both((x, s) => { txt(x, 'શુભ લગ્ન', PW / 2, 560, `500 40px ${F.guj}`, s); txt(x, I.bride, PW / 2, 676, `116px ${F.script}`, s); txt(x, '&', PW / 2, 742, `italic 48px ${F.serif}`, s); txt(x, I.groom, PW / 2, 842, `116px ${F.script}`, s);
      txt(x, '31 · 01 · 2027', PW / 2, 902, `500 25px ${F.caps}`, s, 'center', 6); });
    txt(g, `Specially for ${guestName}`, PW / 2, 942, `italic 22px ${F.serif}`, 'rgba(246,225,168,.85)');
  };
  const texCache = new Map();
  const pageCanvas = () => cvsK(PW, PH, RES);
  const pageTex = (key, draw, flip) => { if (texCache.has(key)) return texCache.get(key); const [c, g] = pageCanvas(); draw(g); const t = ctex(c, flip); t.userData = { c, draw }; texCache.set(key, t); return t; };
  const leftDraw = s => { const sp = SP[s]; return sp.ev ? g => LEFT.event(g, sp.ev) : LEFT[sp.id]; };
  const texL = s => pageTex('L' + s, leftDraw(s), true);
  const texR = s => pageTex('R' + s, g => RIGHT(g, SP[s]), false);
  const redraw = key => { const t = texCache.get(key); if (!t) return; const g = t.userData.c.getContext('2d'); g.setTransform(RES, 0, 0, RES, 0, 0); t.userData.draw(g); t.needsUpdate = true; };

  /* ================= the book ================= */
  const W = 1, H = 1.4, EPS = .0045, BOARD = .03, SEG = 18;
  const book = new T.Group(); scene.add(book);
  const leafY = j => BOARD + (NL - j) * EPS;   // resting height on the right
  const leafYL = j => BOARD + j * EPS;         // resting height on the left
  const rightTop = s => (s >= NL ? BOARD : leafY(s));
  const makeLeafGeo = () => {
    const g = new T.BufferGeometry(), n = (SEG + 1) * 2, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
    for (let i = 0; i <= SEG; i++) for (let k = 0; k < 2; k++) { const v = i * 2 + k; uv[v * 2] = i / SEG; uv[v * 2 + 1] = k ? 0 : 1; }
    for (let i = 0; i < SEG; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, c, b, d); }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  };
  const bendGeo = (geo, th, y0) => {
    const p = geo.attributes.position.array, k = .6 * Math.sin(th); let x = 0, y = y0, mid = null;
    for (let i = 0; i <= SEG; i++) {
      let a = th;
      if (i) { a = th - k * Math.pow((i - .5) / SEG, 1.3); x += Math.cos(a) * W / SEG; y += Math.sin(a) * W / SEG; }
      p[i * 6] = x; p[i * 6 + 1] = y; p[i * 6 + 2] = -H / 2; p[i * 6 + 3] = x; p[i * 6 + 4] = y; p[i * 6 + 5] = H / 2;
      if (i === SEG / 2) mid = [x, y, a];
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); return mid;
  };
  const bend = (L, th) => { const kk = th / Math.PI; L.th = th; L.mid = bendGeo(L.geo, th, (1 - kk) * leafY(L.j) + kk * leafYL(L.j) + Math.sin(th) * .012 + .0005); };
  const pageMat = side => new T.MeshStandardMaterial({ roughness: .95, side, color: '#ffffff', envMapIntensity: .3 });
  const leaves = [];
  for (let j = 1; j < NL; j++) {
    const geo = makeLeafGeo(), f = mesh(geo, pageMat(T.FrontSide)), b = mesh(geo, pageMat(T.BackSide));
    f.receiveShadow = b.receiveShadow = true;
    const L = { j, geo, f, b, th: 0, loaded: false }; bend(L, 0); book.add(f, b); f.visible = b.visible = false; leaves[j] = L;
  }
  const ensureLeafTex = L => { if (L.loaded) return; L.f.material.map = texR(L.j); L.b.material.map = texL(L.j + 1); L.f.material.needsUpdate = L.b.material.needsUpdate = true; L.loaded = true; };
  /* front cover with gold corners */
  const coverG = new T.Group(); book.add(coverG);
  const velvet = MS('#221852', { roughness: .85 });
  add(coverG, mesh(new T.BoxGeometry(W + .03, BOARD, H + .04), velvet), (W + .03) / 2, 0, 0).castShadow = true;
  const cf = mesh(makeLeafGeo(), new T.MeshStandardMaterial({ roughness: 1, metalness: 1, bumpScale: 1.2 })); bendGeo(cf.geometry, 0, BOARD / 2 + .0006); coverG.add(cf);
  const cb = mesh(makeLeafGeo(), pageMat(T.BackSide)); bendGeo(cb.geometry, 0, -BOARD / 2 - .0006); cb.receiveShadow = true; coverG.add(cb);
  const GOLD2 = GOLD.clone(); GOLD2.side = T.DoubleSide;
  [1, -1].forEach(sz => { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(-.11, 0); s.quadraticCurveTo(-.03, .03 * sz, 0, .11 * sz); s.lineTo(0, 0);
    const geo = new T.ExtrudeGeometry(s, { depth: .004, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 2 }); geo.rotateX(-Math.PI / 2);
    add(coverG, mesh(geo, GOLD2), W + .03, BOARD / 2 + .0005, sz * (H / 2 + .02)).castShadow = true; });
  const placeCover = th => { const k = th / Math.PI; coverG.rotation.z = th; coverG.position.set(0, (1 - k) * (leafY(1) + EPS + BOARD / 2) + k * (BOARD / 2) + Math.sin(th) * .03, 0); };
  placeCover(0);
  /* back board, gilded page edges, spine, ribbon bookmark */
  const backG = new T.Group(); book.add(backG);
  add(backG, mesh(new T.BoxGeometry(W + .03, BOARD, H + .04), velvet), (W + .03) / 2, BOARD / 2, 0).castShadow = true;
  const lastPage = mesh(makeLeafGeo(), pageMat(T.FrontSide)); bendGeo(lastPage.geometry, 0, BOARD + .0004); lastPage.receiveShadow = true; backG.add(lastPage);
  const edgeT = (() => { const [c, g] = cvs(8, 64); for (let y = 0; y < 64; y++) { g.fillStyle = y % 4 < 2 ? '#f6dc9a' : '#c79a4a'; g.fillRect(0, y, 8, 1); } const t = ctex(c); t.wrapT = T.RepeatWrapping; t.repeat.y = 3; return t; })();
  const edgeMat = MS('#ffffff', { map: edgeT, metalness: .7, roughness: .35 });
  const blockR = mesh(new T.BoxGeometry(W - .01, 1, H - .01), edgeMat), blockL = mesh(new T.BoxGeometry(W - .01, 1, H - .01), edgeMat);
  blockR.castShadow = blockL.castShadow = true; book.add(blockR, blockL);
  const setBlock = (b, x, top) => { const h = Math.max(.0005, top - BOARD); b.scale.y = h; b.position.set(x, BOARD + h / 2, 0); b.visible = top > BOARD + .001; };
  add(book, mesh(new T.CylinderGeometry(.018, .018, H + .04, 12, 1, false, Math.PI, Math.PI), velvet), 0, .018, 0).rotation.x = Math.PI / 2;
  (() => {
    const curve = new T.CatmullRomCurve3([new T.Vector3(.03, .05, .66), new T.Vector3(.04, .035, .74), new T.Vector3(-.01, .006, .86), new T.Vector3(-.09, .004, 1.0), new T.Vector3(-.13, .004, 1.12)]);
    const n = 30, w = .03, pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) { const p = curve.getPoint(i / n); pos.push(p.x - w / 2, p.y, p.z, p.x + w / 2, p.y, p.z); uv.push(0, i / n, 1, i / n); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = mesh(geo, MS('#b5122e', { roughness: .32, metalness: .15, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; book.add(m);
  })();
  add(book, blob(3.3, 2.7, .6), 0, 0, 0);

  /* ================= pop-ups ================= */
  /* Each pop-up stands on a right-hand page and folds open with that page: its parts spring up one after another. */
  const popups = [];
  const placePop = o => { const L = leaves[o.s]; if (L && L.mid) { o.g.position.set(L.mid[0], L.mid[1] + .0008, 0); o.g.rotation.z = L.mid[2]; } else { o.g.position.set(W / 2, rightTop(o.s) + .0008, 0); o.g.rotation.z = 0; } };
  const newPop = s => { const g = new T.Group(); g.visible = false; book.add(g); const o = { s, g, parts: [], taps: [], marks: [], tick: null, fireAt: null, open: 0, D: 0 }; popups[s] = o; placePop(o); return o; };
  const stand = (o, x, z, ry = 0, d = 0, fold) => { const p = new T.Group(); p.position.set(x, o.parts.length * .0011, z); p.rotation.y = ry; const h = new T.Group(); p.add(h); o.g.add(p); o.parts.push({ k: 'stand', obj: h, d, p: 0, v: 0, sg: fold ?? (z < -.05 ? 1 : -1) }); return h; };
  const grow = (o, obj, d = 0) => { o.g.add(obj); o.parts.push({ k: 'grow', obj, d, s: obj.scale.x, p: 0, v: 0 }); return obj; };
  const tap = (o, obj, fn, mark = true) => { const rec = { obj, fn, mark }; obj.traverse(c => { c.userData.tap = hit => { fn(hit); rec.done = true; }; }); o.taps.push(obj); if (mark) o.marks.push(rec); return rec; };
  const applyPart = pt => { const q = Math.max(0, pt.p); if (pt.k === 'stand') pt.obj.rotation.x = pt.sg * (Math.PI / 2) * (1 - Math.min(q, 1.3)); else { const s = pt.s * Math.max(.001, q); pt.obj.scale.set(s, s, s); } };
  const springPop = (o, dt) => {
    let any = false; const n = Math.ceil(dt / .012), h = dt / n;
    o.parts.forEach(pt => {
      const tgt = clamp01(o.open * (1 + o.D) - pt.d);
      if (reduce) { pt.p = tgt; pt.v = 0; } else for (let i = 0; i < n; i++) { pt.v += (190 * (tgt - pt.p) - 15 * pt.v) * h; pt.p += pt.v * h; }
      if (pt.p > .004 || tgt > 0) any = true;
      applyPart(pt);
    });
    o.g.visible = any;
  };
  const markSprite = () => { const s = new T.Sprite(new T.SpriteMaterial({ map: starTex, color: HDR('#ffe1a0', 2.4), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(.001); return s; };
  const finalize = o => {
    shade(o.g);
    o.D = Math.max(0, ...o.parts.map(p => p.d));
    o.g.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(o.g.matrixWorld).invert(), box = new T.Box3(), c = new T.Vector3();
    o.marks.forEach(m => { box.setFromObject(m.obj); box.applyMatrix4(inv); box.getCenter(c); m.sp = markSprite(); m.y = box.max.y + .045; m.sp.position.set(c.x, m.y, c.z); m.v = 0; o.g.add(m.sp); });
    o.parts.forEach(pt => { pt.p = 0; applyPart(pt); });
    o.g.visible = false;
  };
  const tickMarks = (o, t, dt) => o.marks.forEach((m, i) => { if (!m.sp) return; const tg = !m.done && o.open > .95 ? 1 : 0; m.v += (tg - m.v) * Math.min(1, dt * 4); m.sp.visible = m.v > .01; if (m.sp.visible) { m.sp.scale.setScalar(.07 * m.v * (1 + .25 * Math.sin(t * 4 + i * 1.7))); m.sp.position.y = m.y + Math.sin(t * 2.2 + i) * .012; m.sp.material.rotation = t * .6 + i; } });
  const worldPop = obj => { const v = new T.Vector3(); obj.getWorldPosition(v); v.project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
  const sparkAt = (obj, c, n = 20) => { const [x, y] = worldPop(obj); FX.pop(x, y, n, c, 1.2); };
  const popWorld = (o, x, y, z) => o.g.localToWorld(new T.Vector3(x, y, z));
  const fireworks = (o, n = 4) => { const p = popWorld(o, 0, 0, -.15); FWK.show(n, p.x, p.z); };
  /* the painted layers: a sky at the back and a palace facade in front of it */
  const sky = (o, kind, c1, c2, z = -.64, d = 0) => { const [c, ec] = skyPanel(kind, c1, c2); const s = stand(o, 0, z, 0, d); s.add(cutout(c, .98, .9, ec, 2.4)); return s; };
  const palace = (o, spec, z = -.5, d = .08) => { const [c, ec] = facade(spec); const s = stand(o, 0, z, 0, d); s.add(cutout(c, .95, .665, ec, 2.6)); return s; };
  const diyaGeo = new T.LatheGeometry([[0, 0], [.035, .004], [.05, .02], [.055, .032], [.045, .03]].map(p => new T.Vector2(p[0], p[1])), 20);

  /* ---------- 1 · invitation: the couple in a gold arch before a palace, bells, five diyas ---------- */
  const buildInvite = async o => {
    sky(o, 'night', '#120d46', '#5a1f45');
    palace(o, { c1: '#9a1e3c', c2: '#4e0a1d' });
    const img = await loadImg('img/sm/couple.jpg');
    const h = stand(o, 0, -.27, 0, .16);
    add(h, photoShape(archShape(.4, .54), img), 0, .03, .006);
    add(h, frameOf(archShape(.45, .58), archShape(.4, .54)), 0, .01, -.006);
    add(h, mesh(new T.BoxGeometry(.5, .03, .05), GOLD), 0, .015, 0);
    const [rc, rg] = cvs(700, 150); rg.fillStyle = '#b3203f'; rg.beginPath(); rg.moveTo(0, 20); rg.lineTo(700, 20); rg.lineTo(655, 75); rg.lineTo(700, 130); rg.lineTo(0, 130); rg.lineTo(45, 75); rg.closePath(); rg.fill();
    rg.strokeStyle = '#f2d27e'; rg.lineWidth = 4; rg.stroke(); txt(rg, 'શુભ લગ્ન  ·  Shubh Vivah', 350, 93, `500 42px ${F.guj}`, '#fbe7b0');
    const rb = stand(o, 0, .1, 0, .34); rb.add(cutout(rc, .5, .107));
    /* two temple bells that swing and ring */
    const bellGeo = new T.LatheGeometry([[0, 0], [.03, 0], [.034, .006], [.026, .02], [.016, .045], [.008, .055], [0, .056]].map(p => new T.Vector2(p[0], p[1])), 24); bellGeo.rotateX(Math.PI); bellGeo.translate(0, .056, 0);
    o.bells = [];
    [-.33, .33].forEach((x, i) => {
      const s = stand(o, x, -.36, 0, .22);
      add(s, mesh(new T.CylinderGeometry(.005, .007, .5, 8), GOLD), 0, .25, 0);
      add(s, mesh(new T.BoxGeometry(.07, .008, .008), GOLD), i ? -.035 : .035, .49, 0);
      const piv = add(s, new T.Group(), i ? -.065 : .065, .486, 0);
      add(piv, mesh(new T.CylinderGeometry(.0015, .0015, .09, 4), GOLD), 0, -.045, 0);
      const bell = add(piv, mesh(bellGeo, BRASS), 0, -.146, 0); bell.scale.setScalar(1.1);
      add(piv, mesh(new T.SphereGeometry(.008, 8, 6), BRASS), 0, -.15, 0);
      piv.userData.amp = 0;
      tap(o, piv, () => { piv.userData.amp = .55; sfx('bell', i ? 784 : 659); sparkAt(bell, ['#ffd36e', '#ffffff'], 12); }, i === 0);
      o.bells.push(piv);
    });
    /* five diyas in an arc; light them all for a surprise */
    const lit = new Set();
    [[-.3, .34], [-.15, .42], [0, .45], [.15, .42], [.3, .34]].forEach(([x, z], i) => {
      const d = new T.Group(); add(d, mesh(diyaGeo, MS('#b5562b', { roughness: .6 }))); add(d, mesh(new T.CircleGeometry(.046, 20), MS('#5a2a08', { roughness: .2 })), 0, .027, 0).rotation.x = -Math.PI / 2;
      add(d, mesh(new T.CylinderGeometry(.0025, .0025, .016, 6), MS('#f3e6c8')), 0, .033, 0); const f = add(d, fire(.32), 0, .036, 0); f.visible = false; add(d, blob(.2, .2, .6)); d.scale.setScalar(1.3); d.position.set(x, 0, z); grow(o, d, .45 + i * .06);
      tap(o, d, () => { f.visible = !f.visible; f.visible ? lit.add(i) : lit.delete(i); sfx('tone', [523, 587, 659, 784, 880][i]); if (f.visible) sparkAt(d, ['#ffd36e', '#ffffff', '#ff9a3c']);
        if (lit.size === 5 && !o.allLit) { o.allLit = true; setTimeout(() => { sfx('chime'); fireworks(o, 3); showHint('All five diyas are lit. Shubh Vivah!'); }, 300); } }, i === 2);
    });
    o.tick = (t, dt) => o.bells.forEach((p, i) => { p.userData.amp *= Math.pow(.35, dt); p.rotation.z = Math.sin(t * 7 + i) * p.userData.amp + Math.sin(t * 1.3 + i) * .03; });
  };
  /* ---------- 2 · our story: polaroids pegged on a string of fairy lights ---------- */
  const buildStory = async o => {
    sky(o, 'dusk', '#2b1a5a', '#e07a6b');
    const imgs = await Promise.all(STORY.map(s => loadImg(TH(s.big))));
    const st = stand(o, 0, -.2, 0, .12);
    [-.46, .46].forEach(x => { add(st, mesh(new T.CylinderGeometry(.006, .008, .62, 10), GOLD), x, .31, 0); add(st, mesh(new T.SphereGeometry(.014, 12, 10), GOLD), x, .625, 0); });
    const curve = new T.CatmullRomCurve3(catenary([-.46, .6, 0], [.46, .6, 0], .1, 9).map(p => new T.Vector3(...p)));
    add(st, mesh(new T.TubeGeometry(curve, 40, .0018, 4), MS('#e9d6a8', { roughness: .6 })));
    st.add(beads([.05, .25, .45, .55, .75, .95].map(u => { const p = curve.getPoint(u); return [p.x, p.y - .012, p.z]; }), .009, ['#ffd27a', '#ff9ab0', '#ffe8b8'], 'light'));
    const pols = STORY.map((s, i) => {
      const [c, g] = cvs(400, 480); g.fillStyle = '#fffdf8'; g.fillRect(0, 0, 400, 480); cover(g, imgs[i], 20, 20, 360, 360); txt(g, s.season, 200, 446, `44px ${F.script}`, '#6a2a3a');
      const m = mesh(new T.BoxGeometry(.16, .192, .003), [MS('#eee'), MS('#eee'), MS('#eee'), MS('#eee'), new T.MeshStandardMaterial({ map: ctex(c), roughness: .55 }), MS('#f4efe6')]);
      const p = curve.getPoint(.1 + i * .2);
      const piv = add(st, new T.Group(), p.x, p.y, p.z + .004); piv.userData.home = piv.position.clone();
      add(piv, mesh(new T.BoxGeometry(.012, .03, .008), MS('#a8743a', { roughness: .7 })), 0, -.006, .002);
      add(piv, m, 0, -.11, 0); m.userData.noCast = true; piv.rotation.z = (i - 2) * .04;
      return { piv, m, i, home: true };
    });
    let front = null;
    const sendHome = q => { const h = q.piv.userData.home; G.to(q.piv.position, { x: h.x, y: h.y, z: h.z, duration: .6, ease: 'power3.out' }); G.to(q.piv.scale, { x: 1, y: 1, z: 1, duration: .6 }); G.to(q.piv.rotation, { x: 0, duration: .6 }); q.home = true; };
    const bring = q => {
      if (!q.home) { K.album.open(STORY[q.i].big); return; }
      if (front) sendHome(front);
      front = q; q.home = false;
      G.to(q.piv.position, { x: 0, y: .42, z: .4, duration: .7, ease: 'back.out(1.4)' }); G.to(q.piv.scale, { x: 2.1, y: 2.1, z: 2.1, duration: .7, ease: 'back.out(1.4)' }); G.to(q.piv.rotation, { x: -.3, duration: .7 });
      sfx('tone', 520 + q.i * 90); sparkAt(q.m, ['#ffd36e', '#ffffff', '#ffb3c8'], 16); showHint(`${STORY[q.i].season}: tap the photo again to open the album`);
    };
    pols.forEach(q => tap(o, q.piv, () => bring(q), false));
    /* a vintage camera: tap it for a flash, and the next photo comes forward */
    const camG = new T.Group(); camG.position.set(-.24, 0, .36); camG.rotation.y = .4;
    const leather = MS('#5a1426', { roughness: .7 }), chrome = MS('#e2dccf', { metalness: .9, roughness: .25 });
    add(camG, mesh(new T.BoxGeometry(.18, .1, .07), leather), 0, .05, 0);
    add(camG, mesh(new T.BoxGeometry(.184, .018, .074), chrome), 0, .094, 0);
    add(camG, mesh(new T.BoxGeometry(.05, .03, .05), chrome), -.04, .115, 0);
    add(camG, mesh(new T.CylinderGeometry(.034, .038, .05, 28), MS('#1a1a1a', { roughness: .3 })), .012, .05, .056).rotation.x = Math.PI / 2;
    add(camG, mesh(new T.CylinderGeometry(.025, .025, .004, 28), new T.MeshStandardMaterial({ color: '#28405a', metalness: .4, roughness: .05 })), .012, .05, .082).rotation.x = Math.PI / 2;
    add(camG, mesh(new T.TorusGeometry(.035, .004, 8, 28), chrome), .012, .05, .081);
    add(camG, mesh(new T.CylinderGeometry(.009, .009, .012, 12), chrome), .062, .108, 0);
    add(camG, mesh(new T.BoxGeometry(.03, .016, .004), MS('#fff6dc', { emissive: '#fff6dc', emissiveIntensity: .3 })), -.055, .072, .036);
    const flash = add(camG, glow(HDR('#ffffff', 3.5), .001, 1), -.055, .075, .07);
    add(camG, blob(.32, .22, .5)); grow(o, camG, .42);
    let next = 0;
    tap(o, camG, () => { sfx('clack'); setTimeout(() => sfx('tone', 1320), 60); flash.scale.set(.7, .7, 1); G.to(flash.scale, { x: .001, y: .001, duration: .55, ease: 'power2.in' }); sparkAt(flash, ['#ffffff', '#fff1c8'], 14);
      let q = pols[next % pols.length]; if (!q.home) q = pols[++next % pols.length]; next++; bring(q); });
    /* photos lying on the page */
    [[.14, .3, -.35, 3], [.27, .36, .25, 1], [.2, .46, -.08, 4]].forEach(([x, z, r, k], i) => { const [c, g] = cvs(200, 240); g.fillStyle = '#fffdf8'; g.fillRect(0, 0, 200, 240); cover(g, imgs[k], 12, 12, 176, 176);
      const m = add(o.g, mesh(new T.BoxGeometry(.14, .002, .168), [MS('#eee'), MS('#eee'), new T.MeshStandardMaterial({ map: ctex(c), roughness: .55 }), MS('#eee'), MS('#eee'), MS('#eee')]), x, .002 + i * .0025, z); m.rotation.y = r; o.parts.push({ k: 'grow', obj: m, d: .5 + i * .06, s: 1, p: 0, v: 0 }); });
    o.tick = t => pols.forEach((q, i) => { if (q.home) q.piv.rotation.z = (i - 2) * .04 + Math.sin(t * 1.6 + i * 1.3) * .06; else q.piv.rotation.z *= .9; });
  };
  /* ---------- 3 · mehndi: a henna hand that draws itself, cones, cushions, a green haveli ---------- */
  const buildMehndi = async o => {
    sky(o, 'night', '#14321f', '#6a8a3a');
    palace(o, { c1: '#3f7a3c', c2: '#1d3c22', trim: '#ecc96e' });
    const HW = 420, HH = 560, HENNA = '#7a2a0e';
    const HK = isPhone ? 1.5 : 2, C2 = () => cvsK(HW, HH, HK);   // drawn in 420x560 units at HK x the pixels
    const [mask, mg] = C2(), [base, bg] = C2(), [pat, pg] = C2(), [bang, ng] = C2(), [shown, sg] = C2();
    // one hand, palm towards us: each finger a tapered shape with a round tip, a thumb, a soft palm and the wrist
    const FING = [[163, 314, 166, 47, -.13], [213, 302, 190, 49, -.03], [262, 308, 174, 47, .07], [307, 328, 134, 41, .2]];   // x, y, length, width, lean
    const THUMB = [156, 450, 150, 50, -.74];
    const fingerPath = (g, len, w) => { const r = w * .41; g.beginPath(); g.moveTo(-w / 2, 30); g.lineTo(-r, -len + r); g.arc(0, -len + r, r, Math.PI, 0); g.lineTo(w / 2, 30); g.closePath(); };
    const inFinger = (g, [x, y, len, w, a], f) => { g.save(); g.translate(x, y); g.rotate(a); f(len, w); g.restore(); };
    [...FING, THUMB].forEach(F => inFinger(mg, F, (len, w) => { fingerPath(mg, len, w); mg.fill(); }));
    mg.beginPath(); mg.moveTo(126, 306); mg.quadraticCurveTo(225, 272, 333, 318); mg.bezierCurveTo(342, 388, 328, 446, 297, 494); mg.lineTo(291, HH); mg.lineTo(165, HH); mg.lineTo(160, 498); mg.bezierCurveTo(128, 452, 116, 384, 126, 306); mg.fill();
    mg.beginPath(); mg.ellipse(166, 424, 46, 72, -.42, 0, 7); mg.fill();   // the mound at the base of the thumb
    const tint = (c, color) => { const [t, tg] = C2(); tg.drawImage(c, 0, 0, HW, HH); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = color; tg.fillRect(0, 0, HW, HH); return t; };
    // skin: a darker rim, warm skin, light in the middle of the palm, soft creases
    const rim = tint(mask, '#b06d47');
    [[-1.6, 0], [1.6, 0], [0, -1.6], [0, 1.6], [-1.1, -1.1], [1.1, 1.1], [-1.1, 1.1], [1.1, -1.1]].forEach(([dx, dy]) => bg.drawImage(rim, dx, dy, HW, HH));
    bg.drawImage(tint(mask, '#ebb38a'), 0, 0, HW, HH);
    bg.globalCompositeOperation = 'source-atop';
    bg.fillStyle = radial(bg, 228, 396, 30, 300, [[0, 'rgba(255,236,214,.5)'], [.55, 'rgba(255,220,190,0)'], [1, 'rgba(120,48,20,.35)']]); bg.fillRect(0, 0, HW, HH);
    bg.strokeStyle = 'rgba(150,80,50,.35)'; bg.lineWidth = 2; bg.lineCap = 'round';
    FING.forEach(F => inFinger(bg, F, len => { [.36, .66].forEach(k => { bg.beginPath(); bg.moveTo(-13, -len * k); bg.quadraticCurveTo(0, -len * k + 4, 13, -len * k); bg.stroke(); }); }));
    [[[150, 350], [230, 338], [322, 360]], [[146, 392], [214, 384], [300, 420]], [[200, 330], [196, 420], [226, 480]]].forEach(([p0, p1, p2]) => { bg.beginPath(); bg.moveTo(...p0); bg.quadraticCurveTo(...p1, ...p2); bg.stroke(); });
    bg.globalCompositeOperation = 'source-over';
    // the henna: dark tips, banded fingers with little vines, a mandala in the palm, a lattice and a wrist band
    pg.fillStyle = HENNA; pg.strokeStyle = HENNA; pg.lineWidth = 2.6; pg.lineCap = 'round'; pg.lineJoin = 'round';
    const dot = (x, y, r = 2.6) => { pg.beginPath(); pg.arc(x, y, r, 0, 7); pg.fill(); };
    const leaf = (x, y, sx) => { pg.beginPath(); pg.moveTo(x, y); pg.quadraticCurveTo(x + sx * 10, y - 10, x + sx * 15, y - 3); pg.quadraticCurveTo(x + sx * 8, y + 3, x, y); pg.fill(); };
    const fingerArt = (len, w, thumb) => {
      const top = -len + w * .41;
      pg.beginPath(); pg.moveTo(-w, top + w * .62); pg.quadraticCurveTo(0, top + w * .3, w, top + w * .62); pg.lineTo(w, top - w); pg.lineTo(-w, top - w); pg.fill();
      [-.24, 0, .24].forEach(d => dot(d * w, top + w * .9, 2.4));
      const b1 = top + w * 1.25, b2 = b1 + 13;
      pg.beginPath(); pg.moveTo(-w, b1); pg.lineTo(w, b1); pg.moveTo(-w, b2); pg.lineTo(w, b2); pg.stroke();
      pg.save(); pg.lineWidth = 1.5; pg.beginPath(); for (let x = -w; x < w; x += 7) { pg.moveTo(x, b1); pg.lineTo(x + 6, b2); } pg.stroke(); pg.restore();
      for (let x = -w; x < w; x += 9) { pg.beginPath(); pg.arc(x + 4.5, b2 + 1, 4.5, 0, Math.PI); pg.stroke(); }
      pg.beginPath(); pg.moveTo(0, b2 + 14); pg.lineTo(0, thumb ? -6 : 10); pg.stroke();
      for (let y = b2 + 24; y < (thumb ? -10 : 6); y += 17) { leaf(0, y, -1); leaf(0, y + 8, 1); }
    };
    FING.forEach(F => inFinger(pg, F, (len, w) => fingerArt(len, w)));
    inFinger(pg, THUMB, (len, w) => fingerArt(len, w, true));
    const cx = 228, cy = 398;
    if (ART.mehndiDark) pg.drawImage(ART.mehndiDark, cx - 82, cy - 82, 164, 164);
    pg.beginPath(); pg.arc(cx, cy, 92, 0, 7); pg.stroke();
    for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; dot(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102, 3); }
    for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; pg.save(); pg.translate(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116); pg.rotate(a + Math.PI / 2); pg.beginPath(); pg.moveTo(0, 6); pg.quadraticCurveTo(-7, -2, 0, -10); pg.quadraticCurveTo(7, -2, 0, 6); pg.fill(); pg.restore(); }
    pg.save(); pg.beginPath(); pg.rect(150, 466, 160, 34); pg.clip(); pg.lineWidth = 1.5; pg.beginPath();
    for (let x = 130; x < 330; x += 12) { pg.moveTo(x, 466); pg.lineTo(x + 34, 500); pg.moveTo(x + 34, 466); pg.lineTo(x, 500); } pg.stroke(); pg.restore();
    [[466, 0], [500, 1]].forEach(([y]) => { pg.beginPath(); pg.moveTo(150, y); pg.lineTo(312, y); pg.stroke(); });
    for (let x = 160; x < 305; x += 11) dot(x, 507, 2.4);
    pg.globalCompositeOperation = 'destination-in'; pg.drawImage(mask, 0, 0, HW, HH); pg.globalCompositeOperation = 'source-over';
    // red and gold bangles on the wrist, always worn
    [[520, '#b3203f'], [534, '#e2b44c'], [548, '#b3203f']].forEach(([y, c], i) => {
      ng.save(); ng.beginPath(); ng.ellipse(228, y, 74, 10, 0, 0, Math.PI); ng.lineWidth = i === 1 ? 7 : 11; ng.strokeStyle = c; ng.stroke();
      ng.lineWidth = 1.4; ng.strokeStyle = i === 1 ? '#fff3c4' : '#f2c14e'; ng.beginPath(); ng.ellipse(228, y - 1.5, 74, 10, 0, .15, Math.PI - .15); ng.stroke(); ng.restore();
      if (i !== 1) for (let k = 1; k < 9; k++) { const t = k / 9 * Math.PI; ng.fillStyle = '#fff6dc'; ng.beginPath(); ng.arc(228 + Math.cos(t) * 74, y + Math.sin(t) * 10, 1.8, 0, 7); ng.fill(); }
    });
    let reveal = 1;
    const paint = () => { sg.clearRect(0, 0, HW, HH); sg.drawImage(base, 0, 0, HW, HH); sg.save(); sg.beginPath(); sg.arc(cx, HH * .62, reveal * HH * .78, 0, 7); sg.clip(); sg.globalAlpha = .93; sg.drawImage(pat, 0, 0, HW, HH); sg.restore(); sg.drawImage(bang, 0, 0, HW, HH); };
    paint();
    const tex = ctex(shown);
    const hm = mesh(new T.PlaneGeometry(.42, .56), new T.MeshStandardMaterial({ map: tex, alphaTest: .4, side: T.DoubleSide, roughness: .7 })); hm.position.y = .28;
    const hs = stand(o, 0, -.25, 0, .16); hs.add(hm);
    const coneGeo = new T.ConeGeometry(.03, .19, 14); coneGeo.rotateZ(Math.PI / 2);
    const [cc, cg] = cvs(128, 64); cg.fillStyle = '#2f6a2a'; cg.fillRect(0, 0, 128, 64); cg.fillStyle = '#e9c46a'; for (let i = 0; i < 8; i++) cg.fillRect(i * 16, 0, 6, 64);
    const coneMat = new T.MeshStandardMaterial({ map: ctex(cc), roughness: .6 });
    const cones = [[-.25, .14, .4], [.22, .18, -.5], [.02, .3, .15]].map(([x, z, r], i) => { const c = new T.Group(); add(c, mesh(coneGeo, coneMat), 0, .03, 0); c.rotation.y = r; c.position.set(x, 0, z); add(c, blob(.24, .1, .5)); grow(o, c, .4 + i * .1);
      tap(o, c, () => { G.fromTo(c.rotation, { z: .4 }, { z: 0, duration: .9, ease: 'elastic.out(1,.3)' }); sfx('tone', 500 + i * 120); sparkAt(c, ['#7a2e10', '#e9c46a', '#ffffff'], 12); }, false); return c; });
    [[-.34, 0, '#b3203f'], [.34, -.02, '#e9a21a']].forEach(([x, z, c], i) => { const g = new T.Group(); const cyl = add(g, mesh(new T.CylinderGeometry(.05, .05, .2, 20), MS(c, { roughness: .9 })), 0, .05, 0); cyl.rotation.z = Math.PI / 2; [-.1, .1].forEach(dx => { const r = add(g, mesh(new T.TorusGeometry(.05, .008, 8, 24), GOLD), dx, .05, 0); r.rotation.y = Math.PI / 2; }); g.position.set(x, 0, z); g.rotation.y = i ? .3 : -.3; add(g, blob(.3, .14, .5)); grow(o, g, .3);
      tap(o, g, () => { G.fromTo(g.position, { y: .06 }, { y: 0, duration: .7, ease: 'bounce.out' }); sfx('tone', 330 + i * 80); }, false); });
    const pts = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = .25 + (i % 4) * .06; return [Math.cos(a) * r, .012, Math.sin(a) * r * .9 + .26]; }).filter(p => p[2] < .62);
    grow(o, beads(pts, .022, MARI, 'flower'), .6);
    tap(o, hm, () => { sfx('chime'); sparkAt(hm, ['#7a2e10', '#e9c46a', '#ffffff'], 24); if (reduce) return; const st = { r: 0 }; G.to(st, { r: 1, duration: 2.2, ease: 'power1.inOut', onUpdate: () => { reveal = st.r; paint(); tex.needsUpdate = true; } }); });
    o.tick = t => { cones.forEach((c, i) => { c.position.y = Math.max(0, Math.sin(t * 2 + i) * .004); }); };
  };
  /* ---------- 4 · raas: dancers in mirror-work circling a glowing garbo ---------- */
  const dancer = (skirt, female, k) => {
    const g = new T.Group(), skin = MS('#c98e6b', { roughness: .6 });
    const [bc, bgc] = cvs(256, 128); bgc.fillStyle = skirt; bgc.fillRect(0, 0, 256, 128);
    bgc.fillStyle = '#f2c14e'; bgc.fillRect(0, 106, 256, 22); bgc.fillStyle = female ? '#1f9a8a' : '#b3203f'; bgc.fillRect(0, 96, 256, 8); bgc.fillRect(0, 40, 256, 5);
    for (let y = 18; y < 96; y += 20) for (let x = (y / 20 % 2) * 10; x < 256; x += 20) { bgc.fillStyle = '#fff'; bgc.beginPath(); bgc.arc(x, y, 3.2, 0, 7); bgc.fill(); bgc.strokeStyle = '#f2c14e'; bgc.lineWidth = 1; bgc.stroke(); }
    const cloth = new T.MeshStandardMaterial({ map: ctex(bc), roughness: .5, metalness: .15, side: T.DoubleSide });
    const sk = female ? add(g, mesh(new T.ConeGeometry(.068, .135, 24, 1, true), cloth), 0, .068, 0) : add(g, mesh(new T.CylinderGeometry(.03, .052, .13, 18), cloth), 0, .065, 0);
    add(g, mesh(new T.CylinderGeometry(.018, .026, .07, 12), MS(female ? '#f2c14e' : '#fff3d6', { roughness: .5 })), 0, .16, 0);
    add(g, mesh(new T.SphereGeometry(.022, 16, 12), skin), 0, .215, 0);
    add(g, mesh(new T.SphereGeometry(.023, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), MS('#1d1210')), 0, .218, -.002);
    if (female) add(g, mesh(new T.SphereGeometry(.012, 10, 8), MS('#1d1210')), 0, .222, -.022);
    else { const pg = add(g, mesh(new T.SphereGeometry(.026, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), MS('#ff9f1c', { roughness: .5 })), 0, .226, 0); pg.scale.set(1, .8, 1.15); }
    if (female) { const dg = new T.PlaneGeometry(.05, .12, 1, 6); const p = dg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow(p.getY(i) + .06, 2) * 2.2); dg.computeVertexNormals();
      const dp = add(g, mesh(dg, MS(['#e23b7b', '#2fb3a8', '#7a2cff'][k % 3], { side: T.DoubleSide, roughness: .5 })), 0, .14, -.026); dp.rotation.x = .2; }
    const stick = new T.CylinderGeometry(.0035, .0035, .1, 6); stick.translate(0, .05, 0);
    const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * .024, .185, 0); add(a, mesh(stick, MS(s > 0 ? '#e23b7b' : '#2fb3a8', { roughness: .4 }))); a.rotation.z = s * -.9; g.add(a); return a; });
    g.userData = { arms, sk, female }; return g;
  };
  const buildRaas = async o => {
    sky(o, 'night', '#0c0a3a', '#55206e');
    palace(o, { c1: '#b01c6e', c2: '#4a0d3a', trim: '#f2cf7e' });
    const potGeo = new T.LatheGeometry([[0, 0], [.04, .004], [.07, .035], [.078, .07], [.062, .105], [.03, .125], [.026, .14], [.036, .15]].map(p => new T.Vector2(p[0], p[1])), 28);
    const [dc, dg] = cvs(256, 128); dg.fillStyle = '#000'; dg.fillRect(0, 0, 256, 128); dg.fillStyle = '#fff'; for (let y = 30; y < 110; y += 18) for (let x = (y / 18 % 2) * 8; x < 256; x += 16) { dg.beginPath(); dg.arc(x, y, 3.5, 0, 7); dg.fill(); }
    const pot = new T.Group(); add(pot, mesh(potGeo, new T.MeshStandardMaterial({ color: '#9c4a22', roughness: .6, emissive: '#ffb347', emissiveMap: ctex(dc), emissiveIntensity: 2.6 })));
    const pf = add(pot, fire(.5), 0, .15, 0); add(pot, blob(.3, .3, .6)); pot.position.set(0, 0, .04); grow(o, pot, 0);
    const ring = new T.Group(); ring.position.z = .04; o.g.add(ring);
    const skirts = ['#e23b7b', '#f08a1c', '#2f9a5a', '#7a2cff', '#e9c21a', '#d81b60'];
    const ds = skirts.map((c, i) => { const d = dancer(c, i % 2 === 0, i); const a = i / skirts.length * Math.PI * 2; d.position.set(Math.cos(a) * .3, 0, Math.sin(a) * .3); add(d, blob(.14, .14, .5)); ring.add(d); d.scale.setScalar(1.3); o.parts.push({ k: 'grow', obj: d, d: .3 + i * .07, s: 1.3, p: 0, v: 0 }); return d; });
    let boost = 0, ang = 0, beat = 0;
    tap(o, ring, () => { boost = 2.6; sfx('ghungroo'); sparkAt(ring, ['#ff7ab6', '#ffd36e', '#7ad8ff'], 22); });
    tap(o, pot, () => { pf.userData.boost = 1.3; G.to(pf.userData, { boost: 0, duration: 1.6 }); sfx('tone', 600); const p = popWorld(o, 0, .18, .04); FWK.fountain(p.x, p.y, p.z, 50, '#ffb347'); }, false);
    o.fireAt = [0, .2, .04];
    o.tick = (t, dt) => {
      boost = Math.max(0, boost - dt * .7); const speed = 1 + boost; ang += dt * .45 * speed; ring.rotation.y = ang;
      ds.forEach((d, i) => { d.rotation.y = -ang * 3 + i; d.position.y = Math.abs(Math.sin(t * 3 * speed + i)) * .02; const sw = Math.sin(t * 6 * speed + i * 1.3); d.userData.arms[0].rotation.z = .9 + sw * .5; d.userData.arms[1].rotation.z = -.9 + sw * .5; if (d.userData.female) { const fl = 1 + boost * .08 + .04 * Math.sin(t * 6 + i); d.userData.sk.scale.set(fl, 1, fl); } });
      beat += dt * 2 * speed; if (beat > 1 && boost > .5) { beat = 0; sfx('clack'); }
    };
  };
  /* ---------- 5 · haldi: brass urli with floating marigolds, a marigold curtain, a sunny haveli ---------- */
  const buildHaldi = async o => {
    sky(o, 'sun', '#ffd66a', '#f39a2a');
    palace(o, { c1: '#f2a53a', c2: '#c2601a', trim: '#fff0b0' }, -.54);
    const urli = new T.Group();
    add(urli, mesh(new T.LatheGeometry([[0, 0], [.1, .004], [.2, .03], [.25, .07], [.262, .085], [.255, .09]].map(p => new T.Vector2(p[0], p[1])), 44), BRASS));
    add(urli, mesh(new T.CircleGeometry(.232, 40), MS('#f4b81c', { roughness: .35, emissive: '#5a3a00', emissiveIntensity: .35 })), 0, .062, 0).rotation.x = -Math.PI / 2;
    const fl = add(urli, beads(Array.from({ length: 9 }, (_, i) => { const a = i * 2.3, r = .05 + (i % 3) * .06; return [Math.cos(a) * r, .066, Math.sin(a) * r]; }), .03, MARI, 'flower'));
    add(urli, blob(.65, .65, .55)); urli.position.set(0, 0, .16); grow(o, urli, 0);
    [[-.32, .47], [.32, .47]].forEach(([x, z], i) => { const p = new T.Group(); add(p, mesh(new T.BoxGeometry(.18, .025, .12), MS('#8a4a1e', { roughness: .5 })), 0, .045, 0); [[-.07, -.04], [.07, -.04], [-.07, .04], [.07, .04]].forEach(([a, b]) => add(p, mesh(new T.BoxGeometry(.015, .035, .015), MS('#6a3412')), a, .017, b)); add(p, mesh(new T.BoxGeometry(.16, .003, .1), MS('#e23b2b')), 0, .059, 0); p.position.set(x, 0, z); grow(o, p, .3 + i * .1); });
    const st = stand(o, 0, -.4, 0, .14);
    add(st, mesh(new T.CylinderGeometry(.007, .007, .8, 8), GOLD), 0, .56, 0).rotation.z = Math.PI / 2;
    [-.4, .4].forEach(x => add(st, mesh(new T.CylinderGeometry(.007, .007, .56, 8), GOLD), x, .28, 0));
    const strings = []; for (let k = 0; k < 9; k++) { const g = new T.Group(); g.position.set(-.36 + k * .09, .55, 0); g.add(beads(Array.from({ length: 7 + (k % 2) }, (_, i) => [0, -i * .045 - .02, 0]), .017, k % 2 ? ['#ffb12a', '#f08a1c'] : ['#f08a1c', '#e9661a'], 'flower')); st.add(g); strings.push(g); }
    const [lc, lg] = cvs(256, 512); lg.fillStyle = '#3f8a3a'; lg.beginPath(); lg.moveTo(128, 500); lg.bezierCurveTo(20, 380, 30, 120, 128, 10); lg.bezierCurveTo(226, 120, 236, 380, 128, 500); lg.fill(); lg.strokeStyle = '#b5d98a'; lg.lineWidth = 4; lg.beginPath(); lg.moveTo(128, 500); lg.lineTo(128, 20); lg.stroke(); for (let i = 1; i < 12; i++) { lg.beginPath(); lg.moveTo(128, 40 * i); lg.lineTo(40, 40 * i - 30); lg.moveTo(128, 40 * i); lg.lineTo(216, 40 * i - 30); lg.stroke(); }
    [[-.45, .3], [.45, -.3]].forEach(([x, r], i) => { const s = stand(o, x, -.18, r, .22 + i * .05); add(s, cutout(lc, .2, .4)).rotation.z = i ? -.15 : .15; });
    const N = 46, sp = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), MS('#ffc21a', { roughness: .4 }), N); sp.visible = false; o.g.add(sp);
    const P0 = Array.from({ length: N }, () => ({ p: new T.Vector3(), v: new T.Vector3() }));
    let splashing = 0;
    tap(o, urli, () => { splashing = 1.8; sp.visible = true; P0.forEach(q => { q.p.set((Math.random() - .5) * .2, .08, .16 + (Math.random() - .5) * .2); const a = Math.random() * 6.28; q.v.set(Math.cos(a) * (.2 + Math.random() * .4), .7 + Math.random() * .6, Math.sin(a) * (.2 + Math.random() * .4)); }); sfx('splash'); sparkAt(urli, ['#ffc21a', '#ff9a1c', '#ffffff'], 24); });
    tap(o, st, () => { strings.forEach((s, i) => G.fromTo(s.rotation, { z: (i % 2 ? .4 : -.4) }, { z: 0, duration: 2, ease: 'elastic.out(1,.2)', delay: i * .03 })); sfx('ghungroo'); }, false);
    o.tick = (t, dt) => {
      fl.rotation.y = t * .15; fl.position.y = Math.sin(t * 1.5) * .003;
      strings.forEach((s, i) => { s.rotation.x = Math.sin(t * 1.2 + i) * .05; });
      if (splashing > 0) { splashing -= dt; P0.forEach((q, i) => { q.v.y -= 2.4 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .005) { q.p.y = .005; q.v.set(0, 0, 0); } const r = .012 * Math.min(1, splashing); _m4.compose(q.p, _q.identity(), _s.set(r, r, r)); sp.setMatrixAt(i, _m4); }); sp.instanceMatrix.needsUpdate = true; if (splashing <= 0) sp.visible = false; }
    };
  };
  /* ---------- 6 · grahshanti: nine planets orbit the havan fire before a temple at sunrise ---------- */
  const buildGrah = async o => {
    sky(o, 'temple', '#ffb05a', '#a8341a');
    const kund = new T.Group(); const cu = MS('#a8582e', { metalness: .65, roughness: .38 });
    [[.24, .03], [.19, .03], [.14, .03]].forEach(([w, h], i) => add(kund, mesh(new T.BoxGeometry(w, h, w), cu), 0, h / 2 + i * h, 0));
    const fr = add(kund, fire(.9), 0, .09, 0); add(kund, blob(.5, .5, .6)); kund.position.set(0, 0, .08); grow(o, kund, 0);
    const PL = [['Sun', '#ffb020', .05, 0, .52, true], ['Moon', '#f4f1e8', .022, .16, .2], ['Mars', '#d2452a', .02, .21, .24], ['Mercury', '#3fae5a', .017, .26, .28], ['Jupiter', '#f2c14e', .032, .31, .3], ['Venus', '#fde6f0', .022, .36, .26], ['Saturn', '#3a4a8a', .026, .41, .32], ['Rahu', '#5a5a6a', .02, .45, .22], ['Ketu', '#7a6a5a', .018, .48, .34]];
    const sys = new T.Group(); sys.position.set(0, 0, .08); o.g.add(sys); o.parts.push({ k: 'grow', obj: sys, d: .3, s: 1, p: 0, v: 0 });
    const orbs = PL.map(([n, c, r, R, y, sun], i) => {
      const piv = new T.Group(); piv.position.y = y; piv.rotation.x = (i % 3 - 1) * .12; sys.add(piv);
      const m = mesh(new T.SphereGeometry(r, 24, 18), sun ? new T.MeshBasicMaterial({ color: HDR(c, 1.4) }) : MS(c, { roughness: .45, emissive: c, emissiveIntensity: .2 }));
      add(piv, m, R, 0, 0);
      if (sun) add(m, glow(HDR('#ffb347', 1.2), .16, .5)); else { const ringL = mesh(new T.TorusGeometry(R, .0015, 4, 64), new T.MeshBasicMaterial({ color: '#f2d27e', transparent: true, opacity: .35 })); ringL.rotation.x = Math.PI / 2; piv.add(ringL); }
      if (n === 'Saturn') add(m, mesh(new T.RingGeometry(.035, .05, 32), MS('#d9c48a', { side: T.DoubleSide }))).rotation.x = 1.2;
      if (n === 'Rahu' || n === 'Ketu') add(m, glow(HDR('#a0a0ff', 1.5), .09, .5));
      return { piv, sp: .9 - i * .07, a: i * 1.3, hold: 0 };
    });
    let boost = 0;
    const align = () => orbs.forEach((q, i) => { if (!i) return; const tgt = q.a + (((-Math.PI / 2 - q.a) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) + Math.PI * 2; q.hold = 2.6; G.to(q, { a: tgt, duration: 1.4, ease: 'power3.inOut' }); });
    tap(o, kund, () => { fr.userData.boost = 1.4; G.to(fr.userData, { boost: 0, duration: 2 }); sfx('bell', 440); setTimeout(() => sfx('chime'), 400); sparkAt(kund, ['#ffd36e', '#ff9a3c', '#ffffff'], 30); align(); showHint('The nine planets line up to bless the couple'); });
    tap(o, sys, () => { boost = 3; sfx('tone', 990); }, false);
    o.fireAt = [0, .2, .08];
    o.tick = (t, dt) => { boost = Math.max(0, boost - dt); orbs.forEach(q => { if (q.hold > 0) q.hold -= dt; else q.a += dt * q.sp * (1 + boost * 2); q.piv.rotation.y = q.a; }); };
  };
  /* ---------- 7 · wedding: the mandap, the sacred fire, the seven pheras, fireworks ---------- */
  const buildWedding = async o => {
    sky(o, 'curtain', '#5a0a26', '#22050f');
    const [fc, fg] = cvs(900, 700); for (let r = 0; r < 5; r++) for (let i = 0; i <= 26; i++) { const a = Math.PI + i * Math.PI / 26, R = 420 - r * 36, x = 450 + Math.cos(a) * R, y = 690 + Math.sin(a) * R; fg.fillStyle = ['#f08a1c', '#ffffff', '#e23b7b', '#ffb12a', '#c8102e'][(i + r) % 5]; fg.beginPath(); fg.arc(x, y, 17 - r * 1.5, 0, 7); fg.fill(); }
    for (let i = 0; i < 9; i++) { const x = 70 + i * 95; for (let k = 0; k < 8; k++) { fg.fillStyle = k % 2 ? '#ffffff' : '#f08a1c'; fg.beginPath(); fg.arc(x, 30 + k * 26, 9, 0, 7); fg.fill(); } }
    const fb = stand(o, 0, -.48, 0, .08); fb.add(cutout(fc, .95, .74));
    const mandap = new T.Group(); mandap.position.set(0, 0, .04); grow(o, mandap, .1);
    const [bc, bg] = cvs(256, 256); bg.fillStyle = '#8a1430'; bg.fillRect(0, 0, 256, 256); bg.strokeStyle = '#f2d27e'; bg.lineWidth = 10; bg.strokeRect(10, 10, 236, 236); bg.lineWidth = 3; for (let i = 0; i < 8; i++) { bg.beginPath(); bg.arc(128, 128, 20 + i * 14, 0, 7); bg.stroke(); }
    const mr = MS('#6a0e22');
    add(mandap, mesh(new T.BoxGeometry(.72, .035, .6), [mr, mr, new T.MeshStandardMaterial({ map: ctex(bc) }), mr, mr, mr]), 0, .0175, 0);
    const corners = [[-.31, -.25], [.31, -.25], [-.31, .25], [.31, .25]];
    corners.forEach(([x, z]) => { add(mandap, mesh(new T.CylinderGeometry(.016, .02, .48, 16), GOLD), x, .275, z); add(mandap, mesh(new T.SphereGeometry(.03, 14, 10), GOLD), x, .035, z); add(mandap, mesh(new T.SphereGeometry(.022, 14, 10), GOLD), x, .51, z); });
    add(mandap, mesh(new T.ConeGeometry(.47, .3, 4, 1), MS('#a81a3a', { roughness: .45 })), 0, .67, 0).rotation.y = Math.PI / 4;
    add(mandap, mesh(new T.BoxGeometry(.7, .03, .58), GOLD), 0, .505, 0);
    corners.forEach(([x, z]) => { const a = new T.Vector3(x * 1.07, .52, z * 1.22), b = new T.Vector3(0, .82, 0), r = mesh(new T.CylinderGeometry(.006, .006, a.distanceTo(b), 6), GOLD); r.position.copy(a).add(b).multiplyScalar(.5); r.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); mandap.add(r); });
    add(mandap, mesh(new T.LatheGeometry([[0, 0], [.03, .01], [.04, .04], [.025, .065], [.018, .075], [.028, .085], [0, .09]].map(p => new T.Vector2(p[0], p[1])), 20), GOLD), 0, .81, 0);
    const drape = new T.MeshStandardMaterial({ color: '#ff7aa8', transparent: true, opacity: .6, side: T.DoubleSide, roughness: .9 });
    [-1, 1].forEach(s => [-.25, .25].forEach(zz => { const geo = new T.PlaneGeometry(.16, .44, 8, 1); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 30) * .015); geo.computeVertexNormals(); add(mandap, mesh(geo, drape), s * .31, .27, zz).rotation.y = Math.PI / 2; }));
    const gl1 = []; [[[-.31, .49, .25], [.31, .49, .25]], [[-.31, .49, -.25], [.31, .49, -.25]], [[-.31, .49, -.25], [-.31, .49, .25]], [[.31, .49, -.25], [.31, .49, .25]]].forEach(([a, b]) => gl1.push(...catenary(a, b, .07, 13)));
    mandap.add(beads(gl1, .016, ['#f08a1c', '#ffffff', '#ffb12a', '#e23b7b'], 'flower'));
    const lights = []; corners.forEach(([x, z]) => lights.push(...catenary([x, .5, z], [0, .7, 0], -.02, 6).slice(1, 5)));
    mandap.add(beads(lights, .007, ['#ffe2a0', '#ffd27a'], 'light'));
    add(mandap, mesh(new T.CylinderGeometry(.07, .05, .05, 4), MS('#a8582e', { metalness: .55, roughness: .4 })), 0, .06, 0).rotation.y = Math.PI / 4;
    const fr = add(mandap, fire(.7), 0, .085, 0);
    const pher = new T.Group(); pher.position.y = .15; mandap.add(pher);
    const orbs = Array.from({ length: 7 }, (_, i) => add(pher, glow(HDR('#ffe4a0', 2), .07, .95), Math.cos(i / 7 * 6.28) * .16, 0, Math.sin(i / 7 * 6.28) * .16));
    [-.12, .12].forEach((x, i) => add(mandap, mesh(new T.CylinderGeometry(.045, .045, .03, 18), MS(i ? '#e9a21a' : '#e23b7b', { roughness: .9 })), x, .05, .17));
    add(mandap, blob(1, .85, .6));
    let boost = 0;
    tap(o, mandap, () => { boost = 3; fr.userData.boost = 1.2; G.to(fr.userData, { boost: 0, duration: 2.4 }); FX.burst(.5); sfx('pheras'); fireworks(o, 4); sparkAt(mandap, ['#ffd36e', '#ffffff', '#ff7aa8'], 30); });
    o.fireAt = [0, .2, .04];
    o.tick = (t, dt) => { boost = Math.max(0, boost - dt); pher.rotation.y += dt * (.6 + boost * 2.5); orbs.forEach((q, i) => { q.position.y = Math.sin(t * 2 + i) * .02; q.material.opacity = .7 + .3 * Math.sin(t * 4 + i); }); };
  };
  /* ---------- 8 · save the date: a desk calendar and floating hearts ---------- */
  const buildDate = async o => {
    sky(o, 'hearts', '#ffc2d2', '#d8486e');
    const [cc, cg] = cvs(512, 560); cg.fillStyle = '#fffaf2'; cg.fillRect(0, 0, 512, 560); cg.fillStyle = '#b3203f'; cg.fillRect(0, 0, 512, 110); txt(cg, 'JANUARY 2027', 256, 72, `600 40px ${F.caps}`, '#fff1d0', 'center', 6);
    ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d, i) => txt(cg, d, 50 + i * 69, 160, `600 22px ${F.caps}`, '#a07d3a'));
    for (let d = 1; d <= 31; d++) { const idx = d + 4, x = 50 + (idx % 7) * 69, y = 220 + Math.floor(idx / 7) * 62; if (d === 31) { cg.fillStyle = '#b3203f'; cg.beginPath(); heartPath(cg, x, y - 12, 30); cg.fill(); } else if (d >= 29) { cg.strokeStyle = '#e9a21a'; cg.lineWidth = 3; cg.beginPath(); cg.arc(x, y - 10, 26, 0, 7); cg.stroke(); } txt(cg, String(d), x, y, `${d === 31 ? 600 : 400} 28px ${F.serif}`, d === 31 ? '#ffffff' : '#3a2a30'); }
    const [bc2, bg2] = cvs(512, 560); bg2.fillStyle = '#b3203f'; bg2.fillRect(0, 0, 512, 560); txt(bg2, 'See you', 256, 240, `110px ${F.script}`, '#f6dd96'); txt(bg2, 'there!', 256, 360, `110px ${F.script}`, '#f6dd96'); txt(bg2, '31 · 01 · 2027', 256, 440, `500 30px ${F.caps}`, '#ffe6b0', 'center', 4);
    const cal = new T.Group(); cal.position.set(0, 0, .06); cal.scale.setScalar(1.45); grow(o, cal, 0);
    const tilt = .28, hh = .42;
    add(cal, mesh(new T.BoxGeometry(.4, hh, .01), MS('#6a0e22')), 0, hh / 2 * Math.cos(tilt), -hh / 2 * Math.sin(tilt) - .05).rotation.x = tilt;
    const hinge = new T.Group(); hinge.position.set(0, hh * Math.cos(tilt), 0); cal.add(hinge); hinge.rotation.x = -tilt;
    const sheet = new T.Group(); hinge.add(sheet);
    add(sheet, mesh(new T.PlaneGeometry(.38, .41), new T.MeshStandardMaterial({ map: ctex(cc), roughness: .7, side: T.FrontSide })), 0, -.205, .002);
    add(sheet, mesh(new T.PlaneGeometry(.38, .41), MS('#7a1430', { roughness: .7, side: T.BackSide })), 0, -.205, .002);
    add(hinge, mesh(new T.PlaneGeometry(.38, .41), new T.MeshStandardMaterial({ map: ctex(bc2), roughness: .7 })), 0, -.205, -.002);
    [-.12, 0, .12].forEach(x => { add(hinge, mesh(new T.TorusGeometry(.016, .004, 8, 20), GOLD), x, 0, 0).rotation.y = Math.PI / 2; });
    add(cal, blob(.6, .5, .55));
    const hGeo = new T.ExtrudeGeometry(heartShape(.04), { depth: .015, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }); hGeo.center();
    const hearts = Array.from({ length: 7 }, (_, i) => { const m = mesh(hGeo, MS(i % 2 ? '#e23b7b' : '#ff7aa8', { roughness: .3, metalness: .1 })); o.g.add(m); o.parts.push({ k: 'grow', obj: m, d: .4 + i * .05, s: 1, p: 0, v: 0 }); return { m, a: i / 7 * 6.28 }; });
    let flipped = false;
    tap(o, cal, () => { flipped = !flipped; G.to(sheet.rotation, { x: flipped ? -Math.PI * .95 : 0, duration: .9, ease: 'power3.inOut' }); sfx('page'); if (flipped) { FX.burst(.35); sfx('chime'); fireworks(o, 3); } });
    o.tick = t => hearts.forEach((h, i) => { const a = h.a + t * .5; h.m.position.set(Math.cos(a) * .46, .32 + Math.sin(t * 1.3 + i) * .06, Math.sin(a) * .36 + .06); h.m.rotation.y = t * 1.5 + i; });
  };
  /* ---------- 9 · venues: an illustrated map of Surat, two pins and a little car ---------- */
  const buildVenues = async o => {
    const MW = 640, MH = 900, toW = (px, py) => [(px / MW - .5) * .86, (py / MH - .5) * 1.21];
    const home = [469, 703], farm = [193, 614];
    const road = [home, [480, 600], [400, 520], [280, 520], farm];
    const [mc, mg] = cvs(MW, MH), R = rng(17);
    mg.fillStyle = '#f2e2bd'; mg.fillRect(0, 0, MW, MH);
    for (let i = 0; i < 2000; i++) { mg.fillStyle = R() < .5 ? 'rgba(160,120,60,.05)' : 'rgba(255,255,255,.08)'; mg.fillRect(R() * MW, R() * MH, 3, 3); }
    mg.fillStyle = radial(mg, MW / 2, MH / 2, 200, 560, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(120,80,30,.25)']]); mg.fillRect(0, 0, MW, MH);
    [[110, 760, 50], [560, 820, 40], [120, 420, 44], [560, 420, 36], [330, 680, 30]].forEach(([x, y, r]) => { mg.fillStyle = 'rgba(110,160,80,.35)'; mg.beginPath(); mg.arc(x, y, r, 0, 7); mg.fill(); for (let k = 0; k < 5; k++) { mg.fillStyle = 'rgba(60,110,50,.6)'; mg.beginPath(); mg.arc(x + (R() - .5) * r, y + (R() - .5) * r, 7, 0, 7); mg.fill(); } });
    mg.strokeStyle = '#7fb6d6'; mg.lineWidth = 70; mg.lineCap = 'round'; mg.beginPath(); mg.moveTo(-40, 230); mg.bezierCurveTo(200, 150, 330, 420, 680, 300); mg.stroke();
    mg.strokeStyle = 'rgba(255,255,255,.6)'; mg.lineWidth = 2; for (let k = 0; k < 7; k++) { const x = 60 + k * 85, y = 230 + Math.sin(k) * 30 + (k > 3 ? 40 : 0); mg.beginPath(); mg.moveTo(x, y); mg.quadraticCurveTo(x + 12, y - 8, x + 24, y); mg.stroke(); }
    txt(mg, 'Tapi river', 520, 262, `italic 30px ${F.serif}`, '#2a5a7a');
    const strokeRoad = pts => { mg.lineJoin = 'round'; mg.strokeStyle = '#c9a26a'; mg.lineWidth = 26; mg.beginPath(); pts.forEach((p, i) => i ? mg.lineTo(...p) : mg.moveTo(...p)); mg.stroke(); mg.strokeStyle = '#f7e9c8'; mg.lineWidth = 18; mg.stroke(); mg.setLineDash([10, 12]); mg.strokeStyle = '#c9a26a'; mg.lineWidth = 2; mg.stroke(); mg.setLineDash([]); };
    strokeRoad([[60, 900], [150, 700], farm]); strokeRoad([[660, 520], [400, 520]]); strokeRoad([home, [520, 900]]); strokeRoad(road);
    txt(mg, 'PAL', 150, 560, `600 30px ${F.caps}`, '#6a4a2a', 'center', 4); txt(mg, 'ALTHAN', 540, 790, `600 30px ${F.caps}`, '#6a4a2a', 'center', 4);
    if (ART.compass) mg.drawImage(ART.compass, 30, 30, 150, 150);
    mg.fillStyle = 'rgba(122,20,48,.9)'; mg.fillRect(180, 838, 280, 46); txt(mg, 'SURAT · NOT TO SCALE', 320, 868, `500 18px ${F.caps}`, '#fbe7b0', 'center', 3);
    mg.strokeStyle = '#a07d3a'; mg.lineWidth = 6; mg.strokeRect(10, 10, MW - 20, MH - 20); mg.lineWidth = 2; mg.strokeRect(22, 22, MW - 44, MH - 44);
    const map = mesh(new T.PlaneGeometry(.86, 1.21), new T.MeshStandardMaterial({ map: ctex(mc), roughness: .9 })); map.rotation.x = -Math.PI / 2; map.position.y = .002;
    const mapG = new T.Group(); mapG.add(map); grow(o, mapG, 0);
    sky(o, 'dusk', '#1b2a5c', '#e8896b', -.64, .1);
    const house = new T.Group(), [hx, hz] = toW(...home);
    add(house, mesh(new T.BoxGeometry(.11, .07, .085), MS('#f3e2c4', { roughness: .8 })), 0, .035, 0);
    add(house, mesh(new T.ConeGeometry(.085, .055, 4), MS('#b5462a', { roughness: .7 })), 0, .097, 0).rotation.y = Math.PI / 4;
    add(house, mesh(new T.BoxGeometry(.022, .036, .004), MS('#6a2a10')), 0, .018, .044);
    [-.034, .034].forEach(x => add(house, mesh(new T.BoxGeometry(.018, .018, .004), MS('#ffd890', { emissive: '#ffb347', emissiveIntensity: 1.4 })), x, .042, .044));
    house.position.set(hx + .09, 0, hz - .05); house.rotation.y = -.3; grow(o, house, .35);
    const gate = new T.Group(), [fx, fz] = toW(...farm);
    [-.05, .05].forEach(x => { add(gate, mesh(new T.BoxGeometry(.016, .1, .016), MS('#f3e2c4')), x, .05, 0); add(gate, mesh(new T.SphereGeometry(.012, 10, 8), GOLD), x, .108, 0); });
    const archG = new T.TorusGeometry(.05, .006, 8, 20, Math.PI); add(gate, mesh(archG, GOLD), 0, .1, 0);
    add(gate, beads(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [Math.cos(a) * .05, .1 + Math.sin(a) * .05, .008]; }), .009, MARI, 'flower'));
    [[-.1, -.03], [.1, -.04], [-.07, -.08]].forEach(([x, z], i) => { add(gate, mesh(new T.CylinderGeometry(.005, .007, .05, 6), MS('#6a3a1e')), x, .025, z); add(gate, mesh(new T.IcosahedronGeometry(.035 - i * .005, 1), MS('#3f8a3a', { flatShading: true, roughness: .8 })), x, .065, z); });
    gate.position.set(fx - .1, 0, fz - .05); gate.rotation.y = .3; grow(o, gate, .4);
    const pin = c => { const g = new T.Group(); const cn = new T.ConeGeometry(.025, .09, 16); cn.rotateX(Math.PI); add(g, mesh(cn, MS(c, { roughness: .3 })), 0, .045, 0); const hd = add(g, mesh(new T.SphereGeometry(.032, 18, 14), MS(c, { roughness: .25 })), 0, .1, 0); add(hd, mesh(new T.SphereGeometry(.012, 10, 8), MS('#ffffff')), 0, 0, .026); add(g, blob(.1, .1, .6)); return g; };
    const label = s => { const [c, g] = cvs(512, 128); g.fillStyle = '#2a1a3a'; g.beginPath(); g.roundRect(8, 8, 496, 112, 56); g.fill(); g.strokeStyle = '#e9c77c'; g.lineWidth = 4; g.stroke(); txt(g, s, 256, 82, `500 46px ${F.serif}`, '#f6dd96'); const sp = new T.Sprite(new T.SpriteMaterial({ map: ctex(c), transparent: true })); sp.scale.set(.3, .075, 1); return sp; };
    const pins = [[farm, '#2f6fd6', VENUES.farm], [home, '#e23b3b', VENUES.home]].map(([px, c, v], i) => {
      const [x, z] = toW(...px); const p = pin(c); p.position.set(x, 0, z); grow(o, p, .3 + i * .15);
      add(p, label(v.name), 0, .2, 0);
      tap(o, p, () => { G.fromTo(p.position, { y: .12 }, { y: 0, duration: .9, ease: 'bounce.out' }); sfx('tone', 700 + i * 140); sparkAt(p, [c, '#ffffff', '#ffd36e'], 18); showHint(`${v.name}: tap "Get directions" in the panel`); }, false);
      return p;
    });
    const car = new T.Group();
    add(car, mesh(new T.BoxGeometry(.075, .024, .04), MS('#c8102e', { roughness: .3, metalness: .2 })), 0, .022, 0);
    add(car, mesh(new T.BoxGeometry(.04, .02, .036), MS('#f6efe2', { roughness: .2 })), -.005, .043, 0);
    [[-.024, -.021], [.024, -.021], [-.024, .021], [.024, .021]].forEach(([x, z]) => { add(car, mesh(new T.CylinderGeometry(.01, .01, .008, 12), MS('#1a1a1a')), x, .01, z).rotation.x = Math.PI / 2; });
    [-.012, .012].forEach(z => add(car, mesh(new T.SphereGeometry(.005, 8, 6), new T.MeshBasicMaterial({ color: HDR('#fff3c0', 2.5) })), .038, .024, z));
    car.scale.setScalar(1.3);
    const curve = new T.CatmullRomCurve3(road.map(p => { const [x, z] = toW(...p); return new T.Vector3(x, .004, z); }));
    const place = u => { const p = curve.getPointAt(u), tn = curve.getTangentAt(u); car.position.copy(p); car.rotation.y = Math.atan2(-tn.z, tn.x); };
    place(.04); grow(o, car, .55);
    const st = { u: .04 }; let driving = false;
    tap(o, car, () => { if (driving) return; driving = true; sfx('honk', 520); const to = st.u < .5 ? .96 : .04;
      G.to(st, { u: to, duration: 3.2, ease: 'sine.inOut', onUpdate: () => place(st.u), onComplete: () => { driving = false; sfx('honk', 620); sparkAt(car, ['#ffd36e', '#ffffff', '#ff6f91'], 16); showHint(to > .5 ? 'Arrived at Someshwar Farm!' : 'Back home in Althan!'); } }); });
    o.tick = t => pins.forEach((p, i) => { p.children[1].position.y = .1 + Math.sin(t * 2.5 + i) * .008; });
  };
  /* ---------- 10 · family: a heart of the couple under the night sky, sky lanterns ---------- */
  const buildFamily = async o => {
    sky(o, 'night', '#120c3a', '#7a2a5a');
    const img = await loadImg('img/sm/medallion.jpg');
    const st = stand(o, 0, -.2, 0, .12);
    const hp = add(st, photoShape(heartShape(.26), img), 0, .3, .006);
    add(st, frameOf(heartShape(.29), heartShape(.26)), 0, .3, -.008);
    add(st, mesh(new T.CylinderGeometry(.006, .01, .1, 10), GOLD), 0, .05, 0);
    const lanterns = [], LG = new T.CylinderGeometry(.022, .016, .05, 12, 1, true);
    const spawn = (x = (Math.random() < .5 ? -1 : 1) * (.2 + Math.random() * .26), z = -.1 + (Math.random() - .5) * .5) => { if (lanterns.length > 20) return; const g = new T.Group(); add(g, mesh(LG, new T.MeshBasicMaterial({ color: HDR('#ffb35a', 2.2), side: T.DoubleSide, transparent: true }))); add(g, glow(HDR('#ffb347', 1.4), .09, .7)); g.position.set(x, .02, z); o.g.add(g); lanterns.push({ g, v: .06 + Math.random() * .05, ph: Math.random() * 6, life: 0 }); };
    for (let i = 0; i < 5; i++) spawn();
    const [rc, rg] = cvs(760, 150); rg.fillStyle = '#7a1430'; rg.beginPath(); rg.moveTo(0, 20); rg.lineTo(760, 20); rg.lineTo(715, 75); rg.lineTo(760, 130); rg.lineTo(0, 130); rg.lineTo(45, 75); rg.closePath(); rg.fill();
    rg.strokeStyle = '#f2d27e'; rg.lineWidth = 4; rg.stroke(); txt(rg, `With love · The ${I.familyName}`, 380, 92, `italic 500 44px ${F.serif}`, '#fbe7b0');
    stand(o, 0, .2, 0, .3).add(cutout(rc, .54, .107));
    grow(o, beads(Array.from({ length: 17 }, (_, i) => { const u = i / 16; return [-.4 + u * .8, .012, .56 - Math.sin(u * Math.PI) * .12]; }), .022, ['#f08a1c', '#ffffff', '#ffb12a', '#e23b5b'], 'flower'), .45);
    tap(o, st, () => { for (let i = 0; i < 8; i++) spawn((i % 2 ? -1 : 1) * (.18 + Math.random() * .28), .05 + Math.random() * .25); FX.burst(.4); sfx('chime'); fireworks(o, 4); sparkAt(hp, ['#ff7aa8', '#ffd36e', '#ffffff'], 30); });
    let acc = 0;
    o.tick = (t, dt) => {
      acc += dt; if (acc > 1.6) { acc = 0; spawn(); }
      for (let i = lanterns.length - 1; i >= 0; i--) { const L = lanterns[i]; L.life += dt; L.g.position.y += L.v * dt; L.g.position.x += Math.sin(t + L.ph) * dt * .03; const op = Math.min(1, L.life * 2) * Math.max(0, 1 - (L.g.position.y - .6) / .5); L.g.children.forEach(c => { c.material.opacity = op; }); if (L.g.position.y > 1.1) { o.g.remove(L.g); L.g.children.forEach(c => c.material.dispose()); lanterns.splice(i, 1); } }
      st.rotation.y = Math.sin(t * .6) * .12;
    };
  };
  const BUILD = { invite: buildInvite, story: buildStory, mehndi: buildMehndi, raas: buildRaas, haldi: buildHaldi, grah: buildGrah, wedding: buildWedding, date: buildDate, venues: buildVenues, family: buildFamily };
  const built = {};
  const ensurePop = s => { if (s < 1 || s >= NS) return Promise.resolve(null); if (!built[s]) { const o = newPop(s); const sp = SP[s]; built[s] = (BUILD[sp.id] || (async () => {}))(o, sp.ev).then(() => { finalize(o); return o; }).catch(err => { console.warn(err); finalize(o); return o; }); } return built[s]; };

  /* ================= which pages are showing ================= */
  let skim = -1;   // while jumping several pages, only the destination pops up
  const visLeaves = set => leaves.forEach(L => { if (!L) return; const on = set.includes(L.j); L.f.visible = L.b.visible = on; if (on) ensureLeafTex(L); });
  const blocks = (rt, lt) => { setBlock(blockR, W / 2, rt - EPS * .6); setBlock(blockL, -W / 2, lt - EPS * .6); };
  const showState = s => {
    visLeaves([s, s - 1]); leaves.forEach(L => { if (L) L.f.castShadow = false; });
    if (s >= 1) { cb.material.map = texL(1); cb.material.needsUpdate = true; }
    blocks(s === 0 ? leafY(1) : rightTop(s), s <= 1 ? BOARD : leafYL(s - 1));
    popups.forEach((o, k) => { if (o) { o.open = k === s ? 1 : 0; placePop(o); } });
    texCache.forEach((t, k) => { const n = +k.slice(1); if (Math.abs(n - s) > 2 && k !== 'R' + NL && k !== 'L1') { t.dispose(); texCache.delete(k); leaves.forEach(L => { if (L && (L.f.material.map === t || L.b.material.map === t)) L.loaded = false; }); } });
  };
  const turnState = j => {
    visLeaves([j - 1, j, j + 1]);
    if (j <= 1) { cb.material.map = texL(1); cb.material.needsUpdate = true; }
    blocks(rightTop(j + 1), j - 1 >= 1 ? leafYL(j - 1) : BOARD);
    if (leaves[j]) leaves[j].f.castShadow = true;
  };
  const setLeaf = (j, th) => {
    if (j === 0) placeCover(th); else bend(leaves[j], th);
    const u = th / Math.PI, a = popups[j], b = popups[j + 1];
    if (a) { a.open = skim >= 0 && skim !== j ? 0 : clamp01(1 - u * 2.4); placePop(a); }
    if (b) b.open = skim >= 0 && skim !== j + 1 ? 0 : clamp01((u - .5) * 2.2);
  };
  const animLeaf = (j, from, to, dur, ease) => new Promise(res => { if (reduce) { setLeaf(j, to); res(); return; } const st = { th: from }; G.to(st, { th: to, duration: dur, ease, onUpdate: () => setLeaf(j, st.th), onComplete: res }); });

  /* ================= camera ================= */
  const cam = { tx: .5, ty: .05, tz: .1, dist: 4, yaw: 0, pitch: 1.0 };
  const goal = { ...cam };
  const user = { yaw: 0, pitch: 0 }, userG = { yaw: 0, pitch: 0 }; let idle = 0, spin = 0; const tiltO = { x: 0, y: 0 };   // the guest's own turn of the book, and its spin after a flick
  let rect = { x: 0, y: 0, w: innerWidth, h: innerHeight };
  // Tall screens cannot show both pages at a readable size, so the guest picks one: the left page (the words),
  // both pages, or the pop-up on the right. While a page turns the camera pulls back to show the whole spread.
  let phoneView = 'both', turning = false, tall = false;
  const narrow = () => tall;
  const frame = s => {
    let r, tx, ty, tz, pitch;
    if (s === 0) { r = .9; tx = .5; ty = .06; tz = .06; pitch = 1.0; }
    else if (narrow()) {
      const v = turning ? 'both' : phoneView;
      if (v === 'left') { r = .57; tx = -.5; ty = .03; tz = .05; pitch = 1.02; }
      else if (v === 'both') { r = 1.08; tx = 0; ty = .16; tz = .02; pitch = .74; }
      else { r = .72; tx = .44; ty = .26; tz = 0; pitch = .55; }
    }
    else { r = .93; tx = .17; ty = .23; tz = 0; pitch = .52; }
    const tv = Math.tan(camera.fov * Math.PI / 360), H0 = innerHeight, tvR = tv * rect.h / H0, thR = tv * rect.w / H0;
    Object.assign(goal, { tx, ty, tz, pitch, dist: r / Math.min(tvR, thR) * 1.02, yaw: 0 });
  };
  const layout = () => {
    const w = innerWidth, h = innerHeight;
    gl.setSize(w, h, false); camera.aspect = w / h;
    const db = new T.Vector2(); gl.getDrawingBufferSize(db); if (post) post.setSize(db.x, db.y);
    ptsMats.forEach(m => { m.uniforms.sc.value = db.y / (2 * Math.tan(camera.fov * Math.PI / 360)); });
    // the panel's resting place, not where its slide-in animation has it right now
    const bar = $('.bar').offsetHeight, dock = $('#dock').offsetHeight + 14, pn = $('#panel'), pr = { top: pn.offsetTop, right: pn.offsetLeft + pn.offsetWidth };
    if (view === 0) rect = { x: 0, y: bar, w, h: h - bar - ($('#start').offsetHeight + 30) };
    else if (w >= 900) rect = { x: pr.right + 10, y: bar, w: w - pr.right - 20, h: h - bar - dock };
    else rect = { x: 0, y: bar, w, h: pr.top - bar };
    tall = rect.w / rect.h < 1.05;
    if (view && tall) rect.h -= 52;   // room for the page switch under the book
    rect.h = Math.max(200, rect.h);
    camera.setViewOffset(w, h, w / 2 - (rect.x + rect.w / 2), h / 2 - (rect.y + rect.h / 2), w, h);
    camera.updateProjectionMatrix();
    const root = document.documentElement.style;
    root.setProperty('--views-b', Math.round(h - rect.y - rect.h - 46) + 'px'); root.setProperty('--bk-cx', Math.round(rect.x + rect.w / 2) + 'px'); root.setProperty('--bk-mid', Math.round(rect.y + rect.h / 2) + 'px');
    document.body.classList.toggle('narrow', narrow());
    frame(view);
  };
  let time = 0, camYaw = 0, camPitch = 1, drift = 0;
  // zoom and pan sit on top of the framing: Z is what is shown, Zg where it is heading
  const Z = { k: 1, x: 0, z: 0 }, Zg = { k: 1, x: 0, z: 0 }, ZMIN = .62, ZMAX = 3.2;
  const place = () => {
    camYaw = cam.yaw + user.yaw + tiltO.x / Z.k + drift; camPitch = Math.max(.12, Math.min(1.48, cam.pitch + user.pitch + tiltO.y / Z.k));
    const tx = cam.tx + Z.x, tz = cam.tz + Z.z, d = cam.dist / Z.k;
    camera.position.set(tx + d * Math.sin(camYaw) * Math.cos(camPitch), cam.ty + d * Math.sin(camPitch), tz + d * Math.cos(camYaw) * Math.cos(camPitch));
    camera.lookAt(tx, cam.ty, tz); camera.updateMatrixWorld();
  };
  const applyCam = dt => {
    const k = 1 - Math.exp(-dt * 3), kz = 1 - Math.exp(-dt * 9);
    ['tx', 'ty', 'tz', 'dist', 'pitch', 'yaw'].forEach(p => { cam[p] += (goal[p] - cam[p]) * k; });
    ['k', 'x', 'z'].forEach(p => { Z[p] += (Zg[p] - Z[p]) * kz; });
    if (spin && !ptr && !pinch) { userG.yaw += spin * dt; spin *= Math.exp(-dt * 2.6); if (Math.abs(spin) < .03) spin = 0; }
    idle += dt; if (view === 0 && idle > 3 && !ptr) { const d = 1 - Math.min(1, dt * 1.5); userG.yaw *= d; userG.pitch *= d; spin = 0; }   // the cover drifts back to face the guest
    user.yaw += (userG.yaw - user.yaw) * kz; user.pitch += (userG.pitch - user.pitch) * kz;
    drift = view === 0 ? Math.sin(time * .3) * .14 : Math.sin(time * .2) * .03 / Z.k;
    place();
  };

  /* ================= turning pages ================= */
  let tipShown = false;
  // the first time the book is open: a small card showing how to zoom, turn the book round and turn a page
  const coach = () => {
    let seen = false; try { seen = !!sessionStorage.getItem('bk-coach'); sessionStorage.setItem('bk-coach', 1); } catch (e) { /* private mode */ }
    if (seen || cur < 1 || reduce) return;
    const c = $('#coach'), fine = !matchMedia('(pointer:coarse)').matches;
    $$('b[data-t]', c).forEach(b => { b.textContent = b.dataset.t.split('|')[fine ? 1 : 0]; });
    c.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('show')));
    const hide = () => { c.classList.remove('show'); setTimeout(() => { c.hidden = true; }, 600); removeEventListener('pointerdown', hide, true); };
    addEventListener('pointerdown', hide, true); setTimeout(hide, 6500);
  };
  const arrive = s => {
    const o = popups[s];
    if (o && o.fireAt) { fireLight.position.copy(popWorld(o, o.fireAt[0], o.fireAt[1] + .15, o.fireAt[2])); fireOn = .5; } else fireOn = 0;
    if (s === 7) setTimeout(() => { if (cur === 7) fireworks(o, 5); }, 1300);
    if (s === NS - 1) setTimeout(() => { if (cur === NS - 1) fireworks(o, 4); }, 1500);
    if (s >= 1 && !tipShown) { tipShown = true; setTimeout(coach, 1200); }
  };
  const go = async to => {
    to = Math.max(0, Math.min(NS - 1, to)); if (busy || to === cur) return; busy = true;
    const dir = Math.sign(to - cur), steps = Math.abs(to - cur), dur = steps > 1 ? .6 : 1.15;
    skim = steps > 1 ? to : -1;
    view = to; turning = true; resetView(); setPanel(to); layout();
    $('#hint').classList.remove('show');
    await ensurePop(to);
    while (cur !== to) {
      const j = dir > 0 ? cur : cur - 1;
      await Promise.all([ensurePop(j), ensurePop(j + 1)]);
      turnState(j); sfx('page');
      await animLeaf(j, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : 0, j === 0 ? 1.4 : dur, 'power2.inOut');
      cur += dir; showState(cur);
    }
    skim = -1; showState(cur); arrive(cur);
    turning = false; frame(view);
    busy = false; lastTurn = performance.now();
  };
  const openBook = () => { if (busy || cur) return; K.startMusic(); FX.burst(.6); FWK.fountain(.5, .1, 0, 80); go(1); };
  $('#prev').addEventListener('click', () => go(cur - 1));
  $('#next').addEventListener('click', () => go(cur + 1));
  chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) go(+b.dataset.i); });
  $('#toCover').addEventListener('click', e => { e.preventDefault(); go(0); });
  addEventListener('keydown', e => { const lb = $('.kit-lb'); if (e.target.closest('input,textarea') || (lb && !lb.hidden)) return; if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
  $('#openBook').addEventListener('click', openBook);
  let hintT = 0;
  const showHint = s => { const h = $('#hint'); h.textContent = s; h.classList.add('show'); clearTimeout(hintT); hintT = setTimeout(() => { h.textContent = SP[view].hint || ''; }, 3500); };

  /* ================= pointer: drag a page to turn it, drag the table to look around, tap to play,
     pinch / scroll / double-tap to zoom, and once zoomed in, drag to move around ================= */
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  const setRay = (x, y) => { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); };
  const castAt = (x, y, objs) => { setRay(x, y); return ray.intersectObjects(objs, true); };
  const screenX = (x, y, z) => { const v = new T.Vector3(x, y, z).project(camera); return (v.x + 1) / 2 * innerWidth; };
  const ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const groundAt = (x, y) => { setRay(x, y); ground.constant = -cam.ty; const v = new T.Vector3(); return ray.ray.intersectPlane(ground, v) ? v : null; };

  /* ---------- zoom, turn and move the view ---------- */
  const panning = () => Zg.k > 1.04;   // zoomed in: one finger moves around the page
  const changed = () => Math.abs(Zg.k - 1) > .03 || Math.abs(Zg.x) > .02 || Math.abs(Zg.z) > .02 || Math.abs(userG.yaw) > .04 || Math.abs(userG.pitch) > .04 || !!spin;
  const clampPan = () => [Z, Zg].forEach(o => { o.x = Math.max(-1.12 - goal.tx, Math.min(1.12 - goal.tx, o.x)); o.z = Math.max(-.72 - goal.tz, Math.min(.72 - goal.tz, o.z)); });
  const clampPitch = p => Math.max(.12 - goal.pitch, Math.min(1.48 - goal.pitch, p));
  const ui = { out: null, in: null, reset: null, cur: null }, needle = $('#zReset svg');
  const zoomUI = () => {
    const o = Zg.k <= ZMIN + .01, i = Zg.k >= ZMAX - .01, r = changed(), c = panning() ? 'move' : '';
    if (o !== ui.out) $('#zOut').disabled = ui.out = o;
    if (i !== ui.in) $('#zIn').disabled = ui.in = i;
    if (r !== ui.reset) { ui.reset = r; $('#zReset').hidden = !r; }
    if (c !== ui.cur) canvas.style.cursor = ui.cur = c;
    if (r) needle.style.transform = `rotate(${user.yaw}rad)`;   // the little compass shows how far the book is turned
  };
  let lvlT = 0;
  const showLevel = () => { const l = $('#zLvl'); l.textContent = (Math.round(Zg.k * 10) / 10) + '×'; l.classList.add('show'); clearTimeout(lvlT); lvlT = setTimeout(() => l.classList.remove('show'), 900); };
  const resetZoom = () => { Object.assign(Zg, { k: 1, x: 0, z: 0 }); zoomUI(); };
  const resetView = () => { user.yaw = Math.atan2(Math.sin(user.yaw), Math.cos(user.yaw)); Object.assign(userG, { yaw: 0, pitch: 0 }); spin = 0; resetZoom(); };   // the shortest way back
  // keep the point under (x, y) still while the zoom changes; smooth = glide there, otherwise jump (fingers)
  const zoomAt = (x, y, k, smooth) => {
    const was = { ...Z };
    Object.assign(Z, Zg); place(); const a = groundAt(x, y);
    Z.k = Zg.k = Math.max(ZMIN, Math.min(ZMAX, k)); place(); const h = groundAt(x, y);
    if (a && h) { Zg.x = Z.x += a.x - h.x; Zg.z = Z.z += a.z - h.z; }
    if (Zg.k <= 1.001) Zg.x = Zg.z = 0;
    clampPan(); if (smooth) Object.assign(Z, was); place(); zoomUI(); showLevel(); idle = 0;
  };
  const zoomTo = (x, y, k) => {   // double-tap: bring that spot to the middle and zoom in on it
    Object.assign(Z, Zg); place(); const a = groundAt(x, y); const was = { ...Z };
    if (a) { Zg.x = a.x - goal.tx; Zg.z = a.z - goal.tz; } Zg.k = k; clampPan(); Object.assign(Z, was); zoomUI(); showLevel();
  };
  const turnBy = a => { userG.yaw += a; spin = 0; idle = 0; zoomUI(); K.buzz(6); };
  const mid = () => [rect.x + rect.w / 2, rect.y + rect.h / 2];
  $('#zIn').addEventListener('click', () => { if (cur) zoomAt(...mid(), Zg.k * 1.45, true); });
  $('#zOut').addEventListener('click', () => { if (cur) zoomAt(...mid(), Zg.k / 1.45, true); });
  $('#rL').addEventListener('click', () => { if (cur) turnBy(-Math.PI / 4); });
  $('#rR').addEventListener('click', () => { if (cur) turnBy(Math.PI / 4); });
  $('#zReset').addEventListener('click', resetView);
  // phones: the controls fold into one button in the row under the book, so they never cover the pop-up
  const zoomBox = $('#zoom'); let foldT = 0;
  const fold = open => { zoomBox.classList.toggle('open', open); $('#zT').setAttribute('aria-expanded', open); clearTimeout(foldT); if (open) foldT = setTimeout(() => fold(false), 6000); };
  $('#zT').addEventListener('click', () => fold(!zoomBox.classList.contains('open')));
  zoomBox.addEventListener('click', e => { if (e.target.closest('button') && e.target.closest('button').id !== 'zT' && zoomBox.classList.contains('open')) fold(true); });   // still in use: stay open
  canvas.addEventListener('pointerdown', () => { if (zoomBox.classList.contains('open')) fold(false); });
  canvas.addEventListener('wheel', e => {
    e.preventDefault(); if (cur === 0 || busy) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    zoomAt(e.clientX, e.clientY, Zg.k * Math.exp(-dy * (e.ctrlKey ? .01 : .0016)), !e.ctrlKey);
  }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());   // right-drag turns the book
  ['gesturestart', 'gesturechange'].forEach(t => canvas.addEventListener(t, e => e.preventDefault()));   // Safari: our pinch, not the page's
  // left page / both / pop-up, on tall screens
  const views = $('#views');
  views.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.v === phoneView) return;
    phoneView = b.dataset.v; $$('button', views).forEach(x => x.setAttribute('aria-pressed', x === b));
    resetView(); frame(view); K.buzz(8);
  });

  /* ---------- fingers and mouse ---------- */
  const fingers = new Map();
  let ptr = null, pinch = null, lastTap = null;
  // two fingers: pinch to zoom, twist to turn the book, move together to slide it
  const startPinch = () => {
    const P = ptr; ptr = null; spin = 0;
    if (P && P.started) finishDrag(P, false);
    const [a, b] = [...fingers.values()];
    Object.assign(Z, Zg); user.yaw = userG.yaw; place();
    pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, k0: Zg.k, a0: Math.atan2(b.y - a.y, b.x - a.x), yaw0: user.yaw, rot: false, anchor: groundAt((a.x + b.x) / 2, (a.y + b.y) / 2) };
  };
  canvas.addEventListener('pointerdown', e => {
    if (e.isPrimary) { fingers.clear(); pinch = null; }   // a first finger: forget any touch whose lift was missed
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } idle = 0; AC();
    if (fingers.size === 2 && cur > 0) { startPinch(); return; }
    if (ptr || pinch || fingers.size > 1) return;
    const now = performance.now();
    const P = ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: now, lt: now, vel: 0, moved: 0, mode: 'orbit', hist: [[e.clientX, now]], flip: Math.cos(camYaw) < 0 ? -1 : 1 };
    spin = 0; userG.yaw = user.yaw; userG.pitch = user.pitch;   // a touch stops the book where it is
    if (busy || e.button === 2) return;
    const o = popups[cur];
    if (o && o.g.visible) { const hit = castAt(e.clientX, e.clientY, o.taps).find(h => h.object.userData.tap); if (hit) { P.mode = 'tap'; P.hit = hit; return; } }
    if (cur === 0) { if (castAt(e.clientX, e.clientY, [coverG]).length) { P.mode = 'pageF'; P.j = 0; } return; }
    if (panning()) { P.mode = 'pan'; Object.assign(Z, Zg); place(); P.anchor = groundAt(e.clientX, e.clientY); return; }
    const Rm = cur < NL ? leaves[cur].f : null, Lm = cur >= 2 ? leaves[cur - 1].b : cb;
    const hit = castAt(e.clientX, e.clientY, [Rm, Lm].filter(Boolean))[0];
    if (hit) { P.hitUV = hit.uv; if (hit.object === Rm) { P.mode = 'pageF'; P.j = cur; } else { P.mode = 'pageB'; P.j = cur - 1; } }
  });
  canvas.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (f) { f.x = e.clientX; f.y = e.clientY; }
    if (pinch) {
      if (fingers.size < 2) return;
      const [a, b] = [...fingers.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, ang = Math.atan2(b.y - a.y, b.x - a.x);
      let da = ang - pinch.a0; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (!pinch.rot && Math.abs(da) > .14) { pinch.rot = true; pinch.a0 = ang; da = 0; }   // a small wobble while pinching is not a twist
      if (pinch.rot) user.yaw = userG.yaw = pinch.yaw0 + da;
      Z.k = Zg.k = Math.max(ZMIN, Math.min(ZMAX, pinch.k0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d0)); Z.x = Zg.x; Z.z = Zg.z; place();
      const h = groundAt(mx, my); if (h && pinch.anchor) { Zg.x = Z.x += pinch.anchor.x - h.x; Zg.z = Z.z += pinch.anchor.z - h.z; clampPan(); place(); }
      zoomUI(); showLevel(); idle = 0; return;
    }
    const P = ptr;
    if (!P) { if (e.pointerType !== 'mouse' || busy || panning()) return; const o = popups[cur]; let c = cur === 0 ? 'pointer' : 'grab'; if (o && o.g.visible && castAt(e.clientX, e.clientY, o.taps).length) c = 'pointer'; canvas.style.cursor = c; return; }
    if (e.pointerId !== P.id) return;
    const rx = e.clientX - P.x, dy = e.clientY - P.y, now = performance.now(); P.moved = Math.max(P.moved, Math.hypot(rx, dy)); P.hist.push([e.clientX, now]); if (P.hist.length > 8) P.hist.shift();
    const dx = rx * P.flip;   // with the book turned round, "forward" is the other way across the screen
    if (P.mode === 'tap' && P.moved > 10) {   // a drag that starts on a pop-up turns the book round (or moves around, when zoomed in)
      if (panning()) { P.mode = 'pan'; Object.assign(Z, Zg); place(); P.anchor = groundAt(P.x, P.y); } else P.mode = 'orbit';
    }
    if (P.mode === 'pan') {
      if (P.moved < 4 || !P.anchor) return;
      Object.assign(Z, Zg); place(); const h = groundAt(e.clientX, e.clientY);
      if (h) { Zg.x = Z.x += P.anchor.x - h.x; Zg.z = Z.z += P.anchor.z - h.z; clampPan(); place(); zoomUI(); }
      idle = 0; return;
    }
    if (P.mode === 'pageF' || P.mode === 'pageB') {
      if (!P.started) {
        if (P.moved < 10) return;
        if (!busy && cur > 0 && Math.abs(dx) >= Math.abs(dy) * .8) {
          // dragging the "wrong" way pulls the neighbouring leaf instead (on phones only one page may be in view)
          if (P.mode === 'pageF' && dx > 0) { P.mode = 'pageB'; P.j = cur - 1; }
          else if (P.mode === 'pageB' && dx < 0 && cur < NL) { P.mode = 'pageF'; P.j = cur; }
        }
        if (busy || Math.abs(dx) < Math.abs(dy) * .8 || (P.mode === 'pageF' ? dx > 0 : dx < 0)) { P.mode = 'orbit'; return; }
        P.started = true; busy = true; skim = -1; turnState(P.j); sfx('page'); turning = true; frame(view);
        P.px = Math.max(120, Math.abs(screenX(1, .05, 0) - screenX(0, .05, 0)));
      }
      const u = P.mode === 'pageF' ? clamp01(-dx / (P.px * 1.5)) : clamp01(1 - dx / (P.px * 1.5));
      P.u = u; setLeaf(P.j, u * Math.PI); return;
    }
    if (P.mode === 'orbit' && P.moved > 6) {   // drag the table to turn the book all the way round, or up and down to tilt it
      const rs = Math.PI / Math.min(Math.max(innerWidth, 320), 760), fx = e.clientX - P.lx, fy = e.clientY - P.ly, dtm = Math.max(8, now - P.lt);
      P.lx = e.clientX; P.ly = e.clientY; P.lt = now;
      user.yaw = userG.yaw = user.yaw - fx * rs; user.pitch = userG.pitch = clampPitch(user.pitch + fy * rs * .7);
      P.vel = P.vel * .5 + (-fx * rs / dtm * 1000) * .5; idle = 0; zoomUI();
    }
  });
  const finishDrag = async (P, done) => {
    const fwd = P.mode === 'pageF', j = P.j, from = P.u * Math.PI, to = done === fwd ? Math.PI : 0;
    const dest = done ? (fwd ? j + 1 : j) : cur;
    if (done) { view = dest; setPanel(dest); layout(); }
    await Promise.all([ensurePop(j), ensurePop(j + 1)]);
    await animLeaf(j, from, to, .22 + Math.abs(to - from) / Math.PI * .75, 'power2.out');
    cur = dest; showState(cur); if (done) arrive(cur);
    turning = false; frame(view);
    busy = false; lastTurn = performance.now();
  };
  const up = e => {
    fingers.delete(e.pointerId);
    if (pinch) { if (fingers.size < 2) { pinch = null; zoomUI(); } return; }
    const P = ptr; if (!P || e.pointerId !== P.id) return; ptr = null;
    const now = performance.now();
    if (P.started) { const h0 = P.hist.find(h => now - h[1] < 140) || P.hist[0], vx = (e.clientX - h0[0]) * P.flip / Math.max(16, now - h0[1]); finishDrag(P, P.mode === 'pageF' ? (P.u > .4 || vx < -.4) : (P.u < .6 || vx > .4)); return; }
    if (P.moved > 8) {   // a flick of the table keeps the book spinning for a moment
      if (P.mode === 'orbit' && now - P.lt < 90 && Math.abs(P.vel) > .5) spin = Math.max(-7, Math.min(7, P.vel));
      return;
    }
    if (P.mode === 'tap') { K.buzz(12); P.hit.object.userData.tap(P.hit); return; }
    if (cur === 0) { openBook(); return; }
    if (busy) return;
    // a second tap on the same spot zooms in there (or back out)
    const at = e.timeStamp || now;   // when the finger lifted, even if this frame was slow to get to it
    if (lastTap && at - lastTap.t < 350 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 36) {
      lastTap = null; if (changed()) resetView(); else zoomTo(e.clientX, e.clientY, 2.3); K.buzz(8); return;
    }
    const tap = lastTap = { t: at, x: e.clientX, y: e.clientY };
    if (!panning() && (P.mode === 'pageF' || P.mode === 'pageB') && P.hitUV && P.hitUV.x > .72) { const d = P.mode === 'pageF' ? 1 : -1; setTimeout(() => { if (lastTap === tap) go(cur + d); }, 350); return; }
    FX.pop(e.clientX, e.clientY, 10);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', e => {
    fingers.delete(e.pointerId);
    if (pinch) { if (fingers.size < 2) { pinch = null; zoomUI(); } return; }
    const P = ptr; if (!P || e.pointerId !== P.id) return; ptr = null; if (P.started) finishDrag(P, false);
  });
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; tiltO.x = Math.max(-1, Math.min(1, e.gamma / 35)) * .12; tiltO.y = Math.max(-1, Math.min(1, (e.beta - 50) / 40)) * -.08; }, { passive: true });

  /* ================= render loop ================= */
  let raf = 0, last = performance.now(), ft = 0, fn = 0, warm = 0, lastTurn = performance.now(), lbEl = null;
  const adapt = dt => {   // if this device struggles: no extra edge smoothing, a little less sharpness, no glow, no shadows, then fewer pixels
    if (DEBUG) return; warm += dt; if (warm < 2.5 || dt > .1) return;   // one-off hitches (a page being built) don't count
    ft += dt; fn++; if (fn < 60) return; const avg = ft / fn; ft = fn = 0;
    if (avg < .024) return;   // ~42 fps or better: keep everything
    const less = () => { Q.dpr = Math.max(1, Q.dpr - .25); gl.setPixelRatio(Q.dpr); layout(); };
    if (post && !Q.noAA && Q.dpr >= 1.75) { Q.noAA = true; post.noMSAA(); }   // at this sharpness edges are smooth anyway
    else if (Q.dpr > 1.8) less();
    else if (Q.post && post) Q.post = false;
    else if (gl.shadowMap.enabled) { gl.shadowMap.enabled = false; scene.traverse(m => { if (m.material) [].concat(m.material).forEach(x => { x.needsUpdate = true; }); }); }
    else if (Q.dpr > 1.05) less();
    else if (post && !Q.noAA) { Q.noAA = true; post.noMSAA(); }
  };
  const loop = now => {
    raf = requestAnimationFrame(loop);
    if (now - last < 11) return;   // 120 Hz screens: draw every other refresh
    lbEl = lbEl || $('.kit-lb'); if (lbEl && !lbEl.hidden) { last = now; return; }   // the photo album covers the book: no need to draw it
    const dt = Math.min(.1, (now - last) / 1000); last = now; time += dt;
    applyCam(dt); if (cur) zoomUI();
    popups.forEach(o => { if (!o) return; if (o.open > 0 || o.g.visible) springPop(o, dt); if (o.g.visible) { if (o.tick && o.open > .2) o.tick(time, dt); tickMarks(o, time, dt); } });
    fires.forEach(f => f.userData.tick(time));
    flames.forEach(({ f, gw, s, ph }) => { const k = 1 + .12 * Math.sin(time * 13 + ph) + .07 * Math.sin(time * 29 + ph * 2); f.scale.set(.03 * s * (2 - k), .07 * s * k, 1); f.material.rotation = .06 * Math.sin(time * 7 + ph); gw.material.opacity = .45 + .12 * k; });
    FWK.update(dt);
    ptsMats.forEach(m => { m.uniforms.t.value = time; });
    dust.rotation.y = time * .02; dust.position.y = Math.sin(time * .3) * .03;
    candleLight.intensity = 2.2 + Math.sin(time * 11) * .2 + Math.sin(time * 23) * .12;
    fireLight.intensity += ((fireOn ? fireOn + Math.sin(time * 11) * .08 + Math.sin(time * 23) * .05 : 0) - fireLight.intensity) * Math.min(1, dt * 3);
    if (post) post.render(time, Q.post); else { gl.setRenderTarget(null); gl.render(scene, camera); }
    adapt(dt);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } });
  addEventListener('resize', () => layout());

  /* ================= background preparation, only in quiet moments ================= */
  // Shaders are compiled and textures uploaded before a page is shown, so turning a page never stalls on them.
  const warmPop = o => {
    if (!o) return o;
    try { const c = gl.compileAsync && gl.extensions.has('KHR_parallel_shader_compile') ? gl.compileAsync(o.g, camera, scene) : gl.compile(o.g, camera, scene); if (c && c.catch) c.catch(() => {}); } catch (e) { /* compiled on first draw instead */ }
    o.g.traverse(m => [].concat(m.material || []).forEach(mt => { for (const k of ['map', 'emissiveMap', 'alphaMap', 'roughnessMap', 'metalnessMap', 'bumpMap']) if (mt[k] && mt[k].isTexture) gl.initTexture(mt[k]); }));
    return o;
  };
  const quiet = () => !busy && !ptr && performance.now() - lastTurn > 1400;
  const nextTask = () => {
    for (const L of [leaves[cur + 1], leaves[cur], leaves[cur - 1], leaves[cur - 2]]) if (L && !L.loaded) return () => { ensureLeafTex(L); gl.initTexture(L.f.material.map); gl.initTexture(L.b.material.map); };
    for (const d of [1, 2, -1, 3, 4, -2, 5, 6, -3, 7, 8, 9, -4, -5, -6, -7, -8]) { const k = cur + d; if (k >= 1 && k < NS && !built[k]) return () => ensurePop(k).then(warmPop); }
    return null;
  };
  const ric = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2000 }) : f => setTimeout(f, 120);
  const pump = () => ric(() => {
    if (document.hidden || !quiet()) { setTimeout(pump, 400); return; }
    const t = nextTask(); if (!t) { setTimeout(pump, 1500); return; }
    Promise.resolve().then(t).catch(() => {}).then(() => setTimeout(pump, 90));
  });

  /* ================= start ================= */
  K.bindMusic($('#music'));
  K.countdown(t => { cdv = t; tickCountdown(); if (Math.abs(cur - 8) <= 1 && texCache.has('L8')) redraw('L8'); });
  const bar = $('#ldBar'), ldTxt = $('#ldTxt'), setP = (p, t) => { bar.style.transform = `scaleX(${p})`; if (t && ldTxt) ldTxt.textContent = t; };
  (async () => {
    setP(.15);
    const fonts = document.fonts ? Promise.race([Promise.all(['Cinzel', 'Cormorant Garamond', 'Great Vibes', '600 Eczar', '700 Sahitya', '400 Sahitya', 'Noto Serif Gujarati'].map(f => { const [w, n] = /^\d+ /.test(f) ? [f.split(' ')[0], f.slice(4)] : ['400', f]; return document.fonts.load(`${w} 40px "${n}"`, n === 'Noto Serif Gujarati' ? 'શુભ' : /Eczar|Sahitya/.test(n) ? 'श्री गणेशाय' : 'Aa'); })).catch(() => {}), new Promise(r => setTimeout(r, 3500))]) : Promise.resolve();
    const arts = [['mandala', Art.mandala({ stroke: '#e9c77c', fillC: '#e9c77c', sw: .55 }), '#e9c77c'], ['mandalaMask', Art.mandala({ stroke: '#ff46ff', fillC: '#ff46ff', sw: .55 }), '#ff46ff'],
      ['mandalaInk', Art.mandala({ stroke: '#b98a3a', fillC: '#b98a3a', sw: .6, rings: 10 }), '#b98a3a'], ['mehndiDark', Art.mehndi(), '#7a2e10'], ['compass', Art.compass().replace(/#e2c27a/g, '#8a5a2a'), '#8a5a2a'],
      ...EVENTS.map(e => [e.art, Art[e.art](), e.ink])];
    const artP = Promise.all(arts.map(([k, svg, c]) => svgImg(svg, c).then(i => { ART[k] = i; })));
    await Promise.all([fonts, artP]); setP(.5, 'Stringing the marigolds');
    await Promise.all([loadImg('img/sm/couple.jpg'), loadImg('img/sm/medallion.jpg'), ...STORY.map(s => loadImg(TH(s.big)))]); setP(.75, 'Decorating the mandap');
    const [cc, cgx] = pageCanvas(), [oc, ogx] = pageCanvas(); COVER(cgx, ogx);
    const orm = ctex(oc, false, false);
    Object.assign(cf.material, { map: ctex(cc), roughnessMap: orm, metalnessMap: orm, bumpMap: orm }); cf.material.needsUpdate = true;
    lastPage.material.map = texR(NS - 1); lastPage.material.needsUpdate = true;
    showState(0); setPanel(0); layout();
    if (leaves[1]) { ensureLeafTex(leaves[1]); gl.initTexture(leaves[1].f.material.map); gl.initTexture(leaves[1].b.material.map); }
    applyCam(10);
    await ensurePop(1).then(warmPop);
    setP(1, 'Welcome');
    if (!reduce) { cam.pitch = 1.32; cam.dist *= 1.6; cam.yaw = -.6; }
    raf = requestAnimationFrame(loop);
    const l = $('#loader'); l.classList.add('done'); setTimeout(() => l.remove(), 900);
    lastTurn = performance.now() + 1100;   // let the opening camera glide finish before preparing pages
    setTimeout(pump, 1500);
  })();
  window.__startIntro = () => {};
  if (DEBUG) window.__bk = { popups, camera, go, gl, FWK, setLeaf, turnState, showState, Q, Z, Zg, cam, goal, user, userG, get spin() { return spin; }, get rect() { return rect; }, get view() { return phoneView; }, get cur() { return cur; }, get busy() { return busy; } };
})();
