/* 5F 호텔 아파트 — 내 집 꾸미기 */
(function () {
  'use strict';

  const KEY = 'doha-hotel-apartment';
  const MAX = 24;
  const ITEMS = [
    { k: 'bed', e: '🛏️', n: '침대', s: 1.7 },
    { k: 'sofa', e: '🛋️', n: '소파', s: 1.5 },
    { k: 'tv', e: '📺', n: 'TV', s: 1.2 },
    { k: 'plant', e: '🪴', n: '화분', s: 1.1 },
    { k: 'teddy', e: '🧸', n: '인형', s: 0.9 },
    { k: 'frame', e: '🖼️', n: '액자', s: 1 },
    { k: 'lamp', e: '💡', n: '조명', s: 1 },
    { k: 'dog', e: '🐶', n: '강아지', s: 0.9 },
    { k: 'rocket', e: '🚀', n: '장난감', s: 0.8 },
    { k: 'game', e: '🎮', n: '게임기', s: 0.7 },
  ];
  const TREATS = [
    { k: 't-cotton', e: '', n: '솜사탕', cls: 'ap-cotton', s: 0.8 },
    { k: 't-candy', e: '🍭', n: '사탕', s: 0.7 },
    { k: 't-breakfast', e: '🍳', n: '조식', s: 0.7 },
    { k: 't-pancake', e: '🥞', n: '팬케이크', s: 0.7 },
    { k: 't-cake', e: '🧁', n: '컵케이크', s: 0.7 },
    { k: 't-juice', e: '🧃', n: '주스', s: 0.7 },
    { k: 't-cookie', e: '🍪', n: '쿠키', s: 0.7 },
  ];
  const CAT = {};
  ITEMS.concat(TREATS).forEach((it) => { CAT[it.k] = it; });
  const WALLS = ['#ffe3c2', '#cfeaff', '#d9f5d0', '#ffd6e8'];
  const FLOORS = ['#dba56c', '#a9805c', '#8fd3c1', '#c9b6f2'];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);

  function load() {
    const d = { items: [], wall: 0, floor: 0, night: false };
    try {
      const r = JSON.parse(localStorage.getItem(KEY));
      if (r && typeof r === 'object') {
        if (Array.isArray(r.items)) {
          r.items.slice(0, MAX).forEach((it) => {
            if (it && Object.prototype.hasOwnProperty.call(CAT, it.k)) {
              d.items.push({ k: it.k, x: clamp(num(it.x, 50), 5, 95), y: clamp(num(it.y, 75), 10, 95), s: clamp(num(it.s, 1), 0.5, 2.6) });
            }
          });
        }
        if (Number.isInteger(r.wall) && r.wall >= 0 && r.wall < WALLS.length) d.wall = r.wall;
        if (Number.isInteger(r.floor) && r.floor >= 0 && r.floor < FLOORS.length) d.floor = r.floor;
        d.night = !!r.night;
      }
    } catch (e) { /* 저장소 없음 */ }
    return d;
  }

  function glyph(k) {
    const c = CAT[k];
    if (c.cls) { const i = document.createElement('i'); i.className = c.cls; return i; }
    return document.createTextNode(c.e);
  }

  Hotel.register({
    id: 'apartment',
    title: '🏠 호텔 아파트 — 내 집 꾸미기',

    facade(el) {
      el.innerHTML =
        '<div class="r-apartment-facade">' +
          '<div class="apf-unit" style="--c:#ffd6e8;--k:#ff6f61"><div class="apf-win"><span class="apf-who">🐱</span><i class="apf-cur l"></i><i class="apf-cur r"></i></div><div class="apf-rail"></div></div>' +
          '<div class="apf-unit" style="--c:#cfeaff;--k:#ffc94d"><div class="apf-win"><span class="apf-who apf-wave">🙋</span><i class="apf-cur l"></i><i class="apf-cur r"></i></div><span class="apf-deco" style="right:6%">🪴</span><div class="apf-rail"></div></div>' +
          '<div class="apf-unit" style="--c:#d9f5d0;--k:#8e6fe0"><div class="apf-win"><span class="apf-who">🧸</span><i class="apf-cur l"></i><i class="apf-cur r"></i></div><div class="apf-rail"></div><div class="apf-line"><span>👕</span><span>🧦</span><span>👖</span></div></div>' +
          '<div class="apf-unit" style="--c:#ffe9b8;--k:#5fd6b3"><div class="apf-win"><span class="apf-who">🐶</span><i class="apf-cur l"></i><i class="apf-cur r"></i></div><span class="apf-deco" style="left:8%">🌻</span><div class="apf-rail"></div></div>' +
        '</div>';
    },

    open(stage, api) {
      let dead = false;
      const timers = new Set();
      const later = (fn, ms) => {
        const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms);
        timers.add(id);
        return id;
      };


      /* 스티커는 그 순간의 효과음이 끝난 뒤에 준다 (뼈대의 스티커 소리와 겹치지 않게). 닫히면 바로 줌 */
      const owed = [];
      function earn(emoji, label, ms) {
        const a = [emoji, label];
        owed.push(a);
        later(() => { owed.splice(owed.indexOf(a), 1); api.award(emoji, label); }, ms);
      }

      const st = load();
      let sel = null, drag = null, busy = false, resetArmed = 0;

      stage.innerHTML =
        '<div class="ap-room">' +
          '<div class="ap-wall">' +
            '<div class="ap-door"></div>' +
            '<div class="ap-window"><i class="ap-stars"></i><i class="ap-sunmoon"></i><i class="ap-cloud"></i><i class="ap-bar"></i><i class="ap-cur l"></i><i class="ap-cur r"></i></div>' +
            '<div class="ap-ceil"><i></i></div>' +
          '</div>' +
          '<div class="ap-floor"></div>' +
          '<p class="ap-empty">👉 가구를 눌러서<br>내 집을 꾸며요!</p>' +
          '<div class="ap-dark"></div>' +
          '<div class="ap-tools" hidden>' +
            '<button type="button" data-act="grow" aria-label="크게">➕</button>' +
            '<button type="button" data-act="shrink" aria-label="작게">➖</button>' +
            '<button type="button" data-act="remove" aria-label="치우기">🗑️</button>' +
          '</div>' +
        '</div>' +
        '<div class="ap-strip">' +
          '<span>벽지</span><div class="ap-sw" data-kind="wall"></div>' +
          '<span>바닥</span><div class="ap-sw" data-kind="floor"></div>' +
          '<button type="button" class="ap-reset">🧹 새로 꾸미기</button>' +
        '</div>' +
        '<div class="ap-side">' +
          '<div class="ap-bigs">' +
            '<button type="button" class="ap-big ap-light"><b></b><small></small></button>' +
            '<button type="button" class="ap-big ap-bell"><b>🛎️</b><small>룸서비스</small></button>' +
          '</div>' +
          '<div class="ap-tray"></div>' +
        '</div>';

      const room = stage.querySelector('.ap-room');
      const tools = stage.querySelector('.ap-tools');
      const dark = stage.querySelector('.ap-dark');
      const emptyHint = stage.querySelector('.ap-empty');
      const lightBtn = stage.querySelector('.ap-light');
      const bellBtn = stage.querySelector('.ap-bell');
      const resetBtn = stage.querySelector('.ap-reset');
      const tray = stage.querySelector('.ap-tray');

      function save() {
        try {
          localStorage.setItem(KEY, JSON.stringify({
            items: st.items.map((it) => ({ k: it.k, x: Math.round(it.x * 10) / 10, y: Math.round(it.y * 10) / 10, s: Math.round(it.s * 10) / 10 })),
            wall: st.wall, floor: st.floor, night: st.night,
          }));
        } catch (e) { /* 무시 */ }
      }

      /* ---------- 벽지 · 바닥 · 불 ---------- */
      function paint() {
        room.style.setProperty('--apw', WALLS[st.wall]);
        room.style.setProperty('--apf', FLOORS[st.floor]);
        room.classList.toggle('night', st.night);
        lightBtn.firstChild.textContent = st.night ? '☀️' : '💡';
        lightBtn.lastChild.textContent = st.night ? '아침 되기' : '불 켜기';
        stage.querySelectorAll('.ap-sw button').forEach((b) => {
          const on = +b.dataset.i === (b.parentNode.dataset.kind === 'wall' ? st.wall : st.floor);
          b.classList.toggle('on', on);
        });
        emptyHint.hidden = st.items.length > 0;
      }
      stage.querySelectorAll('.ap-sw').forEach((box) => {
        const wall = box.dataset.kind === 'wall';
        (wall ? WALLS : FLOORS).forEach((c, i) => {
          const b = document.createElement('button');
          b.type = 'button'; b.dataset.i = i; b.style.background = c;
          b.setAttribute('aria-label', (wall ? '벽지 ' : '바닥 ') + (i + 1));
          b.addEventListener('click', () => {
            const same = (wall ? st.wall : st.floor) === i;
            if (wall) st.wall = i; else st.floor = i;
            api.beep(same ? 'tick' : 'whoosh'); paint(); save(); // 새 벽지·바닥을 쓱 바름
          });
          box.appendChild(b);
        });
      });
      lightBtn.addEventListener('click', () => {
        st.night = !st.night;
        api.beep('switch'); paint(); save(); // 딸깍
        if (st.night) {
          api.toast('🌙 밤이 됐어요. 불이 반짝!');
          later(() => api.beep('sparkle'), 260); // 조명이 켜지는 순간
          earn('💡', '밤에 불 켜기', 800);
        }
      });

      /* ---------- 가구 ---------- */
      function sync(it) {
        it.el.style.left = it.x + '%';
        it.el.style.top = it.y + '%';
        it.el.style.zIndex = 10 + Math.round(it.y * 2);
        it.el.style.setProperty('--s', it.s);
      }
      function placeTools() {
        if (!sel) { tools.hidden = true; return; }
        tools.hidden = false;
        const half = 7.5 * sel.s + 2;
        const above = sel.y - half > 17;
        const hw = room.clientWidth ? Math.max(14, tools.offsetWidth / room.clientWidth * 50 + 1.5) : 14; // 좁은 화면에서도 단추가 방 밖으로 잘리지 않게
        tools.style.left = clamp(sel.x, hw, 100 - hw) + '%';
        tools.style.top = (above ? sel.y - half : Math.min(sel.y + half, 84)) + '%';
        tools.style.transform = 'translate(-50%,' + (above ? '-100%' : '0') + ')';
      }
      function select(it) {
        if (sel && sel !== it) sel.el.classList.remove('sel');
        sel = it;
        if (it) it.el.classList.add('sel');
        placeTools();
      }
      function mount(it, pop) {
        const el = document.createElement('div');
        el.className = 'ap-item' + (pop ? ' pop' : '');
        el.dataset.k = it.k;
        const inner = document.createElement('span');
        inner.appendChild(glyph(it.k));
        el.appendChild(inner);
        it.el = el;
        sync(it);

        el.addEventListener('pointerdown', (e) => {
          if (drag) return;
          e.preventDefault(); e.stopPropagation();
          select(it);
          const r = room.getBoundingClientRect();
          drag = { it, id: e.pointerId, r, dx: e.clientX - (r.left + it.x / 100 * r.width), dy: e.clientY - (r.top + it.y / 100 * r.height), moved: false };
          try { el.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
          el.classList.add('drag');
        });
        el.addEventListener('pointermove', (e) => {
          if (!drag || drag.it !== it || drag.id !== e.pointerId || !drag.r.width) return;
          it.x = clamp((e.clientX - drag.dx - drag.r.left) / drag.r.width * 100, 5, 95);
          it.y = clamp((e.clientY - drag.dy - drag.r.top) / drag.r.height * 100, 10, 95);
          if (!drag.moved) { drag.moved = true; api.beep('grab'); } // 집어 올림 (끌기 한 번에 한 번만)
          sync(it); placeTools();
        });
        const end = (e) => {
          if (!drag || drag.it !== it || drag.id !== e.pointerId) return;
          const moved = drag.moved;
          drag = null;
          el.classList.remove('drag');
          if (dead) return;
          if (moved) { api.beep('place'); save(); } // 내려놓음
          else api.beep('tick'); // 그냥 고르기
        };
        el.addEventListener('pointerup', end);
        el.addEventListener('pointercancel', end);
        el.addEventListener('lostpointercapture', end);
        room.appendChild(el);
      }
      function addItem(k, x, y) {
        if (st.items.length >= MAX) return null;
        const it = { k, x, y, s: CAT[k].s };
        st.items.push(it);
        mount(it, true);
        emptyHint.hidden = true;
        save();
        if (st.items.length >= 5) earn('🏡', '집들이 (가구 5개)', 350);
        return it;
      }

      ITEMS.forEach((c) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'ap-pick';
        const e = document.createElement('b'); e.textContent = c.e;
        const n = document.createElement('small'); n.textContent = c.n;
        b.append(e, n);
        b.addEventListener('click', () => {
          const onWall = c.k === 'frame';
          const it = addItem(c.k, 22 + Math.random() * 56, onWall ? 14 + Math.random() * 8 : 68 + Math.random() * 18);
          if (!it) { api.beep('wrong'); api.toast('방이 꽉 찼어요! 하나를 치우고 놓아 볼까요?'); return; }
          api.beep('place'); // 가구를 톡 내려놓음
          select(it);
          earn('🪑', '첫 가구 놓기', 350);
        });
        tray.appendChild(b);
      });

      tools.addEventListener('pointerdown', (e) => e.stopPropagation());
      tools.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b || !sel) return;
        const act = b.dataset.act;
        if (act === 'remove') {
          const it = sel;
          select(null);
          st.items.splice(st.items.indexOf(it), 1);
          it.el.remove();
          emptyHint.hidden = st.items.length > 0;
          api.beep('remove');
        } else {
          const was = sel.s;
          sel.s = clamp(Math.round((sel.s + (act === 'grow' ? 0.2 : -0.2)) * 10) / 10, 0.5, 2.6);
          sync(sel); placeTools();
          api.beep(sel.s === was ? 'tick' : act === 'grow' ? 'hop' : 'slip', sel.s === was ? null : { dur: 0.12 }); // 커지면 올라가는 소리, 작아지면 내려가는 소리
        }
        save();
      });
      room.addEventListener('pointerdown', () => select(null));

      /* ---------- 새로 꾸미기 (두 번 눌러야 지워짐) ---------- */
      function disarm() {
        if (resetArmed) { clearTimeout(resetArmed); timers.delete(resetArmed); resetArmed = 0; }
        resetBtn.textContent = '🧹 새로 꾸미기';
        resetBtn.classList.remove('armed');
      }
      resetBtn.addEventListener('click', () => {
        if (!resetArmed) {
          if (!st.items.length && !st.wall && !st.floor && !st.night) { api.beep('tick'); api.toast('벌써 새 집이에요!'); return; }
          resetBtn.textContent = '한 번 더 꾹!';
          resetBtn.classList.add('armed');
          api.beep('tick');
          resetArmed = later(() => { resetArmed = 0; disarm(); }, 2600);
          return;
        }
        disarm();
        select(null);
        st.items.forEach((it) => it.el.remove());
        st.items = []; st.wall = 0; st.floor = 0; st.night = false;
        paint(); save();
        api.beep('whoosh'); // 싹 치우고
        later(() => api.beep('sparkle'), 320); // 반짝
        api.toast('✨ 반짝반짝 새 집이 됐어요!');
      });

      /* ---------- 룸서비스 ---------- */
      bellBtn.addEventListener('click', () => {
        if (busy) return;
        busy = true; bellBtn.disabled = true;
        api.beep('bell'); // 딩~ (0.6초)
        const t = TREATS[Math.floor(Math.random() * TREATS.length)];
        const hop = document.createElement('div');
        hop.className = 'ap-hop';
        hop.innerHTML = '<div class="ap-hop-man"><i class="ap-hop-hat"></i><i class="ap-hop-head"></i><i class="ap-hop-body"></i></div><div class="ap-hop-tray"><span></span></div>';
        hop.querySelector('.ap-hop-tray span').appendChild(glyph(t.k));
        room.appendChild(hop);
        later(() => hop.classList.add('in'), 40);
        [760, 1000, 1240].forEach((ms) => later(() => api.beep('move'), ms)); // 종소리가 끝난 뒤 들어오는 발소리
        later(() => {
          hop.classList.add('gave');
          api.beep('correct'); // 배달 완료
          api.toast('🛎️ 룸서비스 왔어요! ' + t.n + ' 배달이요~');
          addItem(t.k, 30 + Math.random() * 6, 80 + Math.random() * 6);
          earn('🛎️', '룸서비스 부르기', 800);
        }, 1500);
        later(() => hop.classList.remove('in'), 2700);
        [2850, 3100, 3350, 3600].forEach((ms) => later(() => api.beep('move'), ms)); // 돌아가는 발소리
        later(() => { hop.remove(); busy = false; bellBtn.disabled = false; }, 4000);
      });

      st.items.forEach((it) => mount(it, false));
      paint();
      void dark;

      return function cleanup() {
        dead = true;
        owed.splice(0).forEach((a) => api.award(a[0], a[1])); // 아직 못 준 스티커는 닫히는 순간에 줌
        timers.forEach((id) => clearTimeout(id));
        timers.clear();
        drag = null; sel = null;
      };
    },
  });
})();
