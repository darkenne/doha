/* 도하 호텔 — 배경 노래. 방마다 짧은 멜로디가 반복된다 (모두 직접 지은 곡).
 * HotelMusic.play(id) · stop() · toggle() · muted
 * 악보: 한 칸 = 8분음표. 음이름(C5, F#4) · '-' 이어서 · '.' 쉼 · '|' 는 보기 좋으라고만.
 */
(function () {
  'use strict';
  const TUNES = {
    building: { bpm: 108, wave: 'triangle',
      lead: 'C5 E5 G5 E5 A5 G5 E5 - | D5 F5 A5 F5 G5 - E5 - | C5 E5 G5 C6 B5 G5 E5 - | F5 E5 D5 B4 C5 - - .',
      bass: 'C3 - G3 - C3 - G3 - | D3 - A3 - G2 - G3 - | C3 - G3 - E3 - G3 - | F3 - G3 - C3 - - .' },
    claw: { bpm: 132, wave: 'square',
      lead: 'E5 G5 . E5 G5 A5 G5 . | E5 G5 . E5 D5 C5 D5 . | E5 G5 . E5 G5 A5 C6 . | A5 G5 E5 D5 C5 . C5 .',
      bass: 'C3 . C4 . C3 . C4 . | G2 . G3 . G2 . G3 . | A2 . A3 . A2 . A3 . | F2 . G2 . C3 . C3 .' },
    cotton: { bpm: 96, wave: 'sine',
      lead: 'A5 - C6 - F5 - A5 - | G5 - A#5 - E5 - G5 - | A5 - C6 - D6 - C6 A5 | G5 - E5 - F5 - - -',
      bass: 'F3 - C4 - A3 - C4 - | C3 - G3 - E3 - G3 - | F3 - C4 - A#3 - D4 - | C3 - E3 - F3 - - -' },
    candy: { bpm: 120, wave: 'square',
      lead: 'G5 . B5 . D6 . B5 . | A5 B5 A5 G5 E5 . D5 . | G5 . B5 . D6 . E6 . | D6 B5 A5 F#5 G5 . . .',
      bass: 'G3 - D3 - G3 - D3 - | C3 - G3 - D3 - A3 - | G3 - D3 - E3 - B3 - | D3 - D3 - G3 - - .' },
    cafe: { bpm: 92, wave: 'triangle',
      lead: 'F#5 - A5 - . C#6 - A5 | B5 - G5 - . E5 - - | F#5 - A5 - . D6 - B5 | A5 - F#5 E5 D5 - - .',
      bass: 'D3 - . A3 D3 - A3 . | G3 - . D3 A2 - E3 . | D3 - . A3 B2 - F#3 . | G3 - A3 . D3 - - .' },
    breakfast: { bpm: 116, wave: 'triangle',
      lead: 'A4 C#5 E5 A5 E5 C#5 E5 - | B4 D5 F#5 B5 A5 F#5 E5 - | A4 C#5 E5 A5 C#6 A5 E5 - | D5 F#5 E5 C#5 A4 - - .',
      bass: 'A2 - E3 - A2 - E3 - | B2 - F#3 - E3 - B2 - | A2 - E3 - C#3 - E3 - | D3 - E3 - A2 - - .' },
    soccer: { bpm: 138, wave: 'square',
      lead: 'G4 C5 C5 E5 E5 G5 - . | G5 E5 C5 E5 D5 - - . | G4 B4 B4 D5 D5 F5 - . | F5 D5 B4 D5 C5 - - .',
      bass: 'C3 . G2 . C3 . G2 . | C3 . G2 . G2 . B2 . | G2 . D3 . G2 . D3 . | G2 . G2 . C3 . C3 .' },
    deck: { bpm: 124, wave: 'triangle',
      lead: 'F5 - F5 A5 C6 - A5 - | G5 - G5 A#5 D6 - A#5 - | F5 - F5 A5 C6 - F6 - | E6 D6 C6 A#5 A5 - F5 .',
      bass: 'F2 . F3 F2 . F3 F2 . | G2 . G3 G2 . G3 G2 . | F2 . F3 F2 . F3 A2 . | A#2 . C3 . F2 . F2 .' },
    apartment: { bpm: 84, wave: 'sine',
      lead: 'G#5 - E5 - B4 - E5 - | A5 - F#5 - C#5 - F#5 - | G#5 - B5 - A5 - F#5 - | E5 - D#5 - E5 - - -',
      bass: 'E3 - B3 - G#3 - B3 - | A2 - E3 - C#3 - E3 - | E3 - B3 - B2 - F#3 - | A2 - B2 - E3 - - -' },
    parking: { bpm: 112, wave: 'square',
      lead: 'A4 . C5 A4 . E5 D5 C5 | A4 . C5 A4 . G4 A4 . | A4 . C5 A4 . E5 G5 E5 | D5 C5 A4 G4 A4 . . .',
      bass: 'A2 A2 . A2 E3 . G3 . | A2 A2 . A2 D3 . E3 . | A2 A2 . A2 E3 . G3 . | F2 F2 G2 G2 A2 . A2 .' },
  };
  const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const freq = (n) => {
    const m = /^([A-G]#?)(\d)$/.exec(n);
    return 440 * Math.pow(2, (SEMI[m[1]] + (m[2] - 4) * 12 - 9) / 12);
  };
  // 악보 문자열 → [{step, len, f}]
  function parse(str) {
    const toks = str.split(/\s+/).filter((t) => t && t !== '|');
    const notes = [];
    toks.forEach((t, i) => {
      if (t === '-') { if (notes.length && notes[notes.length - 1].end === i) { notes[notes.length - 1].len++; notes[notes.length - 1].end++; } }
      else if (t !== '.') notes.push({ step: i, len: 1, end: i + 1, f: freq(t) });
    });
    return { notes, steps: toks.length };
  }
  const parsed = {};
  for (const id in TUNES) parsed[id] = { lead: parse(TUNES[id].lead), bass: parse(TUNES[id].bass) };

  const KEY = 'doha-hotel-music-off';
  let muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* 저장소 없음 */ }

  let ctx = null, master = null, out = null, timer = null;
  let current = null, wanted = null, step = 0, nextTime = 0;
  const listeners = [];

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      // 소리가 겹쳐도 찢어지지 않게 눌러 주는 장치
      out = ctx.createDynamicsCompressor();
      out.threshold.value = -12; out.ratio.value = 6; out.attack.value = 0.005; out.release.value = 0.15;
      out.connect(ctx.destination);
      master.connect(out);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return true;
  }
  function note(f, t, dur, wave, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function tick() {
    if (!current || !ctx) return;
    const tune = TUNES[current], p = parsed[current], sd = 30 / tune.bpm;
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05; // 탭이 쉬다 왔을 때 몰아치지 않게
    while (nextTime < ctx.currentTime + 0.2) {
      const s = step % p.lead.steps;
      for (const n of p.lead.notes) if (n.step === s) note(n.f, nextTime, n.len * sd * 0.92, tune.wave, tune.wave === 'square' ? 0.085 : 0.2);
      for (const n of p.bass.notes) if (n.step === s) note(n.f, nextTime, n.len * sd * 0.9, 'triangle', 0.16);
      step++; nextTime += sd;
    }
  }
  function halt() {
    clearInterval(timer); timer = null; current = null;
    if (master && ctx) { // 예약된 음을 부드럽게 끊고 새 출력으로 교체
      const old = master;
      old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      setTimeout(() => { try { old.disconnect(); } catch (e) { /* 이미 끊김 */ } }, 400);
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(out);
    }
  }
  function start(id) {
    if (current === id) return;
    halt();
    if (!ensure()) return;
    current = id; step = 0; nextTime = ctx.currentTime + 0.08;
    tick(); timer = setInterval(tick, 50);
  }
  function play(id) {
    wanted = TUNES[id] ? id : 'building';
    if (!muted && !document.hidden) start(wanted);
  }
  function stop() { wanted = null; halt(); }
  // 브라우저가 소리를 허락하는 순간(클릭 · 터치 끝 · 키)마다 불러서 막힌 소리를 푼다
  function unlock() {
    if (muted || document.hidden) return;
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    if (wanted && !current) start(wanted);
  }
  // 효과음이 나는 동안 노래를 잠깐 낮췄다가 되돌린다
  function duck(sec) {
    if (!ctx || !master || !current) return;
    const t = ctx.currentTime, g = master.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.38, t, 0.02);
    g.setTargetAtTime(0.9, t + Math.max(0.1, sec), 0.18);
  }
  function setMuted(m) {
    muted = !!m;
    try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* 무시 */ }
    if (muted) halt(); else if (wanted) start(wanted);
    listeners.forEach((fn) => fn(muted));
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) halt(); else if (wanted && !muted) start(wanted);
  });

  window.HotelMusic = {
    play, stop, setMuted, duck, unlock,
    want(id) { wanted = TUNES[id] ? id : 'building'; }, // 소리 허락 전: 틀 곡만 정해 둔다
    toggle() { setMuted(!muted); return muted; },
    get muted() { return muted; },
    onChange(fn) { listeners.push(fn); fn(muted); },
    _tunes: TUNES, _parse: parse,
  };
})();
