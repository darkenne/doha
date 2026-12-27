/* B1 주차장 — 발레파킹 */
(function () {
  'use strict';

  /* 좌표는 가상 단위. 가로(16:10): 160×100, 1칸 = .625cqw × 1cqh.
     세로(휴대폰): 위쪽 100×100 정사각형이 주차장, 1칸 = 1cqw × 1cqw. */
  const INK = '#3a2a4d';
  const COLORS = [
    { n: '빨간색', c: '#ff6f61' }, { n: '노란색', c: '#ffc94d' }, { n: '초록색', c: '#58c26a' },
    { n: '파란색', c: '#4aa8f0' }, { n: '보라색', c: '#8e6fe0' }, { n: '분홍색', c: '#ff9ecb' },
  ];
  const GEO_WIDE = { ux: 0.625, yu: 'cqh', BX: [66, 98, 130], HALF: 14, LANE: 50, WAITX: 26, TURN: 12, TOPY: 27, BOTY: 73, START: -18, EXIT: 182, PX: [50, 82, 114, 146], PY: [39, 61] };
  const GEO_TALL = { ux: 1, yu: 'cqw', BX: [38, 62, 86], HALF: 11, LANE: 50, WAITX: 12, TURN: 12, TOPY: 26, BOTY: 74, START: -14, EXIT: 116, PX: [26, 50, 74, 98], PY: [38.5, 61.5] };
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
  function parkPath(G, i) {
    const bx = G.BX[i % 3], dir = i < 3 ? -1 : 1, LANE = G.LANE, TURN = G.TURN, pts = [[G.WAITX, LANE], [bx - TURN, LANE]];
    for (let s = 1; s <= 14; s++) {
      const t = s / 14, u = 1 - t; // 2차 베지어: (bx-TURN,50) → 꼭짓점 (bx,50) → (bx,50±TURN)
      pts.push([u * u * (bx - TURN) + 2 * u * t * bx + t * t * bx, LANE + t * t * TURN * dir]);
    }
    pts.push([bx, i < 3 ? G.TOPY : G.BOTY]);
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

      /* 스티커는 그 순간의 효과음이 끝난 뒤에 준다 (뼈대의 스티커 소리와 겹치지 않게). 닫히면 바로 줌 */
      const owed = [];
      function earn(emoji, label, ms) {
        const a = [emoji, label];
        owed.push(a);
        later(() => { owed.splice(owed.indexOf(a), 1); api.award(emoji, label); }, ms);
      }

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

      let colors = [], occ = [], target = -1, current = null, state = 'idle', wrong = 0, askT = 0, lastType = null, lastHonk = -1e9;

      /* ---------- 움직임 ---------- */
      let G = stage.clientHeight > stage.clientWidth ? GEO_TALL : GEO_WIDE;
      function place(car, p) {
        car.el.style.transform = 'translate(calc(' + (p.x * G.ux).toFixed(3) + 'cqw - 50%), calc(' + p.y.toFixed(3) + G.yu + ' - 50%)) rotate(' + p.r.toFixed(2) + 'deg)';
      }
      function tick(now) {
        raf = 0;
        if (dead) return;
        for (let i = tweens.length - 1; i >= 0; i--) {
          const tw = tweens[i];
          const k = Math.max(0, Math.min(1, (now - tw.t0) / tw.dur));
          place(tw.car, tw.s.path.pose(tw.s.from + (tw.s.to - tw.s.from) * tw.ease(k)));
          if (k >= 1) { tweens.splice(i, 1); if (tw.done) tw.done(); }
        }
        if (tweens.length && !raf && !dead) raf = requestAnimationFrame(tick);
      }
      /* spec(): 지금 배치(G)에 맞는 { path, from, to } — 화면이 돌아가면 다시 계산 */
      function drive(car, spec, dur, ease, done) {
        tweens.push({ car, spec, s: spec(), dur, ease, done, t0: performance.now() });
        if (!raf) raf = requestAnimationFrame(tick);
      }

      /* ---------- 주차 칸 ---------- */
      const bays = [];
      for (let i = 0; i < 6; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pk-bay ' + (i < 3 ? 'top' : 'bot');
        const n = document.createElement('b'); n.textContent = i + 1;
        b.appendChild(n);
        b.addEventListener('click', () => tapBay(i));
        baysEl.appendChild(b);
        bays.push(b);
      }
      const pillars = [];
      for (let i = 0; i < 8; i++) {
        const p = document.createElement('i');
        p.className = 'pk-pillar';
        baysEl.appendChild(p);
        pillars.push(p);
      }
      function layout() {
        bays.forEach((b, i) => { b.style.left = ((G.BX[i % 3] - G.HALF) * G.ux) + 'cqw'; });
        pillars.forEach((p, i) => { p.style.left = (G.PX[i >> 1] * G.ux) + 'cqw'; p.style.top = G.PY[i & 1] + G.yu; });
      }
      const parkSpec = (i) => () => { const p = parkPath(G, i); return { path: p, from: 0, to: p.total }; };
      const waitSpec = () => { const p = poly([[G.START, G.LANE], [G.WAITX, G.LANE]]); return { path: p, from: 0, to: p.total }; };
      /* 휴대폰을 돌려 무대 모양이 바뀌면: 칸·기둥·세워 둔 차·달리는 차를 새 배치로 옮김 */
      function relayout() {
        const next = stage.clientHeight > stage.clientWidth ? GEO_TALL : GEO_WIDE;
        if (next === G || !stage.clientWidth) return;
        G = next;
        layout();
        tweens.forEach((tw) => { tw.s = tw.spec(); });
        occ.forEach((o, i) => { if (o) { const s = parkSpec(i)(); place(o.car, s.path.pose(s.to)); } });
        if (current && state === 'waiting') { const s = waitSpec(); place(current, s.path.pose(s.to)); }
      }
      layout();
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
        place(car, waitSpec().path.pose(0));
        carsEl.appendChild(el);
        api.beep('engine', { dur: 0.8 }); // 들어오는 동안 부릉
        drive(car, waitSpec, 900, easeOut, () => {
          state = 'waiting';
          api.beep('brake'); // 끼익 멈춤
          later(() => { if (state === 'waiting' && current === car) { ask(); api.beep('bubble'); } }, 260); // 말풍선 뿅
        });
      }
      function tapBay(i) {
        if (state !== 'waiting') return;
        if (i === target) {
          state = 'driving';
          if (askT) { cancel(askT); askT = 0; }
          bubble.classList.remove('on');
          bays[i].classList.remove('pk-hint');
          api.beep('vroom', { dur: 1.4 }); // 칸까지 달리는 1.5초 동안
          const car = current;
          drive(car, parkSpec(i), 1500, easeInOut, () => parked(i, car));
          return;
        }
        wrong++;
        api.beep('wrong'); // 부드러운 '아니에요'
        retrigger(bays[i], 'pk-no');
        bubble.innerHTML = occ[i]
          ? '여기는 벌써 찼어요!<br><b>' + (target + 1) + '번</b>을 찾아볼까요?'
          : '여기는 <b>' + (i + 1) + '번</b>이에요,<br><b>' + (target + 1) + '번</b>을 찾아볼까요?';
        if (askT) cancel(askT);
        askT = later(() => { askT = 0; if (state === 'waiting') ask(); }, 2600);
        if (wrong >= 2) bays[target].classList.add('pk-hint');
      }
      function parked(i, car) {
        occ[i] = { car };
        current = null; state = 'parked';
        bays[i].classList.add('pk-full');
        retrigger(bays[i], 'pk-yay');
        totalParked++; showCount();
        if (occ.every(Boolean)) {
          state = 'full';
          banner.classList.add('on');
          api.beep('fanfare'); api.confetti(); // 만차! (약 1.2초) — 주차 성공 소리 대신 이것 하나만
          earn('🚗', '첫 주차', 1350);
          earn('🅿️', '만차 달성', 1350);
          if (totalParked >= 10) earn('🏆', '자동차 10대 주차', 1350);
          later(() => { banner.classList.remove('on'); state = 'leaving'; leaveNext(0); }, 2400);
        } else {
          api.beep('correct'); // 주차 성공
          earn('🚗', '첫 주차', 400);
          if (totalParked >= 10) earn('🏆', '자동차 10대 주차', 400);
          later(nextCar, totalParked === 1 || totalParked === 10 ? 1000 : 650); // 스티커 소리가 끝난 뒤 다음 차
        }
      }
      const ORDER = [2, 5, 1, 4, 0, 3]; // 출구에 가까운 칸부터
      function leaveNext(k) {
        if (k >= ORDER.length) { later(newRound, 900); return; }
        const i = ORDER[k], o = occ[i];
        occ[i] = null;
        bays[i].classList.remove('pk-full', 'pk-yay');
        if (!o) { leaveNext(k + 1); return; }
        const backSpec = () => { const p = parkPath(G, i); return { path: p, from: p.total, to: G.BX[i % 3] - G.TURN - G.WAITX - 1.5 }; };
        const outSpec = () => { const p = poly([[G.BX[i % 3] - G.TURN - 1.5, G.LANE], [G.EXIT, G.LANE]]); return { path: p, from: 0, to: p.total }; };
        api.beep('engine', { dur: 0.7 }); // 뒤로 빼는 동안. 나가는 소리는 다음 차와 겹치므로 마지막 차만
        drive(o.car, backSpec, 750, easeInOut, () => {
          if (!ORDER.slice(k + 1).some((j) => occ[j])) api.beep('vroom', { dur: 0.9 });
          drive(o.car, outSpec, 950, easeIn, () => o.car.el.remove());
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
        const now = performance.now();
        if (now - lastHonk > 480) { lastHonk = now; api.beep('honk'); } // 빵빵 (0.44초) — 연타해도 겹치지 않게
        carsEl.querySelectorAll('.pk-carin').forEach((c) => retrigger(c, 'pk-honk'));
        const h = document.createElement('div');
        h.className = 'pk-toot';
        h.textContent = '빵빵!';
        h.style.setProperty('--tx', Math.random().toFixed(2));
        stage.appendChild(h);
        later(() => h.remove(), 900);
      });

      showCount();
      newRound();
      let ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(() => { if (!dead) relayout(); }); ro.observe(stage); }

      return function cleanup() {
        dead = true;
        owed.splice(0).forEach((a) => api.award(a[0], a[1])); // 아직 못 준 스티커는 닫히는 순간에 줌
        if (ro) ro.disconnect();
        if (raf) cancelAnimationFrame(raf);
        raf = 0; tweens.length = 0;
        timers.forEach((id) => clearTimeout(id));
        timers.clear();
      };
    },
  });
})();
