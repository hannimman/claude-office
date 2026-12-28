// Claude Office 화면 7/8: 피드와 통계 · 아래 칸 탭 · 카드 팝업 · 즐겨찾기 · 누르기
// 일반 스크립트(모듈 아님)라 전역을 함께 쓴다. index.html 에 적힌 순서대로 실행되니 순서를 바꾸지 말 것

// ───────── 피드와 통계 ─────────
const $ = (id) => document.getElementById(id);
const feed = $('feed');

// ───────── 아래 칸 탭: 활동 피드 | 직원 상태 (마지막 탭은 기억) ─────────
function board(which) {
  const staff = which === 'staff';
  for (const [t, p, on] of [[$('tabFeed'), $('feedPane'), !staff], [$('tabStaff'), $('staffPane'), staff]]) { t.ariaSelected = String(on); t.toggleAttribute('focusgroupstart', on); p.hidden = !on; }
  try { localStorage.setItem('office.board', which); } catch {}
  if (staff) renderStaff();
}
$('tabFeed').addEventListener('click', () => board('feed'));
$('tabStaff').addEventListener('click', () => board('staff'));
// 직원 상태: 세션마다 한 줄 + 그 아래 서브에이전트. 상태 · 지금 하는 일 · 서류 더미(컨텍스트). 누르면 사무실에서 누른 것과 같다
const POSE_TEXT = { walk: '🚶 이동 중', gaze: '🌐 창가', read: '📂 캐비닛', exec: '⚙️ 서버 랙', board: '📝 화이트보드', tidy: '🗂️ 서류 정리',
  chat: '💬 수다', brawl: '👊 패싸움', doze: '💤 조는 중', type: '⌨️ 자리에서 일', think: '🤔 생각 중', sit: '🪑 자리', stand: '🧍 서 있음', stretch: '🙆 기지개' };
const GOING = { chat: '수다 떨러 가는 중', gaze: '창가로 가는 중',
  read: '캐비닛으로 가는 중', exec: '서버 랙으로 가는 중', board: '화이트보드로 가는 중', brawl: '패싸움하러 가는 중' };
