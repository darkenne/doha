/* 1F ☁️ 솜사탕 기계 — 막대를 빙글빙글 돌려 솜사탕 만들기 */
(function () {
  'use strict';

  const FLAVORS = [
    { id: 'berry', name: '분홍 딸기', e: '🍓', c: ['#ff9ecb', '#ffb5d8'], sticker: '딸기 솜사탕' },
    { id: 'soda', name: '파랑 소다', e: '🥤', c: ['#8fd6ff', '#b3e4ff'], sticker: '소다 솜사탕' },
    { id: 'banana', name: '노랑 바나나', e: '🍌', c: ['#ffe36e', '#fff0a0'], sticker: '바나나 솜사탕' },
    { id: 'grape', name: '보라 포도', e: '🍇', c: ['#b99cff', '#d0bfff'], sticker: '포도 솜사탕' },
    { id: 'rainbow', name: '무지개', e: '🌈', c: ['#ff9ecb', '#ffc98a', '#ffe36e', '#9fe8b0', '#8fd6ff', '#b99cff'], sticker: '무지개 솜사탕' },
  ];
  const MAX = 1.6;        // 여기까지 돌리면 왕 솜사탕
  const DRAG_PER = 15;    // 그릇 반지름의 몇 배를 저으면 완성인지
  const HOLD_SEC = 5;     // 버튼을 꾹 누르면 완성까지 걸리는 시간
  const LIMIT = 0.72;     // 막대가 갈 수 있는 그릇 안쪽 범위

  const bgOf = (f) => (f.c.length > 2 ? 'conic-gradient(' + f.c.concat(f.c[0]).join(',') + ')' : f.c[0]);

  function facade(el) {
    el.innerHTML =
      '<div class="r-cotton-facade"><div class="f-art">' +
        '<div class="f-candy blue"><div class="f-fluff"><i></i><i></i><i></i></div><div class="f-stick"></div></div>' +
        '<div class="f-candy"><div class="f-fluff"><i></i><i></i><i></i><b></b></div><div class="f-stick"></div></div>' +
        '<span class="f-w w1"></span><span class="f-w w2"></span><span class="f-w w3"></span>' +
        '<div class="f-tub"><div class="f-band"></div></div>' +
        '<div class="f-stand"></div>' +
      '</div></div>';
  }

  function open(stage, api) {
    stage.innerHTML =
      '<div class="ct-room">' +
        '<div class="ct-wrap">' +
          '<div class="ct-bowl"><div class="ct-swirl"><div class="ct-hub"></div></div></div>' +
          '<div class="ct-wisps"></div>' +
          '<div class="ct-wand"><div class="ct-stick"></div><div class="ct-cloud"><div class="ct-puffs"></div>' +
            '<div class="ct-face"><i></i><i></i><b></b></div></div></div>' +
          '<div class="ct-banner"></div>' +
        '</div>' +
        '<div class="ct-meter"><div class="ct-fill"></div><span class="ct-line"></span><span class="ct-star">⭐</span></div>' +
        '<div class="ct-side">' +
          '<div class="ct-say"></div>' +
          '<div class="ct-flavors"></div>' +
          '<div class="ct-acts">' +
            '<button type="button" class="h-btn ct-spin">🌀 꾹 돌리기</button>' +
            '<button type="button" class="h-btn ct-eat">😋 먹기 냠냠</button>' +
            '<button type="button" class="h-btn alt ct-again">또 만들기</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    const q = (s) => stage.querySelector(s);
    const room = q('.ct-room'), bowl = q('.ct-bowl'), swirl = q('.ct-swirl'), wispsEl = q('.ct-wisps');
    const wand = q('.ct-wand'), puffsEl = q('.ct-puffs'), banner = q('.ct-banner'), fill = q('.ct-fill');
    const sayEl = q('.ct-say'), flavorsEl = q('.ct-flavors');
    const btnSpin = q('.ct-spin'), btnEat = q('.ct-eat'), btnAgain = q('.ct-again');

    let alive = true, raf = 0, last = 0, clock = 0;
    let phase = 'spin';            // spin → done → eaten
    let flavor = FLAVORS[0], progress = 0, puffs = [], bites = 0;
    let drag = false, pid = null, hb = false, hk = false;
    let ghost = false;             // 꾹 누른 채 완성되면, 손을 뗄 때 그 자리에 나타난 버튼이 눌리지 않게
    let theta = -Math.PI / 2, lastMove = -9, wispAcc = 0, ang = 0, spd = 50, readyTold = false, tickAt = 0;
    const pos = { x: 0, y: 0 }, tgt = { x: 0, y: 0 };

    const say = (t) => { sayEl.textContent = t; };

    /* ---------- 소리: 한 번에 하나씩. 예약은 프레임 시계로 (닫히면 같이 멈춤) ---------- */
    let sounds = [], quietAt = 0;      // quietAt: 지금 나는 긴 소리가 끝나는 때
    function snd(kind, len, wait, opts) {
      const at = Math.max(clock + (wait || 0), quietAt);
      quietAt = at + len;
      if (at <= clock) api.beep(kind, opts); else sounds.push({ t: at, kind, opts });
    }

    /* ---------- 맛 고르기 ---------- */
    const nameEl = document.createElement('div');
    nameEl.className = 'ct-name';
    FLAVORS.forEach((f) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ct-fl'; b.textContent = f.e;
      b.setAttribute('aria-label', f.name);
      b.style.background = bgOf(f);
      b.addEventListener('click', () => {
        if (phase !== 'spin') again();
        setFlavor(f); api.beep('switch');
        if (progress < 1) say(f.e + ' ' + f.name + ' 맛! 빙글빙글 돌려요!');
      });
      f.btn = b;
      flavorsEl.appendChild(b);
    });
    flavorsEl.appendChild(nameEl);

    function setFlavor(f) {
      flavor = f;
      FLAVORS.forEach((o) => o.btn.classList.toggle('on', o === f));
      nameEl.textContent = f.name;
      room.style.setProperty('--fc', f.c[0]);
      room.style.setProperty('--fbg', bgOf(f));
      room.style.setProperty('--fbar', f.c.length > 2 ? 'linear-gradient(90deg,' + f.c.join(',') + ')' : f.c[0]);
    }

    /* ---------- 솜사탕 키우기 ---------- */
    function addPuff() {
      const i = puffs.length;
      const R = 1 + 7 * progress;
      const a = Math.random() * Math.PI * 2, r = R * Math.sqrt(Math.random());
      const size = 4 + Math.random() * 2.5;
      const p = { x: r * Math.cos(a), y: r * Math.sin(a) };
      const el = document.createElement('i');
      el.className = 'ct-puff';
      el.style.width = el.style.height = size + 'cqw';
      el.style.left = p.x + 'cqw'; el.style.top = p.y + 'cqw';
      el.style.backgroundColor = flavor.c[i % flavor.c.length];
      p.el = el; puffs.push(p);
      puffsEl.appendChild(el);
    }

    function grow(d) {
      if (phase !== 'spin' || d <= 0) return;
      progress = Math.min(MAX, progress + d);
      const want = 3 + Math.floor(progress * 24);
      while (puffs.length < want) addPuff();
      fill.style.width = (progress / MAX * 100) + '%';
      // 돌리는 동안 윙윙: 앞 소리가 끝난 뒤에만, 0.4초에 한 번
      if (clock >= quietAt && clock >= tickAt) { tickAt = clock + 0.4; snd('spin', 0.26, 0, { dur: 0.26 }); }
      if (progress >= 1 && !readyTold) {
        readyTold = true; room.classList.add('is-ready');
        say('손을 떼면 완성! 더 돌리면 왕 솜사탕!');
        snd('correct', 0.25);
      }
      if (progress >= MAX) finish(true);
    }

    function release() {
      if (phase === 'spin' && progress >= 1 && !drag && !hb && !hk) finish(progress >= MAX);
    }

    function finish(giant) {
      if (phase !== 'spin') return;
      if (hb) ghost = true;
      phase = 'done'; drag = hb = hk = false; bites = 4;
      wand.classList.add('done');
      wand.style.left = '50%'; wand.style.top = '40%';
      banner.textContent = giant ? '왕 솜사탕 완성!' : '완성!';
      room.classList.remove('is-ready');
      room.classList.add('is-done');
      say(giant ? '우와, 엄청 큰 솜사탕이다!' : flavor.name + ' 솜사탕 완성! 냠냠 먹어 볼까?');
      api.confetti();
      let got = api.award(flavor.e, flavor.sticker);       // 새 스티커면 뼈대가 coin 소리를 낸다
      if (giant) got = api.award('☁️', '왕 솜사탕') || got;
      if (giant) snd('fanfare', 0.9, got ? 0.28 : 0); else snd('win', 0.55, got ? 0.28 : 0);
    }

    function eat() {
      if (phase !== 'done') return;
      const n = Math.min(puffs.length, Math.ceil(puffs.length / bites));
      puffs.sort((a, b) => (b.x - b.y) - (a.x - a.y));
      puffs.splice(0, n).forEach((p) => p.el.remove());
      bites--;
      const yum = document.createElement('span');
      yum.className = 'ct-yum'; yum.textContent = '냠!';
      yum.addEventListener('animationend', () => yum.remove());
      wand.appendChild(yum);
      snd('munch', 0.21);
      if (bites <= 0 || !puffs.length) {
        puffs.forEach((p) => p.el.remove()); puffs = [];
        phase = 'eaten';
        room.classList.add('is-eaten');
        say('다 먹었다! 달콤해~ 😋');
        snd('sparkle', 0.3, 0.05);
      } else {
        say(['냠냠! 맛있다!', '한 입 더!', '사르르 녹아요~'][3 - bites] || '냠냠!');
      }
    }

    function again() {
      puffs.forEach((p) => p.el.remove()); puffs = [];
      wand.querySelectorAll('.ct-yum').forEach((y) => y.remove());
      progress = 0; tickAt = 0; readyTold = false; phase = 'spin';
      sounds = []; quietAt = 0;
      drag = hb = hk = false;
      pos.x = pos.y = tgt.x = tgt.y = 0;
      room.classList.remove('is-done', 'is-eaten', 'is-ready');
      wand.classList.remove('done');
      wand.style.left = '50%'; wand.style.top = '50%';
      fill.style.width = '0%';
      say('맛을 고르고 막대를 빙글빙글 돌려요!');
    }

    function spawnWisp() {
      if (wispsEl.childElementCount > 26) return;
      const w = document.createElement('i');
      const a = Math.random() * Math.PI * 2, d = 9 + Math.random() * 9;
      w.className = 'ct-wisp';
      w.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'cqw');
      w.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'cqw');
      w.style.setProperty('--r', (a * 57.3 + 90).toFixed(0) + 'deg');
      w.style.backgroundColor = flavor.c[Math.floor(Math.random() * flavor.c.length)];
      w.addEventListener('animationend', () => w.remove());
      wispsEl.appendChild(w);
    }

    /* ---------- 매 프레임 ---------- */
    function step(dt) {
      clock += dt;
      for (let i = sounds.length - 1; i >= 0; i--) {
        if (sounds[i].t <= clock) { const o = sounds[i]; sounds.splice(i, 1); api.beep(o.kind, o.opts); }
      }
      let active = false;
      if (phase === 'spin') {
        const holding = hb || hk;
        if (holding) {
          theta += 5.2 * dt;
          tgt.x = Math.cos(theta) * 0.5; tgt.y = Math.sin(theta) * 0.5;
          grow(dt / HOLD_SEC);
        }
        active = phase === 'spin' && (holding || (drag && clock - lastMove < 0.2));
        if (phase === 'spin') {
          const k = 1 - Math.exp(-dt * 18);
          pos.x += (tgt.x - pos.x) * k; pos.y += (tgt.y - pos.y) * k;
          wand.style.left = (50 + pos.x * 50) + '%';
          wand.style.top = (50 + pos.y * 50) + '%';
        }
        if (active) {
          wispAcc += dt;
          while (wispAcc > 0.07) { wispAcc -= 0.07; spawnWisp(); }
        }
      }
      spd += ((active ? 540 : 50) - spd) * Math.min(1, dt * 4);
      ang = (ang + spd * dt) % 360;
      swirl.style.rotate = ang.toFixed(1) + 'deg';
    }
    function frame(now) {
      if (!alive) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      step(dt);
      raf = requestAnimationFrame(frame);
    }

    /* ---------- 조작: 그릇 안에서 막대 끌기 ---------- */
    function aim(e, count) {
      const r = bowl.getBoundingClientRect();
      if (!r.width) return;
      let nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      let ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      const l = Math.hypot(nx, ny);
      if (l > LIMIT) { nx *= LIMIT / l; ny *= LIMIT / l; }
      const d = count ? Math.min(0.5, Math.hypot(nx - tgt.x, ny - tgt.y)) : 0;
      tgt.x = nx; tgt.y = ny;
      if (d > 0) { lastMove = clock; grow(d / DRAG_PER); }
    }
    bowl.addEventListener('pointerdown', (e) => {
      if (phase !== 'spin' || drag) return;
      drag = true; pid = e.pointerId;
      try { bowl.setPointerCapture(pid); } catch (err) { /* 무시 */ }
      aim(e, false);
    });
    bowl.addEventListener('pointermove', (e) => { if (drag && e.pointerId === pid) aim(e, true); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => bowl.addEventListener(n, (e) => {
      if (!drag || e.pointerId !== pid) return;
      drag = false; release();
    }));

    /* ---------- 조작: 꾹 누르는 버튼 · 스페이스바 ---------- */
    btnSpin.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (phase !== 'spin') return;
      if (!hb) theta = Math.atan2(pos.y, pos.x) || theta;
      hb = true;
      try { btnSpin.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => btnSpin.addEventListener(n, () => {
      if (!hb) return;
      hb = false; ghost = true; release();
    }));
    btnSpin.addEventListener('contextmenu', (e) => e.preventDefault());
    room.addEventListener('pointerdown', () => { ghost = false; }, true);
    btnEat.addEventListener('click', () => { if (ghost) { ghost = false; return; } eat(); });
    btnAgain.addEventListener('click', () => { if (ghost) { ghost = false; return; } again(); api.beep('bubble'); });

    const isSpace = (e) => e.key === ' ' || e.code === 'Space';
    const onKeyDown = (e) => {
      if (!isSpace(e)) return;
      e.preventDefault();
      if (phase === 'spin' && !e.repeat) hk = true;
    };
    const onKeyUp = (e) => {
      if (!isSpace(e) || !hk) return;
      hk = false; release();
    };
    const onBlur = () => {
      if (!hb && !hk) return;
      hb = hk = false; release();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    setFlavor(FLAVORS[0]);
    again();
    step(0);
    raf = requestAnimationFrame(frame);

    return function cleanup() {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      FLAVORS.forEach((f) => { f.btn = null; });
      sounds = [];
      puffs = [];
    };
  }

  Hotel.register({ id: 'cotton', title: '☁️ 솜사탕 기계', facade, open });
})();
