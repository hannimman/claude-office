// Claude Office 화면 2/8: 사람 · 이름표와 말풍선 · 손님(나)
// 일반 스크립트(모듈 아님)라 전역을 함께 쓴다. index.html 에 적힌 순서대로 실행되니 순서를 바꾸지 말 것

// ───────── 사람 ─────────
// 세션 팀 색 6개: dataviz validate_palette.js 로 모든 쌍 검사 통과 (정상 시력 ΔE ≥ 15.9, 색약 ΔE ≥ 9)
const TEAM = ['#2a78d6', '#eda100', '#b0569e', '#0e9f6e', '#c2410c', '#2fbfd6'];
const inkOn = (hex) => { const n = parseInt(hex.slice(1), 16), l = (0.2126 * (n >> 16) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255; return l > 0.55 ? '#1d1b26' : '#ffffff'; };
const SHIRTS = ['#e8785a', '#5b8de4', '#7bc47f', '#b98be8', '#f2a65a', '#4fb8b0', '#e86a9a', '#8f9cb3'];
const HAIRS = ['#3b2a22', '#6b4226', '#1f1d2b', '#c98b4a', '#8a3b2e', '#e2c27a', '#5a4b7a'];
const SKINS = ['#ffd9bf', '#f6c9a5', '#e8b48f', '#ffe3cf'];
const EYE = '#2b2235', BLUSH = '#ff9fb4', PANTS = '#3d4560', SHOE = '#2a2a30';
const SPEED = 55;
// 세션 얼굴은 폴더 이름으로 정한다: 같은 폴더는 언제 열어도 같은 사람 (같은 폴더 두 번째 세션은 머리색만 다른 쌍둥이)
const faceOf = (proj, twin = 0) => { const h = hash('p' + proj); return { hair: HAIRS[((h >>> 4) + twin) % HAIRS.length], skin: SKINS[(h >>> 8) % SKINS.length], style: (h >>> 12) % 5 }; };
let week = {}, starProj = null; // 지난 7일 폴더별 이벤트 수, 그중 1등 폴더 (이 주의 사원)
const weekRank = () => Object.entries(week).sort((a, b) => b[1] - a[1]);
const restar = () => { starProj = weekRank()[0]?.[0] || null; };

class Person {
  constructor(key, name, kind, at) {
    const h = hash(key);
    this.key = key; this.name = name; this.kind = kind; // main | agent | guest
    this.look = kind === 'guest'
      ? { shirt: '#f2c94c', hair: '#4a3020', skin: '#ffe0c8', style: 2 }
      : { shirt: SHIRTS[h % SHIRTS.length], hair: HAIRS[(h >>> 4) % HAIRS.length], skin: SKINS[(h >>> 8) % SKINS.length], style: (h >>> 12) % 5 };
    this.x = at.x; this.y = at.y; this.aisle = at.aisle;
    this.path = []; this.task = null; this.bubble = null; this.desk = null;
    this.busy = false; this.leaving = false; this.gone = false;
    this.lastAct = now; this.nextIdle = now + 5000 + Math.random() * 8000;
    this.dir = 'down'; this.walkT = 0; this.blink = now + 2000 * Math.random(); this.mood = null; this.moodUntil = 0;
  }
  get seat() { return this.desk ? this.desk.seat : this.stand || null; } // 책상이 없으면 스탠딩 자리
  get atSeat() { return this.seat && !this.path.length && this.x === this.seat.x && this.y === this.seat.y; }
  say(text, ms = 2600, color) { this.bubble = { text, until: now + ms, color }; }
  quip(text, ms) { // 장식 대사: 손들었거나 ✋·빨간 글씨 말풍선이 떠 있으면 덮어쓰지 않는다
    const b = this.bubble && now < this.bubble.until ? this.bubble : null;
    if (this.hand || (b && (b.color || b.text.includes('✋')))) return;
    this.say(text, ms);
  }
  think(text, ms = 2400) { this.bubble = { text, until: now + ms, think: true }; } // 생각 말풍선 (구름 모양)
  feel(mood, ms = 1500) { this.mood = mood; this.moodUntil = now + ms; }
  goTo(t) { // 목적지가 막혔으면 옆 빈 칸에 선다 (path.end). 서서 일하는 자리도 그 칸으로 바꿔야 "자리에 있음"(atSeat)이 된다
    this.path = route(this, t); this.aisle = t.aisle;
    if (this.walkOut && t !== DOOR && !this.busy && !this.hand) this.walkOut = false; // 산책하러 문으로 가다가 다른 데로 가게 됐다: 안 풀면 닿은 데서 사라진다 (busy·hand 는 아래 update 가 푼다)
    if (t === this.stand) this.stand = { ...t, ...this.path.end };
    else if (t === this.desk?.seat && !this.path.length) { this.x = t.x; this.y = t.y; } // 의자까지 반 칸도 안 남았으면 걸을 길이 없다. 바로 앉지 않으면 "자리에 있음"이 영영 안 된다
  }
  reroute() { // 배치가 바뀌었다: 걷고 있었으면 같은 목적지로 길을 다시 찾는다. 정해진 장면의 길(goal 없음)은 그대로
    const { src, at: was } = this.task?.target || {}, { obj, at = was } = this.task || {}, o = OFFICE.get(obj ?? src);
    if ((at && (!o || o.noRoom || o.at.x !== at.x || o.at.y !== at.y)) || (src && !OFFICE.get(src))) { this.task = null; if (this.seat) this.goTo(this.seat); return; } // 놀던 물건이나 일하던 물건(workAt)이 없어지거나 옮겨졌다: 그만두고 자리로
    const { goal, end } = this.path; if (!goal || !this.path.length) return;
    const p = route(this, goal); if (!p.length) return; // 이미 다 왔으면 하던 대로 끝낸다
    this.path = p; const t = this.task?.target;
    if (t && t.x === end.x && t.y === end.y) this.task.target = { ...t, ...p.end };
  }
  doTask(type, target, ms, more) { this.goTo(target); this.task = { type, target: { ...target, ...this.path.end }, until: now + ms, ...more }; this.lastAct = now; } // more: 할 일 속성 (wave: 도착해서 팔 휘두르기, resetSpeed: 끝나면 걷는 속도 되돌리기). 오브젝트도 쓴다
  leave() { this.task = null; this.leaving = true; this.goTo(DOOR); openDoor(); if (['main', 'agent'].includes(this.kind)) news('left', this); releaseDesk(this, false); if (this.outside || !this.path.length) this.gone = true; } // 산책 중(밖)이거나 이미 문 앞이면 걸을 길이 없어 바로 퇴근
  update(dt) {
    if (this.outside) return; // 산책 중: 위쪽 줄(05 stroll)에 있다
    if (this.walkOut && (this.busy || this.hand)) { this.walkOut = false; this.speed = SPEED * 2.5; this.rushBack = true; this.say('앗 일이다!'); if (this.seat) this.goTo(this.seat); } // 문으로 가다가 일이 오면 돌아선다
    if (this.kind === 'chii' && !this.fled && (jjNow() || ggNow() || fusion)) chiiFlee(this); // 놀러 온 셋: 징징이·괄괄이가 오면 걷다가도 바로 도망
    if (this.watch) { if (now < this.turnUntil) return; this.watch(this); } // 오브젝트가 만든 사람(로봇 청소기 등): 제자리 회전 중엔 멈추고, 매 프레임 주변 살피기
    if (this.path.length) {
      const p = this.path[0], dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy), step = (this.speed || SPEED) * dt;
      if (d > 0.01) this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      if (d <= step) { this.x = p.x; this.y = p.y; this.path.shift(); if (this.cornerTurn && d > 0.5) this.turnUntil = now + 450; } else { this.x += dx / d * step; this.y += dy / d * step; }
      this.walkT += dt;
      if (!this.path.length) {
        this.dir = 'down'; if (this.leaving) { this.gone = true; openDoor(); }
        else if (this.walkOut) { this.outside = true; openDoor(); walkBegin(this); } // 산책: 문에 닿으면 사무실에서 사라지고 위쪽 줄에 나타난다 (05)
        if (this.rushBack) { this.rushBack = false; this.speed = undefined; }
      }
      return;
    }
    if (this.kind === 'guest') return guestStep(this);
    if (this.kind === 'jj') return jjStep(this);
    if (this.kind === 'gg') return ggStep(this);
    if (this.kind === 'fz') return fzStep(this);
    if (this.kind === 'cleaner') return cleanerStep(this);
    if (this.kind === 'guard') return guardStep(this);
    if (this.kind === 'rider') return riderStep(this);
    if (this.step) return this.step(this); // 오브젝트가 만든 사람: 걷는 중이 아닐 때 할 일을 오브젝트가 정한다
    if (this.kind === 'chii') return chiiStep(this);
    const t = this.task;
    if (t && t.social) { // 쉬는 시간: 일이 들어오거나 상대가 가 버리면 끝
      if (this.busy || this.hand) { this.say('앗 일이다!'); t.until = 0; t.bye = null; }
      else if (t.mate && t.mate.task?.mate !== this) { t.until = 0; t.bye = null; }
      else if (t.talk && pose(this) === 'chat' && pose(t.mate) === 'chat' && now > t.nextLine) { const l = t.talk.shift(); if (l) l[0].say(l[1], 2400); t.nextLine = now + 2700; }
      else if (t.type === 'visit' && pose(this) === 'visit' && !t.arrived) { t.arrived = true; t.until = now + 6000; OFFICE.call(OFFICE.get(t.obj), 'visited', this); } // 오브젝트 자리에 도착 (고양이면 쓰다듬기). 오브젝트가 지워졌으면 그냥 6초 서 있다 돌아감 // 6초는 도착한 뒤부터 (걷는 동안 시간을 다 써서 오자마자 돌아갔다)
      else if (t.obj && pose(this) === t.type) OFFICE.call(OFFICE.get(t.obj), 'taskTick', this); // 오브젝트가 준 할 일을 하는 동안 매번
    }
    if (t && now > t.until) {
      const trash = t.litter || LITTER[t.type];
      if (trash && this.x === t.target.x && this.y === t.target.y && Math.random() < .3) dropLitter(this, trash); // 쉬고 돌아설 때 가끔 쓰레기를 버린다
      if (t.resetSpeed || t.type === 'kick') this.speed = undefined; // 오브젝트가 준 할 일(resetSpeed)·징징이 걷어차기 때 바꾼 속도를 되돌린다
      if (t.bye) this.say(t.bye); this.task = null; if (this.seat) this.goTo(this.seat); }
    if (this.task || !this.atSeat) { this.satAt = 0; return; }
    // 앉자마자 또 딴짓하러 가지 않게 (12-03 사용자): 걷는 동안 타이머가 이미 지나 있었다. 앉은 뒤 15~30초는 쉰다
    if (!this.satAt) { this.satAt = now; this.nextIdle = Math.max(this.nextIdle, now + 15000 + Math.random() * 15000); }
    if (now < this.nextIdle) return;
    this.nextIdle = now + 9000 + Math.random() * 14000;
    if (this.busy) { // 일하는 중인 서브에이전트는 자리에만 있지 않고 돌아다니며 일한다
      if (this.kind === 'agent') { const r = Math.random(); r < .4 ? workAt(this, 'read', 4000) : r < .6 ? workAt(this, 'exec', 4000) : 0; }
      return;
    }
    if (jjNow() || ggNow() || fusion) return; // 방문객이 있으면 창밖 구경 같은 딴짓 없이 괴로워만 한다
    const r = Math.random();
    if (r < .22) { // 오브젝트가 내준 혼자 할 거리 (rest). 없으면 이번엔 그냥 앉아 있는다
      const [o, rest] = offer('rest', (q) => !q.noRoom && standsOf(q).length) || [];
      if (o) { const { ms, hello, ...more } = rest, [x, y] = standsOf(o)[0]; this.doTask(o.id, { x, y, aisle: nearAisle(y, x) }, ms, { ...more, obj: o.id, at: o.at }); if (hello) this.say(hello); }
    }
    else if (r < .34) this.doTask('gaze', spot.window(), 4000);
    else if (r < .48) this.doTask('stretch', this.seat, 1600);
    else if (r < .55) this.say(rnd(LINES.staff.idle));
  }
}