let staffKey = '';
// 직원 상태 목록의 협업 줄 (12-02, 사용자 "누가 누구한테 일을 시키고 서로 협업하는 상태를 직원 상태에서도"): 직원 아래에 상대마다 한 줄, 늘 보인다.
//   🤝 상대 (내가 띄움/나를 띄움) | 진행 중이면 "📨 넘김 · 답 기다림 3분" / "📥 받은 일 하는 중" / "✋ 받은 일 승인 대기", 아니면 "오늘 N건" | 마지막 시각·방향·요약
// 오늘 주고받은 기록(relayLog)과 hire-here 채용 기록(서버 /names 의 by)으로 만든다. 최근 상대 4명까지
function relationRows(p) {
  const hh = (t) => new Date(t).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }), min = (t) => Math.max(0, Math.floor((Date.now() - t) / 60000));
  const peers = new Map(), get = (sid, label) => { const k = sid || 'n:' + label; if (!peers.has(k)) peers.set(k, { sid, label, items: [], hired: '' }); return peers.get(k); };
  for (const r of relayLog) { if (r.from === p.sid && r.to !== p.sid) get(r.to, r.toName).items.push(r); else if (r.to === p.sid && r.from !== p.sid) get(r.from, r.fromName).items.push(r); }
  const by = sessNames.by || {};
  if (by[p.sid] && by[p.sid] !== p.sid) get(by[p.sid], '다른 세션').hired = '나를 띄움';
  for (const [s, b] of Object.entries(by)) if (b === p.sid && s !== p.sid) get(s, '다른 세션').hired = '내가 띄움';
  return [...peers.values()].filter((x) => x.sid && sessions.get(x.sid)).map((x) => { // 퇴근한 상대는 뺀다 (이름이 겹쳐 헷갈림. 지난 기록은 직원 정보 창 "최근 주고받기")
    const q = sessions.get(x.sid), name = q.name;
    const out = x.sid && links.get(x.sid), inn = links.get(p.sid);
    const giving = out && out.from === p.sid && !out.doneAt, working = inn && x.sid && inn.from === x.sid && !inn.doneAt, last = x.items.at(-1), n = x.items.length;
    const st = giving ? (out.stoppedAt ? `💬 넘김 · 상대가 답 없이 멈춤 ${min(out.stoppedAt)}분` : `📨 넘김 · 답 기다림 ${min(out.t)}분`)
      : working ? (p.hand ? '✋ 받은 일 승인 대기' : p.busy ? '📥 받은 일 하는 중' : inn.stoppedAt ? `💬 답 없이 멈춤 ${min(inn.stoppedAt)}분` : '📥 받은 일 (쉬는 중)') : n ? `오늘 ${n}건` : '';
    const said = (giving ? out : inn)?.stoppedAt && (giving ? out : inn)?.last; // 멈출 때 마지막 말 (무엇을 묻고 멈췄나)
    if (said) return { p: q, rid: 'l' + p.sid + x.sid, t: last?.t || 0, name: `🤝 ${name}${x.hired ? ` (${x.hired})` : ''}`, st, stc: 'hand', doing: `마지막 말: ${said}` };
    const tail = last ? `마지막 ${hh(last.t)} ${last.from === p.sid ? '→ 보냄' : '← 받음'}${last.desc ? ': ' + last.desc : ''}` : '';
    if (!giving && !working) return null; // 진행 중일 때만 (12-02 사용자 "진행 중일 때만 표시해줘")
    return { p: q, rid: 'l' + p.sid + (x.sid || x.label), t: last?.t || 0, name: `🤝 ${name}${x.hired ? ` (${x.hired})` : ''}`, st, doing: (giving ? out : inn).text ? `맡긴 일: ${(giving ? out : inn).text}` : tail };
  }).filter(Boolean).sort((a, b) => b.t - a.t).slice(0, 4);
}
let sessNames = {}; // { n: 세션 ID 앞 8자리 → Claude Code 세션 이름, by: 띄운 세션 } (서버 /names, 10초마다)
const loadNames = () => fetch('/names').then((r) => r.json()).then((o) => { sessNames = o || {}; }).catch(() => {});
loadNames(); setInterval(loadNames, 10000);
function renderStaff() {
  const rows = [];
  const doing = (p) => {
    if (p.outside) { const k = strolls.find((s) => s.p === p); return p.busy || p.hand ? '💨 일 와서 뛰어오는 중' : k?.phase === 'smoke' ? '🚬 담배 한 대' : k?.run ? '🏃 산책 (달리기)' : '🚶 산책 중'; } // 05 산책
    if (p.walkOut) return '🚶 산책 나가는 중';
    if (p.busy && p.doing && now - p.doingAt < 60000) return p.doing;
    const ps = pose(p), t = p.task?.type;
    if (p.task?.obj) return ps === 'walk' ? `🚶 ${p.task.going || '놀러 가는 중'}` : p.task.label || '🙂 노는 중'; // 오브젝트가 정한 글 (고양이: 쓰다듬기)
    if (ps === 'walk') return `🚶 ${p.leaving ? '퇴근하는 중' : t && GOING[t] ? GOING[t] : !t ? '자리로 돌아가는 중' : '이동 중'}`; // 걸어가는 중이면 어디로 가는지
    if (ps === 'gaze' && !p.busy) return '🪟 창밖 구경'; // 일할 때 창가 = 웹 검색, 쉴 때 = 구경
    return POSE_TEXT[ps] || '';
  };
  for (const p of [...sessions.values()].sort((a, b) => (!!b.hand - !!a.hand) || (!!b.done - !!a.done) || a.name.localeCompare(b.name, 'ko', { numeric: true }))) { // ✋ 기다림 먼저, 다음 완료, 그다음 이름순 (numeric: 999 가 1141 앞)
    const c = ctxOf(p), sn = sessNames.n?.[p.sid], dup = [...sessions.values()].some((o) => o !== p && o.proj === p.proj); // 같은 폴더 세션이 여럿일 때만 세션 이름을 붙여 구분
    rows.push({ p, team: p, cls: '', name: dup && sn ? `${p.name} · ${sn}` : p.name, st: sessState(p), stc: p.hand ? 'hand' : p.done ? 'done' : '', doing: doing(p), ctx: c != null ? `📄 ${c}%` : '' });
    // 그 세션의 협업 상대, 서브에이전트, 백그라운드 작업(로봇)을 나무 모양으로 아래에
    const kids = [
      ...relationRows(p),
      ...[...agents.values()].filter((a) => a.parent === p && !a.gone).map((a) => ({ p: a, name: `🤖 ${a.name}`, st: a.busy ? '일하는 중' : '일 끝남', doing: doing(a) })),
      ...[...robots.values()].filter((r) => r.sid === p.sid && !r.leaving).map((r) => {
        const min = Math.max(0, Math.round((Date.now() - r.t) / 60000));
        return { robot: r, name: `⚙️ ${r.d}`, st: r.done ? '끝남!' : '도는 중', doing: `${min ? min + '분째' : '방금 시작'}${r.by ? ' · ' + r.by : ''}` };
      }),
    ];
    kids.forEach((k, i) => rows.push({ ...k, team: p, cls: i === kids.length - 1 ? 'agent last' : 'agent', stc: k.stc || '', ctx: '' })); // 답 없이 멈춘 협업 줄은 노란 글씨(hand) // 가지 선은 CSS (#staff .agent::before/after)
  }
  const id = (r) => r.rid || (r.robot ? 'r' + r.robot.sid + r.robot.d : r.p?.key); // 같은 줄인지 (세션을 다시 켜면 sid 가 바뀐다)
  const key = JSON.stringify(rows.map((r) => [id(r), r.name, r.st, r.doing, r.ctx, r.team.look.shirt]));
  if (key === staffKey) return; // 바뀐 게 없으면 다시 그리지 않는다 (스크롤·포커스 유지)
  staffKey = key;
  const list = $('staff');
  const focused = list.contains(document.activeElement) ? document.activeElement.dataset.id : null; // 다시 그린 뒤 같은 줄에 포커스를 돌려준다
  if (!rows.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = '출근한 직원이 없어요.'; return list.replaceChildren(li); }
  list.replaceChildren(...rows.map((r) => {
    const li = document.createElement('li'); li.className = r.cls; li.tabIndex = 0; li.dataset.id = id(r);
    li.style.setProperty('--c', r.team.look.shirt);
    for (const [c, t] of [['who', r.name], ['st ' + r.stc, r.st], ['doing', r.doing], ['ctx', r.ctx]]) { const s = document.createElement('span'); s.className = c; s.textContent = t; s.title = t; li.append(s); }
    const open = () => (r.robot ? robotInfo(r.robot) : r.p ? personInfo(r.p) : null); // 협업 줄은 상대 직원 정보 (퇴근했으면 없음) // 로봇은 사무실에서 누른 것처럼 머리 위 정보 말풍선
    li.addEventListener('click', open);
    li.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } });
    return li;
  }));
  if (focused) [...list.children].find((li) => li.dataset.id === focused)?.focus();
}
setInterval(() => { if (!$('staffPane').hidden) renderStaff(); }, 1000);
let lastBoard = 'staff'; try { lastBoard = localStorage.getItem('office.board') || 'staff'; } catch {}
board(lastBoard); // 처음엔 직원 상태, 그 뒤엔 마지막에 고른 탭
let stats = { count: 0, sessions: [], tools: {}, hours: {}, evs: {}, bySid: {} };
const toolName = (t = '') => t.startsWith('mcp__') ? t.split('__').pop() + ' (MCP)' : t;
function describe(e) {
  switch (e.ev) {
    case 'SessionStart': return ['💡 출근 (세션 시작)'];
    case 'SessionEnd': return ['🌙 퇴근 (세션 종료)'];
    case 'UserPromptSubmit': return [e.from ? `📨 ${peerLabel(e.from, e.fromSid)} 에게서 메시지 받음` : '🙋 내가 요청함'];
    case 'Stop': return ['✔️ 응답 완료'];
    case 'PreCompact': return ['🗂️ 서류 정리 (컨텍스트 압축)'];
    case 'PostToolUseFailure': return [`🚨 ${toolName(e.tool)} 실패`, 'bad'];
    case 'PermissionDenied': return [`⛔ ${toolName(e.tool)} 권한 거절`, 'bad'];
    case 'PermissionRequest': return [`✋ 승인 기다림: ${toolName(e.tool)}`, 'warn'];
    case 'Notification': // 승인 알림은 PermissionRequest 와 겹쳐서 생략
      return e.ntype === 'elicitation_dialog' ? ['✋ 입력 기다림', 'warn'] : e.ntype === 'idle_prompt' ? ['💤 내 답을 기다리는 중'] : null;
    case 'SubagentStart': return [`🤖 ${e.agent || '서브에이전트'} 출동`];
    case 'SubagentStop': return [`✅ ${e.agent || '서브에이전트'} 복귀`];
    case 'PreToolUse': {
      const k = KIND(e.tool);
      if (k === 'agent') return [`🤖 ${e.agent || 'general-purpose'} 호출`];
      if (e.tool === 'SubagentHandback') return ['📨 보고서 제출'];
      if (e.tool === 'AskUserQuestion') return ['❓ 질문함 (답 기다림)', 'warn'];
      if (e.tool === 'SendMessage' && e.to) return [`📨 ${peerLabel(e.to, e.toSid)} 에게 보냄${e.desc ? ': ' + e.desc : ''}`];
      return [`${ICON[k]} ${toolName(e.tool)}${e.file ? ' · ' + e.file : ''}`];
    }
    default: return [`• ${e.ev}`];
  }
}
function addFeed(e, fresh) {
  const r = describe(e);
  if (!r) return;
  const [text, cls] = r;
  const p = sessions.get(e.sid); // 서브에이전트 줄도 부른 세션 색으로
  const li = document.createElement('li');
  if (cls) li.classList.add(cls);
  if (fresh) li.classList.add('new');
  const time = document.createElement('time');
  const dt = new Date(e.t), p2 = (n) => String(n).padStart(2, '0');
  time.textContent = `${p2(dt.getHours())}:${p2(dt.getMinutes())}:${p2(dt.getSeconds())}`;
  const who = document.createElement('span');
  who.className = 'who';
  const sname = p ? p.name : (e.proj || e.sid || '');
  who.textContent = e.aid && e.agent ? `${sname}›${e.agent}` : sname; // 길면 칸 폭에서 … (예전엔 세션 이름을 8자로 잘랐다)
  who.title = e.aid && e.agent ? `${sname} 의 ${e.agent}` : sname;
  who.style.setProperty('--c', p ? p.look.shirt : '#999');
  const what = document.createElement('span');
  what.className = 'what'; what.textContent = text;
  li.append(time, who, what);
  feed.prepend(li);
  while (feed.children.length > 200) feed.lastChild.remove();
}
function countStat(e) {
  stats.count++;
  stats.evs[e.ev] = (stats.evs[e.ev] || 0) + 1;
  const bs = (stats.bySid[e.sid] = stats.bySid[e.sid] || { n: 0, proj: e.proj }); bs.n++;
  if (!stats.sessions.includes(e.sid)) stats.sessions.push(e.sid);
  const h = new Date(e.t).getHours(); stats.hours[h] = (stats.hours[h] || 0) + 1;
  if (e.ev === 'PreToolUse' && e.tool) stats.tools[e.tool] = (stats.tools[e.tool] || 0) + 1;
}
function renderStats() {
  $('sCount').textContent = stats.count.toLocaleString('ko-KR');
  // 지금 = 사무실에 출근해 있는 세션, 오늘 = 오늘 한 번이라도 기록된 세션(닫아도 안 줄어듦)
  const today = new Date().toDateString();
  $('sSess').textContent = sessions.size;
  $('sSessDay').textContent = `· 오늘 ${new Set([...stats.sessions, ...Object.values(status).filter((s) => new Date(s.t).toDateString() === today).map((s) => s.sid)]).size}`;
  const top = Object.entries(stats.tools).sort((a, b) => b[1] - a[1])[0];
  $('sTool').textContent = top ? `${top[0].split('__').pop()} (${top[1]})` : '-';
  const hr = Object.entries(stats.hours).sort((a, b) => b[1] - a[1])[0];
  $('sHour').textContent = hr ? `${hr[0]}시 (${hr[1]})` : '-';
  if (dlg.open) renderDetail(); // 팝업이 열려 있으면 실시간으로 갱신
}

