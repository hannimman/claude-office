// Claude Office 화면 5/8: 쉬는 시간 · 스킨 · 배경 · 장면 상태와 그리기
// 일반 스크립트(모듈 아님)라 전역을 함께 쓴다. index.html 에 적힌 순서대로 실행되니 순서를 바꾸지 말 것

// ───────── 쉬는 시간 (응답이 끝나고 대기 중인 직원끼리) ─────────
// 둘 이상이면 오브젝트가 내준 놀 거리(play)나 수다, 혼자면 가끔 고양이 쓰다듬기. 일이 들어오면 "앗 일이다!" 하고 자리로.
let nextHang = now + 20000;
const idleNow = (p) => !p.busy && !p.hand && !p.task && !p.leaving && p.atSeat && p.satAt && now - p.satAt > 15000; // 앉은 지 15초 안 됐으면 놀이·수다에 안 끌려간다
function social(p, type, target, ms, extra) { p.doTask(type, target, ms); Object.assign(p.task, { social: true, mate: null }, extra); }
function chatLines(a, b) { // 수다 주제: 실제 숫자를 쓴다
  const n = (p) => (stats.bySid[p.sid] || { n: 0 }).n, c = ctxOf(a), w = limits().week;
  return rnd([
    [[a, `오늘 몇 건 했어? 난 ${n(a)}건`], [b, n(b) > n(a) ? `난 ${n(b)}건 😎` : `${n(b)}건… 분발할게`], [a, '커피나 마시자 ☕']],
    [[a, c != null ? `서류가 ${c}%나 쌓였어` : '서류 정리해야 하는데…'], [b, c >= 70 ? '압축 각이네 🗂️' : '아직 여유 있네~'], [a, '그치?']],
    [[a, '고양이 봤어?'], [b, '아까 내 책상 점령함 😾'], [a, 'ㅋㅋㅋ 귀여워']],
    [[a, '여긴 왜 물이랑 커피밖에 없냐'], [b, '간식 좀 사 주지… 🍪'], [a, '그러게 맨날 커피만 마신다']],
    [[a, w ? `이번 주 벌써 ${w.pct}% 썼대` : '이번 주도 바쁘다'], [b, w && w.pct > 70 ? '아껴 써야겠다…' : '아직 넉넉해!'], [a, '화이팅 💪']],
  ]);
}
function chatSpot() { // 둘이 수다 떨 자리(왼쪽 사람. 오른쪽은 16칸 옆). 혼자 쉬는 물건(rest: 커피머신 등) 바로 앞, 옮기면 따라간다 (12-22 사용자). 없으면 예전 자리. 막혔으면 거기서 가까운 빈 곳부터
  const G = floorGrid(), used = people.filter((q) => q.stand && !q.desk && !q.gone).map((q) => q.stand), keep = [...workStands(), ...placed().flatMap((o) => standsOf(o))], free = (x, y) => !G[cellOf(x, y)] && used.every((q) => Math.hypot(q.x - x, q.y - y) >= 13);
  const at = OFFICE.find('rest').filter((o) => !o.noRoom && standsOf(o).length).map((o) => standsOf(o)[0]), [cx, cy] = (at.length > 1 ? rnd(at) : at[0]) || [17, 150], wx = cx - 5; // 서는 자리를 사이에 두고 마주 본다
  const far = ([x, y]) => Math.hypot(x - wx, y - cy); if (free(wx, cy) && free(wx + 16, cy)) return [wx, cy];
  return [...STAND_AT].sort((a, b) => far(a) - far(b)).find(([x, y]) => [x, x + 16].every((q) => free(q, y) && keep.every(([a, b]) => Math.hypot(a - q, b - y) >= 8))) || [wx, cy];
}
function hangOut() {
  if (jjNow() || ggNow()) return; // 방문객이 있으면 놀이·수다 없음
  const idle = [...sessions.values()].filter(idleNow).sort(() => Math.random() - .5);
  if (idle.length >= 2) {
    const [a, b] = idle;
    const [o, game] = (Math.random() < .5 && offer('play', (q) => !q.noRoom && standsOf(q).length > 1)) || []; // 둘이 놀 거리. noRoom: 다른 물건과 겹쳐 있어서 옆에 못 선다
    if (o) {
      const { ms, hello, bye, ...more } = game;
      [a, b].forEach((p, i) => { const [x, y] = standsOf(o)[i]; social(p, o.id, { x, y, aisle: nearAisle(y, x) }, ms, { ...more, bye: bye[i], obj: o.id, at: o.at }); }); // at: 놀기 시작할 때 물건 자리 (02 reroute)
      a.say(hello[0]); setTimeout(() => b.say(hello[1]), 900);
    } else {
      const [x, y] = chatSpot(), aisle = nearAisle(y);
      social(a, 'chat', { x, y, aisle }, 17000, { talk: chatLines(a, b), nextLine: 0 });
      social(b, 'chat', { x: x + 16, y, aisle }, 17000);
    }
    a.task.mate = b; b.task.mate = a;
  } else if (idle.length === 1 && Math.random() < .5) { // 혼자 쉬면 오브젝트가 내준 자리로 놀러 간다 (고양이 쓰다듬기 등). 오브젝트 visit() 이 자리를 준다
    const [o, v] = offer('visit') || [];
    if (o) social(idle[0], 'visit', { x: v.x, y: v.y, aisle: v.aisle }, 30000, { obj: o.id, label: v.label, going: v.going }); // 가는 데 쓸 시간. 도착하면 오브젝트가 정한다 (02-people)
  }
}
// ───────── 산책 (12-10 사용자): 쉬는 직원이 문으로 나가 프로그램 위쪽 줄(헤더)을 걷거나 뛰다 돌아온다. 일이 들어오면 죽어라 뛰어 돌아온다 ─────────
// 빈도는 ? 도움말 창 "직원 산책"(VOPT.walk), 일을 끝낸 직원 한 바퀴는 VOPT.walkdone (06 Stop). 여럿이 같이 나가 구석부터 나란히 담배 (12-10 사용자: 일 없으면 다 나가도 됨).
// 나가 있는 동안 직원은 outside: 사무실에서 안 그리고, 이름표·누르기·소동(victims)·청소기 부딪힘에서 빠진다. 퇴근하면 바로 사라진다 (02 leave)
const WALK_GAP = { rare: [20, 20], often: [8, 7], busy: [3, 3] }; // [최소 분, 더하는 폭]
const walkGap = () => { const f = WALK_GAP[VOPT.walk]; if (!f) return Infinity; return CHATTY ? 15000 + Math.random() * 10000 : (f[0] + Math.random() * f[1]) * 60000; };
const strolls = []; // 지금 산책 중인 직원들 (walker 는 8비트 스킨 벽돌이 이름이라 stroll)
const SLOT = 18; // 나란히 담배 피울 때 한 사람 폭 (도트, 내뿜는 연기 자리 포함)
const WU = 2; // 위쪽 줄의 도트 한 칸 = 화면 2px (사무실 안과 거의 같은 크기)
const strip = document.getElementById('walkStrip'), sctx = strip?.getContext('2d');
function tryWalk(p) { // 나갈 수 있으면 문으로 보낸다
  if (!sctx || strip.clientWidth < 200 || jjNow() || ggNow() || fusion || ougi) return false;
  if (!p || p.kind !== 'main' || p.busy || p.hand || p.task || p.leaving || p.walkOut || !p.atSeat) return false;
  p.walkOut = true; p.say(rnd(LINES.staff.walkOut), 2200);
  p.goTo(DOOR); openDoor(); return true;
}
// 위쪽 줄 문 (12-10 사용자: 제목 쪽에서 나오지 말고 포스트잇 + 옆 문을 열고 나오게, 사무실 문에서 자연스럽게 이어지게).
// 사무실 문과 같은 색·모양을 조금 작게. 직원이 사무실 문에 닿는 순간 이 문이 열리고 나오며, 돌아올 땐 이 문으로 들어가는 순간 사무실 문이 열린다
// 여닫는 타이밍 (12-10 사용자: 나가고 들어올 때 맞춰야지 → 열리고, 나오거나 들어가면 문은 사라짐): 시계가 아니라 직원 위치로 정한다.
//   나올 때: 문이 나타나며 열림 → 다 열린 뒤 걸어 나옴 → 문을 다 지나면 문이 사라짐
//   들어갈 때: 문에 다가오면(걸음 빠르기만큼 미리) 나타나며 열림 → 문 자리까지 걸어 들어가면 직원과 문이 같이 사라짐 (그 순간 사무실 문이 열린다)
const D_OPEN = 150; // 여는 데 걸리는 ms
let sdoor = null; // 열리는 동안·열려 있는 동안만 있다 { x(도트, 문짝 가운데), openAt(열기 시작) }
const sdoorX = () => { const t = document.getElementById('memoTools') || document.getElementById('conn'); return t ? Math.round((t.getBoundingClientRect().right - strip.getBoundingClientRect().left) / WU) + 9 : 20; };
const doorK = () => !sdoor ? 0 : Math.max(0, Math.min(1, (now - sdoor.openAt) / D_OPEN)); // 0 닫힘 ~ 1 다 열림
function openSDoor(x) { sdoor = { x, openAt: now }; }
function drawSDoor(fy) { // fy = 발 줄(카드 윗변). 옆에서 보는 줄이라 문틀·문간 없이 문짝만: 왼쪽 경첩을 축으로 열리면 좁아지고 닫히면 넓어진다 (12-10 사용자)
  const k = doorK();
  const w = Math.max(2, Math.round(12 - 10 * k)), x = sdoor.x - 6, top = fy - 21;
  R(x, top, w, 22, '#a87347');
  if (w > 5) { R(x + 1, top + 2, w - 2, 8, '#b98457'); R(x + 1, top + 11, w - 2, 9, '#b98457'); R(x + w - 2, top + 11, 1, 2, '#ffd36b'); } // 판넬·손잡이는 넓을 때만
  else R(x + w - 1, top, 1, 22, '#6b4a2e'); // 옆면: 문짝 두께
}
function walkBegin(p) { // 사무실 문에 닿으면(02 update): 위쪽 줄 문이 열리고 거기서 나와 오른쪽으로
  const dx = sdoorX();
  if (!sdoor) openSDoor(dx); // 나타나자마자 열린다 (12-10 사용자: 닫힌 채 서 있다 열리고 닫히니 열렸다 닫혔다 다시 열리는 느낌 → 열림 한 동작만). 앞사람이 열어 둔 문은 그대로
  let slot = 0; while (strolls.some((s) => s.slot === slot)) slot++; // 비어 있는 담배 자리: 구석부터 왼쪽으로 한 사람씩
  strolls.push({ p, slot, run: Math.random() < .4, phase: 'wait', x: dx, y: 0, kind: 'main', key: p.key, sid: p.sid, name: p.name, look: p.look, path: [], dir: 'right', walkT: 0, blink: now + 2000, desk: 1 });
}
function walkEnd(k) { // 위쪽 줄 문으로 들어가면 사무실 문으로 들어와 자리로 (일이 왔으면 뛰어서)
  const p = k.p; strolls.splice(strolls.indexOf(k), 1); p.walkOut = false; // 문은 아무도 안 쓰면 walkTick 에서 바로 사라진다 (닫히는 동작 없음)
  if (!p.outside) return;
  p.outside = false;
  if (p.leaving || p.gone) { p.gone = true; return; }
  p.x = DOOR.x; p.y = DOOR.y; p.aisle = DOOR.aisle; openDoor();
  if (k.rush) { p.speed = SPEED * 3; p.rushBack = true; p.say(rnd(LINES.staff.walkRush), 2200); p.feel('sweat', 3000); }
  else p.say(rnd(LINES.staff.walkBack), 2000);
  if (p.seat) p.goTo(p.seat);
}
function walkTick(dt) {
  for (const p of sessions.values()) { // 직원마다 자기 차례가 따로 온다: 쉬는 직원은 각자 알아서 들락날락 (12-10 사용자: 데리고 나가지 말고 쉬는 애들 알아서)
    if (!p.nextWalk) p.nextWalk = now + walkGap();
    else if (now > p.nextWalk) { const late = now - p.nextWalk > 3000; p.nextWalk = now + walkGap(); if (!late && idleNow(p)) tryWalk(p); } // 창이 숨어 그림 반복이 멈춘 새 지난 차례는 버린다 (안 버리면 돌아온 순간 다 같이 나감, 12-10 넷이 한 번에 나갔다)
  }
  if (!strolls.length) { sdoor = null; return; }
  const dx = sdoorX(); let need = false; // need: 지금 문을 쓰는 직원이 있나. 아무도 없으면 문은 그냥 사라진다 (12-10 사용자: 열리고, 나오거나 들어가면 사라짐. 닫히는 동작 없음)
  const rb = document.getElementById('reloadBtn'), corner = rb ? Math.floor((rb.getBoundingClientRect().left - strip.getBoundingClientRect().left) / WU) - 8 : strip.clientWidth / WU - 12; // 구석 = 새로고침 버튼 바로 앞 (12-10 사용자: 구석까지 가서 담배). 창 크기가 바뀌면 따라가게 매번 잰다 (12-10 사용자: 창 줄이면 인식 못함)
  for (const k of [...strolls]) if (walkStep(k, dt, dx, Math.max(dx + 40, corner - k.slot * SLOT))) need = true;
  if (sdoor && !need) sdoor = null;
}
function walkStep(k, dt, dx, tx) { // 한 직원 한 걸음 (tx = 자기 담배 자리). 문을 쓰고 있으면 true
  const p = k.p;
  if (p.gone || p.leaving) { walkEnd(k); return false; } // 산책 중 퇴근 (SessionEnd): 문 없이 사라진다
  if (!k.rush && (p.busy || p.hand)) { k.rush = true; k.phase = 'back'; k.dir = 'left'; k.path = [0]; k.mood = 'shock'; k.moodUntil = Infinity; } // 일이 들어왔다: 그 자리에서 돌아서 전력 질주
  const v = k.rush ? 160 : k.run ? 55 : 22; // 도트/초 (×2px)
  k.walkT += dt * (k.rush ? 3 : k.run ? 2 : 1);
  if (k.phase === 'wait') { // 문간에 서서 문이 다 열리고 앞사람이 한 걸음 비켜 주길 기다린다 (겹쳐 나오지 않게)
    if (doorK() >= 1 && !strolls.some((s) => s !== k && s.phase === 'go' && s.x < dx + 14)) { k.phase = 'go'; k.path = [0]; }
    return true;
  }
  if (k.phase === 'go') { k.x += v * dt; if (k.x >= tx) { k.x = tx; k.phase = 'smoke'; k.restUntil = now + 8000 + Math.random() * 7000; k.path = []; k.dir = 'down'; } return k.x < dx + 12; } // 자기 담배 자리에 닿으면 한 대
  if (k.phase === 'smoke') { k.x = tx; if (now > k.restUntil) { k.phase = 'back'; k.dir = 'left'; k.path = [0]; } return false; }
  const near = k.x - dx <= v * (D_OPEN + 80) / 1000 + 8; // 다가오면 미리 연다 (빠를수록 일찍)
  if (near && !sdoor) openSDoor(dx);
  k.x -= v * dt;
  if (k.x <= dx) { k.x = dx; if (doorK() >= 1) { walkEnd(k); return false; } } // 문 자리에 닿고 문이 다 열려 있으면 들어간다 (아직이면 문 앞에서 잠깐)
  return near;
}
function drawSmoke(k) { // 앞을 보고 선 직원 입가(오른쪽)에 담배, 끝에서 연기가 하늘하늘 오르고 3.5초마다 크게 내뿜는다
  // 서 있는 직원은 숨 쉬듯 머리·몸이 1칸 들썩인다(02 drawPerson 의 bob). 담배도 같은 값으로 따라 움직여야 공중에 뜨지 않는다 (12-10 사용자)
  const bob = RM.matches ? 0 : Math.floor(now / 1000 * 0.8 + (hash(k.key) % 7)) % 2;
  const x = Math.round(k.x) - 5, y = Math.round(k.y) - 16 + bob, tip = Math.floor(now / 300) % 2 ? '#ff7a3a' : '#ffb04a';
  const pf = (now % 3200) / 3200, puffing = pf < .45; // 3.2초마다 한 번 크게 내뿜는다
  { R(x + 5, y + 7, 7, 1, '#f2efe6'); R(x + 11, y + 7, 1, 1, '#c9c4b8'); R(x + 12, y + 7, 1, 1, tip); } // 입꼬리에서 볼 밖까지 나온 담배 + 불씨 (얼굴 안에만 있으면 안 보인다)
  if (RM.matches) return;
  for (let i = 0; i < 5; i++) { // 끝에서 오르는 가는 연기
    const t = (now / 1100 + i / 5) % 1;
    g.globalAlpha = .75 * (1 - t); R(Math.round(x + 12 + Math.sin(t * 6 + i) * 1.5), Math.round(y + 6 - t * 13), 1, 1, '#e2e2ea');
  }
  if (puffing) { // 내뿜기: 입에서 뭉게구름이 오른쪽 위로 커지며 옅어진다
    const u = pf / .45, cx = x + 11 + u * 7, cy = y + 7 - u * 8, r = 1 + u * 3; // 볼 바깥에서 시작 (얼굴 위에서 시작하면 눈을 가렸다)
    g.globalAlpha = .85 * (1 - u);
    R(Math.round(cx - r), Math.round(cy - r / 2), Math.round(r * 2), Math.max(1, Math.round(r)), '#f0f0f5');
    R(Math.round(cx - r / 2), Math.round(cy - r), Math.max(1, Math.round(r)), Math.max(1, Math.round(r * 2)), '#f0f0f5');
    R(Math.round(cx + r * .6), Math.round(cy - r * 1.2), Math.max(1, Math.round(r * .8)), Math.max(1, Math.round(r * .8)), '#e4e4ec');
  }
  g.globalAlpha = 1;
}
function drawWalk() {
  if (!sctx) return;
  const dpr = devicePixelRatio || 1, cw = strip.clientWidth, ch = strip.clientHeight, bw = Math.round(cw * dpr), bh = Math.round(ch * dpr);
  if (strip.width !== bw || strip.height !== bh) { strip.width = bw; strip.height = bh; }
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, bw, bh);
  if (!strolls.length && !sdoor) return;
  const fy = Math.floor(ch / WU) - 1; // 발 줄 = 캔버스 맨 아래 = 아래 카드 윗변 (카드 지붕 위를 걷는다)
  const keep = g; g = sctx; sctx.setTransform(WU * dpr / S, 0, 0, WU * dpr / S, 0, 0);
  try {
    for (const k of strolls) {
      const hop = (k.run || k.rush) && k.path.length && !RM.matches ? Math.round(Math.abs(Math.sin(k.walkT * 9)) * 2) : 0; // 뛸 때 통통
      k.y = fy - hop;
      drawPerson(k);
      if (k.rush && !RM.matches) for (let i = 0; i < 3; i++) { const t = (now / 260 + i / 3) % 1; R(Math.round(k.x + 6 + t * 7), Math.round(k.y - 13 - i * 2 + t * 4), 1, 1, '#7cc7ff'); } // 땀방울이 뒤로 튄다
      if (k.phase === 'smoke') drawSmoke(k); // 구석에서 담배
    }
    if (sdoor) drawSDoor(fy); // 문짝은 직원 앞에: 문 뒤에서 나오는 것처럼
  } finally { g = keep; }
  // 이름표는 위쪽 줄에 안 단다 (12-10 사용자: 따라다니는 이름표가 너무 큼). 나가 있는 동안 이름표는 사무실 책상 자리에 남는다 (draw 의 away)
}

