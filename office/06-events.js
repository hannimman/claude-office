// Claude Office 화면 6/8: 이벤트 → 동작 · 세션끼리 일 주고받기
// 일반 스크립트(모듈 아님)라 전역을 함께 쓴다. index.html 에 적힌 순서대로 실행되니 순서를 바꾸지 말 것

// ───────── 이벤트 → 동작 ─────────
const KIND = (t = '') => /^(Read|Grep|Glob|LS|NotebookRead)$/.test(t) ? 'read'
  : /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(t) ? 'edit'
  : /^(Bash|PowerShell|BashOutput|KillShell|Monitor)$/.test(t) ? 'exec'
  : /^(Agent|Task)$/.test(t) ? 'agent'
  : /^(WebFetch|WebSearch)$/.test(t) ? 'web'
  : /^(TodoWrite|TaskCreate|TaskUpdate)$/.test(t) ? 'todo' : 'other';
const ICON = { read: '📂', edit: '✏️', exec: '⚙️', agent: '🤖', web: '🌐', todo: '📝', other: '🔧' };
// 이 시간 동안 소식 없는 세션은 퇴근 처리. 내 입력을 기다리는 세션은 조용하므로 넉넉히 둔다
// (정상 종료는 SessionEnd 로 바로 퇴근, 이건 강제 종료된 세션 정리용)
const AGENT_OFF = 6000; // 서브에이전트가 일을 마치고 퇴근하기까지 (ms)
const STALE = 8 * 60 * 60 * 1000;