function pose(p) {
  if (p.path.length) return 'walk';
  if (p.task && p.x === p.task.target.x && p.y === p.task.target.y) return p.task.type;
  if (p.atSeat) {
    if (p.busy) return p.kind === 'agent' ? 'type' : 'think';
    if (now - p.lastAct > 40000) return 'doze';
    return 'sit';
  }
  return 'stand';
}

function ggGlasses(H, e2) { // 괄괄이 안경 (반 칸 단위): 모서리를 비워 둥근 가는 갈색 테 두 개 + 코걸이
  for (const d of [0, 7]) { H(5 + d + e2, 10, 3, 1, '#4a3a2a'); H(5 + d + e2, 14, 3, 1, '#4a3a2a'); H(4 + d + e2, 11, 1, 3, '#4a3a2a'); H(8 + d + e2, 11, 1, 3, '#4a3a2a'); }
  H(9 + e2, 11, 2, 1, '#4a3a2a');
}
const halfDot = (ox, oy) => (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(ox) * S + x * S / 2, Math.round(oy) * S + y * S / 2, w * S / 2, h * S / 2); }; // 반 칸 단위로 그리는 붓
function guardCap(hx, hy) { // 경비 아저씨 모자: 정수리에만 얹어 앞으로 넘긴 금발은 그대로 보인다
  const H = halfDot(hx, hy);
  H(3, -7, 14, 5, '#1f2a48'); H(2, -3, 16, 1, '#2b3a66'); H(4, -7, 12, 1, '#33457a'); H(9, -6, 2, 2, '#ffd23f'); H(1, -2, 18, 1, '#111827');
}
function guardFace(p, hx, hy) { // 경비 아저씨: 정수리가 부푼 금발을 오른쪽으로 휙 넘기고, 하얀 눈가에 실눈, 오므린 입. 옆으로 걸으면 다른 직원처럼 이목구비만 살짝 그쪽으로
  const side = pose(p) === 'walk' ? (p.dir === 'left' ? -1 : p.dir === 'right' ? 1 : 0) : 0;
  const H0 = halfDot(hx, hy), L = p.look, SH = '#c98a5c', HL = '#fff3a8', HS = '#d6a83a';
  const H = (x, y, w, h, c) => H0(y >= 8 ? x + side * 2 : x, y, w, h, c); // 눈 아래(이목구비)만 한 칸 옮긴다
  R(hx + 1, hy + 3, 8, 5, L.skin); R(hx + 2, hy + 8, 6, 1, L.skin);
  H(0, -2, 20, 3, L.hair); H(-2, 0, 4, 9, L.hair); H(18, 0, 3, 6, L.hair); H(3, 4, 17, 3, L.hair); H(18, 3, 4, 3, L.hair); H(20, 4, 2, 2, L.hair);
  H(5, -1, 9, 1, HL); H(7, 4, 8, 1, HL); H(4, 6, 14, 1, HS);
  H(4, 9, 5, 3, '#f8dcc0'); H(11, 9, 5, 3, '#f8dcc0'); H(4, 8, 4, 1, HS); H(12, 8, 4, 1, HS); // 하얀 눈가 + 옅은 눈썹
  H(5, 10, 3, 1, EYE); H(12, 10, 3, 1, EYE); H(9, 12, 2, 2, SH); H(3, 14, 2, 2, SH); H(15, 14, 2, 2, SH);
  if (now < (p.shoutUntil || 0)) H(7, 15, 6, 3, '#7a1f2a'); else { H(8, 15, 4, 2, '#c8645c'); H(9, 15, 2, 1, '#7a2a2a'); } // 고함 / 오므린 입
  guardCap(hx, hy);
}
function drawMelting(p) { // 폭격 맞는 괄괄이: 발밑 기준으로 납작하게 퍼지며 녹고, 피 웅덩이가 번지고, 머리에서 피가 분수처럼 솟는다
  const m = p.melt, fx = Math.round(p.x), fy = Math.round(p.y);
  g.globalAlpha = .85; R(fx - 4 - Math.round(m * 9), fy - 1, 9 + Math.round(m * 18), 2, '#9a0f1c'); R(fx - 2 - Math.round(m * 6), fy, 5 + Math.round(m * 12), 1, '#c8102e'); g.globalAlpha = 1; // 피 웅덩이
  g.save(); g.translate(fx * S, fy * S); g.scale(1 + m * .6, 1 - m * .8); g.translate(-fx * S, -fy * S);
  p.meltDrawing = true; drawPerson(p); p.meltDrawing = false;
  g.restore();
  if (RM.matches) return;
  const top = fy - 18 * (1 - m * .8);
  for (let i = 0; i < 8; i++) { // 피 분수: 위로 솟았다가 포물선으로 떨어진다
    const k = (now / 700 + i / 8) % 1, a = (i % 2 ? 1 : -1) * (.3 + (i % 4) * .25);
    R(Math.round(fx + Math.sin(a) * k * 16), Math.round(top - Math.cos(a) * k * 14 + k * k * 20), 1, 1 + (i % 2), i % 3 ? '#d01020' : '#ff3040');
  }
}
function drawPerson(p) {
  if (p.kind === 'chii') return drawChii(p);
  if (p.kind === 'rider') return drawRider(p);
  if (p.kind === 'fz') return drawFz(p);
  if (p.fuseHide && !p.fuseDrawing) return; // 합체 중인 징징이·괄괄이 (drawMelt 가 녹여 그린다)
  if (p.lieA && !p.lieDrawing) { const fx = p.x * S, fy = p.y * S; g.save(); g.translate(fx, fy); g.rotate(p.lieA); g.translate(-fx, -fy); p.lieDrawing = true; drawPerson(p); p.lieDrawing = false; g.restore(); return; } // 징징괄괄이 터진 뒤 날아가 쓰러진 둘 (발밑 기준으로 돌린다)
  if (p.melt > 0 && !p.meltDrawing) return drawMelting(p);
  if (p.air && !p.airDrawing) return; // 공중의 경비 아저씨 (drawOugi 가 돌려 그린다)
  if (p.phase === 'sliced' && !p.sliceDrawing) return drawSliced(p);
  if (jjHidden(p) || (p.phase === 'blink' && !RM.matches && Math.floor(now / 90) % 2)) return; // 패싸움 구름 속 / 사라지기 전 깜빡임
  if (p.gat && !p.gatDrawing) { // 징징이 개틀링: 눈 아래(머리 위에서 6.5칸)를 잘라, 아래는 제자리·윗머리는 올려서 두 번 그린 뒤 틈과 총을 얹는다 (03 drawGatHead)
    const top = Math.round(p.y) - 16, cut = (top + 6.5) * S, lift = gatLift(p) * S;
    p.gatDrawing = true;
    try {
      g.save(); g.beginPath(); g.rect(0, cut, W * S, H * S); g.clip(); drawPerson(p); g.restore();
      g.save(); g.translate(0, -lift); g.beginPath(); g.rect(0, 0, W * S, cut); g.clip(); drawPerson(p); g.restore();
    } finally { p.gatDrawing = false; }
    return drawGatHead(p, Math.round(p.x) - 5, top);
  }
  const L = p.look, ps = pose(p), t = now / 1000;
  const acting = (fn, ...a) => (ps === p.task?.type ? OFFICE.call(OFFICE.get(p.task.obj), fn, p, ...a) : undefined), act = acting('taskPose') || {}; // 오브젝트가 준 할 일을 하는 자세 (폴짝, 팔 들기)
  const x = Math.round(p.x) - 5, y = Math.round(p.y) - 16 - (act.hop || 0);
  const back = (ps === 'walk' && p.dir === 'up') || ['exec', 'gaze', 'board'].includes(ps);
  const bob = p.gat ? 0 : (ps === 'walk') ? (Math.floor(p.walkT * 8) % 2) : (['sit', 'think', 'doze', 'stand'].includes(ps) && !p.frozen ? (Math.floor(t * 0.8 + (hash(p.key) % 7)) % 2) : 0);
  const armsUp = ps === 'stretch' || ps === 'exec' || ((['board', 'tidy'].includes(ps) || (p.task?.wave && ps === p.task.type)) && Math.floor(t * 3) % 2); // wave: 오브젝트가 준 할 일
  // 그림자
  g.globalAlpha = .22; R(x + 2, y + 16, 6, 1, '#000'); g.globalAlpha = 1;
  if (p.kind === 'cleaner') drawCart(p, x, y);
  // 다리
  const step = ps === 'walk' ? Math.floor(p.walkT * 8) % 2 : -1;
  const jj = p.kind === 'jj';
  if (jj) { // 징징이: 수수한 원피스 아래 맨다리 + 갈색 구두, 그 뒤로 헤그리드처럼 허리까지 오는 덥수룩한 산발
    R(x + 3, y + 14, 2, 1, L.skin); R(x + 5, y + 14, 2, 1, L.skin);
    R(x + 3, y + (step === 0 ? 14 : 15), 2, 1, '#4a3a2e'); R(x + 5, y + (step === 1 ? 14 : 15), 2, 1, '#4a3a2e');
    const my = y + bob, M = L.hair, M2 = '#3a3035';
    // 긴 웨이브 펌: 정수리는 차분하고, 귀 아래부터 굵은 웨이브로 풍성하게 퍼져 가슴께까지
    R(x + 2, my - 2, 6, 1, M); R(x, my - 1, 10, 1, M); R(x - 1, my, 12, 1, M); R(x - 2, my + 1, 14, 3, M); // 정수리는 둥글게
    R(x - 3, my + 3, 16, 4, M); R(x - 4, my + 6, 18, 7, M); // 아래로 갈수록 살짝 더 부하게
    R(x - 5, my + 7, 1, 2, M); R(x - 5, my + 10, 1, 2, M); R(x + 14, my + 8, 1, 2, M); R(x + 14, my + 11, 1, 2, M); // 바깥으로 물결치는 윤곽
    R(x - 4, my + 13, 3, 1, M); R(x + 11, my + 13, 3, 1, M); R(x - 3, my + 14, 2, 1, M); R(x + 12, my + 14, 2, 1, M); // 동글게 말린 끝
    R(x - 3, my + 5, 1, 2, M2); R(x - 2, my + 7, 1, 2, M2); R(x - 3, my + 9, 1, 2, M2); R(x - 2, my + 11, 1, 2, M2); // 웨이브 결 (지그재그 윤기)
    R(x + 12, my + 5, 1, 2, M2); R(x + 11, my + 7, 1, 2, M2); R(x + 12, my + 9, 1, 2, M2); R(x + 11, my + 11, 1, 2, M2);
    if (p.beat) { R(x - 2, my - 1, 1, 1, M); R(x + 2, my - 2, 1, 2, M); R(x + 8, my - 2, 1, 1, M); R(x + 11, my, 1, 1, M); R(x - 5, my + 8, 1, 1, M); R(x + 14, my + 10, 1, 1, M); } // 맞아서 부스스
  } else if (now < (p.kickUntil || 0)) { // 징징이 발차기: 한 다리로 서서 다른 다리를 옆으로 쭉 (03 kickTick)
    const sd = p.kickSide || 1;
    R(x + 4, y + 13, 2, 3, PANTS); R(x + 4, y + 15, 2, 1, SHOE);
    R(sd > 0 ? x + 6 : x + 1, y + 12, 3, 2, PANTS); R(sd > 0 ? x + 9 : x - 1, y + 12, 2, 2, SHOE);
  } else {
    R(x + 3, y + 13, 2, step === 0 ? 2 : 3, PANTS); R(x + 5, y + 13, 2, step === 1 ? 2 : 3, PANTS);
    R(x + 3, y + (step === 0 ? 14 : 15), 2, 1, SHOE); R(x + 5, y + (step === 1 ? 14 : 15), 2, 1, SHOE);
    if (p.kind === 'gg' && step >= 0 && !RM.matches) { g.globalAlpha = .7; R(x + (step ? 7 : 0), y + 15, 2, 1, '#efe4cc'); g.globalAlpha = 1; } // 괄괄이: 쿵쿵 걸을 때 먼지
  }
  // 몸
  const by = y + 9 + bob;
  R(x + 2, by, 6, 4, L.shirt);
  R(x + 4, by, 2, 1, '#ffffff55');
  if (jj) { // 수수한 원피스: 아래로 살짝 퍼지고 걸을 때 치맛단만 흔들림
    const sw = step === 0 ? -1 : step === 1 ? 1 : 0;
    R(x + 1, by + 3, 8, 1, L.shirt); R(x + 1 + sw, by + 4, 8, 1, '#776d60');
  }
  if (p.kind === 'main' && !back) R(x + 3, by + 2, 1, 1, '#ffb066'); // Claude 배지
  if (p.kind === 'cleaner' && !back) { R(x + 3, by + 1, 4, 3, '#f4f1ea'); R(x + 3, by, 1, 1, '#f4f1ea'); R(x + 6, by, 1, 1, '#f4f1ea'); } // 흰 앞치마
  if (p.kind === 'guard' && !back) { const B = halfDot(x, by); B(5, 0, 4, 2, '#ffffff'); B(11, 0, 4, 2, '#ffffff'); B(9, 0, 2, 1, '#a00e22'); B(9, 1, 2, 8, '#d01c34'); B(8, 8, 4, 1, '#d01c34'); B(4, 2, 1, 6, '#1b2545'); B(15, 2, 1, 6, '#1b2545'); } // 흰 셔츠 깃 + 벨트 아래까지 내려오는 빨간 넥타이
  if (p.kind === 'cleaner' && p.phase === 'scrub') drawMop(p, x, by);
  if (p.kind === 'cleaner' && p.phase === 'whack') drawWhack(p, x, by);
  const lUp = act.left || armsUp, rUp = armsUp || p.hand || act.right || now < (p.pressUntil || 0), wave = p.hand && !RM.matches ? Math.floor(t * 4) % 2 : 0; // 손들기: 오른손 흔들기
  const clap = jj && now < (p.clapUntil || 0) && !RM.matches, shut = clap && Math.floor(now / 140) % 2; // 징징이 혼자 박수: 손을 가슴 앞에서 붙였다 뗐다
  if (clap) {
    const o = shut ? 2 : 0;
    R(x + 1, by, 1, 2, L.shirt); R(x + 2, by + 1, o, 1, L.shirt); R(x + 2 + o, by + 1, 1, 1, L.skin);
    R(x + 8, by, 1, 2, L.shirt); R(x + 8 - o, by + 1, o, 1, L.shirt); R(x + 7 - o, by + 1, 1, 1, L.skin);
    if (shut) T('짝', p.x + (Math.floor(now / 280) % 2 ? -13 : 13), p.y - 7, '#d0141e', 12); // 산발 바깥 양옆에 번갈아
  } else if (lUp) { R(x + 1, by - 3, 1, 3, L.shirt); R(x + 1, by - 4, 1, 1, L.skin); } else { R(x + 1, by, 1, 3, L.shirt); R(x + 1, by + 3, 1, 1, L.skin); }
  if (clap) {} else if (rUp) { R(x + 8 + wave, by - 3, 1, 3, L.shirt); R(x + 8 + wave, by - 4, 1, 1, L.skin); } else { R(x + 8, by, 1, 3, L.shirt); R(x + 8, by + 3, 1, 1, L.skin); }
  deco('outfit', p, { x, y, by, back, lUp, rUp, wave, L }); // 테마 옷 (여름 수영복, 새해 색동 소매, 8비트 악당 등껍질). 몸통 기준 좌표를 넘긴다
  if (p.done && !p.desk && p.kind === 'main') drawFlag(x + 11, y + 1);
  if (ps === 'read') { R(x + 2, by, 6, 4, '#fffdf5'); R(x + 3, by + 1, 4, 1, '#9ab0c8'); R(x + 3, by + 2, 3, 1, '#9ab0c8'); }
  acting('taskHold', { x, y, by }); // 손에 든 것 (머리보다 뒤)
  // 머리 (2등신: 머리가 크다)
  const hx = x + (ps === 'doze' ? (Math.floor(t * .5) % 2) : 0), hy = y + bob;
  const hair = L.hair;
  R(hx + 1, hy, 8, 1, hair); R(hx, hy + 1, 10, 3, hair);
  if (p.kind === 'cleaner') { R(hx + 1, hy - 1, 8, 1, '#e86a9a'); R(hx, hy, 10, 2, '#e86a9a'); R(hx + 2, hy, 1, 1, '#ffffff99'); R(hx + 6, hy + 1, 1, 1, '#ffffff99'); R(hx + 9, hy + 2, 2, 1, '#e86a9a'); R(hx + 10, hy + 3, 1, 1, '#e86a9a'); } // 분홍 두건 + 매듭
  if (back) { R(hx, hy + 4, 10, 4, hair); R(hx + 1, hy + 8, 8, 1, hair); if (p.kind === 'guard') guardCap(hx, hy); }
  else if (p.kind === 'guard') guardFace(p, hx, hy);
  else {
    R(hx + 1, hy + 3, 8, 5, L.skin); R(hx + 2, hy + 8, 6, 1, L.skin);
    R(hx, hy + 4, 1, 3, hair); R(hx + 9, hy + 4, 1, 3, hair); // 옆머리
    R(hx + 1, hy + 3, 3, 1, hair); R(hx + 7, hy + 3, 2, 1, hair); // 앞머리
    const ex = p.dir === 'left' && ps === 'walk' ? -1 : p.dir === 'right' && ps === 'walk' ? 1 : 0;
    const closed = ps === 'doze' || p.mood === 'happy' || (now > p.blink && now < p.blink + 130);
    if (now > p.blink + 130) p.blink = now + 2500 + Math.random() * 3500;
    if (p.beat) { // 묵사발: 멍든 눈, 부은 볼, 이마 반창고, 삐뚤어진 입, 머리 위 혹
      R(hx + 1, hy + 4, 3, 3, '#7b5ea7'); R(hx + 2, hy + 5, 2, 1, EYE);
      R(hx + 6, hy + 5, 2, 1, EYE); R(hx + 7, hy + 6, 3, 2, '#ff9a8a');
      R(hx + 3, hy + 7, 1, 1, '#b4485c'); R(hx + 4, hy + 8, 1, 1, '#b4485c'); R(hx + 5, hy + 7, 1, 1, '#b4485c');
      R(hx + 6, hy + 3, 3, 1, '#f3d9a4'); R(hx + 7, hy + 2, 1, 3, '#f3d9a4');
      R(hx + 3, hy - 5, 3, 2, '#ffb1a0');
    } else if (p.kind === 'jj') { // 징징이: 얼굴만 반 칸 도트. 한쪽만 치켜든 눈썹, 짝짝이 실눈, 돼지코, 삐뚤어진 입, 털 난 점
      R(hx + 5, hy, 1, 3, '#3a3035'); // 가운데 가르마 (앞머리 없음)
      R(hx, hy + 3, 1, 6, hair); R(hx + 9, hy + 3, 1, 6, hair); R(hx + 1, hy + 3, 1, 2, hair); R(hx + 8, hy + 3, 1, 2, hair); // 얼굴 옆으로 흘러내리는 머리
      const ox = Math.round(hx) * S, oy = Math.round(hy) * S, H = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(ox + x * S / 2, oy + y * S / 2, w * S / 2, h * S / 2); }; // 반 칸 단위
      const e2 = ex * 2;
      H(3 + e2, 8, 5, 1, '#2a2025'); H(12 + e2, 9, 4, 1, '#2a2025'); H(15 + e2, 8, 1, 1, '#2a2025'); // 눈썹: 오른쪽만 치켜듦
      if (p.gat) { H(3, 9, 5, 3, '#f4efe2'); H(12, 10, 4, 3, '#f4efe2'); H(5, 10, 1, 1, EYE); H(13, 11, 1, 1, EYE); } // 개틀링 중: 실눈이 동그랗게 뜨이고 바늘 같은 눈동자 (불쾌한 골짜기)
      else { H(3 + e2, 10, 5, 1, EYE); H(12 + e2, 11, 4, 1, EYE); } // 짝짝이 실눈
      H(7, 11, 6, 2, '#f4a0a8'); H(8, 12, 1, 1, '#6a2a30'); H(11, 12, 1, 1, '#6a2a30'); // 돼지코
      if ((p.bubble && now < p.bubble.until) || p.gat) { H(6, 14, 7, 3, '#7a1f2a'); H(8, 14, 2, 1, '#fff8e0'); } // 웃을 때: 쩍 벌린 입 + 뻐드렁니
      else { H(6, 15, 3, 1, '#b4485c'); H(9, 14, 4, 1, '#b4485c'); } // 평소: 삐뚤어진 입
      H(4, 14, 1, 1, '#4a2a20'); H(3, 13, 1, 1, '#4a2a20'); // 털 난 점
    } else if (p.kind === 'gg') { // 괄괄이: 얼굴만 반 칸 도트. 숱 많은 앞머리, 튀어나온 귀, 동그란 가는 테 안경, 넓은 코, 도톰한 입 (화나면 얼굴만 빨개진다)
      const ox = Math.round(hx) * S, oy = Math.round(hy) * S, H = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(ox + x * S / 2, oy + y * S / 2, w * S / 2, h * S / 2); }; // 반 칸 단위, 좌우 대칭은 x ↔ 19 - x
      const e2 = ex * 2, SH = '#d9a07c';
      H(-1, 11, 2, 4, L.skin); H(19, 11, 2, 4, L.skin); H(0, 12, 1, 2, SH); H(19, 12, 1, 2, SH); // 귀
      H(2, 6, 16, 2, hair); for (const bx of [2, 3, 5, 6, 8, 11, 12, 14, 16, 17]) H(bx, 8, 1, 1, hair); // 눈썹 바로 위까지 덮는 덥수룩한 앞머리 (끝이 들쭉날쭉)
      H(3, -1, 14, 1, hair); // 정수리 숱
      if (p.mood === 'angry' && now < p.moodUntil) { g.globalAlpha = .35; R(hx + 1, hy + 4, 8, 4, '#ff2a2a'); g.globalAlpha = 1; }
      H(4 + e2, 9, 4, 1, '#2a2025'); H(12 + e2, 9, 4, 1, '#2a2025'); // 눈썹
      H(5 + e2, 12, 2, 1, EYE); H(13 + e2, 12, 2, 1, EYE); // 작은 눈
      ggGlasses(H, e2);
      H(9, 14, 2, 1, SH); H(8, 15, 1, 1, '#b07a5c'); H(11, 15, 1, 1, '#b07a5c'); // 넓은 코: 콧등 그림자 + 콧방울
      if (now < (p.shoutUntil || 0)) H(8, 16, 4, 2, '#7a1f2a'); // 소리칠 때 벌린 입
      else { H(8, 16, 4, 1, '#a85a5a'); H(7, 17, 6, 1, '#c98a84'); } // 도톰한 입술
    } else if (p.mood === 'angry' && now < p.moodUntil) { // 화남: 빨개진 얼굴, 치켜 올라간 눈썹, 가늘어진 눈, 앙다문 입
      g.globalAlpha = .35; R(hx + 1, hy + 4, 8, 4, '#ff2a2a'); g.globalAlpha = 1;
      R(hx + 1 + ex, hy + 4, 2, 1, EYE); R(hx + 3 + ex, hy + 5, 1, 1, EYE); R(hx + 7 + ex, hy + 4, 2, 1, EYE); R(hx + 6 + ex, hy + 5, 1, 1, EYE);
      R(hx + 2 + ex, hy + 6, 2, 1, EYE); R(hx + 6 + ex, hy + 6, 2, 1, EYE); R(hx + 3, hy + 7, 4, 1, '#7a1f2a');
    } else if (p.mood === 'shock' && now < p.moodUntil) {
      R(hx + 2 + ex, hy + 4, 2, 2, '#fff'); R(hx + 6 + ex, hy + 4, 2, 2, '#fff');
      R(hx + 3 + ex, hy + 5, 1, 1, EYE); R(hx + 6 + ex, hy + 5, 1, 1, EYE); R(hx + 4, hy + 7, 2, 1, '#b4485c');
    } else {
      if (closed) { R(hx + 2 + ex, hy + 6, 2, 1, EYE); R(hx + 6 + ex, hy + 6, 2, 1, EYE); }
      else { R(hx + 2 + ex, hy + 5, 2, 2, EYE); R(hx + 6 + ex, hy + 5, 2, 2, EYE); R(hx + 2 + ex, hy + 5, 1, 1, '#fff'); R(hx + 6 + ex, hy + 5, 1, 1, '#fff'); }
      R(hx + 4 + ex, hy + 7, 2, 1, p.mood === 'happy' ? '#d0506a' : '#c06070');
    }
    if (p.kind !== 'gg') { R(hx + 1, hy + 7, 1, 1, BLUSH); R(hx + 8, hy + 7, 1, 1, BLUSH); } // 괄괄이는 볼터치 없음
    if (p.kind === 'gg' && p.beat) { // 묵사발 괄괄이: 멍든 얼굴 위에 금 간 안경
      const ox = Math.round(hx) * S, oy = Math.round(hy) * S, H = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(ox + x * S / 2, oy + y * S / 2, w * S / 2, h * S / 2); };
      ggGlasses(H, 0); H(6, 11, 1, 1, '#fff'); H(7, 12, 1, 1, '#fff'); H(5, 13, 1, 1, '#fff');
    }
    if (now < (p.bleedUntil || 0)) { // 귀에서 피가 주르륵
      const k = Math.min(4, Math.floor((now - p.bleedUntil + 6000) / 300)), dk = RM.matches ? 0 : (now / 450) % 1;
      for (const ex2 of [hx, hx + 9]) { R(ex2, hy + 5, 1, 1 + k, '#d01020'); if (k >= 4) R(ex2, hy + 10 + dk * 5, 1, 1, '#d01020'); }
    }
  }
  if (p.mood === 'angry' && now < p.moodUntil && !RM.matches) T('💢', p.x + 6, p.y - 16 - (Math.floor(now / 200) % 2), '#e02020', 16); // 화난 표시
  if (p.mood && now > p.moodUntil) p.mood = null;
  if (p.beat && !RM.matches) for (let i = 0; i < 3; i++) { const a = now / 300 + i * 2.1; R(hx + 5 + Math.cos(a) * 7, hy - 7 + Math.sin(a) * 2, 1, 1, '#ffd23f'); } // 빙빙 도는 별
  if (!back && (ctxOf(p) >= 70 || (p.mood === 'sweat' && now < p.moodUntil))) { const k = RM.matches ? 0 : Math.floor(now / 250) % 4; R(hx + 10, hy + 2 + k, 1, 2, '#7cc8ff'); R(hx + 10, hy + 2 + k, 1, 1, '#d8f0ff'); } // 컨텍스트가 차면 땀
  // 머리 모양
  if (L.style === 0) { R(hx + 5, hy - 1, 1, 1, hair); R(hx + 6, hy - 2, 1, 1, hair); } // 바보털
  if (L.style === 1) { R(hx + 3, hy - 2, 4, 2, hair); } // 똥머리
  if (L.style === 2) { R(hx, hy, 10, 2, p.kind === 'guest' ? '#e2574c' : '#4a6fa5'); R(hx + (back ? 0 : 1), hy + 2, 9, 1, p.kind === 'guest' ? '#c0443a' : '#3a5a8a'); } // 모자
  if (L.style === 3) { R(hx + 1, hy - 1, 2, 1, hair); R(hx + 7, hy - 1, 2, 1, hair); R(hx + 1, hy - 2, 1, 1, hair); R(hx + 8, hy - 2, 1, 1, hair); } // 고양이 귀
  if (L.style === 4) { R(hx + 6, hy, 3, 1, '#ff8fb1'); } // 머리핀
  drawHat(p, hx, hy, back); // 스킨 모자 (기본 스킨이면 안 그림)
  if (p.kind === 'gg') { // 살짝 둥근 윗면 + 곧게 떨어지는 옆선 + 왼쪽 가르마
    R(hx + 2, hy - 2, 6, 1, hair); R(hx + 1, hy - 1, 8, 1, hair); R(hx, hy, 10, 1, hair);
    R(hx, hy + 1, 1, 6, hair); R(hx + 9, hy + 1, 1, 6, hair);
    R(hx + 3, hy - 2, 4, 1, '#2a2730'); // 윗면 윤기 (가르마 없이 앞머리가 통째로 내려옴)
  }
  acting('taskDraw', { x, y, by }); // 손에 든 것
}