// ───────── 스킨 (계절 장식) ─────────
// 물건·사람은 그대로 두고 벽·바닥 색, 창밖, 장식, 모자, 출근 인사만 바꾼다. 마지막 고른 스킨은 기억한다(localStorage).
// 되돌리기: _backup-스킨전/index.html
// 테마 목록(SKIN_DEF)과 등록(THEME)은 01-draw.js, 테마마다 그림·색은 themes/<이름>/theme.js
let skinKey = 'base';
try { const k = localStorage.getItem('office.skin'); if (SKIN_DEF[k]) skinKey = k; } catch {}
let SK = SKIN_DEF[skinKey];

// ───────── 배경 (스킨이 바뀔 때만 다시 그림) ─────────
const bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
// 12-04 사용자 "크리스마스처럼 테마에 맞게 바닥도": 스킨마다 바닥 + 책상 밑 러그를 따로 그린다. 벽과 바닥은 끝까지 하나다 (12-23 사용자: 서버실 구분을 없앰)
function planks(a, b, seam, grain) { // 나무 마루 (6칸 널빤지, 줄마다 이음매가 엇갈림)
  for (let ty = 44, r = 0; ty < H; ty += 6, r++) {
    R(0, ty, W, 6, r % 2 ? a : b); R(0, ty + 5, W, 1, seam);
    for (let x = (r * 11) % 30; x < W; x += 30) R(x, ty, 1, 5, seam);
    for (let x = (r * 17) % 23; x + 7 <= W; x += 23) R(x + 4, ty + 2, 3, 1, grain);
  }
}
function rug(fill, edge, inner) { // 책상 밑 러그: 바탕 + 두 줄 테두리
  g.globalAlpha = .9; R(98, 62, 140, 74, fill); g.globalAlpha = 1;
  R(98, 62, 140, 2, edge); R(98, 134, 140, 2, edge); R(98, 62, 2, 74, edge); R(236, 62, 2, 74, edge);
  if (inner) { R(101, 65, 134, 1, inner); R(101, 132, 134, 1, inner); R(101, 65, 1, 68, inner); R(234, 65, 1, 68, inner); }
}
const rugDots = (fn, step = 14) => { let i = 0; for (let x = 108; x < 232; x += step) for (let y = 72; y < 130; y += step) fn(x, y, i++); };
function buildBg() {
  g = bg.getContext('2d');
  const [fo, fe] = SK.floor || ['#cfbb94', '#d9c7a3'];
  for (let ty = 44; ty < H; ty += 8) for (let tx = 0; tx < W; tx += 8) {
    const odd = ((tx + ty) / 8) % 2;
    R(tx, ty, 8, 8, odd ? fo : fe);
  }
  if (!deco('floor')) { g.globalAlpha = .35; R(98, 62, 140, 74, SK.rug || '#a9c1d9'); g.globalAlpha = 1; } // 테마 바닥(그렸으면 true), 아니면 책상 밑 러그
  R(0, 0, W, 44, SK.wall || '#efe6d2');
  R(0, 0, W, 3, '#c9bda4'); R(0, 41, W, 3, SK.base || '#9a8668');
  if (SK.brick) for (let y = 3, r = 0; y < 41; y += 4, r++) { R(0, y + 3, W, 1, SK.brick); for (let x = r % 2 * 4; x < W; x += 8) R(x, y, 1, 3, SK.brick); } // 벽돌 벽
  else for (let i = 0; i < W; i += 16) R(i, 3, 1, 38, SK.stripe || '#e6dcc6'); // 벽지 줄
  deco('edge'); // 테마가 벽 밑에 깔아 두는 장식 (배경에 한 번만 그림)
  g = ctx;
}
try { buildBg(); } catch (e) { console.error(`[테마 ${skinKey}] 배경 오류, 기본으로`, e); g = ctx; skinKey = 'base'; SK = SKIN_DEF.base; buildBg(); }
// 스킨 고르기: 설정 창의 "사무실 꾸미기"(또는 오브젝트)를 누르면 뜨는 창. 누르면 바로 바뀌고(창 뒤로 보인다) 기억한다
function setSkin(k) {
  if (!SKIN_DEF[k]) k = 'base'; // 지운 테마를 고르려 하면 기본
  skinKey = k; SK = SKIN_DEF[k];
  try { buildBg(); } catch (e) { console.error(`[테마 ${k}] 배경 오류, 기본으로`, e); g = ctx; if (k !== 'base') return setSkin('base'); }
  try { localStorage.setItem('office.skin', k); } catch {}
  for (const b of document.querySelectorAll('#skins button')) b.ariaPressed = String(b.dataset.k === k);
  termSkin();
}
// 테마 배경: 터미널 · 아래 칸(직원 상태 · 활동 피드)이 사무실 스킨을 따라간다. 간편설정에서 칸마다 끄면 base(단색). 기억한다, 처음엔 켜짐
const SKIN_AREAS = [['tskinOpt', 'office.termskin', '#termBox'], ['bskinOpt', 'office.boardskin', '.board']];
const skinOn = (key) => { try { return localStorage.getItem(key) !== '0'; } catch { return true; } };
function termSkin() { for (const [id, key, sel] of SKIN_AREAS) document.querySelector(sel).dataset.skin = document.getElementById(id).checked ? skinKey : 'base'; }
for (const [id, key] of SKIN_AREAS) {
  const c = document.getElementById(id); c.checked = skinOn(key);
  c.addEventListener('change', () => { termSkin(); try { localStorage.setItem(key, c.checked ? '1' : '0'); } catch {} });
}
termSkin();
// 스킨마다 11x12 도트 아이콘 (글자 = 색, 점 = 빈칸)
const SKIN_ICON = { // 기본 테마 아이콘. 다른 테마는 theme.js 의 icon
  base: [{ k: '#2b2235', b: '#1f3350', g: '#7cffb0', y: '#ffcf5a' }, '...........', '.kkkkkkkkk.', '.kbbbbbbbk.', '.kbgggbbbk.', '.kbbbbbbbk.', '.kbyyyybbk.', '.kbbbbbbbk.', '.kkkkkkkkk.', '....kkk....', '...kkkkk...', '...........', '...........']
};
function skinIcon(k) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = 11; c.height = 12; c.ariaHidden = 'true';
  try { const [pal, ...rows] = SKIN_DEF[k].icon || SKIN_ICON.base; rows.forEach((row, yy) => [...row].forEach((ch, xx) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(xx, yy, 1, 1); } })); } catch {} // 아이콘이 틀린 테마는 빈칸
  return c;
}
document.getElementById('skins').append(...Object.entries(SKIN_DEF).sort(([, a], [, b]) => (a.order ?? (a === SKIN_DEF.base ? 0 : 99)) - (b.order ?? (b === SKIN_DEF.base ? 0 : 99))).map(([k, s]) => { // order 순 (기본이 맨 앞)
  const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k;
  b.append(skinIcon(k), String(s.name || k));
  b.style.setProperty('--sw', s.sw); b.ariaPressed = String(k === skinKey); b.addEventListener('click', () => setSkin(k));
  return b;
}));
// 날짜 따라 자동: 기간이 "시작되거나 끝나는 순간"에만 바꾼다. 그사이 직접 고른 스킨은 다음 경계까지 그대로 둔다
function seasonOf(d) { // 날짜에 맞는 테마: 테마마다 season(d, md) 이 정한다. 없는 테마는 건너뛰어 기본
  const md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  for (const [k, s] of Object.entries(SKIN_DEF)) { try { if (s.season?.(d, md)) return k; } catch {} }
  return 'base';
}
function autoSkin() {
  const s = seasonOf(new Date());
  let last = null; try { last = localStorage.getItem('office.season'); } catch {}
  if (last === s) return;
  try { localStorage.setItem('office.season', s); } catch {}
  if (last !== null) setSkin(s); // 처음 켰을 땐 기록만 (지금 고른 스킨을 바로 덮지 않게)
}
autoSkin(); setInterval(autoSkin, 10 * 60e3); // 창이 숨겨져도 돌게 타이머로

