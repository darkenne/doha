/* 도하 호텔 4F — 🔭 축구 전망대 (위에서 내려다보는 경기)
 * 무대 좌표는 cqw 단위(가로 100 × 세로 62.5). 경기장은 그 안의 FW × FH 칸.
 */
(function () {
  'use strict';

  var FW = 84, FH = 40;          // 경기장 크기
  var GH = 6.5;                  // 골문 절반 높이
  var PR = 1.7, BR = 0.9;        // 선수 · 공 반지름
  var OX = 8, OY = 9;            // 무대 안에서 경기장 왼쪽 위 (가로 배치)
  var OY_PORT = 22;              // 휴대폰 세로 배치에서는 점수판 아래로 내려감 (deck.css 의 --dy 와 같은 13)
  var WIN = 5;                   // 이만큼 넣으면 승리, 그리고 새 경기
  var TAU = Math.PI * 2;
  var INK = '#3a2a4d';
  var SHIRT = ['#ff6f61', '#4a94f2'], KEEPER = ['#ffc94d', '#5fd6b3'];
  var HAIR = ['#3a2a4d', '#6b4226', '#22202b', '#a0522d'];
  var NAME = ['빨강', '파랑'];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ================= 경기 시뮬레이션 (화면 없이도 돌아감) ================= */
  function createSim(rnd) {
    rnd = rnd || Math.random;
    var HOMES = [[3, 0.5, 'gk'], [22, 0.5, 'df'], [36, 0.24, 'fw'], [36, 0.76, 'fw']];
    var S = {
      score: [0, 0], phase: 'kickoff', phaseT: 1.2, scorer: -1, boost: [0, 0],
      ball: { x: FW / 2, y: FH / 2, vx: 0, vy: 0, z: 0, vz: 0, spin: 0, free: 0 },
      players: [], events: [], drought: 0, flip: 0, stall: 0, snapT: 0, snapX: FW / 2, snapY: FH / 2, nudges: 0,
    };
    for (var team = 0; team < 2; team++) {
      for (var i = 0; i < HOMES.length; i++) {
        var hx = team ? FW - HOMES[i][0] : HOMES[i][0], hy = HOMES[i][1] * FH;
        S.players.push({
          team: team, role: HOMES[i][2], hx: hx, hy: hy, x: hx, y: hy, vx: 0, vy: 0, cd: 0,
          face: team ? Math.PI : 0, sp: 12.4 + rnd() * 1, hair: (team * 2 + i) % 4,
        });
      }
    }
    var b = S.ball;

    function resetBall() { b.x = FW / 2; b.y = FH / 2; b.vx = b.vy = b.z = b.vz = b.free = 0; }
    function kickoff() {
      resetBall();
      S.phase = 'kickoff'; S.phaseT = 1.7; S.stall = 0; S.snapT = 0; S.snapX = b.x; S.snapY = b.y;
    }
    function nudge() {
      var a = Math.atan2(FH / 2 - b.y, FW / 2 - b.x) + (rnd() - 0.5) * 1.6;
      b.vx = Math.cos(a) * 20; b.vy = Math.sin(a) * 20; b.vz = 3; b.free = 0.3;
      S.stall = 0; S.nudges++;
    }
    function steer(p, tx, ty, max, h) {
      var dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
      var want = d > 0.01 ? Math.min(max, d * 6) : 0;
      var ux = d > 0.01 ? dx / d : 0, uy = d > 0.01 ? dy / d : 0;
      var f = Math.min(1, 9 * h);
      p.vx += (ux * want - p.vx) * f; p.vy += (uy * want - p.vy) * f;
      p.x = clamp(p.x + p.vx * h, 0.6, FW - 0.6);
      p.y = clamp(p.y + p.vy * h, 0.6, FH - 0.6);
      var sp = Math.hypot(p.vx, p.vy), want_face = sp > 1.5 ? Math.atan2(p.vy, p.vx) : Math.atan2(b.y - p.y, b.x - p.x);
      var da = want_face - p.face;
      while (da > Math.PI) da -= TAU;
      while (da < -Math.PI) da += TAU;
      p.face += da * Math.min(1, 10 * h);
    }
    function kick(p, nx, ny) {
      var dir = p.team === 0 ? 1 : -1, ogx = p.team === 0 ? FW : 0;
      var dg = Math.hypot(ogx - p.x, FH / 2 - p.y);
      var ax, ay, sp, shot = false, mate = null, q, j;
      if (p.role === 'gk') {
        for (j = 0; j < S.players.length; j++) {
          q = S.players[j];
          if (q.team === p.team && q.role === 'fw' && (!mate || rnd() < 0.5)) mate = q;
        }
        ax = mate.x; ay = mate.y + (rnd() - 0.5) * 6; sp = 30;
      } else if (dg < 33) {
        var gk = null;                           // 골키퍼가 없는 쪽 구석을 노려요 (가끔은 빗나가요)
        for (j = 0; j < S.players.length; j++) if (S.players[j].team !== p.team && S.players[j].role === 'gk') gk = S.players[j];
        var far = (gk && gk.y > FH / 2 ? -1 : 1) * (rnd() < 0.75 ? 1 : -1);
        ax = ogx; ay = FH / 2 + far * (GH - 1.6) + (rnd() - 0.5) * 4.5; sp = 38 + rnd() * 9; shot = true;
      } else {
        for (j = 0; j < S.players.length; j++) {
          q = S.players[j];
          if (q.team === p.team && q !== p && q.role !== 'gk' && (q.x - p.x) * dir > 4 && (!mate || rnd() < 0.5)) mate = q;
        }
        if (mate && rnd() < 0.5) {
          ax = mate.x + mate.vx * 0.35 + dir * 2; ay = mate.y + mate.vy * 0.35;
          sp = clamp(14 + Math.hypot(ax - b.x, ay - b.y) * 0.85, 18, 36);
        } else {
          ax = ogx; ay = FH / 2 + (rnd() - 0.5) * 24; sp = 12 + rnd() * 5;
        }
      }
      var ux = ax - b.x, uy = ay - b.y, l = Math.hypot(ux, uy) || 1;
      ux /= l; uy /= l;
      if (ux * nx + uy * ny < -0.2) {          // 공이 등 뒤에 있으면 살짝 건드리기만
        ux = nx; uy = ny; sp = 10; shot = false; p.cd = 0.25;
      } else p.cd = 0.5;
      b.vx = ux * sp; b.vy = uy * sp; b.vz = sp * 0.12;
      b.free = 0.18;                           // 찬 공은 잠깐 발 사이를 쏙 빠져나가요 (엉킴 방지)
      S.events.push({ type: 'kick', shot: shot, team: p.team, gk: p.role === 'gk' });
    }
    function goal(team) {
      S.score[team]++; S.scorer = team; S.drought = 0;
      var win = S.score[team] >= WIN;
      S.phase = win ? 'win' : 'goal'; S.phaseT = win ? 4.5 : 2.4;
      S.events.push({ type: win ? 'win' : 'goal', team: team });
    }

    function sub(h) {
      var i, j, p, o, dx, dy, d;
      if (S.boost[0] > 0) S.boost[0] -= h;
      if (S.boost[1] > 0) S.boost[1] -= h;

      /* --- 선수 움직임 --- */
      if (S.phase === 'play') {
        var chase = [null, null], best = [1e9, 1e9];
        for (i = 0; i < S.players.length; i++) {
          p = S.players[i];
          if (p.role === 'gk') continue;
          d = Math.hypot(p.x - b.x, p.y - b.y);
          if (d < best[p.team]) { best[p.team] = d; chase[p.team] = p; }
        }
        for (i = 0; i < S.players.length; i++) {
          p = S.players[i];
          var dir = p.team === 0 ? 1 : -1, ogx = p.team === 0 ? FW : 0, own = p.team === 0 ? 0 : FW;
          var max = (p.role === 'gk' ? 7 * clamp(1.15 - S.drought / 22, 0.3, 1) : p.sp)   /* 골이 오래 안 나면 골키퍼가 지쳐요 */
            * (S.boost[p.team] > 0 ? 1.55 : 1);
          var tx, ty;
          if (p.role === 'gk') {
            tx = own + dir * 2.5; ty = clamp(b.y, FH / 2 - GH + 1, FH / 2 + GH - 1);
            if (Math.hypot(p.x - b.x, p.y - b.y) < 6 && Math.abs(b.x - own) < 9 && Math.abs(b.y - FH / 2) < GH + 3) { tx = b.x; ty = b.y; }
          } else if (p === chase[p.team]) {
            var gx = ogx - b.x, gy = FH / 2 - b.y, gl = Math.hypot(gx, gy) || 1;
            gx /= gl; gy /= gl;
            var rx = p.x - b.x, ry = p.y - b.y;
            if (rx * gx + ry * gy > 0.3) {      // 공 앞쪽에 있으면 돌아서 뒤로
              var side = (rx * -gy + ry * gx) >= 0 ? 1 : -1;
              tx = b.x - gx * 2.2 - gy * side * 2.4; ty = b.y - gy * 2.2 + gx * side * 2.4;
            } else { tx = b.x - gx * 0.6; ty = b.y - gy * 0.6; }
          } else {
            tx = p.hx + (b.x - FW / 2) * (p.role === 'df' ? 0.45 : 0.6) + (p.role === 'fw' ? dir * 6 : 0);
            ty = p.hy + (b.y - FH / 2) * 0.3;
          }
          steer(p, tx, ty, max, h);
          if (p.cd > 0) p.cd -= h;
        }
      } else if (S.phase === 'kickoff') {
        for (i = 0; i < S.players.length; i++) { p = S.players[i]; steer(p, p.hx, p.hy, p.sp * 1.6, h); p.cd = 0; }
      } else {
        for (i = 0; i < S.players.length; i++) { p = S.players[i]; steer(p, p.x, p.y, 0, h); }
      }

      /* --- 선수끼리 겹치지 않게 --- */
      for (i = 0; i < S.players.length; i++) {
        for (j = i + 1; j < S.players.length; j++) {
          p = S.players[i]; o = S.players[j];
          dx = o.x - p.x; dy = o.y - p.y; d = Math.hypot(dx, dy);
          if (d < PR * 2) {
            if (d < 1e-4) { dx = rnd() - 0.5; dy = rnd() - 0.5; d = Math.hypot(dx, dy) || 1; }
            var push = (PR * 2 - d) / 2;
            dx /= d; dy /= d;
            p.x -= dx * push; p.y -= dy * push; o.x += dx * push; o.y += dy * push;
          }
        }
      }

      /* --- 공 --- */
      if (S.phase === 'kickoff') { resetBall(); }
      else {
        b.x += b.vx * h; b.y += b.vy * h;
        var fr = Math.exp(-(S.phase === 'play' ? 0.9 : 5) * h);
        b.vx *= fr; b.vy *= fr;
      }
      b.z += b.vz * h; b.vz -= 12 * h;
      if (b.z < 0) { b.z = 0; b.vz = b.vz < -2 ? -b.vz * 0.4 : 0; }
      b.spin += Math.hypot(b.vx, b.vy) * h * 0.6;

      if (b.free > 0) b.free -= h;
      if (S.phase === 'play') {
        S.drought += h; S.flip ^= 1;
        for (i = 0; i < S.players.length; i++) {
          if (b.free > 0) break;
          p = S.players[S.flip ? S.players.length - 1 - i : i];   // 번갈아 가며 먼저 차기 (공평하게)
          dx = b.x - p.x; dy = b.y - p.y; d = Math.hypot(dx, dy);
          if (d >= PR + BR + 0.35) continue;
          if (d < 1e-4) { dx = rnd() - 0.5; dy = rnd() - 0.5; d = Math.hypot(dx, dy) || 1; }
          dx /= d; dy /= d;
          if (p.cd <= 0) kick(p, dx, dy);
          else if (d < PR + BR) {
            b.x = p.x + dx * (PR + BR); b.y = p.y + dy * (PR + BR);
            var vn = b.vx * dx + b.vy * dy;
            if (vn < 0) { b.vx -= 1.6 * vn * dx; b.vy -= 1.6 * vn * dy; }
          }
        }
        var inMouth = Math.abs(b.y - FH / 2) < GH;
        if (b.x < 0 && inMouth) goal(1);
        else if (b.x > FW && inMouth) goal(0);
        else if (!inMouth) {                       // 골문 앞은 벽이 없어요
          if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx) * 0.6; }
          else if (b.x > FW - BR) { b.x = FW - BR; b.vx = -Math.abs(b.vx) * 0.6; }
        }
        if (b.y < BR) { b.y = BR; b.vy = Math.abs(b.vy) * 0.6; }
        else if (b.y > FH - BR) { b.y = FH - BR; b.vy = -Math.abs(b.vy) * 0.6; }

        /* 멈춘 공 깨우기 */
        if (S.phase === 'play') {
          if (Math.hypot(b.vx, b.vy) < 1.5) S.stall += h; else S.stall = 0;
          S.snapT += h;
          if (S.snapT > 7) {
            if (Math.hypot(b.x - S.snapX, b.y - S.snapY) < 4) nudge();
            S.snapT = 0; S.snapX = b.x; S.snapY = b.y;
          }
          if (S.stall > 2.5) nudge();
        }
      } else if (S.phase !== 'kickoff') {          // 골 들어간 뒤: 그물 안에서만
        b.x = clamp(b.x, -2.2, FW + 2.2);
        b.y = clamp(b.y, FH / 2 - GH + BR, FH / 2 + GH - BR);
      }

      /* --- 숫자가 망가지면 제자리로 --- */
      if (!isFinite(b.x + b.y + b.vx + b.vy + b.z + b.vz)) { resetBall(); b.spin = 0; }
      for (i = 0; i < S.players.length; i++) {
        p = S.players[i];
        if (!isFinite(p.x + p.y + p.vx + p.vy + p.face)) { p.x = p.hx; p.y = p.hy; p.vx = p.vy = 0; p.face = p.team ? Math.PI : 0; }
      }

      /* --- 단계 넘기기 --- */
      if (S.phase !== 'play') {
        S.phaseT -= h;
        if (S.phaseT <= 0) {
          if (S.phase === 'kickoff') { S.phase = 'play'; S.events.push({ type: 'start' }); }
          else { if (S.phase === 'win') S.score = [0, 0]; kickoff(); }
        }
      }
    }

    return {
      state: S,
      step: function (dt) {
        if (!(dt > 0)) return;
        dt = Math.min(dt, 0.05);
        var n = Math.ceil(dt * 90), h = dt / n;
        for (var s = 0; s < n; s++) sub(h);
      },
      boost: function (team, sec) { S.boost[team] = sec || 4; },
      takeEvents: function () { var e = S.events; S.events = []; return e; },
    };
  }

  /* ================= 그리기 ================= */
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }

  function drawPitch(ctx, H, oy) {
    ctx.fillStyle = '#43a858'; ctx.fillRect(0, 0, 100, H);
    ctx.save(); ctx.translate(OX, oy);
    for (var i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#58c26a' : '#64cd75';
      ctx.fillRect(i * FW / 8, 0, FW / 8 + 0.06, FH);
    }
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.45; ctx.lineJoin = 'round';
    ctx.strokeRect(0, 0, FW, FH);
    ctx.beginPath(); ctx.moveTo(FW / 2, 0); ctx.lineTo(FW / 2, FH); ctx.stroke();
    circle(ctx, FW / 2, FH / 2, 5.5); ctx.stroke();
    ctx.fillStyle = '#fff'; circle(ctx, FW / 2, FH / 2, 0.6); ctx.fill();
    ctx.strokeRect(0, FH / 2 - 11, 12, 22); ctx.strokeRect(FW - 12, FH / 2 - 11, 12, 22);
    ctx.strokeRect(0, FH / 2 - 8, 4.5, 16); ctx.strokeRect(FW - 4.5, FH / 2 - 8, 4.5, 16);
    for (var s = 0; s < 2; s++) {                 // 골대 두 개
      var x0 = s ? FW : -2.8;
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(x0, FH / 2 - GH, 2.8, GH * 2);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 0.14;
      ctx.beginPath();
      for (var y = FH / 2 - GH + 1; y < FH / 2 + GH; y += 1) { ctx.moveTo(x0, y); ctx.lineTo(x0 + 2.8, y); }
      for (var x = x0 + 0.7; x < x0 + 2.8; x += 0.7) { ctx.moveTo(x, FH / 2 - GH); ctx.lineTo(x, FH / 2 + GH); }
      ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 0.35; ctx.strokeRect(x0, FH / 2 - GH, 2.8, GH * 2);
      ctx.fillStyle = '#fff';
      circle(ctx, s ? FW : 0, FH / 2 - GH, 0.65); ctx.fill(); ctx.stroke();
      circle(ctx, s ? FW : 0, FH / 2 + GH, 0.65); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlayer(ctx, p, S, time, hopAll) {
    var hop = 0;
    if ((S.phase === 'goal' || S.phase === 'win') && p.team === S.scorer) hop = Math.abs(Math.sin(time * 9 + p.hy));
    else if (hopAll > 0) hop = Math.abs(Math.sin(time * 12 + p.hy)) * 0.6;
    var boosted = S.boost[p.team] > 0 && S.phase === 'play';
    ctx.fillStyle = 'rgba(25,60,40,.28)';
    ctx.beginPath(); ctx.ellipse(p.x + 0.4 + hop * 0.5, p.y + 0.6 + hop * 0.9, 2, 1.6, 0, 0, TAU); ctx.fill();
    if (boosted) {
      ctx.strokeStyle = p.team ? 'rgba(74,148,242,.75)' : 'rgba(255,111,97,.8)'; ctx.lineWidth = 0.45;
      circle(ctx, p.x, p.y, 2.7 + Math.sin(time * 12 + p.hy) * 0.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 0.3; ctx.lineCap = 'round';
      var sp = Math.hypot(p.vx, p.vy);
      if (sp > 4) {
        var ux = p.vx / sp, uy = p.vy / sp;
        ctx.beginPath();
        for (var s = -1; s <= 1; s++) {
          var ox = p.x - ux * 2.6 - uy * s * 1.1, oy = p.y - uy * 2.6 + ux * s * 1.1;
          ctx.moveTo(ox, oy); ctx.lineTo(ox - ux * 1.8, oy - uy * 1.8);
        }
        ctx.stroke();
      }
    }
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(p.face); ctx.scale(1 + hop * 0.28, 1 + hop * 0.28);
    ctx.lineWidth = 0.34; ctx.strokeStyle = INK;
    ctx.fillStyle = p.role === 'gk' ? KEEPER[p.team] : SHIRT[p.team];       // 어깨
    ctx.beginPath(); ctx.ellipse(0, 0, 1.05, 2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    if (hop > 0.3) {                                                         // 만세!
      ctx.fillStyle = '#ffd9b0';
      circle(ctx, 0.9, -2.2, 0.5); ctx.fill(); ctx.stroke();
      circle(ctx, 0.9, 2.2, 0.5); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#ffd9b0'; circle(ctx, 0.3, 0, 1.05); ctx.fill(); ctx.stroke();   // 얼굴
    ctx.fillStyle = p.role === 'gk' ? SHIRT[p.team] : HAIR[p.hair];                   // 머리카락(골키퍼는 모자)
    circle(ctx, -0.05, 0, 0.92); ctx.fill();
    ctx.restore();
  }

  function drawBall(ctx, b) {
    ctx.fillStyle = 'rgba(25,60,40,.3)';
    ctx.beginPath(); ctx.ellipse(b.x + 0.3 + b.z * 0.6, b.y + 0.4 + b.z * 0.9, 0.95, 0.8, 0, 0, TAU); ctx.fill();
    ctx.save();
    ctx.translate(b.x, b.y - b.z * 0.4); ctx.rotate(b.spin);
    var sc = 1 + b.z * 0.22; ctx.scale(sc, sc);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 0.3;
    circle(ctx, 0, 0, BR + 0.05); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; circle(ctx, 0, 0, 0.3); ctx.fill();
    for (var a = 0; a < 5; a++) { circle(ctx, Math.cos(a * TAU / 5) * 0.7, Math.sin(a * TAU / 5) * 0.7, 0.17); ctx.fill(); }
    ctx.restore();
  }

  function facade(el) {
    var fans = ['👦', '🐶', '👧', '🐰', '🧒', '🦊', '🐼'], html = '';
    for (var i = 0; i < fans.length; i++) html += '<span style="--i:' + i + '">' + fans[i] + (i === 4 ? '<i>🔭</i>' : '') + '</span>';
    el.innerHTML = '<div class="r-deck-facade"><div class="df-fans">' + html + '</div><div class="df-rail"></div></div>';
  }

  /* ================= 방 안 ================= */
  var FANS = [                       // 난간에 기대 내려다보는 다른 구경꾼들: x, y, 도는 각도, 옷, 머리
    [2.3, 17, 90, '#ffc94d', '#3a2a4d'], [2.3, 43, 90, '#ff9ecb', '#6b4226'],
    [97.7, 17, -90, '#5fd6b3', '#22202b'], [97.7, 43, -90, '#8e6fe0', '#a0522d'],
    [12, 3.3, 180, '#6ec3f4', '#6b4226'], [25, 3.3, 180, '#ff6f61', '#3a2a4d'],
  ];

  function open(stage, api) {
    var root = document.createElement('div');
    root.className = 'r-deck-root';
    var fans = '';
    FANS.forEach(function (f, i) {
      fans += '<div class="dk-fan" style="left:' + f[0] + 'cqw;top:calc(' + f[1] + 'cqw + var(--dy, 0cqw));--r:' + f[2] + 'deg;--i:' + i +
        ';--c:' + f[3] + ';--h:' + f[4] + '"><i class="dk-hand l"></i><i class="dk-hand r"></i><i class="dk-sh"></i><i class="dk-hd"></i></div>';
    });
    root.innerHTML =
      '<canvas class="dk-cv"></canvas>' +
      '<div class="dk-glass"></div>' +
      '<div class="dk-frame"></div>' +
      fans +
      '<div class="dk-score"><span class="dk-t0">빨강 <b>0</b></span><i>:</i><span class="dk-t1"><b>0</b> 파랑</span></div>' +
      '<div class="dk-banner"></div>' +
      '<button type="button" class="h-btn sun dk-go">⚽ <span class="dk-long">직접 </span>차러 가기</button>' +
      '<div class="dk-cheers">' +
        '<button type="button" class="h-btn dk-b0">📣 빨강<span class="dk-long"> 응원!</span></button>' +
        '<button type="button" class="h-btn dk-b1">📣 파랑<span class="dk-long"> 응원!</span></button>' +
        '<button type="button" class="h-btn sun dk-b2">🎺 뿌뿌!</button>' +
        '<button type="button" class="h-btn alt dk-b3">🌊 파도<span class="dk-long">타기</span></button>' +
      '</div>';
    stage.appendChild(root);

    function q(s) { return root.querySelector(s); }
    var cv = q('.dk-cv'), ctx = cv.getContext ? cv.getContext('2d') : null;
    var bannerEl = q('.dk-banner'), n0 = q('.dk-t0 b'), n1 = q('.dk-t1 b');
    var btn = [q('.dk-b0'), q('.dk-b1')];
    var sim = createSim(), S = sim.state;
    var alive = true, raf = 0, last = 0, time = 0;
    var parts = [], goalsSeen = 0, shown = [-1, -1], boostOn = [false, false];
    var bannerT = 0, cheerT = 0, waveT = 0, hopT = 0, kickQuiet = 0;
    var oy = OY;                              // 지금 배치에서 경기장 위쪽 (매 프레임 무대 모양을 보고 정함)

    function spawn(chars, n, opt) {
      opt = opt || {};
      for (var i = 0; i < n; i++) {
        parts.push({
          x: opt.x != null ? opt.x + (Math.random() - 0.5) * 6 : 8 + Math.random() * 84,
          y: opt.y != null ? opt.y : oy + FH + 3 + Math.random() * 6,
          vx: (Math.random() - 0.5) * 5, vy: -(9 + Math.random() * 9),
          life: -(opt.stagger ? i * opt.stagger : Math.random() * 0.35),
          max: 1.5 + Math.random() * 0.8, ch: chars[i % chars.length], size: 3.4 + Math.random() * 2,
        });
      }
      if (parts.length > 90) parts.splice(0, parts.length - 90);
    }
    function banner(text, kind, sec) {
      bannerEl.textContent = text;
      bannerEl.className = 'dk-banner ' + kind;
      void bannerEl.offsetWidth;
      bannerEl.classList.add('show');
      bannerT = sec;
    }

    /* ---------- 효과음: 한 순간에 하나씩. 긴 소리는 겹치지 않게 줄을 세움 (타이머 없이 프레임 시계로) ---------- */
    var longUntil = 0, lastShort = -1, queue = [];
    function sfx(kind, len, opt) {             // len: 소리 길이(초). 0.15초보다 길면 '긴 소리'
      if (!alive) return false;
      if (len > 0.15) { if (time < longUntil) return false; longUntil = time + len; }
      else { if (time - lastShort < 0.12) return false; lastShort = time; }
      api.beep(kind, opt);
      return true;
    }
    function later(delay, kind, len, opt) { queue.push({ at: time + delay, kind: kind, len: len, opt: opt }); }
    function runQueue() {
      for (var i = 0; i < queue.length; i++) {
        var s = queue[i];
        if (s.at > time) continue;
        if (s.len > 0.15 && time < longUntil) { s.at = longUntil; continue; }
        queue.splice(i--, 1);
        sfx(s.kind, s.len, s.opt);
      }
    }
    function give(emoji, label) {              // 새 스티커면 뼈대가 '코인' 소리를 내니까 그동안은 조용히
      if (!api.award(emoji, label)) return false;
      longUntil = Math.max(longUntil, time + 0.3);
      return true;
    }
    /* 응원 버튼: 스티커를 새로 받는 순간이면 그 소리만, 아니면 버튼 소리 (연타해도 긴 소리는 겹치지 않음) */
    function cheered(kind, len, opt) { if (!give('📣', '첫 응원')) return sfx(kind, len, opt); return false; }

    btn[0].addEventListener('click', function () { sim.boost(0, 4); spawn(['❤️', '📣', '🔴', '👏'], 9); cheered('cheer', 0.7, { dur: 0.7 }); });
    btn[1].addEventListener('click', function () { sim.boost(1, 4); spawn(['💙', '📣', '🔵', '👏'], 9); cheered('cheer', 0.7, { dur: 0.7 }); });
    q('.dk-b2').addEventListener('click', function () {      // 뿌- 뿌-! 두 번
      hopT = 1.2; spawn(['🎺', '🎵', '🎶'], 8);
      if (cheered('horn', 0.28, { dur: 0.28 })) later(0.34, 'horn', 0.4, { dur: 0.4 });
    });
    q('.dk-b3').addEventListener('click', function () {
      waveT = 2.2; root.classList.add('wave');
      spawn(['🌊', '🙌'], 12, { stagger: 0.09 });
      for (var i = 0; i < 12; i++) { var p = parts[parts.length - 12 + i]; if (p) { p.x = 8 + i * 7.6; p.vx = 5; } }
      cheered('whoosh', 1.3, { dur: 1.3 });                    // 파도가 한 바퀴 도는 동안
    });
    q('.dk-go').addEventListener('click', function () { api.go('soccer'); });
    cv.addEventListener('pointerdown', function (e) {          // 유리 바닥을 콕 누르면 박수
      if (!alive) return;
      var r = cv.getBoundingClientRect(), w = r.width || 1;
      spawn(['👏'], 1, { x: (e.clientX - r.left) / w * 100, y: (e.clientY - r.top) / w * 100 });
      sfx('place', 0.08);                                      // 짝! (0.12초에 한 번까지만)
    });

    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      var dt = clamp((now - last) / 1000 || 0, 0, 0.05); last = now; time += dt;
      var i, p;

      sim.step(dt);
      runQueue();
      var ev = sim.takeEvents();
      if (kickQuiet > 0) kickQuiet -= dt;
      for (i = 0; i < ev.length; i++) {
        var e = ev[i];
        if (e.type === 'kick') {                                 // 공 차는 소리는 0.4초에 한 번까지만
          if (kickQuiet <= 0 && (e.shot || e.gk)) { if (sfx(e.gk ? 'save' : 'kick', 0.13)) kickQuiet = 0.4; }
          else if (kickQuiet <= 0 && time >= longUntil && sfx('move', 0.09)) kickQuiet = 0.5;   // 패스·드리블은 작게 톡 (긴 소리 중에는 쉼)
        } else if (e.type === 'start') {
          later(0, 'whistle', 0.6);                              // 경기 시작 휘슬
        } else {
          goalsSeen++;
          if (e.type === 'win') banner('🏆 ' + NAME[e.team] + '팀 승리!', 't' + e.team, 4);
          else banner(NAME[e.team] + '팀 골!', 't' + e.team, 2);
          cheerT = e.type === 'win' ? 4 : 2; root.classList.add('cheer');
          spawn(['🎉', '⚽', e.team ? '💙' : '❤️'], 10);
          api.confetti();
          var got = give('🥅', '골 장면 직관');
          if (goalsSeen >= 3) got = give('👀', '3골 직관') || got;
          if (!got) { if (e.type === 'win') later(0, 'fanfare', 0.9); else later(0, 'win', 0.55); }   // 스티커 소리와 겹치지 않게
          later(0.5, 'cheer', 1.3, { dur: 1.3 });                // 관중 환호
        }
      }
      if (shown[0] !== S.score[0]) { shown[0] = S.score[0]; n0.textContent = shown[0]; }
      if (shown[1] !== S.score[1]) { shown[1] = S.score[1]; n1.textContent = shown[1]; }
      for (i = 0; i < 2; i++) {
        var on = S.boost[i] > 0;
        if (on !== boostOn[i]) { boostOn[i] = on; btn[i].classList.toggle('on', on); }
      }
      if (bannerT > 0 && (bannerT -= dt) <= 0) bannerEl.classList.remove('show');
      if (cheerT > 0 && (cheerT -= dt) <= 0) root.classList.remove('cheer');
      if (waveT > 0 && (waveT -= dt) <= 0) root.classList.remove('wave');
      if (hopT > 0) hopT -= dt;

      for (i = parts.length - 1; i >= 0; i--) {
        p = parts[i]; p.life += dt;
        if (p.life < 0) continue;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.life > p.max) parts.splice(i, 1);
      }

      if (!ctx) return;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var pw = Math.round(cv.clientWidth * dpr), ph = Math.round(cv.clientHeight * dpr);
      if (!pw || !ph) return;
      if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
      var k = pw / 100;
      oy = ph > pw ? OY_PORT : OY;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      drawPitch(ctx, ph / k, oy);
      ctx.save(); ctx.translate(OX, oy);
      for (i = 0; i < S.players.length; i++) drawPlayer(ctx, S.players[i], S, time, hopT);
      drawBall(ctx, S.ball);
      ctx.restore();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        if (p.life < 0) continue;
        ctx.globalAlpha = clamp((p.max - p.life) * 2, 0, 1);
        ctx.font = Math.max(8, p.size * k).toFixed(1) + 'px sans-serif';
        ctx.fillText(p.ch, p.x * k, p.y * k);
      }
      ctx.globalAlpha = 1;
    }
    raf = requestAnimationFrame(function (now) { last = now; frame(now); });

    return function cleanup() {
      alive = false;
      cancelAnimationFrame(raf);
      parts.length = 0; queue.length = 0;
    };
  }

  Hotel.register({ id: 'deck', title: '🔭 축구 전망대', facade: facade, open: open, _createSim: createSim });
})();
