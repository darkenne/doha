/* 🍳 조식 식당 — 뷔페에서 쟁반에 담고, 냠냠 먹고, 요리사 선생님 칭찬 듣기 */
(function () {
  'use strict';

  const DISHES = [
    { id: 'pancake', e: '🥞', n: '팬케이크' },
    { id: 'egg', e: '🍳', n: '계란' },
    { id: 'bacon', e: '🥓', n: '베이컨' },
    { id: 'croissant', e: '🥐', n: '크루아상' },
    { id: 'waffle', e: '🧇', n: '와플' },
    { id: 'rice', e: '🍚', n: '밥' },
    { id: 'soup', e: '🥣', n: '미역국' },
    { id: 'fruit', e: '🍓', n: '과일' },
    { id: 'juice', e: '🧃', n: '주스' },
    { id: 'milk', e: '🥛', n: '우유' },
  ];
  const TRAY_MAX = 6;       // 쟁반 칸 수 (팬케이크 탑은 한 칸)
  const STACK_MAX = 8;      // 팬케이크 최대 높이
  const TOWER = 5;          // 이만큼 쌓으면 "팬케이크 탑"
  const HELLO = '먹고 싶은 걸 눌러 담아요! 팬케이크는 쌓을 수 있어요 🥞';

  function h(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  Hotel.register({
    id: 'breakfast',
    title: '🍳 조식 식당',

    facade(el) {
      const root = h('div', 'r-breakfast-facade');
      root.appendChild(h('b', 'chef', '👨‍🍳'));
      const row = h('div', 'row');
      ['🥞', '🍳', '🥐', '🧇', '🍓'].forEach((e) => row.appendChild(h('i', '', e)));
      root.append(row, h('div', 'counter'));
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
      const DRINKS = { juice: 1, milk: 1, soup: 1 };

      let tray = [];      // [{ d: 음식, n: 개수(팬케이크만 1보다 큼) }]
      let busy = false;   // 먹는 중

      /* ----- 화면 만들기 ----- */
      const root = h('div', 'wrap');

      const buffet = h('div', 'buffet');
      DISHES.forEach((d) => {
        const b = h('button', 'dish');
        b.type = 'button';
        b.append(h('i', '', d.e), h('span', '', d.n));
        b.addEventListener('click', () => add(d, b));
        buffet.appendChild(b);
      });

      const chef = h('div', 'chef');
      const chefFace = h('i', 'face', '👨‍🍳');
      const chefSay = h('p', 'say', HELLO);
      chef.append(chefFace, chefSay);

      const trayEl = h('div', 'tray');
      const slots = h('div', 'slots');
      const count = h('b', 'count');
      const nyam = h('div', 'nyam', '냠냠!');
      trayEl.append(slots, count, nyam);

      const eatBtn = h('button', 'h-btn eat', '잘 먹겠습니다!');
      eatBtn.type = 'button';
      eatBtn.addEventListener('click', eat);

      root.append(buffet, chef, trayEl, eatBtn);
      stage.appendChild(root);

      function say(text) {
        chefSay.textContent = text;
        kick(chef, 'talk');
      }

      /* ----- 쟁반 ----- */
      // changed: 방금 바뀐 칸 번호(-1 이면 없음), grew: 새로 올라온 것인지
      function render(changed, grew) {
        slots.textContent = '';
        tray.forEach((t, i) => {
          const b = h('button', 'it' + (t.n > 1 || t.d.id === 'pancake' ? ' stack' : ''));
          b.type = 'button';
          b.setAttribute('aria-label', t.d.n + ' 빼기');
          for (let k = 0; k < t.n; k++) {
            const piece = h('i', '', t.d.e);
            piece.style.setProperty('--i', k);
            if (i === changed && grew && k === t.n - 1) piece.className = 'new';
            b.appendChild(piece);
          }
          if (t.n > 1) b.appendChild(h('em', '', '×' + t.n));
          if (i === changed && t.n > 1) b.classList.add('wob');
          b.addEventListener('click', () => remove(i));
          slots.appendChild(b);
        });
        count.textContent = '쟁반 ' + tray.length + '/' + TRAY_MAX;
        trayEl.classList.toggle('empty', tray.length === 0);
      }

      function add(d, btn) {
        if (busy) return;
        let i = -1;
        if (d.id === 'pancake') i = tray.findIndex((t) => t.d === d);
        if (i >= 0) {
          if (tray[i].n >= STACK_MAX) { sfx('wrong'); say('우와, 더 쌓으면 무너져요! 😆'); return; }
          tray[i].n++;
          if (tray[i].n === TOWER) say('팬케이크가 점점 높아져요! 🥞');
        } else {
          if (tray.length >= TRAY_MAX) { sfx('wrong'); say('쟁반이 꽉 찼어요! 쟁반에서 눌러 빼도 돼요'); return; }
          tray.push({ d: d, n: 1 });
          i = tray.length - 1;
        }
        // 접시는 톡, 팬케이크는 통통 쌓이고, 탑이 되는 순간엔 반짝
        sfx(d.id !== 'pancake' || tray[i].n === 1 ? 'place' : tray[i].n === TOWER ? 'sparkle' : 'bounce');
        kick(btn, 'tap');
        render(i, true);
      }

      function remove(i) {
        if (busy || !tray[i]) return;
        if (tray[i].n > 1) tray[i].n--;
        else tray.splice(i, 1);
        sfx('remove');
        render(tray[i] && tray[i].n > 1 ? i : -1, false);
      }

      /* ----- 먹기 ----- */
      function eat() {
        if (busy) return;
        if (!tray.length) { sfx('wrong'); say('먹고 싶은 걸 쟁반에 먼저 담아 봐요! 😊'); return; }
        busy = true;
        const fruit = tray.some((t) => t.d.id === 'fruit');
        const stack = tray.find((t) => t.d.id === 'pancake');
        const pancakes = stack ? stack.n : 0;
        const distinct = new Set(tray.map((t) => t.d.id)).size;
        const only = distinct === 1 ? tray[0].d : null;

        root.classList.add('eating');
        say('냠냠냠… 😋');

        (function bite() {
          if (!tray.length) {
            // 스티커는 여기서 먼저 (뼈대의 coin), 축하 소리는 조금 뒤에 — 겹치지 않게
            api.award('🍳', '첫 조식');
            if (fruit && distinct >= 4) api.award('🥗', '골고루 먹기');
            if (pancakes >= TOWER) api.award('🥞', '팬케이크 탑');
            later(() => finish(distinct, fruit, pancakes, only), 450);
            return;
          }
          const last = tray[tray.length - 1];
          let wait = 380;
          if (last.n > 1) { last.n--; wait = 170; api.beep('munch', { dur: 0.13 }); }
          else { tray.pop(); api.beep(DRINKS[last.d.id] ? 'slurp' : 'munch', { dur: DRINKS[last.d.id] ? 0.3 : 0.21 }); }
          render(-1, false);
          later(bite, wait);
        })();
      }

      function finish(distinct, fruit, pancakes, only) {
        const tower = pancakes >= TOWER;
        const balanced = fruit && distinct >= 4;
        let msg;
        if (tower && balanced) msg = '팬케이크 탑에 골고루까지! 완벽해요! 🏆';
        else if (tower) msg = '우와, 팬케이크 탑! 🥞🥞🥞';
        else if (balanced) msg = '골고루 먹었네요! 최고! 👍';
        else if (only) msg = only.e + ' 정말 좋아하는군요! 😄';
        else if (!fruit) msg = '맛있게 먹었네요! 다음엔 과일도 어때요? 🍓';
        else msg = '잘 먹었어요! 더 여러 가지 담아 볼까요? 😊';

        root.classList.remove('eating');
        busy = false;
        say(msg);
        api.beep(tower || balanced ? 'fanfare' : 'win');
        if (tower || balanced) api.confetti();
      }

      render(-1, false);

      return function cleanup() {
        alive = false;
        timers.forEach(clearTimeout);
        timers.clear();
      };
    },
  });
})();
