/* 도하 호텔 3F — ⚽ 축구장 (승부차기)
 * 좌표는 모두 cqw 단위: 무대는 가로 100 × 세로 62.5.
 */
(function () {
  'use strict';

  var G = { l: 24, r: 76, t: 11, b: 35 };      // 골대 바깥 테두리
  var REST = { x: 50, y: 50.5 };               // 공이 놓이는 자리
  var KY = G.b - 6.2;                          // 골키퍼가 서 있을 때 몸 가운데 높이
  var FLY = 0.55;                              // 공이 날아가는 시간(초)
  var CROWD = ['🐶', '🐱', '🐰', '🦊', '🐼', '🐯', '🦁', '🐸', '🐵', '🐷', '🐨', '🐥'];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function facade(el) {
    el.innerHTML =
      '<div class="r-soccer-facade">' +
        '<div class="sf-grass"></div><div class="sf-mid"></div>' +
        '<div class="sf-goal l"></div><div class="sf-goal r"></div>' +
        '<div class="sf-p red p1"></div><div class="sf-p blue p2"></div>' +
        '<div class="sf-p red p3"></div><div class="sf-p blue p4"></div>' +
        '<div class="sf-bx"><div class="sf-by">⚽</div></div>' +
      '</div>';
  }

  function open(stage, api) {
    var root = document.createElement('div');
    root.className = 'r-soccer-root';

    var crowd = '';
    for (var r = 0; r < 2; r++) {
      crowd += '<div class="sc-row">';
      for (var i = 0; i < (r ? 11 : 12); i++) {
        crowd += '<span style="--d:' + (((i * 7 + r * 3) % 5) * 0.07).toFixed(2) + 's">' +
          CROWD[(i + r * 5) % CROWD.length] + '</span>';
      }
      crowd += '</div>';
    }

    root.innerHTML =
      '<div class="sc-stands">' + crowd + '</div>' +
      '<div class="sc-boards"></div>' +
      '<div class="sc-field"></div>' +
      '<svg class="sc-lines" viewBox="0 0 100 62.5" preserveAspectRatio="none" aria-hidden="true">' +
        '<polygon points="12,35 88,35 99,47.5 1,47.5" />' +
        '<line x1="0" y1="35" x2="100" y2="35" />' +
        '<ellipse cx="50" cy="54" rx="4.6" ry="1.5" class="spot" />' +
      '</svg>' +
      '<div class="sc-goal"></div>' +
      '<div class="sc-keeper"><div class="sc-kin">' +
        '<i class="sc-kleg l"></i><i class="sc-kleg r"></i>' +
        '<i class="sc-kbody"></i>' +
        '<i class="sc-kglove l">🧤</i><i class="sc-kglove r">🧤</i>' +
        '<i class="sc-khead">🐻</i>' +
      '</div></div>' +
      '<div class="sc-shadow"></div>' +
      '<div class="sc-ball">⚽</div>' +
      '<svg class="sc-aim" viewBox="0 0 100 62.5" preserveAspectRatio="none" aria-hidden="true">' +
        '<line class="a-out" /><line class="a-in" />' +
        '<circle class="a-ring" r="2.8" /><circle class="a-dot" r="0.8" />' +
      '</svg>' +
      '<div class="sc-banner"></div>' +
      '<div class="sc-hud"><span>⚽ 골 <b class="sc-n-goal">0</b></span>' +
        '<span class="sc-streak">🔥 연속 <b class="sc-n-streak">0</b></span></div>' +
      '<div class="sc-hint">공을 당겼다 놓아요!<br>아니면 골대를 콕!</div>' +
      '<button type="button" class="h-btn alt sc-go">🔭 전망대<span class="sc-long">에서 보기</span></button>';
    stage.appendChild(root);

    function q(s) { return root.querySelector(s); }
    var ballEl = q('.sc-ball'), shadowEl = q('.sc-shadow'), keeperEl = q('.sc-keeper');
    var aimEl = q('.sc-aim'), aOut = q('.a-out'), aIn = q('.a-in'), aRing = q('.a-ring'), aDot = q('.a-dot');
    var bannerEl = q('.sc-banner'), hintEl = q('.sc-hint');
    var goalN = q('.sc-n-goal'), streakN = q('.sc-n-streak'), streakEl = q('.sc-streak');

    var alive = true, raf = 0, last = 0;
    var mode = 'aim', mt = 0;                 // aim → fly → after → aim
    var goals = 0, streak = 0, shots = 0, saveRun = 0;
    var kPhase = Math.random() * 6;
    var k = { x: 50, y: KY, rot: 0 }, kFrom = null, kTo = null;
    var ball = { x: REST.x, y: REST.y, s: 1, rot: 0, op: 1 };
    var shot = null, drag = null, aim = null;

    /* ---------- 조준 ---------- */
    function pt(e) {
      var b = root.getBoundingClientRect();
      var w = b.width || 1;
      return { x: (e.clientX - b.left) / w * 100, y: (e.clientY - b.top) / w * 100 };
    }
    function calcAim(d) {
      var vx = d.x - d.x0, vy = d.y - d.y0, len = Math.hypot(vx, vy);
      if (len < 2.5) return null;
      var back = vy > 0;                       // 뒤로 당기기(새총) / 앞으로 밀기 둘 다 OK
      var dx = back ? -vx : vx, dy = back ? -vy : vy;
      dy = -Math.max(Math.abs(dy), len * 0.2);
      var t = clamp((len - 2.5) / 11, 0, 1);
      var ty = G.b - 3 - t * (G.b - G.t - 6);
      var tx = clamp(REST.x + dx / -dy * (REST.y - ty), G.l - 7, G.r + 7);
      var pull = null;
      if (back) { var m = Math.min(4, len * 0.3) / len; pull = { x: vx * m, y: vy * m }; }
      return { tx: tx, ty: ty, pull: pull };
    }
    function showAim() {
      aim = drag && drag.sling ? calcAim(drag) : null;
      if (!aim) { aimEl.classList.remove('on'); return; }
      var x1 = REST.x + (aim.pull ? aim.pull.x : 0), y1 = REST.y + (aim.pull ? aim.pull.y : 0);
      [aOut, aIn].forEach(function (ln) {
        ln.setAttribute('x1', x1); ln.setAttribute('y1', y1);
        ln.setAttribute('x2', aim.tx); ln.setAttribute('y2', aim.ty);
      });
      [aRing, aDot].forEach(function (c) { c.setAttribute('cx', aim.tx); c.setAttribute('cy', aim.ty); });
      aimEl.classList.add('on');
    }
    function clearAim() { aim = null; aimEl.classList.remove('on'); }
    function nudgeHint() {
      hintEl.classList.remove('gone', 'nudge');
      void hintEl.offsetWidth;
      hintEl.classList.add('nudge');
    }

    function onDown(e) {
      if (!alive || mode !== 'aim' || drag) return;
      if (e.target.closest && e.target.closest('button')) return;
      var p = pt(e);
      drag = { id: e.pointerId, sling: Math.hypot(p.x - REST.x, p.y - REST.y) < 9, x0: p.x, y0: p.y, x: p.x, y: p.y };
      try { root.setPointerCapture(e.pointerId); } catch (err) { /* 괜찮아요 */ }
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var p = pt(e); drag.x = p.x; drag.y = p.y;
      if (drag.sling) showAim();
    }
    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      var p = pt(e); d.x = p.x; d.y = p.y;
      clearAim();
      if (!alive || mode !== 'aim') return;
      if (d.sling) {
        var a = calcAim(d);
        if (a) shoot(a.tx, a.ty); else nudgeHint();
      } else {
        var still = Math.hypot(d.x - d.x0, d.y - d.y0) < 4;
        var inZone = d.x0 > G.l - 6 && d.x0 < G.r + 6 && d.y0 > G.t - 5 && d.y0 < G.b + 2;
        if (still && inZone) shoot(d.x0, Math.min(d.y0, G.b - 2)); else nudgeHint();
      }
    }
    function onCancel(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null; clearAim();
    }
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onCancel);
    q('.sc-go').addEventListener('click', function () { api.go('deck'); });

    /* ---------- 슛 ---------- */
    function saveChance(tx, ty) {
      if (saveRun >= 2) return 0;                    // 두 번 연속 막히면 다음은 꼭 들어가요
      var base = shots <= 2 ? 0.08 : 0.28;           // 처음엔 쉽게
      var dist = Math.abs(tx - k.x);
      var m = dist < 7 ? 1.7 : dist < 15 ? 1 : 0.55; // 구석을 노리면 잘 들어가요
      if (ty < G.t + 9) m *= 0.75;
      return Math.min(0.6, base * m);
    }
    function shoot(tx, ty) {
      if (mode !== 'aim') return;
      shots++;
      var inside = tx > G.l + 2.5 && tx < G.r - 2.5 && ty > G.t + 2.5 && ty < G.b + 0.5;
      var result = !inside ? 'miss' : (Math.random() < saveChance(tx, ty) ? 'save' : 'goal');
      var dxk = tx - k.x;
      kFrom = { x: k.x, y: k.y, rot: k.rot };
      if (result === 'save') {
        kTo = { x: clamp(tx, G.l + 4, G.r - 4), y: clamp(ty + 1, G.t + 5, KY), rot: clamp(dxk * 5, -75, 75) };
      } else if (result === 'miss') {
        kTo = { x: clamp(k.x + clamp(dxk, -6, 6), G.l + 4, G.r - 4), y: KY, rot: clamp(dxk * 2, -25, 25) };
      } else if (Math.abs(dxk) > 12) {               // 맞는 쪽으로 뛰었지만 손이 안 닿음
        kTo = { x: k.x + dxk * 0.45, y: KY - 1, rot: clamp(dxk * 3, -60, 60) };
      } else {                                       // 반대쪽으로 폴짝
        var sgn = Math.abs(dxk) < 1.5 ? (Math.random() < 0.5 ? -1 : 1) : (dxk >= 0 ? -1 : 1);
        var nx = clamp(k.x + sgn * 11, G.l + 4, G.r - 4);
        if (Math.abs(nx - tx) < 7) { sgn = tx > 50 ? -1 : 1; nx = tx + sgn * 9; }
        kTo = { x: nx, y: KY - 2, rot: sgn * 55 };
      }
      shot = { tx: tx, ty: ty, fx: ball.x, fy: ball.y, result: result, dx: 0, dy: 0 };
      mode = 'fly'; mt = 0;
      hintEl.classList.add('gone');
      api.beep('kick');
    }
    function banner(text, kind) {
      bannerEl.textContent = text;
      bannerEl.className = 'sc-banner ' + kind;
      void bannerEl.offsetWidth;
      bannerEl.classList.add('show');
    }
    function land() {
      mode = 'after'; mt = 0;
      if (shot.result === 'goal') {
        goals++; streak++; saveRun = 0;
        banner('골!!!', 'goal');
        root.classList.add('cheer', 'netshake');
        api.confetti(); api.beep('win');
        if (goals === 1) api.award('⚽', '첫 골');
        if (goals === 3) api.award('🎯', '3골');
        if (streak === 3) api.award('🔥', '연속 3골');
        if (goals === 10) api.award('🏆', '10골');
      } else if (shot.result === 'save') {
        streak = 0; saveRun++;
        shot.dx = (shot.tx >= 50 ? 1 : -1) * (14 + Math.random() * 8); shot.dy = -14;
        banner('아깝다! 다시!', 'sm');
        api.beep('pop');
      } else {
        streak = 0;
        shot.dx = (shot.tx - shot.fx) / FLY * 0.45; shot.dy = (shot.ty - shot.fy) / FLY * 0.45;
        banner('앗, 빗나갔다! 다시!', 'sm');
        api.beep('tick');
      }
      goalN.textContent = goals;
      streakN.textContent = streak;
      streakEl.classList.toggle('hot', streak >= 2);
    }
    function reset() {
      mode = 'aim'; mt = 0; shot = null;
      ball.x = REST.x; ball.y = REST.y; ball.s = 0.2; ball.op = 1; ball.rot = 0;
      root.classList.remove('cheer', 'netshake');
      bannerEl.classList.remove('show');
    }

    /* ---------- 매 프레임 ---------- */
    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      var dt = clamp((now - last) / 1000 || 0, 0, 0.05); last = now;
      mt += dt;

      if (mode === 'aim') {
        kPhase += dt * (1 + Math.min(goals, 12) * 0.05);
        var f = Math.min(1, dt * 7);
        k.x += (50 + Math.sin(kPhase) * 15 - k.x) * f;
        k.y += (KY - k.y) * f;
        k.rot += (0 - k.rot) * f;
        var px = aim && aim.pull ? aim.pull.x : 0, py = aim && aim.pull ? aim.pull.y : 0;
        var g = Math.min(1, dt * 18);
        ball.x += (REST.x + px - ball.x) * g;
        ball.y += (REST.y + py - ball.y) * g;
        ball.s += (1 - ball.s) * Math.min(1, dt * 10);
      } else if (mode === 'fly') {
        var p = Math.min(1, mt / FLY);
        var kp = clamp((mt - 0.1) / (FLY - 0.1), 0, 1), ke = 1 - (1 - kp) * (1 - kp);
        ball.x = lerp(shot.fx, shot.tx, p);
        ball.y = lerp(shot.fy, shot.ty, p) - Math.sin(Math.PI * p) * 4;
        ball.s = lerp(1, 0.42, p);
        ball.rot += dt * 900;
        k.x = lerp(kFrom.x, kTo.x, ke); k.y = lerp(kFrom.y, kTo.y, ke); k.rot = lerp(kFrom.rot, kTo.rot, ke);
        if (p >= 1) land();
      } else {
        if (shot.result === 'goal') {
          var d = Math.min(1, mt / 0.45);
          ball.y = lerp(shot.ty, Math.max(shot.ty, G.b - 1.8), d * d);
        } else {
          ball.x += shot.dx * dt; ball.y += shot.dy * dt; ball.rot += dt * 500;
          if (shot.result === 'save') { shot.dy += 60 * dt; ball.s = Math.min(0.8, ball.s + dt * 0.5); }
          else ball.s = Math.max(0.2, ball.s - dt * 0.3);
          ball.op = clamp(1.3 - mt * 1.2, 0, 1);
        }
        if (mt > (shot.result === 'goal' ? 1.9 : 1.4)) reset();
      }

      ballEl.style.transform = 'translate(' + ball.x.toFixed(2) + 'cqw,' + ball.y.toFixed(2) + 'cqw) scale(' +
        ball.s.toFixed(3) + ') rotate(' + (ball.rot % 360).toFixed(0) + 'deg)';
      ballEl.style.opacity = ball.op.toFixed(2);
      shadowEl.style.transform = 'translate(' + ball.x.toFixed(2) + 'cqw,' + (REST.y + 3.3).toFixed(2) + 'cqw) scale(' + ball.s.toFixed(3) + ')';
      shadowEl.style.opacity = mode === 'aim' ? '1' : mode === 'fly' ? Math.max(0, 1 - mt * 4).toFixed(2) : '0';
      keeperEl.style.transform = 'translate(' + k.x.toFixed(2) + 'cqw,' + k.y.toFixed(2) + 'cqw) rotate(' + k.rot.toFixed(1) + 'deg)';
    }
    raf = requestAnimationFrame(function (now) { last = now; frame(now); });

    return function cleanup() {
      alive = false; drag = null;
      cancelAnimationFrame(raf);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onCancel);
    };
  }

  Hotel.register({ id: 'soccer', title: '⚽ 축구장 — 승부차기', facade: facade, open: open });
})();