// ───────── 장면 상태 ─────────
let people = [], sessions = new Map(), agents = new Map();
let status = {}; // tap.js 가 보낸 세션별 컨텍스트·사용량
// 책상(seat) 오브젝트가 그릴 때 보는 지금 상태. 규격서 5장 seat. 주인이 없거나 놓을 자리가 없으면 빈 책상
function deskInfo(o) {
  const d = desks.find((q) => q.id === o.id), p = d?.owner || null, ps = p?.atSeat ? pose(p) : '';
  return { owner: p, on: !!p && light > .5, typing: ps === 'type' ? 'fast' : ps === 'think' ? 'slow' : null, papers: ctxOf(p), done: p?.kind === 'main' && !!p.done, mug: d?.mug || '#5b8de4' };
}
const ctxOf = (p) => (p && p.sid && status[p.sid] && status[p.sid].ctx != null ? status[p.sid].ctx : null);
function limits() { // 가장 최근에 받은 5시간·주간 사용량
  let five = null, week = null, t5 = 0, tw = 0;
  for (const s of Object.values(status)) {
    if (s.five && s.five.pct != null && s.t > t5) { five = s.five; t5 = s.t; }
    if (s.week && s.week.pct != null && s.t > tw) { week = s.week; tw = s.t; }
  }
  return { five, week };
}
let light = 0, alarmUntil = 0, doorUntil = 0, execUntil = 0, todoCount = 0;
const openDoor = () => { doorUntil = now + 1200; };
function alarm() { alarmUntil = now + 3000; OFFICE.emit('alarm'); }

