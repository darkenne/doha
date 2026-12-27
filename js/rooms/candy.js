/* 🍭 사탕 가게 — 손님이 주문한 만큼 봉지에 담아 주기 */
(function () {
  'use strict';

  // j: 이름이 받침으로 끝나면 1 (이랑/랑, 이/가, 은/는 고르기)
  const KINDS = [
    { e: '🍭', n: '롤리팝', j: 1 },
    { e: '🍬', n: '사탕', j: 1 },
    { e: '🍫', n: '초콜릿', j: 1 },
    { e: '🍡', n: '경단', j: 1 },
    { e: '🍩', n: '도넛', j: 1 },
    { e: '🧁', n: '컵케이크', j: 0 },
  ];
  const ANIMALS = ['🐰', '🐻', '🐱', '🐶', '🐼', '🦊', '🐯', '🐷', '🐸', '🐵', '🐨', '🐹'];
  const THANKS = ['고마워요! 잘 먹을게요 💕', '우와, 딱 맞아요! 최고! 🎉', '냠냠, 맛있겠다! 고마워요 😋'];
  const BAG_MAX = 8;
  const rand = (n) => Math.floor(Math.random() * n);

  function h(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  Hotel.register({
    id: 'candy',
    title: '🍭 사탕 가게',

    facade(el) {
      const root = h('div', 'r-candy-facade');
      root.appendChild(h('div', 'aw'));
      const jars = h('div', 'jars');
      ['🍬', '🍭', '🍫'].forEach((e) => jars.appendChild(h('i', '', e)));
      root.appendChild(jars);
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
      const cancel = (id) => { clearTimeout(id); timers.delete(id); };
      const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

      let bag = [];        // 담긴 사탕 종류 번호들
      let order = [];      // [{ k, c }]
      let orderText = '';
      let served = 0;
      let busy = false;
      let lastAnimal = -1;
      let hintTimer = 0;

      /* ----- 화면 만들기 ----- */
      const root = h('div', 'wrap');

      const shelves = h('div', 'shelves');
      const jarEls = KINDS.map((kind, k) => {
        const jar = h('button', 'jar');
        jar.type = 'button';
        jar.setAttribute('aria-label', kind.n + ' 담기');
        jar.appendChild(h('span', 'lid'));
        const glass = h('span', 'glass');
        for (let i = 0; i < 3; i++) glass.appendChild(h('i', '', kind.e));
        jar.appendChild(glass);
        jar.appendChild(h('span', 'name', kind.n));
        jar.addEventListener('click', () => addToBag(k, jar));
        shelves.appendChild(jar);
        return jar;
      });

      const side = h('div', 'side');
      const top = h('div', 'top');
      const cust = h('div', 'cust');
      const bubble = h('div', 'bubble');
      const say = h('p', 'say');
      const want = h('div', 'want');
      bubble.append(say, want);
      top.append(cust, bubble);

      const bagEl = h('div', 'bag');
      const items = h('div', 'items');
      const cnt = h('b', 'cnt', '0개');
      bagEl.append(items, cnt);

      const bar = h('div', 'bar');
      const servedEl = h('span', 'served', '⭐ 0명');
      const done = h('button', 'h-btn', '포장 완료!');
      done.type = 'button';
      done.addEventListener('click', check);
      bar.append(servedEl, done);

      side.append(top, bagEl, bar);
      root.append(shelves, side);
      stage.appendChild(root);

      /* ----- 손님 · 주문 ----- */
      function newCustomer() {
        let a = rand(ANIMALS.length);
        if (a === lastAnimal) a = (a + 1) % ANIMALS.length;
        lastAnimal = a;
        cust.textContent = ANIMALS[a];
        cust.classList.remove('happy');
        kick(cust, 'in');

        const two = served >= 1 && Math.random() < 0.6;
        const k1 = rand(KINDS.length);
        if (two) {
          let k2 = rand(KINDS.length - 1);
          if (k2 >= k1) k2++;
          const c1 = 1 + rand(4);            // 1~4
          const c2 = 1 + rand(5 - c1);       // 합쳐서 5개까지
          order = [{ k: k1, c: c1 }, { k: k2, c: c2 }];
        } else {
          order = [{ k: k1, c: 1 + rand(served < 1 ? 3 : 5) }];
        }
        orderText = order.map((o, i) => {
          const kind = KINDS[o.k];
          const tail = i < order.length - 1 ? (kind.j ? '이랑 ' : '랑 ') : ' 주세요!';
          return kind.n + ' ' + o.c + '개' + tail;
        }).join('');

        cancel(hintTimer);
        say.textContent = orderText;
        want.textContent = '';
        order.forEach((o) => {
          const g = h('span', 'grp');
          for (let i = 0; i < o.c; i++) g.appendChild(h('i', '', KINDS[o.k].e));
          want.appendChild(g);
        });
      }

      function hint(text) {
        cancel(hintTimer);
        say.textContent = text;
        kick(cust, 'wig');
        api.beep('tick');
        hintTimer = later(() => { say.textContent = orderText; }, 2800);
      }

      /* ----- 봉지 ----- */
      function renderBag(newIndex) {
        items.textContent = '';
        bag.forEach((k, i) => {
          const b = h('button', 'it' + (i === newIndex ? ' new' : ''), KINDS[k].e);
          b.type = 'button';
          b.setAttribute('aria-label', KINDS[k].n + ' 빼기');
          b.addEventListener('click', () => {
            if (busy) return;
            bag.splice(i, 1);
            api.beep('tick');
            renderBag(-1);
          });
          items.appendChild(b);
        });
        cnt.textContent = bag.length + '개';
        bagEl.classList.toggle('empty', bag.length === 0);
      }

      function fly(emoji, from) {
        if (!from.getBoundingClientRect) return;
        const sr = stage.getBoundingClientRect();
        const a = from.getBoundingClientRect();
        const b = bagEl.getBoundingClientRect();
        if (!sr.width || !sr.height) return;
        const f = h('i', 'fly', emoji);
        const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
        const dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
        f.style.left = ((ax - sr.left) / sr.width) * 100 + '%';
        f.style.top = ((ay - sr.top) / sr.height) * 100 + '%';
        root.appendChild(f);
        if (!f.animate) { f.remove(); return; }
        const hop = Math.min(0, dy / 2) - sr.height * 0.2;
        const anim = f.animate([
          { transform: 'translate(-50%,-50%) scale(1)' },
          { transform: 'translate(calc(-50% + ' + dx / 2 + 'px), calc(-50% + ' + hop + 'px)) scale(1.35) rotate(180deg)', offset: 0.5 },
          { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(.7) rotate(360deg)' },
        ], { duration: 420, easing: 'ease-in-out' });
        anim.onfinish = anim.oncancel = () => f.remove();
      }

      function addToBag(k, jar) {
        if (busy) return;
        if (bag.length >= BAG_MAX) { hint('봉지가 꽉 찼어요! 눌러서 빼 줘요'); return; }
        bag.push(k);
        api.beep('pop');
        kick(jar, 'tap');
        fly(KINDS[k].e, jar);
        renderBag(bag.length - 1);
      }

      /* ----- 포장 완료 ----- */
      function check() {
        if (busy) return;
        if (!bag.length) { hint('봉지가 비었어요! 병을 눌러 담아요'); return; }
        const have = {};
        bag.forEach((k) => { have[k] = (have[k] || 0) + 1; });
        for (const o of order) {
          const need = o.c - (have[o.k] || 0);
          if (need > 0) { hint(KINDS[o.k].n + ' ' + (need === 1 ? '하나' : need + '개') + ' 더 필요해요!'); return; }
        }
        for (const o of order) {
          if (have[o.k] > o.c) { hint(KINDS[o.k].n + (KINDS[o.k].j ? '이' : '가') + ' 너무 많아요! 눌러서 빼 줘요'); return; }
        }
        const wanted = order.map((o) => o.k);
        const extra = bag.find((k) => wanted.indexOf(k) < 0);
        if (extra !== undefined) { hint(KINDS[extra].n + (KINDS[extra].j ? '은' : '는') + ' 안 시켰어요! 눌러서 빼 줘요'); return; }

        // 딱 맞아요!
        busy = true;
        served++;
        cancel(hintTimer);
        say.textContent = THANKS[rand(THANKS.length)];
        cust.classList.remove('wig', 'in');
        cust.classList.add('happy');
        bagEl.classList.add('go');
        servedEl.textContent = '⭐ ' + served + '명';
        api.beep('win');
        api.confetti();
        if (served === 1) api.award('🍭', '사탕 가게 첫 손님');
        if (served === 3) api.award('🍬', '사탕 가게 손님 3명');
        if (served === 5) api.award('🏆', '사탕 가게 손님 5명');
        later(() => {
          bag = [];
          bagEl.classList.remove('go');
          renderBag(-1);
          newCustomer();
          busy = false;
        }, 1900);
      }

      renderBag(-1);
      newCustomer();

      return function cleanup() {
        alive = false;
        timers.forEach(clearTimeout);
        timers.clear();
      };
    },
  });
})();
