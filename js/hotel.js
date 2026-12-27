/* 도하 호텔 — 뼈대(코어).
 * 방 등록 규약:
 *   Hotel.register({
 *     id: 'claw',              // index.html 의 data-room 과 같은 값
 *     title: '🧸 장난감 뽑기',   // 방 안 화면 제목
 *     facade(el) {},           // 건물 단면에 보이는 작은 미리보기를 el 안에 그림 (선택)
 *     open(stage, api) {},     // 방에 들어갔을 때 stage 안에 화면을 만듦. 정리 함수를 return 가능
 *   });
 * api: award(emoji, label) · toast(text) · confetti() · beep(kind) · close() · go(roomId)
 */
(function () {
  'use strict';
  const rooms = {};
  const $ = (s) => document.querySelector(s);
  const modal = $('#modal'), stage = $('#stage'), titleEl = $('#modal-title');
  let cleanup = null, currentId = null;

  /* ---------- 소리 ---------- */
  let actx = null;
  const TONES = {
    pop: [[660, .08]], tick: [[440, .04]], kick: [[180, .1, 'triangle']],
    win: [[523, .1], [659, .1], [784, .1], [1047, .22]],
    lose: [[330, .14, 'sawtooth'], [247, .25, 'sawtooth']],
    coin: [[988, .07], [1319, .16]],
  };
  function beep(kind) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      let t = actx.currentTime;
      for (const [f, d, type] of TONES[kind] || TONES.pop) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type || 'square'; o.frequency.value = f;
        g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d); t += d;
      }
    } catch (e) { /* 소리 없이 계속 */ }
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
    try { cleanup = room.open(stage, api) || null; }
    catch (e) { console.error('[hotel] ' + id + ' open 실패', e); toast('앗, 문이 안 열려요 😢'); }
  }
  function close() {
    if (modal.hidden) return;
    try { if (typeof cleanup === 'function') cleanup(); }
    catch (e) { console.error('[hotel] ' + currentId + ' cleanup 실패', e); }
    cleanup = null; currentId = null;
    stage.innerHTML = ''; modal.hidden = true;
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
