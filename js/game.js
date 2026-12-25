(() => {
  const { BH, CW, clamp, lerp } = Draw;
  const $ = id => document.getElementById(id);
  const cv = $('view'), c = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ── 조절값 ── */
  const TYPO = .14;        // 틀린 글쇠 하나에 생기는 금
  const TYPO_REST = .4;    // 틀린 직후 이 시간 동안은 금이 더 생기지 않음(줄줄이 틀림 방지)
  const LAST_CHANCE = .4;  // 다 금 간 뒤에도 버텨 주는 숨은 시간
  const CLOSE = .7;        // 이만큼 금 간 뒤 성공하면 '아슬아슬'
  const MIN = 3, MAX = 30;

  let secs = 8;
  try { secs = clamp(+localStorage.getItem('wp.secs') || 8, MIN, MAX); } catch {}

  let night, prog, ride, lit, starA, said;   // 구름고래 이벤트
  let bricks, goat, pos, state, cam, parts, slow, hold, clock = 0, stat, checkpoint, rest, grace, idle, beat, stateT, paused = false, tickAt;
  let mode = 'map', lv = 0, L = LEVELS[0], fade = 0, clears = [];
  try { clears = JSON.parse(localStorage.getItem('wp.clear')) || []; } catch {}

  function makeBrick(word, x, y, seed, cw = CW) {
    let at = 13; const cells = [...word].map(ch => { const k = { ch, keys: Hangul.strokes(ch), f: 0, pop: 0, x: at, w: ch === ' ' ? cw * .52 : cw }; at += k.w; return k; });
    const w = Math.max(150, at + 13);
    return { word, x, y, w, seed, cells, font: 88 * Math.min(1, cw / CW * 1.06), keys: cells.flatMap(k => k.keys), n: 0, dmg: 0, flash: 0, sink: 0, gone: false, done: !word, safe: false, cracks: Draw.crackLines(w, BH, seed) };
  }
  function build() {
    const list = [L.first];
    for (const s of L.sections) list.push(...[...s.pool].sort(() => Math.random() - .5).slice(0, s.count));
    list.push(L.last);
    if (L.melt) { const m = [...L.melt.pool].sort(() => Math.random() - .5); L.melt.at.forEach((k, q) => { list[k] = m[q]; }); }
    list.splice(L.event.at || 10, 0, null);   // 10번째 깃발 다음 자리는 탈것(구름고래, 낙엽 양탄자)
    const start = makeBrick('', 0, 0, 3); start.w = 250; start.safe = true;
    bricks = [start]; let x = 250, y = 0;
    let i = -1;
    list.forEach(w => {
      if (!w) {
        const b = makeBrick(L.event.name, x + 96, y - 8, 77);
        Object.assign(b, { ride: L.event.kind, face: { carpet: 'leaf', sled: 'sled' }[L.event.kind], away: 0, alt: 0, safe: true, rise: 1, bob: 560, vx: 0 }); bricks.push(b); x = b.x + b.w + 6000; return;   // 뒤 벽돌은 고래가 도착할 때 제자리로 온다
      }
      i++;
      const gap = 62 + Draw.rnd(i + 4) * 26 + (L.leap ? 22 : 0); y -= [34, 58, -26, 66, 20][i % 5];
      const b = makeBrick(w, x + gap, y, 20 + i * 17, L.cell); b.slow = Math.max(1, b.keys.length / 8);   // 긴 낱말은 그만큼 시간을 더 준다
      b.safe = (i + 1) % 5 === 0; b.melt = !!(L.melt && L.melt.at.includes(i)); bricks.push(b); x = b.x + b.w;
    });
  }
  const standX = b => b.x + b.w - 58;
  const top = b => b.y + (b.bob || 0) - (b.grow || 0) * Draw.CAP;   // 산양이 서는 높이
  const next = () => bricks[pos + 1];
  const target = () => bricks.find(b => !b.done);

  function reset() {
    build(); pos = 0; checkpoint = 0; state = 'stand'; stateT = 0; parts = []; slow = 1; hold = 0; rest = 0; grace = 0; idle = 0; beat = 0; tickAt = 0; night = 0; prog = 0; ride = null; lit = Array(7).fill(0); starA = 0; said = false;
    stat = { ok: 0, bad: 0, close: 0, fall: 0, star: 0, time: 0 };
    goat = { x: standX(bricks[0]), y: 0, sq: 1, rot: 0, look: 0, fear: 0, air: false, vy: 0, happy: false, shout: false, hat: true };
    cam = { x: 0, y: 0, vx: 0, vy: 0 }; Object.assign(cam, focus());
    $('result').hidden = true; if (L.theme === 'ice') bricks[1].help = true;
    guide(L.theme === 'sea' ? '낱말을 칠수록 물방울이 커져요. 다 치면 둥실 건너가요' : L.theme === 'moon' ? '띄어쓰기 자리에서는 스페이스를 눌러요' : L.theme === 'ice' ? '쌍자음은 시프트를 누른 채로 쳐요' : L.theme === 'maple' ? '낱말을 치면 통나무가 되고 버섯이 돋아요' : '벽돌에 적힌 낱말을 치면 돌이 되어 건너갈 수 있어요');
    $('starName').textContent = L.event.label; pegs(); hud();
  }

  function guide(text, event) { const g = $('guide'); g.textContent = text; g.classList.toggle('event', !!event); g.classList.remove('gone', 'side'); }

  /* ── 구름고래: 등에 타고 별 일곱 개를 켠다. 떨어지지 않는 쉬는 구간 ── */
  function startRide(b) {
    if (b.ride === 'carpet') {
ride = { b, i: 0, n: 6, end: false, fly: 0, part: Draw.BIRD.map(q => ({ g: 0, leaf: q.map(() => 0), rgb: Draw.shades('#e2402c') })),
        rounds: [...L.event.pairs].sort(() => Math.random() - .5).map(p => ({ t: 0, two: (Math.random() < .5 ? p : [...p].reverse()).map(([w, col], u) => Object.assign(makeBrick(w, 0, 0, 1), { col, a: 0, k: .7, x: standX(b) + 700, y: b.y + (u ? 84 : -150) })) })) };
      state = 'ride'; stateT = 0; Sound.wind(); guide('마음에 드는 깃털 색을 골라 치면 노을새가 자라요', true); return;
    }
    if (b.ride === 'sled') {
      const words = lineWords(b, L.event.words);
      const sky = words.flatMap(w => w.keys.map(() => ({ a: 0, on: false, col: w.col })));
      ride = { b, i: 0, n: 6, end: false, fly: 0, words, orbs: [], sky,
        hit: o => { const i = o.at + o.n; shoot(o.col, (W, H) => { const x = (i + .5) / sky.length * W; return { x, y: Draw.auroraY(x, H, clock, 0) - 40 }; }, () => { sky[i].on = true; sky[i].a = 1.9; }); Sound.glow(o.n, ride.i); },
        tick: dt => { for (const s of sky) s.a += ((s.on ? 1 : 0) - s.a) * Math.min(1, dt * 2.2); } };
      state = 'ride'; stateT = 0; Sound.jingle(); guide('한 글쇠마다 오로라 빛줄기가 하나씩 켜져요', true); return;
    }
    if (b.ride === 'turtle') {
      const words = lineWords(b, [...L.event.words].sort(() => Math.random() - .5).slice(0, 6).map(w => [w, '#fff0a8'])), part = words.map(() => ({ g: 0, lit: 0, u: 0 }));
      words.forEach(w => { w.shut = 0; });
      ride = { b, i: 0, n: 6, end: false, fly: 0, words, orbs: [], palace: part,
        hit: o => { const p = ride.i, k = o.n, n = o.keys.length; for (let q = 0; q < 3; q++) shoot('#fff0a8', (W, H) => Draw.lampAt(p, (k + (q + .5) / 3) / n, W, H), () => { part[p].lit = Math.max(part[p].lit, (k + 1) / n); part[p].g = part[p].lit; }, q * .09); Sound.pearl(k + p); },
        tick: dt => { for (const p of part) p.u += ((p.g >= .999 ? 1 : p.g * .35) - p.u) * Math.min(1, dt * 2.6); for (const o of words) { const open = o.n === 0 || o.help || o.done || idle > 1.6; o.shut += ((open ? 0 : 1) - o.shut) * Math.min(1, dt * 9); } } };
      state = 'ride'; stateT = 0; Sound.whale(); guide('조개가 닫히면 낱말을 기억해서 쳐요', true); return;
    }
    if (b.ride === 'rocket') {
      const words = lineWords(b, L.event.words.map((w, i) => [w, Draw.TC[i % 5]])), tiles = words.map(() => ({ g: 0, u: 0 }));   // 낱말 하나 = 로켓 그림 한 부분
      ride = { b, i: 0, n: words.length, end: false, fly: 0, words, orbs: [], tiles, bits: [], wait: true,
        hit: o => { ride.bits.push({ i: ride.i, g: (o.n + 1) / o.keys.length, t: 0, x: o.x - 40, y: o.y, col: o.col }); Sound.clank(o.at + o.n); },
        tick: dt => {
          for (const k of ride.bits) { k.t += dt / .38; if (k.t >= 1) { const p = tiles[k.i]; p.g = Math.max(p.g, k.g); if (k.g === 1) burst(b.x + 130, b.y + Draw.PART[k.i][3] * .74, 14, 'spark'); } }
          ride.bits = ride.bits.filter(k => k.t < 1);
          for (const p of tiles) p.u += (p.g - p.u) * Math.min(1, dt * 7);
        } };
      state = 'ride'; stateT = 0; Sound.jingle(); guide('글쇠를 칠 때마다 로켓이 그려져요', true); return;
    }
    const pool = [...L.event.stars].sort(() => Math.random() - .5).slice(0, 6);
    ride = { b, i: 0, n: 7, end: false, stars: ['별', ...pool].map((w, i) => Object.assign(makeBrick(w, 0, 0, i), { a: 0, k: .4, t: 0, x: standX(b) + 700, y: b.y - 150 })) };
    state = 'ride'; stateT = 0; Sound.whale(); guide('별의 글자를 치면 하늘에 별이 켜져요', true);
  }
  function pressStar(j) {
    const s = ride.stars[ride.i]; if (!s || ride.end) return;
    idle = 0;
    if (j !== s.keys[s.n]) { s.wob = 1; if (rest > 0) return; rest = TYPO_REST; stat.bad++; s.help = true; Sound.tick(); return; }
    s.n++; stat.ok++; s.help = false; rest = 0; Sound.glint(s.n - 1);
    if (s.n === s.keys.length) { s.fly = .001; stat.star++; Sound.star(ride.i); goat.happy = true; goat.hop = 1; burst(s.x, s.y, 12, 'spark'); nextStar(); }
  }
  function nextStar() { ride.i++; idle = 0; $('guide').classList.add('gone'); if (ride.i >= ride.n) ride.last = .001; }
  function endRide() {
    if (ride.tiles) { ride.tiles.forEach(p => { p.g = p.u = 1; }); ride.end = true; ride.full = true; ride.fly = .001; $('guide').classList.add('gone'); Sound.launch(); return; }   // 로켓은 발사!
    const b = ride.b; ride.end = true; ride.dest = b.x + (b.ride === 'whale' ? 950 : 1250); ride.full = stat.star === ride.n;
    const n = bricks[pos + 1], shift = ride.dest + b.w + 90 - n.x;   // 남은 벽돌을 고래가 도착할 곳으로 옮긴다
    for (let i = pos + 1; i < bricks.length; i++) bricks[i].x += shift;
    if (b.ride === 'turtle') { guide(ride.full ? '용궁에 불이 다 켜졌어요!' : stat.star ? `진주 ${stat.star}개를 찾았어요!` : '진주는 다음에 또 만나요', true); if (ride.full) { Sound.palace(); ride.fly = .001; goat.happy = true; } $('guide').classList.add('side'); return; }
    if (b.ride === 'sled') { guide(ride.full ? '온 하늘에 오로라가 켜졌어요!' : stat.star ? `오로라 ${stat.star}줄기를 켰어요!` : '오로라는 다음에 또 만나요', true); if (ride.full) { Sound.aurora(); ride.fly = .001; goat.happy = true; } Sound.jingle(); return; }
    if (b.ride === 'carpet') { guide(ride.full ? '노을새가 날아올라요!' : stat.star ? `깃털 ${stat.star}개를 모았어요!` : '노을새는 다음에 또 만나요', true); if (ride.full) { Sound.bird(); ride.fly = .001; goat.happy = true; } else Sound.wind(); $('guide').classList.add('side'); return; }
    guide(ride.full ? '북두칠성 완성!' : stat.star ? `별 ${stat.star}개를 켰어요!` : '별은 다음에 또 만나요', true);
    if (ride.full) Sound.dipper(); Sound.spout(); ride.spout = 1.4;
  }
  function stepRide(dt) {
    const b = ride.b, v = b.ride === 'rocket' ? 0 : ride.end ? Math.min(330, (ride.dest - b.x) * 1.7) : 110, dx = b.vx * dt;
    b.vx += (v - b.vx) * Math.min(1, dt * 1.6); b.x += dx; goat.x += dx;
    for (const p of parts) p.x += dx;
    goat.hop = Math.max(0, (goat.hop || 0) - dt * 2.4); if (!goat.hop && !ride.full) goat.happy = false;
    const h = Math.sin(goat.hop * Math.PI) * 34; goat.y = top(b) + b.sink - h; goat.air = h > 6; goat.vy = 0; goat.look = -.12;
    ({ whale: stepStars, carpet: stepFeathers, sled: stepAurora, turtle: stepAurora, rocket: stepAurora })[b.ride](b, dx, dt, Math.max(4, secs));
    if (ride.last && !ride.end) { ride.last += dt; if (ride.last > 1) endRide(); }
    if (ride.end && !ride.tiles && ride.dest - b.x < 3) { b.x = ride.dest; b.alt = 0; goat.x = standX(b); goat.air = false; goat.happy = false; state = 'stand'; stateT = 0; idle = 0; $('guide').classList.add('gone'); }
  }
  function stepStars(b, dx, dt, life) {
    const cur = ride.stars[ride.i];
    ride.stars.forEach((s, i) => {
      s.x += dx; if (s.fly || s.miss) return;
      const q = i - ride.i, tx = standX(b) + 215 + q * 215, ty = b.y - 150 - q * 34 + Math.sin(clock * 1.6 + i) * 6, e = Math.min(1, dt * 4.5);
      s.x += (tx - s.x) * e; s.y += (ty - s.y) * e; s.k += ((q ? .5 : 1) - s.k) * e; s.a += ((q > 2 ? 0 : q ? .5 : 1) - s.a) * e;
    });
    if (cur && stateT > 1) { idle += dt; if (idle > 2.5) cur.help = true; if (cur.n || ride.i || idle > 4) cur.t += dt / life; if (cur.t >= 1) { cur.miss = true; nextStar(); } }
    for (const s of ride.stars) {
      if (s.miss) { s.y += 90 * dt; s.a = Math.max(0, s.a - dt * 1.4); }
      if (s.fly) s.fly = Math.min(1, s.fly + dt * 1.5);
      fillCells(s, dt);
    }
    ride.stars.forEach((s, i) => { if (s.fly >= 1) lit[i] = 1; });
    if (ride.spout > 0) { ride.spout -= dt; for (let i = 0; i < 3; i++) spray(b.x + b.w / 2 + 330, b.y + b.bob + 60); }
  }
  function fillCells(s, dt) { let n = s.n; for (const k of s.cells) { k.f += (clamp(n / k.keys.length, 0, 1) - k.f) * Math.min(1, dt * 20); n -= k.keys.length; } s.wob = Math.max(0, (s.wob || 0) - dt * 3.5); }

  /* ── 낙엽 양탄자: 두 깃털 색 가운데 하나를 골라 치면 하늘의 노을새가 자란다 ── */
  function pressFeather(j) {
    const r = ride.rounds[ride.i]; if (!r || ride.end) return;
    idle = 0;
    const o = r.pick || r.two.find(q => q.keys[0] === j);
    if (!o || o.keys[o.n] !== j) { const w = r.pick ? [r.pick] : r.two; w.forEach(q => { q.wob = 1; }); if (rest > 0) return; rest = TYPO_REST; stat.bad++; r.help = true; Sound.tick(); return; }
    r.pick = o; o.n++; stat.ok++; r.help = false; rest = 0; Sound.glint(o.n - 1); ride.part[ride.i].rgb = Draw.shades(o.col);
    if (o.n === o.keys.length) { o.done = true; stat.star++; Sound.pick(ride.i); goat.happy = true; goat.hop = 1; nextStar(); }
  }
  function stepFeathers(b, dx, dt, life) {
    const cur = ride.rounds[ride.i];
    const goal = ride.end || !cur || !cur.pick ? 0 : cur.pick === cur.two[0] ? -40 : 34;   // 고른 쪽으로 천천히 기운다
    b.alt += (goal - b.alt) * Math.min(1, dt * 2.6);
    if (cur && stateT > 1) { idle += dt; if (idle > 3) cur.help = true; if (cur.pick || ride.i || idle > 4) cur.t += dt / life; if (cur.t >= 1) { cur.pick = null; nextStar(); } }
    ride.rounds.forEach((r, i) => {
      const p = ride.part[i]; p.g = r.pick ? r.pick.n / r.pick.keys.length : 0;
      if (r.pick) p.from = r.pick;
      p.leaf.forEach((f, q) => { const on = (q * 7 % p.leaf.length) / p.leaf.length < p.g; p.leaf[q] = clamp(f + (on ? dt : -dt) * (.75 + (q % 5) * .09), 0, 1); });   // 한 글쇠마다 그만큼의 낙엽이 날아간다
      r.two.forEach((o, u) => {
        o.x += dx; fillCells(o, dt); const e = Math.min(1, dt * 4.5);
        if (i < ride.i) { if (!o.done) { o.x -= 260 * dt; o.y += 70 * dt; } o.a = Math.max(0, o.a - dt * (o.done ? 3.4 : 2.4)); return; }
        if (i > ride.i) return;
        o.x += (standX(b) + 280 - o.x) * e; o.y += (b.y + (u ? 84 : -150) + Math.sin(clock * 1.5 + u * 2) * 5 - o.y) * e;
        o.a += ((r.pick && r.pick !== o ? .3 : 1) - o.a) * e; o.k += ((r.pick === o ? 1.08 : r.pick ? .85 : 1) - o.k) * e;
      });
    });
    if (ride.fly) {
      ride.fly += dt;
      if (ride.fly > 1.3 && Math.random() < dt * 40) { const s = Draw.birdSpot(1280, 720), u = ride.fly - 1.3; burst(cam.x - 614 + s.x + u * 70 + u * u * 62 - 160, cam.y - 432 + s.y - u * 24, 1, 'maple', .5); }   // 지나간 자리에 흩날리는 낙엽
    }
  }
  function lineWords(b, list) { let at = 0; return list.map(([w, col]) => { const o = Object.assign(makeBrick(w, 0, 0, 1), { col, a: 0, k: .5, t: 0, at, x: standX(b) + 760, y: b.y - 96 }); at += o.keys.length; return o; }); }
  function shoot(col, to, done, wait = 0) { ride.orbs.push({ t: -wait, col, to, done, x: goat.x + 30, y: goat.y - 95 }); }
  /* ── 썰매·거북이·로켓: 낱말을 차례로 치고, 글쇠마다 ride.hit 이 화면을 채운다 ──
     별빛썰매: 글쇠 하나가 오로라 빛줄기 하나 ── */
  function pressAurora(j) {
    const o = ride.words[ride.i]; if (!o || ride.end) return;
    idle = 0;
    if (o.keys[o.n] !== j) { o.wob = 1; if (rest > 0) return; rest = TYPO_REST; stat.bad++; o.help = true; Sound.tick(); return; }
    ride.hit(o, j); o.n++; stat.ok++; o.help = false; rest = 0;
    if (o.n === o.keys.length) { o.done = true; stat.star++; Sound.chord(ride.i); goat.happy = true; goat.hop = 1; nextStar(); }
  }
  function stepAurora(b, dx, dt, life) {
    const cur = ride.words[ride.i];
    if (cur && stateT > 1) { idle += dt; if (idle > 2.5) cur.help = true; if (!ride.wait && (cur.n || ride.i || idle > 4)) cur.t += dt / (life * 1.3); if (cur.t >= 1) nextStar(); }   // 시간이 다 돼도 켠 빛은 그대로 남는다
    ride.words.forEach((o, i) => {
      o.x += dx; fillCells(o, dt); const e = Math.min(1, dt * 4.5), q = i - ride.i;
      if (q < 0) { o.a = Math.max(0, o.a - dt * 3); o.y -= 60 * dt; return; }
      o.x += (standX(b) + (o.cells.length > 4 ? 325 : 285) - o.x) * e; o.y += (b.y - 96 + q * 118 + Math.sin(clock * 1.5 + i) * 4 - o.y) * e; o.k += ((q ? .5 : 1) - o.k) * e; o.a += ((q > (o.shut === undefined ? 1 : 0) ? 0 : q ? .5 : 1) - o.a) * e;
    });
    for (const o of ride.orbs) { o.x += dx; o.t += dt / .42; if (o.t >= 1) o.done(); }
    ride.orbs = ride.orbs.filter(o => o.t < 1);
    ride.tick(dt);
    if (ride.fly) ride.fly += dt;
    if (ride.tiles && ride.fly > 8.4) win();
  }
  function spray(x, y) { const life = .8 + Math.random() * .5; parts.push({ x, y, vx: (Math.random() - .5) * 170, vy: -330 - Math.random() * 190, g: 560, rot: 0, vr: 0, size: 5 + Math.random() * 7, life, max: life, kind: 'dust', col: Math.random() < .3 ? '#ffe28a' : '#e8f4ff' }); }

  /* ── 위쪽 진행 막대와 시간 조절 ── */
  function pegs() {
    document.querySelectorAll('.peg').forEach(p => p.remove());
    bricks.forEach((b, i) => { if (i && b.safe && !b.ride) { const e = document.createElement('i'); e.className = 'peg'; e.style.left = i / (bricks.length - 1) * 100 + '%'; e.dataset.i = i; $('rail').append(e); } });
  }
  function hud() {
    $('done').style.width = pos / (bricks.length - 1) * 100 + '%';
    document.querySelectorAll('.peg').forEach(p => p.classList.toggle('on', +p.dataset.i <= checkpoint));
    $('secs').textContent = secs + '초';
  }
  function setSecs(v) { secs = clamp(v, MIN, MAX); try { localStorage.setItem('wp.secs', secs); } catch {} hud(); }
  $('less').onclick = () => setSecs(secs - 1); $('more').onclick = () => setSecs(secs + 1);
  $('sound').onclick = e => { Sound.wake(); e.target.textContent = Sound.toggle() ? '소리 켜짐' : '소리 꺼짐'; };
  $('again').onclick = $('home').onclick = () => toMap();
  cv.addEventListener('click', e => { if (mode === 'map') { Sound.wake(); const s = Math.min(innerHeight / 720, innerWidth / 1000); WorldMap.click(e.clientX / s, e.clientY / s, innerWidth / s, innerHeight / s); } });

  /* ── 지도와 단계 오가기 ── */
  function toMap() {
    mode = 'map'; paused = false; $('pause').hidden = true; $('result').hidden = true; document.body.className = 'map'; fade = 1; Draw.setTheme('rock');
    WorldMap.enter(lv, clears); guide('가고 싶은 곳의 이름을 치면 출발해요');
  }
  function start(i) { lv = i; L = LEVELS[i]; mode = 'play'; document.body.className = ''; fade = 1; Draw.setTheme(L.theme); reset(); }
  document.querySelectorAll('#tools button').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));

  /* ── 자판 ── */
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    Sound.wake();
    if (paused && e.code === 'Escape' && !e.repeat) { e.preventDefault(); return toMap(); }
    if (paused) { if (!e.repeat && !/Shift|Hangul|Lang/i.test(e.code + e.key)) { paused = false; $('pause').hidden = true; } e.preventDefault(); return; }
    if (e.code === 'ArrowUp' || e.code === 'ArrowRight') { setSecs(secs + 1); return e.preventDefault(); }
    if (e.code === 'ArrowDown' || e.code === 'ArrowLeft') { setSecs(secs - 1); return e.preventDefault(); }
    if (mode === 'map') {
      if (e.code === 'Backspace') { e.preventDefault(); WorldMap.erase(); }
      const j = !e.repeat && Hangul.fromKey(e.code, e.shiftKey); if (j) { e.preventDefault(); WorldMap.press(j); } return;
    }
    if (state === 'win') { if (e.code === 'Enter' && stateT > 1) { e.preventDefault(); toMap(); } return; }
    if (e.code === 'Backspace' && state === 'ride' && ride.rounds) { const r = ride.rounds[ride.i]; if (r && r.pick) { r.pick.n = 0; r.pick = null; } }   // 마음이 바뀌면 다시 고른다
    if (e.code === 'Escape') { pause(); return; }
    if (/^(Space|Backspace|Tab|Slash|Quote)$/.test(e.code)) e.preventDefault();
    if (e.repeat) return;
    const j = Hangul.fromKey(e.code, e.shiftKey);
    if (j) { e.preventDefault(); press(j); }
  });
  function pause() { if (state !== 'win') { paused = true; $('pause').hidden = false; } }
  addEventListener('blur', () => { if (mode === 'play' && stat.ok) pause(); });

  function press(j) {
    if (state === 'fall') return;
    if (j === ' ') { const q = state === 'ride' ? (ride.words || [])[ride.i] : target(); if (!q || q.keys[q.n] !== ' ') return; }   // 띄어쓰기가 아닌 곳의 스페이스는 못 본 척한다
    if (state === 'ride') return ride.stars ? pressStar(j) : ride.words ? pressAurora(j) : pressFeather(j);
    const b = target(); if (!b) return;
    idle = 0;
    if (b.ride && (b !== next() || b.rise > .3)) return;   // 고래는 떠오른 다음에 부른다
    // 한 벽돌 앞까지만 미리 칠 수 있다
    if (bricks.indexOf(b) > pos + 2) return;
    if (j !== b.keys[b.n]) {
      if (rest > 0) { b.wob = 1; return; }
      rest = TYPO_REST; stat.bad++; b.dmg = Math.min(1, b.dmg + TYPO); b.wob = 1; b.help = true;
      const p = cellAt(b); burst(p.x, p.y, 7, 'glass'); Sound.crack(); return;
    }
    $('guide').classList.add('gone');
    b.n++; stat.ok++; b.help = false; rest = 0;
    Sound.stroke(b.n - 1);
    let left = b.n, i = 0; while (i < b.cells.length && left >= b.cells[i].keys.length) left -= b.cells[i++].keys.length;
    const p = cellAt(b, left ? i : i - 1);
    burst(p.x, p.y + 40, 4, 'stone', .6); if (L.leap && L.leap.bubble) Sound.bubble(b.n);
    if (!left) { const k = b.cells[i - 1]; k.pop = 1; Sound.syllable(); burst(p.x, p.y + 20, 7, 'stone'); }
    if (b.n === b.keys.length) {
      b.done = true; b.flash = 1; b.close = b.dmg >= CLOSE; hold = b.close ? .11 : .045;
      if (b.close) { stat.close++; slow = .35; }
    }
  }
  function cellAt(b, i) {
    if (i === undefined) { let n = b.n; i = 0; while (i < b.cells.length - 1 && n >= b.cells[i].keys.length) n -= b.cells[i++].keys.length; }
    const k = b.cells[i]; return { x: b.x + k.x + k.w / 2, y: b.y + BH / 2 };
  }
  function burst(x, y, n, kind, pow = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = (90 + Math.random() * 260) * pow;
      const life = .45 + Math.random() * .5;
      parts.push({ x: x + (Math.random() - .5) * 50, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130 * pow, g: 900, rot: a, vr: (Math.random() - .5) * 12, size: 3 + Math.random() * 6, life, max: life, kind,
        col: kind === 'glass' ? 'rgba(220,246,250,.9)' : kind === 'leaf' ? ['#e8602c', '#f3b83a', '#71a446', '#fff8e6'][i % 4] : kind === 'maple' ? Draw.CROWN[i % 5] : kind === 'stone' && L.theme !== 'rock' ? (L.theme === 'sea' ? ['#dd7f72', '#ffd9c4', '#93405a'] : L.theme === 'moon' ? ['#8f88b4', '#efe3a6', '#d9d3ee'] : L.theme === 'ice' ? ['#e6f5fb', '#8fc3de', '#ffffff'] : ['#a56a38', '#7c4a28', '#d9a468'])[i % 3] : kind === 'spark' ? ['#ffe07a', '#fff8e6'][i % 2] : ['#a19b8d', '#7b766d', '#c4bcab'][i % 3] });
    }
  }
  function drop(x, y) { const a = Math.random() * 6.28, life = .5 + Math.random() * .5; parts.push({ x: x + Math.cos(a) * 50, y: y + Math.sin(a) * 46, vx: Math.cos(a) * 130, vy: Math.sin(a) * 90 - 60, g: -120, rot: 0, vr: 0, size: 4 + Math.random() * 7, life, max: life, kind: 'ring', col: '#ffffff' }); }
  function dust(x, y, n, p) { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, life = .35 + Math.random() * .35; parts.push({ x, y: y - 4, vx: s * (70 + Math.random() * 260) * p, vy: -Math.random() * 60, g: -20, rot: 0, vr: 0, size: 7 + Math.random() * 12, life, max: life, kind: 'dust', col: '#efe6d2' }); } }
  function say(text, x, y, size, col) { parts.push({ kind: 'text', text, x, y, vx: 0, vy: -70, g: 40, rot: -.05, vr: 0, size, col, life: .95, max: .95 }); }

  /* ── 움직임 ── */
  function leap() {
    const b = next(); state = 'leap'; stateT = 0; goat.air = true;
    b.from = { x: goat.x, y: goat.y }; const J = L.leap || { T: .4, H: 92 }; b.T = J.T * (b.close ? 1.35 : 1); b.H = J.H * (b.close ? 1.5 : 1);
    dust(goat.x, goat.y, 6, .5); Sound.leap(b.close); if (J.bubble) Sound.pop(); $('guide').classList.add('gone');
    goat.fear = 0;
  }
  function land() {
    const old = bricks[pos], b = next(); pos++;
    goat.x = standX(b); goat.y = top(b); goat.rot = 0; goat.air = false; goat.sq = .55; goat.vy = 0; state = 'stand'; stateT = 0; grace = 0; idle = 0; beat = 0; tickAt = 0;
    b.sink = b.close ? 24 : 15; b.dmg = 0; old.foot = 0;
    if (!old.safe) { old.drop = .15; }   // 지나온 벽돌은 떨어져 내린다
    Sound.thud(b.close ? 1 : .8);
    dust(goat.x, goat.y, b.close ? 20 : 12, b.close ? 1.4 : 1); burst(goat.x, goat.y + 20, b.close ? 14 : 7, 'stone');
    goat.slip = L.theme === 'ice' && !b.ride ? Math.min(84, b.w - 96) : 0; if (goat.slip) { goat.x -= goat.slip; Sound.slide(); }
    if (b.grow) { Sound.boing(); burst(goat.x, goat.y + 20, 5, 'maple', .7); }
    if (b.close) { say('아슬아슬!', goat.x - 20, goat.y - 185, 66, '#e8602c'); Sound.close(); }
    else if (L.leap) { say(L.leap.bubble ? '퐁!' : '사뿐', goat.x - 96, goat.y - 88, 46, L.leap.bubble ? '#17333f' : '#4b4585'); if (L.leap.bubble) { Sound.pop(); for (let q = 0; q < 9; q++) drop(goat.x, goat.y - 50); } }
    else say(goat.slip ? '쭈욱' : b.grow ? '통!' : '쿵', goat.x - (b.grow ? 118 : 92), goat.y - (b.grow ? 104 : 84), 46, '#17333f');
    if (b.ride) { checkpoint = pos; hud(); return startRide(b); }
    if (b.safe) { checkpoint = pos; Sound.flag(); burst(b.x + 40, b.y - 100, 26, 'leaf', 1.3); goat.happy = true; }
    hud();
    if (pos === bricks.length - 1) win();
  }
  function crumble() {
    const b = next(), foot = bricks[pos];
    for (let i = 0; i < 26; i++) burst(b.x + Math.random() * b.w, b.y + Math.random() * BH, 1, 'glass', 1.2);
    Sound.shatter(); grace = 0;
    if (foot.safe) { restore(b); b.wob = 1; say('다시!', b.x + b.w / 2, b.y - 40, 50, '#17333f'); return; } // 깃발 바위는 무너지지 않는다
    b.gone = true; foot.gone = true;
    for (let i = 0; i < 26; i++) burst(foot.x + Math.random() * foot.w, foot.y + Math.random() * BH, 1, 'stone', 1);
    state = 'fall'; stateT = 0; goat.air = true; goat.vy = -260; stat.fall++; Sound.fall();
  }
  function restore(b) { b.n = 0; b.dmg = 0; b.done = false; b.gone = false; b.help = false; b.close = false; b.grow = 0; b.drop = 0; b.dy = 0; b.vy = 0; b.foot = 0; b.sink = 0; b.cells.forEach(k => { k.f = 0; k.pop = 0; }); }
  function respawn() {
    for (let i = checkpoint + 1; i < bricks.length; i++) restore(bricks[i]);
    pos = checkpoint; const b = bricks[pos];
    Object.assign(goat, { x: standX(b), y: b.y - 330, rot: 0, vy: 0, air: true, fear: 0 }); state = 'drop'; stateT = 0; hud();
  }
  function win() {
    if (ride && ride.tiles) { Draw.setTheme('rock'); goat.hat = false; fade = 1; night = 0; }
    $('result').querySelector('h2').textContent = L.done || '꼭대기 도착!';
    clears[lv] = 1; try { localStorage.setItem('wp.clear', JSON.stringify(clears)); } catch {}
    state = 'win'; stateT = 0; goat.happy = true; goat.shout = true; Sound.win();
    const m = Math.floor(stat.time / 60), s = Math.round(stat.time % 60);
    $('rTime').textContent = (m ? m + '분 ' : '') + s + '초'; $('rAcc').textContent = Math.round(stat.ok / (stat.ok + stat.bad) * 100) + '%';
    $('rStar').textContent = stat.star + '개';
    $('rClose').textContent = stat.close + '번'; $('rFall').textContent = stat.fall + '번';
    setTimeout(() => { if (state === 'win') $('result').hidden = false; }, 1100);
  }
  function focus() {
    // 탈것으로 뛰는 순간부터 탈것을 본다(다음 벽돌은 아직 멀리 치워져 있어서 보면 안 된다)
    const on = state === 'ride' ? ride.b : state === 'leap' && next().ride ? next() : null;
    if (on) return { x: on.x + on.w / 2 + 150, y: on.y + ({ whale: 20, turtle: 20, rocket: 40 }[on.ride] || -20) };
    const at = state === 'leap' ? pos + 1 : pos;   // 뛰는 순간 이미 다음 자리를 본다
    const b = bricks[Math.min(at + 1, bricks.length - 1)], a = bricks[at];
    if (at === bricks.length - 1) return { x: a.x + a.w / 2, y: a.y - 125 };
    return { x: lerp(standX(a), b.x + b.w / 2, .68), y: lerp(a.y, b.y, .6) };
  }

  function step(dt, raw) {
    clock += dt; stateT += dt; rest = Math.max(0, rest - dt);
    const b = next(), foot = bricks[pos];
    for (const k of bricks) if (k.ride) {
      if (k === b && state === 'stand') {
        if (!said) { said = true; if (k.ride === 'whale') { Sound.whale(); guide('구름고래가 나타났어요! 이름을 불러 보세요', true); k.spout = 1; } else { if (k.ride === 'turtle') { Sound.whale(); guide('왕거북이가 왔어요! 이름을 불러 보세요', true); } else if (k.ride === 'rocket') { Sound.jingle(); guide('이제 로켓을 만들어 집으로 돌아가요', true); } else if (k.ride === 'sled') { Sound.jingle(); guide('별빛썰매가 왔어요! 이름을 부르면 탈 수 있어요', true); } else { Sound.wind(); guide('가을바람을 부르면 낙엽 양탄자를 탈 수 있어요', true); } } }
        k.rise = Math.max(0, k.rise - dt / 1.9);
      }
      if (k.spout > 0 && k.rise < .35) { k.spout -= dt; if (k.spout > .05) spray(k.x + k.w / 2 + 330, k.y + k.bob + 60); }
      const far = k.rise * k.rise * (3 - 2 * k.rise);   // 고래와 양탄자는 아래에서, 썰매는 오른쪽에서 온다
      k.away = k.ride === 'sled' ? far * 1150 : 0; k.bob = k.ride === 'sled' ? Math.sin(clock * 2.3) * 2.5 : far * 560 + Math.sin(clock * 1.1) * 7 + k.alt;
    }
    if (state === 'ride') stepRide(dt);
    const dark = state === 'ride' && !ride.tiles && !(ride.palace && ride.fly > .6) && !(ride.end && ride.dest - ride.b.x < (ride.fly || ride.words ? 60 : 330));
    night += ((dark ? 1 : 0) - night) * Math.min(1, dt * 1.5); starA += ((state === 'ride' ? 1 : 0) - starA) * Math.min(1, dt * 2);
    document.body.classList.toggle('night', L.theme === 'moon' && state !== 'win');
    prog += (pos / (bricks.length - 1) - prog) * Math.min(1, dt * 1.2);
    if (stat.ok && state !== 'win') stat.time += raw;
    goat.sq += (1 - goat.sq) * Math.min(1, dt * 13);
    if (state === 'stand') {
      const hop = foot.grow && stateT < .52 ? (stateT < .32 ? 38 * Math.sin(stateT / .32 * Math.PI) : 13 * Math.sin((stateT - .32) / .2 * Math.PI)) : 0;   // 버섯 위에서 통통
      if (goat.slip) { goat.slip = Math.max(0, goat.slip - dt * (70 + goat.slip * 5)); goat.x = standX(foot) - goat.slip; if (Math.random() < dt * 40) dust(goat.x - 20, goat.y, 1, .4); }
      goat.y = top(foot) + foot.sink - hop; goat.air = hop > 14; goat.vy = 0; if (stateT > .7) goat.happy = false;
      if (b.done) { goat.sq = .8; leap(); }
      else {
        const run = !foot.safe || b.n > 0 || b.dmg > 0;   // 깃발에서는 첫 글쇠를 칠 때까지 기다려 준다
        if (run) b.dmg = Math.min(1, b.dmg + dt / (b.melt ? Math.max(2.2, secs * .6) : secs * b.slow));
        idle += dt; if (idle > 2.5) b.help = true;
        goat.fear = clamp((b.dmg - .5) / .4, 0, 1); foot.foot = foot.safe ? 0 : b.dmg;
        goat.look = Math.sin(clock * 1.7) * .04 + .06;
        if (b.dmg > tickAt + .14) { tickAt = b.dmg; Sound.tick(); if (!foot.safe) burst(foot.x + Math.random() * foot.w, foot.y + BH, 2, 'stone', .3); }
        if (b.dmg > .66) { beat -= dt; if (beat <= 0) { Sound.heart(); beat = lerp(.75, .42, (b.dmg - .66) / .34); } }
        if (b.dmg >= 1) { grace += dt; if (grace >= LAST_CHANCE) crumble(); }
      }
    } else if (state === 'leap') {
      const p = Math.min(1, stateT / b.T), f = b.from, tx = standX(b);
      goat.x = lerp(f.x, tx, p); const py = goat.y; goat.y = lerp(f.y, top(b), p) - Math.sin(p * Math.PI) * b.H;
      goat.vy = (goat.y - py) / Math.max(dt, .001); goat.sq = 1.1 - p * .08; goat.look = -.15 + p * .4;
      goat.rot = lerp(-.12, .08, p);
      if (p >= 1) land();
    } else if (state === 'fall') {
      goat.vy += (L.leap ? 900 : 1500) * dt; goat.y += goat.vy * dt; goat.rot += dt * 3.2; goat.fear = 1; if (stateT > 1.05) respawn();
    } else if (state === 'drop') {
      goat.vy += 1500 * dt; goat.y += goat.vy * dt; if (goat.y >= top(foot)) { goat.y = top(foot); goat.air = false; goat.sq = .6; state = 'stand'; stateT = 0; idle = 0; tickAt = 0; Sound.thud(.6); dust(goat.x, goat.y, 9, .8); }
    } else if (state === 'win' && ride && ride.tiles) {
      goat.hop = 0;
    } else if (state === 'win') {
      const h = Math.abs(Math.sin(stateT * 5)) * 46; goat.y = foot.y - h; goat.air = h > 12; goat.vy = 0;
      if (Math.random() < dt * 9) burst(foot.x + Math.random() * foot.w, foot.y - 240, 3, 'leaf', 1);
    }
    for (const k of bricks) {
      let n = k.n; for (const q of k.cells) { const goal = clamp(n / q.keys.length, 0, 1); n -= q.keys.length; q.f += (goal - q.f) * Math.min(1, dt * 24); if (goal === 1 && q.f > .97) q.f = 1; q.pop = Math.max(0, q.pop - dt * 5); }
      if (k.done && !k.safe && L.theme === 'maple') k.grow = Math.min(1, (k.grow || 0) + dt * 4);
      k.flash = Math.max(0, k.flash - dt * 3.5); k.wob = Math.max(0, (k.wob || 0) - dt * 3.5); k.sink += (0 - k.sink) * Math.min(1, dt * 9);
      if (k.drop) { k.drop += dt; if (k.drop > .5) { k.vy = (k.vy || 0) + 900 * dt; k.dy = (k.dy || 0) + k.vy * dt; if (k.dy > 900) { k.gone = true; k.drop = 0; } } }
    }
    parts = parts.filter(p => { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; return p.life > 0; });
    const f = focus(), w = state === 'fall' || state === 'drop' ? 3.5 : 5.5;
    for (const [q, v] of [['x', 'vx'], ['y', 'vy']]) {
      cam[v] += ((f[q] - cam[q]) * w * w - cam[v] * 2 * w) * raw; cam[q] += cam[v] * raw;
    }
  }

  const plain = j => ({ 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ', 'ㅒ': 'ㅐ', 'ㅖ': 'ㅔ' })[j] || '';   // 쌍자음이면 시프트와 함께 누를 글쇠
  let endBrick = null; const makeEnd = () => { if (!endBrick) { endBrick = makeBrick('우리집', 0, 0, 12); endBrick.cells.forEach(k => { k.f = 1; }); } return endBrick; };
  function render() {
    const dpr = Math.min(2, devicePixelRatio || 1), pw = Math.round(innerWidth * dpr), ph = Math.round(innerHeight * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const s = Math.min(ph / 720, pw / 1000), W = pw / s, H = ph / s;
    c.setTransform(s, 0, 0, s, 0, 0);
    if (mode === 'map') { WorldMap.render(c, W, H); return veil(W, H); }
    if (ride && ride.tiles && state === 'win') {   // 마지막 장면
      Draw.ending(c, W, H, stateT);
      const p = makeEnd(), x = W * .43, y = H * .74, h = Math.abs(Math.sin(stateT * 4.6)) * 44;
      c.save(); c.translate(x, y); Draw.pillar(c, p.w, p.seed); Draw.flag(c, 30, true, clock); Draw.brick(c, p); c.restore();
      c.save(); c.translate(x - 88, y + 46); c.scale(.42, .42); Draw.rocket(c, ride.tiles, clock, 0, false); c.restore();
      Draw.goat(c, { x: x + p.w - 74, y: y - h, sq: 1, rot: 0, look: -.05, fear: 0, air: h > 12, vy: 0, happy: true, shout: true }, clock);
      Draw.frontClouds(c, W, H, { x: stateT * 14, y: 0 }, .85, clock, 0); return veil(W, H);
    }
    if (ride && ride.tiles && ride.fly > 4.2) { Draw.voyage(c, W, H, clamp((ride.fly - 4.2) / 4.1, 0, 1), ride.tiles, clock); const k = ride.fly < 4.9 ? 1 - (ride.fly - 4.2) / .7 : ride.fly > 7.6 ? (ride.fly - 7.6) / .7 : 0; if (k > 0) { c.fillStyle = `rgba(255,248,230,${Math.min(1, k)})`; c.fillRect(0, 0, W, H); } return; }
    Draw.sky(c, W, H, cam, prog, clock);
    if (night > .01) Draw.night(c, W, H, night, clock);
    if (starA > .01 && ride && ride.rounds) {
      for (const p of ride.part) if (p.from) { p.sx = p.from.x - cam.x + W * .48; p.sy = p.from.y - 58 - cam.y + H * .6; }
      Draw.bird(c, W, H, ride.part, starA, ride.fly, clock);
    }
    if (starA > .01 && ride && ride.palace) Draw.palace(c, W, H, ride.palace, starA, ride.fly, clock);
    if (starA > .01 && ride && ride.sky) { Draw.aurora(c, W, H, ride.sky, starA, ride.fly > 0, clock); if (ride.fly) Draw.meteors(c, W, H, ride.fly, clock); Draw.lake(c, W, H, ride.sky, starA, ride.fly > 0, clock); }
    if (starA > .01 && ride && ride.stars) Draw.dipper(c, W, H, lit, starA, ride && ride.full && ride.end, clock);
    c.save();
    c.translate(W * .48, H * .6); c.translate(-cam.x, -cam.y);
    const tg = target(), span = W;
    for (const b of bricks) if (b.ride && b.rise < 1 && Math.abs(b.x - cam.x) < span + 700) { c.save(); c.translate(b.x + b.away, b.y + b.bob + b.sink * .6); if (b.ride === 'whale') Draw.whale(c, b.w, clock, night, ride && ride.b === b && ride.end); else if (b.ride === 'turtle') Draw.turtle(c, b.w, clock, ride && ride.b === b && ride.end); else if (b.ride === 'rocket') Draw.pillar(c, b.w, b.seed); else if (b.ride === 'sled') Draw.sled(c, b.w, clock); else Draw.carpet(c, b.w, clock); c.restore(); }
    bricks.forEach((b, i) => {
      if (b.gone || (b.ride && b.rise >= 1) || b.x > cam.x + span || b.x + b.w < cam.x - span) return;
      let dx = Math.sin(clock * 60) * (b.wob || 0) * 9 + (b.away || 0), dy = b.sink + (b.bob || 0) + (b.dy || 0) + (b.safe ? 0 : Math.sin(clock * 1.3 + i) * (i > pos + 1 ? 4 : 0));
      const d = i === pos ? b.foot || 0 : i === pos + 1 ? b.dmg : 0;
      if (d > .6 && !calm) { const q = (d - .6) * 8; dx += (Math.random() - .5) * q; dy += (Math.random() - .5) * q; }
      c.save(); c.translate(b.x + dx, b.y + dy);
      if (b.safe && !b.ride) { Draw.pillar(c, b.w, b.seed); Draw.flag(c, 30, i === 0 || i <= checkpoint, clock, i === bricks.length - 1); }
      if (i > pos + 1 && !b.n) c.globalAlpha = i === pos + 2 ? .6 : .42;
      if (b.melt) Draw.icicles(c, b.w, i === pos ? b.foot || 0 : b.dmg, clock, b.seed);
      if (b.grow) Draw.mushroom(c, b.w - 58, b.grow, i === pos && state === 'stand' && stateT < .52 ? 1 - .3 * Math.cos(stateT * 17) * (1 - stateT / .52) : 1);
      Draw.brick(c, b, i === pos ? { foot: b.foot || 0 } : {}); c.restore();
    });
    for (const p of parts) if (p.kind === 'dust') Draw.particle(c, p);
    if (ride && ride.tiles) {
      const b = ride.b, up = Math.max(0, ride.fly - 1.3), rx = b.x + 130, ry = b.y + b.bob - 4 - up * up * 95;
      if (ride.fly > .7) for (let i = 0; i < 14; i++) { const p = (clock * .8 + i / 14) % 1, s = i % 2 ? 1 : -1; Draw.orb(c, rx + s * p * 250, b.y - 14 - p * 40, 34 + p * 60, '#fff4e0', (1 - p) * .7); }
      c.save(); c.translate(rx, ry); c.scale(.74, .74); Draw.rocket(c, ride.tiles, clock, ride.fly, ride.fly > .55); c.restore();
for (const k of ride.bits) { const p = k.t * k.t * (3 - 2 * k.t), q = Draw.PART[k.i]; Draw.spark(c, lerp(k.x, rx + q[2] * .74, p), lerp(k.y, ry + q[3] * .74, p) - Math.sin(p * Math.PI) * 90, 1.2, k.col, clock); }
      if (ride.fly && ride.fly < .55) { const p = ride.fly / .55; goat.x = lerp(standX(b), rx, p); goat.y = b.y - Math.sin(p * Math.PI) * 90 - p * 140; goat.air = true; }
    }
    if (L.leap && L.leap.bubble && (state === 'leap' || state === 'stand') && next()) { const n = next(), k = state === 'leap' ? 1 : n.ride ? 0 : n.n / n.keys.length; if (k > 0) { goat.puff = (goat.puff || 0) + (k - (goat.puff || 0)) * .2; Draw.bubbleAround(c, goat.x, goat.y, goat.puff, clock); } else goat.puff = 0; }
    if (!(ride && ride.fly > .55 && ride.tiles)) Draw.goat(c, goat, clock);
    if (tg && tg.help && state === 'stand' && tg === next()) {
      const p = cellAt(tg), j = tg.keys[tg.n], sf = plain(j);
      Draw.hint(c, p.x, tg.y + (tg.bob || 0) - 8, j, sf, Math.sin(clock * 60) * (tg.wob || 0) * 6);
    }
    if (ride && state === 'ride' && ride.rounds) ride.rounds.forEach((r, i) => r.two.forEach(o => {
      if (o.a < .01) return;
      c.save(); c.translate(Math.sin(clock * 60) * (o.wob || 0) * 7, 0); Draw.card(c, o, i === ride.i && (!r.pick || r.pick === o) ? 1 - r.t : 1); c.restore();
      if (i === ride.i && r.help && (!r.pick || r.pick === o)) Draw.hint(c, o.x - o.cells.length * 33 - 52, o.y + 84, o.keys[o.n], '', 0);
    }));
    if (ride && state === 'ride' && ride.words) for (let i = ride.words.length - 1; i >= 0; i--) {
      const o = ride.words[i]; if (o.a < .01) continue;
      c.save(); c.translate(Math.sin(clock * 60) * (o.wob || 0) * 7, 0); (o.shut === undefined ? Draw.plate : Draw.clam)(c, o, i === ride.i ? 1 - o.t : 1); c.restore();
      if (i === ride.i && o.help) { let n = o.n, q = 0; while (q < o.cells.length - 1 && n >= o.cells[q].keys.length) n -= o.cells[q++].keys.length; const j = o.keys[o.n], wide = o.cells.map(k => k.ch === ' ' ? 34 : 78), L0 = wide.slice(0, q).reduce((p, v) => p + v, 0) + wide[q] / 2 - wide.reduce((p, v) => p + v, 0) / 2; Draw.hint(c, o.x + L0, o.y - (o.shut === undefined ? 56 : 96), j, plain(j), 0); }
    }
    if (ride && state === 'ride' && ride.stars) for (let i = 6; i >= 0; i--) {
      const s = ride.stars[i]; if (s.fly) continue;
      c.save(); c.translate(Math.sin(clock * 60) * (s.wob || 0) * 7, 0); Draw.wordStar(c, s, clock, i === ride.i ? 1 - s.t : 1); c.restore();
      if (i === ride.i && s.help) Draw.hint(c, s.x, s.y - 100, s.keys[s.n], '', 0);
    }
    for (const p of parts) if (p.kind !== 'dust') Draw.particle(c, p);
    c.restore();
    if (ride && ride.sky && starA > .01) { c.save(); c.globalAlpha = Math.max(0, 1 - starA * 1.6); }   // 호수 위에서는 앞쪽 눈밭이 걷힌다
    Draw.frontClouds(c, W, H, cam, prog, clock, night);
    if (ride && ride.sky && starA > .01) c.restore();
    if (ride && ride.words) for (const o of ride.orbs) {   // 산양에게서 하늘로 올라가는 빛
      if (o.t < 0) continue; const { x: ex, y: ey } = o.to(W, H), p = o.t * o.t * (3 - 2 * o.t), sx = o.x - cam.x + W * .48, sy = o.y - cam.y + H * .6;
      for (let q = 0; q < 5; q++) { const u = Math.max(0, p - q * .06); Draw.orb(c, lerp(sx, ex, u), lerp(sy, ey, u) - Math.sin(u * Math.PI) * 60, 30 - q * 5, o.col, 1 - q * .19); }
    }
    if (ride && state === 'ride' && ride.stars) ride.stars.forEach((s, i) => {   // 켜진 별이 하늘 제자리로 날아간다
      if (!s.fly || s.fly >= 1) return;
      const p = s.fly * s.fly * (3 - 2 * s.fly), e = Draw.dipperSlot(i, W, H), x = s.x - cam.x + W * .48, y = s.y - cam.y + H * .6;
      Draw.wordStar(c, { ...s, x: lerp(x, e.x, p), y: lerp(y, e.y, p), k: lerp(1, .2, p), a: 1 }, clock, 1);
    });
    if (goat.fear > 0 && state === 'stand') {
      const v = c.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .62);
      v.addColorStop(0, 'rgba(120,30,10,0)'); v.addColorStop(1, `rgba(120,30,10,${goat.fear * .5})`); c.fillStyle = v; c.fillRect(0, 0, W, H);
    }
    veil(W, H);
  }

  function veil(W, H) { if (fade > 0) { c.fillStyle = `rgba(255,248,230,${fade})`; c.fillRect(0, 0, W, H); } }
  let last = 0;
  function frame(now) {
    const raw = Math.min(.05, (now - last) / 1000 || 0); last = now; fade = Math.max(0, fade - raw * 2.6);
    if (mode === 'map') { WorldMap.step(raw); render(); return requestAnimationFrame(frame); }
    if (!paused) {
      if (hold > 0) hold -= raw;
      else { slow += (1 - slow) * Math.min(1, raw * 5); step(raw * slow, raw); }
    }
    render(); requestAnimationFrame(frame);
  }
  WorldMap.init(makeBrick, start); reset(); toMap(); fade = 0;
  const jump = { '#1': 0, '#2': 1, '#3': 2, '#4': 3, '#5': 4, '#whale': 0, '#carpet': 1, '#aurora': 2, '#turtle': 3, '#rocket': 4 }[location.hash];   // 바로 보기: 주소 끝에 #1 #2 #3 #whale #carpet #aurora #turtle #rocket
  if (jump !== undefined) start(jump);
  if (/whale|carpet|aurora|turtle|rocket/.test(location.hash)) {
    const at = L.event.at || 10; for (let i = 1; i <= at; i++) { const b = bricks[i]; b.done = true; b.n = b.keys.length; b.cells.forEach(k => k.f = 1); }
    pos = checkpoint = at; prog = at / 21; goat.x = standX(bricks[at]); goat.y = bricks[at].y; Object.assign(cam, focus()); hud();
  }
  document.fonts.load('88px "ONE Mobile POP"', '가').finally(() => requestAnimationFrame(frame));

  // 시험용 창구
  window.wp = { get s() { const r = state === 'ride' && ride.rounds && ride.rounds[ride.i], t = r ? r.pick || r.two[0] : state === 'ride' ? (ride.stars || ride.words || [])[ride.i] : target(); return { mode, lv, ri: ride && ride.i, cam: { ...cam }, two: r && r.two.map(o => o.word), state, pos, checkpoint, paused, secs, stat: { ...stat }, word: t && t.word, n: t && t.n, need: t && t.keys[t.n], dmg: t && t.dmg }; } };
})();
