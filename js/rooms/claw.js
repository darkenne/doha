/* 1F 🧸 장난감 뽑기 — 진짜로 움직이는 인형 뽑기 기계 */
(function () {
  'use strict';

  const COMMON = ['🧸', '🦖', '🚗', '🤖', '🐧', '⚽', '🚀', '🦆', '🐶', '🚂', '🐙', '🦁', '🚁', '🐸', '🎸', '🐻'];
  const RARE = ['🦄', '🐉', '👑'];
  const FRONT_X = [28, 42, 56, 70, 84];
  const BACK_X = [35, 49, 63, 77, 91];
  const REST = 5;        // 쉬고 있을 때 줄 길이 (기계 높이의 %)
  const GRAB_OFF = 13;   // 줄 끝에서 장난감 가운데까지
  const EMPTY_TO = 79;   // 아무것도 없을 때 내려가는 깊이
  const MIN_X = 9, MAX_X = 93, CHUTE_X = 9;
  const REACH = 6.5;     // 이만큼 가까우면 잡힌다 (넉넉하게)
  const MAX_SHELF = 15;

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function facade(el) {
    el.innerHTML =
      '<div class="r-claw-facade"><div class="f-art">' +
        '<div class="f-balloon">🎈</div>' +
        '<div class="f-cab">' +
          '<div class="f-top">★ ★ ★</div>' +
          '<div class="f-glass"><div class="f-claw"><i></i><b></b></div><div class="f-toys">🧸🦖🚀</div></div>' +
          '<div class="f-base"><i></i><b></b></div>' +
        '</div>' +
      '</div></div>';
  }

  function open(stage, api) {
    stage.innerHTML =
      '<div class="cl-room">' +
        '<div class="cl-cab">' +
          '<div class="cl-rail"></div>' +
          '<div class="cl-floor"></div>' +
          '<div class="cl-pile"></div>' +
          '<div class="cl-aim"></div>' +
          '<div class="cl-claw"><div class="cl-cable"></div><div class="cl-head">' +
            '<svg viewBox="0 0 64 60" aria-hidden="true">' +
              '<g class="cl-pl"><path d="M26 12 C10 16 6 30 10 44 L20 52" fill="none" stroke="#3a2a4d" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>' +
              '<path d="M26 12 C10 16 6 30 10 44 L20 52" fill="none" stroke="#dfe6f2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>' +
              '<g class="cl-pr"><path d="M38 12 C54 16 58 30 54 44 L44 52" fill="none" stroke="#3a2a4d" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>' +
              '<path d="M38 12 C54 16 58 30 54 44 L44 52" fill="none" stroke="#dfe6f2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>' +
              '<rect x="20" y="2" width="24" height="15" rx="6" fill="#ff6f61" stroke="#3a2a4d" stroke-width="4"/>' +
            '</svg>' +
          '</div></div>' +
          '<div class="cl-chute"><span>나오는 곳</span></div>' +
          '<div class="cl-glass"></div>' +
        '</div>' +
        '<div class="cl-ctrl">' +
          '<button type="button" class="h-btn alt cl-l" aria-label="왼쪽">◀</button>' +
          '<button type="button" class="h-btn alt cl-r" aria-label="오른쪽">▶</button>' +
          '<button type="button" class="h-btn cl-go">뽑기!</button>' +
        '</div>' +
        '<div class="cl-side">' +
          '<div class="cl-say"></div>' +
          '<div class="cl-shelf"><div class="cl-shelf-t">내가 뽑은 장난감 <b>0</b></div><div class="cl-won"></div></div>' +
        '</div>' +
      '</div>';

    const q = (s) => stage.querySelector(s);
    const cab = q('.cl-cab'), pileEl = q('.cl-pile'), clawEl = q('.cl-claw'), aimEl = q('.cl-aim');
    const pl = q('.cl-pl'), pr = q('.cl-pr'), sayEl = q('.cl-say'), wonEl = q('.cl-won'), countEl = q('.cl-shelf-t b');
    const btnL = q('.cl-l'), btnR = q('.cl-r'), btnGo = q('.cl-go');

    let alive = true, raf = 0, last = 0, clock = 0;
    const S = { st: 'idle', x: 50, c: REST, grip: 0, t: 0, to: EMPTY_TO, target: null, held: null, slip: false, slipAt: 0, goto: null };
    const keys = { bl: false, br: false, kl: false, kr: false };
    let pile = [], fallers = [], timers = [];
    let won = 0, lastSlip = false, aimed = null;

    const say = (t) => { sayEl.textContent = t; };
    const after = (sec, fn) => { timers.push({ t: clock + sec, fn }); };
    const place = (toy) => { toy.el.style.left = toy.cx + '%'; toy.el.style.top = toy.cy + '%'; };

    function refill() {
      const picks = shuffle(COMMON.slice()).slice(0, 9).map((e) => ({ e, rare: false }));
      picks.push({ e: RARE[Math.floor(Math.random() * RARE.length)], rare: true });
      shuffle(picks);
      picks.forEach((p, i) => {
        const back = i >= 5;
        const toy = {
          e: p.e, rare: p.rare, back,
          x: (back ? BACK_X[i - 5] : FRONT_X[i]) + (Math.random() * 3 - 1.5),
          y: (back ? 78 : 88) + (Math.random() * 2 - 1),
        };
        toy.cx = toy.x; toy.cy = toy.y;
        const el = document.createElement('span');
        el.className = 'cl-toy new' + (back ? ' back' : '') + (p.rare ? ' rare' : '');
        el.textContent = p.e;
        el.style.animationDelay = (i * 0.05) + 's';
        el.addEventListener('animationend', () => { el.classList.remove('new'); el.style.animationDelay = ''; }, { once: true });
        toy.el = el; place(toy);
        pileEl.appendChild(el);
        pile.push(toy);
      });
    }

    function nearest() {
      let best = null, bd = REACH;
      for (const t of pile) {
        const d = Math.abs(t.x - S.x);
        if (d < bd || (d === bd && best && !t.back)) { bd = d; best = t; }
      }
      return best;
    }
    function setAim(t) {
      if (aimed === t) return;
      if (aimed) aimed.el.classList.remove('aim');
      aimed = t;
      if (aimed) aimed.el.classList.add('aim');
    }

    function drop() {
      if (!alive || S.st !== 'idle') return;
      S.target = nearest();
      S.to = S.target ? S.target.y - GRAB_OFF : EMPTY_TO;
      S.st = 'down'; S.goto = null;
      setAim(null);
      cab.classList.add('busy');
      api.beep('drop', { dur: Math.max(0.2, (S.to - S.c) / 80) });   // 내려가는 시간만큼
    }

    function addToShelf(toy) {
      const s = document.createElement('span');
      s.className = 'cl-w' + (toy.rare ? ' rare' : '');
      s.textContent = toy.e;
      wonEl.appendChild(s);
      while (wonEl.children.length > MAX_SHELF) wonEl.firstElementChild.remove();
      countEl.textContent = won;
    }

    function win(toy) {
      toy.el.remove();
      won++;
      addToShelf(toy);
      let got = false;   // 새 스티커를 받으면 뼈대가 coin 소리를 낸다
      if (toy.rare) {
        say('우와! 반짝반짝 ' + toy.e + ' 를 뽑았어요!');
        api.confetti();
        got = api.award(toy.e, '반짝 장난감 뽑기') || got;
      } else {
        say(toy.e + ' 뽑았다! 최고예요!');
      }
      if (won === 1) got = api.award('🧸', '첫 장난감 뽑기') || got;
      if (won === 3) got = api.award('🎁', '장난감 3개 뽑기') || got;
      const sweep = !pile.length;
      if (sweep) {
        got = api.award('🏆', '뽑기 기계 싹쓸이') || got;
        api.confetti();
        after(1.35, () => { refill(); say('새 장난감이 가득 왔어요!'); api.beep('bubble'); });
      }
      // 결과 소리는 한 번만. 스티커 소리와 겹치지 않게 살짝 뒤에.
      const kind = sweep ? 'fanfare' : toy.rare ? 'sparkle' : won === 1 ? 'win' : 'correct';
      if (got) after(0.28, () => api.beep(kind)); else api.beep(kind);
    }

    // 집게가 옆으로 움직이는 동안 0.15초에 한 번만 드르륵
    let moveAt = -9;
    function moveSound(x0) {
      if (Math.abs(S.x - x0) < 0.01 || clock - moveAt < 0.15) return;
      moveAt = clock; api.beep('move');
    }

    function step(dt) {
      clock += dt;
      // 예약된 일
      for (let i = timers.length - 1; i >= 0; i--) {
        if (timers[i].t <= clock) { const fn = timers[i].fn; timers.splice(i, 1); fn(); }
      }
      // 떨어지는 장난감
      for (let i = fallers.length - 1; i >= 0; i--) {
        const f = fallers[i];
        f.vy += 320 * dt; f.toy.cy += f.vy * dt;
        if (f.toy.cy >= f.to) { f.toy.cy = f.to; fallers.splice(i, 1); place(f.toy); f.done(f.toy); }
        else place(f.toy);
      }

      switch (S.st) {
        case 'idle': {
          const x0 = S.x;
          const dir = (keys.bl || keys.kl ? -1 : 0) + (keys.br || keys.kr ? 1 : 0);
          if (dir) { S.goto = null; S.x += dir * 40 * dt; }
          else if (S.goto != null) {
            const d = S.goto - S.x, m = 60 * dt;
            if (Math.abs(d) <= m) { S.x = S.goto; S.goto = null; } else S.x += Math.sign(d) * m;
          }
          S.x = Math.max(MIN_X, Math.min(MAX_X, S.x));
          moveSound(x0);
          setAim(nearest());
          break;
        }
        case 'down':
          S.c += 80 * dt;
          if (S.c >= S.to) { S.c = S.to; S.st = 'close'; S.t = 0; }
          break;
        case 'close':
          S.t += dt; S.grip = Math.min(1, S.t / 0.28);
          if (S.t >= 0.4) {
            const t = S.target;
            if (t) {
              pile.splice(pile.indexOf(t), 1);
              S.held = t; t.el.classList.add('held');
              const off = Math.abs(t.x - S.x);
              const p = (won === 0 || lastSlip) ? 0 : (off < 3 ? 0.06 : 0.22);
              S.slip = Math.random() < p;
              S.slipAt = S.to - 22;
              api.beep('grab');
              // 들어 올리는 소리: 미끄러질 거면 그 순간까지만
              const rise = ((S.slip ? S.to - S.slipAt : S.to - REST) / 62) - 0.1;
              after(0.1, () => api.beep('lift', { dur: Math.max(0.15, rise) }));
            } else {
              say('조금만 옆으로! 다시 해 봐요 💪');
              api.beep('wrong');
              after(0.34, () => api.beep('lift', { dur: Math.max(0.15, (S.c - REST) / 62) }));
            }
            S.st = 'up';
          }
          break;
        case 'up':
          S.c -= 62 * dt;
          if (S.held && S.slip && S.c <= S.slipAt) {
            const t = S.held; S.held = null; S.slip = false; lastSlip = true;
            t.el.classList.remove('held');
            fallers.push({ toy: t, vy: 0, to: t.y, done: (toy) => { toy.cx = toy.x; place(toy); pile.push(toy); api.beep('thud'); } });
            say('앗, 미끄덩! 한 번 더 해 봐요!');
            api.beep('slip');
          }
          if (S.c <= REST) {
            S.c = REST;
            if (S.held) { S.st = 'carry'; lastSlip = false; }
            else { S.st = 'open'; S.t = 0; }
          }
          break;
        case 'carry':
          { const x0 = S.x; S.x -= 48 * dt; moveSound(x0); }
          if (S.x <= CHUTE_X) { S.x = CHUTE_X; S.st = 'open'; S.t = 0; }
          break;
        case 'open':
          S.t += dt; S.grip = Math.max(0, 1 - S.t / 0.22);
          if (S.held) {
            const t = S.held; S.held = null;
            t.cx = CHUTE_X;
            fallers.push({ toy: t, vy: 0, to: 120, done: win });
            api.beep('remove');   // 집게가 놓는 소리
          } else if (!S.snd) { api.beep('switch'); }
          S.snd = true;
          if (S.t >= 0.26) { S.grip = 0; S.st = 'idle'; S.snd = false; cab.classList.remove('busy'); }
          break;
      }

      if (S.held) { S.held.cx = S.x; S.held.cy = S.c + GRAB_OFF; place(S.held); }
      clawEl.style.left = S.x + '%';
      clawEl.style.setProperty('--c', S.c.toFixed(2));
      aimEl.style.left = S.x + '%';
      const a = (22 * (1 - S.grip)).toFixed(1);
      pl.setAttribute('transform', 'rotate(' + a + ' 26 12)');
      pr.setAttribute('transform', 'rotate(' + (-a) + ' 38 12)');
    }

    function frame(now) {
      if (!alive) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      step(dt);
      raf = requestAnimationFrame(frame);
    }

    /* ---------- 조작 ---------- */
    function hold(btn, key) {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault(); keys[key] = true;
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => btn.addEventListener(n, () => { keys[key] = false; }));
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    hold(btnL, 'bl'); hold(btnR, 'br');
    btnGo.addEventListener('click', drop);

    // 기계 안을 누르면 집게가 그쪽으로 따라온다
    let cabPid = null;
    const cabGo = (e) => {
      const r = cab.getBoundingClientRect();
      if (r.width > 0) S.goto = Math.max(MIN_X, Math.min(MAX_X, (e.clientX - r.left) / r.width * 100));
    };
    cab.addEventListener('pointerdown', (e) => {
      cabPid = e.pointerId;
      try { cab.setPointerCapture(cabPid); } catch (err) { /* 무시 */ }
      cabGo(e);
    });
    cab.addEventListener('pointermove', (e) => { if (e.pointerId === cabPid) cabGo(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => cab.addEventListener(n, () => { cabPid = null; }));

    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft') { keys.kl = true; e.preventDefault(); }
      else if (e.key === 'ArrowRight') { keys.kr = true; e.preventDefault(); }
      else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); if (!e.repeat) drop(); }
    };
    const onKeyUp = (e) => {
      if (e.key === 'ArrowLeft') keys.kl = false;
      else if (e.key === 'ArrowRight') keys.kr = false;
    };
    const onBlur = () => { keys.bl = keys.br = keys.kl = keys.kr = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    refill();
    say('◀ ▶ 로 움직이고 뽑기! 를 눌러요');
    step(0);
    raf = requestAnimationFrame(frame);

    return function cleanup() {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      timers = []; fallers = []; pile = [];
    };
  }

  Hotel.register({ id: 'claw', title: '🧸 장난감 뽑기', facade, open });
})();
