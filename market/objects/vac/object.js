// 로봇 청소기 오브젝트 (12-22 본체 office/03-visitors.js 에서 떼어 냄). 이 폴더를 지우면 청소기·충전대가 다 사라진다.
// 서버실 왼쪽 아래 충전대에서 쉬다가 바닥 쓰레기(litter)를 오래된 것부터 치운다(징징이 똥은 미화이모 몫). 가끔 사무실 전체를 정기 청소한다.
// 미화이모가 오면 하던 청소를 멈추고 충전대로 돌아간다. 사람에 부딪히면 멈칫.
// 누르면 충전 중/청소 중과 치운 쓰레기 수를 말한다.
// 본체에서 쓰는 것: R g RM now rnd people sessions litter poofs nearAisle Person LINES A_TOP floorGrid cellOf
// 다른 오브젝트와는 능력으로: 나는 rideable(올라탈 수 있음)을 밝힌다
'use strict';
{
const dock = OFFICE.add({ id: 'vac-dock', place: { name: '청소기 충전대', x: 253, y: 169, w: 11, h: 4 }, y: () => dock.at.y + 1, draw: drawDock });
const home = () => ({ x: dock.at.x + 5, y: dock.at.y + 3, aisle: A_TOP }); // 충전대 바로 앞, 쉬는 자리
const vac = new Person('vac', '🤖 로청', 'vac', home()); // 본체 사람(Person)으로 걷고 말한다. 할 일은 아래 watch·step 이 정한다
vac.pass = 'vac-dock'; // 길을 찾을 때 내 충전대는 통과한다
let me = null; // 아래에서 OFFICE.add 한 청소기
const bumped = new Set(); // 이미 한 번 부딪힌 사람들: 벗어날 때까지 그대로 지나간다
vac.speed = 24; vac.phase = 'dock'; vac.count = 0; vac.nextRun = 0; vac.nextPatrol = 0;
vac.cornerTurn = true; vac.labelUp = 6; // 꺾이는 곳에서 제자리 회전, 납작해서 말풍선을 낮게
// 정기 청소로 들를 곳: 사무실과 서버실을 한 바닥으로 보고 아래에서 위로 가로 왕복 (12-22 사용자: 유리벽이 없으니 뚫고 다닌다). 사이 길은 본체가 찾고, 물건이 놓인 곳은 건너뛴다. 끝나면 충전대로(null)
const PATROL = [[310, 172], [12, 172], [12, 158], [310, 158], [310, 150], [36, 150], [36, 123], [90, 123], [90, 96], [310, 96], [310, 123], [250, 123], [250, 76], [310, 76], [310, 56], [8, 56], [8, 76], [90, 76]];
const nextStop = () => { while (vac.stops.length) { vac.goTo(vac.stops[0] || home()); if (vac.path.length) return true; vac.stops.shift(); } return false; }; // 갈 곳이 남았으면 true
vac.watch = (p) => { // 달리는 중에 매 프레임: 지나가는 길의 쓰레기는 멈춰서 치우고, 사람에 부딪히면 멈칫
  if (!p.path.length || now < p.turnUntil) return;
  if (['patrol', 'go'].includes(p.phase) && people.some((q) => q.kind === 'cleaner')) { p.path = []; p.saved = null; return; } // 미화이모가 오면 그 자리에서 멈추고 도크로 (step)
  if (p.phase === 'patrol') {
    const hit = litter.find((f) => Math.abs(f.x - p.x) < 5 && Math.abs(f.y - p.y) < 4);
    if (hit) { p.saved = true; p.path = []; p.target = hit; p.phase = 'spin'; p.waitUntil = now + 1600; return; }
  }
  const near = (q, w, h) => !q.gone && !q.outside && Math.abs(q.x - p.x) < w && Math.abs(q.y - p.y) < h;
  for (const q of bumped) if (!near(q, 12, 6)) bumped.delete(q); // 부딪히고 2칸 물러난 것은 벗어난 것이 아니다. 바로 잊으면 가만히 선 사람 앞에서 영영 되풀이한다 (12-22 사용자)
  const who = people.find((q) => near(q, 7, 3) && !bumped.has(q));
  if (who) { bumped.add(who); p.turnUntil = now + 700; p.x += p.dir === 'left' ? 2 : p.dir === 'right' ? -2 : 0; if (Math.random() < .4 && who.kind !== 'jj' && who.kind !== 'gg') who.quip(rnd(who.kind === 'guard' ? ['Watch it, little robot.', 'Move along.', 'Excuse me.'] : OFFICE.get(me.rideable.rider?.id)?.riderLines || ['어이쿠', '발 밟겠다~', '얘 또 왔네']), 1400); } // 누가 타고 있으면 탄 쪽이 정한 대사 (고양이: 고양이 태우고 다니네)
};
vac.step = (p) => { // 걷는 중이 아닐 때만 불린다
  const cleaner = people.find((q) => q.kind === 'cleaner');
  if (p.phase === 'spin') { // 빙글 돌며 빨아들이는 중
    if (now < p.waitUntil) return;
    const t = p.target; // 한 자리에 쌓인 것은 한 번에 다 빨아들인다 (하나만 치우고 지나가면 더미가 남는다)
    for (let i = litter.length - 1; i >= 0; i--) { // 쓰레기만. 징징이 똥은 미화이모 몫 (청소기가 치우면 미화이모가 올 일이 없다)
      const f = litter[i];
      if (f === t || (Math.abs(f.x - t.x) < 9 && Math.abs(f.y - t.y) < 6)) { litter.splice(i, 1); p.count++; poofs.push({ x: f.x, y: f.y - 2, born: now }); }
    }
    if (p.saved) { p.saved = null; p.phase = 'patrol'; if (nextStop()) return; } // 정기 청소로 돌아간다 (들르던 곳부터)
    p.phase = 'next';
  }
  if (cleaner && !['dock', 'home'].includes(p.phase)) { p.saved = null; p.phase = 'home'; p.goTo(home()); cleaner.say(rnd(LINES.cleaner.robot), 2200); return; }
  if (p.phase === 'patrol') {
    p.stops.shift(); if (nextStop()) return;
    p.say('청소를 마쳤습니다. 충전대로 돌아갑니다', 2400); p.phase = 'home'; p.nextPatrol = now + 100000 + Math.random() * 60000; return;
  }
  if (p.phase === 'home') { p.goTo(home()); if (p.path.length) return; /* 닿는 순간 충전대가 옮겨졌으면 다시 간다 */ p.phase = 'dock'; p.nextRun = now + 20000; return; }
  if (p.phase === 'dock') {
    if (cleaner || now < p.nextRun) return;
    if (!p.nextPatrol) p.nextPatrol = now + 15000; // 처음 켜고 15초 뒤 첫 청소
    if (now >= p.nextPatrol && sessions.size) {
      p.phase = 'patrol'; p.stops = [...PATROL.filter(([x, y]) => !floorGrid(p.pass)[cellOf(x, y)]).map(([x, y]) => ({ x, y })), null];
      nextStop(); p.say('청소를 시작합니다', 2000); return;
    }
    p.phase = 'next';
  }
  if (p.phase === 'next') {
    p.target = [...litter].sort((a, b) => a.born - b.born)[0];
    if (!p.target) { p.phase = 'home'; return p.goTo(home()); }
    p.phase = 'go'; p.goTo({ x: p.target.x + 4, y: p.target.y, aisle: p.target.aisle ?? nearAisle(p.target.y, p.target.x) });
    return;
  }
  if (p.phase === 'go') { p.phase = 'spin'; p.waitUntil = now + 1600; }
};
function drawDock() { // 흰 충전 거치대 (청소기 뒤에 세워진 상자)
  const x = dock.at.x + 5, y = dock.at.y;
  R(x - 5, y - 9, 11, 9, '#cfd4db'); R(x - 4, y - 9, 9, 8, '#f3f4f6'); R(x - 4, y - 9, 9, 1, '#ffffff');
  R(x - 2, y - 7, 5, 1, '#9aa1ad'); R(x, y - 5, 1, 1, vac.phase === 'dock' ? '#5fff8f' : '#9aa1ad'); // 로고 줄, 충전 불
}
function drawVac() { // 로보락 같은 흰 납작 원판 + 작은 라이다 혹
  const p = vac, still = RM.matches, moving = p.path.length > 0 && !(now < p.turnUntil), turning = now < p.turnUntil, spin = p.phase === 'spin';
  const sweep = spin && !still ? Math.round(Math.sin(now / 160) * 2) : 0; // 청소할 때 좌우로 쓸기
  const x = Math.round(p.x) + sweep, y = Math.round(p.y), back = p.dir === 'left' ? 1 : -1; // back: 뒤쪽 방향
  if (moving && !still) for (let i = 1; i <= 3; i++) { g.globalAlpha = .35 - i * .09; R(x + back * (6 + i * 3), y - 1, 2, 1, '#e8eaee'); } // 지나간 자리 물기 자국
  g.globalAlpha = .25; R(x - 6, y, 13, 1, '#000'); g.globalAlpha = 1;
  R(x - 6, y - 1, 13, 1, '#b4bbc6'); R(x - 6, y - 2, 13, 1, '#eef0f3'); R(x - 5, y - 3, 11, 1, '#fafbfc'); // 납작한 원판: 옆면 + 윗면
  const rim = spin || turning ? Math.floor(now / 90) % 8 : -1; // 제자리에서 돌 때 윗면 반짝이가 원을 따라 돈다
  if (rim >= 0 && !still) { const rx = [-4, -2, 0, 2, 4, 2, 0, -2][rim], ry = rim < 5 && rim > 0 ? -3 : -2; R(x + rx, y + ry, 1, 1, '#d5dbe3'); }
  R(x - 1, y - 4, 3, 1, '#dfe3e8'); R(x - 1 + (still ? 1 : Math.floor(now / (moving ? 120 : 260)) % 3), y - 4, 1, 1, '#6b7280'); // 라이다 혹: 센서 점이 돈다
  R(x + 4, y - 3, 1, 1, p.phase === 'dock' ? (Math.floor(now / 600) % 2 ? '#5fff8f' : '#cfd4db') : '#5fb8ff'); // 충전 중 초록 깜빡, 일할 때 파랑
  if ((moving || spin) && !still) { // 앞쪽 옆솔이 돈다 (청소할 때는 양쪽에 먼지가 튐)
    const k = Math.floor(now / 80) % 2, fx = x - back * 6;
    R(fx - k, y - 1 + k, 1, 1, '#9aa1ad'); R(fx + k, y - k, 1, 1, '#9aa1ad');
    if (spin) { const j = Math.floor(now / 110) % 4; R(x - 7 + (j % 2) * 14, y - 2 - (j >> 1), 1, 1, '#bfe6ff'); }
  }
}

// ───── 등록 ─────
me = OFFICE.add({
  id: 'vac', name: '로봇 청소기', icon: '🤖', desc: '바닥 쓰레기를 오래된 것부터 치우고, 가끔 사무실을 한 바퀴 돕니다. 누르면 치운 쓰레기 수를 말합니다.',
  y: () => vac.y,
  update(dt) { vac.update(dt); },
  draw: drawVac,
  talker: vac, // 말풍선은 본체가 그려 준다 (말할 때만, 이름표 없음)
  under: true, // 누르기: 사람보다 나중에 본다 (발밑을 지나갈 때 직원이 눌려야 한다)
  hit: (x, y) => x >= vac.x - 7 && x < vac.x + 7 && y >= vac.y - 6 && y < vac.y + 2,
  click: () => vac.say(`${vac.phase === 'dock' ? '충전 중 🔋' : '청소 중 🧹'} · 치운 쓰레기 ${vac.count}개`, 2600),
  rideable: { // 올라탈 수 있음 (고양이 같은 오브젝트가 OFFICE.find('rideable') 로 찾아 탄다. 누가 타는지는 모른다)
    get x() { return vac.x; }, get y() { return vac.y; }, get dir() { return vac.dir; },
    get docked() { return vac.phase === 'dock'; }, get moving() { return vac.phase === 'patrol'; },
    rider: null, // 타고 있는 오브젝트 (타는 쪽이 넣고 뺀다)
    start() { vac.nextRun = Math.min(vac.nextRun, now + 5000); vac.nextPatrol = Math.min(vac.nextPatrol || Infinity, now + 5000); }, // 태우고 곧 청소 나가기
  },
});
OFFICE.on('moved', ({ id, dx, dy }) => { if (id === 'vac-dock' && vac.phase === 'dock') { vac.x += dx; vac.y += dy; } }, 'vac'); // 충전 중이면 충전대와 같이 옮겨진다
OFFICE.on('floorChanged', () => { if (vac.path.length) vac.goTo(vac.phase === 'home' || (vac.phase === 'patrol' && !vac.stops[0]) ? home() : vac.path.goal); }, 'vac'); // 가던 길을 다시 찾는다
}