// ───────── 카드 클릭 → 내역 팝업 ─────────
const dlg = $('detail');
let dKey = null;
const EV_NAME = {
  PreToolUse: '🔧 도구 사용', UserPromptSubmit: '🙋 내 요청', Stop: '✔️ 응답 완료', PostToolUseFailure: '🚨 실패',
  PermissionDenied: '⛔ 권한 거절', PermissionRequest: '✋ 승인 요청', Notification: '🔔 알림', SubagentStart: '🤖 서브에이전트 출동',
  SubagentStop: '✅ 서브에이전트 복귀', SessionStart: '💡 세션 시작', SessionEnd: '🌙 세션 종료', PreCompact: '🗂️ 컨텍스트 압축',
};
function sessState(p) {
  if (!p) return '퇴근';
  if (p.hand) return '✋ 나를 기다림';
  if (p.done) return '✔ 완료, 확인할 차례';
  if (p.busy) return '일하는 중';
  return '쉬는 중';
}
function renderDetail() {
  const rows = []; let title = '', note = '';
  if (dKey === 'count') {
    title = `오늘 이벤트 ${stats.count.toLocaleString('ko-KR')}건 내역`;
    note = 'Claude Code 훅이 기록한 일의 종류별 건수입니다. 도구 사용 1번 = 이벤트 1건.';
    for (const [k, n] of Object.entries(stats.evs)) rows.push({ lab: EV_NAME[k] || k, n });
  } else if (dKey === 'sess') {
    title = `지금 세션 ${sessions.size}개 · 오늘 누적`;
    note = '오늘 기록된 세션 전체(닫은 세션은 "퇴근"). 막대는 오늘 이벤트 건수. 서류 더미 = 컨텍스트, API 환산 = 같은 양을 API로 썼을 때 금액(구독이면 실제 청구 아님).';
    const sids = new Set([...Object.keys(stats.bySid), ...Object.values(status).filter((s) => new Date(s.t).toDateString() === new Date().toDateString()).map((s) => s.sid)]);
    for (const sid of sids) {
      const p = sessions.get(sid), s = status[sid] || {}, b = stats.bySid[sid] || { n: 0 };
      const name = p ? p.name : (b.proj || s.proj || sid);
      const extra = [sessState(p), s.ctx != null ? `컨텍스트 ${s.ctx}%` : '', s.model || '', s.cost != null ? `API 환산 $${s.cost.toFixed(2)}` : ''].filter(Boolean).join(' · ');
      rows.push({ lab: name, sub: extra, n: b.n, color: p ? p.look.shirt : '#999' });
    }
  } else if (dKey === 'tool') {
    title = '도구별 사용 횟수';
    note = '오늘 Claude Code(서브에이전트 포함)가 부른 도구 전체. (MCP) 는 외부 연결 도구.';
    for (const [k, n] of Object.entries(stats.tools)) rows.push({ lab: toolName(k), n });
  } else if (dKey === 'hour') {
    title = '시간대별 이벤트';
    note = '오늘 각 시간대(정시~59분)에 생긴 이벤트 수.';
    const hs = Object.keys(stats.hours).map(Number);
    if (hs.length) for (let h = Math.min(...hs); h <= Math.max(...hs); h++) rows.push({ lab: `${h}시`, n: stats.hours[h] || 0, keep: true });
  }
  if (dKey !== 'hour') rows.sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...rows.map((r) => r.n));
  $('dTitle').textContent = title; $('dNote').textContent = note;
  $('dBody').replaceChildren(...(rows.length ? rows : [{ lab: '아직 기록이 없어요', n: 0 }]).map((r) => {
    const li = document.createElement('li');
    const lab = document.createElement('span'); lab.className = 'lab';
    if (r.color) { const d = document.createElement('i'); d.className = 'dot'; d.style.background = r.color; lab.append(d); }
    lab.append(r.lab);
    if (r.sub) { const sm = document.createElement('small'); sm.textContent = r.sub; lab.append(document.createElement('br'), sm); lab.style.whiteSpace = 'normal'; }
    const track = document.createElement('span'); track.className = 'track';
    const bar = document.createElement('span'); bar.className = 'bar'; bar.style.display = 'block'; bar.style.width = `${r.n / max * 100}%`;
    track.title = `${r.lab}: ${r.n.toLocaleString('ko-KR')}건`; track.append(bar);
    const val = document.createElement('span'); val.className = 'val'; val.textContent = r.n.toLocaleString('ko-KR');
    li.append(lab, track, val); return li;
  }));
}
document.querySelectorAll('.card').forEach((c) => c.addEventListener('click', () => { dKey = c.dataset.k; renderDetail(); dlg.showModal(); }));
$('helpBtn').addEventListener('click', () => $('help').showModal()); // 간편설정. 설명글은 뺐다 (12-23 사용자)
// 승인 대기 띠 (12-02, 999 세션 요청): 손 든 세션을 터미널 위에 한 줄씩. 지금 보이는 터미널의 세션은 뺀다(승인 창이 눈앞에 있으니까).
// 누르면 그 터미널로(바깥 Windows Terminal 세션이면 그 탭으로). 손을 내리면 저절로 사라진다. 앱 창이 뒤에 있을 때는 원래 윈도우 알림이 간다
{
  const what = (i) => !i ? '승인 기다림' : i.tool === 'AskUserQuestion' ? '질문이 있어요' : i.tool ? toolName(i.tool) + (i.desc ? ': ' + i.desc : i.file ? ' ' + i.file : '') : '승인 기다림';
  const ago = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? `${s}초째` : `${Math.floor(s / 60)}분째`; };
  const bar = $('waitBar'); let sig = '';
  const paint = () => {
    const vis = globalThis.officeTerm?.visibleSid?.() || '';
    const rows = [...sessions.values()].filter((p) => p.hand && p.sid && p.sid !== vis).sort((a, b) => (a.handInfo?.at || 0) - (b.handInfo?.at || 0))
      .map((p) => [p.sid, '✋ ' + p.name, what(p.handInfo), ago(Date.now() - (p.handInfo?.at || Date.now()))]);
    for (const [rsid, L] of links) { // 받은 일에 답 없이 멈춘 세션도 같은 띠에 (12-02, 사용자 승인 A). 승인 대기 줄이 있으면 그쪽만
      const p = sessions.get(rsid);
      if (L.stoppedAt && !L.doneAt && !L.replied && p && !p.busy && !p.hand && rsid !== vis) rows.push([rsid, '💬 ' + p.name, '답 없이 멈춤' + (L.last ? ': ' + L.last : L.text ? ' (받은 일: ' + L.text + ')' : ''), ago(Date.now() - L.stoppedAt)]);
    }
    const s = JSON.stringify(rows); if (s === sig) return; sig = s;
    bar.hidden = !rows.length;
    bar.replaceChildren(...rows.map(([sid, name, w, a]) => {
      const b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('span'), g = document.createElement('span');
      b.type = 'button'; b.dataset.sid = sid; b.title = '눌러서 그 터미널로';
      n.textContent = name; t.className = 'what'; t.textContent = w; g.className = 'ago'; g.textContent = a;
      b.append(n, t, g); return b;
    }));
  };
  bar.addEventListener('click', async (ev) => {
    const sid = ev.target.closest('button')?.dataset.sid; if (!sid) return;
    if (!(await globalThis.officeTerm?.openBySid(sid))) post('/focus?sid=' + encodeURIComponent(sid));
  });
  setInterval(paint, 1000);
}
{ /* 방문객 설정: 지금 값을 칸에 채우고, 바꾸면 바로 저장. 빈도를 바꾸면 다음 방문 시각도 새로 뽑는다 */
  const f = $('vopt'), q = (n) => f.querySelector(`[name="${n}"]`);
  (f.querySelector(`[name="vfreq"][value="${VOPT.freq}"]`) || f.querySelector('[value="often"]')).checked = true;
  q('vougi').checked = VOPT.ougi; q('vguard').checked = VOPT.guard; q('vfusion').checked = VOPT.fusion;
  (f.querySelector(`[name="vwalk"][value="${VOPT.walk}"]`) || f.querySelector('[name="vwalk"][value="often"]')).checked = true; q('vwalkdone').checked = VOPT.walkdone;
  f.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'vfreq') { VOPT.freq = t.value; nextJJ = performance.now() + JJ_GAP(); saveNextJJ(); }
    else if (t.name === 'vwalk') { VOPT.walk = t.value; sessions.forEach((p) => (p.nextWalk = 0)); } // 산책 빈도: 직원마다 다음 차례를 새로 뽑는다 (05 walkTick)
    else VOPT[t.name.slice(1)] = t.checked;
    try { localStorage.setItem('office.visit', JSON.stringify(VOPT)); } catch {}
  });
}
if (!('closedBy' in HTMLDialogElement.prototype)) { // closedby 미지원(Safari) 대체: 바깥 클릭으로 닫기
  for (const d of [dlg, $('help'), $('info'), $('setDlg'), $('guideDlg')]) d.addEventListener('click', (ev) => {
    if (ev.target !== d) return;
    const r = d.getBoundingClientRect();
    if (r.top <= ev.clientY && ev.clientY <= r.bottom && r.left <= ev.clientX && ev.clientX <= r.right) return;
    d.close();
  });
}

