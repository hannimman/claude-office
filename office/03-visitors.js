// Claude Office 화면 3/8: 방문객과 소동: 징징이 · 놀러 오는 셋 · 미화이모 · 경비 · 징징괄괄 · 폭격 · 배달 · 쓰레기 · 창밖 복도 · 괄괄이
// 일반 스크립트(모듈 아님)라 전역을 함께 쓴다. index.html 에 적힌 순서대로 실행되니 순서를 바꾸지 말 것

// ───────── 징징이 (무작위 방문객) ─────────
// 10~20분마다(기본, 간편설정에서 바꿈) 들어와 2~4분 동안 앉지 않고 돌아다니며 "으하하" 웃기만 한다. 직원은 생각 말풍선으로 괴로워한다.
// 누르면 직원들이 몰려가 만화식으로 두들겨 패고, 묵사발이 된 징징이는 사과하고 깜빡이다 펑 사라진다.
const CHATTY = new URLSearchParams(location.search).has('chatty'); // ?demo&chatty : 금방 오고 자주 온다 (확인용)
// 방문객 설정 (? 도움말 창 맨 아래). 마지막 고른 값은 기억한다(localStorage). 기본값 = 원래 동작
const VOPT = { freq: 'often', ougi: true, guard: true, fusion: true, walk: 'often', walkdone: true }; // walk·walkdone: 직원 산책 (05). 오브젝트 옵션은 여기 없고 settings.json 에 있다 (01 OFFICE.setOpt, 09 설정 창)
try { Object.assign(VOPT, JSON.parse(localStorage.getItem('office.visit'))); } catch {}
const VFREQ = { rare: [30, 30], often: [10, 10], busy: [5, 5] }; // [최소 분, 더하는 폭]. 12-02 사용자 "전부 덜 나오게, 빈번을 5~10분 기준으로"
const JJ_GAP = () => { if (CHATTY) return 40000 + Math.random() * 20000; const [a, b] = VFREQ[VOPT.freq] || VFREQ.often; return (a + Math.random() * b) * 60000; };
// 다음 방문 시각은 벽시계(Date.now)로 저장해 두고 새로고침해도 이어서 잰다 (12-02 사용자: 고칠 때마다 새로고침해서 매번 처음부터 다시 쟀다). 저장은 방문 타이머가 15초마다 + 창을 닫을 때
const JJ_SAVED = (() => { try { return +localStorage.getItem('office.nextVisit') || 0; } catch { return 0; } })();
let nextJJ = now + (CHATTY ? 4000 : JJ_SAVED > Date.now() ? Math.min(JJ_SAVED - Date.now(), 3600e3) : JJ_GAP()), brawl = null; // 지났으면(앱을 오래 꺼 둠) 새로 뽑는다. 1시간 상한은 시계가 틀어졌을 때 대비
const saveNextJJ = () => { if (!CHATTY) try { localStorage.setItem('office.nextVisit', String(Math.round(Date.now() + nextJJ - performance.now()))); } catch {} };
addEventListener('pagehide', saveNextJJ);
const poofs = []; // 사라질 때 펑 { x, y, born }
function dropDung(p) { // 근처(12px)에 이미 똥이 있으면 또 싸지 않는다
  const f = p.dropAt; p.dropAt = null;
  if (!f || dung.some((o) => Math.hypot(o.x - f.x, o.y - f.y) < 12)) return;
  dung.push({ ...f, born: now }); if (dung.length > 12) dung.shift();
  if (p.whacked && !ougi && VOPT.ougi) { /* 미화이모에게 맞고도 그 앞에서 또 싸면: 오의 (설정에서 끄면 그냥 닦기만) */
    const cl = people.find((q) => q.kind === 'cleaner' && !q.leaving && ['next', 'walk', 'scrub'].includes(q.phase));
    if (cl) ougiStart(cl, p);
  }
}
const dung = []; // 징징이똥 { x, y, aisle, born } - 최근 12개까지 남는다. 징징이를 잡아도 안 없어지고 미화이모만 치운다
function drawDung(f) { // 똬리 튼 똥 + 피어오르는 냄새
  const x = Math.round(f.x), y = Math.round(f.y) + 1;
  if (f.blood) { const n = f.blood * 4; g.globalAlpha = .85; R(x - n, y - 1, n * 2, 2, '#9a0f1c'); R(x - n + 2, y - 2, n * 2 - 4, 1, '#c8102e'); R(x + n, y, 2, 1, '#9a0f1c'); R(x - n - 3, y - 2, 1, 1, '#c8102e'); R(x + n + 2, y - 3, 1, 1, '#c8102e'); g.globalAlpha = 1; return; } // 오의 피 자국 (미화이모가 닦는다)
  R(x - 3, y - 1, 6, 1, '#6b4423'); R(x - 2, y - 2, 4, 1, '#7a4f2a'); R(x - 1, y - 3, 2, 1, '#8a5a32'); R(x, y - 4, 1, 1, '#8a5a32'); R(x - 1, y - 2, 1, 1, '#a8784a');
  if (RM.matches) return;
  for (let i = 0; i < 2; i++) {
    const k = (now / 900 + i * .5 + (x % 7) / 7) % 1;
    g.globalAlpha = (1 - k) * .8; R(x - 2 + i * 3 + (Math.floor(k * 4) % 2), y - 6 - k * 5, 1, 2, '#8fbf5a'); g.globalAlpha = 1;
  }
}
// 방문객(징징이·괄괄이)이 서는 곳: 물건에 안 가리는 빈 바닥만. 왼쪽 가운데(캐비닛 아래, 정수기 위)와 책상 아래 띠
// 21곳: 벽 아래 띠, 왼쪽 빈 바닥, 책상 두 줄 사이 통로, 아래 복도 둘레, 서버실 안. 모두 물건에 안 가리는 걸 화면에서 확인함. 같은 자리에 똥이 겹치지 않게 ±3칸 흔든다
const JJ_SPOTS = [[24, 74, A_MID], [48, 90, A_MID], [18, 102, A_MID], [70, 80, A_MID], [76, 100, A_MID],
  [130, 50, A_TOP], [175, 50, A_TOP], [215, 50, A_TOP],
  [120, 96, A_MID], [150, 96, A_MID], [178, 96, A_MID], [206, 96, A_MID],
  [110, 151, A_BOT], [176, 151, A_BOT], [234, 151, A_BOT], [40, 166, A_BOT], [75, 160, A_BOT], [175, 170, A_BOT],
  [266, 100, A_TOP], [262, 132, A_TOP], [272, 162, A_TOP]] // 서버실 안: 위 복도로 들어가서 내려간다
  .map(([x, y, aisle]) => () => ({ x: x + Math.round(Math.random() * 6 - 3), y, aisle }));