function drawFlag(px, py) { // 완료 깃발 (px,py = 깃대 꼭대기)
  const w = RM.matches ? 0 : Math.floor(now / 400) % 2;
  R(px, py, 1, 8, '#6b4e30'); R(px + 1, py, 4, 3, '#3fbf6f'); R(px + 1 + 3, py + w, 1, 3 - w, '#3fbf6f');
  R(px + 2, py + 1, 1, 1, '#ffffff'); R(px + 3, py, 1, 1, '#ffffff');
}
function drawHandBadge(p) { // 손 든 세션 머리 위 "!"
  const b = RM.matches ? 0 : Math.abs(Math.sin(now / 180)) * 10;
  const cx = (p.x + 9) * S, cy = (p.y - 17) * S - b;
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#c0443a'; g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cy, 13, 0, Math.PI * 2); g.fill(); g.stroke();
  g.font = `900 18px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c0443a'; g.fillText('!', cx, cy + 1);
}
// ───────── 머리 위 이름표·말풍선 ─────────
// 1) 사람마다 그릴 것(말풍선 또는 이름표)의 크기를 재고 2) 겹치면 비켜 놓은 뒤 3) 그린다.
// 비키기: 중요한 말(징징이·손들기·빨간 글씨)부터 제자리를 차지하고, 겹치는 말풍선은 그 위로 올라간다(꼬리를 늘여 머리를 가리킴).
// 이름표는 말풍선에 가리면 그동안 숨기고, 이름표끼리 겹치면 위로 올린다.
// 이름표 아래 끝(머리 위)이 원점이고 글자 배율(TS)만큼 키운다: 칸이 줄어도 글자는 덜 작아지고, 커질 때 머리를 덮지 않고 위로 자란다
function drawLabelExtras(p) { // 손든 표시, 맞은 별, 조는 z (그림이라 비키지 않는다)
  if (p.hand) drawHandBadge(p);
  if (p.bonkUntil > now) for (let i = 0; i < 3; i++) { // 대걸레에 맞은 머리 위로 별이 빙빙
    const a = now / 160 + i * 2.1, sx = Math.round(p.x + Math.cos(a) * 7), sy = Math.round(p.y - 25 + Math.sin(a) * 2);
    R(sx, sy - 1, 1, 3, '#ffd23f'); R(sx - 1, sy, 3, 1, '#ffd23f');
  }
  if (pose(p) === 'doze' && !RM.matches) {
    const k = (now / 900) % 1;
    g.globalAlpha = 1 - k; T('z', p.x + 6 + k * 3, p.y - 22 - k * 6, '#7aa2ff', 14 + k * 6); g.globalAlpha = 1;
  }
}
// 화면 밖으로 안 나가게: 원점(x0)에서 k 배로 그릴 때, 캔버스 안에 드는 왼쪽 좌표 (원점 기준)
const fitK = (w) => Math.min(TS, (W * S - 8) / w); // 폭이 캔버스보다 넓으면 배율을 줄여서 화면 안에 들게
const fitX = (x0, w, k = TS) => Math.min(Math.max(-w / 2, (4 - x0) / k), (W * S - 4 - x0) / k - w);
const fitY = (y0, top, k = TS) => Math.max(top, (4 - y0) / k); // 위쪽도 같은 식 (로봇 말풍선)
function labelBox(p) {
  const x0 = p.x * S, y0 = (p.y - (p.labelUp ?? (p.kind === 'fz' ? 27 : p.kind === 'jj' ? 23 : p.kind === 'rider' ? 31 : 19)) - (SK.deco?.hat ? 6 : 0)) * S + 9; // 징징이는 머리가 커서 이름표를 더 위에. 스킨 모자가 있으면 모자 위로. labelUp: 오브젝트가 정한 높이 (청소기는 납작해서 6)
  const b = p.bubble && now < p.bubble.until ? p.bubble : null;
  if (!b) p.bubble = null;
  if (b) {
    const jj = p.kind === 'jj' && !b.think; // 징징이 대사: 큰 말풍선, 큰 궁서체, 빨간 글씨
    const font = jj ? `700 ${b.big ? 54 : 36}px "궁서", Gungsuh, GungsuhChe, serif` : `700 15px ${FONT}`; // big: 징징이가 들어오며 처음 웃을 때
    g.font = font;
    const w = g.measureText(b.text).width + (jj ? 36 : 18), h = jj ? (b.big ? 78 : 54) : 26;
    const prio = jj || b.color || b.text.includes('✋') ? 0 : b.think ? 2 : 1;
    const k = fitK(w);
    return { p, x0, y0, b, jj, font, w, h, k, bx: fitX(x0, w, k), by: -h - 13, top: b.think ? 12 : 0, prio };
  }
  // 팀 이름표: 세션과 그 세션이 부른 서브에이전트는 이름표 전체가 같은 팀 색. 서브에이전트는 앞에 🤖
  const team = p.kind === 'main' ? p : p.kind === 'agent' && p.parent;
  const star = p.kind === 'main' && p.proj && p.proj === starProj; // 이 주의 사원: 이름표에 왕관 + 금테 (머리 위는 이름표에 가려서)
  const label = p.kind === 'agent' ? `🤖 ${p.name}` : star ? `👑 ${p.name}` : p.name;
  const bg = team ? team.look.shirt : p.kind === 'guest' ? '#c0443a' : p.kind === 'jj' ? '#e2366f' : p.kind === 'gg' ? '#d9480f' : p.kind === 'fz' ? '#6a1b9a' : '#4b3f73';
  g.font = `700 12px ${FONT}`;
  const w = g.measureText(label).width + 12;
  const k = fitK(w);
  return { p, x0, y0, label, bg, star, w, h: 18, k, bx: fitX(x0, w, k), by: -18, top: 0, prio: 3 };
}
function placeLabels(items) {
  items.sort((a, b) => a.prio - b.prio || b.p.y - a.p.y); // 중요한 것 먼저, 같으면 앞(아래쪽)에 선 사람 먼저
  const placed = [], gap = 3;
  const rect = (it) => ({ l: it.x0 + it.bx * it.k, r: it.x0 + (it.bx + it.w) * it.k, t: it.y0 + (it.by + it.dy - it.top) * it.k, b: it.y0 + (it.by + it.dy + it.h) * it.k });
  const hitOf = (a) => placed.find((q) => a.l < q.r + gap && q.l < a.r + gap && a.t < q.b + gap && q.t < a.b + gap);
  for (const it of items) {
    it.dy = 0;
    for (let n = 0; n < 12; n++) { // ponytail: 겹친 상대 위로 한 칸씩 올리는 단순 반복. 사람이 수십 명이 되면 느려질 수 있다
      const a = rect(it), hit = hitOf(a);
      if (!hit) break;
      if (!it.b && hit.bubble) { it.hide = true; break; } // 이름표가 말풍선에 가리면 숨긴다
      it.dy -= (a.b - hit.t + gap) / it.k + .01;
    }
    if (it.hide) continue;
    const a = rect(it);
    if (a.t < 4) { // 위로 화면 밖: 이름표는 숨기고 말풍선은 맨 위에
      if (!it.b) { it.hide = true; continue; }
      it.dy += (4 - a.t) / it.k;
      if (it.prio >= 1 && hitOf(rect(it))) { it.hide = true; continue; } // 내려오다 피했던 것과 다시 겹치면 덜 중요한 말풍선은 이번엔 숨긴다
    }
    placed.push({ ...rect(it), bubble: !!it.b });
  }
}
function drawLabelItem(it) {
  if (it.hide) return;
  g.save(); g.translate(it.x0, it.y0); g.scale(it.k, it.k);
  try { drawLabelText(it); } finally { g.restore(); }
}
function drawLabelText(it) {
  const x = 0, y = -9, { p, w, h, bx } = it, by = it.by + it.dy; // 원점 기준. y = 원래 이름표 가운데
  if (it.b) {
    const jj = it.jj;
    g.font = it.font;
    if (it.dy < -1) { g.strokeStyle = '#2b2235'; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(x, by + h + 6); g.lineTo(x, -5); g.stroke(); g.setLineDash([]); } // 비켜 올라간 말풍선: 점선으로 머리까지
    if (p.bubble.think) { // 생각 말풍선: 굵게 테두리를 먼저 다 그리고 흰색으로 덮어서 구름 하나로 보이게
      const shapes = () => [() => g.roundRect(bx, by, w, h, h / 2), () => g.arc(bx + w * .3, by + 2, 9, 0, Math.PI * 2), () => g.arc(bx + w * .65, by + 1, 11, 0, Math.PI * 2),
        () => g.arc(x + 7, y - 1, 4, 0, Math.PI * 2), () => g.arc(x + 11, y + 4, 2.5, 0, Math.PI * 2)]; // 작은 구름은 원점(머리 위) 위에 둔다
      g.strokeStyle = '#2b2235'; g.lineWidth = 6; shapes().forEach((s) => { g.beginPath(); s(); g.stroke(); });
      g.fillStyle = '#fff'; shapes().forEach((s) => { g.beginPath(); s(); g.fill(); });
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#6a6480'; g.fillText(p.bubble.text, bx + w / 2, by + h / 2 + 1);
      return;
    }
    g.fillStyle = '#fff'; g.strokeStyle = '#2b2235'; g.lineWidth = 3;
    g.beginPath(); g.roundRect(bx, by, w, h, 9); g.moveTo(x - 6, by + h); g.lineTo(x, by + h + 8); g.lineTo(x + 6, by + h); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.fillRect(x - 5, by + h - 3, 10, 4);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = jj ? '#d0141e' : p.bubble.color || '#2b2235'; g.fillText(p.bubble.text, bx + w / 2, by + h / 2 + 1);
    return;
  }
  g.font = `700 12px ${FONT}`;
  g.fillStyle = it.bg; g.strokeStyle = it.star ? '#ffd23f' : '#ffffffcc'; g.lineWidth = it.star ? 3 : 2;
  g.beginPath(); g.roundRect(bx, by, w, h, 8); g.fill(); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = inkOn(it.bg); g.fillText(it.label, bx + w / 2, by + h / 2 + 1);
}

// ───────── 손님(나) ─────────
function guestStep(gp) {
  if (gp.phase === 'in') {
    gp.phase = 'talk'; gp.talkUntil = now + 2600;
    gp.say(rnd(LINES.staff.askHelp));
    const host = gp.host;
    setTimeout(() => { if (!host.gone) { host.say(rnd(LINES.staff.helpOk)); host.feel('happy', 1200); } }, 700);
  } else if (gp.phase === 'talk' && now > gp.talkUntil) {
    gp.phase = 'out'; gp.leave();
  }
}
function spawnGuest(host) {
  if (document.hidden) return; // 창이 가려진 동안은 화면이 멈춰 있어서, 손님이 쌓였다가 한꺼번에 겹쳐 나온다
  const old = people.findIndex((p) => p.kind === 'guest' && p.host === host);
  if (old >= 0) people.splice(old, 1); // 한 직원에게 손님은 한 명만
  const gp =new Person('guest', '나', 'guest', { x: DOOR.x, y: 46, aisle: A_TOP });
  gp.host = host; gp.phase = 'in';
  const s = host.desk?.seat, y = s ? s.y + 20 : Math.min(172, host.y + 14); // 책상 앞, 서서 일하면 그 사람 앞
  gp.goTo({ x: s ? s.x + 2 : host.x, y, aisle: nearAisle(y) });
  people.push(gp); openDoor();
}