function onInit(data) {
  people = []; sessions = new Map(); agents = new Map(); todoCount = 0; robots.clear(); staffKey = ''; // 직원 상태 칸도 새 객체로 다시 그리게
  desks.forEach((d) => (d.owner = null));
  feed.replaceChildren();
  stats = { evs: {}, bySid: {}, ...data.stats }; status = data.status || {}; week = data.week || {}; restar();
  relayLog.length = 0; for (const r of data.relays || []) relayLog.push({ t: r.t, from: r.sid, fromName: stats.bySid[r.sid]?.proj || '다른 세션', to: r.toSid, toName: peerLabel(r.to, r.toSid), desc: r.desc });
  for (const e of data.events) act(e, true);
  // 최근 300건에 안 들어간 조용한 세션 (내 입력을 기다리는 중 등)
  for (const [sid, s] of Object.entries(stats.bySid)) {
    if (s.last && s.ev !== 'SessionEnd' && !sessions.has(sid)) getMain({ sid, proj: s.proj, t: s.last }, true);
  }
  for (const [sid, p] of sessions) if (Date.now() - p.lastSeen > STALE) act({ ev: 'SessionEnd', sid }, true);
  people = people.filter((p) => !p.gone);
  for (const [k, a] of agents) if (!a.busy && now - a.lastAct > AGENT_OFF) { agents.delete(k); a.gone = true; releaseDesk(a, true); }
  people = people.filter((p) => !p.gone);
  syncFromStatus(true);
  data.events.slice(-100).forEach((e) => addFeed(e, false));
  light = sessions.size ? 1 : 0;
  renderStats();
}
function onEvent(e) { if (e.proj) { week[e.proj] = (week[e.proj] || 0) + 1; restar(); } countStat(e); act(e, false); addFeed(e, true); renderStats(); }

