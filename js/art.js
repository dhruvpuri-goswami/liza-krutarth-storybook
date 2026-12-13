/* Procedural artwork for the invitation: every ornament is drawn here as SVG, so it stays
   razor-sharp on any screen and weighs almost nothing. */
window.Art = (() => {
  let uid = 0;
  const f = n => Math.round(n * 100) / 100;
  const rot = (n, inner, off = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${f(off + i * 360 / n)})">${inner}</g>`).join('');
  const shapes = {
    leaf: (a, b, w) => { const L = b - a; return `M0 ${-a}C${w} ${-(a + L * .3)} ${w * .55} ${-(a + L * .85)} 0 ${-b}C${-w * .55} ${-(a + L * .85)} ${-w} ${-(a + L * .3)} 0 ${-a}Z`; },
    lotus: (a, b, w) => { const L = b - a; return `M0 ${-a}C${w * 1.15} ${-(a + L * .12)} ${w * .95} ${-(a + L * .78)} 0 ${-b}C${-w * .95} ${-(a + L * .78)} ${-w * 1.15} ${-(a + L * .12)} 0 ${-a}Z`; },
    drop: (a, b, w) => { const L = b - a; return `M0 ${-a}C${w} ${-(a + L * .25)} ${w} ${-b} 0 ${-b}C${-w} ${-b} ${-w} ${-(a + L * .25)} 0 ${-a}Z`; },
    spike: (a, b, w) => `M${-w} ${-a}L0 ${-b}L${w} ${-a}`,
  };
  const scallop = (r, n, d) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a0 = i / n * 2 * Math.PI, a1 = (i + 1) / n * 2 * Math.PI, am = (a0 + a1) / 2;
      const p = (rr, a) => `${f(rr * Math.sin(a))} ${f(-rr * Math.cos(a))}`;
      s += (i ? '' : `M${p(r, a0)}`) + `Q${p(r + d, am)} ${p(r, a1)}`;
    }
    return `<path d="${s}"/>`;
  };
  const RINGS = [
    { k: 'c', r: 5, fill: 1 },
    { k: 'p', s: 'drop', n: 8, a: 6, b: 15, w: 4, fill: .45 },
    { k: 'c', r: 17 }, { k: 'd', n: 16, r: 20, s: 1 },
    { k: 'p', s: 'lotus', n: 8, a: 22, b: 39, w: 9, fill: .2, vein: 1, spin: 'a' },
    { k: 'p', s: 'leaf', n: 8, a: 24, b: 34, w: 4, off: 22.5, spin: 'a' },
    { k: 'c', r: 41 }, { k: 'sc', n: 24, r: 43.5, d: 3 },
    { k: 'd', n: 48, r: 48, s: .75, spin: 'b' },
    { k: 'p', s: 'lotus', n: 16, a: 50, b: 66, w: 7, fill: .14, vein: 1, spin: 'b' },
    { k: 'p', s: 'spike', n: 16, a: 53, b: 63, w: 3, off: 11.25, spin: 'b' },
    { k: 'c', r: 68 }, { k: 'c', r: 70.5 },
    { k: 'p', s: 'spike', n: 72, a: 71.5, b: 74.5, w: 1.6 },
    { k: 'p', s: 'leaf', n: 32, a: 76, b: 90, w: 3.6, fill: .12, spin: 'a' },
    { k: 'd', n: 32, r: 92.5, s: 1.4, off: 5.625, spin: 'a' },
    { k: 'sc', n: 64, r: 96, d: 2.2 },
  ];
  function mandala({ stroke = '#c9a14a', fillC = '#e6c77d', sw = .5, rings = RINGS.length, spin = false } = {}) {
    const body = RINGS.slice(0, rings).map(g => {
      let inner = '';
      if (g.k === 'c') inner = `<circle r="${g.r}"${g.fill ? ` fill="${fillC}"` : ''}/>`;
      else if (g.k === 'd') inner = rot(g.n, `<circle cy="${-g.r}" r="${g.s}" fill="${stroke}" stroke="none"/>`, g.off || 0);
      else if (g.k === 'sc') inner = scallop(g.r, g.n, g.d);
      else {
        const d = shapes[g.s](g.a, g.b, g.w);
        const vein = g.vein ? `<path d="M0 ${-(g.a + 2)}V${-(g.b - 3)}"/>` : '';
        inner = rot(g.n, `<path d="${d}"${g.fill ? ` fill="${fillC}" fill-opacity="${g.fill}"` : ''}/>${vein}`, g.off || 0);
      }
      return `<g${spin && g.spin ? ` class="spin-${g.spin}"` : ''}>${inner}</g>`;
    }).join('');
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true"><g fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
  }

  /* Grahshanti: the nine planets (navagraha) in orbit around the sun */
  function navagraha() {
    const P = [['#f3d27a', 5], ['#e8ecf2', 4.2], ['#e2553d', 4], ['#7fbf6a', 3.6], ['#f2c14e', 6], ['#fff6e6', 4.6], ['#4a5a8c', 5.2], ['#8d7f86', 3.4], ['#c7956c', 3.4]];
    const orbits = P.map(([c, r], i) => {
      const R = 26 + i * 8.4, dur = 18 + i * 9, a = i * 47;
      return `<circle r="${R}" fill="none" stroke="#f6c15a" stroke-opacity=".28" stroke-width=".5" stroke-dasharray="1 2.2"/>
        <g class="orbit" style="--d:${dur}s;--a:${a}deg"><circle cy="${-R}" r="${r + 2.4}" fill="${c}" opacity=".18"/><circle cy="${-R}" r="${r}" fill="${c}" stroke="#3b1406" stroke-opacity=".25" stroke-width=".6"/></g>`;
    }).join('');
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true"><defs><radialGradient id="sun${++uid}"><stop offset="0" stop-color="#fff3c4"/><stop offset=".55" stop-color="#f6b93b"/><stop offset="1" stop-color="#d9731c"/></radialGradient></defs>
      <g class="spin-b" stroke="#f6c15a" stroke-width=".8" fill="none">${rot(24, '<path d="M0 -15L1.6 -21L0 -26L-1.6 -21Z" fill="#f6c15a" fill-opacity=".55"/>')}</g>
      <circle r="14" fill="url(#sun${uid})"/>${orbits}</svg>`;
  }

  /* Raas: a garba circle of dandiya pairs around a mirror-work flower */
  function garba() {
    const stick = `<g transform="translate(0 -62)"><g transform="rotate(18)"><path d="M0 -26V26" stroke="#ffb13b" stroke-width="3.4" stroke-linecap="round"/><path d="M-2 -14h4M-2 -8h4M-2 10h4M-2 16h4" stroke="#ff4f8b" stroke-width="1.6"/></g><g transform="rotate(-18)"><path d="M0 -26V26" stroke="#ff7ab0" stroke-width="3.4" stroke-linecap="round"/><path d="M-2 -14h4M-2 -8h4M-2 10h4M-2 16h4" stroke="#3fd0c4" stroke-width="1.6"/></g><circle r="3" fill="#fff" fill-opacity=".9"/></g>`;
    const mirror = `<circle cy="-30" r="4.2" fill="#dfe6f5" stroke="#ffb13b" stroke-width="1.2"/><circle cy="-30" r="1.6" fill="#fff"/>`;
    const dots = ['#ff4f8b', '#ffb13b', '#3fd0c4', '#fff'];
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true">
      <g class="spin-a">${rot(8, stick)}</g>
      <g class="spin-b">${rot(12, mirror)}${rot(36, '<circle cy="-92" r="1.8"/>').replace(/<circle cy="-92" r="1.8"\/>/g, () => `<circle cy="-92" r="1.9" fill="${dots[(uid++) % 4]}"/>`)}</g>
      <g fill="none" stroke="#ffb13b" stroke-width=".8">${rot(12, `<path d="${shapes.lotus(4, 20, 5)}" fill="#ff4f8b" fill-opacity=".35"/>`)}<circle r="22"/><circle r="40" stroke-dasharray="2 3"/><circle r="84" stroke-opacity=".5"/></g>
      <circle r="5" fill="#ffb13b"/></svg>`;
  }

  /* Haldi: a brass urli with turmeric and floating marigolds */
  function marigold(x, y, s, hue) {
    const cols = hue ? ['#c95b0c', '#ec7e17', '#f7a428', '#ffc94d'] : ['#c98a00', '#e8b10f', '#f7cf37', '#ffe680'];
    return `<g transform="translate(${x} ${y}) scale(${s})" class="mg">${[0, 1, 2, 3].map(l => rot(16 - l * 2, `<path d="${shapes.drop(2 + (3 - l) * 2.2, 8 + (3 - l) * 3.2, 2.6)}" fill="${cols[l]}" stroke="#8a3d05" stroke-opacity=".35" stroke-width=".3"/>`, l * 9)).join('')}<circle r="2.2" fill="#7a3b04"/></g>`;
  }
  function haldi() {
    const g = ++uid;
    const flowers = [[0, -44, 1, 1], [40, -20, .85, 0], [38, 26, .95, 1], [-2, 46, .8, 0], [-40, 24, .9, 1], [-42, -22, .8, 0]].map(m => marigold(...m)).join('');
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true"><defs>
      <radialGradient id="br${g}" cx="40%" cy="35%"><stop offset="0" stop-color="#ffe7a3"/><stop offset=".5" stop-color="#c98d2c"/><stop offset="1" stop-color="#6b4210"/></radialGradient>
      <radialGradient id="hl${g}"><stop offset="0" stop-color="#ffd23f"/><stop offset=".8" stop-color="#f3a90f"/><stop offset="1" stop-color="#c77d05"/></radialGradient></defs>
      <circle r="92" fill="url(#br${g})"/><circle r="84" fill="#7a4d14" opacity=".35"/><circle r="80" fill="url(#br${g})" opacity=".8"/>
      <circle r="74" fill="#b8860b" opacity=".25"/><circle r="70" fill="url(#hl${g})"/>
      <g fill="none" stroke="#fff3c4" stroke-opacity=".5" stroke-width=".6">${rot(24, '<path d="M0 -86c2 2 2 4 0 6"/>')}</g>
      <g class="spin-a">${flowers}</g>${marigold(0, 0, 1.25, 1)}
      <ellipse cx="-30" cy="-60" rx="22" ry="8" fill="#fff" opacity=".18" transform="rotate(-30)"/></svg>`;
  }

  /* Mehndi: a henna motif that draws itself (paths carry pathLength=1) */
  function mehndi() {
    const pl = 'pathLength="1" class="dr"';
    const paisley = `<path ${pl} d="M0 -30C-12 -34 -16 -52 -6 -62C2 -70 16 -66 16 -56C16 -48 8 -46 4 -50C14 -40 12 -34 0 -30Z"/><path ${pl} d="M2 -38C-6 -41 -8 -52 -2 -57C3 -61 10 -58 9 -53"/><circle cx="4" cy="-46" r="1.6" fill="currentColor"/>`;
    const leafs = `<path ${pl} d="${shapes.leaf(70, 86, 5)}"/><path ${pl} d="M0 -72V-84"/>`;
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true" class="draw"><g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
      <circle ${pl} r="6"/>${rot(8, `<path ${pl} d="${shapes.lotus(8, 24, 6)}"/>`)}<circle ${pl} r="27"/>
      ${rot(24, '<circle cy="-30.5" r="1.3" fill="currentColor" stroke="none"/>')}
      ${rot(6, paisley)}${rot(12, leafs, 15)}
      <circle r="92" stroke-dasharray="1.2 3.2" stroke-opacity=".7"/>${rot(48, '<circle cy="-96" r="1.2" fill="currentColor" stroke="none"/>')}</g></svg>`;
  }

  /* The wedding: seven rounds (saat phere) around the sacred fire */
  function agni() {
    const g = ++uid;
    const rings = Array.from({ length: 7 }, (_, i) => {
      const R = 30 + i * 9.6;
      return `<g class="phera" style="--i:${i}"><circle r="${R}" fill="none" stroke="#e2c27a" stroke-width=".7" stroke-dasharray="1.2 3"/><g class="orbit" style="--d:${30 + i * 8}s;--a:${i * 51}deg"><path d="M0 ${-R - 3}l3 3-3 3-3-3z" fill="#f3dc9a"/></g></g>`;
    }).join('');
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true"><defs>
      <radialGradient id="gl${g}"><stop offset="0" stop-color="#ffb347" stop-opacity=".75"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
      <linearGradient id="fl${g}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff6a1a"/><stop offset=".6" stop-color="#ffc23b"/><stop offset="1" stop-color="#fff2b8"/></linearGradient></defs>
      <circle r="44" fill="url(#gl${g})"/>${rings}
      <path d="M-15 8h30l-4 10h-22z" fill="#c9a14a"/><path d="M-19 5h38v3h-38z" fill="#e2c27a"/>
      <g class="flame"><path d="M0 4C-12 0-12-12-6-20C-6-12-2-12-2-16C-2-24 4-28 2-38C10-30 14-18 10-8C12-10 13-13 12-16C17-8 12 2 0 4Z" fill="url(#fl${g})"/><path d="M0 2C-5 0-5-6-2-11C-1-7 2-8 2-12C6-7 6-1 0 2Z" fill="#fff5cc"/></g></svg>`;
  }

  function diya() {
    const g = ++uid;
    return `<svg viewBox="0 0 60 70" aria-hidden="true"><defs><radialGradient id="dg${g}"><stop offset="0" stop-color="#ffcf6b" stop-opacity=".7"/><stop offset="1" stop-color="#ffcf6b" stop-opacity="0"/></radialGradient>
      <linearGradient id="db${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0cf86"/><stop offset="1" stop-color="#8c5f1d"/></linearGradient></defs>
      <circle cx="30" cy="30" r="26" fill="url(#dg${g})"/>
      <g class="flame"><path d="M30 44C24 42 24 35 28 28C28 32 30 33 31 30C32 26 31 22 32 18C37 25 38 31 36 36C37 35 38 33 37 31C40 36 37 43 30 44Z" fill="#ffb02e"/><path d="M30 43C27 42 27 38 29 35C30 37 31 37 31 35C33 37 33 41 30 43Z" fill="#fff4c2"/></g>
      <path d="M8 46C14 58 22 62 30 62S46 58 52 46C44 49 38 50 30 50S16 49 8 46Z" fill="url(#db${g})"/><path d="M8 46C16 49 22 50 30 50S44 49 52 46" fill="none" stroke="#fff0c4" stroke-opacity=".6"/></svg>`;
  }

  function compass() {
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true"><g fill="none" stroke="#e2c27a" stroke-width=".7">
      <circle r="88"/><circle r="82" stroke-dasharray="1 2.5"/><circle r="40"/>${rot(72, '<path d="M0 -82V-78"/>')}${rot(8, '<path d="M0 -10L6 -6L0 -70L-6 -6Z" fill="#e2c27a" fill-opacity=".25"/>', 22.5)}
      ${rot(4, '<path d="M0 -12L9 -8L0 -86L-9 -8Z" fill="#e2c27a" fill-opacity=".55"/>')}<circle r="6" fill="#e2c27a"/></g>
      <g fill="#e2c27a" font-family="Bodoni Moda,serif" font-size="11" text-anchor="middle"><text y="-91">N</text><text y="99">S</text><text x="95" y="4">E</text><text x="-95" y="4">W</text></g></svg>`;
  }

  /* Jharokha arch (cusped Mughal arch) as an SVG path */
  function archD(x0, x1, ys, head, yb, closed = true) {
    const cx = (x0 + x1) / 2, w = x1 - x0;
    const bz = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
    const L = t => [bz(t, x0, x0, cx - w * .1, cx), bz(t, ys, ys - head * .64, ys - head * .74, ys - head)];
    const ts = [0, .17, .33, .48, .62];
    let d = `M${f(x0)} ${f(yb)}L${f(x0)} ${f(ys)}`;
    const pts = ts.map(L);
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i], [px, py] = pts[i - 1], r = Math.hypot(x - px, y - py) * .62;
      d += `A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y)}`;
    }
    for (let t = .66; t <= 1.001; t += .04) { const [x, y] = L(t); d += `L${f(x)} ${f(y)}`; }
    for (let t = .96; t >= .619; t -= .04) { const [x, y] = L(t); d += `L${f(2 * cx - x)} ${f(y)}`; }
    for (let i = pts.length - 2; i >= 0; i--) {
      const [x, y] = pts[i], [px, py] = pts[i + 1], r = Math.hypot(x - px, y - py) * .62;
      d += `A${f(r)} ${f(r)} 0 0 1 ${f(2 * cx - x)} ${f(y)}`;
    }
    d += `L${f(x1)} ${f(yb)}`;
    return closed ? d + 'Z' : d;
  }

  /* Other window shapes, all with the same signature as archD:
     ogee = pointed lotus/onion arch, multifoil = scalloped round arch,
     dome = smooth round (moon-gate) arch, oval = cameo ellipse. */
  function ogeeD(x0, x1, ys, head, yb, closed = true) {
    const cx = (x0 + x1) / 2, w = x1 - x0, top = ys - head;
    const L = [[x0 - w * .02, ys - head * .34], [x0 + w * .02, ys - head * .6], [x0 + w * .16, ys - head * .72]];
    const T = [[x0 + w * .33, ys - head * .84], [cx - w * .03, ys - head * .88], [cx, top]];
    const m = ([x, y]) => `${f(2 * cx - x)} ${f(y)}`, p = ([x, y]) => `${f(x)} ${f(y)}`;
    let d = `M${f(x0)} ${f(yb)}L${f(x0)} ${f(ys)}C${p(L[0])} ${p(L[1])} ${p(L[2])}C${p(T[0])} ${p(T[1])} ${p(T[2])}`;
    d += `C${m(T[1])} ${m(T[0])} ${m(L[2])}C${m(L[1])} ${m(L[0])} ${f(x1)} ${f(ys)}L${f(x1)} ${f(yb)}`;
    return closed ? d + 'Z' : d;
  }
  function multifoilD(x0, x1, ys, head, yb, closed = true) {
    const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2, n = 9;
    const pt = i => { const a = Math.PI * (1 - i / n); return [cx + rx * Math.cos(a), ys - head * Math.sin(a)]; };
    let d = `M${f(x0)} ${f(yb)}L${f(x0)} ${f(ys)}`;
    for (let i = 1; i <= n; i++) { const [x, y] = pt(i), [px, py] = pt(i - 1), r = Math.hypot(x - px, y - py) * .56; d += `A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y)}`; }
    d += `L${f(x1)} ${f(yb)}`;
    return closed ? d + 'Z' : d;
  }
  function domeD(x0, x1, ys, head, yb, closed = true) {
    const rx = (x1 - x0) / 2;
    const d = `M${f(x0)} ${f(yb)}L${f(x0)} ${f(ys)}A${f(rx)} ${f(head)} 0 0 1 ${f(x1)} ${f(ys)}L${f(x1)} ${f(yb)}`;
    return closed ? d + 'Z' : d;
  }
  function ovalD(x0, x1, ys, head, yb) {
    const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2, top = ys - head, ry = (yb - top) / 2, cy = top + ry;
    return `M${f(cx)} ${f(top)}A${f(rx)} ${f(ry)} 0 1 1 ${f(cx)} ${f(cy + ry)}A${f(rx)} ${f(ry)} 0 1 1 ${f(cx)} ${f(top)}Z`;
  }
  const frames = { cusped: archD, ogee: ogeeD, multifoil: multifoilD, dome: domeD, oval: ovalD };

  return { mandala, navagraha, garba, haldi, mehndi, agni, diya, compass, archD, frames, rot, shapes };
})();