const jjNow = () => people.find((p) => p.kind === 'jj' && ['roam', 'go', 'chat'].includes(p.phase)) || null; // 처치되기 전 징징이
function laugh() { // 웃음만 하되 길이를 매번 다르게
  const r = Math.random(), h = (n) => '하'.repeat(n);
  if (r < .12) return '으하하?';
  if (r < .27) return `으하하… 으${h(4)}`;
  if (r < .42) return `으${h(9 + Math.floor(Math.random() * 4))}`;
  return `으${h(3 + Math.floor(Math.random() * 4))}${rnd(['', '!', '~', '!!'])}`;
}
// 징징이 개틀링 (12-07 사용자): 처음 들어올 때만 큰 말풍선으로 한 번 웃는다. 그 뒤로는 웃을 때마다 얼굴이 눈 아래에서 위아래로 갈라져 윗머리가 올라가고(속은 기계),
// 입에서 개틀링 총열이 나와 '우' 한 발 뒤 '하'를 한 글자씩 연발로 쏜다. 글자가 직원에게 맞으면 그 자리에서 똥이 됐다가 사라진다 (바닥 똥은 지금처럼 따로 싼다)
const GAT_OPEN = 300, GAT_GAP = 85, GAT_CLOSE = 260; // 갈라지고 총열 나오기 / 한 발 간격 / 총열 넣고 닫기 (ms)
const haShots = [], haDung = []; // 날아가는 글자 { x, y, tx, ty, v, born, dur, ch }, 맞은 자리 잠깐 똥 { x, y, born }
function jjLaugh(p, ms) { // 웃음 한 번. 끝나는 시각을 돌려준다
  if (p.kind !== 'jj' || !p.laughed) { p.laughed = true; p.say(laugh(), p.kind === 'jj' ? 2400 : ms); if (p.kind === 'jj') p.bubble.big = true; return now + ms; }
  const vs = victims().filter((q) => Math.hypot(q.x - p.x, q.y - p.y) < 180);
  const v = vs.length ? rnd(vs) : null; // 연사마다 아무 직원이나 골라 그쪽으로 (놀리는 직원에게만 계속 쏘지 않게, 12-07 사용자)
  const side = v ? (v.x < p.x ? -1 : 1) : (p.dir === 'left' ? -1 : 1);
  const n = 6 + Math.floor(Math.random() * 6); // '우' + '하' 5~10발
  p.gat = { t0: now, n, fired: 0, v, vs: vs.filter((q) => (q.x < p.x ? -1 : 1) === side), side }; // vs: 총구 쪽 직원들. 한 발마다 그중 아무나 (12-07 사용자 "한 직원에게만 쏜다")
  return now + GAT_OPEN + n * GAT_GAP + GAT_CLOSE;
}
function gatTick() {
  for (const p of people) {
    const G = p.gat; if (!G) continue;
    const t = now - G.t0;
    if (p.gone || !['roam', 'go', 'chat', 'out'].includes(p.phase) || t > GAT_OPEN + G.n * GAT_GAP + GAT_CLOSE) { p.gat = null; continue; }
    while (G.fired < G.n && t >= GAT_OPEN + G.fired * GAT_GAP) {
      const alive = G.vs.filter((q) => !q.gone), sx = p.x + G.side * 9, sy = p.y - 8, v = alive.length ? rnd(alive) : null;
      const tx = v ? v.x + (Math.random() * 4 - 2) : sx + G.side * 70, ty = v ? v.y - 10 + (Math.random() * 4 - 2) : sy + (Math.random() * 6 - 3);
      haShots.push({ x: sx, y: sy, tx, ty, v, born: now, dur: 120 + Math.hypot(tx - sx, ty - sy) * 3.5, ch: G.fired ? '하' : '우' });
      G.fired++; G.flash = now;
    }
  }
  for (let i = haShots.length - 1; i >= 0; i--) {
    const m = haShots[i]; if (now - m.born < m.dur) continue;
    haShots.splice(i, 1);
    if (!m.v || m.v.gone) continue; // 빗나간 글자는 그냥 사라진다
    haDung.push({ x: m.tx, y: m.ty, born: now });
    m.v.feel('sweat', 1800); if (!m.v.bubble && Math.random() < .15) m.v.think(rnd(LINES.staff.think), 1800);
  }
  for (let i = haDung.length - 1; i >= 0; i--) if (now - haDung[i].born > 900) haDung.splice(i, 1);
}
function drawGatHead(p, x, y) { // 갈라진 틈(기계 속)과 입에서 나온 개틀링. drawPerson 이 윗머리를 올려 그린 뒤 부른다. (x, y) = 사람 그림 왼쪽 위
  const G = p.gat, t = now - G.t0, end = GAT_OPEN + G.n * GAT_GAP, lift = gatLift(p);
  const hx = x, cut = y + 6.5, ox = hx * S, H = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(ox + a * S / 2, (cut - lift) * S + b * S / 2, w * S / 2, h * S / 2); }; // 틈 위쪽 기준 반 칸
  if (lift > 0) { // 불쾌한 골짜기 (12-07 사용자): 살이 찢긴 단면 + 기계 속에 사람 이빨 한 줄과 진짜 같은 눈알 하나 (직원을 본다)
    const L2 = lift * 2, SK = p.look.skin, FL = '#c4566a';
    H(2, 0, 16, L2, '#262a33'); // 기계 속
    for (let i = 2; i < 18; i++) { H(i, 0, 1, 1 + ((i * 7) % 3 === 0 ? 1 : 0), FL); H(i, L2 - 1 - ((i * 5) % 3 === 0 ? 1 : 0), 1, 1 + ((i * 5) % 3 === 0 ? 1 : 0), FL); } // 들쭉날쭉한 분홍 살점 (위 단면·아래 단면)
    H(1, 0, 1, 2, SK); H(18, 0, 1, 2, SK); H(1, L2 - 2, 1, 2, SK); H(18, L2 - 2, 1, 2, SK); // 양 끝에 남은 피부
    if (L2 >= 4) { H(3, 1, 1, L2 - 2, '#9aa3b0'); H(16, 1, 1, L2 - 2, '#9aa3b0'); } // 피스톤
    if (L2 >= 6) { // 이빨 한 줄 (아래 단면 위) + 가운데 눈알
      for (let i = 5; i < 15; i += 2) H(i, L2 - 3, 1, 2, '#f4efe2');
      const ey = Math.max(1, Math.floor(L2 / 2) - 2), look = G.v ? Math.sign(G.v.x - p.x) : 0;
      H(8, ey, 4, 3, '#f4efe2'); H(8, ey, 4, 1, '#d8c8c0'); H(9 + Math.max(0, look), ey + 1, 2, 2, '#2a2025'); H(9 + Math.max(0, look), ey + 1, 1, 1, '#ffffff'); // 흰자 + 눈동자(쏘는 쪽을 본다)
      H(7, ey + 1, 1, 1, '#c4566a'); H(12, ey + 1, 1, 1, '#c4566a'); // 핏줄
    }
    if (L2 >= 5 && Math.floor(now / 160) % 5 === 0) H(5 + Math.floor(now / 160) % 9, 2, 1, 1, '#ffd23f'); // 가끔 튀는 불똥
  }
  // 개틀링: 입(틈 아래 1.5칸)에서 옆으로 나온다
  const ext = t < GAT_OPEN ? Math.max(0, (t - 180) / 120) : t < end ? 1 : Math.max(0, 1 - (t - end) / 140), len = Math.round(ext * 16); // 반 칸 단위 길이
  if (!len) return;
  const mx = hx * S + 5 * S, my = (cut + 1.2) * S, sd = G.side, B = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(sd > 0 ? mx + a * S / 2 : mx - (a + w) * S / 2, my + b * S / 2, w * S / 2, h * S / 2); };
  B(-2, -2, 5, 4, '#454c58'); B(-2, -2, 5, 1, '#8a93a3'); // 입에 문 몸통
  const spin = Math.floor(now / 40) % 3;
  for (let k = 0; k < 3; k++) B(3, -1.5 + k * 1.2, len, 1, (k + spin) % 3 === 0 ? '#d6dbe3' : '#6b7380'); // 도는 총열 세 줄
  B(3 + len - 1, -2, 1, 4, '#2b2f37'); // 총구 테
  if (G.flash && now - G.flash < 45 && !RM.matches) { B(3 + len, -3, 3, 6, '#ffd23f'); B(3 + len + 3, -1.5, 2, 3, '#ff9a1f'); } // 불꽃
}
function gatLift(p) { // 윗머리가 올라간 높이(칸)
  const G = p.gat; if (!G) return 0;
  const t = now - G.t0, end = GAT_OPEN + G.n * GAT_GAP;
  if (t < 180) return [0, 1, 1, 1, 2, 3, 3, 3, 4][Math.floor(t / 20)] ?? 4; // 덜컥덜컥 끊기며 올라간다 (불쾌하게)
  return t < end + 140 ? 4 : [4, 4, 3, 3, 3, 1, 1, 0][Math.floor((t - end - 140) / 15)] ?? 0;
}
function drawHaDung() { // 맞은 글자가 된 똥: 튀어 오르며 커졌다가 흐려지며 사라진다
  for (const d of haDung) {
    const k = (now - d.born) / 900; g.globalAlpha = k < .6 ? 1 : (1 - k) / .4;
    const x = Math.round(d.x), y = Math.round(d.y - Math.sin(Math.min(1, k * 2) * Math.PI) * 3);
    R(x - 2, y, 5, 1, '#6b4423'); R(x - 1, y - 1, 3, 1, '#7a4f2a'); R(x, y - 2, 1, 1, '#8a5a32'); R(x - 1, y - 1, 1, 1, '#a8784a');
    g.globalAlpha = 1;
  }
}
// 징징이 발차기 (12-07 사용자): 미화이모가 오기 전에는 20~40초마다(?chatty 6~10초) 징징이와 가장 가까운 쉬는 직원 하나가 쫓아가 발로 찬다.
// 징징이는 기다려 주지 않고 하던 대로 돌아다니고, 8초 안에 못 잡으면 포기. 차이면 징징괄괄 피날레처럼 벽마다 튕기며 날아가 쓰러졌다가
// 일어나서 다시 돌아다닌다 (쫓아내는 건 패싸움·미화이모뿐)
let nextKick = 0;
const kickGap = () => (CHATTY ? 6000 + Math.random() * 4000 : 20000 + Math.random() * 20000);
function kickTick() {
  for (const q of people) if (q.kick && q.phase !== 'kicked') { q.kick = null; q.lieA = 0; } // 날아가다 패싸움 등에 붙잡힘
  const jj = people.find((q) => q.kind === 'jj' && !q.gone && ['roam', 'go', 'chat', 'kicked'].includes(q.phase));
  if (jj?.phase === 'kicked') return kickFly(jj);
  const k = victims().find((v) => v.task?.type === 'kick');
  const calm = jj && !fusion && !ougi && !brawl && !people.some((q) => q.kind === 'cleaner' && !q.gone);
  if (k) { // 쫓는 중: 걷는 도중엔 길을 안 바꾸고(복도를 벗어나지 않게), 도착할 때마다 징징이가 옮겨 간 곳으로 다시
    if (!calm || k.busy || k.hand) { k.task.until = 0; return; }
    if (Math.hypot(k.x - jj.x, k.y - jj.y) < 10) return kickHit(k, jj);
    if (!k.path.length) k.goTo({ x: jj.x + (k.x < jj.x ? -7 : 7), y: jj.y, aisle: jj.aisle ?? nearAisle(jj.y, jj.x) });
    return;
  }
  if (!calm) { nextKick = 0; return; }
  if (!nextKick) nextKick = now + kickGap();
  if (now < nextKick) return;
  nextKick = now + kickGap();
  const v = victims().filter((p) => !p.busy && !p.hand && !p.task && !p.leaving && !p.path.length)
    .sort((a, b) => Math.hypot(a.x - jj.x, a.y - jj.y) - Math.hypot(b.x - jj.x, b.y - jj.y))[0];
  if (!v) return;
  v.task = { type: 'kick', target: { x: -1, y: -1 }, until: now + 8000, bye: rnd(LINES.staff.kickMiss) }; // 자리에 없는 target: 서 있을 땐 그냥 선 자세
  v.speed = SPEED * 1.35; v.feel('angry', 8000); v.quip(rnd(LINES.staff.kickGo), 1600);
}
function kickHit(k, jj) {
  k.path = []; k.kickSide = jj.x < k.x ? -1 : 1; k.kickUntil = now + 450; k.dir = k.kickSide < 0 ? 'left' : 'right';
  k.say(rnd(LINES.staff.kickHit), 1400); k.task.until = now + 700; k.task.bye = null;
  jj.gat = null; jj.path = []; jj.phase = 'kicked'; jj.feel('shock', 3000);
  const an = (k.kickSide > 0 ? 0 : Math.PI) + (Math.random() - .5) * 1.4, v = 260 + Math.random() * 100; // 찬 쪽으로, 세게 (px/초)
  jj.kick = { x: jj.x, y: jj.y, vx: Math.cos(an) * v, vy: Math.sin(an) * v * .7, v0: v, last: now, born: now, hop: 0, rot: 0, spin: k.kickSide, lie: k.kickSide * (.8 + Math.random() * .7) };
  shakeUntil = Math.max(shakeUntil, now + 200); poofs.push({ x: jj.x, y: jj.y - 8, born: now });
}
function kickFly(q) { // 날아감 → 쿵 → 1.2초 누움 → 0.3초에 걸쳐 일어나 다시 돌아다님
  const d = q.kick;
  if (!d.landed) {
    if (bounceStep(d, q) < 18 || now - d.born > 6000) { d.landed = now; d.rot = 0; q.x = d.x; q.y = d.y; q.aisle = nearAisle(q.y, q.x); shakeUntil = Math.max(shakeUntil, now + 150); poofs.push({ x: q.x, y: q.y - 2, born: now }); }
    return;
  }
  const up = (now - d.landed - 1200) / 300;
  if (up < 1) { q.lieA = (d.lie + d.rot) * Math.min(1, 1 - up); return; }
  q.lieA = 0; q.kick = null; q.phase = 'roam'; q.waitUntil = 0;
}
function bounceStep(d, q) { // 사무실(서버실 포함) 벽마다 튕기며 날아가기 한 걸음, 점점 느려짐. 지금 속력(px/초)을 돌려준다 (징징괄괄 피날레·발차기 공통)
  const dt = Math.min(.05, (now - d.last) / 1000), k = Math.exp(-.9 * dt); d.last = now;
  d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= k; d.vy *= k;
  const wall = (lo, hi, p, v) => (p < lo ? [lo, -v] : p > hi ? [hi, -v] : null); // 벽에 닿으면 반대로
  const hx = wall(10, 310, d.x, d.vx), hy = wall(58, 174, d.y, d.vy);
  if (hx) [d.x, d.vx] = hx; if (hy) [d.y, d.vy] = hy;
  if (hx || hy) { shakeUntil = Math.max(shakeUntil, now + 120); poofs.push({ x: d.x, y: d.y - 4, born: now }); spray(d.x, d.y - 6, 8, 30, 50, d.y, ['#6b4423', '#8a5a32', '#0e0e16']); d.spin = -d.spin; } // 쾅: 먼지·똥 튀고 도는 방향이 바뀐다
  const sp = Math.hypot(d.vx, d.vy); d.hop += sp * dt / 9; d.rot += d.spin * sp * dt / 12;
  q.x = d.x; q.y = d.y - Math.abs(Math.sin(d.hop)) * 10 * Math.min(1, sp / d.v0 * 1.5); q.lieA = d.lie + d.rot; // 통통 튀며 빙글빙글
  return sp;
}
function drawHaText() { // 날아가는 '우'·'하' (글자 캔버스): 징징이 말풍선처럼 궁서체 빨간 글씨, 흰 테두리
  g.font = `900 30px "궁서", Gungsuh, GungsuhChe, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const m of haShots) {
    const k = Math.min(1, (now - m.born) / m.dur), cx = (m.x + (m.tx - m.x) * k) * S, cy = (m.y + (m.ty - m.y) * k) * S;
    if (!m.v) g.globalAlpha = 1 - k * k; // 빗나간 글자는 흐려지며
    g.lineWidth = 6; g.strokeStyle = '#fff'; g.strokeText(m.ch, cx, cy); g.fillStyle = '#d0141e'; g.fillText(m.ch, cx, cy);
    g.globalAlpha = 1;
  }
}
const victims = () => people.filter((p) => !p.gone && !p.leaving && !p.outside && (p.kind === 'main' || p.kind === 'agent')); // 산책 나간 직원(outside)은 사무실 소동에서 빠진다
const jjHidden = (p) => !!(brawl && brawl.start && ((p === brawl.jj && p.kind !== 'fz') || pose(p) === 'brawl')); // 징괄이는 커서 구름 위로 보인다
const JJ_LOOK = { shirt: '#8c8275', hair: '#1f1a1c', skin: '#ffe0c8', style: -1 }, GG_LOOK = { shirt: '#2f3542', hair: '#141217', skin: '#f6c9a5', style: -1 }; // 사무실·창밖 공통
// ───────── 놀러 오는 셋 (치이카와·하치와레·우사기) ─────────
// 그림은 /chiikawa/*.svg (서버가 내려 줌, 배포판엔 없어서 안 온다). 불러올 때 반 칸 도트로 바꾼다: 선 1.6배 → 폭 26도트로 줄임(우사기 귀는 위로 더 나옴) → 가장자리 끊기 → 흐린 회색 선을 진하게
const CHII = [['chiikawa', '치이카와'], ['hachiware', '하치와레'], ['usagi', '우사기']], CHII_IMG = {};
function chiiPixel(svg) {
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => {
      const big = document.createElement('canvas'); big.width = 320; big.height = 400;
      const bx = big.getContext('2d'); bx.drawImage(img, 0, 0, 320, 400);
      const d = bx.getImageData(0, 0, 320, 400).data; let x0 = 320, y0 = 400, x1 = 0, y1 = 0;
      for (let y = 0; y < 400; y++) for (let i = 0; i < 320; i++) if (d[(y * 320 + i) * 4 + 3] > 20) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      // 크기는 폭(몸통)으로 맞춘다: 셋의 폭은 거의 같고(102~108) 우사기만 귀 때문에 키가 크다. 키로 맞추면 우사기 몸이 작아진다 → 폭 26도트, 우사기 귀는 위로 튀어나온다
      const w = 26, h = Math.round((y1 - y0 + 1) * w / (x1 - x0 + 1)), c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(big, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, w, h);
      const id = x.getImageData(0, 0, w, h), p = id.data;
      for (let i = 0; i < p.length; i += 4) {
        p[i + 3] = p[i + 3] >= 110 ? 255 : 0; if (!p[i + 3]) continue;
        const mx = Math.max(p[i], p[i + 1], p[i + 2]), mn = Math.min(p[i], p[i + 1], p[i + 2]);
        if (.3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2] < 200 && (mx ? (mx - mn) / mx : 0) < .35) { p[i] = 0x3a; p[i + 1] = 0x2a; p[i + 2] = 0x2e; }
      }
      x.putImageData(id, 0, 0); ok(c);
    };
    img.onerror = no;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/stroke-width="([\d.]+)"/g, (_, n) => `stroke-width="${(n * 1.6).toFixed(2)}"`));
  });
}
for (const [id] of CHII) for (const k of ['stand', 'flap'])
  fetch(`/chiikawa/${id}-${k}.svg`).then((r) => r.ok ? r.text() : Promise.reject()).then(chiiPixel).then((c) => { CHII_IMG[`${id}-${k}`] = c; }).catch(() => {});
const chiiReady = () => CHII.every(([id]) => CHII_IMG[`${id}-stand`] && CHII_IMG[`${id}-flap`]);
// 셋은 한 몸(사람 하나)으로 움직인다: 길찾기는 하나만 하고, 그릴 때 셋을 옆으로 13칸씩(몸 폭만큼) 나란히 그린다.
// 들어와서 → 빈 바닥 몇 곳에서 자기들끼리 놀고 → 같이 나간다. 직원들은 보고 한마디씩 한다
const CHII_PLAY = { // 놀이마다 하는 말
  hop: ['야하!', '폴짝폴짝~', '헤헤'], circle: ['잡아 봐~', '우라!', '와아…'], huddle: ['소곤소곤…', '헤헤헤', '비밀이야'], dance: ['♪', '라라라~', '야하!'],
};
const CHII_SEE = { // 직원 반응: 들어올 때 / 놀 때 (일하는 중이면 속으로)
  in: ['어? 손님이다!', '헉 쟤네 뭐야', '귀여운 애들 왔다!', '셋이 같이 왔네'],
  play: ['귀여워…', '헉 귀여워', '일하다 힐링', '쓰다듬고 싶다…', '간식 줄까?', '나도 끼워 줘…', '저거 보느라 일을 못 하겠네'],
  busy: ['귀엽다…', '집중… 집중…', '한 번만 보고 일하자'],
};
function spawnChii() {
  if (!chiiReady() || people.some((p) => p.kind === 'chii')) return false;
  const roomy = JJ_SPOTS.map((f) => f()).filter((s) => s.x >= 55 && s.x <= 230); // 셋이 옆으로 퍼지고 빙글빙글 돌아도 트리·벽에 안 걸리는 자리만
  const p = new Person('chii', '', 'chii', { x: DOOR.x, y: 46, aisle: A_TOP });
  p.speed = SPEED * .55; p.stops = Array.from({ length: 3 + Math.floor(Math.random() * 2) }, () => rnd(roomy)); p.mode = null;
  people.push(p); openDoor(); p.goTo(p.stops.shift());
  const v = rnd(victims().filter((q) => !q.busy)); if (v) setTimeout(() => v.quip(rnd(CHII_SEE.in), 2200), 800);
  return true;
}
function chiiFlee(p) { // 후다닥 문으로. 직원 하나가 아쉬워한다
  p.fled = true; p.mode = null; p.stops = []; p.speed = SPEED * 1.6; p.say(rnd(LINES.jj.fled), 1500); p.leave();
  const v = rnd(victims().filter((q) => !q.busy)); if (v) setTimeout(() => v.quip(rnd(LINES.staff.jjFled), 2200), 1200);
}
// 아무 때나: 1분마다 7% (평균 15분에 한 번쯤). ?chatty 면 1분마다 50%. 방문객이 있거나 직원이 없으면 안 온다
setInterval(() => {
  if (sessions.size && !jjNow() && !ggNow() && !fusion && Math.random() < (CHATTY ? .5 : .07)) spawnChii();
}, 60000);
function chiiStep(p) { // 걷는 중이 아닐 때만 불린다 (= 자리에 도착)
  if (!p.mode) { // 도착: 놀이 하나를 5~8초
    p.mode = rnd(Object.keys(CHII_PLAY)); p.t0 = now; p.until = now + 5000 + Math.random() * 3000;
    p.say(rnd(CHII_PLAY[p.mode]), 1600);
    for (const v of victims()) { // 보이는 거리(사무실 대부분)의 직원: 쉬는 중이면 말로, 일하는 중이면 속으로 (각자 60% 확률)
      if (Math.hypot(v.x - p.x, v.y - p.y) > 160 || Math.random() < .4) continue;
      setTimeout(() => v.busy ? v.think(rnd(CHII_SEE.busy), 2000) : v.quip(rnd(CHII_SEE.play), 2200), 600 + Math.random() * 2500);
    }
    return;
  }
  if (now < p.until) return;
  p.mode = null;
  const s = p.stops.shift();
  if (s) p.goTo(s); else p.leave();
}
function drawChii(p) {
  const walk = p.path.length > 0, play = !walk && p.mode, t = (now - (p.t0 || 0)) / 1000, still = RM.matches;
  CHII.forEach(([id], i) => {
    const run = p.fled ? 3 : 1; // 도망칠 땐 팔 휘젓기·콩콩이 세 배 빠르게
    let ox = (i - 1) * 13, oy = 0, flap = walk && Math.floor(now * run / 260 + i) % 2; // 나란히, 발은 서로 엇갈리게
    if (walk && !still) oy = -(Math.floor(now * run / 130 + i) % 2); // 아장아장 콩콩
    if (play && !still) {
      if (p.mode === 'hop') { oy = -Math.round(Math.abs(Math.sin(t * 5 + i * 1.3)) * 4); flap = oy < -2; } // 번갈아 폴짝
      if (p.mode === 'circle') { const a = t * 2.2 + i * 2.094; ox = Math.round(Math.cos(a) * 10); oy = Math.round(Math.sin(a) * 4); flap = Math.floor(now / 200) % 2; } // 가운데를 빙글빙글 쫓아다님
      if (p.mode === 'huddle') { ox = (i - 1) * 5; flap = Math.floor(now / 600 + i) % 3 === 0; } // 가운데로 바짝 모여 소곤소곤
      if (p.mode === 'dance') { ox += Math.round(Math.sin(t * 4 + i) * 2); flap = Math.floor(now / 300 + i) % 2; } // 좌우로 흔들흔들
    }
    const c = CHII_IMG[`${id}-${flap ? 'flap' : 'stand'}`];
    if (!c) return;
    const x = p.x + ox, y = p.y + oy;
    g.globalAlpha = .22; R(x - 4, p.y - 1, 8, 1, '#000'); g.globalAlpha = 1;
    const prev = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    g.drawImage(c, Math.round((x - c.width / 4) * S / 2) * 2, (y - c.height / 2) * S, c.width * S / 2, c.height * S / 2);
    g.imageSmoothingEnabled = prev;
  });
  if (play && !still) { // 무리 위에 하트·음표
    const k = (now / 1200) % 1, s = p.mode === 'huddle' ? '♥' : p.mode === 'circle' ? '' : '♪';
    if (s) { g.globalAlpha = 1 - k; T(s, p.x + Math.sin(k * 6) * 3, p.y - 16 - k * 8, p.mode === 'huddle' ? '#ff6f9a' : '#6a5acd', 12); g.globalAlpha = 1; }
  }
}
function spawnJJ() {
  const p = new Person('jj', '🗣️ 징징이', 'jj', { x: DOOR.x, y: 46, aisle: A_TOP });
  p.look = { ...JJ_LOOK };
  p.phase = 'roam'; p.waitUntil = 0; p.leaveAt = 0; // 머무는 시간은 첫 자리에 도착했을 때부터 센다 (트레이에 숨겨진 동안 들어와도 창을 열면 그때부터)
  p.goTo(rnd(JJ_SPOTS)()); jjLaugh(p, 1800); // 첫 웃음: 큰 말풍선
  visitorIn(p, '🗣️ 징징이 출현!', '으하하하하');
}
function visitorIn(p, title, body) { // 방문객 공통: 들어오기 + 딴짓 중단 + 앱 알림 (창을 보고 있으면 앱이 안 띄움)
  people.push(p); openDoor();
  for (const v of victims()) if (v.task?.social) { v.task.until = 0; v.task.bye = null; } // 놀이·수다 중이었으면 그만두고 자리로
  NATIVE?.call('Office.Notify', title, body, '').catch(() => {});
}
// 차례 확인은 그림 반복(requestAnimationFrame)이 아니라 타이머로: 그림 반복은 창이 트레이에 숨으면 멈추지만 타이머는 계속 돈다.
// 방문객이 있는 동안은 다음 차례를 계속 미뤄 대기 시간이 나간 뒤부터 시작한다. 직원이 없으면 30초 뒤 다시 본다. 징징이와 괄괄이가 번갈아 온다
let visitTurn = new URLSearchParams(location.search).has('loud') ? 1 : 0; // ?demo&chatty&loud : 괄괄이부터 (확인용)
setInterval(() => {
  const t = performance.now();
  setTimeout(saveNextJJ); // 이번 판에서 nextJJ 를 어떻게 바꿨든 바뀐 값을 저장
  if (fusion || ougi || people.some((p) => p.kind === 'jj' || p.kind === 'gg')) { nextJJ = t + JJ_GAP(); return; } /* 머무는 동안 계속 밀어서 대기 시간은 나간 뒤부터 잰다 (12-01 사용자) */
  if (VOPT.freq === 'off') { nextJJ = t + 3600e3; return; } // 끔 (12-22 사용자): 징징이·괄괄이·징징괄괄 다 안 온다. 멀리 밀어 둬서 창밖 복도에도 안 보인다. 다시 켜면 설정 창이 새로 뽑는다
  if (t < nextJJ) return;
  if (!sessions.size) { nextJJ = t + 30000; return; }
  nextJJ = t + JJ_GAP();
  if (FUSE_Q || (VOPT.fusion && Math.random() < .15)) spawnFusion(); else (visitTurn++ % 2 ? spawnGG : spawnJJ)(); // 15% 는 둘이 같이 와서 합체 (징괄이)
}, 15000);

// ───────── 미화이모 ─────────
// 똥이 3개 넘게 쌓여 있으면 가끔 청소 카트를 끌고 들어와 하나씩 닦아 치우고 나간다. 직원이 아니라서 패싸움 대상도 아니다.
// 징징이 똥은 입으로 싸는 똥이다(웃을 때마다 입에서 나온다, 사용자 설정 11-30). 똥 대사는 모두 "입·주둥이"에 맞춘다
// 그 자리로 갈 때 쓰는 복도. 서버실(x 248 이상)은 위 복도로만 들어간다(JJ_SPOTS 서버실 자리도 A_TOP). x 를 안 주면 높이로만 고른다
const nearAisle = (y, x = 0) => (x >= 248 ? A_TOP : [A_TOP, A_MID, A_BOT].reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a)));
// 징징이가 아직 똥 싸며 돌아다니면: 미화이모가 가서 대걸레로 머리를 4대 때리며 욕한다. 징징이는 묵사발이 돼도 안 가고 계속 돌아다닌다(한 번 맞은 징징이는 다시 안 때림)
// 징징이는 첫 등장 웃음과 처치될 때·뒤(오의 포함)만 말한다. 돌아다니는 중엔 말풍선 없이 개틀링과 표정만 (12-07 사용자)
function startWhack(p, jj) { // 미화이모가 징징이 옆으로 쫓아간다. 징징이는 잡힐 때까지 계속 돌아다니고 싼다 (12-07 사용자 "다가오는 동안 그냥 서 있네")
  jj.feel('shock', 1500);
  p.scolded = true; // 징징이를 혼냈으면 나갈 때도 징징이 욕
  p.victim = jj; p.phase = 'chase'; p.chaseUntil = now + 15000; p.speed = 80; chaseTo(p, jj); // 징징이(55)보다 빨리 뛰어야 잡는다
  p.say('너 거기 서!!', 1800);
}
const chaseTo = (p, jj) => { // 징징이가 걷는 중이면 가는 곳으로 앞질러 간다. 산발에 안 겹치게 조금 떨어져서
  const d = jj.path.at(-1) || jj;
  p.goTo({ x: d.x + 15, y: d.y, aisle: d === jj ? jj.aisle ?? nearAisle(jj.y, jj.x) : nearAisle(d.y, d.x) });
};
function spawnCleaner(routine) { // routine: 정기 청소 (치울 게 없어도 바닥 서너 군데를 걸레질하고 간다)
  const p = new Person('cleaner', '🧹 미화이모', 'cleaner', { x: DOOR.x, y: 46, aisle: A_TOP });
  p.look = { shirt: '#7fb3d5', hair: '#8f8a86', skin: '#f6c9a5', style: -1 }; // 머리 장식 없음 (두건은 drawPerson 에서)
  p.speed = 38; p.cartSide = 1; p.phase = 'next';
  p.isRoutine = !!routine;
  p.routine = routine ? JJ_SPOTS.slice().sort(() => Math.random() - .5).slice(0, 3 + Math.floor(Math.random() * 2)).map((f) => ({ ...f(), mop: true })) : [];
  p.say(rnd(routine ? ['정기 청소 왔어요~', '바닥 좀 닦을게요~', '청소 시간이에요~'] : ['청소합니다~', '실례 좀 할게요~', '어디 보자…']), 2200);
  people.push(p); openDoor();
  cleanRoutineDue = Date.now() + cleanGap(); // 방금 왔으니 정기 청소는 다시 처음부터 센다
}
function cleanerStep(p) { // 걷는 중이 아닐 때만 불린다
  if (p.phase === 'ougiGo') { ougi = { t0: now, cl: p, jj: p.victim, f: -p.ougiSide, ev: new Set() }; p.phase = 'ougi'; p.dir = p.ougiSide > 0 ? 'left' : 'right'; return; } // 징징이 옆에 도착: 오의 시작
  if (p.phase === 'ougi' || p.phase === 'fin') return; // 오의·합동 오의 중 (ougiTick·finTick 이 끝낸다)
  if (p.phase === 'chase') { // 징징이가 있던 자리에 도착
    const jj = p.victim;
    if (!jj || jj.gone || !['roam', 'chat', 'go', 'scolded'].includes(jj.phase)) { p.victim = null; p.phase = 'next'; p.speed = 38; return; } // 그새 패싸움 등으로 딴 일이 생겼으면 청소나 한다
    if (jj.phase !== 'scolded' && Math.hypot(jj.x + 15 - p.x, jj.y - p.y) > 10) { // 그새 옮겼으면 다시 쫓는다. 15초 넘게 못 잡으면 그 자리에 세운다. 세운 뒤에는 옆자리가 막혀 조금 떨어져 서도 혼낸다
      if (now > p.chaseUntil) { jj.phase = 'scolded'; jj.path = []; }
      return chaseTo(p, jj);
    }
    jj.phase = 'scolded'; jj.path = []; jj.feel('shock', 1500);
    p.phase = 'whack'; p.hits = 4; p.nextHit = now + 300; p.dir = 'left'; p.speed = 38; return;
  }
  if (p.phase === 'whack') {
    const jj = p.victim;
    if (now < p.nextHit) return;
    if (p.hits > 0 && jj && !jj.gone) { // 한 대: 들어 올렸다 내려친다(그림은 drawWhack), 맞은 쪽은 별 + 비명
      p.hits--; p.swingAt = now; p.nextHit = now + 950;
      p.say(rnd(LINES.cleaner.whack), 900); shakeUntil = now + 150;
      setTimeout(() => { if (!jj.gone) { jj.bonkUntil = now + 500; jj.feel('shock', 700); } }, 220);
      return;
    }
    if (jj && !jj.gone) { jj.beat = jj.whacked = true; jj.phase = 'roam'; jj.waitUntil = now + 1500; } // 묵사발이 돼도 안 가고 계속 돌아다닌다
    p.victim = null; p.say(rnd(LINES.cleaner.whackDone), 2200);
    p.phase = 'next'; p.nextHit = 0; return;
  }
  if (p.phase !== 'scrub' || now >= p.waitUntil) { // 한숨 돌릴 때마다: 똥 싸고 다니는 징징이가 있으면 먼저 쫓아가 혼낸다
    const jj = jjNow();
    if (jj && !jj.beat) return startWhack(p, jj);
  }
  if (p.phase === 'scrub') { // 똥 옆에 서서 닦는 중
    if (now < p.waitUntil) return;
    /* 반경 18칸 안에 모인 것(필살기 자리의 피·똥·캔 등)은 한 번에 치운다 (11-30 사용자 "모여 있으면 한 번에". 피 자국이 폭 16칸이라 그 안은 한 자리로 본다) */
    const T = p.target;
    for (const a of [dung, litter]) for (let i = a.length - 1; i >= 0; i--) if (a[i] === T || Math.hypot(a[i].x - T.x, a[i].y - T.y) < 18) { const f = a.splice(i, 1)[0]; poofs.push({ x: f.x, y: f.y - 2, born: now }); }
    p.phase = 'next';
  }
  if (p.phase === 'next') { // 걸어서 가장 가까운 똥·쓰레기로. 다 치웠으면 퇴근
    /* 직선거리로 고르면 복도가 다른 것(세로 통로 x=84 까지 돌아가야 함)을 가깝다고 보고 갔다가 같은 자리로 되돌아온다(11-30 사용자 제보). 실제 걸을 길이로 고른다 */
    const walk = (f) => { let d = 0, c = p; for (const q of route(p, { x: f.x + 9, y: f.y, aisle: f.aisle ?? nearAisle(f.y, f.x) })) { d += Math.hypot(q.x - c.x, q.y - c.y); c = q; } return d; };
    p.target = [...dung, ...litter].map((f) => [walk(f), f]).reduce((a, b) => (!a || b[0] < a[0] ? b : a), null)?.[1]
      || p.routine?.shift(); // 진짜 똥·쓰레기가 먼저, 다 치웠으면 정기 청소 자리 (닦아도 없어질 건 없다)
    if (!p.target) { p.phase = 'out'; p.say(rnd(p.isRoutine && !p.scolded ? ['반짝반짝하네~', '수고들 해요~', '다음에 또 올게요~', '바닥 미끄러우니 조심해요~'] : ['이제 좀 깨끗하네~', '다음엔 치우고 살아요!', '수고들 해요~', '징징이 망할년, 다음엔 가만 안 둬']), 2400); return p.leave(); }
    const st = { x: p.target.x + 9, y: p.target.y, aisle: p.target.aisle ?? nearAisle(p.target.y, p.target.x) }; // 조금 떨어져 서야 대걸레 자루가 보인다
    p.phase = 'walk';
    p.goTo(st);
    return;
  }
  if (p.phase === 'walk') { p.phase = 'scrub'; p.waitUntil = now + 1800; p.dir = 'left'; if (Math.random() < .6) p.say(rnd(p.target?.blood ? LINES.cleaner.cleanBlood : p.target?.mop ? LINES.cleaner.cleanMop : p.target?.kind ? LINES.cleaner.cleanTrash : LINES.cleaner.clean), 1800); }
}
function drawCart(p, x, y) { // 청소 카트: 파란 통 + 노란 양동이 + 대걸레. 걷는 방향 뒤쪽에 따라온다
  if (p.dir === 'right') p.cartSide = -1; else if (p.dir === 'left') p.cartSide = 1;
  const cx = x + 5 + p.cartSide * 9, cy = y + 16;
  R(cx - 3, cy - 6, 7, 6, '#4b88c7'); R(cx - 3, cy - 6, 7, 1, '#7fb3e8'); R(cx - 3, cy, 2, 1, '#2a2a30'); R(cx + 2, cy, 2, 1, '#2a2a30');
  R(cx - 2, cy - 9, 3, 3, '#f2c94c'); R(cx - 2, cy - 9, 3, 1, '#ffe48a');
  if (!['scrub', 'whack', 'ougi', 'fin'].includes(p.phase)) { R(cx + 2, cy - 14, 1, 8, '#c8a070'); R(cx + 1, cy - 15, 3, 1, '#e9e4d8'); } // 대걸레 (쓰는 동안은 손에 들고 있다)
}
function line(sx, sy, ex, ey, c) { const n = Math.max(1, Math.abs(ex - sx), Math.abs(ey - sy)); for (let i = 0; i <= n; i++) R(Math.round(sx + (ex - sx) * i / n), Math.round(sy + (ey - sy) * i / n), 1, 1, c); }
function drawWhack(p, x, by) { // 혼내는 중: 대걸레를 머리 위로 들었다가(대기) 징징이 정수리로 내려친다
  const v = p.victim; if (!v) return;
  const k = p.swingAt ? (now - p.swingAt) / 350 : 1, down = k >= .45 && k < 1.3; // 휘두른 직후 잠깐 머리에 닿아 있다
  const tx = Math.round(v.x) + (down ? 1 : 4), ty = Math.round(v.y) - (down ? 22 : 33);
  line(x + 2, by - 3, tx + 2, ty + 1, '#c8a070'); R(x + 1, by - 4, 1, 1, p.look.skin); R(x + 8, by - 4, 1, 1, p.look.skin); // 두 손으로 번쩍
  R(tx, ty, 5, 2, '#e9e4d8'); R(tx + 1, ty + 2, 3, 1, '#d6cfbf');
}
function drawMop(p, x, by) { // 닦는 중: 손에서 똥까지 대걸레 자루, 걸레가 좌우로 왔다 갔다 + 거품
  const w = RM.matches ? 0 : Math.round(Math.sin(now / 110) * 2);
  const fy = Math.round(p.y), mx = Math.round(p.target ? p.target.x : p.x - 6) - 2 + w; // 걸레 왼쪽 끝
  const sx = x + 1, sy = by + 2, ex = mx + 2, ey = fy - 1, n = Math.max(1, Math.abs(ex - sx), Math.abs(ey - sy));
  for (let i = 0; i <= n; i++) R(Math.round(sx + (ex - sx) * i / n), Math.round(sy + (ey - sy) * i / n), 1, 1, '#c8a070'); // 자루
  R(mx, fy, 5, 1, '#e9e4d8'); R(mx + 1, fy + 1, 3, 1, '#d6cfbf'); // 걸레
  if (RM.matches) return;
  for (let i = 0; i < 3; i++) { const k = (now / 600 + i / 3) % 1; g.globalAlpha = 1 - k; R(mx + i * 2, fy - 2 - Math.round(k * 5), 1, 1, i % 2 ? '#bfe6ff' : '#ffffff'); } // 거품
  g.globalAlpha = 1;
}
// 똥이 3개가 되면 30초~1분 안에 반드시 온다. 징징이가 아직 있으면 1.5~4.5초 안에 바로 온다(혼내러). ?chatty 면 1개만 있어도 3~6초 뒤
let cleanDue = 0;
setInterval(() => {
  if (fusion || people.some((p) => p.kind === 'cleaner') || (dung.length < (CHATTY ? 1 : 3) && litter.length < 8)) { cleanDue = 0; return; } // 똥 3개 또는 쓰레기 8개
  cleanDue ||= Date.now() + (CHATTY ? 3000 + Math.random() * 3000 : 30000 + Math.random() * 30000);
  if (jjNow() && dung.length >= 3) cleanDue = Math.min(cleanDue, Date.now() + 1500);
  if (Date.now() >= cleanDue) { cleanDue = 0; spawnCleaner(); }
}, 3000);
// 정기 청소: 로봇 청소기가 쓰레기를 먼저 치워서 위 조건이 잘 안 찬다. 그래서 10~20분마다(?chatty 면 50~80초) 그냥 온다
const cleanGap = () => (CHATTY ? 50000 + Math.random() * 30000 : 600000 + Math.random() * 600000);
let cleanRoutineDue = Date.now() + cleanGap();
setInterval(() => {
  if (Date.now() < cleanRoutineDue) return;
  if (fusion || people.some((p) => p.kind === 'cleaner') || !sessions.size) { cleanRoutineDue = Date.now() + 60000; return; } // 이미 있거나 사무실이 비었으면 1분 뒤 다시
  spawnCleaner(true);
}, 3000);

// ───────── 미화이모 오의 (징징이 천적) ─────────
// 4대 맞은 징징이가 미화이모 앞에서 똥을 또 싸면 (옛 2D 대전 격투 게임 필살기처럼, 전체 약 13.5초):
// 0 암전, 징징이 얼음 / 0.6 대걸레 자루에서 장검을 뽑는다 / 1.5 컷인 기술 이름(OUGI_NAME) / 2.7 섬광과 함께 지나치며 두 줄 베기 → 정적
// 4 칼을 넣는 순간 머리·몸통·다리 세 단으로 갈라져 피 분수 / 5.1 머리가 또르르 굴러간다 / 6.2 쇠사슬 갈고리를 던져 꽂고 / 7 머리 위로 빙빙
// 9 경비 아저씨 쪽으로 던지면 / 9.1 경비 아저씨가 뛰어올라 9.8 공중에서 받아 뒤집고 / 10.65 파일드라이버로 바닥에 찍어 터뜨린다 / 12.4 퇴장
// 몸통·다리는 9.5초에 펑 사라진다. 피 자국 두 곳은 똥처럼 dung 에 들어가 미화이모가 닦는다. 경비 아저씨 대사는 영어
const OUGI_NAME = ['물의 호흡 제 1형', '대걸레 삼단참']; // 사용자 지정 (11-30). 한 줄이면 띠 밖으로 넘쳐서 두 줄 (위 작게, 아래 크게)
let ougi = null; const gore = []; // 장면 { t0, cl, jj, f(미화이모→징징이 방향), ev(지난 사건) … }, 튀는 피·털 { x, y, vx, vy, fy(떨어질 바닥), c, born }
function ougiStart(cl, jj) { // 똥을 또 싼 순간: 징징이는 그 자리에 얼어붙고 미화이모가 옆으로 온다
  jj.phase = 'scolded'; jj.path = []; jj.frozen = true; jj.say('헉…!', 1600); jj.feel('shock', 3000);
  const s = jj.x < 280 ? 1 : -1; // 미화이모가 설 쪽 (오른쪽이 벽에 막히면 왼쪽)
  cl.phase = 'ougiGo'; cl.victim = jj; cl.scolded = true; cl.ougiSide = s; cl.target = null;
  cl.goTo({ x: jj.x + s * 16, y: jj.y, aisle: jj.aisle ?? nearAisle(jj.y, jj.x) });
  cl.say('내가 분명히 말했지…', 2000);
}
const spray = (x, y, n, sp, up, fy, c = ['#d01020', '#ff3040', '#9a0f1c']) => { // 피·털 n개: 옆으로 ±sp, 위로 up 만큼 튄다
  if (RM.matches) return;
  for (let i = 0; i < n; i++) gore.push({ x, y, vx: (Math.random() * 2 - 1) * sp, vy: -up * (.4 + Math.random() * .6), fy: fy + Math.random() * 4 - 1, c: rnd(c), born: now });
};
function ougiTick(dt) {
  for (let i = gore.length - 1; i >= 0; i--) { const q = gore[i]; if (q.y < q.fy) { q.vy += 220 * dt; q.x += q.vx * dt; q.y = Math.min(q.fy, q.y + q.vy * dt); } if (now - q.born > 2600) gore.splice(i, 1); }
  const o = ougi; if (!o) return;
  const t = now - o.t0, { cl, jj } = o, r = -o.f, at = (ms, f) => { if (t >= ms && !o.ev.has(ms)) { o.ev.add(ms); f(); } };
  const k = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), cx = cl.x, cy = cl.y - 26; // cx, cy: 빙빙 돌리는 손 위
  at(0, () => cl.say('……', 1800));
  at(2700, () => { o.sx = cl.x; cl.x = Math.max(8, Math.min(312, jj.x + o.f * 18)); o.ex = cl.x; cl.dir = o.f > 0 ? 'left' : 'right'; shakeUntil = now + 300; }); // 순간이동하듯 지나친다. dir 은 카트를 징징이 반대쪽에 두려고
  at(3300, () => jj.say('으하…?', 1100));
  at(4000, () => { jj.phase = 'sliced'; dung.push({ x: jj.x, y: jj.y + 1, aisle: jj.aisle, blood: 1, born: now }); shakeUntil = now + 200; });
  at(4300, () => victims().forEach((v) => { if (Math.random() < .6) v.think('……', 1800); }));
  at(5400, () => rnd(victims())?.say(rnd(LINES.staff.ougiSay), 2000));
  at(6100, () => cl.say('어딜 굴러가!', 1400));
  at(6600, () => { o.hk = { x: o.hx, y: o.hy, a: o.ha }; });
  at(7100, () => cl.say('이 망할 것이!!', 1600));
  at(7600, () => rnd(victims())?.think(rnd(LINES.staff.ougiThink), 2400));
  at(9000, () => { // 던질 곳: 미화이모에게서 가장 먼 아래쪽 빈 바닥. 경비 아저씨는 그 위 공중(C)에서 받는다
    const spots = JJ_SPOTS.map((f) => f()).filter((s) => s.y >= 90 && s.x >= 50 && s.x <= 240);
    o.L = spots.reduce((a, s) => (Math.abs(s.x - cl.x) > Math.abs(a.x - cl.x) ? s : a));
    o.C = { x: o.L.x, y: Math.max(30, o.L.y - 50) }; o.P0 = { x: o.hx, y: o.hy, a: o.ha };
    cl.say('경비 양반!!', 1600);
  });
  at(9100, () => { // 순찰 중이면 그 사람이, 아니면 화면 오른쪽 밖에서 뛰어든다
    const gd = people.find((q) => q.kind === 'guard' && !q.leaving && q.phase === 'patrol') || newGuard({ x: 334, y: o.L.y, aisle: o.L.aisle });
    gd.phase = 'ougi'; gd.path = []; gd.task = null; gd.air = true; o.gd = gd; o.G0 = { x: gd.x, y: gd.y }; gd.say('I got it!', 1500);
  });
  at(9800, () => { o.gd.pressUntil = now + 900; });
  at(10650, () => { // 쾅: 머리가 터진다
    o.headGone = true; boomAt(o.L.x, o.L.y - 4); shakeUntil = now + 700;
    spray(o.L.x, o.L.y - 4, 60, 65, 110, o.L.y); spray(o.L.x, o.L.y - 4, 14, 50, 90, o.L.y, ['#1f1a1c', '#3a3035']); // 피 + 산발 털
    dung.push({ x: o.L.x, y: o.L.y + 1, aisle: o.L.aisle, blood: 2, born: now });
  });
  at(10900, () => { const gd = o.gd; gd.air = false; gd.x = o.L.x; gd.y = o.L.y; gd.aisle = o.L.aisle; gd.dir = 'down'; o.pv = null; });
  at(11000, () => { const vs = victims().sort(() => Math.random() - .5); vs[0]?.say(rnd(LINES.staff.driver), 2400); vs.slice(1, 3).forEach((v) => v.say('👏👏', 1800)); });
  at(11400, () => o.gd.say(rnd(LINES.guard.driver), 2200));
  at(12000, () => cl.say('…일거리만 늘었네', 2200));
  at(12400, () => { o.gd.phase = 'out'; o.gd.nextHit = now; });
  at(12600, () => { cl.phase = 'next'; cl.victim = null; cl.dir = 'down'; });
  at(9500, () => { jj.gone = true; poofs.push({ x: jj.x, y: jj.y - 4, born: now }); }); // 몸통·다리는 깜빡이다 펑
  if (t > 13500) { ougi = null; gore.length = 0; return; }
  // 머리 조각이 어디 있는지 (시간으로 정한다)
  const fy = jj.y;
  if (t >= 4000 && t < 6600) { // 잘린 줄을 따라 미끄러지고 → 옆으로 떨어져 → 또르르 (점점 느려진다)
    const s1 = k(4000, 4500), s2 = k(4500, 5100), s3 = k(5100, 6600), roll = (1 - (1 - s3) ** 2) * 34;
    o.hx = Math.max(14, Math.min(306, jj.x + r * (s1 * 3 + s2 * 6 + roll))); o.hy = fy - 12 + s2 * s2 * 7; o.ha = r * (s2 * Math.PI / 2 + roll / 5);
    if (t > 5100 && Math.random() < .3) spray(o.hx, o.hy + 3, 1, 10, 10, fy); // 굴러가며 핏방울
  } else if (t >= 6600 && t < 7000) { const q = k(6600, 7000); o.hx = o.hk.x + (cx + 16 - o.hk.x) * q; o.hy = o.hk.y + (cy - o.hk.y) * q - Math.sin(q * Math.PI) * 14; o.ha = o.hk.a + q * 6; } // 사슬에 끌려온다
  else if (t >= 7000 && t < 9000) { // 머리 위로 빙빙 (점점 빨라진다), 핏방울이 바깥으로 흩뿌려진다
    const q = k(7000, 9000), a = q * q * Math.PI * 12; o.hx = cx + Math.cos(a) * 16; o.hy = cy + Math.sin(a) * 5; o.ha = a * 1.5; o.spinA = a;
    if (Math.random() < .5) spray(o.hx, o.hy, 1, 70, 40, cl.y + Math.random() * 10 - 5);
  } else if (t >= 9000 && t < 9800) { const q = k(9000, 9800); o.hx = o.P0.x + (o.C.x - o.P0.x) * q; o.hy = o.P0.y + (o.C.y - 12 - o.P0.y) * q - Math.sin(q * Math.PI) * 30; o.ha = o.P0.a + q * 10; } // 포물선으로 날아간다
  if (t > 4000 && t < 8000 && Math.random() < 1 - (t - 4000) / 4000) { spray(jj.x - r * 3, fy - 7, 2, 22, 70, fy); spray(jj.x, fy - 3, 1, 18, 50, fy); } // 잘린 자리 피 분수 (점점 잦아든다)
  // 경비 아저씨: 뛰어올라 받고(9.1~9.8) → 같이 뒤집히며 떠올랐다가(~10.4) → 머리부터 내리꽂고(~10.65) → 한 바퀴 마저 돌아 착지(~10.9). pv 는 몸 가운데(발 위 10칸)
  if (o.gd && t < 10900) {
    let px, py, rot = 0;
    if (t < 9800) { const q = k(9100, 9800); px = o.G0.x + (o.C.x - o.G0.x) * q; py = o.G0.y - 10 + (o.C.y - o.G0.y + 10) * q - Math.sin(q * Math.PI) * 30; }
    else if (t < 10400) { const q = k(9800, 10400); px = o.C.x; py = o.C.y - 10 * Math.sin(q * Math.PI / 2); rot = q * Math.PI; }
    else if (t < 10650) { const q = k(10400, 10650); px = o.C.x; py = o.C.y - 10 + (o.L.y - 17 - o.C.y + 10) * q * q; rot = Math.PI; }
    else { const q = k(10650, 10900); px = o.L.x; py = o.L.y - 17 + 7 * q; rot = Math.PI + q * Math.PI; }
    o.pv = { x: px, y: py, rot }; o.gd.x = px; o.gd.y = py + 10; o.gd.dir = 'down';
  }
}
function drawBand(p, y0, y1, dx, dy) { // 징징이 그림에서 y0~y1 줄만 잘라 (dx, dy) 옮겨 그린다
  g.save(); g.beginPath(); g.rect((p.x - 24 + dx) * S, (y0 + dy) * S, 48 * S, (y1 - y0) * S); g.clip(); g.translate(dx * S, dy * S);
  p.sliceDrawing = true; drawPerson(p); p.sliceDrawing = false; g.restore();
}
function drawSliced(p) { // 베인 징징이: 다리는 그 자리, 몸통은 반대쪽으로 미끄러져 내려앉는다 (머리는 drawOugi 가 따로). 사라지기 전 깜빡임
  const o = ougi, t = o ? now - o.t0 : 1e9, fy = Math.round(p.y), r = o ? -o.f : 1, s = Math.min(1, Math.max(0, (t - 4000) / 500));
  if (t > 8500 && !RM.matches && Math.floor(now / 90) % 2) return;
  const dx = Math.round(-r * 3 * s), dy = Math.round(s);
  drawBand(p, fy - 3, fy + 2, 0, 0); R(Math.round(p.x) - 3, fy - 3, 6, 1, '#c8102e');
  drawBand(p, fy - 8, fy - 3, dx, dy); R(Math.round(p.x) - 4 + dx, fy - 8 + dy, 8, 1, '#c8102e'); // 단면
}
function drawHead(p, hx, hy, a) { // 잘린 머리(산발 포함)를 (hx, hy) 가운데로 a 만큼 돌려 그린다
  const fy = Math.round(p.y);
  g.save(); g.translate(hx * S, hy * S); g.rotate(a); g.translate(-p.x * S, -(fy - 12) * S);
  g.beginPath(); g.rect((p.x - 24) * S, (fy - 30) * S, 48 * S, 22 * S); g.clip();
  p.sliceDrawing = true; drawPerson(p); p.sliceDrawing = false;
  R(Math.round(p.x) - 4, fy - 9, 8, 1, '#c8102e'); // 단면
  g.restore();
}
function chain(ax, ay, bx, by) { // 쇠사슬: 밝은 고리·어두운 고리 번갈아
  const n = Math.max(1, Math.round(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
  for (let i = 0; i <= n; i++) R(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, 1, 1, i % 3 ? '#9aa0a8' : '#4a4f58');
}
function drawOugi() {
  const o = ougi, t = now - o.t0, { cl, jj } = o, f = o.f, k = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const fy = Math.round(jj.y), still = RM.matches;
  const dim = Math.min(k(0, 500), 1 - k(4000, 4500)) * .72 + Math.min(k(9700, 10000), 1 - k(10650, 10660)) * .5; // 칼 뽑을 때, 파일드라이버 직전
  if (dim > 0) { g.globalAlpha = dim; R(0, 0, W, H, '#05030a'); g.globalAlpha = 1; if (!jj.gone) drawPerson(jj); drawPerson(cl); } // 어둠 속에 둘만 남는다
  const hy = Math.round(cl.y) - 5, hx = Math.round(cl.x) + f * 2; // 칼: 앞손에서 f 쪽으로 나온다
  if (t >= 600 && t < 4200) {
    const L = Math.round(14 * (t < 2700 ? k(700, 1300) : 1 - k(4000, 4200)));
    line(hx - f * 9, hy, hx, hy, '#c8a070'); R(hx - f * 10 - 1, hy - 1, 3, 3, '#e9e4d8'); // 대걸레 자루(칼집) + 뒤쪽 걸레
    R(hx, hy, 1, 1, cl.look.skin); R(hx - f * 3, hy, 1, 1, cl.look.skin); // 양손으로 움켜쥠
    if (L > 0) { R(hx + f, hy - 1, 1, 3, '#f2c94c'); line(hx + f * 2, hy, hx + f * (L + 1), hy, '#dfe7f0'); if (L > 2) line(hx + f * 2, hy - 1, hx + f * L, hy - 1, '#ffffff'); }
    if (t >= 1300 && t < 1700 && !still) { const tx = hx + f * 15, a = 1 - k(1300, 1700); g.globalAlpha = a; R(tx, hy - 3, 1, 7, '#ffffff'); R(tx - 3, hy, 7, 1, '#ffffff'); R(tx - 1, hy - 1, 3, 3, '#fff6b0'); g.globalAlpha = 1; } // 칼끝 번쩍
  }
  if (t >= 1500 && t < 2700) { // 컷인 띠 (칼보다 위): 왼쪽에서 들어와 오른쪽으로 빠진다. 미화이모 눈 클로즈업 (글자는 drawOugiText)
    const bx = Math.round((k(1500, 1700) - 1) * W + k(2500, 2700) * W);
    g.save(); g.translate(bx * S, 0);
    R(0, 62, W, 36, '#1a0508'); R(0, 62, W, 1, '#ff3040'); R(0, 97, W, 1, '#ff3040');
    for (let i = 0; i < 14; i++) R(((i * 53 + (still ? 0 : now * .4)) % (W + 40)) - 40, 64 + (i * 7) % 32, 18 + (i % 3) * 8, 1, '#5a1018'); // 속도선
    ougiEyes();
    g.restore();
  }
  if (t >= 2700 && t < 3700) { // 베기: 두 줄 칼빛 + 지나간 자리 잔상
    const a = 1 - k(2700, 3700), l = Math.round(jj.x) - 26;
    g.globalAlpha = a; for (const y of [fy - 8, fy - 3]) { R(l, y, 52, 1, '#ffffff'); R(l + 4, y + 1, 44, 1, '#ff3040'); }
    R(Math.min(o.sx, o.ex), Math.round(cl.y) - 8, Math.abs(o.ex - o.sx), 1, '#ffffff');
    if (t < 3200) for (let i = 1; i <= 3; i++) { const gx = Math.round(o.sx + (o.ex - o.sx) * i / 4), gy = Math.round(cl.y); g.globalAlpha = a * .18 * i; R(gx - 5, gy - 17, 10, 9, '#e86a9a'); R(gx - 3, gy - 7, 6, 4, cl.look.shirt); R(gx - 2, gy - 3, 4, 2, PANTS); } /* 잔상: 실루엣 (drawPerson 은 그림자를 그리며 투명도를 1로 되돌린다) */
    g.globalAlpha = 1;
  }
  if (t >= 3400 && t < 4000) { R(Math.round(jj.x) - 6, fy - 8, 12, 1, '#ff3040'); R(Math.round(jj.x) - 5, fy - 3, 10, 1, '#ff3040'); } // 정적: 실금처럼 붉은 줄
  if (t >= 6200 && t < 9000) { // 쇠사슬 갈고리: 던져서 꽂고(~6.6) → 손을 들어 빙빙
    const up = t >= 6600, ax = up ? Math.round(cl.x) : Math.round(cl.x) + Math.sign(o.hx - cl.x) * 4, ay = up ? Math.round(cl.y) - 24 : Math.round(cl.y) - 8;
    if (up) line(Math.round(cl.x) + 1, Math.round(cl.y) - 10, ax, ay, cl.look.shirt);
    R(ax, ay, 1, 1, cl.look.skin);
    const q = up ? 1 : k(6200, 6600), ex = ax + (o.hx - ax) * q, ey = ay + (o.hy - ay) * q;
    chain(ax, ay, ex, ey); R(ex - 1, ey - 1, 3, 1, '#c0c6ce'); R(ex + 1, ey, 1, 2, '#c0c6ce'); // 갈고리
    if (t >= 7000 && !still) for (let i = 1; i < 12; i++) { const a = o.spinA - i * .25; g.globalAlpha = (1 - i / 12) * .45; R(Math.round(cl.x + Math.cos(a) * 16), Math.round(cl.y - 26 + Math.sin(a) * 5), 1, 1, '#ffffff'); } // 도는 궤적
    g.globalAlpha = 1;
  }
  if (t >= 4000 && !o.headGone && !(o.pv && t >= 9800)) drawHead(jj, o.hx, o.hy, o.ha);
  if (o.pv) { // 공중의 경비 아저씨 (받은 뒤에는 머리를 머리 위에 들고 같이 돈다)
    const { x: px, y: py, rot } = o.pv;
    g.save(); g.translate(px * S, py * S); g.rotate(rot); g.translate(-px * S, -py * S);
    o.gd.airDrawing = true; drawPerson(o.gd); o.gd.airDrawing = false;
    if (t >= 9800 && !o.headGone) drawHead(jj, px, py - 12, 0);
    g.restore();
  }
  if (!still) for (const [s, d, m] of [[2700, 160, .9], [9800, 90, .5], [10650, 220, 1]]) if (t >= s && t < s + d) { g.globalAlpha = m * (1 - (t - s) / d); R(0, 0, W, H, '#ffffff'); g.globalAlpha = 1; } // 섬광
}
function drawGore() { for (const q of gore) { g.globalAlpha = Math.min(1, (2600 - (now - q.born)) / 600); R(q.x, q.y, 1, 1, q.c); } g.globalAlpha = 1; } // 튀는 피·털·똥 (오의·징괄이 공통)
function ougiEyes() { // 컷인 칸 (x 24~120, y 64~96): 미화이모 매서운 눈 클로즈업
  R(24, 64, 96, 32, '#f6c9a5'); R(24, 64, 96, 9, '#e86a9a'); R(30, 66, 6, 2, '#ffffff99'); R(70, 67, 4, 2, '#ffffff99'); // 얼굴 + 분홍 두건
  for (const [ex, sg] of [[36, 1], [86, -1]]) { // 치켜 올라간 굵은 눈썹, 가는 흰자, 작은 눈동자
    for (let j = 0; j < 22; j++) R(ex + j, 76 + Math.round((sg > 0 ? 21 - j : j) * 3 / 21) - 2, 1, 2, EYE);
    R(ex + 1, 81, 20, 3, '#ffffff'); R(ex + (sg > 0 ? 13 : 5), 81, 4, 3, EYE); R(ex, 84, 22, 1, '#c98a5c');
  }
  R(64, 88, 16, 1, '#c98a5c'); // 콧등 주름
}
function drawOugiText() { // 컷인 기술 이름 (글자 캔버스, 띠와 같이 움직인다)
  const t = now - ougi.t0; if (t < 1500 || t >= 2700) return;
  const k = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), bx = (k(1500, 1700) - 1) * W + k(2500, 2700) * W;
  g.save(); g.translate(bx * S, 0); g.clearRect(0, 62 * S, W * S, 36 * S); // 띠 위에 겹친 이름표·말풍선은 지운다 (띠가 맨 앞)
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#7a0010'; g.fillStyle = '#fff4e0';
  for (const [s, px, y, lw] of [[OUGI_NAME[0], 34, 71, 7], [OUGI_NAME[1], 60, 87, 10]]) {
    g.font = `700 ${px}px "궁서", Gungsuh, GungsuhChe, serif`; g.lineWidth = lw; g.strokeText(s, 222 * S, y * S); g.fillText(s, 222 * S, y * S);
  }
  g.restore();
}

// ───────── 경비 아저씨 (괄괄이 천적) ─────────
// 괄괄이가 고함을 10발(?chatty 면 3발) 쏘면 경비 아저씨가 들어와 곧장 서버실 가운데로 간다. 바닥에서 미사일 버튼 기둥이 올라온다.
// 그 뒤로 괄괄이가 15발(?chatty 면 5발) 더 쏘면 버튼을 누른다: 사방에서 군인들이 튀어나오고 스텔스 전투기와 장갑차가 폭격 → 괄괄이는 먹다 버린 피자가 돼서 사라진다.
// 괄괄이는 보통 한 자리에서 3~5발 쏘고 자리를 옮기니 15발이면 40초~1분쯤 걸린다. 경비 아저씨가 있는 동안 괄괄이는 안 나간다
// 경비 아저씨 대사는 모두 영어 (사용자 요청)
const GUARD_POST = { x: 276, y: 116, aisle: A_TOP }; // 서버실 가운데 (기둥은 바로 오른쪽)
const GUARD_WAIT = () => (CHATTY ? 5 : 15);
let pillar = null, strike = null, pizza = null; // 버튼 기둥 { x, y, born, sinkAt }, 폭격 장면, 피자가 된 괄괄이
function newGuard(at) { // at: 문이 아닌 곳에서 나타날 때 (오의: 화면 옆에서 뛰어든다)
  const p = new Person('guard', '👮 경비 아저씨', 'guard', at || { x: DOOR.x, y: 46, aisle: A_TOP });
  p.look = { shirt: '#27345c', hair: '#f4d35e', skin: '#f2b88a', style: -1 };
  people.push(p); if (!at) openDoor();
  return p;
}
function spawnGuard() {
  const gg = ggNow(); if (!gg) return;
  const g0 = people.find((q) => q.kind === 'guard');
  if (g0 && g0.leaving) return void setTimeout(spawnGuard, 3000); // 순찰 마치고 나가는 중이면 나간 뒤에 다시 부른다
  if (g0 && g0.phase !== 'patrol') return;
  const p = g0 || newGuard(); // 순찰 중이었으면 그 자리에서 바로 서버실로
  p.speed = SPEED * 1.3; p.phase = 'post'; p.victim = gg; p.task = null;
  p.say('Who\'s making all that noise?', 2200);
  p.goTo(GUARD_POST);
}

// 순찰: 괄괄이가 없을 때도 가끔(평소 6~12분, ?chatty 면 40~70초) 들어와 사무실 서너 군데를 돌며 한마디씩 하고 나간다
const patrolLine = () => rnd(Math.random() < .5 ? LINES.guard.hunt : LINES.guard.patrol);
const patrolGap = () => (CHATTY ? 40000 + Math.random() * 30000 : 360000 + Math.random() * 360000);
let patrolDue = Date.now() + patrolGap();
setInterval(() => {
  if (Date.now() < patrolDue) return;
  patrolDue = Date.now() + patrolGap();
  if (ggNow() || fusion || people.some((q) => q.kind === 'guard')) return; // 괄괄이가 있으면 원래대로 고함 10발에 온다
  const p = newGuard();
  p.phase = 'patrol'; p.stops = JJ_SPOTS.slice().sort(() => Math.random() - .5).slice(0, 3 + Math.floor(Math.random() * 2)).map((f) => f());
  p.say(rnd(LINES.guard.patrolStart), 1800);
}, 3000);
function patrolStep(p) { // 다음 자리로 가서 잠깐 둘러보고(가끔 한마디) 다 돌면 나간다
  if (p.leaving) return;
  if (p.nextHit && now < p.nextHit) return;
  if (p.arrived) { p.arrived = false; p.nextHit = now + 2200; p.dir = rnd(['left', 'right', 'down']); p.say(patrolLine(), 2000); return; } // 멈출 때마다 한마디
  const s = p.stops.shift();
  if (!s) { p.say(rnd(LINES.guard.patrolEnd), 1800); return p.leave(); }
  p.arrived = true; p.nextHit = 0; p.goTo(s);
  if (Math.random() < .5) p.quip(patrolLine(), 1800); // 걸어가면서도 가끔 (멈춤 대사와 겹치면 안 덮는다)
}
function guardHeard(gg) { // 괄괄이가 한 발 쏠 때마다 (기둥이 다 올라온 뒤부터 센다)
  const p = people.find((q) => q.kind === 'guard' && q.phase === 'watch'); if (!p) return;
  const left = GUARD_WAIT() - (++p.heard);
  if (left <= 0) { p.phase = 'press'; p.nextHit = now + CALL_MS; callIn = { t0: now, p, line: rnd(LINES.guard.call) }; return; } // 컷인(얼굴 → 버튼 꾹) 뒤에 누른다. 대사는 컷인 띠에
  const line = { 10: 'Stay calm…', 5: 'Final warning.', 3: 'Go ahead, make my day.', 1: 'One more…' }[left];
  if (line && left < GUARD_WAIT()) p.say(line, 1600);
}
function guardStep(p) { // 걷는 중이 아닐 때만 불린다
  if (p.phase === 'ougi' || p.phase === 'fin') return; // 미화이모 오의에 불려 와 공중에 있음·합동 오의 중 (ougiTick·finTick 이 끝낸다)
  if (p.phase === 'patrol') return patrolStep(p);
  const gg = p.victim;
  if (p.phase === 'out') { if (!p.leaving && now >= p.nextHit) p.leave(); return; }
  if (p.phase === 'strike') return strikeTick(p);
  if (!gg || gg.gone || !['roam', 'shout', 'held'].includes(gg.phase)) { // 버튼 누르기 전에 괄괄이가 처치되면 기둥만 내리고 간다
    if (pillar) pillar.sinkAt ||= now;
    p.phase = 'out'; p.nextHit = now + 1500; p.say(rnd(LINES.guard.escaped), 1800); return;
  }
  if (p.phase === 'post') { // 서버실 가운데 도착: 바닥에서 기둥이 올라온다
    p.dir = 'down'; pillar = { x: GUARD_POST.x + 11, y: GUARD_POST.y, born: now, sinkAt: 0 }; shakeUntil = now + 600;
    p.say('Keep talking. I dare you.', 2000); p.phase = 'rise'; p.nextHit = now + 1300; return;
  }
  if (p.phase === 'rise') { if (now >= p.nextHit) { p.phase = 'watch'; p.heard = 0; } return; }
  if (p.phase === 'press' && now >= p.nextHit) { // 꾹: 경보 + 괄괄이 얼음 + 폭격 시작
    p.pressUntil = now + 900; pillar.pressedAt = now; alarmUntil = now + 14000; shakeUntil = now + 400;
    gg.phase = 'held'; gg.path = []; gg.feel('shock', 4000); gg.say('어…?', 1500);
    strike = startStrike(gg); p.phase = 'strike';
  }
}

// ───────── 버튼 컷인 (경비 아저씨 필살기) ─────────
// 고함을 다 세면 2초 동안: 암전 → 가운데 남색 띠 → 왼쪽 칸에 경비 아저씨 얼굴 클로즈업(실눈이 번쩍 뜨임) → 같은 칸이 버튼 클로즈업으로 바뀌어
// 검지가 내려와 빨간 버튼을 꾹 → 띠가 빠지면서 실제로 눌러 경보·폭격이 시작된다. 띠 오른쪽엔 영어 대사 하나(무작위, 괄괄이 이름만 한글)
const CALL_MS = 2000;
let callIn = null; // { t0, p(경비 아저씨), line }
function drawCallIn() {
  const c = callIn, t = now - c.t0, p = c.p, k = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), still = RM.matches;
  if (p.phase !== 'press' || t > CALL_MS + 100) { callIn = null; return; } // 누르기 전에 괄괄이가 처치되면 그만
  const dim = Math.min(k(0, 250), 1 - k(1800, 2100)) * .6;
  if (dim > 0) { g.globalAlpha = dim; R(0, 0, W, H, '#05030a'); g.globalAlpha = 1; drawPerson(p); if (pillar) drawPillar(); }
  if (t < 150 || t >= 2000) return;
  const bx = Math.round((k(150, 350) - 1) * W + k(1800, 2000) * W);
  g.save(); g.translate(bx * S, 0);
  R(0, 62, W, 36, '#0b1330'); R(0, 62, W, 1, '#d01c34'); R(0, 97, W, 1, '#d01c34');
  for (let i = 0; i < 14; i++) R(((i * 53 + (still ? 0 : now * .4)) % (W + 40)) - 40, 64 + (i * 7) % 32, 18 + (i % 3) * 8, 1, '#1e2a55'); // 속도선
  g.beginPath(); g.rect(24 * S, 64 * S, 96 * S, 32 * S); g.clip(); // 그림 칸 밖(소매 등)은 잘라 낸다
  if (t < 1100) guardEyes(t >= 750, t >= 750 && t < 900 && !still ? 1 - k(750, 900) : 0); // 얼굴: 실눈 → 번쩍
  else { // 버튼: 쇠기둥 꼭대기의 빨간 버튼, 남색 소매에서 검지가 내려와 꾹
    const down = k(1100, 1400), pushed = t >= 1400, fy = 62 + Math.round(down * 14) + (pushed ? 2 : 0), cx = 72, by = 84 + (pushed ? 2 : 0);
    R(24, 64, 96, 32, '#3a414d'); R(24, 90, 96, 6, '#2a2f38'); R(40, 86, 64, 4, '#8a93a3'); R(40, 86, 64, 1, '#c3cad6'); // 기둥 꼭대기 + 테두리
    for (let dy = -6; dy <= 0; dy++) { const w = Math.round(Math.sqrt(36 - dy * dy) * 2.2); R(cx - w, by + dy, w * 2, 1, dy < -4 ? '#ff5a6a' : '#d01c34'); } // 둥근 버튼 (윗면 반원)
    R(cx - 13, by + 1, 26, 2, '#8a0e1e');
    if (!pushed) { R(cx - 6, by - 5, 5, 1, '#ffb3bb'); }
    const hx = cx + 2; // 손: 위에서 내려온다 (소매 → 흰 커프스 → 주먹 → 검지)
    R(hx + 6, fy - 30, 18, 20, '#27345c'); R(hx + 6, fy - 11, 18, 2, '#ffffff');
    R(hx - 2, fy - 9, 22, 7, '#f2b88a'); R(hx - 2, fy - 3, 22, 1, '#d99a6c'); for (const j of [3, 8, 13]) R(hx + j, fy - 9, 1, 6, '#d99a6c'); // 주먹 마디
    R(hx - 2, fy - 2, 5, 6, '#f2b88a'); R(hx - 2, fy + 3, 5, 1, '#d99a6c'); R(hx - 1, fy + 2, 3, 1, '#ffe0c8'); // 검지 + 손톱
    if (pushed && !still) { const a = 1 - k(1400, 1700); g.globalAlpha = a; for (let i = 0; i < 8; i++) { const ang = i / 8 * Math.PI * 2, r1 = 16 + k(1400, 1700) * 6; R(cx + Math.cos(ang) * r1, by - 2 + Math.sin(ang) * r1 * .5, 3, 1, '#ffd23f'); } g.globalAlpha = 1; } // 꾹 눌릴 때 번쩍
  }
  g.restore();
}
function guardEyes(open, flash) { // 컷인 칸 (x 24~120): 경비 아저씨 얼굴. 모자, 휙 넘긴 금발, 하얀 눈가, 실눈(open 이면 번쩍 뜬 파란 눈, flash 는 번쩍 빛 투명도)
  {
    const HL = '#fff3a8', HS = '#d6a83a', HA = '#f4d35e';
    R(24, 64, 96, 32, '#f2b88a');
    R(24, 64, 96, 6, '#1f2a48'); R(30, 64, 84, 1, '#33457a'); R(68, 65, 8, 4, '#ffd23f'); R(70, 66, 4, 2, '#fff3a8'); R(24, 70, 96, 2, '#111827'); // 모자 + 금색 배지 + 챙
    R(24, 72, 96, 4, HA); for (let i = 0; i < 9; i++) R(28 + i * 10, 76, 7, 1 + (i % 3 === 0), HA); R(100, 72, 20, 6, HA); R(108, 78, 12, 2, HA); // 오른쪽으로 넘긴 금발
    R(30, 73, 40, 1, HL); R(76, 74, 30, 1, HL); R(40, 77, 50, 1, HS);
    for (const ex of [38, 84]) { // 하얀 눈가 + 옅은 눈썹 + 눈
      R(ex - 2, 80, 26, 8, '#f8dcc0'); R(ex, 79, 20, 1, HS);
      if (open) { R(ex + 2, 82, 18, 4, '#ffffff'); R(ex + 8, 82, 5, 4, '#1f3f8f'); R(ex + 9, 83, 3, 2, EYE); R(ex + 10, 82, 1, 1, '#ffffff'); R(ex, 81, 22, 1, EYE); } // 번쩍 뜬 눈 (파란 눈동자)
      else R(ex + 2, 84, 18, 1, EYE); // 실눈
    }
    R(66, 88, 8, 2, '#c98a5c'); R(34, 90, 6, 2, '#e8a07a'); R(100, 90, 6, 2, '#e8a07a'); R(64, 93, 12, 2, '#c8645c'); R(68, 93, 4, 1, '#7a2a2a'); // 콧날, 볼, 오므린 입
    if (flash > 0) { g.globalAlpha = flash; for (const ex of [38, 84]) { R(ex + 11, 77, 1, 11, '#ffffff'); R(ex + 6, 83, 11, 1, '#ffffff'); } g.globalAlpha = 1; } // 번쩍
  }
}
function drawCallInText() { // 띠 오른쪽 대사 (글자 캔버스)
  const t = now - callIn.t0; if (t < 150 || t >= 2000) return;
  const k = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), bx = (k(150, 350) - 1) * W + k(1800, 2000) * W;
  g.save(); g.translate(bx * S, 0); g.clearRect(0, 62 * S, W * S, 36 * S); // 띠 위에 겹친 이름표·말풍선은 지운다 (띠가 맨 앞)
  g.font = `900 56px "Arial Black", Impact, ${FONT}`; const w = g.measureText(callIn.line).width, sc = Math.min(1, 760 / w);
  g.translate(222 * S, 80 * S); g.scale(sc, sc);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#0b1330'; g.strokeText(callIn.line, 0, 0); g.fillStyle = '#ffd23f'; g.fillText(callIn.line, 0, 0);
  g.restore();
}

// ───────── 징징괄괄 (최종 빌런: 징징이 + 괄괄이 합체, 11-30 사용자 설계) ─────────
// 방문 차례에 15% 로 둘이 같이 들어와 한 자리에서 만난다 → 서로 녹아 검은 점액 → 머리 둘(원래 크기, V자로 기움)이 튀어나오고 2배 괴물 몸이 된다 (약 4초)
// 한 자리에서 2~3발씩, 5초마다(?chatty 2초) 징징이 입으로 똥 미사일을 쏜다. 터진 자리에 똥 5~8개 + 화면에 얼룩. 패싸움은 되지만 직원들을 튕겨 낸다.
// 똥 미사일을 25발(?chatty 16발) 쏘면(사무실 초토화, 똥 100개 넘게) 미화이모와 경비 아저씨가 같이 와서 합동 오의 "역류 대청소". 둘 다 도착한 뒤 시간표(ms):
// 300 반반 컷인 / 2000 대걸레를 머리 위로 돌려 바닥 똥을 전부 빨아들여 덩어리로 / 3000 버튼 기둥 / 4800 꾹 → 덩어리가 미사일로 날아가 두 입으로
// 5600 부풀어 오르다 / 7000 펑: 징징이·괄괄이로 갈라져 묵사발로 도망 / 9800 둘 다 퇴장. 경비 아저씨 대사는 영어
const FUSE_Q = new URLSearchParams(location.search).has('fusion'); // ?demo&chatty&fusion : 방문 차례마다 합체 (확인용)
const FZ_SPOTS = JJ_SPOTS.filter((f) => { const s = f(); return s.y >= 90 && s.x >= 60 && s.x <= 210; }); // 2배 몸이 서버실·벽에 안 걸리고 양옆(±34)에 미화이모·경비 아저씨가 설 수 있는 곳
const FZ_FULL = () => (CHATTY ? 16 : 25), FZ_GAP = () => (CHATTY ? 2000 : 5000); // FZ_FULL: 똥 미사일을 이만큼 쏘면 초토화. 똥 개수로 세면 데모에서 2~3발 만에 끝났고, 8발도 너무 빨랐다(11-30 사용자: 사무실을 많이 더럽힌 뒤에 나와야)
const FIN_NAME = ['합동 오의', '역류 대청소'];
let fusion = null; const shells = [], smears = []; // smears: 화면에 튄 똥 { x, y, r, born, s(모양 씨앗), fade } // 장면 { stage: meet|melt|rampage|fin, jj, gg, fz, M(만나는 곳), ev(지난 사건), fin }, 날아가는 똥 미사일
function spawnFusion() {
  const M = rnd(FZ_SPOTS)(), at = { x: DOOR.x, y: 46, aisle: A_TOP };
  const jj = new Person('jj', '🗣️ 징징이', 'jj', at), gg = new Person('gg', '📢 괄괄이', 'gg', { ...at, x: DOOR.x + 6 });
  jj.look = { ...JJ_LOOK }; gg.look = { ...GG_LOOK }; jj.phase = gg.phase = 'fuse'; gg.speed = SPEED;
  jj.goTo({ ...M, x: M.x - 8 }); gg.goTo({ ...M, x: M.x + 8 }); jj.say(rnd(LINES.jj.callGg), 2200);
  const fz = new Person('fz', '👹 징징괄괄', 'fz', M); fz.speed = 30; fz.phase = 'roam';
  fusion = { stage: 'meet', jj, gg, fz, M, ev: new Set() };
  for (const q of people) if ((q.kind === 'cleaner' || q.kind === 'guard') && !q.leaving) { q.phase = 'out'; q.task = null; q.say(q.kind === 'guard' ? 'Nope. Not my shift.' : '어머 저게 뭐야!!', 1800); q.leave(); } // 와 있던 사람은 기겁해서 나간다 (마지막에 같이 온다)
  visitorIn(jj, '👹 징징이·괄괄이 동시 출현!', '둘이 같이 왔다…');
  setTimeout(() => { if (fusion?.gg !== gg) return; people.push(gg); openDoor(); shakeUntil = now + 300; gg.say(rnd(LINES.gg.follow), 2000); }, 1500); // 1.5초 뒤 따라 들어온다 (같이 들어오면 겹친다)
}
function fusionTick() {
  const F = fusion; if (!F) return;
  const once = (key, t, ms, f) => { if (t >= ms && !F.ev.has(key + ms)) { F.ev.add(key + ms); f(); } };
  if (F.stage === 'meet') { // 둘 다 만나는 자리에 서면 마주 보고 한마디씩 → 녹기 시작
    const { jj, gg } = F;
    if (jj.gone || gg.gone) { fusion = null; return; }
    if (jj.path.length || gg.path.length || !people.includes(gg)) return;
    if (!F.greet) {
      F.greet = now; jj.dir = 'right'; gg.dir = 'left';
      jj.say(rnd(LINES.jj.fuse), 1800);
      rnd(victims())?.think(rnd(LINES.staff.fzArrive), 2200);
    }
    const t = now - F.greet;
    once('g', t, 1000, () => gg.say(rnd(LINES.gg.fuse), 1800));
    if (t < 2400) return;
    F.stage = 'melt'; F.t1 = now; jj.fuseHide = gg.fuseHide = true; shakeUntil = now + 300; return;
  }
  if (F.stage === 'melt') {
    const t = now - F.t1, at = (ms, f) => once('m', t, ms, f);
    at(700, () => rnd(victims())?.say(rnd(LINES.staff.fzMelt), 2000));
    at(2600, () => rnd(victims())?.say(rnd(LINES.staff.fzDone), 2200));
    at(4000, () => {
      F.stage = 'rampage'; F.jj.gone = F.gg.gone = true; people.push(F.fz);
      F.fz.say('괄괄괄! 으하하하하!', 2400); shakeUntil = now + 700;
      victims().forEach((v) => { if (Math.random() < .6) v.feel('shock', 2500); });
    });
    return;
  }
  if (F.stage === 'fin') finTick(F, once);
}
function fzStep(p) { // 걷는 중이 아닐 때만 불린다
  if (p.phase !== 'roam') return; // caught(패싸움 중)·fin(합동 오의)
  if ((p.fired || 0) >= FZ_FULL() && !shells.length) return fzFinale(p); // 다 쏘고 마지막 발이 떨어진 뒤
  if (!p.nextShot) { p.nextShot = now + 1000; p.shots = 2 + Math.floor(Math.random() * 2); p.dir = 'down'; return; } // 도착: 한 자리에서 2~3발
  if (now < p.nextShot) return;
  if (p.shots-- > 0 && (p.fired || 0) < FZ_FULL()) { p.fired = (p.fired || 0) + 1; fireShell(p); p.nextShot = now + FZ_GAP(); return; }
  p.nextShot = 0; p.goTo(rnd(FZ_SPOTS)());
}
function fireShell(p) { // 징징이 입(왼쪽 머리)에서 똥 미사일, 괄괄이 입은 고함. 반은 직원을 직접 노리고, 반은 사무실 아무 데나 (서버실 포함)
  const sx = p.x - 6, sy = p.y - 15, vs = victims(), v = vs.length && Math.random() < .5 ? rnd(vs) : null;
  const t = v ? { x: v.x, y: v.y } : { x: 10 + Math.random() * 300, y: 52 + Math.random() * 122 };
  shells.push({ sx, sy, tx: t.x, ty: t.y, v, born: now, dur: 600 + Math.hypot(t.x - sx, t.y - sy) * 5 });
  p.mouthUntil = p.shoutUntil = now + 600; p.say(rnd(LINES.fusion.shot), 1400); shakeUntil = now + 150;
}
function shellTick() {
  for (let i = shells.length - 1; i >= 0; i--) {
    const m = shells[i]; if (now - m.born < m.dur) continue;
    shells.splice(i, 1); boomAt(m.tx, m.ty - 3);
    spray(m.tx, m.ty - 3, 24, 45, 70, m.ty, ['#6b4423', '#8a5a32', '#a8784a']);
    for (let j = 5 + Math.floor(Math.random() * 4); j > 0; j--) { // 사방에 똥
      const x = Math.max(8, Math.min(312, m.tx + Math.random() * 36 - 18)), y = Math.max(50, Math.min(176, m.ty + Math.random() * 16 - 8));
      dung.push({ x, y, aisle: nearAisle(y, x), born: now });
    }
    while (dung.length > 120) dung.shift(); // 사무실이 똥밭이 되게 많이 남긴다 (합동 오의가 한 번에 걷어 간다)
    if (m.v && !m.v.gone) { m.v.feel('angry', 3500); m.v.say(rnd(LINES.staff.fzHitMe), 2000); } // 직접 맞은 직원
    for (const v of victims()) if (v !== m.v && Math.hypot(v.x - m.tx, v.y - m.ty) < 50) { v.feel('shock', 2000); if (Math.random() < .5) v.say(rnd(LINES.staff.fzHit), 1800); }
    if (Math.random() < .6) { smears.push({ x: 20 + Math.random() * 280, y: 15 + Math.random() * 140, r: 6 + Math.random() * 7, born: now, s: Math.random() * 100 }); if (smears.length > 22) smears.shift(); } // 화면에도 튄다
  }
}
function drawSmears() { // 화면(유리)에 튄 똥: 울퉁불퉁한 얼룩 + 튄 방울 + 천천히 흘러내리는 줄. 합동 오의 때 빨려 나가며 사라진다
  for (const m of smears) {
    const fade = m.fade ? Math.max(0, 1 - (now - m.fade) / 800) : 1; if (!fade) continue;
    const r = Math.round(m.r), X = Math.round(m.x), Y = Math.round(m.y), L = Math.min(14, (now - m.born) / 350);
    g.globalAlpha = .82 * fade;
    for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy) * (.75 + .25 * Math.sin(m.s + dy * 1.7))); R(X - w, Y + dy, w * 2 + 1, 1, '#6b4423'); }
    for (let i = 0; i < 6; i++) { const a = m.s + i * 1.1, d = r + 2 + (i % 3) * 2; R(Math.round(X + Math.cos(a) * d), Math.round(Y + Math.sin(a) * d), 1 + (i % 2), 1, '#7a4f2a'); }
    for (let i = 0; i < 3; i++) R(X + Math.round((i - 1) * r * .5), Y + r - 1, 1, Math.max(1, Math.round(L * (.4 + ((m.s * (i + 1)) % 1) * .6))), '#5a3a1e');
    R(X - Math.round(r / 2), Y - Math.round(r / 2), 2, 1, '#a8784a');
  }
  g.globalAlpha = 1;
}
function drawShells() { // 똥 미사일: 갈색 몸통 + 빨간 머리·날개 + 꽁무니 불꽃, 포물선
  for (const m of shells) {
    const q = Math.min(1, (now - m.born) / m.dur), d = Math.sign(m.tx - m.sx) || 1;
    if (q < .12) continue; // 막 나올 땐 입(얼굴)을 가리지 않게
    const X = Math.round(m.sx + (m.tx - m.sx) * q), Y = Math.round(m.sy + (m.ty - m.sy) * q - Math.sin(q * Math.PI) * 30);
    g.save(); g.translate(X * S, Y * S); g.scale(2, 2); g.translate(-X * S, -Y * S); // 작으면 안 보여서 2배
    R(X - 2, Y - 1, 5, 3, '#7a4f2a'); R(X - 1, Y - 2, 3, 1, '#8a5a32'); R(X + d * 3, Y, 1, 1, '#e0383e'); R(X - d * 3, Y - 2, 1, 1, '#c0262d'); R(X - d * 3, Y + 2, 1, 1, '#c0262d');
    if (!RM.matches) { R(X - d * (4 + Math.floor(Math.random() * 2)), Y, 2, 1, '#ff9a1f'); R(X - d * 4, Y, 1, 1, '#ffe14d'); }
    g.restore();
  }
}
function fzFinale(p) { // 사무실이 똥밭: 미화이모와 경비 아저씨가 같이 달려온다
  const F = fusion; F.stage = 'fin'; p.phase = 'fin'; p.path = []; p.dir = 'down'; p.say('으하하 괄괄! 다 똥밭이다!', 2200);
  const side = (dx) => ({ x: p.x + dx, y: p.y, aisle: p.aisle });
  const cl = people.find((q) => q.kind === 'cleaner' && !q.leaving) || (spawnCleaner(), people.at(-1));
  const gd = people.find((q) => q.kind === 'guard' && !q.leaving) || newGuard();
  cl.phase = gd.phase = 'fin'; cl.target = cl.victim = null; gd.task = null; cl.speed = 70; gd.speed = 90;
  cl.goTo(side(-34)); gd.goTo(side(34)); cl.say('이게 다 뭐야!!', 2200); gd.say('What in the…', 2200);
  F.fin = { t0: now, cl, gd };
  NATIVE?.call('Office.Notify', '🧹👮 합동 출동!', '미화이모와 경비 아저씨가 왔다', '').catch(() => {});
}
function finTick(F, once) {
  const { fz } = F, f = F.fin, { cl, gd } = f;
  if (!f.fight) { // 둘 다 도착할 때까지 (12초 넘게 걸리면 그 자리로 옮긴다)
    if ((cl.path.length || gd.path.length) && now - f.t0 < 12000) return;
    cl.path = []; gd.path = []; cl.x = fz.x - 34; cl.y = gd.y = fz.y; gd.x = fz.x + 34;
    f.fight = now; cl.dir = 'right'; gd.dir = 'left';
    return;
  }
  if (!f.ready) return fightTick(f, fz, cl, gd, now - f.fight, (ms, fn) => once('x', now - f.fight, ms, fn));
  const t = now - f.ready, at = (ms, fn) => once('f', t, ms, fn);
  if (t >= 2000 && t < 4800) { cl.pressUntil = now + 100; shakeUntil = Math.max(shakeUntil, now + 60); } // 대걸레 돌리는 동안 팔을 들고, 회오리에 화면이 계속 떤다
  if (t >= 5600 && t < 7000) { fz.swell = Math.min(1, (t - 5600) / 1400); shakeUntil = Math.max(shakeUntil, now + 60); } // 부푸는 동안도
  for (const ms of [7140, 7280, 7420, 7600, 7780]) at(ms, () => boomAt(f.bx + Math.random() * 50 - 25, f.by - 4 - Math.random() * 34)); // 연쇄 폭발
  at(2000, () => { // 바닥의 똥·피 자국을 전부 걷어 간다 (그림은 drawFin 이 날린다)
    f.B = { x: cl.x, y: cl.y - 30 };
    const all = dung.splice(0); f.balls = all.map((d, i) => ({ ...d, at: 2000 + i / Math.max(1, all.length) * 1600 }));
    cl.say('싹 다 빨아들여 주마!!', 2000); smears.forEach((m) => { m.fade = now; }); // 화면에 튄 것도 같이
  });
  at(2700, () => rnd(victims())?.say(rnd(LINES.staff.finSuck), 2200));
  at(3000, () => { pillar = { x: gd.x + 9, y: gd.y, born: now, sinkAt: 0 }; shakeUntil = now + 400; gd.say('Lock and load.', 1600); });
  at(4400, () => cl.say('경비 양반, 지금!!', 1600));
  at(4800, () => { gd.pressUntil = now + 900; pillar.pressedAt = now; shakeUntil = now + 400; gd.say('Return to sender!', 1800); });
  at(5600, () => { fz.mouthUntil = fz.shoutUntil = now + 1400; fz.say('웁…!!', 1400); shakeUntil = now + 300; rnd(victims())?.say(rnd(LINES.staff.finIn), 2000); });
  at(6300, () => fz.say('괄… 웁… 으하…', 1200));
  at(7000, () => { // 펑: 갈라져서 둘로, 묵사발이 돼 도망
    const x = fz.x, y = fz.y; f.bx = x; f.by = y; fz.gone = true; shakeUntil = now + 1600;
    boomAt(x, y - 18); boomAt(x - 10, y - 28); boomAt(x + 10, y - 10);
    spray(x, y - 18, 170, 150, 170, y, ['#6b4423', '#8a5a32', '#a8784a', '#0e0e16', '#0e0e16']);
    victims().forEach((v) => v.feel('shock', 2500));
    f.down = [['jj', -1], ['gg', 1]].map(([kind, sg]) => { // 둘이 제멋대로 튕겨 나가 아무렇게나 쓰러진다 (11-30 사용자: 나란히 말고 멋대로, 쓰러져 있다가 사과하고 간다)
      const q = new Person(kind, kind === 'jj' ? '🗣️ 징징이' : '📢 괄괄이', kind, { x, y, aisle: fz.aisle });
      q.look = { ...(kind === 'jj' ? JJ_LOOK : GG_LOOK) }; q.beat = true; q.phase = 'down'; q.feel('shock', 3000);
      people.push(q);
      const an = (sg < 0 ? Math.PI : 0) + (Math.random() - .5) * 2.2, v = 320 + Math.random() * 120; // 서로 반대쪽 어딘가로, 아주 세게 (px/초)
      return { q, x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v * .7, v0: v, last: now, hop: 0, rot: 0, spin: Math.random() < .5 ? -1 : 1,
        lie: (Math.random() < .5 ? -1 : 1) * (.8 + Math.random() * .7) }; // 누운 각도도 제각각 (왼쪽·오른쪽, 45~85도)
    });
  });
  if (f.down && t < 10900) for (const d of f.down) { // 사무실 벽마다 튕기며 날아다니다(점점 느려짐) → 쿵, 아무렇게나 누움 / 9.7초 누운 채 사과 / 10.6~10.9초 일어남
    const q = d.q, up = Math.max(0, (t - 10600) / 300);
    if (!d.landed) {
      const sp = bounceStep(d, q);
      if (sp < 18 || t > 9200) { d.landed = true; q.x = d.x; q.y = d.y; d.rot = 0; q.aisle = nearAisle(q.y, q.x); shakeUntil = Math.max(shakeUntil, now + 150); poofs.push({ x: q.x, y: q.y - 2, born: now }); }
    } else q.lieA = d.lie * (1 - up);
  }
  at(9700, () => f.down?.forEach(({ q }) => q.say(q.kind === 'jj' ? '죄송합니다… 다시는 안 그럴게요…' : '…죄송합니다. 조용히 살겠습니다', 2600)));
  at(10900, () => f.down?.forEach(({ q }) => { q.lieA = 0; q.phase = 'out'; q.speed = 70; q.leave(); }));
  at(7700, () => { const vs = victims().sort(() => Math.random() - .5); vs[0]?.say(rnd(LINES.staff.finClap), 2400); vs.slice(1, 4).forEach((v) => v.say('👏👏', 1800)); });
  at(8400, () => gd.say(rnd(LINES.guard.fin), 2200));
  at(11000, () => cl.say(rnd(LINES.cleaner.finBye), 2200));
  at(11600, () => { if (pillar) pillar.sinkAt = now; gd.phase = 'out'; gd.nextHit = now + 600; gd.speed = SPEED; cl.phase = 'next'; cl.speed = 38; });
  at(12200, () => { fusion = null; smears.length = 0; });
  { // 카메라: 덩어리가 두 입에 박히는 순간부터 얼굴을 확대(꿀꺽 → 부풀기), 터지는 순간 원래대로 (draw 가 쓴다)
    const zi = t < 5300 ? 0 : t < 5600 ? (t - 5300) / 300 : t < 7000 ? 1 : 0;
    f.cam = { x: fz.x, y: fz.y - 14, z: 1 + zi * (.6 + (t >= 6300 && t < 7000 ? (t - 6300) / 700 * .3 : 0)) };
  }
}
// 합동 오의 전 맞대결 (11-30 사용자: 오자마자 필살기 말고 각자 칼로 난도질 → 끄떡없음 → 결국 힘을 합친다). 시간(ms, 둘 다 도착한 뒤):
// 0 칼을 뽑는다 / 600~3000 미화이모가 붙어서 장검 난도질 / 3000~5400 경비 아저씨가 붙어서 단검 난도질 / 5400 징징괄괄이 팔을 휘둘러
// 5600 둘 다 튕겨 나가 쓰러짐 / 6600 일어나 제자리로 / 6800~7800 "혼자선 안 되겠어요" → "힘을 합칩시다!!" / 8000 합동 오의 시작(f.ready)
function fightTick(f, fz, cl, gd, t, at) {
  const k = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  if (t < 3200) cl.x = fz.x - 34 + 20 * (t < 800 ? k(600, 800) : 1 - k(2600, 3000)); // 붙었다 물러난다
  if (t >= 3000 && t < 5600) gd.x = fz.x + 34 - 20 * (t < 3200 ? k(3000, 3200) : 1 - k(5000, 5400));
  if ((t >= 800 && t < 2600) || (t >= 3200 && t < 5000)) shakeUntil = Math.max(shakeUntil, now + 50);
  if (t >= 5600 && t < 6600) for (const [p, sg] of [[cl, -1], [gd, 1]]) { const a = k(5600, 6000), up = k(6400, 6600); p.x = fz.x + sg * (34 + 16 * a); p.y = fz.y - Math.sin(a * Math.PI) * 10; p.lieA = sg * 1.1 * (up > 0 ? 1 - up : a); }
  at(0, () => { cl.say('이 망할 것들!! 칼 맛 좀 봐라!', 1800); gd.say('Stand back, folks.', 1800); });
  at(900, () => cl.say('토막을 내 주마!!', 1400));
  at(1700, () => fz.say('으하하 간지럽다 괄괄!', 1600));
  at(2100, () => rnd(victims())?.say(rnd(LINES.staff.slash), 1800));
  at(2700, () => cl.say('뭐야… 흠집 하나 없어?!', 1600));
  at(3100, () => gd.say('My turn.', 1200));
  at(3600, () => gd.say('Eat steel!!', 1400));
  at(4300, () => fz.say('괄괄괄! 시원하다 더 해 봐!', 1600));
  at(4700, () => rnd(victims())?.say(rnd(LINES.staff.slashFail), 1800));
  at(5100, () => gd.say('Not even a scratch…', 1600));
  at(5400, () => fz.say('이제 내 차례다 으하하 괄괄!!', 1600));
  at(5600, () => { shakeUntil = now + 500; cl.say('아이고!!', 1200); gd.say('Argh!', 1200); rnd(victims())?.say('둘 다 날아갔어!!', 1800); });
  at(6600, () => { cl.lieA = gd.lieA = 0; cl.y = gd.y = fz.y; cl.path = [{ x: fz.x - 34, y: fz.y }]; gd.path = [{ x: fz.x + 34, y: fz.y }]; });
  at(6800, () => cl.say('경비 양반… 혼자선 안 되겠어요', 1800));
  at(7300, () => gd.say('Then we do it together, ma\'am.', 1800));
  at(7800, () => cl.say('힘을 합칩시다!!', 1400));
  if (t >= 8000 && !cl.path.length && !gd.path.length) { f.ready = now; cl.dir = 'right'; gd.dir = 'left'; }
}
function flurry(cx, cy, seed, col) { // 난도질: 80ms 마다 새로 긋는 칼빛 셋 + 쇠에 부딪힌 듯한 불똥 (끄떡없는 몸)
  const n = Math.floor(now / 80), r = (i, a) => { const v = Math.sin((n * 3 + i) * 12.9898 + seed * 4.1 + a * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < 3; i++) {
    const a = r(i, 1) * Math.PI, L = 9 + r(i, 2) * 9, x = cx + (r(i, 3) - .5) * 16, y = cy + (r(i, 4) - .5) * 14;
    line(Math.round(x - Math.cos(a) * L), Math.round(y - Math.sin(a) * L * .7), Math.round(x + Math.cos(a) * L), Math.round(y + Math.sin(a) * L * .7), i ? '#ffffff' : col);
    for (let j = 0; j < 4; j++) R(Math.round(x + (r(i, 5 + j) - .5) * 10), Math.round(y + (r(i, 9 + j) - .5) * 10), 1, 1, j % 2 ? '#ffd23f' : '#fff6b0');
  }
}
function drawFight(F) {
  const { fz } = F, f = F.fin, { cl, gd } = f, t = now - f.fight, still = RM.matches;
  const blade = (p, sg, len, col, fast) => { // 앞손에 든 칼 (난도질할 땐 빠르게 휘두른다)
    const hx = Math.round(p.x) + sg * 4, hy = Math.round(p.y) - 8, a = fast && !still ? Math.sin(now / 35) * 1.3 : -.5;
    line(hx, hy, hx + Math.round(Math.cos(a) * len) * sg, hy + Math.round(Math.sin(a) * len), col); R(hx, hy, 1, 1, p.look.skin);
  };
  if (t < 5600) { blade(cl, 1, 13, '#dfe7f0', t >= 800 && t < 2600); blade(gd, -1, 8, '#c3cad6', t >= 3200 && t < 5000); }
  if (!still && t >= 800 && t < 2600) flurry(fz.x - 4, fz.y - 12, 1, '#ff6fb0');
  if (!still && t >= 3200 && t < 5000) flurry(fz.x + 4, fz.y - 12, 7, '#ffd23f');
  if (!still && t >= 5400 && t < 5800) { // 양팔 휘두르기
    const q = (t - 5400) / 400; g.globalAlpha = 1 - q; g.strokeStyle = '#ffffff'; g.lineWidth = 3 * S;
    for (const [a0, a1] of [[Math.PI * .75, Math.PI * 1.25], [-Math.PI * .25, Math.PI * .25]]) { g.beginPath(); g.arc(fz.x * S, (fz.y - 10) * S, (20 + q * 14) * S, a0, a1); g.stroke(); }
    g.globalAlpha = 1;
  }
}
function drawFz(p) { // 징징괄괄: 괴물 몸뚱이 하나(보통 몸의 2배)에 징징이(왼쪽)·괄괄이(오른쪽) 머리를 원래 크기로 나란히 얹는다 (11-30 사용자). 부풀면 더 커진다
  const D = p.parts ||= [new Person('fz-jj', '', 'jj', p), new Person('fz-gg', '', 'gg', p)];
  D[0].look = JJ_LOOK; D[1].look = GG_LOOK;
  const fx = Math.round(p.x), fy = Math.round(p.y), sw = p.swell || 0, wob = RM.matches ? 0 : Math.sin(now / 45) * .08 * sw;
  const walk = p.path.length > 0, st = walk ? Math.floor(p.walkT * 6) % 2 : -1, ty = fy - 16 + (st === 1 ? 1 : 0); // ty: 몸통 꼭대기 (쿵쿵 걸으면 들썩)
  /* 몸은 검은 공생체 괴물(베놈 오마쥬, 11-30 사용자): 윤기 나는 검은 근육 덩치 + 꿈틀대는 촉수 + 흰 발톱. 거미 문양 같은 원작 고유 표시는 넣지 않는다 */
  const B0 = '#0e0e16', B1 = '#232838', B2 = '#3e4a6c', B3 = '#a8bce0', CL = '#ecedf4', still = RM.matches;
  g.save(); g.translate(fx * S, fy * S); g.scale(1 + sw * .5 + wob, 1 + sw * .2 - wob); g.translate(-fx * S, -fy * S);
  g.globalAlpha = .3; R(fx - 15, fy, 30, 1, '#000'); g.globalAlpha = 1;
  for (let i = 0; i < 4; i++) { // 등에서 뻗어 꿈틀대는 촉수 (끝이 위로 말린다)
    const sg = i < 2 ? -1 : 1, by = ty + 2 + (i % 2) * 4;
    for (let j = 1; j <= 7; j++) R(fx + sg * (11 + j), Math.round(by - j * .6 + (still ? 0 : Math.sin(now / 180 + j * .9 + i * 1.7) * 1.6)), 1, 1 + (j < 4), j === 7 ? B2 : B0);
  }
  for (const [lx, up] of [[fx - 9, st === 0], [fx + 3, st === 1]]) { const ly = fy - 5 - (up ? 1 : 0); R(lx, ly, 6, 5, B0); R(lx, ly, 1, 4, B2); R(lx - 1, ly + 4, 8, 1, B0); R(lx - 1, ly + 5, 1, 1, CL); R(lx + 3, ly + 5, 1, 1, CL); R(lx + 6, ly + 5, 1, 1, CL); } // 짧고 굵은 다리 + 발톱
  const HW = [9, 11, 13, 14, 14, 13, 12, 12, 11, 10, 10, 9]; // 몸통 줄별 반폭: 넓은 어깨에서 아래로 좁아지는 구부정한 덩치
  HW.forEach((w, i) => { R(fx - w, ty + i, w * 2, 1, B0); R(fx - w, ty + i, 1, 1, B1); });
  R(fx - 9, ty + 4, 8, 1, B1); R(fx + 1, ty + 4, 8, 1, B1); R(fx - 8, ty + 5, 6, 1, B1); R(fx + 2, ty + 5, 6, 1, B1); // 가슴 근육 윤곽
  R(fx, ty + 6, 1, 5, B1); for (const ay of [7, 9]) { R(fx - 4, ty + ay, 3, 1, B1); R(fx + 2, ty + ay, 3, 1, B1); } // 복근
  R(fx - 12, ty + 2, 4, 1, B2); R(fx - 13, ty + 3, 2, 2, B2); R(fx - 11, ty + 2, 1, 1, B3); R(fx + 8, ty + 2, 3, 1, B2); R(fx - 7, ty + 4, 2, 1, B2); R(fx + 3, ty + 4, 2, 1, B2); R(fx - 6, ty + 4, 1, 1, B3); // 광택
  for (const [ax, sg] of [[fx - 17, -1], [fx + 14, 1]]) { // 땅에 닿을 듯 긴 팔 (걸으면 번갈아 흔든다) + 흰 발톱 세 개 + 뚝뚝 떨어지는 점액
    const ay = ty + 3 + (st < 0 ? 0 : (st === 0) === (sg < 0) ? -1 : 1);
    R(ax, ay, 3, 9, B0); R(sg < 0 ? ax : ax + 2, ay, 1, 8, B2); R(ax - 1, ay + 9, 5, 3, B0); R(ax - 1, ay + 12, 1, 2, CL); R(ax + 1, ay + 12, 1, 2, CL); R(ax + 3, ay + 12, 1, 2, CL);
    if (!still) { const k = (now / 900 + (sg > 0 ? .5 : 0)) % 1; R(ax + 1, ay + 12 + Math.round(k * 4), 1, 1 + (k < .5), B1); }
  }
  D[0].bubble = now < (p.mouthUntil || 0) ? { text: '', until: p.mouthUntil } : null; D[1].shoutUntil = p.shoutUntil; // 입 벌리기
  for (const [q, nx, ny, a] of [[D[0], fx - 6, ty + 1, -.3], [D[1], fx + 6, ty, .24]]) { // 머리 (원래 크기): 비좁아서 서로 바깥으로 기운 V자. 사람 그림에서 머리 줄만 잘라 목 위에 돌려 얹는다
    q.x = nx; q.y = ny + 7; q.path = p.path; q.dir = p.dir === 'up' ? 'down' : p.dir; q.walkT = p.walkT; // 위로 걸어도 얼굴은 앞 (뒤통수 둘은 알아볼 수 없다)
    R(nx - 2, ny - 1, 4, 3, B0); // 목을 감싼 검은 점액
    g.save(); g.translate(nx * S, ny * S); g.rotate(a); g.translate(-nx * S, -ny * S);
    g.beginPath(); g.rect((nx - 12) * S, (q.y - 26) * S, 24 * S, 19 * S); g.clip(); drawPerson(q); g.restore();
  }
  g.restore();
}
function slime(cx, by, w, h, a) { // 검은 점액 덩어리(공생체): 바닥이 평평한 반타원, 출렁이고 속에서 두 사람 색이 소용돌이
  const still = RM.matches, H = Math.max(1, Math.round(h));
  g.globalAlpha = a;
  for (let dy = 0; dy < H; dy++) {
    const r = w / 2 * Math.sqrt(1 - (dy / (H + 1)) ** 2) * (1 + (still ? 0 : .07 * Math.sin(now / 110 + dy * .7)));
    const x0 = Math.round(cx - r), x1 = Math.round(cx + r);
    R(x0, by - dy, x1 - x0, 1, '#0e0e16'); R(x0, by - dy, 1, 1, '#3e4a6c');
  }
  if (H > 4) {
    R(Math.round(cx - w / 4), Math.round(by - H * .7), 3, 1, '#a8bce0'); R(Math.round(cx - w / 4) - 1, Math.round(by - H * .6), 1, 2, '#3e4a6c');
    const C = [JJ_LOOK.shirt, GG_LOOK.shirt, JJ_LOOK.hair, JJ_LOOK.skin, GG_LOOK.skin, '#4a3a2a'];
    for (let i = 0; i < 6; i++) { const an = (still ? 0 : now / 400) + i * 1.05; R(Math.round(cx + Math.cos(an) * w * .28), Math.round(by - H / 2 + Math.sin(an) * H * .28), 2, 1, C[i]); }
  }
  if (!still) for (let i = 0; i < 3; i++) { const kk = (now / 700 + i / 3) % 1; g.globalAlpha = a * (1 - kk); R(Math.round(cx - 6 + i * 6), Math.round(by - kk * (H + 6)), 1, 1, '#a8bce0'); }
  g.globalAlpha = 1;
}
function drawFusion() {
  const F = fusion;
  if (F.stage === 'melt') return drawMelt(F);
  if (F.stage === 'fin' && F.fin.ready) drawFin(F);
  else if (F.stage === 'fin' && F.fin.fight) drawFight(F);
}
function drawMelt(F) { // 0~1.2초 서로 쪽으로 미끄러지며 녹는다 / ~2.4초 슬라임이 부푼다 / ~3.6초 머리 둘이 솟고 몸이 올라온다 / ~4초 슬라임이 발밑 웅덩이로
  const t = now - F.t1, k = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), M = F.M, fz = F.fz;
  if (t < 1200) for (const [p, d] of [[F.jj, 1], [F.gg, -1]]) {
    const m = k(0, 1200), px = p.x * S, py = p.y * S;
    g.save(); g.translate(px + d * m * 8 * S, py); g.scale(1 + m * .5, 1 - m * .8); g.translate(-px, -py);
    p.fuseDrawing = true; drawPerson(p); p.fuseDrawing = false; g.restore();
  }
  if (t >= 2400) { // 바닥 아래로 내려간 부분은 잘라 낸다
    const e = 1 - (1 - k(2400, 3600)) ** 2, y0 = fz.y;
    g.save(); g.beginPath(); g.rect(0, 0, W * S, (M.y + 1) * S); g.clip();
    fz.y = M.y + Math.round((1 - e) * 26); drawFz(fz); fz.y = y0; g.restore();
  }
  if (t < 600) return;
  const q1 = k(600, 1200), q4 = k(3200, 4000);
  slime(M.x, M.y, 14 + 16 * q1 + 10 * q4, (3 + 5 * q1 + 14 * k(1200, 2400)) * (1 - q4), t < 1200 ? q1 : 1 - q4 * .5);
}
const SUCK = 1100; // 합동 오의: 똥 하나가 소용돌이를 타고 덩어리까지 가는 시간(ms). 출발은 2000~3600 에 나눠서 → 4700 까지 다 들어간다 (4800 발사 전)
function dungBall(x, y, r) { // 빨아들인 똥 덩어리 + 냄새
  const n = Math.max(1, Math.round(r)), X = Math.round(x), Y = Math.round(y);
  for (let dy = -n; dy <= n; dy++) { const w = Math.round(Math.sqrt(n * n - dy * dy)); R(X - w, Y + dy, w * 2 + 1, 1, dy < -n / 2 ? '#a8784a' : dy < n / 3 ? '#7a4f2a' : '#5a3a1e'); }
  R(X - Math.round(n / 2), Y - Math.round(n / 2), 1, 1, '#d8b080');
  if (!RM.matches) { for (let i = 0; i < 3; i++) { const kk = (now / 600 + i / 3) % 1; g.globalAlpha = 1 - kk; R(X - n + i * n, Math.round(Y - n - 2 - kk * 6), 1, 2, '#8fbf5a'); } g.globalAlpha = 1; }
}
function drawFin(F) {
  const { fz } = F, f = F.fin, { cl, gd } = f, t = now - f.ready, k = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), still = RM.matches;
  const dim = Math.max(Math.min(k(0, 300), 1 - k(1900, 2200)) * .6, t < 7000 ? k(2200, 2600) * .4 : (1 - k(7000, 7700)) * .4); // 컷인 때 진하게, 오의 내내 조금 어둡게 (셋만 밝게)
  if (dim > 0) { g.globalAlpha = dim; R(0, 0, W, H, '#05030a'); g.globalAlpha = 1; if (!fz.gone) drawPerson(fz); drawPerson(cl); drawPerson(gd); if (pillar) drawPillar(); }
  if (t < 4800 && !still) for (const [p, c1, c2] of [[cl, '#ff6fb0', '#ffd1e6'], [gd, '#ffd23f', '#fff3a8']]) { // 두 사람 몸에서 기운이 불꽃처럼 피어오른다 (분홍·금색)
    const a = Math.min(1, t / 400);
    for (let i = 0; i < 18; i++) { const q = (now / 650 + i / 18) % 1; g.globalAlpha = (1 - q) * .85 * a; R(Math.round(p.x + Math.sin(i * 2.3 + now / 180) * (5 + q * 3)), Math.round(p.y - 2 - q * 28), 1, 2, i % 3 ? c1 : c2); }
    g.globalAlpha = 1;
  }
  if (t >= 300 && t < 1900) { // 반반 컷인 (1.35배 큰 띠): 왼쪽 미화이모 눈, 오른쪽 경비 아저씨 얼굴, 가운데 번개 + 기술 이름 (drawFinText)
    g.save(); g.translate(Math.round((k(300, 500) - 1) * W + k(1700, 1900) * W) * S, 0); g.translate(160 * S, 80 * S); g.scale(1.35, 1.35); g.translate(-160 * S, -80 * S);
    R(-60, 62, W + 120, 36, '#1a0a26'); R(-60, 62, W + 120, 1, '#ffd23f'); R(-60, 97, W + 120, 1, '#ffd23f');
    for (let i = 0; i < 14; i++) R(((i * 53 + (still ? 0 : now * .4)) % (W + 40)) - 40, 64 + (i * 7) % 32, 18 + (i % 3) * 8, 1, '#3a1a52'); // 속도선
    for (const [ox, fn] of [[0, ougiEyes], [176, () => guardEyes(t >= 900, t >= 900 && t < 1050 && !still ? 1 - k(900, 1050) : 0)]]) {
      g.save(); g.translate(ox * S, 0); g.beginPath(); g.rect(24 * S, 64 * S, 96 * S, 32 * S); g.clip(); fn(); g.restore();
    }
    if (!still) for (const bx of [123, 197]) { let x = bx; for (let y = 63; y < 97; y += 3) { const nx = bx + Math.round(Math.sin(now / 40 + y) * 2); line(x, y, nx, y + 3, Math.floor(now / 60) % 2 ? '#ffffff' : '#ffd23f'); x = nx; } } // 칸 사이 번개
    g.restore();
  }
  if (f.balls) {
    const B = f.B, r = 1.5 + Math.sqrt(f.balls.filter((b) => t >= b.at + SUCK).length) * 1.3;
    for (const b of f.balls) if (t < b.at) drawDung(b); // 아직 안 날아간 것
    if (t < 4800) {
      if (!still && t >= 2000) { // 대걸레를 머리 위에서 프로펠러처럼 돌린다 + 큰 회오리 + 화면 끝에서 빨려 들어오는 바람
        const a = now / 50, px = Math.round(cl.x), py = Math.round(cl.y) - 21, ex = Math.round(Math.cos(a) * 9), ey = Math.round(Math.sin(a) * 3), grow = k(2000, 2800);
        for (let i = 1; i <= 3; i++) { const b = a - i * .35; g.globalAlpha = .35 - i * .1; line(px, py, px + Math.round(Math.cos(b) * 9), py + Math.round(Math.sin(b) * 3), '#e9e4d8'); } // 잔상
        g.globalAlpha = 1; line(px - ex, py - ey, px + ex, py + ey, '#c8a070'); R(px + ex - 1, py + ey - 1, 3, 2, '#e9e4d8');
        for (let arm = 0; arm < 4; arm++) for (let j = 2; j < 34; j++) { // 소용돌이 팔 넷
          const an = arm * Math.PI / 2 + j * .26 - now / 110, rr = j * 2.4 * grow;
          g.globalAlpha = .65 * (1 - j / 34); R(Math.round(B.x + Math.cos(an) * rr), Math.round(B.y + Math.sin(an) * rr * .55), 2, 1, j % 3 ? '#dfe7f0' : '#9fc8ff');
        }
        for (let i = 0; i < 22; i++) { // 바람 줄기: 사방에서 덩어리 쪽으로
          const th = i * 2.4, d = (1 - ((now / 520 + i * .37) % 1)) * 200, cx = Math.cos(th), cy = Math.sin(th) * .6;
          g.globalAlpha = .5 * grow; line(Math.round(B.x + cx * d), Math.round(B.y + cy * d), Math.round(B.x + cx * (d + 9)), Math.round(B.y + cy * (d + 9)), '#ffffff');
        }
        g.globalAlpha = 1;
      }
      for (const b of f.balls) { // 소용돌이를 타고 빨려 들어간다: 반지름은 줄고 회전은 빨라진다 (회오리 팔과 같은 방향·같은 납작함 .55)
        if (t < b.at || t >= b.at + SUCK) continue;
        const dx = b.x - B.x, dy = (b.y - B.y) / .55, r0 = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx), c = b.blood ? ['#9a0f1c', '#c8102e'] : ['#6b4423', '#a8784a'];
        const at = (q) => { const rr = r0 * (1 - q) ** 1.6, an = a0 - (1 - (1 - q) ** 2) * Math.PI * 3.5; return [B.x + Math.cos(an) * rr, B.y + Math.sin(an) * rr * .55]; };
        const q = (t - b.at) / SUCK, s = 1 - q * .6; // 가까워질수록 작아진다
        if (!still) for (let i = 4; i >= 1; i--) { const [x, y] = at(Math.max(0, q - i * .035)); g.globalAlpha = .5 - i * .1; R(Math.round(x), Math.round(y), 2, 1, c[0]); } // 잔상 꼬리
        g.globalAlpha = 1; const [x, y] = at(q), X = Math.round(x), Y = Math.round(y);
        R(X - Math.round(3 * s), Y, Math.max(2, Math.round(6 * s)), 1, c[0]); R(X - Math.round(2 * s), Y - 1, Math.max(1, Math.round(4 * s)), 1, c[1]); if (s > .6) R(X - 1, Y - 2, 2, 1, c[1]); // 똬리 똥 모양 그대로 날아간다
      }
      if (t >= 2700) dungBall(B.x, B.y, r * (1 + (still ? 0 : .1 * Math.sin(now / 55)))); // 덩어리가 꿈틀대며 커진다
    } else if (t < 5600) { // 미사일이 돼 날아가다(꽁무니 불꽃) 둘로 갈라져 두 입으로
      const mx = fz.x, my = fz.y - 15;
      if (t < 5300) {
        const q = k(4800, 5300), x = B.x + (mx - B.x) * q, y = B.y + (my - B.y) * q - Math.sin(q * Math.PI) * 16, L = Math.hypot(mx - B.x, my - B.y) || 1;
        if (!still) {
          for (let i = 0; i < 18; i++) { g.globalAlpha = .35; R(((i * 97 + now * 1.6) % (W + 60)) - 60, (i * 37) % H, 22 + (i % 3) * 10, 1, '#ffffff'); } g.globalAlpha = 1; // 속도선
          for (let i = 1; i <= 12; i++) R(Math.round(x - (mx - B.x) / L * (r + i * 1.6)), Math.round(y - (my - B.y) / L * (r + i * 1.6) + Math.random() * 4 - 2), 3 - (i > 6), 2 - (i > 8), i % 3 ? (i % 2 ? '#ffd23f' : '#ff9a1f') : '#ff4a1f'); // 긴 불꽃 꼬리
        }
        dungBall(x, y, r * 1.2);
      } else { const q = k(5300, 5600); for (const [tx, ty] of [[fz.x - 6, fz.y - 15], [fz.x + 5, fz.y - 14]]) dungBall(mx + (tx - mx) * q, my + (ty - my) * q, r * .7); }
    }
  }
  if (t >= 5600 && t < 7000 && !fz.gone && !still) { // 부풀며 몸속에서 빛줄기가 새어 나온다 (터지기 직전)
    const sw = k(5600, 7000), cx = Math.round(fz.x), cy = Math.round(fz.y) - 12;
    for (let i = 0; i < 12; i++) { const an = i * .52 + now / 400, len = Math.round((5 + sw * 46) * (.55 + .45 * Math.sin(now / 35 + i * 2))); g.globalAlpha = .45 + sw * .4; line(cx, cy, cx + Math.round(Math.cos(an) * len), cy + Math.round(Math.sin(an) * len * .7), i % 2 ? '#fff6b0' : '#ffffff'); }
    g.globalAlpha = sw * .35 * (Math.floor(now / 90) % 2); R(0, 0, W, H, '#ff3030'); g.globalAlpha = 1; // 깜빡이는 붉은 경고
  }
  if (t >= 7000 && t < 7800 && !still) { // 하늘까지 솟는 빛기둥
    const q = k(7000, 7800), w = (6 + 30 * Math.sin(Math.min(1, q * 3) * Math.PI / 2)) * (1 - q);
    g.globalAlpha = .85; R(Math.round(f.bx - w / 2), 0, Math.round(w), Math.round(f.by), '#fff6b0'); R(Math.round(f.bx - w / 5), 0, Math.max(1, Math.round(w / 2.5)), Math.round(f.by), '#ffffff'); g.globalAlpha = 1;
  }
  if (t >= 7000 && t < 7090 && !still) { g.globalCompositeOperation = 'difference'; R(0, 0, W, H, '#ffffff'); g.globalCompositeOperation = 'source-over'; } // 색 반전 한 박자
  if (t >= 7000 && t < 8000 && !still) for (const [d, c] of [[0, '#ffffff'], [140, '#ffb040'], [280, '#8a5a32']]) { // 충격파 고리 셋
    const q = k(7000 + d, 7900 + d); if (q <= 0 || q >= 1) continue;
    g.globalAlpha = 1 - q; g.strokeStyle = c; g.lineWidth = (5 - q * 4) * S; g.beginPath(); g.ellipse(f.bx * S, (f.by - 12) * S, q * 300 * S, q * 180 * S, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  }
  if (t >= 7500 && t < 9600) { g.globalAlpha = .8 * Math.min(k(7500, 7650), 1 - k(9300, 9600)); R(0, 68, W, 30, '#1a0a26'); R(0, 68, W, 1, '#ffd23f'); R(0, 97, W, 1, '#ffd23f'); g.globalAlpha = 1; } // 마무리 도장 띠 (글자는 drawFinText)
  if (!still) for (const [s, d, m] of [[500, 120, .5], [4800, 160, .8], [5600, 140, .6], [7090, 500, 1], [7500, 120, .5]]) if (t >= s && t < s + d) { g.globalAlpha = m * (1 - (t - s) / d); R(0, 0, W, H, '#ffffff'); g.globalAlpha = 1; } // 섬광
}
function drawFinText() { // 컷인 가운데 기술 이름(띠와 같이 움직이고, 띠가 다 들어온 순간 큰 글씨가 쾅 박힌다) + 끝난 뒤 "대청소 완료!!" 도장 (글자 캔버스)
  const t = now - fusion.fin.ready, k = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (t >= 300 && t < 1900) {
    g.save(); g.translate(((k(300, 500) - 1) * W + k(1700, 1900) * W) * S, 0); g.clearRect(-W * S, 55 * S, 3 * W * S, 50 * S); // 띠 위에 겹친 이름표·말풍선은 지운다
    g.translate(160 * S, 80 * S); g.scale(1.35, 1.35); g.translate(-160 * S, -80 * S); // 띠와 같이 1.35배
    g.strokeStyle = '#1a0a26'; g.fillStyle = '#ffd23f';
    for (const [s, px, y, lw, slam] of [[FIN_NAME[0], 30, 71, 7, 0], [FIN_NAME[1], 52, 87, 9, 1]]) {
      g.font = `700 ${px}px "궁서", Gungsuh, GungsuhChe, serif`; const sc = Math.min(1, 300 / g.measureText(s).width) * (1 + slam * 2.2 * (1 - k(500, 650)));
      if (slam && t < 500) continue;
      g.save(); g.translate(160 * S, y * S); g.scale(sc, sc); g.lineWidth = lw; g.strokeText(s, 0, 0); g.fillText(s, 0, 0); g.restore();
    }
    g.restore();
  }
  if (t >= 7500 && t < 9600) { // 마무리 도장: 크게 떨어져 박히고 살짝 기운다
    const sc = 1 + 2.5 * (1 - k(7500, 7680)), a = Math.min(1, 1 - k(9300, 9600));
    g.save(); g.clearRect(0, 68 * S, W * S, 30 * S); g.globalAlpha = a; g.translate(160 * S, 83 * S); g.rotate(-.05); g.scale(sc, sc);
    g.font = `900 64px "궁서", Gungsuh, GungsuhChe, serif`; g.lineWidth = 12; g.strokeStyle = '#7a0010'; g.strokeText('대청소 완료!!', 0, 0); g.fillStyle = '#ffd23f'; g.fillText('대청소 완료!!', 0, 0);
    g.restore();
  }
}

// ───────── 폭격 (경비 아저씨의 버튼) ─────────
// 시간표(실제 초): 1 군인 8명이 사방(문·양옆·아래)에서 튀어나와 괄괄이를 둘러싸고 겨눈다 / 2.8 장갑차가 들어와 포 2발 / 4 스텔스 전투기가 지나가며 폭탄 3개
// 9.2 괄괄이 → 먹다 버린 피자 / 11.2 군인·장갑차 철수 / 16 기둥이 내려가고 경비 아저씨 퇴장 (코드의 숫자는 절반 값)
const SOLDIER_FROM = [[DOOR.x, 48], [-8, 96], [-8, 150], [328, 104], [328, 160], [150, 192], [210, 192], [40, 192],
  [DOOR.x + 6, 48], [-8, 70], [-8, 124], [328, 132], [100, 192], [260, 192], [180, 192], [-8, 176]]; // 16명: 문, 양옆, 아래에서
const SOLDIER_SKIN = ['#f3c9a8', '#8a5a3c', '#e0a878', '#5c3a26', '#f6d3b8', '#a8714a', '#6e4630', '#eab890']; // 백인·흑인·라틴·아시아계 섞여서
const STRIKE_CHEER = [ // [코드 시간(실제는 2배), 대사] 군인 포위 / 폭격 / 피자 / 경비 아저씨 퇴장
  [1400, ['ㅋㅋ 드디어 걸렸네', '그러게 좀 조용히 하지', '자업자득이다']],
  [2600, ['와 속이 다 시원하다', '더! 더!', '팝콘 어디 있어?', '이 맛에 출근하지']],
  [4800, ['쌤통이다 ㅋㅋ', '피자가 훨씬 조용하네', '다음엔 미사일 쏘지 마라~', '괄괄이보다 피자가 낫다']],
  [7600, ['경비 아저씨 사랑해요!', 'Thank you, sir! ㅋㅋ']]];
function startStrike(gg) {
  const cx = gg.x, cy = gg.y, fromLeft = cx > 90;
  const soldiers = SOLDIER_FROM.map(([fx, fy], i) => {
    const outer = i % 2, a = (i >> 1) / 8 * Math.PI * 2 + outer * Math.PI / 8, rx = outer ? 62 : 38, ry = outer ? 34 : 21; // 안쪽 8명, 바깥쪽 8명 두 겹 타원 (서로 엇갈려 안 겹치게)
    let tx = Math.max(6, Math.min(314, cx + Math.cos(a) * rx)); const ty = Math.max(52, Math.min(176, cy + Math.sin(a) * ry));
    if (ty >= cy && ty < cy + 18 && Math.abs(tx - cx) < 12) { // 괄괄이 앞에 서서 가리면 옆으로 비킨다 (위·아래 끝에서 자리가 눌릴 때)
      const side = Math.abs(tx - cx) > 1 ? Math.sign(tx - cx) : (i % 4 < 2 ? -1 : 1);
      tx = cx + side * 12; if (tx < 6 || tx > 314) tx = cx - side * 12;
    }
    return { fx, fy, tx, ty, x: fx, y: fy, delay: 500 + i * 50, skin: SOLDIER_SKIN[i % SOLDIER_SKIN.length] };
  });
  return { t0: now, gg, cx, cy, soldiers, apc: { y: Math.min(176, cy + 2), from: fromLeft ? -40 : 340, to: fromLeft ? Math.max(4, cx - 70) : Math.min(286, cx + 40), x: fromLeft ? -40 : 340, left: !fromLeft, fired: 0 },
    jet: { x: 360, y: 24 }, bombs: [], dropped: 0, done: false };
}
function strikeTick(p) {
  const s = strike, t = (now - s.t0) / 2, gg = s.gg; // ponytail: 시간표를 2배로 늘려 천천히 (전체 약 16초)
  const ease = (k) => Math.max(0, Math.min(1, k));
  const back = t > 5600 ? ease((t - 5600) / 1200) : 0;
  for (const so of s.soldiers) { const k = ease((t - so.delay) / 900) * (1 - back); so.x = so.fx + (so.tx - so.fx) * k; so.y = so.fy + (so.ty - so.fy) * k; so.run = (k > 0 && k < 1); so.aim = k >= 1 && t < 4600; }
  const ak = t < 1400 ? 0 : ease((t - 1400) / 1100) * (1 - back); s.apc.x = s.apc.from + (s.apc.to - s.apc.from) * ak;
  if (s.apc.fired < 2 && t > 2600 + s.apc.fired * 700) { s.apc.fired++; s.apc.flashAt = now; boomAt(s.cx + (Math.random() * 8 - 4), s.cy - 8); }
  if (t > 2000) s.jet.x = 360 - (t - 2000) * .18;
  if (s.dropped < 3 && s.jet.x < s.cx + 30 - s.dropped * 8) { s.dropped++; s.bombs.push({ x: s.jet.x, y: s.jet.y + 4, tx: s.cx + (s.dropped - 2) * 6, ty: s.cy - 6, born: now }); }
  for (let i = s.bombs.length - 1; i >= 0; i--) if (now - s.bombs[i].born > 1100) { boomAt(s.bombs[i].tx, s.bombs[i].ty); s.bombs.splice(i, 1); }
  gg.melt = ease((t - 2600) / 2000); // 첫 포탄부터 피자가 될 때까지 피를 뿜으며 녹는다
  const cry = [[0, '괄괄괄괄괄!!!'], [.45, '괄… 괄…'], [.85, '괄…']]; // 녹을수록 고함이 작아진다
  const ci = cry.findLastIndex(([m]) => gg.melt > m);
  if (ci >= (gg.screamed ?? -1) + 1) { gg.screamed = ci; gg.say(cry[ci][1], 1600); }
  const ci2 = STRIKE_CHEER.findLastIndex(([at]) => t > at); // 직원들이 장면마다 한마디씩 고소해한다
  if (ci2 > (s.cheered ?? -1)) {
    s.cheered = ci2; const vs = victims().sort(() => Math.random() - .5), lines = STRIKE_CHEER[ci2][1];
    if (vs[0]) vs[0].say(rnd(lines), 2200);
    if (ci2 === STRIKE_CHEER.length - 1) vs.slice(1, 3).forEach((v) => v.say('👏👏', 1800)); // 퇴장할 땐 다른 직원들은 박수
  }
  if (!pizza && t > 4600 && !gg.gone) { gg.gone = true; pizza = { x: gg.x, y: gg.y, aisle: gg.aisle, born: now }; p.say(rnd(LINES.guard.pizza), 1800); setTimeout(spawnRider, 2500); } // 피자는 배달 기사가 가져간다
  if (t > 8000 && !s.done) { s.done = true; strike = null; if (pillar) pillar.sinkAt = now; p.say(rnd(LINES.guard.done), 2400); p.phase = 'out'; p.nextHit = now + 1600; }
}
function boomAt(x, y) { booms.push({ x, y, born: now }); shakeUntil = now + 350; }
function drawPillar() { // 서버실 바닥 뚜껑이 열리고 쇠기둥이 올라온다, 꼭대기에 빨간 버튼 (누르면 들어가고 깜빡)
  const P = pillar, up = Math.min(1, (now - P.born) / 1200), down = P.sinkAt ? Math.min(1, (now - P.sinkAt) / 1200) : 0, h = Math.round(12 * up * (1 - down));
  if (P.sinkAt && down >= 1) { pillar = null; return; }
  const x = P.x, y = P.y;
  R(x - 4, y - 1, 9, 2, '#14161c'); // 열린 바닥 구멍
  if (h > 0) {
    R(x - 2, y - h, 5, h, '#8a929e'); R(x - 2, y - h, 1, h, '#b7bec8'); R(x + 2, y - h, 1, h, '#5f6670'); // 쇠기둥
    for (let k = 3; k < h; k += 4) R(x - 2, y - h + k, 5, 1, '#6c737e'); // 이음매
    const pr = P.pressedAt && now - P.pressedAt < 900 ? 1 : 0, blink = P.pressedAt && Math.floor(now / 150) % 2;
    R(x - 3, y - h - 1, 7, 1, '#3a3f48'); // 버튼 받침
    R(x - 2, y - h - 3 + pr, 5, 2 - pr, blink ? '#ffeb3b' : '#e01b24'); R(x - 1, y - h - 3 + pr, 1, 1, '#ff8a8a'); // 빨간 버튼
  }
}
function drawSoldier(so) { // 미군 전투복(사막 얼룩무늬) + 헬멧 + 소총. 달릴 땐 다리가 바뀌고, 도착하면 무릎 쏴 자세로 겨눔
  // 직원과 같은 2등신 체형(큰 머리 10칸 + 몸 8칸)으로 다부지게: 큰 헬멧, 턱끈, 방탄조끼, 굵은 팔
  const gx = strike ? strike.gg.x : so.x, right = gx >= so.x, x = Math.round(so.x) - 5, kneel = so.aim ? 2 : 0, y = Math.round(so.y) - 16 + kneel;
  const C1 = '#a89c74', C2 = '#7d7856', C3 = '#c9bd94', V = '#5d5c3e', SKN = so.skin, B = '#4a3b2a', step = so.run ? Math.floor(now / 90) % 2 : -1, ex = right ? 1 : 0;
  g.globalAlpha = .22; R(x + 1, Math.round(so.y), 8, 1, '#000'); g.globalAlpha = 1;
  if (kneel) { R(x + 1, y + 13, 8, 1, C2); R(x + 1, y + 14, 3, 1, B); R(x + 6, y + 14, 3, 1, B); } // 무릎 쏴
  else { R(x + 2, y + 13, 3, step === 0 ? 1 : 2, C2); R(x + 5, y + 13, 3, step === 1 ? 1 : 2, C2); R(x + 2, y + (step === 0 ? 14 : 15), 3, 1, B); R(x + 5, y + (step === 1 ? 14 : 15), 3, 1, B); }
  const by = y + 9;
  R(x + 1, by, 8, 4, C1); R(x + 2, by, 6, 3, V); R(x + 3, by + 2, 1, 1, '#45442e'); R(x + 6, by + 2, 1, 1, '#45442e'); R(x + 4, by, 2, 1, C2); // 상의 + 방탄조끼 + 탄창 주머니
  R(x, by, 1, 3, C1); R(x + 9, by, 1, 3, C1); R(x, by + 3, 1, 1, SKN); R(x + 9, by + 3, 1, 1, SKN); R(x + 1, by + 3, 1, 1, C2); R(x + 8, by + 1, 1, 1, C3); // 굵은 팔 + 얼룩
  R(x + 1, y + 3, 8, 5, SKN); R(x + 2, y + 8, 6, 1, SKN); // 얼굴
  R(x + 2 + ex, y + 5, 2, 2, EYE); R(x + 6 + ex, y + 5, 2, 2, EYE); R(x + 2 + ex, y + 5, 1, 1, '#fff'); R(x + 6 + ex, y + 5, 1, 1, '#fff'); R(x + 4 + ex, y + 7, 2, 1, '#7a3a3a'); // 부릅뜬 눈 + 앙다문 입
  R(x, y - 1, 10, 4, C1); R(x + 1, y - 2, 8, 1, C1); R(x - 1, y + 3, 12, 1, C2); R(x + 2, y - 1, 2, 1, C2); R(x + 6, y, 2, 1, C3); R(x + 4, y + 1, 1, 1, C2); // 큰 헬멧 + 챙 + 얼룩
  R(x, y + 4, 1, 4, '#3a3a2a'); R(x + 9, y + 4, 1, 4, '#3a3a2a'); // 턱끈
  const rx = right ? x + 6 : x - 4; R(rx, by + 1, 8, 1, '#262626'); R(rx + (right ? 1 : 5), by + 2, 2, 1, '#262626'); R(right ? x + 5 : x + 3, by + 1, 2, 2, SKN); // 소총을 겨눈 두 손
  if (so.aim && !RM.matches && Math.random() < .35) R(right ? x + 14 : x - 6, by, 2, 3, '#ffd23f'); // 총구 불꽃
}
function drawApc() { // 장갑차: 올리브색 차체 + 바퀴 4개 + 포탑과 포신 (괄괄이 쪽을 본다)
  const a = strike.apc, x = Math.round(a.x), y = a.y, L = a.left, roll = Math.floor(now / 100) % 2;
  R(x, y - 10, 34, 8, '#5d6b3a'); R(x + 2, y - 12, 30, 2, '#6f7f47'); R(x, y - 10, 34, 1, '#7d8e52'); // 차체
  for (let i = 0; i < 4; i++) { R(x + 3 + i * 8, y - 3, 5, 3, '#1f2120'); R(x + 4 + i * 8 + roll, y - 2, 1, 1, '#555'); } // 바퀴
  R(x + 11, y - 16, 12, 4, '#4f5c31'); R(L ? x - 2 : x + 23, y - 15, 13, 2, '#3d4726'); // 포탑 + 포신
  R(x + 4, y - 8, 4, 2, '#2c3320'); R(x + 26, y - 8, 4, 2, '#2c3320'); R(x + 15, y - 9, 4, 1, '#c9bd94'); // 창, 별 표시
  if (a.flashAt && now - a.flashAt < 160) R(L ? x - 5 : x + 36, y - 16, 4, 4, '#ffd23f');
}
function drawJet() { // 스텔스 전투기: 납작한 검회색 화살촉 모양, 벽 위를 오른쪽에서 왼쪽으로 가로지른다. 폭탄은 포물선으로 떨어진다
  const j = strike.jet, x = Math.round(j.x), y = j.y;
  if (x > -40 && x < 330) {
    const C = '#2c3038', E = '#454b55';
    R(x, y, 4, 2, C); R(x + 3, y - 1, 10, 4, C); R(x + 8, y - 3, 12, 8, C); R(x + 16, y - 5, 10, 12, C); R(x + 24, y - 6, 6, 4, C); R(x + 24, y + 4, 6, 4, C); // 날개
    R(x + 5, y, 6, 1, '#7fb3d5'); R(x + 9, y - 2, 14, 1, E); R(x + 9, y + 3, 14, 1, E); // 조종석, 날개 결
    if (!RM.matches) { g.globalAlpha = .5; R(x + 30, y - 1, 6 + Math.floor(Math.random() * 4), 2, '#ff9a1f'); g.globalAlpha = 1; } // 엔진 불꽃
  }
  for (const b of strike.bombs) { const k = Math.min(1, (now - b.born) / 1100), bx = b.x + (b.tx - b.x) * k, by = b.y + (b.ty - b.y) * k * k; R(Math.round(bx) - 1, Math.round(by) - 1, 2, 3, '#1b1d22'); R(Math.round(bx) - 1, Math.round(by) - 2, 2, 1, '#e01b24'); }
}
function drawPizza() { // 먹다 버린 피자 한 조각: 크러스트 + 치즈 + 페퍼로니, 한 입 베어 문 자국. 배달 기사가 박스에 담아 간다 (안 오면 40초 뒤 펑)
  const k = (now - pizza.born) / 1000; if (k > 40) { poofs.push({ x: pizza.x, y: pizza.y - 4, born: now }); pizza = null; return; }
  const x = Math.round(pizza.x) - 6, y = Math.round(pizza.y) - 6;
  if (pizza.taken === 'gone') return; // 배달통으로 날아가는 중 (drawRider 가 그린다)
  if (pizza.taken) return drawPizzaBox(Math.round(pizza.x) - 7, Math.round(pizza.y) + 3); // 뚜껑 닫힌 박스 (배달 기사가 들어 올리기 전)
  if (pizza.box) R(x - 1, y - 6, 14, 7, '#c9a676'), R(x - 1, y - 6, 14, 1, '#e0c597'); // 열린 박스 뚜껑 (피자 뒤에 서 있다)
  R(x, y, 8, 2, '#c98a3c'); R(x, y + 1, 8, 1, '#a86d2a'); R(x + 11, y + 1, 1, 1, '#a86d2a'); // 크러스트 (오른쪽 위를 한 입 베어 물었다)
  for (let r = 0; r < 5; r++) R(x + 1 + r, y + 2 + r, (r < 2 ? 7 - r : 10 - r * 2), 1, '#ffd45c'); // 치즈 삼각형 (베어 문 자리는 비어 있다)
  R(x + 3, y + 3, 2, 1, '#c0392b'); R(x + 5, y + 5, 2, 1, '#c0392b'); // 페퍼로니
  R(x + 4, y + 7, 1, 2, '#ffd45c'); // 흘러내린 치즈
  if (pizza.box) R(x - 1, y + 8, 14, 2, '#d9b98a'), R(x - 1, y + 9, 14, 1, '#b8956a'); // 열린 박스 바닥 (피자 앞)
  if (!RM.matches && !pizza.box) for (let i = 0; i < 2; i++) { const a = now / 200 + i * 3; R(x + 6 + Math.cos(a) * 7, y - 3 + Math.sin(a * 1.3) * 2, 1, 1, '#2b2235'); } // 파리 두 마리
}
function drawPizzaBox(x, y) { // 닫힌 피자 박스: 크라프트 상자 + 빨간 띠 (x = 왼쪽, y = 바닥)
  R(x, y - 3, 14, 3, '#d9b98a'); R(x, y - 3, 14, 1, '#ead2a8'); R(x, y - 1, 14, 1, '#b8956a'); R(x + 5, y - 3, 4, 3, '#d0453b');
}

// ───────── 배달 기사 (괄괄이 피자 수거) ─────────
// 괄괄이가 피자가 되면 2.5초 뒤 민트색 스쿠터를 탄 배달 기사가 장갑차처럼 화면 옆에서 달려 들어와 피자 옆에 선다(문으로 안 온다, 사용자 요청).
// 박스를 펴서 피자를 담고 뚜껑을 닫은 뒤, 박스를 배달통에 휙 던져 넣고 반대쪽 화면 밖으로 달려 나간다. 외형은 사용자가 고른 A안(둥근 민트 헬멧 + 동그란 안경)
// 길 찾기(goTo)를 쓰지 않고 시간에 따라 직선으로 움직인다: from → to 를 dur 동안
const RIDER_M = '#2ac1bc', RIDER_D = '#1b9a96', RIDER_L = '#6fdcd8', RIDER_V = 110; // 속도(칸/초)
function spawnRider() {
  if (!pizza || pizza.taken || people.some((q) => q.kind === 'rider')) return;
  const fromLeft = pizza.x > W / 2; // 멀리 있는 쪽 끝에서 와서 피자 앞에 서고, 반대쪽으로 빠져나간다
  const sx = fromLeft ? -30 : W + 30, park = pizza.x + (fromLeft ? -20 : 20);
  const p = new Person('rider', '딸배', 'rider', { x: sx, y: pizza.y, aisle: nearAisle(pizza.y) });
  p.look = { shirt: RIDER_D, hair: RIDER_M, skin: '#f6d3b8', style: -1 };
  p.phase = 'in'; p.dir = fromLeft ? 'right' : 'left'; p.face = p.dir;
  p.ride = { from: sx, to: park, at: now, dur: Math.abs(park - sx) / RIDER_V * 1000 };
  p.exitX = fromLeft ? W + 30 : -30;
  people.push(p);
}
function riderStep(p) { // 매 프레임 (길 찾기를 안 써서 path 가 늘 비어 있다)
  if (p.ride) { // 달리는 중
    const k = Math.min(1, (now - p.ride.at) / p.ride.dur);
    p.x = p.ride.from + (p.ride.to - p.ride.from) * k; p.moving = k < 1;
    if (k < 1) return;
    p.ride = null;
    if (p.phase === 'out') { p.gone = true; return; }
  }
  if (p.phase === 'in') {
    if (!pizza) return riderGo(p);
    p.arrAt = now; p.phase = 'pick'; p.say('픽업이요~', 1600); return;
  }
  if (p.phase !== 'pick') return;
  if (!pizza) return riderGo(p);
  const t = now - p.arrAt;
  if (t > 600) pizza.box = true; // 박스를 편다
  if (t > 1500 && !pizza.taken) pizza.taken = true; // 피자를 담고 뚜껑 닫기
  if (t > 2100 && !p.toss) p.toss = { from: { x: pizza.x, y: pizza.y }, at: now }; // 배달통으로 휙
  if (t > 3400) { pizza = null; p.toss = null; p.say(rnd(LINES.rider.leave), 1800); riderGo(p); }
}
function riderGo(p) { p.phase = 'out'; p.ride = { from: p.x, to: p.exitX, at: now, dur: Math.abs(p.exitX - p.x) / RIDER_V * 1000 }; }
function drawRider(p) { // 오른쪽 보는 그림을 기준으로, 왼쪽을 보면 좌우를 뒤집는다. 달릴 땐 바퀴 축이 깜빡
  const flip = p.face === 'left', x0 = Math.round(p.x) - 10, y = Math.round(p.y);
  const Q = (dx, dy, w, h, c) => R(flip ? x0 + 21 - dx - w : x0 + dx, y + dy, w, h, c);
  const M = RIDER_M, MD = RIDER_D, ML = RIDER_L, SKN = p.look.skin, roll = p.moving ? Math.floor(now / 80) % 2 : 0;
  g.globalAlpha = .22; Q(0, 0, 23, 1, '#000'); g.globalAlpha = 1; // 그림자
  Q(-1, -20, 11, 11, M); Q(-1, -20, 11, 1, ML); Q(-1, -10, 11, 1, MD); Q(9, -20, 1, 11, MD); // 배달통
  Q(1, -16, 7, 3, '#ffffff'); Q(2, -15, 1, 1, M); Q(4, -15, 1, 1, M); Q(6, -15, 1, 1, M); // 흰 라벨
  Q(1, -9, 10, 4, M); Q(1, -9, 10, 1, ML); Q(6, -6, 12, 2, M); // 뒤 덮개, 발판
  Q(17, -15, 3, 10, M); Q(18, -15, 1, 10, ML); Q(16, -16, 6, 1, '#2b2f36'); Q(21, -13, 1, 2, '#fff7b0'); Q(17, -6, 6, 2, M); // 앞 기둥, 핸들, 전조등, 흙받이
  for (const wx of [2, 18]) { Q(wx, -4, 5, 4, '#22252b'); Q(wx + 1 + roll, -3, 1, 2, '#9aa0a8'); } // 바퀴
  Q(9, -10, 6, 3, '#2f3a4a'); Q(14, -9, 2, 3, '#2f3a4a'); Q(14, -6, 3, 1, '#1d1f24'); // 다리
  Q(8, -18, 7, 8, MD); Q(8, -18, 7, 1, M); Q(12, -16, 6, 2, MD); Q(17, -16, 1, 1, SKN); // 점퍼, 팔
  const hx = 7, hy = -29; // 둥근 민트 헬멧 + 얼굴 + 동그란 안경
  Q(hx + 1, hy, 8, 1, M); Q(hx, hy + 1, 10, 4, M); Q(hx + 2, hy + 1, 3, 1, ML); Q(hx, hy + 5, 2, 5, M);
  Q(hx + 2, hy + 5, 8, 6, SKN);
  Q(hx + 3, hy + 6, 3, 3, '#2b2f36'); Q(hx + 7, hy + 6, 3, 3, '#2b2f36'); Q(hx + 4, hy + 7, 1, 1, '#ffffff'); Q(hx + 8, hy + 7, 1, 1, '#ffffff'); Q(hx + 6, hy + 7, 1, 1, '#2b2f36');
  Q(hx + 6, hy + 10, 2, 1, '#c0605a'); Q(hx + 1, hy + 11, 8, 1, MD);
  if (p.toss) { // 박스가 포물선을 그리며 배달통으로 들어간다
    const k = Math.min(1, (now - p.toss.at) / 800), tx = flip ? x0 + 12 : x0 + 4, ty = y - 18;
    if (k < 1) { const bx = p.toss.from.x - 7 + (tx - (p.toss.from.x - 7)) * k, by = p.toss.from.y + 3 + (ty - (p.toss.from.y + 3)) * k - Math.sin(k * Math.PI) * 26 /* 머리 위로 넘겨서 */; drawPizzaBox(Math.round(bx), Math.round(by)); }
    if (pizza && k > 0) pizza.taken = 'gone';
  }
}

// ───────── 쓰레기 ─────────
// 직원이 수다·창가·화이트보드를 마치고 돌아설 때 가끔 종이컵·휴지를 버린다 (오브젝트가 준 할 일은 litter 속성으로). 치우는 건 미화이모와 오브젝트들(로봇 청소기 등) 몫
const LITTER = { chat: 'cup', gaze: 'tissue', board: 'tissue' };
const litter = []; // { x, y, aisle, kind, born } 최근 12개까지
function dropLitter(p, kind) {
  litter.push({ x: Math.round(p.x + Math.random() * 8 - 4), y: Math.round(p.y + 2), aisle: nearAisle(p.y, p.x), kind, born: now });
  if (litter.length > 12) litter.shift();
}
function drawLitter(f) {
  const { x, y } = f;
  if (f.kind === 'cup') { R(x - 1, y - 3, 3, 3, '#f4f1ea'); R(x - 1, y - 3, 3, 1, '#d9d2c3'); R(x + 1, y - 1, 1, 1, '#c9b79a'); } // 구긴 종이컵
  else if (f.kind === 'can') { R(x - 2, y - 2, 4, 2, '#d8332f'); R(x + 2, y - 2, 1, 2, '#c9c9c9'); R(x - 1, y - 2, 2, 1, '#f08a86'); } // 누운 콜라캔
  else { R(x - 1, y - 2, 3, 2, '#ffffff'); R(x, y - 3, 1, 1, '#ffffff'); R(x + 1, y - 1, 1, 1, '#d6d6d6'); } // 휴지 뭉치
}
// 징징이·괄괄이가 있으면 직원이 가끔 콜라캔을 던진다. 머리에 맞으면 "아야" 하고 캔은 바닥에 떨어져 쓰레기가 된다
const cans = []; // 날아가는 캔 { from, to, born }
let nextCan = 0;
// 직원 v 가 자리 to { x, y } 로 콜라캔을 던진다 (오브젝트가 쓴다). 0.65초 뒤 떨어지면 바닥 쓰레기가 되고 onLand(캔) 을 부른다. dy: 캔이 날아갈 높이 보정
function throwCan(v, to, onLand, dy = 2) { cans.push({ from: { x: v.x, y: v.y - 12 }, to: { ...to, dy }, by: v, born: now, onLand: onLand || (() => {}) }); }
function canTick() {
  for (let i = cans.length - 1; i >= 0; i--) {
    const c = cans[i];
    if (now - c.born < 650) continue;
    cans.splice(i, 1);
    if (c.onLand) { // 자리에 던진 캔(throwCan): 바닥 쓰레기가 되고, 던지게 한 쪽이 반응을 정한다
      litter.push({ x: c.to.x, y: c.to.y, aisle: nearAisle(c.to.y, c.to.x), kind: 'can', born: now });
      if (litter.length > 12) litter.shift();
      try { c.onLand(c); } catch (e) { console.error('[캔] 떨어진 뒤 처리 오류', e); }
      continue;
    }
    if (c.to.gone) continue;
    c.to.bonkUntil = now + 500; if (c.to.kind !== 'jj') c.to.say(rnd(LINES.staff.canHit), 1400); c.to.feel('shock', 900); // 징징이는 돌아다니는 중엔 말하지 않는다
    litter.push({ x: Math.round(c.to.x + Math.random() * 10 - 5), y: Math.round(c.to.y + 2), aisle: nearAisle(c.to.y, c.to.x), kind: 'can', born: now });
    if (litter.length > 12) litter.shift();
  }
  const vis = jjNow() || ggNow();
  if (!vis) { nextCan = 0; return; }
  if (!nextCan) nextCan = now + 4000;
  if (now < nextCan || (vis.canN || 0) >= 4 || vis.path.length || (vis.bubble && now < vis.bubble.until)) return; // 방문 한 번에 4개까지. 멈춰 서서 웃음을 멈춘 틈에 던진다 (큰 웃음 말풍선이 던지는 대사를 가리지 않게)
  const v = rnd(victims().filter((p) => !p.path.length && !p.hand && !(p.bubble && now < p.bubble.until && p.bubble.color))); // 손든 직원·실패 말풍선이 뜬 직원은 안 던진다
  if (!v) return;
  nextCan = now + 15000 + Math.random() * 15000; vis.canN = (vis.canN || 0) + 1;
  v.say(rnd(vis.kind === 'jj'
    ? ['입에서 똥 나오는 기계…', '웃을 때마다 똥이 나오네', '저 주둥이 좀 막아 줘', '입 열 때마다 바닥이 더러워져', '말 대신 똥이 나오는 인생', '저걸 사람이라고… 쯧', '한심하다 한심해…', '저것도 월급 받나…']
    : ['고장 난 확성기냐', '말은 할 줄 아냐? 괄괄만 하네', '쯧쯧, 한심하다', '회사엔 왜 왔니 대체', '소리 지르는 게 일이냐', '입만 살았네 입만']), 2200);
  cans.push({ from: { x: v.x, y: v.y - 12 }, to: vis, born: now });
}
function drawCans() {
  for (const c of cans) {
    const k = Math.min(1, (now - c.born) / 650), tx = c.to.x, ty = c.to.y - (c.to.dy ?? (c.to.kind === 'jj' ? 24 : 20)); // dy: throwCan 으로 던진 자리
    const x = Math.round(c.from.x + (tx - c.from.x) * k), y = Math.round(c.from.y + (ty - c.from.y) * k - Math.sin(k * Math.PI) * 18); // 포물선
    R(x - 1, y - 1, 2, 3, '#d8332f'); R(x - 1, y - 1, 2, 1, '#c9c9c9');
  }
}

// ───────── 창밖 복도: 곧 들이닥칠 징징이·괄괄이 ─────────
// 다음 방문객과 도착 시각은 이미 정해져 있다(nextJJ, visitTurn). 1분 안으로 다가오면 창문 밖 복도를 오른쪽에서 문 쪽(왼쪽)으로 걸어오는 게 보인다.
// ponytail: 도착 시각은 대략이다. 방문 확인을 15초마다 하고, 다른 방문객이 있거나 세션이 없으면 30초씩 미룬다
let hallWarned = false;
function hallWalker() { // 창밖에 보일 방문객 { kind, x } 또는 null
  if (!sessions.size || fusion || ougi || people.some((p) => p.kind === 'jj' || p.kind === 'gg')) return null; // 방문 차례를 미루는 조건과 같게 (징징괄괄 중엔 두 사람이 people 에 없다)
  const rem = nextJJ - now;
  if (rem > 60000) return null;
  const k = Math.min(1, Math.max(0, 1 - rem / 60000)); // 0 → 1: 오른쪽 창에서 왼쪽 창(문 쪽)으로
  return { kind: visitTurn % 2 ? 'gg' : 'jj', x: WINDOWS[1] + 34 - (WINDOWS[1] - WINDOWS[0] + 44) * k };
}
const HALL = { jj: new Person('hall-jj', '', 'jj', { x: 0, y: 0 }), gg: new Person('hall-gg', '', 'gg', { x: 0, y: 0 }) }; // 창밖용 그림 (people 에는 안 들어감)
HALL.jj.look = JJ_LOOK; HALL.gg.look = GG_LOOK; // 사무실에 들어올 때와 같은 생김새
for (const p of Object.values(HALL)) p.path = [{ x: 0, y: 0 }]; // 늘 걷는 자세
function drawHallWalker(wx) { // drawWindow 안에서 부른다: 창틀 안으로 잘라서 상반신만
  const w = hallWalker();
  if (!w || w.x < wx - 12 || w.x > wx + 42) return;
  const p = HALL[w.kind]; // 사무실에 나올 때와 같은 그림 (drawPerson). 걷는 모습으로, 발은 창턱 아래라 상반신만 보인다
  p.x = Math.round(w.x); p.y = 31; p.dir = 'left'; p.walkT = now / 1000;
  g.save(); g.beginPath(); g.rect(wx * S, 10 * S, 30 * S, 22 * S); g.clip();
  drawPerson(p);
  g.restore();
}
function hallTick() { // 창밖에 처음 보이면 직원 한 명이 혼잣말
  const w = hallWalker();
  if (!w) { if (nextJJ - now > 60000) hallWarned = false; return; }
  if (hallWarned) return;
  hallWarned = true;
  const who = w.kind === 'gg' ? '괄괄이' : '징징이', v = rnd(victims().filter((p) => !p.hand && !p.busy));
  if (v) v.think(rnd([`${who} 또 온다…`, `창밖에 ${who} 지나간다!`, '이어폰 어디 뒀지…', `${who} 복도에 있어`]), 2800);
}

// ───────── 괄괄이 (무작위 방문객) ─────────
// 문을 쾅 열고 들어와 쿵쿵 돌아다니며 "괄괄괄괄" 미사일 말풍선을 직원에게 쏜다. 맞은 직원은 화가 나고 귀에서 피가 난다.
// 고양이는 겁먹고 쿠션으로 숨는다. 누르면 징징이와 똑같이 패싸움 → 묵사발 → 사과 → 펑.
const missiles = [], booms = []; // 날아가는 미사일 말풍선, 맞은 자리 폭발
let shakeUntil = 0;
const ggNow = () => people.find((p) => p.kind === 'gg' && ['roam', 'shout'].includes(p.phase)) || null; // 처치되기 전 괄괄이
const shout = () => '괄'.repeat(4 + Math.floor(Math.random() * 6)) + rnd(['', '!', '!!!']);
const ggSpot = () => { // 경비 아저씨가 와 있으면 서버실 자리는 안 간다 (경비 아저씨·기둥 뒤에 서면 폭격 때 괄괄이가 가려 안 보임)
  if (!people.some((q) => q.kind === 'guard')) return rnd(JJ_SPOTS)();
  return rnd(JJ_SPOTS.map((f) => f()).filter((s) => s.x < 244));
};
function spawnGG() {
  const p = new Person('gg', '📢 괄괄이', 'gg', { x: DOOR.x, y: 46, aisle: A_TOP });
  p.look = { ...GG_LOOK };
  p.speed = 80; p.phase = 'roam'; p.leaveAt = 0; shakeUntil = now + 300; // 문을 쾅
  p.goTo(rnd(JJ_SPOTS)());
  visitorIn(p, '📢 괄괄이 출현!', '괄괄괄괄괄괄!!!');
}
function ggStep(p) { // 걷는 중이 아닐 때만 불린다
  if (p.phase === 'held' || p.phase === 'fuse' || p.phase === 'down') return; // 합체하러 온 괄괄이는 fusionTick 이 녹이고, 터진 뒤 쓰러진 괄괄이는 finTick 이 일으킨다 // 경비 아저씨에게 붙잡혀 얼어붙음 (guardStep 이 끝낸다)
  if (['caught', 'sorry', 'blink', 'out'].includes(p.phase)) return jjStep(p); // 처치·퇴장은 징징이와 같다
  p.leaveAt ||= now + (CHATTY ? 60000 : 120000 + Math.random() * 120000);
  if (p.phase === 'roam') { p.phase = 'shout'; p.left = 3 + Math.floor(Math.random() * 3); p.nextLine = now + 400; return; } // 멈추면 발사 준비
  if (now < p.nextLine) return;
  const vs = victims();
  if (vs.length && p.left > 0) { fireMissile(p, rnd(vs)); p.left--; p.nextLine = now + 900 + Math.random() * 1000; return; }
  if (now > p.leaveAt && !people.some((q) => q.kind === 'guard')) { p.phase = 'out'; return p.leave(); } // 경비 아저씨가 와 있으면 끝까지 떠든다
  p.phase = 'roam'; p.goTo(ggSpot());
}
function fireMissile(p, v) {
  const sx = p.x + (v.x < p.x ? -4 : 4), sy = p.y - 10;
  missiles.push({ x: sx, y: sy, tx: v.x, ty: v.y - 12, v, born: now, dur: 400 + Math.hypot(v.x - sx, v.y - sy) * 4, text: shout() });
  p.shoutUntil = now + 500; p.dir = 'down';
  if (p.kind !== 'gg') return;
  if ((p.shots = (p.shots || 0) + 1) >= (CHATTY ? 3 : 10) && !p.guardCalled && VOPT.guard) { p.guardCalled = true; setTimeout(spawnGuard, 1500); } // 너무 시끄러우면 경비 아저씨
  guardHeard(p); // 경비 아저씨가 서버실에서 세고 있다
}
function hurt(v, direct) {
  if (v.gone) return;
  v.feel('angry', direct ? 4000 : 2500);
  if (direct) v.bleedUntil = now + 6000;
  if (direct || Math.random() < .4) v.think(rnd(LINES.staff.angry), 2600);
}
function missileTick() {
  gatTick(); kickTick(); // 징징이 개틀링 글자 · 직원 발차기
  for (let i = missiles.length - 1; i >= 0; i--) {
    const m = missiles[i];
    if (now - m.born < m.dur) continue;
    missiles.splice(i, 1); booms.push({ x: m.tx, y: m.ty, born: now }); shakeUntil = now + 350;
    hurt(m.v, true);
    if (!m.big) for (const q of victims()) if (q !== m.v && Math.hypot(q.x - m.tx, q.y - m.ty) < 45) hurt(q, false); // 근처 직원도
  }
  for (let i = booms.length - 1; i >= 0; i--) if (now - booms[i].born > 450) booms.splice(i, 1);
  if (!brawl) { const s = now < shakeUntil && !RM.matches ? `${Math.round(Math.random() * 8 - 4)}px ${Math.round(Math.random() * 8 - 4)}px` : ''; if (cv.style.translate !== s) cv.style.translate = s; }
}
function drawMissiles() { // 미사일 모양 말풍선: 뾰족한 머리, 날개, 꽁무니 불꽃. 포물선을 그리며 날아간다
  for (const m of missiles) {
    const k = Math.min(1, (now - m.born) / m.dur), A = 18;
    const sx = m.x + (m.tx - m.x) * k, sy = m.y + (m.ty - m.y) * k - Math.sin(k * Math.PI) * A;
    const ang = Math.atan2((m.ty - m.y) - Math.cos(k * Math.PI) * Math.PI * A, m.tx - m.x);
    g.font = `900 30px ${FONT}`;
    const w = g.measureText(m.text).width + 28, h = 42, fl = RM.matches ? 0 : Math.random() * 10;
    g.save(); g.translate(sx * S, sy * S); g.rotate(ang);
    const tri = (a, b, c, d, e, f, fill) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.closePath(); g.fillStyle = fill; g.fill(); };
    tri(-w / 2 - 22 - fl, 0, -w / 2, -12, -w / 2, 12, '#ff9a1f'); tri(-w / 2 - 11 - fl / 2, 0, -w / 2, -6, -w / 2, 6, '#ffe14d'); // 불꽃
    g.strokeStyle = '#2b2235'; g.lineWidth = 3;
    for (const sgn of [-1, 1]) { g.beginPath(); g.moveTo(-w / 2 + 2, sgn * h / 2); g.lineTo(-w / 2 - 10, sgn * (h / 2 + 14)); g.lineTo(-w / 2 + 22, sgn * h / 2); g.closePath(); g.fillStyle = '#e0383e'; g.fill(); g.stroke(); } // 날개
    g.beginPath(); g.moveTo(w / 2 - 2, -h / 2); g.lineTo(w / 2 + 26, 0); g.lineTo(w / 2 - 2, h / 2); g.closePath(); g.fillStyle = '#e0383e'; g.fill(); g.stroke(); // 뾰족한 머리
    g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 10); g.fillStyle = '#fff'; g.fill(); g.stroke(); // 몸통
    if (Math.abs(ang) > Math.PI / 2) g.rotate(Math.PI); // 글자는 거꾸로 서지 않게
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c0262d'; g.fillText(m.text, 0, 2);
    g.restore();
  }
  for (const b of booms) { // 쾅!
    const k = (now - b.born) / 450, cx = b.x * S, cy = b.y * S;
    g.globalAlpha = 1 - k; g.strokeStyle = '#ff9a1f'; g.lineWidth = 6;
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r1 = 14 + k * 20, r2 = 34 + k * 40; g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.stroke(); }
    g.font = `900 34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#2b2235'; g.strokeText('쾅!', cx, cy); g.fillStyle = '#ffd23f'; g.fillText('쾅!', cx, cy);
    g.globalAlpha = 1;
  }
}
function jjStep(p) { // 걷는 중이 아닐 때만 불린다
  if (p.phase === 'scolded' || p.phase === 'sliced' || p.phase === 'fuse' || p.phase === 'down' || p.phase === 'kicked') return; // 발로 차여 날아가는 중(kickTick 이 끝낸다) · 미화이모에게 붙잡혀 혼나는 중·오의에 베인 뒤 (cleanerStep·ougiTick 이 끝낸다)
  p.leaveAt ||= now + (CHATTY ? 60000 : 120000 + Math.random() * 120000);
  if (p.phase === 'caught' || p.phase === 'out') { if (p.phase === 'out') p.gone = true; return; }
  if (p.phase === 'sorry') { if (now > p.waitUntil) { p.phase = 'blink'; p.waitUntil = now + 1400; } return; }
  if (p.phase === 'blink') {
    if (now > p.waitUntil) {
      p.gone = true; poofs.push({ x: p.x, y: p.y - 8, born: now }); // 똥은 남는다: 미화이모가 치운다
    }
    return;
  }
  if (p.phase === 'go') { p.phase = 'chat'; p.left = 5 + Math.floor(Math.random() * 4); p.thinkAt = [p.left - 2, Math.max(1, p.left - 5)]; p.nextLine = now; }
  if (p.phase === 'chat') { // 한 직원을 골라 웃음 폭탄. 개틀링을 쏘면서 근처 빈 바닥으로 옮겨 다닌다 (12-07 사용자 "쏘면서 걷게")
    const v = p.victim;
    if (!v || v.gone || p.left <= 0) { // 다 웃었으면 반드시 다른 곳으로 옮긴다 (안 옮기면 50% 확률로 같은 자리에서 또 웃음 폭탄이 이어진다)
      p.phase = 'roam'; p.waitUntil = 0; p.victim = null;
      dropDung(p); if (p.frozen) return; // 오의에 걸려 얼어붙음
      p.goTo(rnd(JJ_SPOTS)()); return;
    }
    if (now < p.nextLine) return;
    dropDung(p); if (p.frozen) return; // 앞 웃음 자리에 똥 (오의에 걸리면 멈춤)
    p.dropAt = { x: p.x, y: p.y, aisle: p.aisle };
    const end = jjLaugh(p, 1500); p.left--; p.nextLine = Math.max(end + 300, now + 900 + Math.random() * 1400); // 다 쏘고 나서 다음 웃음
    const near = JJ_SPOTS.map((f) => f()).filter((s) => { const d = Math.hypot(s.x - p.x, s.y - p.y); return d > 15 && d < 70; });
    p.goTo(near.length ? rnd(near) : rnd(JJ_SPOTS)()); // 쏘면서 걷는다
    if (Math.random() < .4) p.clapUntil = now + 1400; // 제 말에 제가 웃겨서 혼자 박수
    if (p.thinkAt.includes(p.left)) { v.think(rnd(LINES.staff.think), 2200); v.feel('sweat', 2600); }
    for (const q of victims()) if (q !== v && !q.bubble && Math.hypot(q.x - p.x, q.y - p.y) < 40 && Math.random() < .2) q.think(rnd(LINES.staff.think), 2000);
    return;
  }
  // roam: 도착하면 잠깐 서 있다가 다음 곳으로. 웃음(개틀링)은 떠나면서 걸으며 쏜다 (12-07 사용자)
  if (!p.waitUntil) {
    p.waitUntil = now + 800 + Math.random() * 1200;
    if (Math.random() < .3) p.clapUntil = now + 1400;
    return;
  }
  if (now < p.waitUntil) return;
  p.waitUntil = 0;
  const laughNow = Math.random() < .8;
  if (laughNow) { p.dropAt = { x: p.x, y: p.y, aisle: p.aisle }; dropDung(p); } // 웃는 자리에 징징이똥
  if (p.frozen) return; // 오의에 걸려 얼어붙음
  if (now > p.leaveAt) { p.phase = 'out'; jjLaugh(p, 1800); return p.leave(); }
  const vs = victims();
  if (vs.length && Math.random() < .5) { p.victim = rnd(vs); p.phase = 'go'; } // 한 직원 웃음 폭탄 (chat 에서 쏘면서 근처를 옮겨 다닌다)
  else { p.goTo(rnd(JJ_SPOTS)()); if (laughNow) jjLaugh(p, 1600); }
}
function beatUp(p) { // 징징이·괄괄이를 누르면: 직원 전원 출동
  if (!['roam', 'go', 'chat', 'shout', 'out'].includes(p.phase)) return;
  const aisle = nearAisle(p.y, p.x); // 서버실이면 위 복도 (직원들이 벽을 뚫고 가지 않게)
  p.phase = 'caught'; p.path = []; p.leaving = false; p.aisle = aisle; p.say(p.kind === 'gg' ? '괄…?' : p.kind === 'fz' ? '덤벼 봐라 으하하 괄괄!' : '으하하…?', 1500);
  const fs = victims();
  fs.forEach((f) => { f.doTask('brawl', { x: Math.round(p.x + Math.random() * 12 - 6), y: Math.round(p.y), aisle }, 20000); f.say(rnd(LINES.staff.brawl), 1500); });
  brawl = { jj: p, x: p.x, y: p.y, fs, start: fs.length ? 0 : now, made: now };
}
function brawlTick() {
  const b = brawl;
  if (!b) return;
  if (!people.includes(b.jj)) return endBrawl(false);
  if (!b.start && (b.fs.some((f) => pose(f) === 'brawl') || now - b.made > 8000)) b.start = now; // 첫 직원이 닿으면 시작 (8초 지나면 그냥 시작)
  if (b.start && now - b.start > 3200) return endBrawl(true);
  cv.style.translate = b.start && !RM.matches ? `${Math.round(Math.random() * 6 - 3)}px ${Math.round(Math.random() * 6 - 3)}px` : '';
}
function endBrawl(won) {
  const b = brawl; brawl = null; cv.style.translate = '';
  const fz = b.jj.kind === 'fz'; // 징괄이는 못 이긴다: 직원들이 튕겨 나가고 다시 날뛴다
  b.fs.forEach((f) => { if (f.task?.type === 'brawl') { f.task.until = 0; if (fz) { f.feel('shock', 2000); if (Math.random() < .6) f.say(rnd(LINES.staff.fzBounce), 1800); } else if (Math.random() < .6) f.think(rnd(LINES.staff.brawlEnd), 2400); } });
  if (won && fz) { b.jj.phase = 'roam'; b.jj.nextShot = 0; b.jj.say('으하하 간지럽다 괄괄!', 2200); shakeUntil = now + 400; return; }
  if (won) { b.jj.beat = true; b.jj.phase = 'sorry'; b.jj.waitUntil = now + 2400; b.jj.say(b.jj.kind === 'gg' ? '…죄송합니다' : '죄송합니다…', 2400); }
}
function drawBrawl() { // 만화식 패싸움: 흙먼지 구름 + 튀어나오는 주먹·발 + 별 + 효과음 글자
  const b = brawl;
  if (!b || !b.start) return;
  const t = now / 1000, j = RM.matches ? 0 : 1, cx = b.x, cy = b.y - 8;
  const puffs = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + t * 3 * j, r = 9 + Math.sin(t * 9 + i) * 2 * j; puffs.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * .6, 7 + (i % 3)]); }
  puffs.push([cx, cy, 11]);
  g.strokeStyle = '#2b2235'; g.lineWidth = 6; puffs.forEach(([px, py, r]) => { g.beginPath(); g.arc(px * S, py * S, r * S, 0, Math.PI * 2); g.stroke(); });
  puffs.forEach(([px, py, r], i) => { g.fillStyle = i % 2 ? '#e3d6bb' : '#f3ead6'; g.beginPath(); g.arc(px * S, py * S, r * S, 0, Math.PI * 2); g.fill(); });
  const who = [b.jj, ...b.fs], k0 = Math.floor(t * 6 * j);
  for (let k = 0; k < 3; k++) { // 주먹(소매+손)과 발(바지+신발)
    const a = ((k0 + k * 3) % 8) / 8 * Math.PI * 2, px = cx + Math.cos(a) * 17, py = cy + Math.sin(a) * 10, w = who[(k0 + k) % who.length].look;
    if (k === 2) { R(px - 1, py, 3, 2, PANTS); R(px + 2, py, 2, 3, SHOE); } else { R(px - 1, py, 2, 2, w.shirt); R(px + 1, py - 1, 3, 3, w.skin); }
  }
  for (let k = 0; k < 3; k++) { const a = ((k0 + k * 5) % 7) / 7 * Math.PI * 2; T('★', cx + Math.cos(a) * 20, cy - 4 + Math.sin(a) * 12, '#ffd23f', 22); }
  const word = ['퍽!', '쾅!', '뻑!', '퍽퍽!'][Math.floor(t * 3 * j) % 4], wx = (cx + (Math.floor(t * 3) % 3 - 1) * 12) * S, wy = (cy - 20) * S;
  g.font = `900 30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#2b2235'; g.strokeText(word, wx, wy); g.fillStyle = '#ff5a5a'; g.fillText(word, wx, wy);
}
function drawPoofs() { // 게임처럼 펑: 퍼지는 연기 + 반짝이
  for (let i = poofs.length - 1; i >= 0; i--) {
    const f = poofs[i], k = (now - f.born) / 700;
    if (k >= 1) { poofs.splice(i, 1); continue; }
    g.globalAlpha = 1 - k;
    for (let n = 0; n < 8; n++) { const a = n / 8 * Math.PI * 2, r = 3 + k * 14; R(f.x + Math.cos(a) * r - 1, f.y + Math.sin(a) * r - 1, 3, 3, '#ffffff'); }
    for (let n = 0; n < 4; n++) { const a = n / 4 * Math.PI * 2 + .4, r = 2 + k * 20; R(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 1, 1, '#ffd23f'); }
    g.globalAlpha = 1;
  }
}