// 리셋까지 남은 시간 글자
function untilText(reset) {
  if (reset == null) return '';
  const ms = (typeof reset === 'number' ? (reset < 1e12 ? reset * 1000 : reset) : Date.parse(reset)) - Date.now();
  if (!(ms > 0)) return ' · 곧 리셋';
  const m = Math.round(ms / 60000), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
  return ` · 리셋까지 ${d ? d + '일 ' : ''}${h ? h + '시간 ' : ''}${d ? '' : (m % 60) + '분'}`.trimEnd();
}
// 캔버스에서 누른 곳에 있는 것 (사람·오브젝트·문)
function officeXY(ev) { // 화면 좌표 → 사무실 좌표 (object-fit: contain 이라 남는 여백을 뺀다)
  const r = cv.getBoundingClientRect(), sc = Math.min(r.width / W, r.height / H);
  return { x: (ev.clientX - r.left - (r.width - W * sc) / 2) / sc, y: (ev.clientY - r.top - (r.height - H * sc) / 2) / sc };
}
function hitAt(ev) {
  const { x, y } = officeXY(ev);
  const inR = (rx, ry, rw, rh) => x >= rx && x < rx + rw && y >= ry && y < ry + rh;
  const rb = [...robots.values()].find((r) => inR(r.x - 5, r.y - 15, 10, 16));
  if (rb) return { robot: rb };
  const hitObj = (under) => OFFICE.all().filter((o) => !!o.under === under && OFFICE.pressable(o) && OFFICE.call(o, 'hit', x, y)).sort((a, b) => (OFFICE.call(b, 'y') ?? 0) - (OFFICE.call(a, 'y') ?? 0))[0]; // 확장 오브젝트. 자기 반응(click)도 연결된 기능도 없으면 눌리지 않는다. 겹치면 앞에 그려진 것. under: 사람 다음에 본다 (발밑을 지나가는 것, 서 있는 물건)
  const ob = hitObj(false);
  if (ob) return { obj: ob, x, y };
  const who = people.find((p) => !p.gone && !p.outside && (p.kind === 'fz' ? inR(p.x - 16, p.y - 26, 32, 27) : inR(p.x - 6, p.y - 17, 12, 18))); // 징징괄괄은 몸이 2배
  if (who && who.kind !== 'main') return { who };
  if (who) return { sess: who };
  const ub = hitObj(true);
  if (ub) return { obj: ub, x, y };
  if (inR(74, 14, 20, 30)) return { door: true }; // 출입문 = 채용
  return null;
}
// 책상을 누르면 그 직원의 터미널 탭으로 (12-22 사용자). 서브에이전트의 책상이면 일을 시킨 직원, 빈 책상이면 보던 터미널. 열린 터미널이 없거나 크롬으로 볼 때는 채용
async function goTerminal(p) {
  const m = p?.kind === 'agent' ? p.parent : p, T = globalThis.officeTerm;
  if (!m) return T && $('termTabs').childElementCount ? $('tabTerm').click() : openHire();
  if (await T?.openBySid(m.sid)) return;
  const r = await post('/focus?sid=' + encodeURIComponent(m.sid)).catch(() => null); if (r?.ok) return;
  sessInfo(m); $('iMsg').textContent = r?.status === 404 ? NO_TAB : '서버에 연결하지 못했어요.'; // 탭을 못 찾았을 때만 정보 창에 이유를 보여 준다
}
// PC 를 움직이는 요청(탭 이동, 채용). 서버가 화면에 심어 준 토큰이 있어야 받아 준다
// 토큰은 HTML 에만 심는다(server.js 가 / 를 줄 때 바꿔 넣음). js 파일에 심으면 다른 사이트가 <script src> 로 불러 읽을 수 있다
const TOKEN = document.querySelector('meta[name="office-token"]').content;
// 데스크톱 앱(MyGo) 안에서 열렸으면 앱 기능을 쓴다: 폴더 선택 창, 윈도우 알림(누르면 그 세션 탭으로)
const NATIVE = globalThis.mygo || null;
// 알림을 누르면: 그 직원이 사무실 안 터미널에서 일하면 그 터미널을, 아니면 바깥 터미널 탭을 연다
NATIVE?.on('office:focus', async (sid) => sid && !(await globalThis.officeTerm?.openBySid(sid)) && post('/focus?sid=' + encodeURIComponent(sid)));
function notify(p, text) { if (NATIVE && p?.sid) NATIVE.call('Office.Notify', p.name, text, p.sid).catch(() => {}); }
// 403 = 서버가 다시 켜져 토큰이 바뀜. 새로고침하면 새 토큰을 받는다(터미널은 앱에 남아 있어 다시 붙는다)
const post = (url, body, more) => fetch(url, { method: 'POST', headers: { 'X-Office-Token': TOKEN, ...more }, body })
  .then((r) => { if (r.status === 403) reloadPage(); return r; });