function drawWindow(x) {
  const hr = new Date().getHours(), t = now / 1000;
  const sky = SK.sky || (hr >= 7 && hr < 17 ? '#9fd3f5' : hr >= 17 && hr < 19 ? '#f2a65a' : hr >= 5 && hr < 7 ? '#f7c7a1' : '#1d2440');
  R(x - 2, 8, 34, 26, '#8a6a48'); R(x, 10, 30, 22, sky);
  if (SK.night || sky === '#1d2440') { for (let i = 0; i < 6; i++) { const sx = x + 2 + (i * 11) % 27, sy = 12 + (i * 7) % 17; if ((Math.floor(t + i) % 4)) R(sx, sy, 1, 1, '#fff6c0'); } R(x + 22, 13, 4, 4, SK.moon || '#fff6c0'); R(x + 23, 13, 3, 3, sky); }
  else { const cx = x + ((t * 2 + x) % 40) - 8; R(Math.max(x, cx), 15, Math.min(8, x + 30 - Math.max(x, cx)), 3, '#ffffffcc'); }
  deco('window', { x, y: 10, w: 30, h: 22 }, t); // 테마 창밖 (창 안쪽 테두리 기준, 움직임 줄이기는 테마가 직접 본다)
  drawHallWalker(x); // 곧 들이닥칠 징징이·괄괄이가 창밖 복도를 지나간다 (창살 뒤로)
  R(x + 14, 10, 2, 22, '#8a6a48'); R(x, 20, 30, 2, '#8a6a48'); R(x - 3, 33, 36, 2, '#a4835e');
}
function drawSkinFloor(list) { deco('floorItems', list); } // 테마가 바닥에 놓는 물건: 다른 물건·사람과 앞뒤가 맞게 y 순서 목록에 넣는다
function drawConfetti() { if (!RM.matches) deco('particles', now / 1000); } // 테마가 사무실 위로 날리는 것 (꽃가루·꽃잎·물방울)
// 테마 모자: 사람 모두 + 물건(p.kind === 'obj'). 징징이는 산발이 커서 조금 위에.
// 징징이·괄괄이는 테마에 shabby(찌질한 싸구려 버전)가 있으면 그걸 쓰고 콧물 방울을 단다. 없으면 hat 을 같이 쓴다(8비트 악당 분장처럼)
function drawHat(p, hx, hy, back) {
  const y = hy - (p.kind === 'jj' ? 2 : 0);
  if ((p.kind === 'jj' || p.kind === 'gg') && SK.deco?.shabby) { deco('shabby', p, hx, hy, p.kind === 'gg' ? y - 2 : y, back); drawSnot(p, hx, hy, back); return; } // 괄괄이는 원통 머리가 모자 뒤에 덮이니 2칸 위로
  deco('hat', p, hx, hy, y, back);
}
function drawSnot(p, hx, hy, back) { // 콧물 방울이 부풀었다 꺼졌다
  if (back || p.beat) return;
  const k = RM.matches ? 1 : Math.floor(now / 350) % 4, sz = [1, 2, 3, 2][k];
  if (p.kind === 'jj' || p.kind === 'gg') { // 얼굴이 반 칸 도트: 오른쪽 콧구멍(징징이 반 칸 11,12 / 괄괄이 11,15) 바로 아래에서 반 칸 크기로
    const H = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(hx) * S + x * S / 2, Math.round(hy) * S + y * S / 2, w * S / 2, h * S / 2); }, ny = p.kind === 'jj' ? 13 : 16;
    H(11, ny, 1, 1, '#bfe8ff'); g.globalAlpha = .75; H(11, ny, sz, sz, '#cfefff'); g.globalAlpha = 1; H(11, ny, 1, 1, '#ffffff');
  } else { R(hx + 5, hy + 6, 1, 1, '#bfe8ff'); g.globalAlpha = .75; R(hx + 6, hy + 6, sz, sz, '#cfefff'); g.globalAlpha = 1; R(hx + 6, hy + 6, 1, 1, '#ffffff'); }
}
function drawWall() {
  WINDOWS.forEach(drawWindow);
  for (const o of OFFICE.all()) OFFICE.call(o, 'drawWall'); // 벽에 붙은 오브젝트: 창문 앞, 문·테마 벽 장식 뒤
  // 문
  if (now < doorUntil) { R(76, 16, 16, 28, '#3b2a1e'); R(72, 16, 4, 28, '#b07a4c'); }
  else { R(76, 16, 16, 28, '#a87347'); R(78, 18, 12, 10, '#b98457'); R(78, 30, 12, 12, '#b98457'); R(89, 30, 1, 2, '#ffd36b'); }
  R(74, 14, 20, 2, '#8a6a48');
  // 경보등
  const on = now < alarmUntil && (RM.matches || Math.floor(now / 220) % 2);
  R(156, 3, 8, 2, '#555'); R(157, 0, 6, 3, on ? '#ff3b3b' : '#7a2a2a');
  if (on) { g.globalAlpha = .35; R(153, 0, 14, 6, '#ff5050'); g.globalAlpha = 1; }
  deco('wall', now / 1000); // 테마 벽 장식 (창·화이트보드보다 앞)
}
const OBJ = { kind: 'obj' }; // 물건에 스킨 모자를 씌울 때 쓰는 가짜 사람

