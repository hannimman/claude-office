// Claude Office 화면 4/8: 백그라운드 작업 로봇 (고양이·창밖 새는 objects/ 로 떼어 냄)
// 일반 스크립트(모듈 아님)라 전역을 함께 쓴다. index.html 에 적힌 순서대로 실행되니 순서를 바꾸지 말 것

// 고양이와 창밖 새는 objects/cat/ 로 떼어 냄 (12-22)


// ───────── 백그라운드 작업 로봇 ─────────
// 백그라운드로 띄운 명령 하나마다 팀 색 불빛의 꼬마 로봇이 서버실을 돌아다닌다.
// 응답이 끝날 때 오는 작업 목록(bgt)으로 "도는 중/끝남"을 알고, 끝나면 "삑!" 하고 문으로 나간다.
const robots = new Map(); // sid|설명 -> { sid, d, id, by, tool, t, done, x, y, tx, ty, beepUntil, leaving }
const SRV_AREA = { x0: 254, x1: 312, y0: 70, y1: 168 };
const robotSpot = () => ({ x: SRV_AREA.x0 + Math.random() * (SRV_AREA.x1 - SRV_AREA.x0), y: SRV_AREA.y0 + Math.random() * (SRV_AREA.y1 - SRV_AREA.y0) });
function robotFor(e, d, silent) {
  const key = e.sid + '|' + d;
  let r = robots.get(key);
  if (!r) {
    const at = silent ? robotSpot() : { x: DOOR.x, y: 46 }, to = robotSpot();
    r = { sid: e.sid, d, id: '', by: '', tool: '', t: e.t || Date.now(), done: false, x: at.x, y: at.y, tx: to.x, ty: to.y, beepUntil: 0, leaving: false };
    robots.set(key, r);
    if (!silent) openDoor();
  }
  return r;
}
function launchRobot(e, actor, silent) { // 백그라운드로 명령을 띄움
  const r = robotFor(e, e.desc || e.tool || '백그라운드 작업', silent);
  r.by = actor.kind === 'agent' ? `🤖 ${actor.name}` : actor.name; r.tool = e.tool || ''; r.t = e.t || Date.now(); r.done = false; r.leaving = false;
}
function syncRobots(e, silent) { // 응답이 끝날 때 온 작업 목록으로 상태 맞추기
  const running = e.bgt.filter((b) => b.st === 'running' || b.st === 'pending');
  for (const b of running) { const r = robotFor(e, b.d || b.id, silent); r.id = b.id; }
  for (const [k, r] of robots) {
    if (r.sid !== e.sid || r.done) continue;
    if (running.some((b) => (b.d || b.id) === r.d)) continue;
    if (silent) { robots.delete(k); continue; }
    r.done = true; r.beepUntil = now + 1800; // 끝남: 초록 불 + 삑! 잠깐 뒤 퇴근
  }
}
function dropRobots(sid) { for (const [k, r] of robots) if (r.sid === sid) robots.delete(k); }
function updateRobots(dt) {
  for (const [k, r] of robots) {
    if (r.done && !r.leaving && now > r.beepUntil) { r.leaving = true; r.tx = DOOR.x; r.ty = 46; }
    const dx = r.tx - r.x, dy = r.ty - r.y, d = Math.hypot(dx, dy), st = (r.leaving ? 34 : 14) * dt;
    if (d <= st) {
      r.x = r.tx; r.y = r.ty;
      if (r.leaving) { robots.delete(k); openDoor(); continue; }
      if (Math.random() < .02) { const s = robotSpot(); r.tx = s.x; r.ty = s.y; } // 가끔 다른 곳으로
    } else { r.x += dx / d * st; r.y += dy / d * st; }
  }
}
function drawRobot(r) {
  const x = Math.round(r.x), y = Math.round(r.y), team = sessions.get(r.sid), col = team ? team.look.shirt : '#8f9cb3';
  const bob = Math.floor(now / 250) % 2, blink = Math.floor(now / 400) % 2;
  g.globalAlpha = .22; R(x - 3, y, 7, 1, '#000'); g.globalAlpha = 1;
  R(x - 3, y - 1, 2, 1, '#2a2a30'); R(x + 2, y - 1, 2, 1, '#2a2a30'); // 바퀴
  R(x - 3, y - 6 - bob, 7, 5, '#c9d1dc'); R(x - 3, y - 4 - bob, 7, 1, col); R(x - 1, y - 3 - bob, 3, 1, '#8f9cb3'); // 몸통 + 팀 색 띠
  R(x - 2, y - 10 - bob, 5, 4, '#e6ebf2'); R(x - 1, y - 9 - bob, 1, 1, '#2b2235'); R(x + 1, y - 9 - bob, 1, 1, '#2b2235'); // 머리, 눈
  R(x, y - 12 - bob, 1, 2, '#8f9cb3'); // 안테나
  R(x, y - 13 - bob, 1, 1, r.done ? '#3fbf6f' : (RM.matches || blink ? col : '#ffffff')); // 불빛: 도는 중 = 팀 색 깜빡, 끝 = 초록
  if (now < r.beepUntil) T('삑!', x, y - 17 - bob, '#3fbf6f', 13);
}
// 누르면 머리 위에 몇 초 동안 말풍선 (작업 이름 / 누가 / 몇 분째·상태)
function robotInfo(r) { r.infoUntil = now + 5000; }
function drawRobotBubble(r) {
  if (!(now < r.infoUntil)) return;
  const team = sessions.get(r.sid), min = Math.max(0, Math.round((Date.now() - r.t) / 60000));
  drawInfoBubble(r.x * S, (r.y - 15) * S, [ // 로봇 머리 위
    [`🤖 ${r.d}`, '#2b2235', 700],
    [`${r.by || (team ? team.name : '-')} 이(가) 띄움${r.tool ? ' · ' + r.tool : ''}`, '#5a5470', 600],
    [`${min ? min + '분째' : '방금 시작'} · ${r.done ? '끝남!' : '도는 중'}`, r.done ? '#2f9a5a' : '#5a5470', 600],
  ]);
}
function drawInfoBubble(x0, y0, lines) { // 여러 줄 정보 말풍선 (로봇). x0, y0 = 꼬리 끝(캔버스 좌표), 글자 배율(TS)만큼 키운다
  g.font = `700 13px ${FONT}`;
  const w = Math.max(...lines.map(([s]) => g.measureText(s).width)) + 20, lh = 18, h = lines.length * lh + 12, x = 0;
  const k = fitK(w), bx = fitX(x0, w, k), by = fitY(y0, -h - 6, k);
  g.save(); g.translate(x0, y0); g.scale(k, k);
  g.fillStyle = '#fff'; g.strokeStyle = '#2b2235'; g.lineWidth = 3;
  g.beginPath(); g.roundRect(bx, by, w, h, 9); g.moveTo(x - 6, by + h); g.lineTo(x, by + h + 8); g.lineTo(x + 6, by + h); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.fillRect(x - 5, by + h - 3, 10, 4);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  lines.forEach(([s, c, wt], i) => { g.font = `${wt} 13px ${FONT}`; g.fillStyle = c; g.fillText(s, bx + 10, by + 6 + lh * i + lh / 2); });
  g.restore();
}