const NO_TAB = '이 세션은 탭 정보가 아직 없어요. 그 세션에서 한 번 더 일하면 생깁니다.';
$('iFire').addEventListener('click', async () => { // 퇴근시키기: 실수로 누르지 않게 두 번 눌러야 한다
  const b = $('iFire');
  if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '정말 퇴근? 한 번 더 누르세요'; $('iMsg').textContent = '일하는 중이면 중단됩니다. 대화는 남아서 나중에 이어 열 수 있어요.'; return; }
  const sid = goSid, r = await post('/fire?sid=' + sid).catch(() => null);
  if (r && r.ok) { // 보통 10초 안에 세션 종료 신호가 와서 퇴근한다. 안 오면 직원이 알려 준다
    sessions.get(sid)?.say('퇴근 준비 중… 🎒', 5000);
    setTimeout(() => sessions.get(sid)?.say('퇴근 못 했어요 😢 터미널에서 /exit 해 주세요', 6000, '#c8323c'), 26000); // fire.ps1 이 세션 종료 훅을 20초까지 기다린 뒤 강제로 끈다
    return $('info').close();
  }
  $('iMsg').textContent = r && r.status === 404 ? NO_TAB : '서버에 연결하지 못했어요.';
});
let goSid = null;
$('iGo').addEventListener('click', async () => {
  if (await globalThis.officeTerm?.openBySid(goSid)) return $('info').close(); // 사무실 안 터미널에서 일하는 직원
  const r = await post('/focus?sid=' + goSid).catch(() => null);
  if (r && r.ok) return $('info').close();
  $('iMsg').textContent = r && r.status === 404 ? NO_TAB : '서버에 연결하지 못했어요.';
});
$('iDir').addEventListener('click', async () => { // 그 세션을 연 프로젝트 폴더를 탐색기로
  const r = await post('/open?sid=' + goSid).catch(() => null);
  if (r && r.ok) return $('info').close();
  $('iMsg').textContent = r && r.status === 404 ? '이 세션의 폴더를 찾지 못했어요.' : '서버에 연결하지 못했어요.';
});
$('reloadBtn').addEventListener('click', () => reloadPage());
const openHire = () => { $('hireMsg').textContent = ''; $('favBox').open = false; renderFavs(); $('hire').showModal(); };
// ───────── 즐겨찾기 (출입문 채용 창 안) ─────────
// 즐겨 찾는 프로젝트 폴더 (개수 제한 없음, 12-03 사용자 "3개로 한정짓지 말자"). 누르면 그 폴더의 가장 최근 세션을 사무실 안 터미널로 이어서 연다(채용의 "이어서 열기"와 같음).
// ponytail: 이 앱(WebView2)의 localStorage 에 둔다. 브라우저로 열면 따로 저장되고, 등록·열기는 데스크톱 앱에서만
const SPEED_KEY = 'office.speed';
const speedDirs = () => { try { const a = JSON.parse(localStorage.getItem(SPEED_KEY)); if (Array.isArray(a)) return a.filter((d) => typeof d === 'string' && d); } catch {} return []; }; // 예전 3칸 저장(빈칸 '')도 빈칸만 빼고 그대로 읽힌다
const saveSpeed = (a) => { try { localStorage.setItem(SPEED_KEY, JSON.stringify(a)); } catch {} };
const baseName = (d) => d.split(/[\\/]/).filter(Boolean).pop() || d;
function renderFavs() {
  const btn = (text, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'act ' + cls; b.textContent = text; b.addEventListener('click', fn); return b; };
  const dirs = speedDirs();
  $('pList').replaceChildren(...[...dirs, ''].map((dir, i) => { // 맨 끝은 늘 "＋ 프로젝트 등록"
    const li = document.createElement('li');
    if (!dir) { li.append(btn(`${i + 1}. ＋ 프로젝트 등록`, 'warn call', () => pickSpeed(i))); return li; }
    const path = document.createElement('small'); path.textContent = dir;
    const del = btn('삭제', 'warn', () => { // 실수로 지우지 않게 두 번 (12-03 사용자). 확인 상태는 3초 뒤 풀린다 (터미널 끄기와 같은 모양)
      if (!del.classList.contains('sure')) { del.classList.add('sure'); del.textContent = '한 번 더'; setTimeout(() => { del.classList.remove('sure'); del.textContent = '삭제'; }, 3000); return; }
      const a = speedDirs(); a.splice(i, 1); saveSpeed(a); renderFavs();
    });
    li.append(btn(`⭐ ${i + 1}. ${baseName(dir)}`, 'call', () => callSpeed(dir)), btn('바꾸기', 'warn', () => pickSpeed(i)), del, path);
    return li;
  }));
}
async function pickSpeed(i) {
  if (!NATIVE) return void ($('hireMsg').textContent = '즐겨찾기 등록은 데스크톱 앱에서만 됩니다.');
  const dir = await NATIVE.call('Office.PickFolder').catch(() => '');
  if (!dir) return;
  const a = speedDirs(); a[i] = dir; saveSpeed(a); renderFavs();
}
async function callSpeed(dir) {
  const T = globalThis.officeTerm;
  if (!T) return void ($('hireMsg').textContent = '즐겨찾기는 데스크톱 앱에서만 열 수 있어요.');
  $('hire').close();
  const base = baseName(dir).toLowerCase();
  if (T.openByDir(dir)) { // 그 폴더 터미널이 이미 열려 있으면 그리로 (같은 세션을 두 번 열지 않게)
    const p = [...sessions.values()].find((q) => !q.gone && (q.proj || '').toLowerCase() === base);
    if (p) { p.say(rnd(LINES.staff.grumbleHere), 4500); p.feel('sweat', 4000); }
    return;
  }
  phoneCalls.set(base, Date.now() + 90000); // 1분 반 안에 출근하면 투덜 대사
  try { await T.hire(dir, true, ''); } catch (e) { $('hireMsg').textContent = '터미널을 열지 못했어요: ' + (e?.message || e); $('hire').showModal(); }
}
$('hireX').addEventListener('click', () => $('hire').close());
$('hireForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const more = { 'X-Office-Continue': $('hireCont').checked ? '1' : '0' };
  if (NATIVE) { // 데스크톱 앱: 폴더 선택 창을 앱이 바로 띄운다 (브라우저에서는 서버가 PowerShell 로 띄움)
    const dir = await NATIVE.call('Office.PickFolder').catch(() => '');
    if (!dir) return;
    if (globalThis.officeTerm) { // 사무실 안 터미널로 연다
      $('hire').close();
      try { await globalThis.officeTerm.hire(dir, $('hireCont').checked, ''); } // 첫 지시는 받지 않는다 (터미널에서 바로 치면 됨)
      catch (e) { $('hireMsg').textContent = '터미널을 열지 못했어요: ' + (e?.message || e); $('hire').showModal(); }
      return;
    }
    more['X-Office-Dir'] = encodeURIComponent(dir);
  }
  const r = await post('/hire', '', more).catch(() => null);
  if (r?.status === 409) return void ($('hireMsg').textContent = '앞 채용이 아직 진행 중이에요. 새 탭이 열린 뒤 다시 눌러 주세요.');
  if (!r || !r.ok) return void ($('hireMsg').textContent = '서버에 연결하지 못했어요.');
  $('hire').close();
});
function showInfo(title, rows, sid) {
  goSid = sid || null; $('iAct').hidden = !sid; $('iMsg').textContent = '';
  $('info').classList.toggle('mid', !sid); // 버튼 없는 정보(정수기 등)는 내용이 안 바뀌니 정 가운데 (12-07 사용자)
  $('iFire').classList.remove('sure'); $('iFire').textContent = '🚪 퇴근시키기';
  $('iTitle').textContent = title;
  $('iBody').replaceChildren(...rows.filter(([, v]) => v != null && v !== '').flatMap(([k, v]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = k; dd.textContent = v; return [dt, dd];
  }));
  $('info').showModal();
}
cv.addEventListener('mousemove', (ev) => { if (!placing) cv.style.cursor = hitAt(ev) ? 'pointer' : ''; });
cv.addEventListener('click', (ev) => {
  if (placing) return;
  const h = hitAt(ev);
  if (!h) return;
  if (h.robot) return robotInfo(h.robot);
  if (h.obj) return OFFICE.press(h.obj, h.x, h.y);
  if (h.door) { openDoor(); return openHire(); }
  if (['jj', 'gg', 'fz'].includes(h.who?.kind)) return beatUp(h.who);
  if (h.who?.kind === 'guard') return h.who.say(rnd(LINES.guard.click), 2200);
  if (h.who?.kind === 'rider') return h.who.say(rnd(LINES.rider.click), 2000);
  if (h.who?.kind === 'cleaner') return h.who.say(rnd(LINES.cleaner.click), 2200);
  personInfo(h.sess || h.who);
});
function personInfo(w) { // 직원을 눌렀을 때 (사무실 그림, 직원 상태 칸 공통)
  // 사무실 안 터미널에서 일하는 직원은 한 번 누르면 바로 그 터미널 말풍선 (정보는 말풍선의 ℹ️ 버튼)
  if (w.kind === 'main') return globalThis.officeTerm?.has(w.sid) ? void globalThis.officeTerm.openBySid(w.sid) : sessInfo(w);
  if (w.kind === 'agent') return showInfo(`🤖 ${w.name}`, [['종류', w.base], ['소속', w.parent ? `${w.parent.name} 세션의 서브에이전트` : '-'], ['상태', w.busy ? '일하는 중' : '일 끝남 (잠시 뒤 퇴근)']]);
  showInfo('나', [['설명', '요청을 보내러 온 손님. 요청을 전하고 나갑니다.']]);
}
globalThis.officeSessInfo = (sid) => sessions.get(sid) && sessInfo(sessions.get(sid));
function sessInfo(p) {
  {
    const s = status[p.sid] || {}, b = stats.bySid[p.sid] || { n: 0 };
    const team = [...agents.values()].filter((a) => a.parent === p).map((a) => `🤖 ${a.name}${a.busy ? ' (일하는 중)' : ''}`).join(', ');
    return showInfo(`${p.name}`, [
      ['상태', sessState(p)],
      ['서류 더미 (컨텍스트)', s.ctx != null ? `${s.ctx}%${s.ctxSize ? ` / ${(s.ctxSize / 1000).toLocaleString('ko-KR')}K 토큰` : ''}` : '정보 없음'],
      ['모델', s.model],
      ['API 환산', s.cost != null ? `$${s.cost.toFixed(2)} (구독이면 실제 청구 아님)` : null],
      ['팀원', team || '없음'],
      ...relayRows(p),
      ['오늘 이벤트', `${b.n.toLocaleString('ko-KR')}건`],
      ['세션 ID', p.sid],
    ], p.sid);
  }
}

