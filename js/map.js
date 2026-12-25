/* 단계 고르는 지도. 이름을 치면(또는 누르면) 그곳으로 뛰어간다. */
const WorldMap = (() => {
  const { lerp, CW } = Draw;
  // 배경 그림(21:9) 안의 섬 자리: 산양이 서는 땅 한가운데 [가로, 세로]와 이름 벽돌의 윗선
  const SPOT = [[.224, .80, .85], [.379, .575, .625], [.541, .755, .805], [.709, .625, .68], [.835, .275, .315]], K = .44, RATIO = 2986 / 1280;
  const art = new Image(); art.src = 'img/map_bg.webp';
  let top;   // 맨 윗줄 하늘색
  const logo = new Image(); logo.src = 'img/title.webp';
  // 섬이 다 보이도록 그림을 화면에 맞춘다. 창이 아주 좁으면 너비에 맞추고 위쪽 하늘을 늘린다
  const fit = (W, H) => { const h = Math.min(H, W / .8 / RATIO), w = h * RATIO; return { w, h, x: w > W ? Math.max(W - w, W / 2 - w * .524) : (W - w) / 2, y: H - h }; };
  function backdrop(c, W, H) {
    if (!art.complete || !art.naturalWidth) return Draw.mapSky(c, W, H, t);
    const f = fit(W, H); if (f.y > 0) { if (!top) { top = document.createElement('canvas'); top.width = 40; top.height = 1; const g = top.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(art, 0, 0, art.naturalWidth, 6, 0, 0, 40, 1); } c.drawImage(top, f.x, 0, f.w, f.y + 1); }
    c.drawImage(art, f.x, f.y, f.w, f.h);
    if (f.x > 0) for (const s of [0, 1]) { c.save(); c.translate(s ? f.x + f.w * 2 - 1 : f.x + 1, f.y); c.scale(-1, 1); c.drawImage(art, 0, 0, f.w, f.h); c.restore(); }   // 아주 넓은 창은 뒤집은 그림을 이어 붙인다
  }
  let places, buf, at, go, t = 0, onGo, clears = [];
  function init(makeBrick, start) {
    onGo = start;
    places = LEVELS.map((L, i) => { const b = makeBrick(L.name, 0, 0, 40 + i * 9); b.face = { maple: 'wood', ice: 'ice', sea: 'coral', moon: 'moon' }[L.theme] || 'stone'; return { L, b }; });
  }
  function enter(i, done) { at = i; clears = done; buf = []; go = null; places.forEach(p => { p.b.wob = 0; p.b.cells.forEach(k => k.f = 0); }); }
  const match = q => places.filter(p => p.L.ready && q.every((j, i) => p.b.keys[i] === j));
  function press(j) {
    if (go) return;
    const q = [...buf, j], m = match(q);
    if (!m.length) { (buf.length ? match(buf) : places.filter(p => p.L.ready)).forEach(p => p.b.wob = 1); Sound.tick(); return; }
    buf = q; Sound.stroke(q.length - 1);
    const hit = m.find(p => p.b.keys.length === q.length); if (hit) leave(hit);
  }
  function erase() { if (!go) buf.pop(); }
  function leave(p) { go = { to: places.indexOf(p), t: 0, from: at }; p.b.cells.forEach(k => k.f = 1); Sound.leap(false); }
  function click(px, py, W, H) { if (!go) places.forEach((p, i) => { const s = spot(i, W, H); if (p.L.ready && Math.abs(px - s.x) < 125 * s.k && py > s.y - 150 * s.k && py < s.y + 100 * s.k) leave(p); }); }
  const spot = (i, W, H) => { const f = fit(W, H); return { x: f.x + SPOT[i][0] * f.w, y: f.y + SPOT[i][1] * f.h, name: f.y + SPOT[i][2] * f.h, k: f.h / 720 }; };
  function step(dt) {
    t += dt;
    const m = go ? [places[go.to]] : buf.length ? match(buf) : [];
    for (const p of places) {
      let n = m.includes(p) ? (go ? 99 : buf.length) : 0;
      for (const k of p.b.cells) { const f = Math.min(1, Math.max(0, n / k.keys.length)); n -= k.keys.length; k.f += (f - k.f) * Math.min(1, dt * 22); }
      p.b.wob = Math.max(0, (p.b.wob || 0) - dt * 3.5);
    }
    if (go) { const was = go.t; go.t += dt; if (was < .6 && go.t >= .6) Sound.thud(.7); if (go.t > .95) { const i = go.to; go = null; onGo(i); } }
  }
  function render(c, W, H) {
    backdrop(c, W, H);
    if (logo.complete && logo.naturalWidth) { const f = fit(W, H), w = f.w * .447; c.drawImage(logo, f.x + f.w * .185, f.y + f.h * .02, w, w * logo.naturalHeight / logo.naturalWidth); }
    places.forEach((p, i) => {
      const s = spot(i, W, H), k = K * Math.max(.85, s.k);
      if (clears[i]) { c.save(); c.translate(s.x - 92 * s.k, s.y - 6 * s.k); c.scale(.62 * s.k, .62 * s.k); Draw.flag(c, 0, true, t); c.restore(); }
      c.save(); c.translate(s.x - p.b.w * k / 2 + Math.sin(t * 60) * p.b.wob * 5, s.name); c.scale(k, k); Draw.brick(c, p.b); c.restore();
    });
    const A = spot(go ? go.from : at, W, H), B = spot(go ? go.to : at, W, H), p = go ? Math.min(1, go.t / .6) : 0, air = !!go && p < 1;
    c.save(); c.translate(lerp(A.x, B.x, p) + 34 * A.k, lerp(A.y, B.y, p) - Math.sin(p * Math.PI) * 110 * A.k); c.scale(.66 * A.k, .66 * A.k);
    Draw.goat(c, { x: 0, y: 0, sq: 1, rot: 0, look: .04, fear: 0, air, vy: 0, happy: !!go && !air }, t); c.restore();
  }
  return { init, enter, press, erase, click, step, render };
})();
