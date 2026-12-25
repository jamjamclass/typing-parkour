/* 효과음은 모두 코드로 만든다. */
const Sound = (() => {
  let ac, out, noiseBuf, on = true;
  function wake() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      const comp = ac.createDynamicsCompressor();
      out = ac.createGain(); out.gain.value = on ? .8 : 0;
      out.connect(comp); comp.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(type, f0, f1, dur, vol, delay = 0) {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .005);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
  }
  function noise(kind, f0, f1, dur, vol, delay = 0, q = 1) {
    if (!ac) return;
    const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = kind; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .4); s.stop(t + dur + .02);
  }
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  return {
    wake,
    get on() { return on; },
    toggle() { on = !on; if (out) out.gain.value = on ? .8 : 0; return on; },
    // 한 글쇠: 돌 두드리는 '톡' + 한 음씩 올라가는 소리
    stroke(n) {
      const f = 330 * Math.pow(2, scale[Math.min(n, 10)] / 12);
      noise('bandpass', 2100, 900, .05, .5, 0, 2);
      tone('triangle', f, f * .98, .16, .28);
    },
    syllable() { noise('lowpass', 900, 200, .1, .7); tone('sine', 190, 90, .12, .5); },
    leap(close) { noise('bandpass', 500, close ? 2600 : 1700, .28, .3, 0, 1.5); tone('triangle', 420, close ? 1100 : 760, .2, .16); },
    thud(power) {
      tone('sine', 150, 42, .3, .9 * power); noise('lowpass', 1000, 120, .2, .9 * power);
      noise('highpass', 3000, 5000, .07, .12, .03);
    },
    crack() { noise('highpass', 2600, 5200, .09, .55); noise('bandpass', 4200, 2600, .06, .5, .05, 5); tone('square', 210, 120, .09, .1); },
    tick() { noise('highpass', 3500, 5500, .04, .22); },
    heart() { tone('sine', 78, 48, .13, .7); tone('sine', 70, 44, .14, .5, .17); },
    shatter() { for (let i = 0; i < 7; i++) { noise('bandpass', 5200 - i * 400, 2600, .12, .35, i * .035, 6); } noise('lowpass', 700, 90, .6, .8, .05); },
    fall() { tone('triangle', 760, 130, .75, .22); },
    flag() { [0, 4, 7, 12].forEach((s, i) => tone('triangle', 523 * Math.pow(2, s / 12), 523 * Math.pow(2, s / 12), .28, .24, i * .08)); },
    close() { [12, 16, 19, 24].forEach((s, i) => tone('sine', 440 * Math.pow(2, s / 12), 440 * Math.pow(2, s / 12), .22, .2, i * .05)); },
    // 구름고래 노래: 낮게 미끄러지는 소리
    whale() { tone('sine', 130, 290, 1.1, .5); tone('sine', 290, 175, 1.3, .45, 1.05); tone('triangle', 262, 580, 1.1, .07); tone('triangle', 580, 350, 1.3, .06, 1.05); noise('lowpass', 300, 900, 1.8, .4); },
    spout() { noise('bandpass', 900, 3200, .9, .35, 0, .8); },
    glint(n) { const f = 880 * Math.pow(2, scale[Math.min(n, 5)] / 12); tone('sine', f, f, .22, .2); },
    // 「작은 별」 첫 마디: 도도솔솔라라솔
    star(i) { const f = 523 * Math.pow(2, [0, 0, 7, 7, 9, 9, 7][i] / 12); tone('triangle', f, f, .9, .34); tone('sine', f * 2, f * 2, .7, .14); tone('sine', f / 2, f / 2, .9, .2); },
    dipper() { [0, 0, 7, 7, 9, 9, 7].forEach((s, i) => { const f = 1046 * Math.pow(2, s / 12); tone('sine', f, f, .5, .16, .5 + i * .16); }); },
    wind() { noise('bandpass', 350, 1500, 1.3, .5, 0, 1.2); noise('bandpass', 1500, 500, 1.2, .35, 1, 1.2); },
    bird() {   // 노을새: 맑은 울음과 큰 날갯짓
      tone('sine', 1180, 1760, .22, .3); tone('sine', 1760, 1320, .5, .28, .2); tone('sine', 1320, 1980, .3, .2, .75); tone('sine', 1980, 1480, .7, .2, 1.02);
      [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => { const f = 262 * Math.pow(2, s / 12); tone('triangle', f, f, 1.1, .2, .3 + i * .11); });
      for (let i = 0; i < 4; i++) noise('lowpass', 900, 180, .42, .55, 1.3 + i * .58);
    },
    slide() { noise('bandpass', 2600, 1100, .38, .22, 0, .9); },
    jingle() { for (let i = 0; i < 8; i++) { tone('sine', 2093, 2080, .12, .13, i * .17); tone('sine', 3136, 3120, .1, .08, i * .17 + .02); } },
    // 오로라: 칠수록 높아지며 길게 남는 맑은 소리
    glow(n, word) { const f = 262 * Math.pow(2, (scale[n % 8] + [0, 2, 4, 5, 7, 9][word % 6]) / 12); tone('sine', f, f, 1.5, .24); tone('triangle', f * 2, f * 2, .7, .08); noise('highpass', 5000, 8000, .25, .05); },
    chord(i) { const r = 196 * Math.pow(2, [0, 2, 4, 5, 7, 9][i % 6] / 12); [1, 1.25, 1.5, 2].forEach((k, q) => tone('sine', r * k, r * k, 1.8, .15, q * .05)); },
    aurora() { [0, 4, 7, 11, 12, 16, 19, 23, 24].forEach((s, i) => { const f = 196 * Math.pow(2, s / 12); tone('sine', f, f, 2.8, .16, i * .13); tone('triangle', f * 2, f * 2, 1.4, .05, i * .13); }); },
    pop() { tone('sine', 420, 1250, .09, .4); noise('highpass', 2500, 5000, .05, .15); },
    bubble(n) { const f = 300 + n * 38; tone('sine', f, f * 1.5, .1, .2); },
    pearl(n) { const f = 660 * Math.pow(2, scale[n % 8] / 12); tone('sine', f, f, .8, .2); tone('sine', f * 3, f * 3, .3, .05); },
    palace() { [0, 7, 12, 14, 19, 21, 24, 26].forEach((s, i) => { const f = 220 * Math.pow(2, s / 12); tone('triangle', f, f, 2.2, .18, i * .17); tone('sine', f * 2, f * 2, 1.4, .08, i * .17); }); noise('lowpass', 200, 1200, 2.4, .35); },
    clank(n) { const f = 392 * Math.pow(2, scale[n % 8] / 12); noise('bandpass', 1800, 900, .06, .5, 0, 3); tone('square', f, f, .07, .07); tone('triangle', f, f, .25, .2); },
    launch() { noise('lowpass', 120, 700, 3.6, .9); noise('bandpass', 300, 1500, 3.4, .3, .1, .7); tone('sawtooth', 55, 150, 3.2, .12); },
    boing() { tone('sine', 190, 470, .12, .5); tone('sine', 470, 300, .16, .3, .11); },
    pick(i) { [0, 4, 7].forEach((s, q) => { const f = 440 * Math.pow(2, (scale[i % 6] + s) / 12); tone('triangle', f, f, .4, .22, q * .06); }); noise('lowpass', 1400, 400, .1, .4); },
    win() { [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => { const f = 392 * Math.pow(2, s / 12); tone('triangle', f, f, .4, .26, i * .13); tone('sine', f / 2, f / 2, .4, .2, i * .13); }); }
  };
})();