function sessName(e) {
  const base = (e.proj || e.sid || '?').slice(0, 14);
  const clash = [...sessions.entries()].some(([sid, p]) => sid !== e.sid && p.proj === e.proj);
  return clash ? `${base}#${(e.sid || '').slice(0, 3)}` : base;
}
function freeDesk() { // 빈 책상 중 아무 데나 (직원·서브에이전트 모두)
  const free = desks.filter((d) => !d.owner);
  return free.length ? rnd(free) : null;
}
// 책상이 모자랄 때 서서 일할 자리. 아래 복도 10곳 먼저, 다 찼거나 막혔으면 빈 바닥에서 문에 가까운 곳부터. 직원이 서는 다른 자리와 문 앞은 피한다
const STAND_AT = (() => {
  const more = []; for (let y = 64; y <= 172; y += 14) for (let x = 14; x <= 308; x += 14) if (!overlap({ x, y, w: 1, h: 1 }, { x: DOORWAY.x - 6, y: DOORWAY.y, w: DOORWAY.w + 12, h: DOORWAY.h + 6 })) more.push([x, y]);
  const far = ([x, y]) => Math.hypot(x - DOOR.x, y - DOOR.y);
  return [...Array.from({ length: 10 }, (_, k) => [104 + k * 14, A_BOT]), ...more.sort((a, b) => far(a) - far(b))];
})();
function standSpot(p) {
  const G = floorGrid(), used = people.filter((q) => q !== p && q.stand && !q.desk && !q.gone).map((q) => [q.stand.x, q.stand.y]);
  const keep = [...used, ...STANDS, ...workStands(), ...placed().flatMap((o) => standsOf(o))], apart = ([x, y]) => keep.every(([a, b]) => Math.hypot(a - x, b - y) >= 13);
  let [x, y] = STAND_AT.find((s) => !G[cellOf(...s)] && apart(s)) || STAND_AT[used.length % 10]; // 그래도 없으면 겹쳐 선다
  if (G[cellOf(x, y)]) { const i = nearestFree(G, x, y); x = cellX(i); y = cellY(i); }
  return { x, y, aisle: nearAisle(y, x) };
}
const mainFirst = (a, b) => (a.kind === 'main' ? 0 : 1) - (b.kind === 'main' ? 0 : 1);
function reseat(p, was) { // 앉거나 서던 자리(was)가 바뀌었다: 새 자리로. 밖에 나갔거나 나가는 중이면 그대로 두고(돌아올 때 새 자리로 온다), 다른 데서 하던 일도 마저 한다
  if (!p.desk && !p.stand) { p.desk = freeDesk(); if (p.desk) p.desk.owner = p; else p.stand = standSpot(p); }
  if (p.leaving || p.gone || p.outside || p.walkOut) return;
  const t = p.task; if (t && (t.target.x !== was.x || t.target.y !== was.y)) return;
  p.goTo(p.seat); if (t) Object.assign(t.target, p.seat); // 자리에서 하던 일은 새 자리에서 이어 한다
}
function fixSeats({ lost, moved }) { // 배치가 바뀐 뒤 (01-floor settle)
  for (const [p] of lost) p.desk = null;
  for (const [p, was] of [...lost.sort((a, b) => mainFirst(a[0], b[0])), ...moved]) reseat(p, was);
  for (const p of people) if (!p.desk && p.stand && floorGrid()[cellOf(p.stand.x, p.stand.y)]) { const was = p.stand; p.stand = null; reseat(p, was); } // 서 있던 자리에 물건이 놓였다
  for (const p of people.filter((q) => !q.desk && q.stand && !q.leaving && !q.gone).sort(mainFirst)) { // 빈 책상이 생겼다: 서 있던 사람이 앉는다
    if (!desks.some((d) => !d.owner)) break;
    const was = p.stand; p.stand = null; p.say('자리 났다!'); reseat(p, was);
  }
}
// 책상을 비우고, 서서 일하던 사람이 있으면 그 자리로 보낸다 (세션 본인 먼저)
function releaseDesk(p, silent) {
  const d = p.desk; p.desk = null; p.stand = null;
  if (!d) return;
  d.owner = null;
  const waiting = people.filter((q) => !q.desk && q.stand && !q.leaving && !q.gone && q !== p).sort(mainFirst);
  const w = waiting[0];
  if (!w) return; // 서 있는 사람이 없으면 빈자리는 그대로 둔다 (자리는 랜덤이라 당겨 앉지 않음)
  w.desk = d; d.owner = w; w.stand = null;
  if (silent) { w.x = d.seat.x; w.y = d.seat.y; w.aisle = d.seat.aisle; }
  else { if (!w.task && !w.outside && !w.walkOut) w.goTo(d.seat); w.say('자리 났다!'); } // 산책 간 사람은 돌아올 때 새 자리로 (문으로 가던 발길을 돌리면 자리에서 사라진다)
}
// 직원 소식 (규격서 6장). 누구인지와 종류만 보낸다: 프롬프트·명령·파일·도구·오류 글은 넣지 않는다 (12-22 사용자와 약속). 본체가 할 일을 다 마친 뒤에 보낸다 (듣는 쪽이 오류로 빠져도 하던 처리가 안 꼬인다)
const news = (ev, who, more) => queueMicrotask(() => OFFICE.emit(ev, { who, kind: who.kind, ...more }));
function enter(p, silent) {
  p.desk = freeDesk(); if (p.desk) p.desk.owner = p; else p.stand = standSpot(p);
  const seat = p.seat;
  if (silent) { p.x = seat.x; p.y = seat.y; p.aisle = seat.aisle; }
  else { p.goTo(seat); openDoor(); news('arrived', p); }
  people.push(p);
}
// 즐겨찾기로 부르면 투덜댄다: 새로 불려 오면(출근할 때) / 이미 사무실에 있는데 또 부르면 (callSpeed)
const phoneCalls = new Map(); // 폴더 이름(소문자) → 이 시각까지 출근하면 "즐겨찾기로 불려 온" 세션
function getMain(e, silent) {
  let p = sessions.get(e.sid);
  if (!p) {
    e = { ...e, proj: stats.bySid[e.sid]?.proj || e.proj }; // 이름·얼굴은 그 세션의 오늘 첫 폴더 기준 (예전 기록은 하위 폴더로 cd 하면 폴더 이름이 바뀌어 있다)
    p = new Person('s' + e.sid, sessName(e), 'main', silent ? { x: 0, y: 0, aisle: A_TOP } : { x: DOOR.x, y: 46, aisle: A_TOP });
    // 팀 색: 지금 있는 세션끼리 겹치지 않게 정해진 순서로 배정 (7번째부터는 이름표 글자로 구분)
    const used = new Set([...sessions.values()].map((q) => q.look.shirt));
    p.look.shirt = TEAM.find((c) => !used.has(c)) || TEAM[sessions.size % TEAM.length];
    Object.assign(p.look, faceOf(e.proj || e.sid, [...sessions.values()].filter((q) => q.proj === e.proj).length));
    p.proj = e.proj; p.sid = e.sid; sessions.set(e.sid, p); enter(p, silent);
    const called = !silent && (phoneCalls.get((e.proj || '').toLowerCase()) || 0) > Date.now(); // 즐겨찾기로 불려 온 세션은 투덜대며 출근
    if (called) { phoneCalls.delete(e.proj.toLowerCase()); p.say(rnd(LINES.staff.grumbleNew), 4500); p.feel('sweat', 4000); }
    else if (!silent) p.say(rnd(SK.hi && Math.random() < .6 ? SK.hi : ['출근했어요!', '좋은 아침~', '오늘도 힘내요!'])); // 스킨이면 계절 인사
  }
  p.lastSeen = e.t;
  return p;
}
// 서브에이전트는 부른 세션의 팀원: 세션마다 따로, 같은 색 셔츠, 그 세션 책상 근처에 앉는다
// 에이전트 ID(aid)마다 한 명. 이름표는 부를 때 붙인 짧은 설명(예: "버그 사냥꾼"), 없으면 종류 이름(+#2, #3)
const agentKey = (e, name) => e.sid + '|' + (e.aid || name);
const pendingDesc = new Map(); // 세션별로 "Agent 도구로 부름 → 곧 출동할" 설명 대기열 [{ type, desc }]
function takeDesc(sid, type) {
  const q = pendingDesc.get(sid) || [], i = q.findIndex((x) => x.type === type);
  return i < 0 ? null : q.splice(i, 1)[0].desc;
}
function getAgent(e, name, silent) {
  const key = agentKey(e, name);
  let p = agents.get(key);
  if (!p) {
    const parent = getMain(e, silent);
    const mates = [...agents.values()].filter((a) => a.parent === parent);
    const desc = takeDesc(e.sid, name);
    let label = desc;
    if (!label) { // 설명이 없으면 종류 이름. 겹치면 비어 있는 가장 작은 번호
      const used = new Set(mates.filter((a) => a.base === name).map((a) => a.name));
      label = name; for (let n = 2; used.has(label); n++) label = `${name}#${n}`;
    }
    p = new Person('a' + key, label, 'agent', silent ? { x: 0, y: 0, aisle: A_TOP } : { x: DOOR.x, y: 46, aisle: A_TOP });
    p.parent = parent; p.base = name; p.look.shirt = parent.look.shirt;
    // 같은 팀끼리는 셔츠가 같으니 머리 모양·머리색은 겹치지 않게 순서대로 나눠 준다
    const styles = new Set(mates.map((a) => a.look.style)), hairs = new Set(mates.map((a) => a.look.hair));
    styles.add(parent.look.style); hairs.add(parent.look.hair);
    p.look.style = [0, 1, 2, 3, 4].find((s) => !styles.has(s)) ?? mates.length % 5;
    p.look.hair = HAIRS.find((h) => !hairs.has(h)) || HAIRS[mates.length % HAIRS.length];
    agents.set(key, p); enter(p, silent);
  }
  return p;
}