setInterval(() => { // 오래 조용한 세션은 퇴근
  for (const [sid, p] of sessions) if (Date.now() - p.lastSeen > STALE) act({ ev: 'SessionEnd', sid }, false);
  renderStats();
}, 10000);
// ───────── 글(마크다운) 보여 주기 ─────────
function mdInline(s, el) { // **굵게**, `코드` 만. 글자는 textContent 로만 넣는다 (README 안의 HTML 은 글자 그대로)
  for (const part of s.split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
    if (!part) continue;
    if (/^\*\*.+\*\*$/.test(part)) { const b = document.createElement('b'); b.textContent = part.slice(2, -2); el.append(b); }
    else if (/^`.+`$/.test(part)) { const c = document.createElement('code'); c.textContent = part.slice(1, -1); el.append(c); }
    else el.append(part);
  }
  return el;
}
function mdRender(text) { // 마크다운을 읽기 좋게 (기능 가이드, 덧붙이는 기능 보관함): 제목 · 목록 · 표 · 코드 블록 · 인용 · 문단. ponytail: 작은 변환기, 중첩 목록·링크는 글자 그대로
  const out = document.createDocumentFragment(), lines = text.split(/\r?\n/), mk = (t, s) => mdInline(s, document.createElement(t));
  let ul = null, para = null;
  const flush = () => { ul = null; para = null; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^\s*```/.test(l)) { flush(); const pre = document.createElement('pre'), code = document.createElement('code'), buf = []; while (++i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i]); code.textContent = buf.join('\n'); pre.append(code); out.append(pre); continue; }
    if (/^\s*\|/.test(l)) { flush(); const tbl = document.createElement('table'); let first = true;
      for (; i < lines.length && /^\s*\|/.test(lines[i]); i++) { const cells = lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()); if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue; const tr = document.createElement('tr'); for (const c of cells) tr.append(mk(first ? 'th' : 'td', c)); tbl.append(tr); first = false; }
      i--; out.append(tbl); continue; }
    const h = l.match(/^(#{1,4})\s+(.*)$/); if (h) { flush(); out.append(mk('h' + Math.min(h[1].length, 4), h[2])); continue; }
    const li = l.match(/^\s*(?:[-*+]|\d+\.)\s+(.*)$/); if (li) { para = null; if (!ul) { ul = document.createElement('ul'); out.append(ul); } ul.append(mk('li', li[1].replace(/^\[ \] /, '☐ ').replace(/^\[x\] /i, '☑ '))); continue; }
    const q = l.match(/^\s*>\s?(.*)$/); if (q) { const prev = out.lastChild; flush(); if (prev?.tagName === 'BLOCKQUOTE') { prev.append(document.createElement('br')); mdInline(q[1], prev); } else out.append(mk('blockquote', q[1])); continue; } // 이어진 인용 줄은 한 덩어리
    if (!l.trim()) { flush(); continue; }
    if (para) { para.append(document.createElement('br')); mdInline(l, para); } else { ul = null; para = mk('p', l); out.append(para); }
  }
  return out;
}
