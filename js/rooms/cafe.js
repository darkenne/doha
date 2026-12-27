/* ☕ 카페 — 음료 만들기: 마실 것 + 토핑을 컵에 쌓고 손님에게 주기 */
(function () {
  'use strict';

  const BASES = [
    { id: 'milk', e: '🥛', n: '우유', c: '#fff8e8' },
    { id: 'cocoa', e: '☕', n: '코코아', c: '#a8704a' },
    { id: 'berry', e: '🍓', n: '딸기우유', c: '#ffb0cd' },
    { id: 'juice', e: '🍊', n: '주스', full: '오렌지 주스', c: '#ffb03a' },
  ];
  const TOPS = [
    { id: 'cream', e: '🍦', n: '휘핑크림', m: '구름 퐁퐁' },
    { id: 'mallow', e: '🤍', n: '마시멜로', m: '마시멜로 듬뿍' },
    { id: 'syrup', e: '🍫', n: '초코 시럽', m: '초코 줄줄' },
    { id: 'cherry', e: '🍒', n: '체리', m: '체리 콕' },
    { id: 'sprk', e: '🌈', n: '스프링클', m: '반짝반짝' },
  ];
  const ANIMALS = ['🐻', '🐰', '🐱', '🐶', '🐼', '🦊', '🐧', '🐷', '🐸', '🐨'];
  const WAITING = ['목말라요~ 맛있는 거 주세요!', '달콤한 음료 한 잔 주세요!', '오늘은 뭐가 맛있어요?', '도하 카페 음료가 최고래요!'];
  const SPRK_COLORS = ['#ff6f61', '#ffc94d', '#5fd6b3', '#6ec3f4', '#8e6fe0', '#ff9ecb'];
  const rand = (n) => Math.floor(Math.random() * n);

  function h(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function drinkName(base, tops) {
    const bn = base.full || base.n;
    const mods = TOPS.filter((t) => tops.has(t.id)).map((t) => t.m);
    if (mods.length === 0) return '담백한 ' + bn;
    if (mods.length === TOPS.length) return '도하표 무지개 왕 스페셜 ' + bn;
    if (mods.length <= 2) return mods.join(' ') + ' ' + bn;
    const a = mods.splice(rand(mods.length), 1)[0];
    const b = mods[rand(mods.length)];
    return a + ' ' + b + ' ' + bn + ' 스페셜';
  }

  Hotel.register({
    id: 'cafe',
    title: '☕ 카페',

    facade(el) {
      const root = h('div', 'r-cafe-facade');
      root.appendChild(h('b', 'sign', '☕'));
      const cups = h('div', 'cups');
      for (let i = 0; i < 3; i++) cups.appendChild(h('i'));
      root.append(cups, h('div', 'counter'));
      el.appendChild(root);
    },

    open(stage, api) {
      let alive = true;
      const timers = new Set();
      const later = (fn, ms) => {
        const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
        timers.add(id);
        return id;
      };
      const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

      // 짧은 효과음: 아주 빠르게 연달아 눌러도 120ms 에 한 번만
      let lastSfx = 0;
      const sfx = (kind, opts) => {
        const now = Date.now();
        if (now - lastSfx < 120) return;
        lastSfx = now;
        api.beep(kind, opts);
      };

      let base = null;
      const tops = new Set();
      const tried = new Set();   // 이번에 만들어 본 마실 것들
      let serving = false;
      let lastAnimal = -1;
      let serveTimers = [];
      let lastPour = 0;
      const TOP_SFX = { cream: ['whoosh', { dur: 0.3 }], mallow: ['place'], syrup: ['slip', { dur: 0.7 }], cherry: ['hop'], sprk: ['sparkle'] };

      /* ----- 화면 만들기 ----- */
      const root = h('div', 'wrap');

      const baseCol = h('div', 'col bases');
      baseCol.appendChild(h('div', 'hd', '① 마실 것'));
      const baseBtns = BASES.map((b) => {
        const btn = h('button', 'opt');
        btn.type = 'button';
        btn.style.setProperty('--c', b.c);
        btn.append(h('i', '', b.e), h('span', '', b.n));
        btn.addEventListener('click', () => setBase(b));
        baseCol.appendChild(btn);
        return btn;
      });

      const topCol = h('div', 'col tops');
      topCol.appendChild(h('div', 'hd', '② 토핑'));
      const topBtns = TOPS.map((t) => {
        const btn = h('button', 'opt');
        btn.type = 'button';
        btn.append(h('i', '', t.e), h('span', '', t.n));
        btn.addEventListener('click', () => toggleTop(t));
        topCol.appendChild(btn);
        return btn;
      });

      const mid = h('div', 'mid');
      const banner = h('div', 'banner');
      const scene = h('div', 'scene');

      const cup = h('div', 'cup');
      const glass = h('div', 'glass');
      glass.appendChild(h('div', 'liq'));
      const syrup = h('div', 't t-syrup');
      syrup.innerHTML = '<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M4 10 Q14 -2 24 10 T44 10 T64 10 T84 10 Q92 4 97 10 M24 10 V28 M64 10 V34 M84 10 V22" pathLength="100"/></svg>';
      const mallow = h('div', 't t-mallow');
      for (let i = 0; i < 3; i++) mallow.appendChild(h('i'));
      const sprk = h('div', 't t-sprk');
      for (let i = 0; i < 10; i++) {
        const dot = h('i');
        dot.style.left = 6 + ((i * 37) % 86) + '%';
        dot.style.top = ((i * 53) % 80) + '%';
        dot.style.background = SPRK_COLORS[i % SPRK_COLORS.length];
        dot.style.rotate = (i * 47) % 180 + 'deg';
        sprk.appendChild(dot);
      }
      cup.append(
        h('div', 'pour'), h('div', 'straw'), glass,
        h('div', 't t-cream'), syrup, mallow, sprk, h('div', 't t-cherry', '🍒')
      );

      const cust = h('div', 'cust');
      const bub = h('p', 'bub');
      const face = h('i', 'face');
      cust.append(bub, face);
      scene.append(cup, cust);

      const bar = h('div', 'bar');
      const clearBtn = h('button', 'h-btn alt', '비우기');
      clearBtn.type = 'button';
      const doneBtn = h('button', 'h-btn', '완성!');
      doneBtn.type = 'button';
      clearBtn.addEventListener('click', () => { if (!serving) { sfx(base ? 'slip' : 'switch'); emptyCup(); } });
      doneBtn.addEventListener('click', () => (serving ? next() : serve()));
      bar.append(clearBtn, doneBtn);

      mid.append(banner, scene, bar);
      root.append(baseCol, mid, topCol);
      stage.appendChild(root);

      /* ----- 컵 ----- */
      function syncButtons() {
        BASES.forEach((b, i) => baseBtns[i].classList.toggle('on', base === b));
        TOPS.forEach((t, i) => topBtns[i].classList.toggle('on', tops.has(t.id)));
      }

      function emptyCup() {
        base = null;
        tops.clear();
        cup.className = 'cup';
        syncButtons();
        banner.textContent = '무엇을 만들까요?';
        banner.classList.remove('named');
      }

      function setBase(b) {
        if (serving) return;
        base = b;
        cup.style.setProperty('--liq', b.c);
        cup.classList.remove('full', 'pouring');
        void cup.offsetWidth;                 // 다시 따르는 모습
        cup.classList.add('full', 'pouring');
        // 쪼르르 1초 (따르는 중에 또 누르면 짧은 소리만)
        if (Date.now() - lastPour > 1000) { lastPour = Date.now(); api.beep('pour', { dur: 1 }); } else sfx('switch');
        banner.textContent = b.n + ' 쪼르르~ 토핑도 올려 볼까요?';
        syncButtons();
      }

      function toggleTop(t) {
        if (serving) return;
        if (!base) {
          api.toast('먼저 마실 것을 골라요! 🥛');
          sfx('wrong');
          kick(baseCol, 'nudge');
          return;
        }
        const on = !tops.has(t.id);
        if (on) tops.add(t.id); else tops.delete(t.id);
        cup.classList.toggle('has-' + t.id, on);
        if (on) sfx(TOP_SFX[t.id][0], TOP_SFX[t.id][1]); else sfx('remove');
        syncButtons();
      }

      /* ----- 손님 ----- */
      function newCustomer() {
        let a = rand(ANIMALS.length);
        if (a === lastAnimal) a = (a + 1) % ANIMALS.length;
        lastAnimal = a;
        face.textContent = ANIMALS[a];
        bub.textContent = WAITING[rand(WAITING.length)];
        cust.classList.remove('yum');
        kick(cust, 'in');
      }

      function serve() {
        if (!base) {
          api.toast('먼저 마실 것을 골라요! 🥛');
          sfx('wrong');
          kick(baseCol, 'nudge');
          return;
        }
        serving = true;
        const n = tops.size;
        banner.textContent = '✨ ' + drinkName(base, tops) + ' ✨';
        kick(banner, 'named');
        root.classList.add('serving');
        doneBtn.textContent = '하나 더!';
        doneBtn.classList.add('again');
        bub.textContent = '우와, 내 거예요? 꿀꺽꿀꺽…';

        // 소리 순서: 완성(새 스티커면 뼈대의 coin 이 대신) → 꿀꺽꿀꺽 → 손님 반응
        tried.add(base.id);
        let fresh = api.award('☕', '카페 첫 음료');
        if (n === TOPS.length) fresh = api.award('🍒', '토핑 몽땅 음료') || fresh;
        if (tried.size === BASES.length) fresh = api.award('🥤', '음료 네 가지 다 만들기') || fresh;
        if (!fresh) api.beep('correct');

        serveTimers.push(later(() => { cup.classList.add('sip'); cust.classList.add('yum'); api.beep('slurp', { dur: 1.5 }); }, 500));
        serveTimers.push(later(() => {
          bub.textContent = n === 0 ? '깔끔해서 좋아요! 😊'
            : n <= 2 ? '음~ 정말 맛있어요! 😋'
              : n < TOPS.length ? '우와, 엄청 달콤해요! 🤩'
                : '세상에서 제일 멋진 음료예요! 👑';
          api.confetti();
          api.beep(n === TOPS.length ? 'fanfare' : 'win');
        }, 2300));
      }

      function next() {
        serveTimers.forEach((id) => { clearTimeout(id); timers.delete(id); });
        serveTimers = [];
        serving = false;
        root.classList.remove('serving');
        doneBtn.textContent = '완성!';
        doneBtn.classList.remove('again');
        api.beep('bell', { dur: 0.45 });           // 딸랑, 다음 손님
        emptyCup();
        newCustomer();
      }

      emptyCup();
      newCustomer();

      return function cleanup() {
        alive = false;
        timers.forEach(clearTimeout);
        timers.clear();
      };
    },
  });
})();
