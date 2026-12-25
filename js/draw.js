/* 그리기 전용. 게임 규칙은 game.js에 있다. */
const Draw = (() => {
  const FONT = '"ONE Mobile POP","Malgun Gothic",sans-serif';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const mix = (a, b, t) => {
    const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
    return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join()})`;
  };

  /* ── 배경: 새벽에서 한낮으로 ── */
  const DAWN = { top: '#4a7f9a', mid: '#f0b48c', low: '#fbe3b4', far: '#c79a94', near: '#4c6470', cloud: '#fff0d8' };
  const DAY  = { top: '#3b9fd0', mid: '#a6dcec', low: '#eaf6e6', far: '#9dc4d2', near: '#3f7a80', cloud: '#ffffff' };
  const GOLD = { top: '#5fa6bd', mid: '#f3dca0', low: '#fcebc2', far: '#e3b26c', near: '#a64a2c', cloud: '#000000' };
  const DUSK = { top: '#50487c', mid: '#ee8b62', low: '#ffd392', far: '#c0687a', near: '#642a40', cloud: '#000000' };
  const FROST = { top: '#5a9fce', mid: '#bfe2ef', low: '#f3fafd', far: '#b3d2e4', near: '#5d8fb3', cloud: '#ffffff' };
  const EVE = { top: '#243f78', mid: '#6d8fc6', low: '#e3c9dc', far: '#8ba6d0', near: '#3a5b89', cloud: '#ffffff' };
  const REEF = { top: '#5fd0d8', mid: '#2b9dbf', low: '#1a6f9c', far: '#3ba9c0', near: '#1b6388', cloud: '#ffffff' };
  const DEEP = { top: '#3b8fc4', mid: '#23609f', low: '#173f78', far: '#3173a8', near: '#163c6c', cloud: '#ffffff' };
  const LUNA = { top: '#0a1033', mid: '#27336f', low: '#6e6aa6', far: '#6d6ba0', near: '#3c3a68', cloud: '#ffffff' };
  const DARK = { top: '#070a22', mid: '#1b2050', low: '#5b4f8c', far: '#5a5590', near: '#2f2c58', cloud: '#ffffff' };
  let theme = 'rock';
  const setTheme = t => { theme = t; };
  const zig = (x, p) => Math.abs((((x / p) % 1) + 1) % 1 * 2 - 1);
  function ridge(x, s) {
    if (theme === 'sea') return Math.pow(Math.abs(Math.sin(x * .0034 + s)), .6) * 92 + Math.abs(Math.sin(x * .011 + s * 2)) * 38 + 10;
    if (theme === 'moon') return Math.abs(Math.sin(x * .0019 + s)) * 58 + Math.abs(Math.sin(x * .0052 + s * 2)) * 26 - Math.pow(Math.max(0, Math.sin(x * .009 + s * 3)), 6) * 24 + 26;
    if (theme === 'ice') return zig(x + s * 370, 430) * 118 + zig(x + s * 910, 187) * 58 + zig(x + s * 130, 71) * 17 + 14;
    if (theme === 'maple') return Math.abs(Math.sin(x * .0016 + s)) * 105 + Math.sin(x * .005 + s * 2) * 26 + 40 + Math.abs(Math.sin(x * .052 + s)) * 13 + Math.abs(Math.sin(x * .031 + s * 3)) * 9;
    return Math.abs(Math.sin(x * .0021 + s)) * 120 + Math.abs(Math.sin(x * .0063 + s * 2.3)) * 55
         + Math.abs(Math.sin(x * .017 + s * 5.1)) * 20 + Math.sin(x * .043 + s) * 5;
  }
  function sky(c, W, H, cam, prog, t) {
    const mp = theme === 'maple', ic = theme === 'ice', [A, B] = { maple: [GOLD, DUSK], ice: [FROST, EVE], sea: [REEF, DEEP], moon: [LUNA, DARK], rock: [DAWN, DAY] }[theme], k = n => mix(A[n], B[n], prog);
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, k('top')); g.addColorStop(.55, k('mid')); g.addColorStop(1, k('low'));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const sx = W * .78, sy = mp || ic ? lerp(H * .2, H * .5, prog) : lerp(H * .52, H * .2, prog);
    if (theme === 'moon') space(c, W, H, prog, t);
    if (theme === 'sea') shafts(c, W, H, prog, t);
    if (theme !== 'moon' && theme !== 'sea') {
    const sg = c.createRadialGradient(sx, sy, 20, sx, sy, 330);
    sg.addColorStop(0, 'rgba(255,246,210,.95)'); sg.addColorStop(.17, 'rgba(255,240,190,.5)'); sg.addColorStop(1, 'rgba(255,240,190,0)');
    c.fillStyle = sg; c.fillRect(0, 0, W, H);
    }
    for (let i = 0; i < 4; i++) {
      const p = .03 + i * .035, base = H * (.70 + i * .085) - cam.y * p * .5;
      c.fillStyle = mix2(k('far'), k('near'), i / 3);
      c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, base - ridge(x + cam.x * p + i * 900, i * 1.7 + .6) * (1.35 - i * .16));
      c.lineTo(W, H); c.fill();
      if (ic) {   // 봉우리마다 쌓인 눈
        const f = 1.35 - i * .16, r = x => ridge(x + cam.x * p + i * 900, i * 1.7 + .6) * f, line = 74 + i * 8; c.fillStyle = `rgba(255,255,255,${.85 - prog * .3})`; c.beginPath();
        for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, base - r(x));
        for (let x = Math.ceil(W / 8) * 8; x >= 0; x -= 8) { const q = r(x); c.lineTo(x, base - q + Math.max(0, q - line) * (.62 + .1 * Math.sin((x + cam.x * p) * .055 + i) + .07 * Math.sin((x + cam.x * p) * .13))); }
        c.fill();
      }
    }
    if (theme === 'sea') { seabed(c, W, H, cam, prog, .2, 118, t, true, 0); seaLife(c, W, H, t); }
    else if (theme === 'moon') moonGround(c, W, H, cam, prog, .2, 116, true, 0);
    else if (ic) { drift(c, W, H, cam, prog, .2, 132, true); snowfall(c, W, H, t); }
    else if (mp) { canopy(c, W, H, cam, t, prog, .2, 128, .3); fallingLeaves(c, W, H, t); }
    else clouds(c, W, H, cam, t, k('cloud'), .55, .2, 118);
  }
  function mix2(a, b, t) {
    const p = s => s.match(/\d+/g).map(Number), A = p(a), B = p(b);
    return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join()})`;
  }
  function clouds(c, W, H, cam, t, col, alpha, par, h) {
    c.save(); c.globalAlpha = alpha; c.fillStyle = col; c.beginPath();
    const step = 92, off = cam.x * par + t * 9, first = Math.floor(off / step) - 1;
    for (let i = first; i < first + W / step + 4; i++) {
      const x = i * step - off, r = 58 + rnd(i + par * 100) * 46;
      const y = H - h + 62 + rnd(i * 3 + 1) * 26 + Math.sin(t * .6 + i) * 4;
      c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU);
    }
    c.rect(0, H - h + 74, W, h); c.fill(); c.restore();
  }
  function space(c, W, H, prog, t) {
    c.save(); c.fillStyle = '#fff'; for (let i = 0; i < 110; i++) { c.globalAlpha = .3 + .6 * Math.abs(Math.sin(t * .6 + i * 2)); c.beginPath(); c.arc(rnd(i + 200) * W, rnd(i + 400) * H * .75, .7 + rnd(i) * 1.6, 0, TAU); c.fill(); } c.restore();
    earth(c, W * .8, H * .3, 74, t);
  }
  function earth(c, x, y, r, t) { // 멀리 보이는 우리 별
    c.save(); c.translate(x, y); c.scale(r / 100, r / 100);
    const h = c.createRadialGradient(0, 0, 92, 0, 0, 150); h.addColorStop(0, 'rgba(130,210,255,.6)'); h.addColorStop(1, 'rgba(130,210,255,0)'); c.fillStyle = h; c.fillRect(-150, -150, 300, 300);
    c.beginPath(); c.arc(0, 0, 100, 0, TAU); c.fillStyle = '#2f86d6'; c.fill(); c.clip();
    c.fillStyle = '#5dbb63'; for (const [a, b, m, n, q] of [[-46, -34, 44, 26, .4], [-22, 26, 24, 40, -.3], [48, -12, 34, 46, .2], [66, 52, 26, 16, 0], [6, -76, 36, 13, 0]]) { c.beginPath(); c.ellipse(a, b, m, n, q, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineCap = 'round'; c.lineWidth = 11; for (const [a, b, l] of [[-70, -4, 66], [4, 12, 62], [-34, 62, 74], [20, -48, 48]]) { const d = Math.sin(t * .2 + a) * 9; c.beginPath(); c.moveTo(a + d, b); c.quadraticCurveTo(a + l / 2 + d, b - 9, a + l + d, b); c.stroke(); }
    const s = c.createRadialGradient(-34, -38, 40, 0, 0, 122); s.addColorStop(0, 'rgba(10,20,60,0)'); s.addColorStop(1, 'rgba(10,20,60,.55)'); c.fillStyle = s; c.fillRect(-100, -100, 200, 200); c.restore();
  }
  function shafts(c, W, H, prog, t) { // 물 위에서 내려오는 햇살
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const x = W * (i / 6) + Math.sin(t * .25 + i * 2) * 40, w = 34 + rnd(i) * 60, g = c.createLinearGradient(0, 0, 0, H * .85); g.addColorStop(0, `rgba(215,255,240,${(.27 - prog * .14) * (.6 + .4 * Math.sin(t * .5 + i))})`); g.addColorStop(1, 'rgba(215,255,240,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - w * .4, 0); c.lineTo(x + w * .4, 0); c.lineTo(x + w * 1.5 - 130, H * .85); c.lineTo(x - w * 1.5 - 130, H * .85); c.fill(); }
    c.restore();
  }
  function fish(c, x, y, s, col, dir, t) { c.save(); c.translate(x, y); c.scale(s * dir, s); c.fillStyle = col; const w = Math.sin(t * 9 + x) * 3; c.beginPath(); c.ellipse(0, 0, 13, 7, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-10, 0); c.lineTo(-20, -7 + w); c.lineTo(-20, 7 + w); c.fill(); c.fillStyle = '#12304f'; c.beginPath(); c.arc(7, -1.5, 1.7, 0, TAU); c.fill(); c.restore(); }
  function seaLife(c, W, H, t) {
    for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const d = k % 2 ? -1 : 1, x = ((d * t * (17 + k * 6) + k * 520 + rnd(i + k * 9) * 170) % (W + 340) + W + 340) % (W + 340) - 170, y = H * (.2 + k * .15) + rnd(i + k * 20) * 62 + Math.sin(t + i) * 5; c.globalAlpha = .6; fish(c, x, y, .75, ['#ffd27a', '#ff9f8a', '#d8f6ff'][k], d, t); }
    c.globalAlpha = 1; c.strokeStyle = 'rgba(235,255,255,.75)'; c.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const r = 2.5 + rnd(i + 3) * 6, y = H - (rnd(i) * H + t * (24 + rnd(i + 6) * 34)) % (H + 30), x = rnd(i + 40) * W + Math.sin(t * 1.4 + i) * 9; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  }
  /* 바다 밑: 모래와 산호, 흔들리는 물풀 */
  function seabed(c, W, H, cam, prog, par, h, t, back, nt) {
    const off = cam.x * par, y = x => H - h + 36 + Math.sin((x + off) * .006 + par * 7) * 15, dim = q => mix2(q.startsWith('rgb') ? q : mix(q, q, 0), 'rgb(12,44,84)', clamp((back ? .42 : .06) + prog * .22 + nt * .45, 0, .85));
    c.lineCap = 'round';
    for (let i = Math.floor(off / 86) - 1; i < (off + W) / 86 + 1; i++) {
      const x = i * 86 - off + rnd(i + par) * 40, b = y(x) + 12, k = (.75 + rnd(i + 8) * .6) * (back ? .85 : 1), z = Math.floor(rnd(i * 1.3 + par * 5) * 4);
      if (z === 0) { c.strokeStyle = dim('#2fae7c'); c.lineWidth = 8 * k; for (let q = -1; q < 2; q++) { c.beginPath(); c.moveTo(x + q * 13, b); for (let u = 1; u < 6; u++) c.lineTo(x + q * 13 + Math.sin(t * 1.5 + u * .8 + i + q) * u * 2.6, b - u * 15 * k); c.stroke(); } }
      else if (z === 1) { c.strokeStyle = dim(['#ff7f6e', '#f7a24b', '#e873a8'][i % 3 < 0 ? 0 : i % 3]); c.lineWidth = 10 * k; const br = (X, Y, a, l, n) => { const x2 = X + Math.cos(a) * l, y2 = Y + Math.sin(a) * l; c.beginPath(); c.moveTo(X, Y); c.lineTo(x2, y2); c.stroke(); if (n) { br(x2, y2, a - .5, l * .72, n - 1); br(x2, y2, a + .5, l * .72, n - 1); } }; br(x, b, -1.57, 30 * k, 2); }
      else if (z === 2) { c.fillStyle = dim('#9b7bd6'); for (let q = 0; q < 5; q++) { c.beginPath(); c.ellipse(x - 26 + q * 13, b - 14 * k, 9, 26 * k, (q - 2) * .22, 0, TAU); c.fill(); } }
    }
    const g = c.createLinearGradient(0, H - h, 0, H); g.addColorStop(0, dim(back ? '#8fd3c4' : '#f3dfae')); g.addColorStop(1, dim(back ? '#4f9da0' : '#cfa96f')); c.fillStyle = g; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, y(x)); c.lineTo(W, H); c.fill();
  }
  function moonGround(c, W, H, cam, prog, par, h, back) {
    const off = cam.x * par, y = x => H - h + 34 + Math.sin((x + off) * .005 + par * 7) * 13 + Math.sin((x + off) * .017) * 4, g = c.createLinearGradient(0, H - h, 0, H);
    g.addColorStop(0, back ? '#8b86b2' : '#e6e0ee'); g.addColorStop(1, back ? '#5b5686' : '#9d96ba'); c.fillStyle = g; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, y(x)); c.lineTo(W, H); c.fill();
    for (let i = Math.floor(off / 150) - 1; i < (off + W) / 150 + 1; i++) { const x = i * 150 - off + rnd(i + par) * 80, r = 20 + rnd(i + 4) * 26, b = y(x) + 20 + rnd(i + 7) * 12; c.fillStyle = 'rgba(50,44,92,.3)'; c.beginPath(); c.ellipse(x, b, r, r * .3, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, b + 1, r, r * .3, 0, .2, Math.PI - .2); c.stroke(); }
  }
  /* 구름 대신 쌓인 눈밭. pines = 눈 덮인 전나무 */
  function drift(c, W, H, cam, prog, par, h, pines, nt = 0) {
    const y = x => H - h + 34 + Math.sin((x + cam.x * par) * .0052 + par * 9) * 17 + Math.sin((x + cam.x * par) * .013) * 7;
    if (pines) { const off = cam.x * par; for (let i = Math.floor(off / 118) - 1; i < (off + W) / 118 + 1; i++) { if (rnd(i + 3) < .32) continue; const x = i * 118 - off + rnd(i) * 60, k = .7 + rnd(i + 8) * .55, b = y(x) + 8; for (let q = 0; q < 3; q++) { const w = (34 - q * 8) * k, top = b - (40 + q * 27) * k; c.fillStyle = mix('#3f7d86', '#2b4a74', prog); c.beginPath(); c.moveTo(x - w, top + 34 * k); c.lineTo(x, top - 6 * k); c.lineTo(x + w, top + 34 * k); c.fill(); c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.moveTo(x - w * .55, top + 15 * k); c.lineTo(x, top - 7 * k); c.lineTo(x + w * .55, top + 15 * k); c.lineTo(x + w * .2, top + 10 * k); c.lineTo(x, top + 17 * k); c.lineTo(x - w * .25, top + 9 * k); c.fill(); } } }
    const g = c.createLinearGradient(0, H - h, 0, H), A = pines ? '#d8e9f3' : '#ffffff', B = pines ? '#a4bfdb' : '#cfe2ef';
    g.addColorStop(0, mix2(mix(A, B, prog * .7), 'rgb(58,92,140)', nt)); g.addColorStop(1, mix2(mix('#b9d5e6', '#8fabd0', prog), 'rgb(34,60,104)', nt)); c.fillStyle = g;
    c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, y(x)); c.lineTo(W, H); c.fill();
  }
  function snowfall(c, W, H, t) { c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { const y = (rnd(i) * H + t * (26 + rnd(i + 5) * 26)) % (H + 20) - 10, x = ((rnd(i + 30) * W - t * 11 + Math.sin(t * .7 + i) * 24) % W + W) % W; c.globalAlpha = .5 + rnd(i + 2) * .45; c.beginPath(); c.arc(x, y, 1.6 + rnd(i + 9) * 2.6, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  /* 구름 대신 단풍 든 나무 꼭대기들 */
  const CROWN = ['#d8492a', '#e8792c', '#efab36', '#c23a2c', '#e0602a'];
  function canopy(c, W, H, cam, t, prog, par, h, shade) {
    const step = 104, off = cam.x * par, first = Math.floor(off / step) - 1;
    c.save(); c.fillStyle = mix(CROWN[3], '#4a1f36', shade + prog * .3); c.fillRect(0, H - h + 66, W, h);
    for (let i = first; i < first + W / step + 4; i++) {
      const x = i * step - off + Math.sin(t * .8 + i) * 2.5, y = H - h + 46 + rnd(i * 3 + 1 + par) * 26, r = 48 + rnd(i + par * 100) * 22;
      const col = CROWN[Math.floor(rnd(i * 1.7 + par * 9) * 5)];
      c.fillStyle = mix(col, '#4a1f36', shade + prog * .25);
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.arc(x - r * .8, y + r * .5, r * .75, 0, TAU); c.arc(x + r * .8, y + r * .45, r * .78, 0, TAU); c.fill();
      c.fillStyle = `rgba(255,226,140,${.2 - shade * .4})`; c.beginPath(); c.arc(x - r * .22, y - r * .3, r * .46, 0, TAU); c.fill();
    }
    c.restore();
  }
  const LEAF = [[0, -1], [.18, -.55], [.45, -.72], [.4, -.35], [.98, -.38], [.74, -.06], [.86, .16], [.3, .3], [.32, .52], [.05, .42], [.04, .95], [-.04, .95], [-.05, .42], [-.32, .52], [-.3, .3], [-.86, .16], [-.74, -.06], [-.98, -.38], [-.4, -.35], [-.45, -.72], [-.18, -.55]];
  /* 낙엽은 수백 장을 그리므로 색마다 한 번만 그려 두고 찍어 쓴다 */
  const stamps = new Map();
  function leaf(c, x, y, r, rot, col) {
    const Z = r > 26 ? 128 : 48, key = col + Z; let m = stamps.get(key);
    if (!m) {
      if (stamps.size > 300) stamps.clear();
      m = document.createElement('canvas'); m.width = m.height = Z; const k = m.getContext('2d');
      k.scale(Z / 128, Z / 128); k.translate(64, 64); k.fillStyle = col; k.beginPath(); for (const p of LEAF) k.lineTo(p[0] * 62, p[1] * 62); k.closePath(); k.fill(); stamps.set(key, m);
    }
    const R = r * 64 / 62; c.translate(x, y); c.rotate(rot); c.drawImage(m, -R, -R, R * 2, R * 2); c.rotate(-rot); c.translate(-x, -y);
  }
  function fallingLeaves(c, W, H, t) {
    for (let i = 0; i < 12; i++) { const y = (rnd(i) * H + t * (22 + rnd(i + 5) * 16)) % (H + 40) - 20, x = ((rnd(i + 30) * W - t * 14 + Math.sin(t * .8 + i) * 34) % W + W) % W; leaf(c, x, y, 7 + rnd(i + 9) * 6, Math.sin(t * .9 + i) * .9 + i, CROWN[i % 5]); }
  }
  function frontClouds(c, W, H, cam, prog, t, nt, th = theme) { if (th === 'maple') canopy(c, W, H, cam, t, prog, .45, 66, nt * .4); else if (th === 'sea') seabed(c, W, H, cam, prog, .45, 78, t, false, nt); else if (th === 'moon') moonGround(c, W, H, cam, prog, .45, 78, false); else if (th === 'ice') drift(c, W, H, cam, prog, .45, 84, false, nt); else clouds(c, W, H, cam, t * 1.6, mix2(mix(DAWN.cloud, DAY.cloud, prog), 'rgb(96,116,164)', nt), .9, .45, 62); }

  /* ── 이벤트: 밤하늘·북두칠성·구름고래 ── */
  function night(c, W, H, n, t) {
    const g = c.createLinearGradient(0, 0, 0, H);
    const N = theme === 'sea' ? ['#04142f', '#072f52', '#0c5268'] : theme === 'ice' ? ['#06153a', '#0f3262', '#2b6488'] : theme === 'maple' ? ['#221d4e', '#5b3273', '#b4546e'] : ['#0f1c47', '#2c3f7c', '#6a6fa6'];
    g.addColorStop(0, N[0]); g.addColorStop(.6, N[1]); g.addColorStop(1, N[2]);
    c.save(); c.globalAlpha = n * .9; c.fillStyle = g; c.fillRect(0, 0, W, H); if (theme === 'sea') { c.restore(); return; } c.fillStyle = '#fff';
    for (let i = 0; i < 90; i++) { c.globalAlpha = n * (.25 + .4 * Math.abs(Math.sin(t * .7 + i * 2))); const r = .8 + rnd(i) * 1.5; c.beginPath(); c.arc(rnd(i + 200) * W, rnd(i + 400) * H * .66, r, 0, TAU); c.fill(); }
    c.restore();
  }
  function starPath(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .62 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }
  const DIPPER = [[-250, -8], [-168, -34], [-98, -18], [-22, 6], [6, 74], [118, 82], [140, 6]];
  function dipperSlot(i, W, H) { return { x: W / 2 + DIPPER[i][0] - 110, y: H * .25 + DIPPER[i][1] }; }
  function dipper(c, W, H, lit, a, full, t) { // lit[i] = 0~1 켜진 정도
    c.save(); c.globalAlpha = a; c.lineCap = 'round';
    const line = (p, q) => { const A = dipperSlot(p, W, H), B = dipperSlot(q, W, H), on = lit[p] > .9 && lit[q] > .9; c.strokeStyle = on ? 'rgba(255,226,140,.9)' : 'rgba(255,255,255,.2)'; c.lineWidth = on ? 4 : 2; c.setLineDash(on ? [] : [5, 9]); c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke(); };
    for (let i = 0; i < 6; i++) line(i, i + 1); line(6, 3); c.setLineDash([]);
    lit.forEach((l, i) => {
      const p = dipperSlot(i, W, H); c.save(); c.translate(p.x, p.y);
      if (l > .9) { const R = 34 + (full ? Math.sin(t * 5 - i * .7) * 8 : 0), g = c.createRadialGradient(0, 0, 2, 0, 0, R); g.addColorStop(0, 'rgba(255,232,150,.85)'); g.addColorStop(1, 'rgba(255,232,150,0)'); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.fillStyle = '#ffe07a'; starPath(c, 17); c.fill(); }
      else { c.fillStyle = 'rgba(255,255,255,.32)'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); }
      c.restore();
    });
    c.restore();
  }
  /* 글자 별: 벽돌처럼 아래에서부터 빛이 찬다. left = 남은 시간 1~0 */
  function wordStar(c, s, t, left) {
    const f = s.cells[0].f, R = 88;
    c.save(); c.translate(s.x, s.y); c.scale(s.k, s.k); c.globalAlpha *= s.a; c.lineJoin = 'round';
    const g = c.createRadialGradient(0, 0, 30, 0, 0, 150); g.addColorStop(0, `rgba(255,232,150,${.25 + f * .5})`); g.addColorStop(1, 'rgba(255,232,150,0)');
    c.fillStyle = g; c.fillRect(-150, -150, 300, 300);
    c.rotate(Math.sin(t * 1.4) * .05);
    starPath(c, R); c.lineWidth = 16; c.strokeStyle = '#fff8e6'; c.stroke(); c.fillStyle = '#c9d3ee'; c.fill();
    c.save(); c.clip(); c.fillStyle = '#ffd44f'; c.fillRect(-R, lerp(R, -R - 4, f), R * 2, R * 2 + 8); c.restore();
    if (left < 1) { c.strokeStyle = '#e8602c'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 4, 106, -Math.PI / 2, -Math.PI / 2 + TAU * left); c.stroke(); }
    c.font = `80px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#17333f'; c.fillText(s.word, 0, 7);
    c.restore();
  }
  /* 등에 바위섬을 얹은 고래. (0,0)=벽돌 왼쪽 위, w=벽돌 너비 */
  function whale(c, w, t, nt, happy) {
    c.save(); c.translate(w / 2, 0); c.lineCap = 'round'; c.lineJoin = 'round';
    const tail = Math.sin(t * 1.5) * 14, body = c.createLinearGradient(0, 50, 0, 380);
    body.addColorStop(0, mix2('rgb(86,146,184)', 'rgb(92,126,196)', nt)); body.addColorStop(1, mix2('rgb(43,92,128)', 'rgb(42,62,126)', nt));
    c.fillStyle = body;
    // 꼬리
    c.beginPath(); c.moveTo(-250, 130); c.quadraticCurveTo(-350, 130, -420, 62 + tail);
    c.bezierCurveTo(-470, 40 + tail, -520, 30 + tail, -540, -16 + tail * 1.4); c.bezierCurveTo(-480, -22 + tail, -430, -8 + tail, -406, 26 + tail);
    c.bezierCurveTo(-400, -16 + tail, -380, -50 + tail, -330, -66 + tail * 1.4); c.bezierCurveTo(-322, -10 + tail, -340, 30 + tail, -366, 56 + tail);
    c.quadraticCurveTo(-310, 84, -240, 66); c.lineTo(-200, 250); c.closePath(); c.fill();
    // 몸
    c.beginPath(); c.moveTo(-290, 110); c.bezierCurveTo(-200, 40, 60, 36, 240, 52); c.bezierCurveTo(400, 68, 452, 150, 440, 226);
    c.bezierCurveTo(420, 340, 220, 380, 20, 366); c.bezierCurveTo(-140, 352, -240, 250, -290, 110); c.fill();
    // 배와 주름
    c.save(); c.clip(); c.fillStyle = mix2('rgb(240,240,226)', 'rgb(186,196,232)', nt);
    c.beginPath(); c.moveTo(460, 206); c.bezierCurveTo(300, 246, 120, 268, -120, 330); c.lineTo(-100, 420); c.lineTo(460, 420); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(40,70,110,.22)'; c.lineWidth = 4;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(420 - i * 22, 262 + i * 22); c.quadraticCurveTo(200, 288 + i * 20, 20, 322 + i * 16); c.stroke(); }
    c.restore();
    // 별 주근깨
    for (let i = 0; i < 9; i++) { c.save(); c.translate(-200 + i * 48 + rnd(i + 3) * 24, 160 + rnd(i + 9) * 60); c.globalAlpha = .35 + nt * (.35 + .3 * Math.sin(t * 2 + i)); c.fillStyle = '#ffe9a8'; starPath(c, 5 + rnd(i) * 5); c.fill(); c.restore(); }
    // 눈과 입
    c.fillStyle = '#16233f'; c.strokeStyle = '#16233f';
    if (happy) { c.lineWidth = 7; c.beginPath(); c.arc(330, 152, 14, Math.PI, 0); c.stroke(); }
    else { c.beginPath(); c.ellipse(330, 146, 11, (t % 5.1) < .14 ? 2 : 14, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(334, 140, 4, 0, TAU); c.fill(); }
    c.lineWidth = 6; c.beginPath(); c.moveTo(441, 190); c.quadraticCurveTo(372, 224, 318, 188); c.stroke();
    c.fillStyle = 'rgba(240,130,110,.4)'; c.beginPath(); c.ellipse(292, 174, 20, 12, 0, 0, TAU); c.fill();
    // 지느러미
    c.fillStyle = body; c.save(); c.translate(120, 280); c.rotate(.25 + Math.sin(t * 1.5 + 1) * .16); c.beginPath(); c.moveTo(34, -12); c.bezierCurveTo(10, 60, -60, 120, -140, 128); c.bezierCurveTo(-130, 60, -90, 0, -40, -22); c.closePath(); c.fill(); c.strokeStyle = 'rgba(20,40,80,.25)'; c.lineWidth = 4; c.stroke(); c.restore();
    c.restore();
  }

  /* ── 벽돌 ── */
  const BH = 132, CW = 124;
  function stonePath(c, w, h, s) {
    const j = n => (rnd(s + n) - .5) * 9;
    c.beginPath(); c.moveTo(10, 0);
    c.lineTo(w * .4, j(1) * .3); c.lineTo(w - 9, 0); c.lineTo(w + j(2) * .4, 13);
    c.lineTo(w + j(3) * .5, h * .55); c.lineTo(w - 3, h - 14); c.lineTo(w - 16, h + j(4) * .5);
    c.lineTo(w * .55, h + j(5) * .6); c.lineTo(15, h); c.lineTo(0, h - 15); c.lineTo(j(6) * .5, h * .45); c.lineTo(0, 12); c.closePath();
  }
  function stoneFace(c, w, h, s) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#a19b8d'); g.addColorStop(1, '#67645f');
    c.fillStyle = g; c.fillRect(-6, -6, w + 12, h + 12);
    for (let i = 0; i < w / 5; i++) {
      c.fillStyle = i % 3 ? 'rgba(40,38,40,.16)' : 'rgba(255,248,230,.2)';
      const r = 1.5 + rnd(s + i) * 3.4;
      c.fillRect(rnd(s + i * 2.1) * w, rnd(s + i * 3.7) * h, r * 1.5, r);
    }
    c.fillStyle = 'rgba(255,250,235,.3)'; c.fillRect(0, 0, w, 7);
    c.fillStyle = 'rgba(20,20,30,.2)'; c.fillRect(0, h - 11, w, 14);
  }
  function woodFace(c, w, h, s) { // 통나무
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c58a50'); g.addColorStop(.5, '#a56a38'); g.addColorStop(1, '#6f4023');
    c.fillStyle = g; c.fillRect(-8, -8, w + 16, h + 16); c.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const y = 10 + i * 14 + rnd(s + i) * 5; c.strokeStyle = i % 2 ? 'rgba(60,30,12,.28)' : 'rgba(255,224,170,.2)'; c.lineWidth = 2 + rnd(s + i * 3) * 2; c.beginPath(); c.moveTo(-8, y); c.bezierCurveTo(w * .3, y + rnd(s + i) * 14 - 7, w * .6, y - rnd(s + i * 5) * 14 + 7, w + 8, y); c.stroke(); }
    for (let i = 0; i < 2; i++) { const x = w * (.12 + rnd(s + i * 8) * .76), y = h * (i ? .8 : .22); c.strokeStyle = 'rgba(60,30,12,.45)'; c.lineWidth = 2.5; for (const r of [4, 9]) { c.beginPath(); c.ellipse(x, y, r * 1.6, r, 0, 0, TAU); c.stroke(); } }
    c.fillStyle = 'rgba(40,18,10,.22)'; c.fillRect(0, h - 12, w, 14);
  }
  let rug = null;
  function leafFace(c, w, h, s) {
    if (!rug || rug.w !== w) { const m = document.createElement('canvas'); m.width = (w + 16) * 2; m.height = (h + 16) * 2; const k = m.getContext('2d'); k.scale(2, 2); k.translate(8, 8); rugFace(k, w, h, s); rug = { m, w }; }
    c.drawImage(rug.m, -8, -8, w + 16, h + 16);
  }
  function rugFace(c, w, h, s) { // 낙엽 양탄자
    c.fillStyle = '#a83a24'; c.fillRect(-8, -8, w + 16, h + 16);
    for (let i = 0; i < w / 7; i++) leaf(c, rnd(s + i) * w, rnd(s + i * 2.3) * h, 17 + rnd(i) * 11, rnd(i + s) * 6, ['#c4472a', '#b63d26', '#cf5f2a', '#bd5226'][i % 4]);
  }
  function iceFace(c, w, h, s) { // 푸른 얼음 바위
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6ea6c8'); g.addColorStop(1, '#34628a'); c.fillStyle = g; c.fillRect(-8, -8, w + 16, h + 16);
    for (let i = 0; i < w / 26; i++) { const x = rnd(s + i) * w, y = rnd(s + i * 3) * h, r = 16 + rnd(i + s * 2) * 30; c.fillStyle = i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(16,48,84,.13)'; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y + r * .3); c.lineTo(x - r * .5, y + r * .7); c.fill(); }
    c.fillStyle = 'rgba(12,38,70,.22)'; c.fillRect(0, h - 11, w, 14);
  }
  function coralFace(c, w, h, s) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dd7f72'); g.addColorStop(1, '#93405a'); c.fillStyle = g; c.fillRect(-8, -8, w + 16, h + 16);
    for (let i = 0; i < w / 9; i++) { const x = rnd(s + i) * w, y = rnd(s + i * 2.7) * h, r = 3 + rnd(i + s) * 7; c.fillStyle = i % 2 ? 'rgba(255,214,190,.22)' : 'rgba(90,20,50,.18)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(60,14,44,.22)'; c.fillRect(0, h - 11, w, 14);
  }
  function moonFace(c, w, h, s) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8f88b4'); g.addColorStop(1, '#514a80'); c.fillStyle = g; c.fillRect(-8, -8, w + 16, h + 16);
    for (let i = 0; i < w / 46; i++) { const x = rnd(s + i) * w, y = rnd(s + i * 2.7) * h, r = 9 + rnd(i + s) * 17; c.fillStyle = 'rgba(38,30,78,.24)'; c.beginPath(); c.ellipse(x, y, r, r * .72, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y + 1.5, r, r * .72, 0, .3, Math.PI - .3); c.stroke(); }
    c.fillStyle = 'rgba(20,14,54,.25)'; c.fillRect(0, h - 11, w, 14);
  }
  const FACE = { coral: [coralFace, '#7c3350', '#2fb08e', '#86e6bd'], moon: [moonFace, '#443c72', '#efe3a6', '#fffbe2'], sled: [woodFace, '#6d4022', '#f2f9fd', '#ffffff'], ice: [iceFace, '#2c567b', '#f2f9fd', '#ffffff'], stone: [stoneFace, '#5b5852', '#71a446', '#9bc75f'], wood: [woodFace, '#6d4022', '#d48a2a', '#f2bd4a'], leaf: [leafFace, '#8c2f1e', '#e8a433', '#f7cf62'] };
  const faceOf = b => FACE[b.face || { maple: 'wood', ice: 'ice', sea: 'coral', moon: 'moon', rock: 'stone' }[theme]];
  function moss(c, w, s, F) {
    c.fillStyle = F[2]; c.beginPath(); c.moveTo(3, 5);
    c.quadraticCurveTo(6, -7, 20, -7); c.lineTo(w - 20, -7); c.quadraticCurveTo(w - 5, -7, w - 3, 5);
    const n = Math.round(w / 24);
    for (let i = n; i >= 0; i--) { const x = 3 + (w - 6) * i / n; c.quadraticCurveTo(x + 11, 9 + rnd(s + i * 9) * 14, x, 5); }
    c.fill();
    c.fillStyle = F[3]; c.fillRect(16, -7, w - 32, 3.5);
  }
  function crackLines(w, h, s) {
    const out = [];
    for (let i = 0; i < 13; i++) {
      const side = i % 4, a = rnd(s + i * 5.3);
      let x = side === 1 ? w : side === 3 ? 0 : a * w, y = side === 0 ? 0 : side === 2 ? h : a * h;
      let ang = side === 0 ? 1.57 : side === 1 ? 3.14 : side === 2 ? -1.57 : 0; ang += (rnd(s + i) - .5) * 1.2;
      const pts = [[x, y]];
      for (let k = 0; k < 5; k++) { ang += (rnd(s + i * 7 + k) - .5) * 1.7; const l = 10 + rnd(s + i + k * 3) * 13; x += Math.cos(ang) * l; y += Math.sin(ang) * l; pts.push([x, y]); }
      out.push({ at: i / 14, pts });
    }
    return out;
  }
  function cracks(c, list, dmg, glass) {
    c.lineJoin = 'round';
    for (const k of list) {
      const p = clamp((dmg - k.at) / .14, 0, 1); if (!p) continue;
      const n = p * (k.pts.length - 1);
      c.beginPath(); c.moveTo(...k.pts[0]);
      for (let i = 1; i <= Math.ceil(n); i++) {
        const f = Math.min(1, n - i + 1), a = k.pts[i - 1], b = k.pts[i];
        c.lineTo(lerp(a[0], b[0], f), lerp(a[1], b[1], f));
      }
      if (glass) { c.strokeStyle = 'rgba(23,51,63,.45)'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.stroke(); }
      else { c.strokeStyle = 'rgba(28,24,26,.8)'; c.lineWidth = 3.4; c.stroke(); }
    }
  }
  /* 글자 칸: 아래에서부터 유리가 돌로 바뀐다 (f = 0~1) */
  function brick(c, b, o = {}) {
    const w = b.w, h = BH, dmg = b.dmg || 0, F = faceOf(b);
    const all = b.cells.length > 0 && b.cells.every(k => k.f > .995);
    c.save();
    stonePath(c, w, h, b.seed); c.save(); c.clip();
    if (!all && b.cells.length) {
      const g = c.createLinearGradient(0, 0, w * .4, h);
      g.addColorStop(0, 'rgba(250,255,255,.86)'); g.addColorStop(.5, 'rgba(206,238,244,.68)'); g.addColorStop(1, 'rgba(232,250,250,.82)');
      c.fillStyle = g; c.fillRect(-6, -6, w + 12, h + 12);
      if (b.melt) { c.fillStyle = 'rgba(70,190,240,.34)'; c.fillRect(-6, -6, w + 12, h + 12); }
      if (dmg > .5) { c.fillStyle = `rgba(240,110,60,${(dmg - .5) * .62})`; c.fillRect(-6, -6, w + 12, h + 12); }
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.beginPath(); c.moveTo(w * .1, 0); c.lineTo(w * .1 + 34, 0); c.lineTo(w * .1 - 26, h); c.lineTo(w * .1 - 60, h); c.fill();
      c.beginPath(); c.moveTo(w * .8, 0); c.lineTo(w * .8 + 14, 0); c.lineTo(w * .8 - 46, h); c.lineTo(w * .8 - 60, h); c.fill();
    }
    // 돌이 된 부분
    const region = () => {
      c.beginPath();
      b.cells.forEach((k, i) => {
        if (k.f < .005) return;
        const l = i ? k.x : -8, r = i === b.cells.length - 1 ? w + 8 : k.x + k.w, y = lerp(h + 4, -8, k.f);
        c.moveTo(l, h + 9); c.lineTo(l, y);
        for (let q = 1; q < 7; q++) c.lineTo(lerp(l, r, q / 7), y + (k.f > .99 ? 0 : (rnd(b.seed + i * 11 + q) - .5) * 17));
        c.lineTo(r, y); c.lineTo(r, h + 9); c.closePath();
      });
    };
    if (all || !b.cells.length) F[0](c, w, h, b.seed);
    else {
      c.save(); region(); c.clip(); F[0](c, w, h, b.seed); c.restore();
      region(); c.strokeStyle = 'rgba(255,214,120,.95)'; c.lineWidth = 3; c.stroke();
    }
    c.restore();
    if (!all && b.cells.length) { stonePath(c, w, h, b.seed); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.95)'; c.stroke(); }
    // 금은 글자 뒤에
    c.save(); stonePath(c, w, h, b.seed); c.clip(); cracks(c, b.cracks, o.foot ?? dmg, !all && b.cells.length); c.restore();
    // 글자
    c.font = `${b.font || 88}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    b.cells.forEach((k, i) => {
      if (k.ch === ' ') {   // 띄어쓰기 자리
        c.fillStyle = k.f > .5 ? '#fff3cf' : 'rgba(23,51,63,.6)'; const q = k.x + 7, u = k.w - 14; c.fillRect(q, h * .72, u, 6); c.fillRect(q, h * .72 - 11, 5, 14); c.fillRect(q + u - 5, h * .72 - 11, 5, 14); return;
      }
      const cx = k.x + k.w / 2, cy = h / 2 + 5, s = 1 + (k.pop || 0) * .22;
      const put = f => { c.save(); c.translate(cx, cy); c.scale(s, s); f(); c.restore(); };
      if (k.f < .995) put(() => { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 11; c.strokeText(k.ch, 0, 0); c.fillStyle = '#17333f'; c.fillText(k.ch, 0, 0); });
      if (k.f > .005) {
        c.save(); region(); if (k.f < .995) c.clip();
        put(() => { c.strokeStyle = F[1]; c.lineWidth = 11; if (k.f < .995) c.strokeText(k.ch, 0, 0); c.fillStyle = 'rgba(30,26,28,.6)'; c.fillText(k.ch, 0, 4); c.fillStyle = '#fff3cf'; c.fillText(k.ch, 0, 0); });
        c.restore();
      }
    });
    if (all || !b.cells.length) moss(c, w, b.seed, F);
    if (b.flash > 0) { stonePath(c, w, h, b.seed); c.fillStyle = `rgba(255,244,200,${b.flash * .8})`; c.fill(); }
    c.restore();
  }
  /* 막혔을 때 다음 글쇠를 알려 주는 말풍선 */
  function hint(c, x, y, j, shift, wob) {
    if (j === ' ') { shift = ' '; }
    c.save(); c.translate(x + wob, y);
    const w = shift ? 176 : 72;
    c.fillStyle = '#e8602c'; c.beginPath(); c.roundRect(-w / 2, -74, w, 62, 13); c.fill();
    c.beginPath(); c.moveTo(-11, -14); c.lineTo(11, -14); c.lineTo(0, 0); c.fill();
    c.fillStyle = '#fff8e6'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${shift ? 27 : 46}px ${FONT}`; c.fillText(j === ' ' ? '스페이스' : shift ? `시프트 + ${shift}` : j, 0, -41); c.restore();
  }
  function pillar(c, w, s) { // 깃발 벽돌을 받치는 단단한 바위 기둥
    const y = BH - 10; c.save(); c.beginPath(); c.moveTo(14, y); c.lineTo(w - 14, y);
    for (let i = 1; i < 9; i++) c.lineTo(w - 14 + i * 6 + rnd(s + i) * 14, y + i * 95);
    for (let i = 8; i > 0; i--) c.lineTo(14 - i * 6 - rnd(s + i * 3) * 14, y + i * 95 - 20);
    c.closePath(); const g = c.createLinearGradient(0, y, w, y);
    const P = theme === 'sea' ? ['#c97a78', '#a3566a', '#6e3353'] : theme === 'moon' ? ['#a59fc6', '#7a7399', '#4e4775'] : theme === 'ice' ? ['#9cc4da', '#6b9cbc', '#41708f'] : theme === 'maple' ? ['#9a6238', '#7a4626', '#552e1e'] : ['#8b8579', '#6d6a66', '#535458'];
    g.addColorStop(0, P[0]); g.addColorStop(.55, P[1]); g.addColorStop(1, P[2]); c.fillStyle = g; c.fill(); c.clip();
    c.strokeStyle = 'rgba(30,28,34,.25)'; c.lineWidth = 5;
    for (let i = 0; i < 5; i++) { const x = w * (.12 + i * .2); c.beginPath(); c.moveTo(x, y + 20 + rnd(s + i) * 80); c.lineTo(x + rnd(s + i * 4) * 26 - 13, y + 800); c.stroke(); }
    c.fillStyle = 'rgba(20,20,30,.22)'; c.fillRect(0, y, w, 16); c.restore();
  }
  function flag(c, x, on, t, big) {
    c.save(); c.translate(x, -4); if (big) c.scale(1.45, 1.45);
    c.strokeStyle = '#5a4030'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -128); c.stroke();
    const a = on ? 1 : .2; c.fillStyle = on ? '#e8602c' : '#e9e2d0'; c.beginPath(); c.moveTo(2, -126);
    for (let i = 1; i <= 8; i++) c.lineTo(2 + i * 8.5, -126 + i * 1.3 + Math.sin(t * 6 - i * .75) * i * .75 * a);
    c.lineTo(48, -103 + Math.sin(t * 6 - 4) * 4 * a);
    for (let i = 8; i >= 0; i--) c.lineTo(2 + i * 8.5, -80 - i * 1.3 + Math.sin(t * 6 - i * .75) * i * .75 * a);
    c.closePath(); c.fill(); c.restore();
  }

  /* ── 아기 산양 '바우' (0,0 = 발밑) ── */
  function goat(c, g, t) {
    c.save(); c.translate(g.x, g.y); if (g.rot) { c.translate(0, -52); c.rotate(g.rot); c.translate(0, 52); }
    c.scale(1.14 * (2 - g.sq), 1.14 * g.sq);
    const air = g.air, fear = g.fear, tr = fear > .3 ? Math.sin(t * 55) * fear * 2 : 0;
    const br = Math.sin(t * 3.2) * 1.2, FUR = '#c9b79c', DARK = '#8f7a64', PALE = '#f6ecd8';
    c.lineCap = 'round'; c.lineJoin = 'round';
    const leg = (x, dir, far) => {
      const kx = x + (air ? dir * 13 : tr * .5), fx = x + (air ? dir * 27 : dir * 1.5 + tr), fy = air ? -9 + g.vy * .008 : -5;
      c.strokeStyle = far ? DARK : FUR; c.lineWidth = 11; c.beginPath(); c.moveTo(x, -40); c.quadraticCurveTo(kx, -24, fx, fy); c.stroke();
      c.strokeStyle = '#33292a'; c.lineWidth = 11.5; c.beginPath(); c.moveTo(fx, fy - 1); c.lineTo(fx + 2, fy); c.stroke();
    };
    leg(-24, -1, true); leg(16, 1, true);
    // 꼬리
    c.fillStyle = PALE; c.beginPath(); c.ellipse(-44, -62 + br + (g.happy ? Math.sin(t * 26) * 5 : 0), 11, 7, -.7, 0, TAU); c.fill();
    // 몸
    c.fillStyle = FUR; c.beginPath(); c.ellipse(-6, -51 + br, 40, 25, -.06, 0, TAU); c.fill();
    c.fillStyle = PALE; c.beginPath(); c.ellipse(-4, -38 + br, 29, 11, 0, 0, TAU); c.fill();
    c.strokeStyle = DARK; c.lineWidth = 6; c.beginPath(); c.moveTo(-38, -66 + br); c.quadraticCurveTo(-10, -81 + br, 16, -72 + br); c.stroke();
    leg(-16, -1, false); leg(24, 1, false);
    // 머리
    c.save(); c.translate(26, -72 + br); c.rotate(g.look);
    c.strokeStyle = FUR; c.lineWidth = 25; c.beginPath(); c.moveTo(-6, 12); c.lineTo(8, -15); c.stroke();
    const flow = air ? 1 : .3; // 목도리
    c.strokeStyle = '#c64a1c'; c.lineWidth = 11;
    for (const q of [0, 1]) { c.beginPath(); c.moveTo(-9, 2 + q * 4); for (let i = 1; i < 7; i++) c.lineTo(-9 - i * (6 + flow * 3), 4 + q * 7 + i * (4 - flow * 4) + Math.sin(t * (6 + flow * 9) - i * .8 + q) * i * (.7 + flow * .5) + clamp(g.vy * .01, -9, 9) * -i * .25); c.stroke(); c.strokeStyle = '#e8602c'; }
    c.lineWidth = 15; c.beginPath(); c.moveTo(-13, -1); c.quadraticCurveTo(2, 12, 15, 5); c.stroke();
    // 뿔
    for (const [dx, col] of [[7, '#5c4d49'], [0, '#3c3032']]) { c.strokeStyle = col; c.lineWidth = 8; c.beginPath(); c.moveTo(4 + dx, -37); c.quadraticCurveTo(2 + dx, -54, -10 + dx, -58); c.stroke(); c.lineWidth = 4.5; c.lineTo(-13 + dx, -57); c.stroke(); }
    c.fillStyle = FUR; c.beginPath(); c.ellipse(13, -24, 22, 20, .1, 0, TAU); c.fill();
    c.fillStyle = PALE; c.beginPath(); c.ellipse(29, -16, 14, 11, .2, 0, TAU); c.fill();
    c.fillStyle = '#33292a'; c.beginPath(); c.ellipse(40, -21, 4.5, 3.6, .3, 0, TAU); c.fill();
    c.strokeStyle = '#33292a'; c.lineWidth = 2.4; c.beginPath();
    if (g.shout) { c.fillStyle = '#8b2f25'; c.ellipse(33, -10, 5, 6, 0, 0, TAU); c.fill(); }
    else { c.moveTo(37, -12); c.quadraticCurveTo(32, fear > .5 ? -14 : -7, 26, -10); c.stroke(); }
    // 귀
    c.fillStyle = DARK; c.beginPath(); c.ellipse(-7, -28, 14, 6.5, air ? .7 : -.35 + fear * .8, 0, TAU); c.fill();
    c.fillStyle = '#eeb9a0'; c.beginPath(); c.ellipse(-8, -28, 8, 3, air ? .7 : -.35 + fear * .8, 0, TAU); c.fill();
    // 눈
    const blink = (t % 3.7) < .12 && !air;
    if (g.happy) { c.lineWidth = 3.4; c.beginPath(); c.arc(18, -26, 5, Math.PI, 0); c.stroke(); }
    else {
      const e = fear > .4 ? 1.35 : 1; if (e > 1) { c.fillStyle = '#fff'; c.beginPath(); c.arc(18, -28, 8, 0, TAU); c.fill(); }
      c.fillStyle = '#2a2022'; c.beginPath(); c.ellipse(19, -28, 4.6, blink ? .8 : 5.6, 0, 0, TAU); c.fill();
      if (!blink) { c.fillStyle = '#fff'; c.beginPath(); c.arc(20.6, -30, 1.8, 0, TAU); c.fill(); }
    }
    if (theme === 'sea' && g.hat) {   // 물안경과 숨대롱
      c.strokeStyle = '#ffd05a'; c.lineWidth = 6; c.beginPath(); c.moveTo(28, -8); c.quadraticCurveTo(10, 4, -6, -14); c.lineTo(-12, -62); c.stroke(); c.strokeStyle = '#e8602c'; c.beginPath(); c.moveTo(-11.4, -55); c.lineTo(-12.4, -65); c.stroke();
      c.strokeStyle = '#17455c'; c.lineWidth = 5; c.beginPath(); c.moveTo(-9, -30); c.lineTo(9, -30); c.stroke();
      c.fillStyle = 'rgba(160,235,250,.42)'; c.beginPath(); c.roundRect(7, -41, 27, 23, 9); c.fill(); c.strokeStyle = '#17455c'; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(12, -35); c.lineTo(17, -37); c.stroke();
    }
    if (theme === 'moon' && g.hat) {   // 우주 헬멧
      c.fillStyle = 'rgba(190,225,255,.2)'; c.beginPath(); c.arc(12, -29, 43, 0, TAU); c.fill(); c.strokeStyle = '#eef4ff'; c.lineWidth = 5; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.beginPath(); c.arc(12, -29, 33, 3.5, 4.4); c.stroke(); c.strokeStyle = '#eef4ff'; c.lineWidth = 4; c.beginPath(); c.moveTo(-8, -67); c.lineTo(-14, -84); c.stroke(); c.fillStyle = '#ff6a4a'; c.beginPath(); c.arc(-14, -86, 5, 0, TAU); c.fill();
    }
    if (theme === 'ice' && g.hat) {   // 털모자
      c.fillStyle = '#2f7f93'; c.beginPath(); c.moveTo(-9, -36); c.bezierCurveTo(-9, -64, 28, -66, 32, -40); c.fill();
      c.strokeStyle = '#fff3d6'; c.lineWidth = 9; c.beginPath(); c.moveTo(-8, -35); c.quadraticCurveTo(12, -45, 31, -39); c.stroke();
      c.strokeStyle = '#ffd05a'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(-4 + i * 6.6, i % 2 ? -50 : -45); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(8, -63, 8.5, 0, TAU); c.fill();
    }
    if (theme === 'maple' && g.hat) { leaf(c, -3, -47, 17, -.5, '#d8492a'); leaf(c, 6, -46, 11, .5, '#efab36'); }
    c.fillStyle = 'rgba(232,110,70,.35)'; c.beginPath(); c.ellipse(13, -16, 5.5, 3.6, 0, 0, TAU); c.fill();
    if (fear > .4) { c.fillStyle = '#8fd8ee'; for (const q of [0, .5]) { const p = (t * 1.6 + q) % 1; c.globalAlpha = 1 - p; c.beginPath(); c.ellipse(-4 - p * 22, -52 - Math.sin(p * 3) * 14, 3.4, 5.2, .6, 0, TAU); c.fill(); } }
    c.restore(); c.restore();
  }
  /* 다 친 통나무에 돋는 버섯. 산양은 이 위에 내려앉는다 */
  const CAP = 42;
  function mushroom(c, x, g, sq) {
    c.save(); c.translate(x, -4); c.scale(g * (2 - sq), g * sq);
    c.fillStyle = '#f7ead0'; c.beginPath(); c.moveTo(-17, 4); c.quadraticCurveTo(-12, -14, -15, -24); c.lineTo(15, -24); c.quadraticCurveTo(12, -14, 17, 4); c.fill();
    c.fillStyle = '#d9c39c'; c.beginPath(); c.ellipse(0, -19, 45, 7, 0, 0, TAU); c.fill();
    c.fillStyle = '#e39a2e'; c.beginPath(); c.moveTo(-56, -18); c.bezierCurveTo(-54, -42, -30, -43, 0, -43); c.bezierCurveTo(30, -43, 54, -42, 56, -18); c.quadraticCurveTo(0, -27, -56, -18); c.fill();
    c.fillStyle = 'rgba(255,240,200,.85)'; for (const [a, b, r] of [[-33, -31, 6], [-10, -35, 4.5], [30, -31, 6.5]]) { c.beginPath(); c.ellipse(a, b, r * 1.4, r * .8, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  /* 낙엽 양탄자의 술과 꼬리(벽돌 뒤에 그림) */
  function carpet(c, w, t) {
    for (let i = 0; i < 26; i++) { const p = (t * .5 + rnd(i)) % 1; c.globalAlpha = 1 - p; leaf(c, -p * 330, 66 + (rnd(i + 7) - .5) * 100 + Math.sin(t * 3 + i) * 14 * p, 13 + rnd(i) * 8, t * 1.5 + i, CROWN[i % 5]); }
    c.globalAlpha = 1;
    for (let i = 0; i <= w / 21; i++) leaf(c, i * 21, BH + 2 + Math.sin(t * 3.2 - i * .42) * 7, 21, .3 * Math.sin(t * 2 + i) + (i % 2 ? .4 : -.3) + Math.PI, CROWN[i % 5]);
    for (let i = 0; i < 6; i++) for (const x of [0, w]) leaf(c, x + Math.sin(t * 3 + i) * 4, 10 + i * 23, 21, i, CROWN[(i + 2) % 5]);
  }
  /* 고르기 카드: 깃털 색 낙엽 + 낱말 팻말 */
  function card(c, o, left) {
    const cw = 66, w = o.cells.length * cw + 34, h = 80;
    c.save(); c.translate(o.x, o.y); c.scale(o.k, o.k); c.globalAlpha *= o.a;
    const g = c.createRadialGradient(0, -58, 14, 0, -58, 82); g.addColorStop(0, 'rgba(255,248,220,.95)'); g.addColorStop(1, 'rgba(255,248,220,0)'); c.fillStyle = g; c.fillRect(-84, -142, 168, 168);
    c.save(); c.translate(0, -58); leaf(c, 0, 0, 54, .15, '#fff8e6'); leaf(c, 0, 0, 46, .15, o.col); c.restore();
    c.fillStyle = '#6f4023'; c.beginPath(); c.roundRect(-w / 2, 4, w, h, 12); c.fill();
    c.save(); c.beginPath(); c.roundRect(-w / 2 + 5, 9, w - 10, h - 10, 8); c.clip(); c.fillStyle = '#fff3d6'; c.fillRect(-w / 2, 0, w, h + 8);
    o.cells.forEach((k, i) => { c.fillStyle = mix(o.col, '#ffffff', .25); const l = i ? -w / 2 + 17 + i * cw : -w / 2, r = i === o.cells.length - 1 ? w / 2 : -w / 2 + 17 + (i + 1) * cw; c.fillRect(l, 4 + h * (1 - k.f), r - l + .5, h * k.f + 4); });
    c.restore();
    c.fillStyle = '#3a2118'; c.font = `56px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; o.cells.forEach((k, i) => c.fillText(k.ch, -w / 2 + 17 + (i + .5) * cw, 4 + h / 2 + 3));
    if (left < 1) { c.fillStyle = 'rgba(58,33,24,.35)'; c.beginPath(); c.roundRect(-w / 2, h + 12, w, 9, 4); c.fill(); c.fillStyle = '#e8602c'; c.beginPath(); c.roundRect(-w / 2, h + 12, w * left, 9, 4); c.fill(); }
    c.restore();
  }
  /* 녹는 얼음: 아래로 고드름이 달리고 물이 뚝뚝 떨어진다 */
  function icicles(c, w, dmg, t, s) {
    for (let i = 0; i < w / 21; i++) { const x = 12 + i * 21, h = (15 + rnd(s + i) * 26) * (1 - dmg * .75); c.fillStyle = 'rgba(214,243,252,.92)'; c.beginPath(); c.moveTo(x - 9, BH - 4); c.lineTo(x + 9, BH - 4); c.lineTo(x, BH + h); c.fill();
      const p = (t * (1 + dmg * 1.6) + rnd(s + i * 5)) % 1.4; if (p < 1) { c.globalAlpha = 1 - p; c.fillStyle = '#9fe0f5'; c.beginPath(); c.ellipse(x, BH + h + p * p * 95, 3.2, 4.8, 0, 0, TAU); c.fill(); c.globalAlpha = 1; } }
  }
  function sled(c, w, t) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < 16; i++) { const p = (t * .9 + rnd(i)) % 1; c.fillStyle = `rgba(255,255,255,${(1 - p) * .8})`; c.beginPath(); c.arc(-20 - p * 230, BH + 40 - Math.sin(p * 2.6) * (14 + rnd(i + 5) * 44), 4 + rnd(i) * 7 * (1 - p * .5), 0, TAU); c.fill(); }
    c.strokeStyle = '#8c2f3c'; c.lineWidth = 11; for (const x of [70, w / 2, w - 70]) { c.beginPath(); c.moveTo(x, BH - 6); c.lineTo(x + 9, BH + 38); c.stroke(); }
    const run = (dy, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(-26, BH + 42 + dy); c.lineTo(w + 20, BH + 42 + dy); c.bezierCurveTo(w + 92, BH + 42 + dy, w + 104, BH - 34 + dy, w + 56, BH - 40 + dy); c.stroke(); };
    run(0, '#c23a46', 14); run(-4, '#ef6a62', 4);
    // 뱃머리 등불
    const x = w + 58, y = 40, g = c.createRadialGradient(x, y + 34, 4, x, y + 34, 96); g.addColorStop(0, 'rgba(255,222,130,.8)'); g.addColorStop(1, 'rgba(255,222,130,0)'); c.fillStyle = g; c.fillRect(x - 96, y - 62, 192, 192);
    c.strokeStyle = '#5a3a22'; c.lineWidth = 6; c.beginPath(); c.moveTo(w + 4, 84); c.quadraticCurveTo(w + 14, y - 14, x, y); c.stroke();
    c.fillStyle = '#ffd866'; c.beginPath(); c.roundRect(x - 13, y + 14, 26, 36, 7); c.fill(); c.fillStyle = '#5a3a22'; c.fillRect(x - 16, y + 8, 32, 8); c.fillRect(x - 16, y + 48, 32, 7); c.restore();
  }
  /* ── 오로라: 글쇠 하나가 빛줄기 하나. lit[i] = { a: 밝기, col } 가 왼쪽부터 하늘을 채운다 ── */
  const rays = new Map();
  function ray(col) {
    let m = rays.get(col); if (m) return m;
    m = document.createElement('canvas'); m.width = 2; m.height = 256; const k = m.getContext('2d'), g = k.createLinearGradient(0, 0, 0, 256), q = col.slice(0, 7);
    g.addColorStop(0, q + '00'); g.addColorStop(.45, q + '4a'); g.addColorStop(.82, q + 'd8'); g.addColorStop(.92, '#f0fff6'); g.addColorStop(1, q + '00'); k.fillStyle = g; k.fillRect(0, 0, 2, 256); rays.set(col, m); return m;
  }
  const auroraY = (x, H, t, q) => H * (.47 - q * .085) + Math.sin(x * .0062 + t * .42 + q * 2.1) * 34 + Math.sin(x * .0151 - t * .6 + q) * 13;
  let sheet = null;
  function aurora(c, W, H, lit, a, full, t) {   // 작은 종이에 그린 뒤 늘려서 가볍고 부드럽게
    const Z = 8, w = Math.ceil(W / Z), h0 = Math.ceil(H * .66 / Z), n = lit.length;
    if (!sheet || sheet.width !== w || sheet.height !== h0) { sheet = document.createElement('canvas'); sheet.width = w; sheet.height = h0; }
    const k = sheet.getContext('2d'); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, w, h0); k.globalCompositeOperation = 'lighter';
    for (let q = 2; q >= 0; q--) for (let u = 0; u < w; u++) {
      const x = u * Z, p = clamp(x / W * n - .5, 0, n - 1), i = Math.floor(p), j = Math.min(n - 1, i + 1), f = p - i, v = lerp(lit[i].a, lit[j].a, f);
      if (v < .01) continue;
      const wave = .62 + .38 * Math.sin(x * .031 + t * (1.1 + q * .3) + q * 4) * Math.sin(x * .011 - t * .5), h = H * (.36 + (full ? .12 : 0) + q * .05) * (.6 + wave * .55) * Math.min(1.25, .4 + v * .6), y = auroraY(x, H, t, q);
      const A = clamp(v * (.36 + wave * .32) * (q ? .6 : 1) * (full ? 1.25 : 1), 0, 1), L = lit[i], R = lit[clamp(i + 3, 0, n - 1)], m = L.col === R.col ? 0 : .5;   // 색이 바뀌는 곳은 섞는다
      k.globalAlpha = A * (1 - m); k.drawImage(ray(L.col), u, (y - h) / Z, 1, h / Z); if (m) { k.globalAlpha = A * m; k.drawImage(ray(R.col), u, (y - h) / Z, 1, h / Z); }
    }
    c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.drawImage(sheet, 0, 0, w * Z, h0 * Z); c.restore();
  }
  /* 얼어붙은 호수와 거기 비친 오로라 */
  function lake(c, W, H, lit, a, full, t) {
    const y = H * .795, g = c.createLinearGradient(0, y, 0, H); g.addColorStop(0, '#2c6389'); g.addColorStop(.25, '#123b66'); g.addColorStop(1, '#0a2348');
    c.save(); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, y, W, H - y); c.restore();
    c.save(); c.beginPath(); c.rect(0, y, W, H - y); c.clip(); mirror(c, W, H, y, lit, a, full, t); c.globalAlpha = a * .55; c.strokeStyle = '#bfe8f5'; c.lineWidth = 2;
    for (let i = 0; i < 12; i++) { const x = ((rnd(i) * W * 1.3 - t * 60 * (.6 + rnd(i + 2))) % (W + 200) + W + 200) % (W + 200) - 100, v = y + 16 + rnd(i + 4) * (H - y - 24); c.beginPath(); c.moveTo(x, v); c.lineTo(x + 40 + rnd(i + 6) * 90, v); c.stroke(); }
    c.restore();
  }
  function mirror(c, W, H, y, lit, a, full, t) {
    const n = lit.length, sw = 10; c.save(); c.globalCompositeOperation = 'lighter'; c.scale(1, -1); c.imageSmoothingEnabled = false;
    for (let x = 0; x < W; x += sw) { const i = clamp(Math.floor(x / W * n), 0, n - 1), v = lit[i].a; if (v < .01) continue; const h = (H - y) * (.75 + .3 * Math.sin(x * .03 + t * 1.1)); c.globalAlpha = clamp(a * v * (full ? .75 : .5), 0, 1); c.drawImage(ray(lit[i].col), x, -y - h, sw, h); }
    c.restore();
  }
  /* 얼음 팻말 낱말 */
  function plate(c, o, left) {
    const cw = 78, wide = o.cells.map(k => k.ch === ' ' ? 34 : cw), pos = wide.map((v, i) => wide.slice(0, i).reduce((p, q) => p + q, 0)), w = wide.reduce((p, q) => p + q, 0) + 36, h = 98; c.save(); c.translate(o.x, o.y); c.scale(o.k, o.k); c.globalAlpha *= o.a;
    const g = c.createRadialGradient(0, 0, 30, 0, 0, w * .7); g.addColorStop(0, o.col + '88'); g.addColorStop(1, o.col + '00'); c.fillStyle = g; c.fillRect(-w * .7, -w * .7, w * 1.4, w * 1.4);
    c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 16); c.fill(); c.save(); c.beginPath(); c.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 12); c.clip(); c.fillStyle = '#dff1f8'; c.fillRect(-w / 2, -h / 2, w, h);
    o.cells.forEach((k, i) => { const l = i ? -w / 2 + 18 + pos[i] : -w / 2, r = i === o.cells.length - 1 ? w / 2 : -w / 2 + 18 + pos[i] + wide[i]; c.fillStyle = o.col; c.fillRect(l, h / 2 - h * k.f, r - l + .5, h * k.f + 2); }); c.restore();
    c.fillStyle = '#12304f'; c.font = `68px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; o.cells.forEach((k, i) => { const x = -w / 2 + 18 + pos[i]; if (k.ch === ' ') { c.fillRect(x + 4, 22, 26, 5); c.fillRect(x + 4, 13, 4, 12); c.fillRect(x + 26, 13, 4, 12); } else c.fillText(k.ch, x + cw / 2, 4); });
    if (left < 1) { c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.roundRect(-w / 2, h / 2 + 10, w, 9, 4); c.fill(); c.fillStyle = '#ffd05a'; c.beginPath(); c.roundRect(-w / 2, h / 2 + 10, w * left, 9, 4); c.fill(); }
    c.restore();
  }
  function orb(c, x, y, r, col, a) { c.save(); c.globalAlpha = a; const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
  function meteors(c, W, H, go, t) { // 완성 뒤 쏟아지는 별똥별
    c.save(); c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const p = (go - .5 - i * .27) / .95; if (p < 0 || p > 1) continue; const x = W * (.12 + rnd(i) * .85) - p * 270, y = H * (.02 + rnd(i + 5) * .2) + p * 165, g = c.createLinearGradient(x, y, x + 105, y - 64); g.addColorStop(0, `rgba(255,255,240,${Math.sin(p * Math.PI)})`); g.addColorStop(1, 'rgba(255,255,240,0)'); c.strokeStyle = g; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 105, y - 64); c.stroke(); } c.restore();
  }
  /* ── 바닷속: 물방울 점프대, 왕거북이, 조개, 용궁 ── */
  function bubbleAround(c, x, y, k, t) { // k = 0~1 부푼 정도
    const r = 34 + k * 52, wx = 1 + Math.sin(t * 5) * .025, y0 = y - 56;
    c.save(); c.translate(x, y0); c.scale(wx, 2 - wx); const g = c.createRadialGradient(-r * .3, -r * .3, r * .2, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,.04)'); g.addColorStop(.8, `rgba(190,245,255,${.1 + k * .12})`); g.addColorStop(1, `rgba(255,255,255,${.2 + k * .5})`);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = `rgba(255,255,255,${.25 + k * .6})`; c.lineWidth = 3; c.stroke(); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, r * .8, 3.5, 4.3); c.stroke(); c.restore();
  }
  function turtle(c, w, t, happy) {
    c.save(); c.translate(w / 2, 0); c.lineCap = 'round';
    const fl = (x, y, a, l, s) => { c.save(); c.translate(x, y); c.rotate(a + Math.sin(t * 1.6 + s) * .28); c.fillStyle = s > 1 ? '#3d8a63' : '#52a877'; c.beginPath(); c.moveTo(-26, -8); c.bezierCurveTo(-l * .2, l * .5, -l * .5, l * .95, -l * .75, l); c.bezierCurveTo(-l * .1, l * 1.05, 34, l * .5, 30, -10); c.fill(); c.fillStyle = 'rgba(20,70,60,.25)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-6 - i * l * .13, l * (.25 + i * .18), 7, 0, TAU); c.fill(); } c.restore(); };
    fl(170, 170, -.5, 120, 2); fl(-190, 180, .1, 84, 3);
    // 머리
    c.fillStyle = '#5cb883'; c.beginPath(); c.moveTo(240, 128); c.bezierCurveTo(310, 96, 330, 60, 386, 66); c.bezierCurveTo(446, 74, 452, 150, 398, 164); c.bezierCurveTo(350, 176, 320, 190, 240, 214); c.fill();
    c.fillStyle = 'rgba(20,90,70,.22)'; for (const [x, y, r] of [[300, 126, 12], [328, 104, 9], [330, 146, 10], [284, 160, 9]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    c.strokeStyle = '#143a3a'; c.fillStyle = '#143a3a'; c.lineWidth = 5; if (happy) { c.beginPath(); c.arc(396, 104, 10, Math.PI, 0); c.stroke(); } else { c.beginPath(); c.ellipse(396, 100, 7, (t % 4.3) < .14 ? 1.5 : 9.5, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(399, 96, 2.8, 0, TAU); c.fill(); }
    c.beginPath(); c.moveTo(432, 126); c.quadraticCurveTo(410, 146, 384, 136); c.stroke(); c.fillStyle = 'rgba(255,140,110,.45)'; c.beginPath(); c.ellipse(372, 126, 12, 7, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffd35c'; c.beginPath(); c.moveTo(356, 72); c.lineTo(350, 38); c.lineTo(368, 52); c.lineTo(380, 28); c.lineTo(392, 52); c.lineTo(411, 38); c.lineTo(406, 74); c.quadraticCurveTo(380, 62, 356, 72); c.fill(); // 왕관
    // 등딱지
    const g = c.createLinearGradient(0, 60, 0, 270); g.addColorStop(0, '#d9a24a'); g.addColorStop(1, '#8a5530'); c.fillStyle = g; c.beginPath(); c.moveTo(-300, 196); c.bezierCurveTo(-290, 40, 250, 24, 284, 196); c.bezierCurveTo(200, 262, -210, 264, -300, 196); c.fill();
    c.strokeStyle = 'rgba(90,46,22,.45)'; c.lineWidth = 6; for (const x of [-190, -80, 30, 140]) { c.beginPath(); c.moveTo(x, 146); c.lineTo(x + 34, 182); c.lineTo(x + 14, 232); c.stroke(); } c.beginPath(); c.moveTo(-292, 186); c.quadraticCurveTo(0, 234, 278, 186); c.stroke();
    c.fillStyle = '#f1dba6'; c.beginPath(); c.moveTo(-300, 196); c.bezierCurveTo(-210, 254, 200, 252, 284, 196); c.bezierCurveTo(230, 288, -230, 290, -300, 196); c.fill();
    fl(120, 214, .15, 150, 0); fl(-140, 218, .5, 96, 1); c.restore();
  }
  /* 조개: 낱말을 보여 주다가 치기 시작하면 닫힌다. shut = 0~1 */
  function clam(c, o, left) {
    c.save(); c.globalAlpha *= o.a; c.translate(o.x, o.y); c.scale(o.k, o.k);
    const fan = (up, col, col2) => { c.fillStyle = col; c.beginPath(); c.moveTo(-34, 0); for (let i = 0; i <= 6; i++) { const a = Math.PI + i / 6 * Math.PI, x = Math.cos(a) * 142, y = Math.sin(a) * 122 * up; if (i) c.quadraticCurveTo(Math.cos(a - .26) * 158, Math.sin(a - .26) * 140 * up, x, y); else c.lineTo(x, y); } c.lineTo(34, 0); c.fill(); c.strokeStyle = col2; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 1; i < 6; i++) { const a = Math.PI + i / 6 * Math.PI; c.beginPath(); c.moveTo(Math.cos(a) * 24, Math.sin(a) * 20 * up); c.lineTo(Math.cos(a) * 126, Math.sin(a) * 108 * up); c.stroke(); } };
    c.save(); c.translate(0, 64); fan(-.42, '#c9739a', 'rgba(110,40,90,.3)'); c.restore();
    if (o.shut < .98) { c.save(); c.translate(0, 64); fan(1.06 + .1 * (1 - o.shut), '#f7c9d8', 'rgba(190,90,130,.25)'); c.restore(); plate(c, { ...o, x: 0, y: 4, k: 1, a: 1 - o.shut * .9 }, 1); }
    if (o.shut > .02) { c.save(); c.translate(0, 64); fan(1.08 * o.shut, '#ee8fb0', 'rgba(150,50,100,.35)'); c.restore();
      const n = o.keys.length; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 30; c.globalAlpha = o.a * o.shut; c.fillStyle = i < o.n ? '#fffdf4' : 'rgba(110,30,80,.35)'; c.beginPath(); c.arc(x, 22, i < o.n ? 11 : 7, 0, TAU); c.fill(); } }
    if (left < 1) { c.globalAlpha = o.a; c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.roundRect(-90, 126, 180, 9, 4); c.fill(); c.fillStyle = '#ffd05a'; c.beginPath(); c.roundRect(-90, 126, 180 * left, 9, 4); c.fill(); }
    c.restore();
  }
  /* 용궁: 여섯 부분. 진주 등불이 켜지며 색이 살아난다 */
  const palaceSpot = (W, H) => ({ x: W * .3, y: H * .625, k: 1.02 });
  const LAMPS = (() => {
    const row = (x0, x1, y, n, sag = 0) => Array.from({ length: n }, (_, i) => { const q = i / (n - 1) * 2 - 1; return [lerp(x0, x1, i / (n - 1)), y + sag * (1 - q * q)]; });
    return [[...row(-245, 245, -30, 9), ...row(-60, 60, -8, 3)], [...row(-292, -168, -128, 5, 12), [-230, -78], [-230, -186]], [...row(168, 292, -128, 5, 12), [230, -78], [230, -186]], row(-130, 130, -104, 6), row(-190, 190, -158, 9, 14), [...row(-124, 124, -246, 6, 12), [0, -326]]];
  })();
  function lampAt(p, q, W, H) { const S = palaceSpot(W, H), l = LAMPS[p][Math.min(LAMPS[p].length - 1, Math.floor(q * LAMPS[p].length))]; return { x: S.x + l[0] * S.k, y: S.y + l[1] * S.k }; }
  function palace(c, W, H, part, a, go, t) {
    const S = palaceSpot(W, H); c.save(); c.globalAlpha = a; c.translate(S.x, S.y); c.scale(S.k, S.k); c.lineJoin = 'round'; c.lineCap = 'round';
    const all = part.reduce((p, q) => p + q.g, 0) / 6, gl = c.createRadialGradient(0, -170, 30, 0, -170, 430 + go * 60); gl.addColorStop(0, `rgba(120,255,226,${all * .4 + Math.min(.35, go * .2)})`); gl.addColorStop(1, 'rgba(120,255,226,0)'); c.fillStyle = gl; c.fillRect(-900, -700, 1800, 1100);
    if (go) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const an = i / 12 * TAU + go * .22, l = Math.min(1, go * .8) * 620, g = c.createLinearGradient(0, -326, Math.cos(an) * l, -326 + Math.sin(an) * l); g.addColorStop(0, 'rgba(255,250,210,.4)'); g.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -326); c.lineTo(Math.cos(an - .09) * l, -326 + Math.sin(an - .09) * l); c.lineTo(Math.cos(an + .09) * l, -326 + Math.sin(an + .09) * l); c.fill(); } c.restore(); }
    const roof = (x, y, w, h, on) => { // 처마 끝이 올라간 기와지붕
      c.fillStyle = on ? '#1f9c94' : '#0e3a58'; c.beginPath(); c.moveTo(x - w, y - 12); c.quadraticCurveTo(x, y + 20, x + w, y - 12); c.quadraticCurveTo(x + w * .66, y - h * .35, x + w * .5, y - h); c.lineTo(x - w * .5, y - h); c.quadraticCurveTo(x - w * .66, y - h * .35, x - w, y - 12); c.fill();
      if (!on) return; c.strokeStyle = 'rgba(8,64,74,.5)'; c.lineWidth = 3; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(x + i * w * .115, y - h + 3); c.quadraticCurveTo(x + i * w * .14, y - h * .4, x + i * w * .2, y + 2 - Math.abs(i) * 2); c.stroke(); }
      c.strokeStyle = '#ffd35c'; c.lineWidth = 6; c.beginPath(); c.moveTo(x - w * .55, y - h - 7); c.quadraticCurveTo(x, y - h + 4, x + w * .55, y - h - 7); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(x - w, y - 12); c.quadraticCurveTo(x, y + 20, x + w, y - 12); c.stroke();
    };
    const box = (x, y, w, h, on, col) => { c.fillStyle = on ? col : '#0b304c'; c.fillRect(x, y, w, h); };
    const P = [
      on => { box(-262, -26, 524, 34, on, '#e9dfc6'); box(-218, -54, 436, 30, on, '#fff5dc'); if (on) { c.fillStyle = '#d8b98a'; for (let i = 0; i < 4; i++) c.fillRect(-52 - i * 6, -46 + i * 14, 104 + i * 12, 8); } },
      on => { box(-268, -120, 76, 94, on, '#d8584e'); if (on) { c.fillStyle = '#ffe9a0'; c.beginPath(); c.roundRect(-246, -98, 32, 58, 14); c.fill(); } roof(-230, -122, 74, 52, on); },
      on => { box(192, -120, 76, 94, on, '#d8584e'); if (on) { c.fillStyle = '#ffe9a0'; c.beginPath(); c.roundRect(214, -98, 32, 58, 14); c.fill(); } roof(230, -122, 74, 52, on); },
      on => { box(-158, -152, 316, 98, on, '#a93a48'); if (on) { c.fillStyle = '#ffe39a'; for (let i = 0; i < 5; i++) { c.beginPath(); c.roundRect(-137 + i * 57, -130, 46, 76, [18, 18, 0, 0]); c.fill(); } } for (let i = 0; i < 6; i++) box(-158 + i * 57 + (i === 5 ? 11 : 0), -152, 20, 98, on, '#ef6a56'); },
      on => roof(0, -156, 206, 62, on),
      on => { box(-92, -248, 184, 40, on, '#d8584e'); if (on) { c.fillStyle = '#ffe9a0'; for (let i = 0; i < 4; i++) c.fillRect(-78 + i * 42, -240, 28, 24); } roof(0, -246, 136, 58, on); c.fillStyle = on ? '#ffd35c' : '#0e3a58'; c.fillRect(-5, -318, 10, 18); }
    ];
    for (const i of [1, 2, 3, 0, 4, 5]) { c.globalAlpha = a * .9; P[i](false); if (part[i].u > .01) { c.globalAlpha = a * part[i].u; P[i](true); } }
    part.forEach((p, i) => LAMPS[i].forEach((l, q) => { const on = (q + .5) / LAMPS[i].length < p.lit, top = i === 5 && q === LAMPS[5].length - 1, r = top ? 17 : 7; if (!on) { c.globalAlpha = a * .4; c.fillStyle = '#8fd0e0'; c.beginPath(); c.arc(l[0], l[1], top ? 6 : 2.6, 0, TAU); c.fill(); return; } c.globalAlpha = a; orb(c, l[0], l[1], r * (3 + .5 * Math.sin(t * 3 + q)), '#fff0a8', a * .85); c.fillStyle = '#fffdf2'; c.beginPath(); c.arc(l[0], l[1], r, 0, TAU); c.fill(); }));
    if (go) for (let i = 0; i < 64; i++) { const an = i * .39 + go * (.75 + (i % 3) * .12), R = 250 + (i % 5) * 34, x = Math.cos(an) * R * 1.25, y = -150 + Math.sin(an) * R * .42 - (i % 7) * 9; c.globalAlpha = a * Math.min(1, go * .9) * (Math.sin(an) > 0 ? 1 : .55); fish(c, x, y, 1 + (i % 3) * .25, ['#ffd35c', '#ff9076', '#fff4e0', '#ff86b4'][i % 4], Math.sin(an) > 0 ? -1 : 1, t); }
    c.restore();
  }
  /* ── 달나라: 낱말마다 한 부분씩 그려지는 로켓 ── */
  const TC = ['#ff7a59', '#ffd05a', '#5fd0c0', '#7fb2ff', '#f58fc0'];
  // 날개, 엔진, 문 달린 몸통, 창문, 줄무늬, 뾰족 머리, 불빛 순서. [위, 아래, 가운데 x, 가운데 y]
  const PART = [[-190, 0, 0, -70], [-70, -8, 0, -36], [-474, -52, 0, -190], [-314, -206, 0, -260], [-352, -58, 0, -200], [-480, -326, 0, -390], [-352, -58, 0, -200]];
  function rocket(c, parts, t, go, look) { // (0,0) = 바닥 가운데. parts[i].u = 0~1 그려진 만큼
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    const hull = () => { c.beginPath(); c.moveTo(-60, -56); c.bezierCurveTo(-104, -150, -104, -310, 0, -470); c.bezierCurveTo(104, -310, 104, -150, 60, -56); c.closePath(); };
    const fins = () => { c.beginPath(); for (const d of [-1, 1]) { c.moveTo(d * 78, -186); c.bezierCurveTo(d * 146, -150, d * 158, -70, d * 140, -4); c.bezierCurveTo(d * 122, -48, d * 94, -62, d * 58, -58); c.closePath(); } };
    const nozzle = () => { c.beginPath(); c.moveTo(-40, -64); c.lineTo(40, -64); c.lineTo(54, -14); c.quadraticCurveTo(0, -2, -54, -14); c.closePath(); };
    const inHull = f => { c.save(); hull(); c.clip(); f(); c.restore(); };
    const paint = (i, f) => { const p = parts[i], [y0, y1] = PART[i]; if (p.u < .004) return; if (p.u > .996) return f(); const y = y1 - (y1 - y0) * p.u; c.save(); c.beginPath(); c.rect(-200, y, 400, 520); c.clip(); f(); c.restore(); };
    if (go > .7) { const f = Math.min(1, (go - .7) * 1.5); for (const [w, l, col] of [[52, 200, 'rgba(255,120,60,.75)'], [36, 150, '#ffb03a'], [19, 92, '#fff6c8']]) { c.fillStyle = col; c.beginPath(); c.moveTo(-w, -18); c.quadraticCurveTo(-w * .8, l * f * .5, Math.sin(t * 30) * 5, l * f * (1 + .1 * Math.sin(t * 41))); c.quadraticCurveTo(w * .8, l * f * .5, w, -18); c.fill(); } }
    [fins, nozzle, hull].forEach((f, i) => { // 아직 안 그린 곳만 점선 밑그림
      const u = parts[i].u, [y0, y1] = PART[i]; if (u > .996) return;
      c.save(); c.beginPath(); c.rect(-200, -520, 400, 520 + y1 - (y1 - y0) * u + (u < .01 ? 40 : 0)); c.clip(); c.fillStyle = 'rgba(255,255,255,.07)'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.setLineDash([9, 10]); f(); c.fill(); c.stroke();
      if (i === 2) { c.beginPath(); c.arc(0, -260, 48, 0, TAU); c.stroke(); inHull(() => { c.beginPath(); c.moveTo(-100, -340); c.quadraticCurveTo(0, -316, 100, -340); c.stroke(); }); }
      c.restore();
    });
    paint(0, () => { const g = c.createLinearGradient(0, -190, 0, 0); g.addColorStop(0, '#ff8a5c'); g.addColorStop(1, '#d8432c'); fins(); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,226,190,.8)'; c.lineWidth = 6; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 104, -142); c.quadraticCurveTo(d * 136, -104, d * 133, -52); c.stroke(); } });
    paint(1, () => { const g = c.createLinearGradient(-54, 0, 54, 0); g.addColorStop(0, '#5b5490'); g.addColorStop(.4, '#a9a3d6'); g.addColorStop(1, '#443c78'); nozzle(); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(30,22,70,.45)'; c.lineWidth = 5; for (const y of [-48, -31]) { c.beginPath(); c.moveTo(-45 - (y + 48) * .3, y); c.quadraticCurveTo(0, y + 9, 45 + (y + 48) * .3, y); c.stroke(); } });
    paint(2, () => inHull(() => {
      const g = c.createLinearGradient(-90, 0, 90, 0); g.addColorStop(0, '#ddd6ee'); g.addColorStop(.3, '#fffdf6'); g.addColorStop(.72, '#f4eedf'); g.addColorStop(1, '#bdb2d2'); c.fillStyle = g; c.fillRect(-110, -480, 220, 440);
      c.fillStyle = '#5fc7d6'; c.beginPath(); c.roundRect(-30, -178, 60, 88, [30, 30, 8, 8]); c.fill(); c.strokeStyle = '#2d7f99'; c.lineWidth = 5; c.stroke(); c.save(); c.translate(0, -140); c.fillStyle = '#ffe28a'; starPath(c, 14); c.fill(); c.restore(); c.fillStyle = '#2d7f99'; c.beginPath(); c.arc(18, -112, 4.5, 0, TAU); c.fill();
    }));
    paint(4, () => inHull(() => { c.lineCap = 'butt'; for (const [y, w, col] of [[-338, 18, '#ffd05a'], [-196, 9, '#ff9a6a'], [-68, 20, '#ffd05a']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-110, y - 4); c.quadraticCurveTo(0, y + 20, 110, y - 4); c.stroke(); } }));
    if (parts[2].u > .996) inHull(() => { c.fillStyle = '#5fc7d6'; c.beginPath(); c.roundRect(-30, -178, 60, 88, [30, 30, 8, 8]); c.fill(); c.strokeStyle = '#2d7f99'; c.lineWidth = 5; c.stroke(); c.save(); c.translate(0, -140); c.fillStyle = '#ffe28a'; starPath(c, 14); c.fill(); c.restore(); c.fillStyle = '#2d7f99'; c.beginPath(); c.arc(18, -112, 4.5, 0, TAU); c.fill(); });
    paint(5, () => { inHull(() => { const g = c.createLinearGradient(-60, 0, 60, 0); g.addColorStop(0, '#d8432c'); g.addColorStop(.4, '#ff8a5c'); g.addColorStop(1, '#bf3524'); c.fillStyle = g; c.beginPath(); c.moveTo(-110, -346); c.quadraticCurveTo(0, -322, 110, -346); c.lineTo(110, -490); c.lineTo(-110, -490); c.fill(); c.strokeStyle = 'rgba(255,232,205,.75)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-36, -372); c.quadraticCurveTo(-26, -404, -13, -424); c.stroke(); }); c.fillStyle = '#ffd05a'; c.beginPath(); c.arc(0, -470, 10, 0, TAU); c.fill(); });
    paint(3, () => { c.save(); c.translate(0, -260); const g = c.createLinearGradient(0, -44, 0, 44); g.addColorStop(0, '#8fdcf5'); g.addColorStop(1, '#d9f5ff'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 44, 0, TAU); c.fill(); if (look) { c.save(); c.clip(); c.scale(.84, .84); c.translate(-34, 112); goat(c, { x: 0, y: 0, sq: 1, rot: 0, look: 0, fear: 0, air: false, vy: 0, happy: true }, t); c.restore(); } c.strokeStyle = '#2d7f99'; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 45, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 32, 3.5, 4.4); c.stroke(); c.restore(); });
    const L = parts[6].u; if (L > .01) { const B = [[-58, -76], [58, -76], [-78, -206], [78, -206], [-46, -334], [46, -334], [0, -324], [0, -64]]; B.forEach(([x, y], i) => { if ((i + .5) / B.length > L) return; orb(c, x, y, 26 + 6 * Math.sin(t * 7 + i * 2), i % 2 ? '#7ff0ff' : '#fff0a8', .9); c.fillStyle = '#fffef4'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); }); }
    parts.forEach((p, i) => { if (p.u < .01 || p.g - p.u < .03) return; const [y0, y1] = PART[i], y = y1 - (y1 - y0) * p.u; orb(c, 0, y, 120, '#fff0a8', .35); });
    c.restore();
  }
  function spark(c, x, y, s, col, t) { orb(c, x, y, 34 * s, col, .9); c.save(); c.translate(x, y); c.rotate(t * 3); c.fillStyle = '#fffef4'; starPath(c, 12 * s); c.fill(); c.restore(); }
  function voyage(c, W, H, u, tiles, t) { // u = 0~1 지구로 가는 길
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060920'); g.addColorStop(1, '#2a2f6e'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const z = .3 + rnd(i) * .7, x = ((rnd(i + 9) * W - t * 70 * z) % W + W) % W; c.globalAlpha = .4 + z * .5; c.beginPath(); c.arc(x, rnd(i + 70) * H, .8 + z * 1.4, 0, TAU); c.fill(); } c.globalAlpha = 1;
    c.fillStyle = '#e9e2c4'; c.beginPath(); c.arc(W * .1 - u * 160, H * .86 + u * 120, 150 * (1 - u * .4), 0, TAU); c.fill();
    const e = u * u * (3 - 2 * u); earth(c, lerp(W * .82, W * .6, e), lerp(H * .32, H * .5, e), lerp(80, W * .5, e * e), t);
    c.save(); c.translate(lerp(W * .2, W * .56, e), lerp(H * .74, H * .5, e) + Math.sin(t * 2) * 6); c.rotate(1.05 + e * .2); const k = lerp(.72, .14, e); c.scale(k, k); c.translate(0, 230); rocket(c, tiles, t, 2, true); c.restore();
  }
  /* 마지막 장면: 처음 떠난 바위산. 그동안 만난 친구들이 맞아 준다 */
  let friends = null;
  function ending(c, W, H, t) {
    const cam = { x: t * 14, y: 0 }; sky(c, W, H, cam, .85, t);
    friends = friends || BIRD.map((q, i) => ({ g: 1, leaf: q.map(() => 1), rgb: shades(['#cf4f9c', '#ff8a35', '#fbeaa6', '#e2402c', '#ffb23e', '#d62f62'][i]) }));
    c.save(); c.translate(-W * .05 + Math.sin(t * .5) * 20, H * .12 + Math.sin(t * .8) * 10); c.scale(.6, .6); bird(c, W, H, friends, 1, 0, t); c.restore();
    c.save(); c.translate(W * .7, H * .62 + Math.sin(t * .9) * 8); c.scale(.5, .5); whale(c, 380, t, 0, true); c.restore();
    c.save(); c.translate(W * .06, H * .76 + Math.sin(t * .8 + 2) * 6); c.scale(.42, .42); turtle(c, 500, t, true); c.restore();
  }
  /* ── 노을새: 낙엽 수백 장이 모여 하늘에 자라는 큰 새 ──
     부분 6개(아래 꼬리, 위 꼬리, 몸, 뒷날개, 앞날개, 머리)가 차례로 채워진다. */
  const BIRD = (() => {
    const P = [[], [], [], [], [], []];
    const put = (p, x, y, r, a, wing = 0) => P[p].push({ x, y, r, a: a + Math.PI / 2, wing });
    const plume = (p, x, y, a, len, bend, n, r0, r1, wing) => {   // 깃털 한 줄기
      for (let i = 0; i < n; i++) { const q = i / (n - 1); put(p, x, y, lerp(r0, r1, q), a, wing ? wing * (.15 + q) : 0); x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; a += bend / n; }
    };
    // 꼬리: 길게 흐르는 줄기 끝에 큰 잎 하나씩
    const tail = (p, y, a, len, bend, n) => { plume(p, -58, y, a, len, bend, n, 9, 13); const q = P[p][P[p].length - 1]; put(p, q.x + Math.cos(q.a - Math.PI / 2) * 24, q.y + Math.sin(q.a - Math.PI / 2) * 24, 24, q.a - Math.PI / 2); };
    for (let i = 0; i < 4; i++) tail(0, 12 + i * 4, 2.98 - i * .13, 345 - i * 62, .62 - i * .12, 24 - i * 4);
    for (let i = 0; i < 4; i++) tail(1, 6 - i * 4, 3.12 + i * .11, 385 - i * 66, -.5 + i * .1, 26 - i * 4);
    for (let i = 0; i < 64; i++) { const q = Math.sqrt(rnd(i + 1)), an = rnd(i + 60) * TAU, x = Math.cos(an) * q * 84, y = Math.sin(an) * q * 23; put(2, x * .98 + y * .2, y - x * .2, 12 + rnd(i) * 4, Math.PI - .2 + rnd(i) * .4); }
    // 날개: 바깥 깃일수록 길고 사이가 벌어진다
    for (let i = 0; i < 10; i++) plume(3, 40 - i * 5, -22, -.62 - i * .1, 262 - i * i * 1.7, -.34, 15, 9, 17, 1);
    for (let i = 0; i < 13; i++) plume(4, 22 - i * 6, -14, -1.86 - i * .088, 292 - i * i * 1.1, -.3, 17, 9, 18, 1);
    for (let i = 0; i < 34; i++) { const q = i / 33, w = lerp(13, 5, q); put(5, 66 + q * 104 + rnd(i) * w - w / 2, -18 - Math.sin(q * 1.7) * 40 + rnd(i + 9) * w * 1.6 - w * .8, lerp(13, 9, q), 2.7 - q * .5); }
    for (let i = 0; i < 12; i++) { const an = i * 2.4, q = Math.sqrt(i / 12) * 10; put(5, 178 + Math.cos(an) * q * 1.25, -60 + Math.sin(an) * q, 9, 2.8); }
    for (let i = 0; i < 4; i++) plume(5, 172, -68, -2.2 - i * .24, 74 - i * 9, -.75, 6, 5, 9);
    return P;
  })();
  const birdSpot = (W, H) => ({ x: W * .37, y: H * .425 });
  /* part[i] = { col, g(0~1 채움), leaf[] (한 장마다 0~1), sx, sy(날아온 자리) } , go = 날아오른 뒤 시간 */
  function bird(c, W, H, part, a, go, t) {
    const S = birdSpot(W, H), full = go > 0, up = Math.max(0, go - 1.3), e = up * up;
    const X = S.x + up * 70 + e * 62, Y = S.y - Math.sin(Math.min(up, 3) * 1.1) * 46 - e * 16, k = 1 + Math.min(.3, up * .1), tilt = -Math.min(.22, up * .12);
    const flap = full ? Math.sin(go * 5.4) * Math.min(1, go) * .26 : Math.sin(t * 1.3) * .035, n = part.reduce((q, p) => q + p.g, 0) / 6;
    c.save(); c.globalAlpha = a;
    const R = 420 + (full ? 160 * Math.min(1, go) : 0), g = c.createRadialGradient(X, Y - 40, 20, X, Y - 40, R);
    g.addColorStop(0, `rgba(255,205,120,${.5 * n + (full ? .3 * Math.exp(-Math.abs(go - .7) * 2) : 0)})`); g.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = g; c.fillRect(X - R, Y - 40 - R, R * 2, R * 2);
    const cs = Math.cos(tilt) * k, sn = Math.sin(tilt) * k;
    for (const pi of [3, 0, 1, 2, 5, 4]) {
      const p = part[pi];
      BIRD[pi].forEach((l, i) => {
        // 날개는 어깨에서 멀수록 크게, 꼬리는 물결치듯 움직인다
        const bend = l.wing ? flap * l.wing * (pi === 3 ? .8 : 1) : 0, lx = l.x + 8, ly = l.y + 20, cb = Math.cos(bend), sb = Math.sin(bend);
        let x = l.wing ? lx * cb - ly * sb - 8 : l.x, y = l.wing ? lx * sb + ly * cb - 20 : l.y;
        if (pi < 2) y += Math.sin(t * 1.8 + l.x * .014) * Math.min(1, -l.x / 260) * 13;
        const bx = X + x * cs - y * sn, by = Y + x * sn + y * cs, f = p.leaf[i];
        if (f < .99) { c.fillStyle = 'rgba(255,240,215,.55)'; if (i % 3 === 0) { c.beginPath(); c.arc(bx, by, 2.4, 0, TAU); c.fill(); } }
        if (f <= .01) return;
        const q = 1 - (1 - f) * (1 - f), sw = Math.sin(f * Math.PI) * (50 + rnd(i) * 110), an = f * 7 + i;
        const sx = f < 1 ? lerp(p.sx, bx, q) + Math.cos(an) * sw : bx, sy = f < 1 ? lerp(p.sy, by, q) + Math.sin(an) * sw * .7 : by;
        const lit = full ? Math.max(0, 1 - Math.abs(go * 700 - 420 - l.x) / 130) : 0;   // 완성 순간 꼬리에서 머리로 지나가는 빛
        leaf(c, sx, sy, l.r * k * (f < 1 ? .8 + .2 * f : 1), l.a + tilt + bend + (1 - f) * 9 + Math.sin(t * 2 + i) * .06, lit ? mix2(p.rgb[i % 3], 'rgb(255,250,225)', Math.round(lit * 5) / 5 * .8) : p.rgb[i % 3]);
      });
    }
    // 부리와 눈은 머리가 다 차면 나타난다
    const hd = clamp((part[5].g - .9) * 10, 0, 1) * (part[5].leaf[40] || 0);
    if (hd > 0) {
      c.globalAlpha = a * hd; c.translate(X, Y); c.rotate(tilt); c.scale(k, k);
      c.fillStyle = '#ffd35c'; c.beginPath(); c.moveTo(190, -68); c.quadraticCurveTo(208, -68, 216, -52); c.quadraticCurveTo(203, -56, 189, -54); c.fill();
      if (full && go > .35) { c.fillStyle = '#fff8e6'; c.beginPath(); c.ellipse(183, -63, 6, 5, .2, 0, TAU); c.fill(); c.fillStyle = '#2a1a2e'; c.beginPath(); c.arc(184.5, -63, 3.4, 0, TAU); c.fill(); }
      else { c.strokeStyle = '#2a1a2e'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.arc(183, -65, 5, .3, Math.PI - .3); c.stroke(); }
    }
    c.restore();
    return { x: X, y: Y };
  }
  const shades = h => [mix(h, '#ffffff', 0), mix(h, '#fff3d0', .26), mix(h, '#5a1f3a', .2)];
  function particle(c, p) {
    const k = p.life / p.max; if (p.kind === 'maple') { c.save(); c.globalAlpha = Math.min(1, k * 2); leaf(c, p.x, p.y, p.size * 2, p.rot, p.col); c.restore(); return; }
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, k * 2.2); c.fillStyle = p.col;
    if (p.kind === 'ring') { c.globalAlpha = k; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, p.size, 0, TAU); c.stroke(); }
    else if (p.kind === 'dust') { c.globalAlpha = k * .75; c.beginPath(); c.arc(0, 0, p.size * (1.7 - k), 0, TAU); c.fill(); }
    else if (p.kind === 'text') { c.font = `${p.size}px ${FONT}`; c.textAlign = 'center'; c.lineJoin = 'round'; const s = 1 + Math.max(0, k - .8) * 3; c.scale(s, s); c.strokeStyle = '#fff8e6'; c.lineWidth = 12; c.strokeText(p.text, 0, 0); c.fillText(p.text, 0, 0); }
    else { const s = p.size; c.beginPath(); c.moveTo(-s, -s * .6); c.lineTo(s * .8, -s); c.lineTo(s, s * .5); c.lineTo(-s * .4, s); c.fill(); if (p.kind === 'glass') { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); } }
    c.restore();
  }
  /* ── 지도 ── */
  function mapSky(c, W, H, t) {
    const g = c.createLinearGradient(W, 0, 0, H);
    g.addColorStop(0, '#1a2352'); g.addColorStop(.34, '#3f6fa3'); g.addColorStop(.68, '#8fc4d2'); g.addColorStop(1, '#f8d3a0'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#fff';
    for (let i = 0; i < 60; i++) { const x = W * (.45 + rnd(i) * .55), y = rnd(i + 80) * H * .5; c.globalAlpha = clamp((x / W - .45) * 2 - y / H, 0, 1) * (.6 + .4 * Math.sin(t + i)); c.beginPath(); c.arc(x, y, .8 + rnd(i + 3) * 1.4, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  }
  function island(c, th, t) { // 떠 있는 섬. (0,0) = 땅 한가운데
    const G = { rock: ['#71a446', '#8b8579', '#5f5c5a'], maple: ['#d99a35', '#94603a', '#5f3a26'], ice: ['#f2fafc', '#9cc3d6', '#5f8aa8'], sea: ['#e9cf94', '#c79f62', '#8a6b45'], moon: ['#e9e2c4', '#b9b29a', '#7f7a74'] }[th];
    const tri = (x, w, h, col, cap) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w, 0); c.lineTo(x - w * .12, -h); c.lineTo(x + w * .16, -h * .94); c.lineTo(x + w, 0); c.fill(); if (cap) { c.fillStyle = cap; c.beginPath(); c.moveTo(x - w * .45, -h * .62); c.lineTo(x - w * .12, -h); c.lineTo(x + w * .16, -h * .94); c.lineTo(x + w * .5, -h * .6); c.lineTo(x + w * .2, -h * .7); c.lineTo(x, -h * .56); c.lineTo(x - w * .2, -h * .7); c.fill(); } };
    if (th === 'rock') { tri(-44, 46, 84, '#a88a8a'); tri(4, 56, 122, '#8f8b80', '#f3c0a0'); }
    if (th === 'maple') for (const [x, s, k] of [[-62, .8, 1], [8, .85, 2], [-28, 1.15, 0]]) { c.fillStyle = '#6b4128'; c.fillRect(x - 5, -38 * s, 10, 40 * s); c.fillStyle = CROWN[k]; c.beginPath(); c.arc(x, -74 * s, 30 * s, 0, TAU); c.arc(x - 21 * s, -52 * s, 23 * s, 0, TAU); c.arc(x + 21 * s, -52 * s, 23 * s, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,226,140,.3)'; c.beginPath(); c.arc(x - 7 * s, -82 * s, 13 * s, 0, TAU); c.fill(); }
    if (th === 'ice') { tri(-42, 44, 86, '#a9cfe0', '#fff'); tri(16, 56, 124, '#86b6d0', '#fff'); }
    if (th === 'sea') { c.fillStyle = '#e8735a'; for (const [x, h] of [[-46, 44], [-34, 62], [-22, 40]]) { c.beginPath(); c.roundRect(x - 5, -h, 10, h, 5); c.fill(); } c.fillStyle = '#ffd05a'; c.beginPath(); c.ellipse(20 + Math.sin(t) * 8, -62, 17, 10, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(4 + Math.sin(t) * 8, -62); c.lineTo(-8 + Math.sin(t) * 8, -72); c.lineTo(-8 + Math.sin(t) * 8, -52); c.fill(); c.fillStyle = 'rgba(90,190,220,.42)'; c.beginPath(); c.arc(-4, 0, 98, Math.PI, 0); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 4; c.beginPath(); c.arc(-4, 0, 82, 3.5, 4.2); c.stroke(); }
    if (th === 'moon') { c.fillStyle = '#f6e7a6'; c.beginPath(); c.arc(-8, -58, 54, 0, TAU); c.fill(); c.fillStyle = 'rgba(170,150,90,.4)'; for (const [x, y, r] of [[-26, -74, 12], [10, -50, 15], [-16, -36, 8]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } }
    c.fillStyle = G[2]; c.beginPath(); c.moveTo(-112, 4); c.lineTo(-70, 66); c.lineTo(-28, 82); c.lineTo(8, 108); c.lineTo(46, 76); c.lineTo(82, 58); c.lineTo(114, 4); c.fill();
    c.fillStyle = G[1]; c.beginPath(); c.moveTo(-112, 2); c.lineTo(-84, 44); c.lineTo(-20, 58); c.lineTo(40, 50); c.lineTo(90, 36); c.lineTo(114, 2); c.fill();
    c.fillStyle = G[0]; c.beginPath(); c.ellipse(0, 2, 118, 13, 0, 0, TAU); c.fill();
  }
  return { bubbleAround, turtle, clam, palace, lampAt, LAMPS, rocket, spark, PART, TC, voyage, ending, earth, icicles, sled, aurora, auroraY, lake, plate, orb, meteors, setTheme, BIRD, birdSpot, bird, shades, mushroom, CAP, carpet, card, mapSky, island, leaf, CROWN, night, dipper, dipperSlot, wordStar, whale, BH, CW, FONT, clamp, lerp, rnd, sky, frontClouds, brick, crackLines, hint, pillar, flag, goat, particle };
})();
