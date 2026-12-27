/* 도하 호텔 — 뼈대(코어).
 * 방 등록 규약:
 *   Hotel.register({
 *     id: 'claw',              // index.html 의 data-room 과 같은 값
 *     title: '🧸 장난감 뽑기',   // 방 안 화면 제목
 *     facade(el) {},           // 건물 단면에 보이는 작은 미리보기를 el 안에 그림 (선택)
 *     open(stage, api) {},     // 방에 들어갔을 때 stage 안에 화면을 만듦. 정리 함수를 return 가능
 *   });
 * api: award(emoji, label) · toast(text) · confetti() · beep(kind, {dur}) · close() · go(roomId)
 *      beep 종류는 아래 SFX 표 참고 (api.beep.kinds 로도 볼 수 있음)
 */
(function () {
  'use strict';
  const rooms = {};
  const $ = (s) => document.querySelector(s);
  const modal = $('#modal'), stage = $('#stage'), titleEl = $('#modal-title');
  let cleanup = null, currentId = null;
  const Music = window.HotelMusic || null;

  /* ---------- 효과음 ----------
   * api.beep(kind, { dur }) — dur(초)를 주면 그 길이에 맞춰 늘이거나 줄인다 (집게가 내려가는 동안 등).
   * 한 소리 = 조각들의 배열. 조각: { w: 파형 또는 'noise', f: 시작 주파수, f2: 끝 주파수, d: 길이, v: 크기, at: 시작 시각(생략하면 앞 조각 뒤) }
   */
  let actx = null, sfxOut = null, sfxBus = null, noiseBuf = null;
  const SFX_GAIN = 3.2;
  const N = (f, d, o) => Object.assign({ w: 'square', f, d }, o);
  const SFX = {
    // 기본
    pop: [N(660, .08)], tick: [N(440, .04, { v: .05 })],
    coin: [N(988, .07), N(1319, .16)],
    kick: [N(170, .13, { w: 'sine', f2: 50, v: .22 }), { w: 'noise', f: 900, d: .05, v: .1, at: 0 }],
    // 흐름: 성공 · 실패
    win: [N(523, .1), N(659, .1), N(784, .1), N(1047, .24)],
    fanfare: [N(523, .1), N(659, .1), N(784, .1), N(1047, .16), N(784, .08), N(1047, .34), N(659, .34, { w: 'triangle', at: .54, v: .08 })],
    correct: [N(659, .09, { w: 'triangle', v: .14 }), N(988, .16, { w: 'triangle', v: .14 })],
    lose: [N(392, .16, { w: 'triangle', v: .13 }), N(294, .28, { w: 'triangle', v: .13 })],
    wrong: [N(330, .11, { w: 'sine', v: .16 }), N(262, .2, { w: 'sine', v: .16 })],
    sparkle: [N(1568, .05, { w: 'sine', v: .12 }), N(2093, .05, { w: 'sine', v: .12 }), N(2637, .05, { w: 'sine', v: .12 }), N(3136, .14, { w: 'sine', v: .1 })],
    // 기계 · 움직임
    drop: [N(560, .7, { w: 'triangle', f2: 170, v: .11 }), N(1120, .7, { w: 'square', f2: 340, v: .012, at: 0 })],
    lift: [N(170, .7, { w: 'triangle', f2: 560, v: .11 }), N(340, .7, { w: 'square', f2: 1120, v: .012, at: 0 })],
    move: [N(220, .09, { w: 'triangle', f2: 250, v: .07 })],
    grab: [N(300, .04), N(450, .06)],
    slip: [N(620, .3, { w: 'sine', f2: 180, v: .16 })],
    thud: [N(140, .12, { w: 'sine', f2: 60, v: .24 })],
    spin: [N(300, .16, { w: 'triangle', f2: 520, v: .08 }), N(520, .16, { w: 'triangle', f2: 300, v: .08 })],
    whoosh: [{ w: 'noise', f: 400, f2: 2600, d: .26, v: .16 }],
    bounce: [N(280, .11, { w: 'sine', f2: 620, v: .16 })],
    hop: [N(520, .07, { w: 'sine', f2: 860, v: .13 })],
    // 물건 다루기
    place: [N(320, .08, { w: 'sine', f2: 190, v: .2 })],
    remove: [N(420, .08, { w: 'sine', f2: 760, v: .14 })],
    switch: [N(900, .02, { v: .06 }), N(600, .04, { v: .06 })],
    bubble: [N(220, .09, { w: 'sine', f2: 900, v: .14 })],
    // 먹고 마시기
    pour: [{ w: 'noise', f: 700, f2: 1500, d: .6, v: .09 }, N(300, .6, { w: 'sine', f2: 720, v: .05, at: 0 })],
    munch: [{ w: 'noise', f: 500, d: .07, v: .2 }, { w: 'noise', f: 420, d: .08, v: .18, at: .13 }],
    slurp: [{ w: 'noise', f: 1800, f2: 600, d: .32, v: .1 }],
    // 종 · 탈것 · 경기장
    bell: [N(1319, .6, { w: 'sine', v: .14 }), N(1976, .4, { w: 'sine', v: .07, at: 0 })],
    honk: [N(392, .16, { v: .07 }), N(494, .16, { v: .06, at: 0 }), N(392, .22, { v: .07, at: .22 }), N(494, .22, { v: .06, at: .22 })],
    engine: [N(70, .6, { w: 'sawtooth', f2: 130, v: .07 })],
    vroom: [N(90, .55, { w: 'sawtooth', f2: 240, v: .07 })],
    brake: [{ w: 'noise', f: 3200, f2: 1800, d: .2, v: .07 }],
    whistle: [N(2100, .09, { w: 'sine', v: .12 }), N(2350, .09, { w: 'sine', v: .12 }), N(2100, .09, { w: 'sine', v: .12 }), N(2350, .3, { w: 'sine', v: .12 })],
    horn: [N(233, .55, { w: 'sawtooth', v: .07 }), N(236, .55, { w: 'sawtooth', v: .05, at: 0 })],
    cheer: [{ w: 'noise', f: 900, f2: 1700, d: .9, v: .13, swell: true }],
    save: [N(150, .1, { w: 'sine', f2: 70, v: .22 }), { w: 'noise', f: 600, d: .06, v: .12, at: 0 }],
  };
  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      actx = new AC();
      sfxBus = actx.createDynamicsCompressor(); // 겹친 효과음이 찢어지지 않게
      sfxBus.threshold.value = -10; sfxBus.ratio.value = 6; sfxBus.attack.value = .003; sfxBus.release.value = .12;
      sfxBus.connect(actx.destination);
      sfxOut = actx.createGain(); sfxOut.gain.value = SFX_GAIN; sfxOut.connect(sfxBus);
      const len = actx.sampleRate; noiseBuf = actx.createBuffer(1, len, len);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    }
    if (actx.state !== 'running') actx.resume().catch(() => {});
    return true;
  }
  function beep(kind, opts) {
    try {
      if (!audio()) return;
      const parts = SFX[kind] || SFX.pop;
      let cursor = 0, total = 0;
      const plan = parts.map((p) => { const at = p.at == null ? cursor : p.at; cursor = at + p.d; total = Math.max(total, cursor); return [p, at]; });
      const k = opts && opts.dur > 0 ? opts.dur / total : 1; // 길이 맞추기
      const t0 = actx.currentTime + .005;
      for (const [p, at] of plan) {
        const t = t0 + at * k, d = p.d * k, v = p.v == null ? .08 : p.v;
        const g = actx.createGain();
        if (p.swell) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.exponentialRampToValueAtTime(.0001, t + d); }
        else { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.01, d / 4)); g.gain.setValueAtTime(v, t + d * .6); g.gain.exponentialRampToValueAtTime(.0001, t + d); }
        let src;
        if (p.w === 'noise') {
          src = actx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
          const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
          bp.frequency.setValueAtTime(p.f, t);
          if (p.f2) bp.frequency.exponentialRampToValueAtTime(p.f2, t + d);
          src.connect(bp).connect(g);
        } else {
          src = actx.createOscillator(); src.type = p.w;
          src.frequency.setValueAtTime(p.f, t);
          if (p.f2) src.frequency.exponentialRampToValueAtTime(p.f2, t + d);
          src.connect(g);
        }
        g.connect(sfxOut); src.start(t); src.stop(t + d + .03);
      }
      // 효과음이 날 때 노래를 살짝 낮춘다 (아주 짧은 소리는 그대로)
      if (Music && total * k > .09) Music.duck(total * k);
    } catch (e) { /* 소리 없이 계속 */ }
  }
  beep.kinds = Object.keys(SFX);
  // 방을 닫을 때: 아직 울리고 있는 효과음을 부드럽게 끊는다
  function hush() {
    if (!actx || !sfxOut) return;
    const old = sfxOut;
    old.gain.setTargetAtTime(.0001, actx.currentTime, .03);
    setTimeout(() => { try { old.disconnect(); } catch (e) { /* 이미 끊김 */ } }, 300);
    sfxOut = actx.createGain(); sfxOut.gain.value = SFX_GAIN; sfxOut.connect(sfxBus);
  }

  /* ---------- 토스트 · 색종이 ---------- */
  function toast(text) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = text;
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), 2700);
  }
  function confetti() {
    const colors = ['#ff6f61', '#ffc94d', '#5fd6b3', '#6ec3f4', '#8e6fe0', '#ff9ecb'];
    for (let i = 0; i < 60; i++) {
      const c = document.createElement('i');
      c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colors[i % colors.length];
      c.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px');
      c.style.setProperty('--rot', (Math.random() * 1080 - 540) + 'deg');
      c.style.animationDuration = 1.4 + Math.random() * 1.6 + 's';
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 3200);
    }
  }

  /* ---------- 스티커 ---------- */
  const KEY = 'doha-hotel-stickers';
  let stickers = [];
  try { stickers = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* 저장소 없음 */ }
  const countEl = $('#sticker-count');
  const syncCount = () => { countEl.textContent = stickers.length; };
  function award(emoji, label) {
    if (stickers.some((s) => s.l === label)) return false;
    stickers.push({ e: emoji, l: label });
    try { localStorage.setItem(KEY, JSON.stringify(stickers)); } catch (e) { /* 무시 */ }
    syncCount(); beep('coin'); toast('⭐ 새 스티커! ' + emoji + ' ' + label);
    return true;
  }

  /* ---------- 방 열고 닫기 ---------- */
  function open(id) {
    const room = rooms[id];
    if (!room) { toast('🚧 아직 공사 중이에요!'); beep('lose'); return; }
    close();
    currentId = id;
    titleEl.textContent = room.title || id;
    stage.className = 'stage r-' + id;
    stage.innerHTML = '';
    modal.hidden = false;
    beep('pop');
    if (Music) Music.play(id);
    try { cleanup = room.open(stage, api) || null; }
    catch (e) { console.error('[hotel] ' + id + ' open 실패', e); toast('앗, 문이 안 열려요 😢'); }
  }
  function close() {
    if (modal.hidden) return;
    try { if (typeof cleanup === 'function') cleanup(); }
    catch (e) { console.error('[hotel] ' + currentId + ' cleanup 실패', e); }
    cleanup = null; currentId = null;
    hush();
    stage.innerHTML = ''; modal.hidden = true;
    if (Music) Music.play('building');
  }
  const api = { award, toast, confetti, beep, close, go: open };

  function register(room) {
    rooms[room.id] = room;
    const view = document.querySelector('[data-room="' + room.id + '"] .slot-view');
    if (view && room.facade) {
      try { view.innerHTML = ''; room.facade(view); }
      catch (e) { console.error('[hotel] ' + room.id + ' facade 실패', e); }
    }
  }
  window.Hotel = { register, open, close, api };

  document.querySelectorAll('.slot').forEach((b) => b.addEventListener('click', () => open(b.dataset.room)));
  $('#modal-close').addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  $('#btn-night').addEventListener('click', (e) => {
    const night = document.body.classList.toggle('night');
    e.currentTarget.textContent = night ? '☀️ 낮' : '🌙 밤';
    beep('tick');
  });
  $('#btn-stickers').addEventListener('click', () => open('stickers'));
  $('#btn-lobby').addEventListener('click', () => open('lobby'));
  syncCount();

  /* ---------- 노래 켜고 끄기 ---------- */
  if (Music) {
    const toggles = document.querySelectorAll('.music-toggle');
    Music.onChange((off) => toggles.forEach((b) => {
      b.textContent = (off ? '🔇' : '🎵') + (b.classList.contains('pill') ? ' 노래' : '');
      b.setAttribute('aria-pressed', String(!off));
      b.setAttribute('aria-label', off ? '노래 켜기' : '노래 끄기');
      b.classList.toggle('off', off);
    }));
    toggles.forEach((b) => b.addEventListener('click', () => {
      const off = Music.toggle();
      toast(off ? '🔇 노래를 껐어요' : '🎵 노래를 켰어요');
    }));
    // 브라우저는 첫 터치 뒤에만 소리를 허락한다: 그때 건물 노래를 시작
    // 브라우저는 사용자가 누른 뒤에만 소리를 허락한다. 브라우저마다 허락하는 순간이 달라서
    // (크롬: 누를 때, 사파리 · 휴대폰: 뗄 때) 여러 순간에 모두 시도한다.
    Music.want('building');
    const unlock = () => { if (actx && actx.state !== 'running') actx.resume().catch(() => {}); Music.unlock(); };
    ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((t) => addEventListener(t, unlock, true));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) unlock(); });
  }

  /* ---------- 뼈대가 직접 만드는 방: 스티커북, 로비 ---------- */
  register({
    id: 'stickers', title: '⭐ 도하의 스티커북',
    open(st) {
      const book = document.createElement('div');
      book.className = 'book';
      if (!stickers.length) {
        book.innerHTML = '<p class="book-empty">아직 스티커가 없어요.<br>호텔 방에서 놀면 스티커를 받아요!</p>';
      } else {
        const grid = document.createElement('div');
        grid.className = 'book-grid';
        stickers.forEach((s, i) => {
          const d = document.createElement('div');
          d.className = 'sticker';
          d.style.setProperty('--r', ((i * 37) % 9 - 4) + 'deg');
          const e = document.createElement('i'); e.textContent = s.e;
          const l = document.createElement('span'); l.textContent = s.l;
          d.append(e, l); grid.appendChild(d);
        });
        book.appendChild(grid);
      }
      st.appendChild(book);
    },
  });

  const GUIDE = [
    ['5F', 'apartment', '🏠 호텔 아파트'], ['4F', 'deck', '🔭 축구 전망대'], ['3F', 'soccer', '⚽ 축구장'],
    ['2F', 'breakfast', '🍳 조식 식당'], ['2F', 'cafe', '☕ 카페'], ['1F', 'claw', '🧸 장난감 뽑기'],
    ['1F', 'cotton', '☁️ 솜사탕 기계'], ['1F', 'candy', '🍭 사탕 가게'], ['B1', 'parking', '🚗 주차장'],
  ];
  register({
    id: 'lobby', title: '🚪 로비 — 어서 오세요!',
    facade(el) { el.innerHTML = '<div class="lobby-facade"><div class="lobby-door"></div></div>'; },
    open(st, a) {
      const g = document.createElement('div');
      g.className = 'guide';
      const bell = document.createElement('div');
      bell.className = 'guide-bell';
      bell.innerHTML = '🛎️<small>종을 눌러 보세요</small>';
      bell.addEventListener('click', () => { a.beep('coin'); a.toast('딩동! 도하 호텔에 오신 걸 환영해요 🎉'); a.award('🛎️', '로비 종 울리기'); });
      const ul = document.createElement('ul');
      GUIDE.forEach(([f, id, name]) => {
        const li = document.createElement('li'), b = document.createElement('button');
        const fl = document.createElement('b'); fl.textContent = f;
        b.append(fl, name);
        b.addEventListener('click', () => a.go(id));
        li.appendChild(b); ul.appendChild(li);
      });
      g.append(bell, ul); st.appendChild(g);
    },
  });
})();