// 훅보다 먼저 켜진 세션도 상태줄 값은 오므로, 최근 10분 안에 상태줄이 갱신된 세션은 출근시킨다
const ended = new Set();
function syncFromStatus(silent) {
  for (const s of Object.values(status)) {
    if (!s.sid || ended.has(s.sid) || Date.now() - s.t > 10 * 60 * 1000) continue;
    const p = sessions.get(s.sid);
    if (p) p.lastSeen = Math.max(p.lastSeen, s.t); else getMain({ sid: s.sid, proj: s.proj, t: s.t }, silent);
  }
}

// 지금 하는 일 말풍선: "📂 index.html 읽는 중". 긴 파일 이름은 앞 10자 + … + 확장자, 명령은 Claude 가 붙인 설명 20자까지.
// 일 말풍선끼리는 덮어쓰지만, 다른 말(손들기·투덜·생각 등)이 떠 있으면 가리지 않는다
const shortName = (s) => { if (s.length <= 14) return s; const i = s.lastIndexOf('.'), ext = i > 0 && s.length - i <= 6 ? s.slice(i) : ''; return s.slice(0, 10) + '…' + ext; };
function workSay(p, e, k) {
  const f = e.file && shortName(e.file), d = e.desc && (e.desc.length > 20 ? e.desc.slice(0, 20) + '…' : e.desc);
  const text = k === 'read' ? (f ? `📂 ${f} 읽는 중` : '📂 찾는 중')
    : k === 'edit' ? (f ? `✏️ ${f} 고치는 중` : '✏️ 고치는 중')
    : k === 'exec' ? `⚙️ ${d || '명령 실행 중'}`
    : k === 'web' ? (e.tool === 'WebSearch' ? '🌐 검색 중' : '🌐 웹 읽는 중')
    : k === 'todo' ? '📝 할 일 정리 중' : null;
  p.doing = text || `🔧 ${toolName(e.tool)}`; p.doingAt = now; // 직원 상태 칸의 "하는 일" (말풍선을 못 띄워도 기록)
  const b = p.bubble;
  if (!text || (b && now < b.until && !b.work)) return;
  p.say(text, 2200); p.bubble.work = true;
}
// ───────── 세션끼리 일 주고받기 (12-02, 999 세션 요청) ─────────
// 한 세션이 다른 세션에 SendMessage 하면 서류 봉투가 날아가고, 두 직원 사이에 점선이 이어진다(받은 쪽이 맡은 일).
// 점선: 받은 쪽이 일하는 중이면 보낸 쪽 팀 색으로 흐르고, 승인 대기(손들기)면 노랑 + ✋, 일 없이 쉬면 회색. 받은 쪽이 보낸 쪽에 답장하면 초록 ✔ 로 깜빡이고 사라진다.
// 이름 → 세션: 서버가 붙여 준 toSid·fromSid (~/.claude/sessions). 기록은 받는 세션 이름·짧은 요약(30자)·보낸 세션 이름뿐, 본문 없음
const links = new Map(); // 받은 세션 sid → { from: 보낸 세션 sid, at, text, doneAt }
const relayLog = []; // 보낸 기록 { t, from, fromName, to, toName, desc } (화면 메모리에만, 새로고침하면 최근 이벤트로 다시 채워진다)
// 직원 정보 창에 넣을 줄: 지금 엮인 일(넘긴 일·맡은 일)과 최근 주고받은 5건. 봉투·점선은 지나가면 사라지니 여기서 멈춰 놓고 읽는다
function relayRows(p) {
  const ago = (t) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? `${m}분째` : `${Math.floor(m / 60)}시간 ${m % 60}분째`; };
  const nm = (sid) => sessions.get(sid)?.name || '다른 세션';
  const stTxt = (b) => b.hand ? '✋ 승인 대기로 멈춤' : b.busy ? '일하는 중' : '쉬는 중';
  const hhmm = (t) => new Date(t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
  const out = [];
  const gave = [...links].filter(([r, L]) => L.from === p.sid && sessions.get(r)).map(([r, L]) => L.doneAt
    ? `${nm(r)}에게${L.text ? ' "' + L.text + '"' : ''} · ✔ 답장 받음`
    : `${nm(r)}에게${L.text ? ' "' + L.text + '"' : ''} · 답 기다림 ${ago(L.t)} (상대: ${stTxt(sessions.get(r))})`);
  if (gave.length) out.push(['📨 넘긴 일', gave.join('\n')]);
  const L = links.get(p.sid);
  if (L && sessions.get(L.from)) out.push(['📥 맡은 일', `${nm(L.from)}에게서${L.text ? ' "' + L.text + '"' : ''} · ${L.doneAt ? '✔ 답장함' : `${stTxt(p)} · ${ago(L.t)}`}`]);
  const recent = relayLog.filter((r) => r.from === p.sid || r.to === p.sid).slice(-5).reverse()
    .map((r) => r.from === p.sid ? `${hhmm(r.t)}  → ${sessions.get(r.to)?.name || r.toName}${r.desc ? ': ' + r.desc : ''}` : `${hhmm(r.t)}  ← ${sessions.get(r.from)?.name || r.fromName}${r.desc ? ': ' + r.desc : ''}`);
  if (recent.length) out.push(['최근 주고받기', recent.join('\n')]);
  return out;
}
const envelopes = []; // 날아가는 봉투 { a: 보낸 사람, b: 받는 사람(없으면 출입문), born }
const peerLabel = (name, sid) => sessions.get(sid)?.name || (String(name || '').startsWith('uds:') ? '다른 세션' : String(name || '다른 세션').replace(/ \[[^\]]*\]$/, ''));
function relayEvent(e, main, silent) {
  if (e.ev === 'PreToolUse' && e.tool === 'SendMessage' && e.to) {
    const to = e.toSid && e.toSid !== main.sid ? sessions.get(e.toSid) : null;
    if (to) {
      const mine = links.get(main.sid); // 내가 to 에게서 받은 일이 있으면 이건 답장
      if (mine && mine.from === to.sid && !mine.doneAt) { mine.replied = true; mine.quiet = silent; } /* 답장했다 표시만. 닫는 건 drawLinks 가 받은 쪽이 일을 마친 뒤에 */
      else if (!/답장|회신/.test(e.desc || '')) links.set(to.sid, { from: main.sid, at: now, t: e.t || Date.now(), text: e.desc || '', doneAt: 0 }); // ponytail: 요청이 새로고침 전(최근 이벤트 밖)에 왔으면 짝을 못 찾으니, 요약에 "답장"이 있으면 새 일로 보지 않는다
    }
    if (!silent) relayLog.push({ t: e.t || Date.now(), from: main.sid, fromName: main.name, to: e.toSid, toName: peerLabel(e.to, e.toSid), desc: e.desc || '' }); // 정보 창 "최근 주고받기"·직원 상태 목록. 새로고침 때는 서버가 준 오늘 전체(relays)로 채운다
    if (!silent) { envelopes.push({ a: main, b: to, born: now }); main.say(`📨 ${peerLabel(e.to, e.toSid)}에게${e.desc ? ': ' + e.desc : ''}`, 2600); }
  }
  // 답 없이 멈춤 (12-02, 사용자 승인 A+B · 서버 trackSilent 와 같은 규칙): 받은 일을 시작한 뒤 답장 없이 턴을 끝내면 표시, 다시 일하면 풀림
  const mine = links.get(main.sid);
  if (mine && !mine.doneAt && !mine.replied && !e.aid) {
    if (e.ev === 'UserPromptSubmit') { mine.started = true; mine.stoppedAt = 0; }
    else if (e.ev === 'Stop' && mine.started) { mine.stoppedAt = e.t || Date.now(); mine.last = e.last || ''; }
  }
  if (e.ev === 'UserPromptSubmit' && e.from) {
    const from = e.fromSid && e.fromSid !== main.sid ? sessions.get(e.fromSid) : null;
    const handed = from && links.get(from.sid); // 내가 from 에게 맡긴 일의 답이 온 것
    const reply = handed && handed.from === main.sid;
    if (reply && !handed.doneAt) { handed.replied = true; handed.quiet = silent; }
    // 점선은 보낸 쪽 SendMessage 만 만든다. 받은 쪽에서도 만들면 받은 답장이 새 일로 잡힌다 (12-02 실제 기록에서 확인)
    if (!silent) main.say(`${reply ? '📬' : '📨'} ${peerLabel(e.from, e.fromSid)} ${reply ? '답장 받음' : '요청 받음'}`, 2600);
  }
}
const headOf = (p) => [p.x, p.y - 10];
function linkState(L, b) { return L.doneAt ? 'done' : b.hand ? 'hand' : b.busy ? 'busy' : 'idle'; }
function drawLinks() { // 주 캔버스: 점선 + 날아가는 봉투
  for (const [rsid, L] of links) {
    const a = sessions.get(L.from), b = sessions.get(rsid);
    // 답장이 와도 받은 쪽이 아직 일하는 중(또는 승인 대기)이면 안 닫는다. "받았습니다, 하겠습니다" 같은 접수 답장에 바로 닫혀 17초 만에 사라졌다 (12-02 999 ↔ office 실제 기록)
    // 새로고침 때 다시 읽은 지난 답장(quiet)은 깜빡이지 않고 바로 정리
    if (b && L.replied && !L.doneAt && !b.busy && !b.hand) L.doneAt = L.quiet ? now - 6000 : now;
    if (!a || !b || a.gone || b.gone || (L.doneAt && now - L.doneAt > 5000) || (!L.doneAt && Date.now() - L.t > 3600e3)) { links.delete(rsid); continue; } /* 이벤트 시각 기준 1시간 */
    const st = linkState(L, b), [x1, y1] = headOf(a), [x2, y2] = headOf(b), n = Math.max(1, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 5));
    const c = { done: '#7cffb0', hand: '#ffc857', busy: a.look?.shirt || '#8fb4ff', idle: '#8f8aa0' }[st];
    const off = st === 'busy' && !RM.matches ? (now / 160) % 1 : 0; // 일하는 중: 점이 받은 쪽으로 흐른다
    g.globalAlpha = st === 'done' && !RM.matches ? .55 + .45 * (Math.floor(now / 250) % 2) : st === 'idle' ? .6 : .95; // 답장 받으면 초록으로 깜빡
    for (let i = 0; i < n; i++) { const k = (i + off) / n, lift = Math.sin(k * Math.PI) * 6, x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k - lift; R(x, y, 2, 2, '#1b1726'); R(x, y, 1, 1, c); R(x + 1, y, 1, 1, c); R(x, y + 1, 1, 1, c); } /* 2칸 점 + 어두운 그림자 한 칸 (나무 바닥에서도 보이게) */
    g.globalAlpha = 1;
  }
  for (let i = envelopes.length - 1; i >= 0; i--) {
    const v = envelopes[i], k = (now - v.born) / 1100;
    if (k >= 1 || v.a.gone) { envelopes.splice(i, 1); continue; }
    const [x1, y1] = headOf(v.a), [x2, y2] = v.b && !v.b.gone ? headOf(v.b) : [DOOR.x, DOOR.y - 6];
    const x = Math.round(x1 + (x2 - x1) * k), y = Math.round(y1 + (y2 - y1) * k - Math.sin(k * Math.PI) * 16);
    R(x - 3, y - 2, 7, 5, '#5a5468'); R(x - 2, y - 1, 5, 3, '#fffaf0'); R(x - 1, y, 1, 1, '#c9bfa8'); R(x + 1, y, 1, 1, '#c9bfa8'); R(x, y + 1, 1, 1, '#c9bfa8'); // 봉투 + V 접힘
  }
}
function drawLinkText() { // 글자 캔버스: 점선 가운데 표시 (✋ 승인 대기, ✔ 답장)
  for (const [rsid, L] of links) {
    const a = sessions.get(L.from), b = sessions.get(rsid);
    if (!a || !b) continue;
    const st = linkState(L, b); if (st !== 'hand' && st !== 'done') continue;
    const [x1, y1] = headOf(a), [x2, y2] = headOf(b);
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - 6, r = 9 * TS; /* 점선 가운데(살짝 솟은 곳)에 어두운 동그라미 + 표시 */
    g.fillStyle = 'rgb(27 23 38 / .9)'; g.beginPath(); g.arc(mx * S, my * S, r, 0, Math.PI * 2); g.fill();
    g.lineWidth = 2; g.strokeStyle = st === 'hand' ? '#ffc857' : '#7cffb0'; g.stroke();
    T(st === 'hand' ? '✋' : '✔', mx, my + .3, st === 'hand' ? '#ffc857' : '#7cffb0', 12 * TS);
  }
}
function act(e, silent) {
  if (e.ev === 'SessionEnd') {
    ended.add(e.sid); dropRobots(e.sid);
    const p = sessions.get(e.sid);
    const team = [...agents.entries()].filter(([k]) => k.startsWith(e.sid + '|'));
    for (const [k, a] of team) { agents.delete(k); if (silent) { a.gone = true; releaseDesk(a, true); } else a.leave(); }
    if (p) { sessions.delete(e.sid); if (silent) { p.gone = true; releaseDesk(p, true); } else { p.say('퇴근합니다~'); p.leave(); } }
    return;
  }
  ended.delete(e.sid); // 닫았던 세션을 이어서 열면(claude -c) 다시 살아 있는 세션
  if (e.bgt) { getMain(e, silent); syncRobots(e, silent); }
  if ((e.ev === 'SubagentStart' || e.ev === 'SubagentStop') && !e.agent && !(e.aid && agents.has(agentKey(e)))) return; // 이름 없는 건 Claude Code 내부 작업
  const main = getMain(e, silent);
  relayEvent(e, main, silent); // 세션끼리 일 주고받기 (봉투·점선)
  const actor = e.aid && e.agent && e.ev !== 'SubagentStart' && e.ev !== 'SubagentStop' ? getAgent(e, e.agent, silent) : main;
  // 마지막으로 일한 시각: 기록을 다시 읽을 때(silent)는 그 이벤트의 실제 시각으로 (안 그러면 새로고침마다 퇴근 5분이 다시 시작됨)
  const at = silent && e.t ? now - (Date.now() - e.t) : now;
  actor.lastAct = at;
  const begin = (a) => { if (!a.busy && !silent) news('started', a); a.busy = true; }; // 서브에이전트: 이미 일하는 중이면 새로 시작한 것이 아니다
  if (e.ev === 'UserPromptSubmit') main.busy = true;
  if (e.ev === 'Stop') main.busy = false;
  if (e.ev === 'PreToolUse' && actor.kind === 'agent') begin(actor);
  if (e.ev === 'PreToolUse' && e.bg) launchRobot(e, actor, silent);
  if (e.ev === 'SubagentStart') { const a = getAgent(e, e.agent || 'agent', silent); begin(a); a.lastAct = at; }
  if (e.ev === 'SubagentStop') { const a = getAgent(e, e.agent || agents.get(agentKey(e))?.base || 'agent', silent); a.busy = false; a.lastAct = at; }
  if (e.ev === 'PreToolUse' && KIND(e.tool) === 'todo') todoCount++;
  if (e.ev === 'PreToolUse' && KIND(e.tool) === 'agent' && e.desc && !e.aid) {
    const q = pendingDesc.get(e.sid) || []; q.push({ type: e.agent || 'general-purpose', desc: e.desc }); pendingDesc.set(e.sid, q.slice(-20));
  }
  // 손들기 = 나를 기다림(승인·질문). 그 세션의 다음 이벤트가 오면 내린다. 완료 깃발 = 응답 끝, 다음 요청 때 내린다
  const wasHand = main.hand;
  const wait = e.ev === 'PermissionRequest' || (e.ev === 'Notification' && /permission_prompt|elicitation_dialog/.test(e.ntype || '')) || (e.ev === 'PreToolUse' && e.tool === 'AskUserQuestion');
  // 손은 든 쪽(세션 본인 또는 그 서브에이전트)의 다음 이벤트로만 내린다. 다른 팀원이 일한다고 내려가면 승인을 놓친다.
  // 내 요청·응답 완료는 누가 들었든 내린다
  const who = e.aid || 'main';
  if (wait) { main.hand = true; main.handBy = who; if (!wasHand || e.tool) main.handInfo = { tool: e.tool, desc: e.desc, file: e.file, at: wasHand ? main.handInfo?.at || e.t : e.t || Date.now() }; } /* 승인 대기 띠용: 무엇을 하려다, 언제부터 (Notification 은 도구 이름이 없어 앞의 것을 둔다) */
  else if (e.ev !== 'Notification' && main.hand && (who === main.handBy || ['UserPromptSubmit', 'Stop', 'SessionEnd'].includes(e.ev))) main.hand = false;
  if (e.ev === 'Stop') main.done = true;
  if (e.ev === 'UserPromptSubmit') main.done = false;
  if (silent) return;
  if (wait && !wasHand) { news('waiting', main); main.say(e.tool === 'AskUserQuestion' ? '질문 있어요! ✋' : '확인 부탁해요! ✋', 3500); openDoor(); notify(main, e.tool === 'AskUserQuestion' ? '✋ 질문이 있어요. 누르면 그 탭으로' : '✋ 확인을 기다려요. 누르면 그 탭으로'); }

  switch (e.ev) {
    case 'UserPromptSubmit': news('started', main); if (!e.from) spawnGuest(main); break; // 다른 세션이 보낸 메시지는 "나" 손님 대신 봉투가 온다
    case 'PreCompact': main.say('서류 정리 중… 🗂️', 3500); if (main.seat) main.doTask('tidy', main.seat, 3500); break;
    case 'Stop': news('finished', main); notify(main, '✔ 응답이 끝났어요. 누르면 그 탭으로'); main.say(rnd(LINES.staff.done)); main.feel('happy', 1500);
      if (VOPT.walkdone && Math.random() < 1 / 3) setTimeout(() => { if (main.done) tryWalk(main); }, 4000); // 일 끝낸 직원 한 바퀴 (05 산책), 3번에 1번만 (12-10 사용자: 대화 끝날 때마다 나가면 많음). 그새 다음 일이 왔으면(done 풀림) 안 나감
      break;
    case 'PostToolUseFailure': news('failed', actor, { why: 'tool' }); alarm(); actor.say(`앗! ${e.tool || ''} 실패`, 2800, '#c8323c'); actor.feel('shock', 2000); break;
    case 'PermissionDenied': news('failed', actor, { why: 'denied' }); alarm(); actor.say('거절당했어요…', 2800, '#c8323c'); actor.feel('shock', 2000); break;
    case 'SubagentStart': { const a = getAgent(e, e.agent || 'agent'); a.lastAct = now; a.say('출동!'); workAt(a, rnd(['read', 'exec']), 4500, rnd(['read', 'exec'])); break; }
    case 'SubagentStop': { const a = getAgent(e, e.agent || agents.get(agentKey(e))?.base || 'agent'); a.task = null; news('finished', a); a.say('다녀왔습니다!'); a.feel('happy', 1500); if (a.seat) a.goTo(a.seat); break; }
    case 'PreToolUse': {
      const k = KIND(e.tool);
      if (e.tool === 'SubagentHandback') { actor.say('보고드려요! 📨'); break; }
      workSay(actor, e, k);
      if (k === 'read') workAt(actor, 'read', 5000);
      else if (k === 'exec') { workAt(actor, 'exec', 8000); execUntil = now + 8000; }
      else if (k === 'web') actor.doTask('gaze', spot.window(), 5000);
      else if (k === 'todo') workAt(actor, 'board', 4000);
      else if (k === 'agent') { const n = e.agent || 'general-purpose'; actor.say(`${n}, 부탁해!`); if (actor.seat) actor.doTask('type', actor.seat, 3000); }
      else if (actor.seat) actor.doTask('type', actor.seat, 5000);
      break;
    }
  }
}

