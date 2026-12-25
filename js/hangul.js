/* 두벌식 자판을 '누른 글쇠' 단위로 다룬다.
   입력창과 한글 조합기(IME)를 거치지 않으므로
   - 받침이 다음 글자로 넘어가는 문제(사+ㄱ → 삭 → 사과)가 아예 없고
   - 한/영 상태나 Caps Lock과 상관없이 칠 수 있다. */
const Hangul = (() => {
  const KEY = {
    KeyQ:'ㅂ',KeyW:'ㅈ',KeyE:'ㄷ',KeyR:'ㄱ',KeyT:'ㅅ',KeyY:'ㅛ',KeyU:'ㅕ',KeyI:'ㅑ',KeyO:'ㅐ',KeyP:'ㅔ',
    KeyA:'ㅁ',KeyS:'ㄴ',KeyD:'ㅇ',KeyF:'ㄹ',KeyG:'ㅎ',KeyH:'ㅗ',KeyJ:'ㅓ',KeyK:'ㅏ',KeyL:'ㅣ',
    KeyZ:'ㅋ',KeyX:'ㅌ',KeyC:'ㅊ',KeyV:'ㅍ',KeyB:'ㅠ',KeyN:'ㅜ',KeyM:'ㅡ'
  };
  const SHIFT = {KeyQ:'ㅃ',KeyW:'ㅉ',KeyE:'ㄸ',KeyR:'ㄲ',KeyT:'ㅆ',KeyO:'ㅒ',KeyP:'ㅖ'};
  const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
  const JUNG = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅗㅏ','ㅗㅐ','ㅗㅣ','ㅛ','ㅜ','ㅜㅓ','ㅜㅔ','ㅜㅣ','ㅠ','ㅡ','ㅡㅣ','ㅣ'];
  const JONG = ['','ㄱ','ㄲ','ㄱㅅ','ㄴ','ㄴㅈ','ㄴㅎ','ㄷ','ㄹ','ㄹㄱ','ㄹㅁ','ㄹㅂ','ㄹㅅ','ㄹㅌ','ㄹㅍ','ㄹㅎ','ㅁ','ㅂ','ㅂㅅ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];

  // '과' → ['ㄱ','ㅗ','ㅏ']
  function strokes(ch) {
    const n = ch.charCodeAt(0) - 0xAC00;
    if (n < 0 || n > 11171) return [ch];
    return [CHO[Math.floor(n / 588)], ...JUNG[Math.floor(n % 588 / 28)], ...JONG[n % 28]];
  }
  // 한글 자판이 아니면 null
  function fromKey(code, shift) { if (code === 'Space') return ' '; return (shift && SHIFT[code]) || KEY[code] || null; }
  const needsShift = j => Object.values(SHIFT).includes(j);
  return { strokes, fromKey, needsShift };
})();
if (typeof module !== 'undefined') module.exports = Hangul;