function draw() {
  g = ctx;
  ctx.drawImage(bg, 0, 0);
  drawWall();
  const list = [];
  for (const o of OBJECTS.values()) if (o.draw) list.push([OFFICE.call(o, 'y') ?? 0, () => OFFICE.call(o, 'draw')]); // 확장 오브젝트 (objects/)
  people.forEach((p) => { if (!p.outside) list.push([p.y, () => drawPerson(p)]); }); // 산책 중인 직원은 위쪽 줄에 그린다 (drawWalk)
  robots.forEach((r) => list.push([r.y, () => drawRobot(r)]));
  if (brawl) list.push([brawl.y + 1, drawBrawl]);
  dung.forEach((f) => list.push([f.y - 1, () => drawDung(f)]));
  litter.forEach((f) => list.push([f.y - 1, () => drawLitter(f)]));
  if (pillar) list.push([pillar.y, drawPillar]);
  if (strike) { strike.soldiers.forEach((so) => list.push([so.y, () => drawSoldier(so)])); list.push([strike.apc.y, drawApc]); }
  if (pizza) list.push([pizza.y, drawPizza]);
  drawSkinFloor(list);
  list.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  drawWalk(); // 위쪽 줄 산책 (그리는 대상을 잠깐 바꿨다 되돌린다)
  if (smears.length) { // 튄 똥 얼룩 (징징괄괄): 가구 위에는 묻고 사람보다는 아래 (11-30 사용자). 얼룩을 따로 그린 뒤 사람 모양만 도려내 얹는다
    const sc = draw.smearCv ||= Object.assign(document.createElement('canvas'), { width: W * S, height: H * S }), sx = sc.getContext('2d');
    sx.clearRect(0, 0, sc.width, sc.height); g = sx; drawSmears();
    sx.globalCompositeOperation = 'destination-out'; people.forEach((p) => { if (!p.gone && !p.outside) drawPerson(p); }); sx.globalCompositeOperation = 'source-over';
    g = ctx; ctx.drawImage(sc, 0, 0);
  }
  drawLinks(); // 세션끼리 주고받기: 점선·봉투 (사람·가구 위)
  drawShells();
  drawHaDung(); // 징징이 개틀링 글자가 맞아 된 똥
  if (fusion) drawFusion(); // 징괄이 합체·합동 오의
  if (ougi) drawOugi(); // 미화이모 오의: 암전·칼·쇠사슬·경비 아저씨는 모든 것 위로
  drawGore();
  if (callIn) drawCallIn(); // 경비 아저씨 버튼 컷인
  if (strike) drawJet(); // 전투기와 폭탄은 모든 것 위로
  drawCans();
  drawPoofs();
  drawConfetti();
  const cam = fusion?.fin?.cam, zoomed = cam && cam.z > 1.01;
  if (zoomed) { // 합동 오의 확대: 그려 둔 화면에서 얼굴 둘레를 잘라 꽉 채워 다시 그린다 (도트는 뭉개지 않게)
    const w = W * S / cam.z, h = H * S / cam.z, sx = Math.max(0, Math.min(W * S - w, cam.x * S - w / 2)), sy = Math.max(0, Math.min(H * S - h, cam.y * S - h / 2));
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, sx, sy, w, h, 0, 0, W * S, H * S); ctx.imageSmoothingEnabled = sm;
  }
  // 조명과 경보
  if (light < 1) { g.globalAlpha = (1 - light) * .62; R(0, 0, W, H, '#0a0f2a'); g.globalAlpha = 1; for (const o of OFFICE.all()) OFFICE.call(o, 'drawDark', 1 - light); } // drawDark: 어둠 위에 그리는 오브젝트
  if (now < alarmUntil) { g.globalAlpha = RM.matches ? .12 : .1 + .1 * Math.sin(now / 70); R(0, 0, W, H, '#ff2030'); g.globalAlpha = 1; }
  if (placing) drawPlacing(); // 배치 모드: 테두리와 옮기는 중인 물건 (10-place.js)
  const shown = people.filter((p) => !p.outside && !jjHidden(p) && !p.fuseHide && p.phase !== 'blink' && p.phase !== 'sliced' && (p.kind !== 'chii' || (p.bubble && now < p.bubble.until))); // 패싸움 구름 속·사라지는 중은 이름표 없음. 놀러 온 셋은 말할 때만
  // 글자가 있는 것(이름표·말풍선·로봇 정보·미사일·안내판)은 위에 겹친 글자 캔버스에 화면 해상도로 그린다 (도트 확대·축소에 글자가 뭉개지지 않게)
  ovl.style.translate = cv.style.translate; // 화면 흔들림도 같이
  octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, ovl.width, ovl.height);
  onOverlay(() => {
    if (!zoomed) { // 확대 중에는 이름표·말풍선이 제자리와 어긋나서 안 그린다
      const away = people.filter((p) => p.outside && p.seat).map((p) => Object.assign(Object.create(p), { x: p.seat.x, y: p.seat.y, bubble: null })); // 산책 나간 직원: 이름표만 책상 자리에 (말풍선 없이)
      const items = [...shown, ...away, ...OFFICE.all().map((o) => o.talker).filter((t) => t?.bubble && now < t.bubble.until)].map(labelBox); placeLabels(items); items.forEach(drawLabelItem); // 오브젝트가 만든 사람(talker, 청소기 등)은 말할 때만 (이름표 없음)
      shown.forEach(drawLabelExtras); // 손든 "!"·별·z 는 이름표 위에 (주 캔버스에 그리면 글자 캔버스 이름표에 가린다)
      robots.forEach(drawRobotBubble);
      drawMissiles();
      drawHaText();
      drawLinkText();
    }
    if (ougi) drawOugiText();
    if (callIn) drawCallInText();
    if (fusion?.fin?.ready) drawFinText();
    if (!sessions.size) {
      const k = Math.min(TS, 2.3); // 안내판이 캔버스 폭을 넘지 않게
      g.save(); g.translate(W * S / 2, H * S / 2); g.scale(k, k);
      g.globalAlpha = .85; g.fillStyle = '#0d1020'; g.beginPath(); g.roundRect(-260, -30, 520, 60, 14); g.fill(); g.globalAlpha = 1;
      g.font = `700 22px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8e4f4'; g.fillText('불 꺼진 사무실… Claude Code를 켜면 출근합니다', 0, 0);
      g.restore();
    }
  });
}

// 유령은 objects/ghost/ 로 떼어 냄 (12-22)

function update(dt) {
  const target = sessions.size ? 1 : 0;
  light += Math.sign(target - light) * Math.min(Math.abs(target - light), dt * 1.5);
  for (const [k, a] of agents) // 일을 마친 서브에이전트는 보고하고 몇 초 뒤 퇴근해서 책상을 비운다
    if (!a.busy && !a.task && !a.leaving && !a.path.length && now - a.lastAct > AGENT_OFF) { agents.delete(k); a.say('먼저 들어가볼게요~'); a.leave(); }
  people.forEach((p) => p.update(dt));
  people = people.filter((p) => !p.gone);
  canTick(); hallTick();
  for (const o of OBJECTS.values()) OFFICE.call(o, 'update', dt); // 확장 오브젝트 (objects/)
  updateRobots(dt);
  if (now > nextHang) { nextHang = now + 25000 + Math.random() * 35000; hangOut(); }
  walkTick(dt);
  brawlTick(); missileTick(); ougiTick(dt); fusionTick(); shellTick();
  const fzOn = fusion?.stage === 'rampage';
  if (jjNow() || fzOn) for (const v of victims()) // 징징이(징괄이)가 있는 동안 직원 전원이 번갈아 불만 (생각 말풍선 + 땀). 일하며 하는 말은 가리지 않는다
    if (now > (v.nextGripe || 0)) {
      v.nextGripe = now + 3000 + Math.random() * 4000;
      if (!(v.bubble && now < v.bubble.until)) { v.think(rnd(fzOn ? LINES.staff.fzThink : LINES.staff.think), 2600); v.feel('sweat', 2800); }
    }
  // 탭 제목으로도 알림: 다른 탭을 보고 있어도 손 든 세션·완료된 세션 수가 보인다
  const ss = [...sessions.values()], hands = ss.filter((p) => p.hand).length, dones = ss.filter((p) => p.done && !p.hand).length;
  const title = hands ? `✋${hands} 기다리는 중 · Claude Office` : dones ? `✔${dones} 완료 · Claude Office` : 'Claude Office';
  if (document.title !== title) document.title = title;
}

