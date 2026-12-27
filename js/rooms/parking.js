/* B1 주차장 — 발레파킹 */
(function () {
  'use strict';

  /* 좌표는 160×100 가상 단위 (1칸 = .625cqw = 1cqh) */
  const INK = '#3a2a4d';
  const COLORS = [
    { n: '빨간색', c: '#ff6f61' }, { n: '노란색', c: '#ffc94d' }, { n: '초록색', c: '#58c26a' },
    { n: '파란색', c: '#4aa8f0' }, { n: '보라색', c: '#8e6fe0' }, { n: '분홍색', c: '#ff9ecb' },
  ];
  const BX = [66, 98, 130], LANE = 50, WAITX = 26, TURN = 12;
  const TYPES = [
    { k: 'sedan', c: '#ff9a3c' }, { k: 'sedan', c: '#35c2b0' }, { k: 'taxi', c: '#ffd23f' }, { k: 'bus', c: '#7ed957' },
    { k: 'police', c: '#ffffff' }, { k: 'fire', c: '#f0453a' }, { k: 'race', c: '#b08cff' },
  ];
  let totalParked = 0; // 페이지가 열려 있는 동안 계속 셈

  const easeOut = (k) => 1 - (1 - k) * (1 - k);
  const easeIn = (k) => k * k;
  const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* 꺾은선 경로: 길이로 위치와 방향을 구함 */
  function poly(p) {
    const L = [0];
    for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const total = L[L.length - 1];
    function at(d) {
      d = Math.max(0, Math.min(total, d));
      let i = 1;
      while (i < L.length - 1 && L[i] < d) i++;
      const t = (d - L[i - 1]) / (L[i] - L[i - 1] || 1);
      return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t];
    }
    function pose(d) {
      const a = at(d - 1.2), b = at(d + 1.2), c = at(d);
      return { x: c[0], y: c[1], r: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI };
    }
    return { total, pose };
  }
  const bayY = (i) => (i < 3 ? 27 : 73);
  function parkPath(i) {
    const bx = BX[i % 3], dir = i < 3 ? -1 : 1, pts = [[WAITX, LANE], [bx - TURN, LANE]];
    for (let s = 1; s <= 14; s++) {
      const t = s / 14, u = 1 - t; // 2차 베지어: (bx-TURN,50) → 꼭짓점 (bx,50) → (bx,50±TURN)
      pts.push([u * u * (bx - TURN) + 2 * u * t * bx + t * t * bx, LANE + t * t * TURN * dir]);
    }
    pts.push([bx, bayY(i)]);
    return poly(pts);
  }

  function carSVG(t) {
    const c = t.c, st = 'stroke="' + INK + '" stroke-linejoin="round"';
    const glass = 'fill="#bfe9ff" ' + st + ' stroke-width="2.5"';
    let s = '<svg viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
    [16, 66].forEach((x) => { s += '<rect x="' + x + '" y="1" width="18" height="9" rx="3" fill="#2b2238"/><rect x="' + x + '" y="40" width="18" height="9" rx="3" fill="#2b2238"/>'; });
    if (t.k === 'bus') {
      s += '<rect x="3" y="6" width="94" height="38" rx="8" fill="' + c + '" ' + st + ' stroke-width="3"/>';
      s += '<path d="M81 10 L90 12 Q93 25 90 38 L81 40 Z" ' + glass + '/>';
      [16, 37, 58].forEach((x) => { s += '<rect x="' + x + '" y="15" width="15" height="20" rx="3" fill="#fff" fill-opacity=".45" ' + st + ' stroke-width="2"/>'; });
      s += '<rect x="4.5" y="13" width="4" height="7" rx="2" fill="#ff4d4d"/><rect x="4.5" y="30" width="4" height="7" rx="2" fill="#ff4d4d"/>';
    } else if (t.k === 'race') {
      s += '<rect x="2" y="5" width="9" height="40" rx="3" fill="#2b2238"/>';
      s += '<rect x="87" y="6" width="8" height="38" rx="3" fill="' + c + '" ' + st + ' stroke-width="2.5"/>';
      s += '<rect x="7" y="10" width="84" height="30" rx="14" fill="' + c + '" ' + st + ' stroke-width="3"/>';
      s += '<rect x="14" y="22" width="72" height="6" fill="#fff"/>';
      s += '<ellipse cx="50" cy="25" rx="12" ry="9" ' + glass + '/>';
      s += '<circle cx="28" cy="25" r="7" fill="#fff" ' + st + ' stroke-width="2"/><text x="28" y="29" font-size="10" text-anchor="middle" fill="' + INK + '" font-family="sans-serif" font-weight="700">7</text>';
    } else {
      s += '<rect x="5" y="7" width="90" height="36" rx="13" fill="' + c + '" ' + st + ' stroke-width="3"/>';
      if (t.k === 'police') s += '<path d="M83 13 V37 M15 13 V37" stroke="#2f7de1" stroke-width="5" stroke-linecap="round"/>';
      s += '<path d="M63 11 L75 14 Q79 25 75 36 L63 39 Z" ' + glass + '/>';
      if (t.k === 'fire') {
        s += '<path d="M14 19 H58 M14 31 H58" stroke="#f2f2f7" stroke-width="3.5" stroke-linecap="round"/>';
        s += '<path d="M20 19 V31 M28 19 V31 M36 19 V31 M44 19 V31 M52 19 V31" stroke="#f2f2f7" stroke-width="2.5"/>';
      } else {
        s += '<path d="M31 12 L22 15 Q19 25 22 35 L31 38 Z" ' + glass + '/>';
        s += '<rect x="33" y="12" width="28" height="26" rx="5" fill="#fff" fill-opacity=".3"/>';
      }
      if (t.k === 'taxi') s += '<rect x="41" y="18" width="12" height="14" rx="3" fill="#ff9a3c" ' + st + ' stroke-width="2"/>';
      if (t.k === 'police') s += '<rect x="43" y="13" width="8" height="12" rx="2" fill="#ff4d4d" ' + st + ' stroke-width="1.5"/><rect x="43" y="25" width="8" height="12" rx="2" fill="#2f7de1" ' + st + ' stroke-width="1.5"/>';
      s += '<rect x="5.5" y="12" width="4" height="7" rx="2" fill="#ff4d4d"/><rect x="5.5" y="31" width="4" height="7" rx="2" fill="#ff4d4d"/>';
    }
    if (t.k !== 'race') {
      const hx = t.k === 'bus' ? 94 : 91;
      s += '<circle cx="' + hx + '" cy="15" r="3" fill="#fff6b0" ' + st + ' stroke-width="1.5"/><circle cx="' + hx + '" cy="35" r="3" fill="#fff6b0" ' + st + ' stroke-width="1.5"/>';
    }
    return s + '</svg>';
  }

  Hotel.register({
    id: 'parking',
    title: '🚗 주차장 — 주차를 도와줘요!',

    facade(el) {
      el.innerHTML =
        '<div class="r-parking-facade">' +
          '<i class="pkf-pillar" style="left:22%"></i><i class="pkf-pillar" style="left:48%"></i><i class="pkf-pillar" style="left:74%"></i>' +
          '<span class="pkf-car" style="left:30%">🚙</span><span class="pkf-car" style="left:56%">🚕</span><span class="pkf-car pkf-last" style="left:82%">🚌</span>' +
          '<div class="pkf-sign">P</div>' +
          '<span class="pkf-drive">🚗</span>' +
        '</div>';
    },

    open(stage, api) {
      let dead = false, raf = 0;
      const timers = new Set(), tweens = [];
      const later = (fn, ms) => {
        const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms);
        timers.add(id);
        return id;
      };
      const cancel = (id) => { clearTimeout(id); timers.delete(id); };

      stage.innerHTML =
        '<div class="pk-lane"><span>➜</span><span>➜</span><span>➜</span></div>' +
        '<div class="pk-bays"></div>' +
        '<div class="pk-cars"></div>' +
        '<div class="pk-bubble"></div>' +
        '<div class="pk-hud"><b>P</b><span class="pk-count"></span></div>' +
        '<button type="button" class="h-btn pk-honk-btn">📣 빵빵!</button>' +
        '<div class="pk-banner">만차! 🎉</div>';
      const baysEl = stage.querySelector('.pk-bays'), carsEl = stage.querySelector('.pk-cars');
      const bubble = stage.querySelector('.pk-bubble'), banner = stage.querySelector('.pk-banner');
      const countEl = stage.querySelector('.pk-count');

      let colors = [], occ = [], target = -1, current = null, state = 'idle', wrong = 0, askT = 0, lastType = null;

      /* ---------- 움직임 ---------- */
      function place(car, p) {
        car.el.style.transform = 'translate(calc(' + (p.x * 0.625).toFixed(3) + 'cqw - 50%), calc(' + p.y.toFixed(3) + 'cqh - 50%)) rotate(' + p.r.toFixed(2) + 'deg)';
      }
      function tick(now) {
        raf = 0;
        if (dead) return;
        for (let i = tweens.length - 1; i >= 0; i--) {
          const tw = tweens[i];
          const k = Math.max(0, Math.min(1, (now - tw.t0) / tw.dur));
          place(tw.car, tw.path.pose(tw.from + (tw.to - tw.from) * tw.ease(k)));
          if (k >= 1) { tweens.splice(i, 1); if (tw.done) tw.done(); }
        }
        if (tweens.length && !raf && !dead) raf = requestAnimationFrame(tick);
      }
      function drive(car, path, from, to, dur, ease, done) {
        tweens.push({ car, path, from, to, dur, ease, done, t0: performance.now() });
        if (!raf) raf = requestAnimationFrame(tick);
      }

      /* ---------- 주차 칸 ---------- */
      const bays = [];
      for (let i = 0; i < 6; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pk-bay ' + (i < 3 ? 'top' : 'bot');
        b.style.left = ((BX[i % 3] - 14) * 0.625) + 'cqw';
        const n = document.createElement('b'); n.textContent = i + 1;
        b.appendChild(n);
        b.addEventListener('click', () => tapBay(i));
        baysEl.appendChild(b);
        bays.push(b);
      }
      [50, 82, 114, 146].forEach((x) => {
        [39, 61].forEach((y) => {
          const p = document.createElement('i');
          p.className = 'pk-pillar';
          p.style.left = (x * 0.625) + 'cqw'; p.style.top = y + 'cqh';
          baysEl.appendChild(p);
        });
      });
      function retrigger(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
      function showCount() { countEl.textContent = '주차 ' + totalParked + '대'; }

      /* ---------- 손님 차 ---------- */
      function ask() {
        const col = colors[target];
        bubble.innerHTML = '<i style="background:' + col.c + '"></i><b>' + col.n + ' ' + (target + 1) + '번</b>에<br>주차해 주세요!';
        bubble.classList.add('on');
      }
      function nextCar() {
        const free = [];
        occ.forEach((o, i) => { if (!o) free.push(i); });
        if (!free.length) return;
        target = pick(free); wrong = 0;
        let type = pick(TYPES);
        if (type === lastType) type = TYPES[(TYPES.indexOf(type) + 1) % TYPES.length];
        lastType = type;
        const el = document.createElement('div');
        el.className = 'pk-car';
        el.innerHTML = '<div class="pk-carin">' + carSVG(type) + '</div>';
        const car = { el };
        current = car; state = 'arriving';
        const p = poly([[-18, LANE], [WAITX, LANE]]);
        place(car, p.pose(0));
        carsEl.appendChild(el);
        drive(car, p, 0, p.total, 900, easeOut, () => { state = 'waiting'; api.beep('pop'); ask(); });
      }
      function tapBay(i) {
        if (state !== 'waiting') return;
        if (i === target) {
          state = 'driving';
          if (askT) { cancel(askT); askT = 0; }
          bubble.classList.remove('on');
          bays[i].classList.remove('pk-hint');
          api.beep('kick');
          const car = current, p = parkPath(i);
          drive(car, p, 0, p.total, 1500, easeInOut, () => parked(i, car, p));
          return;
        }
        wrong++;
        api.beep('tick');
        retrigger(bays[i], 'pk-no');
        bubble.innerHTML = occ[i]
          ? '여기는 벌써 찼어요!<br><b>' + (target + 1) + '번</b>을 찾아볼까요?'
          : '여기는 <b>' + (i + 1) + '번</b>이에요,<br><b>' + (target + 1) + '번</b>을 찾아볼까요?';
        if (askT) cancel(askT);
        askT = later(() => { askT = 0; if (state === 'waiting') ask(); }, 2600);
        if (wrong >= 2) bays[target].classList.add('pk-hint');
      }
      function parked(i, car, p) {
        occ[i] = { car, p };
        current = null; state = 'parked';
        bays[i].classList.add('pk-full');
        retrigger(bays[i], 'pk-yay');
        totalParked++; showCount();
        api.beep('coin');
        api.award('🚗', '첫 주차');
        if (totalParked >= 10) api.award('🏆', '자동차 10대 주차');
        if (occ.every(Boolean)) {
          state = 'full';
          banner.classList.add('on');
          api.beep('win'); api.confetti();
          api.award('🅿️', '만차 달성');
          later(() => { banner.classList.remove('on'); state = 'leaving'; leaveNext(0); }, 2000);
        } else {
          later(nextCar, 650);
        }
      }
      const ORDER = [2, 5, 1, 4, 0, 3]; // 출구에 가까운 칸부터
      function leaveNext(k) {
        if (k >= ORDER.length) { later(newRound, 900); return; }
        const i = ORDER[k], o = occ[i], bx = BX[i % 3];
        occ[i] = null;
        bays[i].classList.remove('pk-full', 'pk-yay');
        if (!o) { leaveNext(k + 1); return; }
        drive(o.car, o.p, o.p.total, bx - TURN - WAITX - 1.5, 750, easeInOut, () => {
          const out = poly([[bx - TURN - 1.5, LANE], [182, LANE]]);
          drive(o.car, out, 0, out.total, 950, easeIn, () => o.car.el.remove());
          leaveNext(k + 1);
        });
      }
      function newRound() {
        colors = shuffle(COLORS.slice());
        occ = [null, null, null, null, null, null];
        bays.forEach((b, i) => {
          b.style.setProperty('--c', colors[i].c);
          b.setAttribute('aria-label', colors[i].n + ' ' + (i + 1) + '번');
          b.classList.remove('pk-full', 'pk-hint', 'pk-no', 'pk-yay');
        });
        nextCar();
      }

      stage.querySelector('.pk-honk-btn').addEventListener('click', () => {
        api.beep('kick');
        later(() => api.beep('kick'), 170);
        carsEl.querySelectorAll('.pk-carin').forEach((c) => retrigger(c, 'pk-honk'));
        const h = document.createElement('div');
        h.className = 'pk-toot';
        h.textContent = '빵빵!';
        h.style.left = (20 + Math.random() * 2) + 'cqw';
        stage.appendChild(h);
        later(() => h.remove(), 900);
      });

      showCount();
      newRound();

      return function cleanup() {
        dead = true;
        if (raf) cancelAnimationFrame(raf);
        raf = 0; tweens.length = 0;
        timers.forEach((id) => clearTimeout(id));
        timers.clear();
      };
    },
  });
})();
