// 픽셀 사무실 서버. Node 기본 모듈만 사용, 127.0.0.1 전용.
// GET /        -> index.html
// GET /events  -> SSE. 접속하면 오늘 통계 + 최근 이벤트를 'init' 으로 먼저 보내고, 이후 새 줄을 'ev' 로 흘려보낸다.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 4777;
const HOST = '127.0.0.1';
const DIR = process.env.OFFICE_DATA || path.join(__dirname, 'data'); // 시험본: 훅이 쓰는 원본 data 를 읽는다
const BACKLOG = 300; // 늦게 켜도 보여줄 최근 이벤트 수
const KEEP_DAYS = 14; // 이보다 오래된 날짜 파일은 시작할 때 지운다

fs.mkdirSync(DIR, { recursive: true });
const today = () => new Date().toLocaleDateString('sv');
const fileOf = (d) => path.join(DIR, `events-${d}.jsonl`);

function cleanOld() { // 서버는 몇 주씩 켜져 있으므로 켤 때뿐 아니라 한 시간마다
  for (const f of fs.readdirSync(DIR)) {
    try {
      const m = f.match(/^events-(\d{4}-\d{2}-\d{2})\.jsonl$/);
      if (m && Date.now() - new Date(m[1]).getTime() > KEEP_DAYS * 864e5) fs.unlinkSync(path.join(DIR, f));
      if (/^(status|pid)-|^\.tmp-/.test(f) && Date.now() - fs.statSync(path.join(DIR, f)).mtimeMs > 864e5) fs.unlinkSync(path.join(DIR, f));
    } catch {}
  }
}
cleanOld();
setInterval(cleanOld, 3600e3);

// tap.js 가 남긴 세션별 컨텍스트·사용량 (status-<sid>.json)
let lastStatus = '';
function readStatus() {
  const out = {};
  for (const f of fs.readdirSync(DIR)) {
    if (!f.startsWith('status-')) continue;
    try { const s = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); out[s.sid] = s; } catch {}
  }
  return out;
}

const parse = (text) =>
  text.split('\n').flatMap((l) => {
    try { return l ? [JSON.parse(l)] : []; } catch { return []; }
  });

// 파일 꼬리 따라가기: offset 까지는 이미 보낸 부분
let day = today();
let offset = 0;
try { offset = fs.statSync(fileOf(day)).size; } catch {}
// 세션별 마지막 이벤트(어제·오늘). 켤 때 한 번만 읽고, 그 뒤로는 tail() 이 받은 줄로 갱신한다 (30초마다 파일 통째로 다시 읽지 않게)
const lastEv = new Map();
// 승인·질문을 기다리는 세션 (화면의 손들기와 같은 규칙: index.html onEvent). waiting.ps1 이 GET /waiting 으로 읽는다 (12-02)
// 보여 주는 것은 기록에 이미 있는 것만: 폴더 이름, 도구 이름, Claude 가 붙인 짧은 설명(21자), 파일명. 명령 전문·파일 내용은 원래 기록하지 않는다
const waiting = new Map(); // sid → { sid, proj, tool, desc, file, t, by }
function trackWait(e) {
  const by = e.aid || 'main', w = waiting.get(e.sid);
  const wait = e.ev === 'PermissionRequest' || (e.ev === 'Notification' && /permission_prompt|elicitation_dialog/.test(e.ntype || '')) || (e.ev === 'PreToolUse' && e.tool === 'AskUserQuestion');
  if (wait) { if (!w || e.tool) waiting.set(e.sid, { sid: e.sid, proj: e.proj, tool: e.tool, desc: e.desc, file: e.file, t: w?.t || e.t, by }); return; } /* 승인 알림(Notification)은 도구 이름이 없어서 앞의 것을 그대로 둔다 */
  if (w && e.ev !== 'Notification' && (by === w.by || ['UserPromptSubmit', 'Stop', 'SessionEnd'].includes(e.ev))) waiting.delete(e.sid);
}
// 답 없이 멈춘 세션 (12-02, 999 세션 요청 · 사용자 승인 A+B): SendMessage 로 일을 받은 세션이 답장 없이 턴을 끝내면 /waiting 에 "답 없이 멈춤"으로 넣는다.
// 보낸 쪽이 waiting.ps1 한 번으로 안다. last = 멈출 때 마지막 말 앞 80자(hook.js, 받은 메시지가 있는 세션만). 화면 규칙(index.html relayEvent)과 같다
// ponytail: 서버가 켜진 뒤의 이벤트로만 잰다(켤 때는 세션 이름 → ID 를 못 찾아서). 다시 켜면 그 전의 멈춤은 모른다
const peerWork = new Map(); // 받은 세션 sid → { from, t, desc, started, stoppedAt, last }
function trackSilent(e) {
  if (e.ev === 'PreToolUse' && e.tool === 'SendMessage' && e.toSid && e.toSid !== e.sid) {
    const mine = peerWork.get(e.sid);
    if (mine && mine.from === e.toSid) peerWork.delete(e.sid); // 맡은 일에 답장함
    else if (!/답장|회신/.test(e.desc || '')) peerWork.set(e.toSid, { from: e.sid, t: e.t, desc: e.desc || '', started: false, stoppedAt: 0, last: '' });
    return;
  }
  const w = peerWork.get(e.sid); if (!w || e.aid) return;
  if (e.ev === 'UserPromptSubmit') { w.started = true; w.stoppedAt = 0; }
  else if (e.ev === 'Stop' && w.started) { w.stoppedAt = e.t; w.last = e.last || ''; }
  else if (e.ev === 'SessionEnd') peerWork.delete(e.sid);
}
for (const d of [new Date(Date.now() - 864e5).toLocaleDateString('sv'), day]) {
  let text = '';
  try { text = fs.readFileSync(fileOf(d)).subarray(0, d === day ? offset : undefined).toString('utf8'); } catch { continue; }
  for (const e of parse(text)) if (e.sid) { lastEv.set(e.sid, e); trackWait(e); }
}

const clients = new Set();
const send = (res, event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
const broadcast = (event, data) => clients.forEach((res) => send(res, event, data));

function snapshot() {
  let text = '';
  try { text = fs.readFileSync(fileOf(day)).subarray(0, offset).toString('utf8'); } catch {}
  const all = parse(text);
  const stats = { count: all.length, sessions: [...new Set(all.map((e) => e.sid))], tools: {}, hours: {}, evs: {}, bySid: {} };
  for (const e of all) {
    const h = new Date(e.t).getHours();
    stats.hours[h] = (stats.hours[h] || 0) + 1;
    stats.evs[e.ev] = (stats.evs[e.ev] || 0) + 1;
    const s = (stats.bySid[e.sid] = stats.bySid[e.sid] || { n: 0, proj: e.proj });
    s.n++; s.last = e.t; s.ev = e.ev; // 최근 300건 밖으로 밀려난 조용한 세션도 화면이 복원할 수 있게
    if (e.ev === 'PreToolUse' && e.tool) stats.tools[e.tool] = (stats.tools[e.tool] || 0) + 1;
  }
  // 오늘 세션끼리 보낸 메시지 전부 (직원 상태 목록의 "오늘 N건·마지막"이 최근 300건 밖까지 세게). 상대 이름·요약뿐
  const relays = all.filter((e) => e.ev === 'PreToolUse' && e.tool === 'SendMessage' && e.to).map((e) => ({ t: e.t, sid: e.sid, to: e.to, toSid: peerSid(e.to), desc: e.desc || '' }));
  return { day, stats, relays, events: all.slice(-BACKLOG).map((e) => (e.to || e.from ? { ...e, toSid: e.to && peerSid(e.to), fromSid: e.from && peerSid(e.from) } : e)), status: /* 새로고침해도 점선·주고받기 기록이 이어지게 */ readStatus(), week: weekCounts(all) };
}
// 이 주의 사원: 지난 7일(오늘 포함) 폴더별 이벤트 수
function weekCounts(todayEvents) {
  const out = {}, add = (e) => { if (e.proj) out[e.proj] = (out[e.proj] || 0) + 1; };
  todayEvents.forEach(add);
  for (let i = 1; i < 7; i++) {
    try { parse(fs.readFileSync(fileOf(new Date(Date.now() - i * 864e5).toLocaleDateString('sv')), 'utf8')).forEach(add); } catch {}
  }
  return out;
}

// 훅이 남긴 "?부모번호" 를 실제 claude 프로세스 번호로 바꿔 적는다 (훅 안에서 찾으면 Claude Code 가 1초 넘게 멈춘다). 못 찾으면 0
// Claude Code 가 세션마다 남기는 ~/.claude/sessions/<pid>.json 에서 세션 ID 앞 8자리 → pid (pid·sessionId·updatedAt 만 읽는다).
// 같은 세션이 여럿이면(재부팅으로 남은 파일) updatedAt 최신. 내부 파일이라 형식이 바뀔 수 있어 없으면 아래 부모 거슬러 오르기로
function sessionPids() {
  const m = new Map(), dir = path.join(os.homedir(), '.claude', 'sessions');
  let names = []; try { names = fs.readdirSync(dir); } catch { return m; }
  for (const f of names) {
    if (!f.endsWith('.json')) continue;
    try {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), sid = String(j.sessionId || '').slice(0, 8).toLowerCase(), u = j.updatedAt || 0;
      if (sid.length === 8 && /^\d+$/.test(String(j.pid)) && (!m.has(sid) || u > m.get(sid).u)) m.set(sid, { pid: String(j.pid), u });
    } catch {}
  }
  return m;
}
const resolving = new Set();
let sessAt = 0;
function resolvePids() {
  // 세션 파일을 먼저 본다. 부모 거슬러 오르기는 훅을 띄운 프로세스가 이미 끝나 번호가 재사용되면 남의 claude 를 잡는다
  // (11-27: 세션 셋이 동시에 다시 열릴 때 한 세션이 다른 세션의 claude 번호를 받아 손 든 표시가 엉뚱한 탭에 붙음)
  const sp = Date.now() - sessAt > 2000 ? (sessAt = Date.now(), sessionPids()) : null; // poll 이 잦아서 2초에 한 번만
  for (const f of fs.readdirSync(DIR)) {
    if (!/^pid-[0-9a-f]{8}\.txt$/i.test(f) || resolving.has(f)) continue;
    const file = path.join(DIR, f);
    let s = ''; try { s = fs.readFileSync(file, 'utf8').trim(); } catch { continue; }
    const known = sp && sp.get(f.slice(4, 12).toLowerCase());
    if (known) { if (s !== known.pid) try { fs.writeFileSync(file, known.pid); } catch {} continue; }
    const pp = s.match(/^\?(\d+)$/);
    if (!pp) continue;
    resolving.add(f);
    const walk = `$i=${pp[1]};for($k=0;$k -lt 6;$k++){$p=Get-CimInstance Win32_Process -Filter "ProcessId=$i";if(!$p){break};if($p.Name -match '^claude\\.exe(\\.old\\.\\d+)?$'){$p.ProcessId;break};$i=$p.ParentProcessId}`;
    let out = '';
    const p = spawn(PS, ['-NoProfile', '-Command', walk], { windowsHide: true });
    p.stdout.on('data', (d) => (out += d));
    p.on('error', () => resolving.delete(f));
    p.on('close', () => {
      resolving.delete(f);
      try { if (fs.readFileSync(file, 'utf8').trim() === s) fs.writeFileSync(file, /^\d+$/.test(out.trim()) ? out.trim() : '0'); } catch {} // 그 사이 훅이 새로 적었으면 건드리지 않는다
    });
  }
}

function poll() {
  resolvePids();
  const st = readStatus(), sj = JSON.stringify(st);
  if (sj !== lastStatus) { lastStatus = sj; broadcast('status', st); }
  const d = today();
  if (d !== day) { // 자정: 어제 파일의 남은 줄을 마저 보내고 새 파일로. 화면은 통계만 새로 시작하고 사람은 그대로
    tail();
    day = d; offset = 0;
    const s = snapshot(); broadcast('day', { ...s.stats, week: s.week }); // 이 주의 사원도 지난 7일로 다시 센다 (안 그러면 켜 둔 동안 계속 누적)
  }
  tail();
}
function tail() {
  let size;
  try { size = fs.statSync(fileOf(day)).size; } catch { return; }
  if (size < offset) offset = 0; // 파일이 새로 만들어졌으면 처음부터
  if (size === offset) return;
  const fd = fs.openSync(fileOf(day), 'r');
  const b = Buffer.alloc(size - offset);
  fs.readSync(fd, b, 0, b.length, offset);
  fs.closeSync(fd);
  const end = b.lastIndexOf(0x0a) + 1; // 완성된 줄까지만. 나머지는 다음 번에
  if (!end) return;
  offset += end;
  for (const e of parse(b.subarray(0, end).toString('utf8'))) {
    if (e.to) e.toSid = peerSid(e.to); if (e.from) e.fromSid = peerSid(e.from); /* 세션끼리 주고받기: 이름 → 사무실 세션 ID 앞 8자리 (화면이 봉투를 날릴 상대) */
    if (e.sid) { lastEv.set(e.sid, e); trackWait(e); trackSilent(e); }
    broadcast('ev', e);
  }
}
// fire-here 용 (12-02): 누가 어느 폴더에 채용했는지 data/hired.jsonl 에 한 줄씩 { t, by, dir }
function noteHire(by, dir) {
  by = String(by || '').toLowerCase();
  if (/^[0-9a-f]{8}$/.test(by)) try { fs.appendFileSync(path.join(DIR, 'hired.jsonl'), JSON.stringify({ t: Date.now(), by, dir }) + '\n'); } catch {}
}
function liveSessions() { // ~/.claude/sessions/*.json 중 pid·sessionId 가 있는 것
  const d = path.join(os.homedir(), '.claude', 'sessions'), out = [];
  let names = []; try { names = fs.readdirSync(d).filter((n) => n.endsWith('.json')); } catch {}
  for (const n of names) try {
    const j = JSON.parse(fs.readFileSync(path.join(d, n), 'utf8')), sid = String(j.sessionId || '');
    if (sid && /^[1-9]\d*$/.test(String(j.pid))) out.push({ sid, sid8: sid.slice(0, 8), pid: String(j.pid), name: j.name ? String(j.name) : '', cwd: String(j.cwd || ''), startedAt: +j.startedAt || 0, status: j.status ? String(j.status) : '' });
  } catch {}
  return out;
}
// 채용 기록 ↔ 세션 짝: 기록 시각 순으로, 같은 폴더에서 기록 뒤 90초 안에 시작한 세션 중 가장 이른 것(먼저 짝지어진 건 건너뜀). 세션 ID → 채용한 sid8
// ponytail: 폴더+시각으로 맞추는 어림짐작. 같은 폴더에 사람이 90초 안에 손으로 세션을 또 열면 헷갈릴 수 있다. 정확히 하려면 앱이 터미널↔세션 짝을 서버에 알려 줘야 한다
function hiredMap(all) {
  const map = new Map(); let lines = [];
  try { lines = fs.readFileSync(path.join(DIR, 'hired.jsonl'), 'utf8').split('\n').filter(Boolean); } catch {}
  const same = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
  for (const l of lines) {
    let h; try { h = JSON.parse(l); } catch { continue; }
    const s = all.filter((x) => !map.has(x.sid) && x.cwd && same(x.cwd, h.dir) && x.startedAt >= h.t - 5000 && x.startedAt <= h.t + 90000).sort((a, b) => a.startedAt - b.startedAt)[0];
    if (s) map.set(s.sid, h.by);
  }
  return map;
}
// 세션 이름(999-claude2-07)이나 메시지 주소(uds:\\.\pipe\LOCAL\cc-msg-…)를 세션 ID 앞 8자리로. Claude Code 가 남기는 ~/.claude/sessions/<pid>.json 의 name·messagingSocketPath·sessionId 를 쓴다 (10초 캐시)
let peerMap = null, peerAt = 0;
function peerSid(key) {
  if (!peerMap || Date.now() - peerAt > 10000) {
    peerMap = new Map(); peerAt = Date.now();
    const d = path.join(require('os').homedir(), '.claude', 'sessions');
    let names = []; try { names = fs.readdirSync(d).filter((n) => n.endsWith('.json')); } catch {}
    for (const n of names) {
      try {
        const s = JSON.parse(fs.readFileSync(path.join(d, n), 'utf8')), sid = String(s.sessionId || '').slice(0, 8);
        if (!sid) continue;
        if (s.name) peerMap.set(String(s.name), sid);
        if (s.messagingSocketPath) peerMap.set('uds:' + s.messagingSocketPath, sid);
      } catch {}
    }
  }
  return peerMap.get(String(key).replace(/ \[[^\]]*\]$/, '')) || peerMap.get(String(key)) || undefined; /* "이름 [ref]" 꼴이면 이름만 */
}

fs.watch(DIR, poll);
setInterval(poll, 1000); // fs.watch 가 놓치는 경우 보완
setInterval(() => clients.forEach((res) => res.write(': ping\n\n')), 25000);
// 새 버전을 받으면 화면이 저절로 새로고침되게 화면 파일이 바뀐 때를 알려 준다 (12-23 사용자). 에이전트가 켠 서버(나눠 준 것)만. 개발하는 PC 에서는 고칠 때마다 바뀌면 안 된다
const BORN = Date.now(), newest = (p) => { try { const s = fs.statSync(p); return s.isDirectory() ? Math.max(0, ...fs.readdirSync(p).map((f) => newest(path.join(p, f)))) : s.mtimeMs; } catch { return 0; } };
const readText = (f) => { try { return fs.readFileSync(f, 'utf8').trim(); } catch { return ''; } }, version = () => readText(path.join(__dirname, 'VERSION')).replace(/[^\w.-]/g, ''); // VERSION: 올릴 때 publish.mjs 가 만든다. 개발하는 원본에는 없다
const lookVer = () => `${BORN}-${Math.max(...['VERSION', 'index.html', 'office', 'objects', 'features', 'themes', 'term'].map((f) => newest(path.join(__dirname, f))))}`; // 서버가 다시 켜져도 달라진다: 옛 화면의 단추는 새 서버에서 안 먹는다
let ver = process.send ? lookVer() : '', seenVer = ver; process.on('message', (m) => { if (m === 'swap') broadcast('swap', 1); }); // swap: 에이전트가 새 버전으로 바꾸려고 이 서버를 곧 끈다
let agentState = ''; const lookAgent = () => { const s = readText(path.join(DIR, 'agent-state.json')); try { if (s && s !== agentState) { agentState = s; broadcast('agent', JSON.parse(s)); } } catch {} }; if (ver) lookAgent(); // 에이전트가 깃허브을 확인한 결과
if (ver) setInterval(() => { lookAgent(); const v = lookVer(); if (v !== ver && v === seenVer) { ver = v; broadcast('ver', ver); } seenVer = v; }, 10000); // 두 번 이어서 같을 때만: 파일을 받는 중에는 알리지 않는다

const INDEX = path.join(__dirname, 'index.html');
// 덧붙이는 기능(extras/, 있을 때만): 이 레포에는 없다. extras/server.js 가 경로를, extras/client.html 이 화면을 더한다
let extras = null;
try { extras = require('./extras/server.js'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') console.error('[extras]', e); }
const extrasHtml = () => { if (!extras) return ''; try { return fs.readFileSync(path.join(__dirname, 'extras', 'client.html'), 'utf8').replace('__OFFICE_EXTRAS__', extras.names().join(',')); } catch { return ''; } }; // 요청마다 읽음 (index.html 처럼 새로고침만으로 반영)
const okHosts = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const { spawn } = require('child_process');
const PS = path.join(process.env.SystemRoot || 'C:/Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
// 화면에서 PC 를 움직이는 요청(/focus, /hire)은 이 서버가 내준 화면만 할 수 있게: 서버를 켤 때마다 새로 만드는 토큰을 index.html 에 심어 준다
const TOKEN = require('crypto').randomBytes(16).toString('hex');
// 다른 Claude 세션이 hire-here.ps1 로 채용할 때 쓰는 토큰 사본 (12-02 사용자 승인). 서버는 127.0.0.1 만 듣고, 이 파일은 같은 PC 사용자만 읽는다
try { fs.writeFileSync(path.join(DIR, 'office-token.txt'), TOKEN); } catch (e) { console.error('[token]', e.code || e); }
const appClients = new Set(); // /events 중 데스크톱 앱 화면(?app=1)만. 바깥 채용 요청은 가장 최근에 붙은 앱 화면 한 곳에만 보낸다 (중복 채용 방지)
const pendingHire = new Map(); // 일회용 id → 기다리는 hire-here 요청 { reply, timer }
const PWSH = [path.join(process.env.ProgramFiles || 'C:/Program Files', 'PowerShell', '7', 'pwsh.exe')].find((p) => fs.existsSync(p)) || PS; // 폴더 선택 창이 새 모양으로 뜸
const runPs = (exe, file, args) => spawn(exe, ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', path.join(__dirname, file), ...args], { cwd: __dirname, stdio: 'ignore', windowsHide: true }).unref();

const os = require('os');

// ── 유령 직원 정리 ──
// 재부팅·강제 종료·앱이 죽으면 claude 가 퇴근 신호(SessionEnd) 없이 꺼져서, 사무실은 8시간 동안 그 직원이 있다고 본다.
// 30초마다 퇴근 안 한 세션의 claude 프로세스가 살아 있는지 보고, 죽었으면 훅과 같은 형식으로 퇴근 한 줄을 남긴다(ghost: 1 = 비정상 종료).
// 데스크톱 앱은 켜진 뒤 처음 이 목록(/ghosts)을 보고 그 세션들을 사무실 터미널에서 다시 연다.
function pidOf(sid) {
  try { const p = fs.readFileSync(path.join(DIR, `pid-${sid}.txt`), 'utf8').trim(); if (/^[1-9]\d*$/.test(p)) return p; } catch {}
  // 훅이 번호를 못 찾았으면(0) Claude Code 가 남기는 세션 파일에서. 내부 파일이라 형식이 바뀔 수 있어 대체로만 쓴다. pid·sessionId 말고는 안 읽는다
  const dir = path.join(os.homedir(), '.claude', 'sessions');
  let best = null;
  try {
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.json')) continue;
      try { const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (String(j.sessionId || '').startsWith(sid) && (!best || (j.updatedAt || 0) > best.u)) best = { pid: String(j.pid), u: j.updatedAt || 0 }; } catch {}
    }
  } catch {}
  return best ? best.pid : null;
}
function openSessions() { // 어제·오늘 세션별 마지막 이벤트 (lastEv). 어제까지 봐야 밤 11시대에 꺼진 세션도 자정 뒤에 잡힌다
  for (const [sid, e] of lastEv) if (Date.now() - e.t > 2 * 864e5) lastEv.delete(sid); // 이틀 지난 건 버린다
  return [...lastEv.values()];
}
function sweepGhosts() {
  // 막 출근한 세션은 훅이 아직 pid 를 못 적었을 수 있어서 1분 지난 것만 본다
  const open = openSessions().filter((e) => e.ev !== 'SessionEnd' && Date.now() - e.t > 60000 && Date.now() - e.t < 8 * 3600e3);
  if (!open.length) return;
  const p = spawn('tasklist', ['/FO', 'CSV', '/NH'], { windowsHide: true });
  let buf = '';
  p.on('error', () => {});
  p.stdout.setEncoding('utf8');
  p.stdout.on('data', (d) => (buf += d));
  p.on('close', (code) => {
    if (code !== 0 || !buf.trim()) return; // tasklist 가 실패하면 아무것도 안 한다 (살아 있는 세션을 잘못 퇴근시키지 않게)
    const alive = new Set();
    for (const l of buf.split('\n')) { const m = l.match(/^"(claude\.exe[^"]*)","(\d+)"/i); if (m) alive.add(m[2]); }
    for (const e of open) {
      const pid = pidOf(e.sid);
      if (pid && !alive.has(pid)) fs.appendFileSync(fileOf(day), JSON.stringify({ t: Date.now(), ev: 'SessionEnd', sid: e.sid, proj: e.proj, ghost: 1 }) + '\n');
    }
  });
}
setTimeout(sweepGhosts, 5000);
setInterval(sweepGhosts, 30000);

function transcriptOf(sid) {
  const root = path.join(os.homedir(), '.claude', 'projects');
  for (const d of fs.readdirSync(root, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const f = fs.readdirSync(path.join(root, d.name)).find((n) => n.startsWith(sid) && n.endsWith('.jsonl'));
    if (f) return path.join(root, d.name, f);
  }
  return null;
}
// 직원 팝업의 "폴더 열기": 세션 폴더는 기록에 남기지 않으므로 누를 때만 대화 파일 앞쪽의 cwd(세션을 연 폴더)를 읽는다
function projectDir(sid) {
  const file = transcriptOf(sid);
  if (!file) return null;
  const fd = fs.openSync(file, 'r'), b = Buffer.alloc(262144);
  let n = 0;
  try { n = fs.readSync(fd, b, 0, b.length, 0); } finally { fs.closeSync(fd); }
  // 줄 전체를 JSON 으로 읽지 않고 "cwd" 값만 찾는다: 첫 메시지에 붙인 이미지(base64)처럼 긴 줄은 256KB 에서 잘려 JSON 이 깨진다
  for (const m of b.subarray(0, n).toString('utf8').matchAll(/"cwd":("(?:[^"\\]|\\.)*")/g)) {
    let dir; try { dir = JSON.parse(m[1]); } catch { continue; }
    if (path.isAbsolute(dir)) { try { if (fs.statSync(dir).isDirectory()) return dir; } catch {} }
  }
  return null;
}

// 예외 하나로 서버가 죽으면 사무실 전체가 멈춘다. 요청 처리 중 예외는 500 으로, 그 밖(타이머 등)은 기록만 하고 계속 돈다
if (process.send) process.on('disconnect', () => process.exit(0)); // 에이전트(agent.js)가 켰으면 에이전트와 같이 꺼진다. 안 그러면 다음 에이전트가 4777 을 못 쓴다
process.on('uncaughtException', (e) => console.error('[uncaught]', e));
http
  .createServer((req, res) => {
    try { handle(req, res); } catch (e) {
      console.error('[request]', req.url, e);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  })
  .on('error', (e) => { console.error('[listen]', e.code || e); process.exit(1); }) // 이미 켜진 서버가 있으면(EADDRINUSE) 끈다. 안 끄면 정리 작업만 도는 서버가 남는다
  .listen(PORT, HOST, () => console.log(`Claude Office: http://${HOST}:${PORT}`));

const PACKS = { objects: 'object.js', features: 'feature.js', themes: 'theme.js' }; // themes/<이름>/theme.js, objects/<이름>/object.js 처럼 폴더 하나 = 하나 (화면을 열 때마다 읽어서 폴더를 넣고 빼면 새로고침만 하면 된다)
function packsIn(root, kind) {
  try { return fs.readdirSync(path.join(root, kind)).filter((d) => /^[a-z0-9-]+$/.test(d) && fs.existsSync(path.join(root, kind, d, PACKS[kind]))).sort(); } catch { return []; }
}
// 기본으로 있는 것은 설치 폴더에, 마켓에서 받은 것은 설정 폴더(MINE)에 있다. 이름이 같으면 기본 것을 쓴다
const packs = (kind) => [...new Set([...packsIn(__dirname, kind), ...packsIn(MINE, kind)])].sort();
const themeTags = () => packs('themes').map((d) => `<link rel="stylesheet" href="/themes/${d}/theme.css"><script src="/themes/${d}/theme.js"></script>`).join('\n');
const objectTags = () => { const base = packsIn(__dirname, 'objects'); return packs('objects').map((d) => `<script src="/objects/${d}/object.js"${base.includes(d) ? '' : ' data-added'}></script>`).join('\n'); }; // data-added: 나중에 받은 것. 처음 배치로 초기화하면 사무실에서 빠진다 (10-place)
const featureTags = () => packs('features').map((d) => `<script src="/features/${d}/feature.js"></script>`).join('\n');
// 설정 파일 (규격서 7-5): 사용자가 고른 값. 설치 폴더 밖에 둬서 다시 깔아도 남는다. 시험할 때(OFFICE_DATA)는 그 폴더에
const SETTINGS = path.join(process.env.OFFICE_DATA || path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'ClaudeOffice'), 'settings.json');
const MINE = path.dirname(SETTINGS); // 마켓에서 받은 것도 여기에: objects/<이름>/ …
// 마켓: 이 레포의 market/ 폴더. 다른 폴더를 쓰려면 OFFICE_MARKET
const MARKET = process.env.OFFICE_MARKET || path.join(__dirname, 'market');
const FROM_MARKET = '.market'; // 설치할 때 넣는 표시. 이 표시가 있는 것만 바꾸고 지운다 (직접 만들어 넣은 폴더를 지우지 않게)
const infoOf = (root, kind, id) => { try { const o = JSON.parse(fs.readFileSync(path.join(root, kind, id, 'item.json'), 'utf8').replace(/^\uFEFF/, '')); return isObj(o) ? o : {}; } catch { return {}; } };
const gotFromMarket = (kind, id) => fs.existsSync(path.join(MINE, kind, id, FROM_MARKET));
const previewOf = (kind, id, file = 'preview.png') => [MARKET, MINE].map((r) => path.join(r, kind, id, file)).find((f) => fs.existsSync(f)); // icon.png: 목록에 보일 도트 아이콘 (테마). 설치 전에는 코드를 돌리지 않고 그림만 보여 준다
let marketAt = 0, pulling = null; // 깃허브에서 마지막으로 확인한 때 (이 서버가 켜진 뒤). 0 이면 아직
function pullMarket() { // 깃허브에서 새로 받기. 화면이 여럿이어도 한 번에 하나. 로그인 창을 띄우지 않는다. 앞으로 감는 것만(ff) 해서 Claude Code 가 받아 둔 것을 망치지 않는다
  return pulling ||= new Promise((done) => {
    const p = spawn('git', ['-C', path.dirname(MARKET), 'pull', '--ff-only', '--quiet'], { windowsHide: true, stdio: 'ignore', timeout: 20000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' } });
    p.on('error', () => done(false)); p.on('close', (code) => { if (code === 0) marketAt = Date.now(); done(code === 0); });
  }).finally(() => { pulling = null; });
}
const SKILL_ID = 'office-item@office-market', claudeJson = (...f) => { try { return JSON.parse(fs.readFileSync(path.join(os.homedir(), '.claude', ...f), 'utf8')); } catch { return {}; } };
function skillState() { // on: 쓸 수 있음 · off: 깔렸는데 꺼 둠 · none: 안 깔림 · market: office-market 마켓플레이스부터 등록해야 함
  if ([].concat(claudeJson('plugins', 'installed_plugins.json').plugins?.[SKILL_ID] || []).some((p) => p.scope === 'user')) return claudeJson('settings.json').enabledPlugins?.[SKILL_ID] === false ? 'off' : 'on';
  return claudeJson('plugins', 'known_marketplaces.json')['office-market'] ? 'none' : 'market';
}
let installing = null;
function installSkill() { // Claude Code 의 명령으로 깐다. 화면이 여럿이어도 한 번에 하나
  const st = skillState(); if (st === 'on' || st === 'market') return Promise.resolve(st === 'on');
  return installing ||= new Promise((done) => {
    const p = spawn(`claude plugin ${st === 'off' ? 'enable' : 'install'} ${SKILL_ID} --scope user`, { shell: true, windowsHide: true, stdio: 'ignore', timeout: 60000 }); // shell: npm 으로 깐 claude 는 claude.cmd 다. 글은 고정이라 밖에서 온 값이 안 섞인다
    p.on('error', () => done(false)); p.on('close', () => done(skillState() === 'on')); // 끝난 번호 대신 정말 깔렸는지 본다
  }).finally(() => { installing = null; });
}
function marketList() { // have: 설치된 버전 (안 깔렸으면 빈 글). version: 마켓의 버전 (마켓에서 내려갔으면 빈 글). taken: 같은 이름이 이미 있어 못 받는 것
  return Object.keys(PACKS).flatMap((kind) => {
    const theirs = packsIn(MARKET, kind), base = packsIn(__dirname, kind), mine = packsIn(MINE, kind), got = mine.filter((id) => gotFromMarket(kind, id));
    return [...new Set([...theirs, ...got])].sort().map((id) => {
      const now = got.includes(id) ? infoOf(MINE, kind, id) : null, it = theirs.includes(id) ? infoOf(MARKET, kind, id) : null, text = (k) => String((it || now)[k] ?? '');
      return { kind, id, name: text('name') || id, icon: text('icon'), desc: text('desc'), author: text('author'), version: it ? String(it.version ?? '?') : '', have: now ? String(now.version ?? '?') : '', preview: !!previewOf(kind, id), dots: !!previewOf(kind, id, 'icon.png'), taken: base.includes(id) || (mine.includes(id) && !now) };
    });
  });
}
function copyDir(from, to) { // fs.cpSync 를 쓰지 않는다: Node 22 는 경로에 한글이 있으면 오류도 없이 프로그램째 죽는다 (사용자 이름이 한글인 PC, 12-23)
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) (e.isDirectory() ? copyDir : fs.copyFileSync)(path.join(from, e.name), path.join(to, e.name));
}
function marketDo({ op, kind, id }) { // 설치(새 버전으로 바꾸기도 같다)와 삭제. 돌려주는 것: HTTP 번호. 고른 값(settings.json)은 남겨서 다시 설치하면 이어진다 (규격서 7-4)
  if (!Object.hasOwn(PACKS, kind) || typeof id !== 'string' || !/^[a-z0-9-]{1,80}$/.test(id) || !['install', 'remove'].includes(op)) return 400;
  const to = path.join(MINE, kind, id), old = gotFromMarket(kind, id);
  if (op === 'remove') { if (!old) return 404; fs.rmSync(to, { recursive: true }); return 200; }
  if (!packsIn(MARKET, kind).includes(id)) return 404;
  if (packsIn(__dirname, kind).includes(id) || (!old && fs.existsSync(to))) return 409;
  const tmp = to + '.tmp'; fs.rmSync(tmp, { recursive: true, force: true }); // 다 베낀 뒤에 이름을 바꾼다: 베끼다 멈춰도 반쪽이 불리지 않는다 (점이 든 이름은 packsIn 이 안 본다)
  copyDir(path.join(MARKET, kind, id), tmp); fs.writeFileSync(path.join(tmp, FROM_MARKET), '');
  if (!old && kind === 'objects') { const all = readSettings(); all.off = { ...(isObj(all.off) ? all.off : {}), [id]: true }; writeSettings(all); } // 설치만 하고 사무실에 놓지는 않는다 (12-23 사용자). 놓는 것은 설정 창 > 아이템에서 켤 때
  if (old) fs.rmSync(to, { recursive: true }); fs.renameSync(tmp, to); return 200;
}
function readSettings() { // 파일이 없으면 빈 설정. 깨졌으면 예외 (덮어써서 지우지 않게)
  let s; try { s = fs.readFileSync(SETTINGS, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return {}; throw e; }
  const o = JSON.parse(s.replace(/^\uFEFF/, '')); // 메모장이 붙이는 BOM
  if (!isObj(o)) throw new Error('settings.json 모양이 다릅니다');
  return o;
}
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
function writeSettings(all) {
  fs.mkdirSync(path.dirname(SETTINGS), { recursive: true });
  fs.writeFileSync(SETTINGS + '.tmp', JSON.stringify(all, null, 2)); fs.renameSync(SETTINGS + '.tmp', SETTINGS); // 쓰다가 꺼져도 반쪽 파일이 안 남게
}
function noteInstalled(all) { // installed, installedFeatures: 오브젝트와 기능 폴더를 설치한 순서. 처음 보는 폴더는 맨 뒤에, 지운 폴더는 뺀다. 처음 자리(01-floor settle)나 처음 연결(01-link)이 겹치면 먼저 설치한 것이 지킨다
  let changed = false;
  for (const [key, kind] of [['installed', 'objects'], ['installedFeatures', 'features']]) {
    const had = Array.isArray(all[key]) ? all[key] : [], here = packs(kind);
    const next = [...had.filter((d) => here.includes(d)), ...here.filter((d) => !had.includes(d))];
    if (here.length && JSON.stringify(next) !== JSON.stringify(all[key])) { all[key] = next; changed = true; } // 폴더를 못 읽었으면 순서를 지우지 않는다
  }
  if (changed) try { writeSettings(all); } catch (e) { console.error('[settings]', e.message); } // 못 적어도 화면은 연다
  return all;
}
const settingsText = () => { try { return encodeURIComponent(JSON.stringify(noteInstalled(readSettings()))); } catch (e) { console.error('[settings]', e.message); return ''; } };
const isPlace = (v) => isObj(v) && Object.keys(v).length === 2 && Number.isInteger(v.x) && v.x >= 0 && v.x <= 320 && Number.isInteger(v.y) && v.y >= 0 && v.y <= 180;
const isCopies = (v) => Array.isArray(v) && v.length <= 10 && new Set(v).size === v.length && v.every((n) => Number.isInteger(n) && n >= 1 && n <= 10); // 여러 개 놓은 것의 번호 목록 (01-many)
function saveSetting({ at, v }) { // at: ['objects', 'vac', '옵션 이름'] 자리에 v 를 넣는다. null 이면 지운다. 잘못된 요청이면 false
  if (!Array.isArray(at) || at.length !== ({ objects: 3, global: 2, off: 2, place: 2, links: 2, features: 3, many: 2, split: 2 }[at[0]]) || !at.every((k) => typeof k === 'string' && /^[a-zA-Z0-9.-]{1,80}$/.test(k))) return false;
  const okV = at[0] === 'place' ? isPlace(v) : at[0] === 'many' ? isCopies(v) : at[0] === 'split' ? typeof v === 'boolean' : at[0] === 'links' ? typeof v === 'string' && /^[a-z0-9-]{0,80}$/.test(v) : typeof v === 'boolean' || (typeof v === 'string' && v.length <= 100); // links: 오브젝트 폴더나 그중 하나(cabinet-2), 빈 글이면 연결 안 함. split: 따로따로인지
  if (v !== null && !okV) return false;
  const all = readSettings(); let o = all;
  for (const k of at.slice(0, -1)) o = Object.hasOwn(o, k) && isObj(o[k]) ? o[k] : (o[k] = {});
  delete o[at.at(-1)]; if (v !== null) o[at.at(-1)] = v; // 지웠다 넣어 맨 뒤로: 자리(place)는 나중에 옮긴 것이 우선이다
  writeSettings(all); return true;
}
function handle(req, res) {
    if (!okHosts.has(req.headers.host)) { res.writeHead(403); return res.end(); } // DNS 리바인딩 차단
    const url = req.url.split('?')[0];
    if (url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      // 사무실 폴더도 심어 준다: 데스크톱 앱이 채용할 때 start-session.ps1 과 data 를 찾는 데 쓴다 (term/term.js → Term.SetOffice)
      // 덧붙이는 기능은 설정 파일이 있을 때만 켠다. 다른 PC 에 처음 설치하면 파일이 없어서 빠진다 (12-02 사용자)
      return res.end(fs.readFileSync(INDEX, 'utf8').replace('__OFFICE_TOKEN__', TOKEN).replace('__OFFICE_VERSION__', version()).replace('__OFFICE_DIR__', encodeURIComponent(__dirname)).replace('__OFFICE_SETTINGS__', settingsText).replace('</body>', () => extrasHtml() + '</body>').replace('<!--THEMES-->', themeTags).replace('<!--FEATURES-->', featureTags).replace('<!--OBJECTS-->', objectTags)); // 덧붙이는 기능 화면 (extras/client.html, 없으면 빈 글)
    }
    if (/^\/themes\/[a-z0-9-]+\/theme\.(js|css)$/.test(url) || /^\/objects\/[a-z0-9-]+\/object\.js$/.test(url) || /^\/features\/[a-z0-9-]+\/(feature\.js|GUIDE\.md)$/.test(url)) { // 테마·오브젝트·기능 (12-22): 폴더 하나 = 하나. 지우면 그것만 빠진다
      const [, kind, id] = url.split('/'), f = path.join(packsIn(__dirname, kind).includes(id) ? __dirname : MINE, url);
      if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': (url.endsWith('.js') ? 'text/javascript' : url.endsWith('.md') ? 'text/plain' : 'text/css') + '; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(f));
    }
    const TERM_FILES = { '/term/xterm.mjs': 'text/javascript', '/term/xterm.css': 'text/css', '/term/term.js': 'text/javascript', '/term/addon-unicode11.mjs': 'text/javascript' };
    if (/^\/office\/\d\d-[a-z]+\.js$/.test(url)) { // 사무실 화면 스크립트 (index.html 을 나눈 것). 이름 모양만 받는다
      const f = path.join(__dirname, url);
      if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' }); // index.html 처럼 새로고침만으로 반영
      return res.end(fs.readFileSync(f));
    }
    if (TERM_FILES[url]) { // 사무실 안 터미널 (데스크톱 앱에서만 쓴다)
      res.writeHead(200, { 'Content-Type': TERM_FILES[url] + '; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(path.join(__dirname, url)));
    }
    if (/^\/chiikawa\/[a-z]+-(stand|flap)\.svg$/.test(url)) { // 가끔 놀러 오는 손님 그림. 배포판엔 폴더가 없어서 404 → 손님이 안 온다
      const f = path.join(__dirname, url);
      if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'max-age=3600' });
      return res.end(fs.readFileSync(f));
    }
    if (url === '/ghosts') { // 비정상 종료돼서 아직 다시 안 열린 세션 ID (앞 8자리). 데스크톱 앱이 켜질 때 다시 연다
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify(openSessions().filter((e) => e.ev === 'SessionEnd' && e.ghost && Date.now() - e.t < 12 * 3600e3).map((e) => e.sid)));
    }
    if (url === '/waiting') { // 승인·질문을 기다리는 세션 (waiting.ps1). 조회만, 대신 승인하는 길은 없다
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      const silent = [...peerWork].filter(([sid, w]) => w.stoppedAt && !waiting.has(sid)).map(([sid, w]) => ({ sid, proj: lastEv.get(sid)?.proj || '', tool: '답 없이 멈춤', desc: w.last || (w.desc ? '받은 일: ' + w.desc : ''), t: w.stoppedAt, kind: 'silent', from: w.from }));
      return res.end(JSON.stringify([...waiting.values(), ...silent].sort((a, b) => a.t - b.t).map((w) => ({ ...w, waitedSec: Math.round((Date.now() - w.t) / 1000) }))));
    }
    if (extras?.handle(req, res, url)) return; // 덧붙이는 기능
    if (url === '/clients') { // 지금 열려 있는 사무실 화면 수
      res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
      return res.end(String(clients.size));
    }
    if (url === '/names') { // 세션 ID 앞 8자리 → Claude Code 세션 이름(my-api 처럼 ListAgents 에 나오는 것). 직원 상태 목록에 같이 보여 준다
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      const all = liveSessions(), by = {}; // by: 띄운 세션 sid8 (hire-here 기록이 있는 것만)
      for (const [sid, b] of hiredMap(all)) by[sid.slice(0, 8)] = b;
      return res.end(JSON.stringify({ n: Object.fromEntries(all.filter((s) => s.name).map((s) => [s.sid8, s.name])), by }));
    }
    if (/^\/market\/(objects|features|themes)\/[a-z0-9-]+\/(preview|icon)\.png$/.test(url)) {
      const [, , kind, id, file] = url.split('/'), f = previewOf(kind, id, file);
      if (!f) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); return res.end(fs.readFileSync(f));
    }
    if (url === '/skill') { // 아이템 만들기 창: office-item 스킬이 깔려 있는지. GET 확인, POST 설치(꺼 두었으면 켜기)
      const say = (code) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify({ state: skillState() })); };
      if (req.method !== 'POST') return say(200);
      if (req.headers['x-office-token'] !== TOKEN) { res.writeHead(403); return res.end(); }
      return installSkill().then((ok) => say(ok ? 200 : 502));
    }
    if (url === '/market') { // 설정 창 > 마켓. GET 목록, POST { op, kind, id } 설치·삭제, POST { op: 'refresh' } 깃허브에서 새로 받기. 모두 { items, at } 를 돌려준다
      const list = (code) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify({ items: marketList(), at: marketAt })); };
      if (req.method !== 'POST') return list(200);
      if (req.headers['x-office-token'] !== TOKEN) { res.writeHead(403); return res.end(); }
      let body = '';
      req.on('data', (d) => { body += d; if (body.length > 4000) req.destroy(); });
      req.on('end', () => {
        let code = 400, q = null; try { q = JSON.parse(body); } catch {}
        if (isObj(q) && q.op === 'refresh') return pullMarket().then((ok) => list(ok ? 200 : 502));
        if (isObj(q)) try { code = marketDo(q); } catch (e) { code = 500; console.error('[market]', e.message); }
        list(code);
      });
      return;
    }
    if (req.method === 'POST' && url === '/settings') { // 설정 창에서 바꾼 값 하나 저장
      if (req.headers['x-office-token'] !== TOKEN) { res.writeHead(403); return res.end(); }
      let body = '';
      req.on('data', (d) => { body += d; if (body.length > 4000) req.destroy(); });
      req.on('end', () => {
        let code = 400, q = null; try { q = JSON.parse(body); } catch {}
        if (isObj(q)) try { if (saveSetting(q)) code = 204; } catch (e) { code = 500; console.error('[settings]', e.message); }
        res.writeHead(code); res.end();
      });
      return;
    }
    if (req.method === 'POST' && url === '/hire-term') { // hire-here.ps1: 앱 안 터미널에 채용. 앱 화면이 답할 때까지(최대 20초) 기다렸다가 결과를 JSON 으로
      const reply = (code, obj) => { if (res.headersSent) return; res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
      if (req.headers['x-office-token'] !== TOKEN) return reply(403, { error: '토큰이 맞지 않습니다' });
      let body = '';
      req.on('data', (d) => { body += d; if (body.length > 20000) req.destroy(); });
      req.on('end', () => {
        let q; try { q = JSON.parse(body); } catch { return reply(400, { error: 'JSON 이 아닙니다' }); }
        const dir = String(q.dir || '');
        if (!(path.isAbsolute(dir) && fs.existsSync(dir) && fs.statSync(dir).isDirectory())) return reply(400, { error: '폴더가 없습니다: ' + dir });
        const app = [...appClients].at(-1);
        if (!app) return reply(503, { error: '데스크톱 앱 화면이 열려 있지 않습니다' });
        noteHire(q.by, dir);
        const id = require('crypto').randomBytes(12).toString('hex');
        const timer = setTimeout(() => { pendingHire.delete(id); reply(504, { error: '앱 화면이 20초 안에 답하지 않았습니다 (앱 화면을 새로고침했는지 확인)' }); }, 20000);
        pendingHire.set(id, { reply, timer });
        send(app, 'hireTerm', { id, dir, cont: !!q.cont, prompt: String(q.prompt || '').slice(0, 8000) });
      });
      return;
    }
    if (req.method === 'POST' && url === '/hire-term-done') { // 앱 화면의 답. 토큰 대신 일회용 id 로 확인한다 (서버가 다시 켜져 화면 토큰이 낡았어도 된다)
      const id = (req.url.split('id=')[1] || '').replace(/[^0-9a-f]/g, ''), p = pendingHire.get(id);
      if (!p) { res.writeHead(404); return res.end(); }
      let body = '';
      req.on('data', (d) => { body += d; if (body.length > 4000) req.destroy(); });
      req.on('end', () => {
        let r = {}; try { r = JSON.parse(body); } catch {}
        clearTimeout(p.timer); pendingHire.delete(id);
        p.reply(r.ok ? 200 : 500, r.ok ? { id: r.id, name: r.name } : { error: '앱이 터미널을 못 열었습니다: ' + (r.error || '알 수 없음') });
        res.writeHead(204); res.end();
      });
      return;
    }
    if (req.method === 'POST' && (url === '/focus' || url === '/hire' || url === '/fire' || url === '/fire-here' || url === '/open')) {
      if (req.headers['x-office-token'] !== TOKEN) { res.writeHead(403); return res.end(); }
      if (url === '/open') { // PowerShell 을 거치지 않고 탐색기를 바로 띄운다 (FolioMD 처럼 빠르게)
        const sid = (req.url.split('sid=')[1] || '').replace(/[^0-9a-f]/gi, '').slice(0, 8);
        const dir = sid.length === 8 ? projectDir(sid) : null;
        if (!dir) { res.writeHead(404); return res.end(); }
        // 따옴표로 감싸서 그대로 넘긴다: explorer 는 쉼표를 구분자로 읽어서 D:\a,b 같은 폴더가 엉뚱하게 열린다 (dir 은 실제 있는 폴더라 " 가 없다)
        spawn(path.join(process.env.SystemRoot || 'C:/Windows', 'explorer.exe'), ['"' + dir + '"'], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true }).on('error', () => {}).unref();
        res.writeHead(204); return res.end();
      }
      // 관리자 권한 예약 작업이 있으면 그걸로(터미널이 관리자 권한이면 필요), 없으면 직접 돌린다. 에이전트가 켠 서버(나눠 준 것)는 늘 직접: 작업이 남아 있어도 옛 폴더를 가리킨다
      const elevated = (task, file) => process.send ? runPs(PWSH, file, []) : spawn(path.join(process.env.SystemRoot || 'C:/Windows', 'System32', 'schtasks.exe'), ['/run', '/tn', task], { cwd: __dirname, stdio: 'ignore', windowsHide: true })
        .on('error', () => runPs(PWSH, file, [])).on('exit', (code) => { if (code) runPs(PWSH, file, []); });
      if (url === '/fire-here') { // fire-here.ps1: 부른 세션이 hire-here 로 띄운 세션만, 쉬고 있을 때만 퇴근시킨다. 실제 끄기는 "퇴근시키기"와 같은 fire.ps1 (Ctrl+C 두 번 → 세션 종료 훅이 돈다)
        const reply = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
        let body = '';
        req.on('data', (d) => { body += d; if (body.length > 4000) req.destroy(); });
        req.on('end', () => {
          let q; try { q = JSON.parse(body); } catch { return reply(400, { error: 'JSON 이 아닙니다' }); }
          const by = String(q.by || '').toLowerCase(), key = String(q.target || '').trim();
          if (!/^[0-9a-f]{8}$/.test(by)) return reply(400, { error: '부른 세션을 알 수 없습니다 (Claude 세션 안에서 실행해야 합니다)' });
          const all = liveSessions();
          const hit = all.filter((s) => s.name === key || (/^[0-9a-f]{8}$/i.test(key) && s.sid8 === key.toLowerCase()));
          if (hit.length !== 1) return reply(404, { error: hit.length ? `"${key}" 와 맞는 세션이 여럿입니다. 세션 ID 앞 8자리로 주세요` : `"${key}" 세션이 없습니다 (이미 끝났거나 이름이 다름)` });
          const s = hit[0];
          if (s.sid8 === by) return reply(422, { error: '자기 자신은 닫지 않습니다', name: s.name });
          // 띄운 세션 ID 가 달라도 그 세션의 claude 프로세스가 지금 부른 세션과 같으면 같은 창: /clear 로 세션 ID 만 바뀐 경우 (12-07, 999-claude2 요청)
          // ponytail: pid 로 같은 창을 본다. 띄운 claude 가 끝나고 같은 번호를 새 claude 가 받으면 오판할 수 있지만, 띄운 세션은 살아 있어야 하고 pid-*.txt 는 하루 뒤 지워져 드물다
          const hb = hiredMap(all).get(s.sid), me = all.find((x) => x.sid8 === by);
          if (!hb || (hb !== by && !(me && pidOf(hb) === me.pid))) return reply(422, { error: '이 세션이 hire-here 로 띄운 세션이 아닙니다', name: s.name });
          if (!q.force) {
            if (waiting.has(s.sid8)) return reply(423, { error: '승인·질문 대기 중입니다', name: s.name });
            const ev = lastEv.get(s.sid8), busyEv = ev && Date.now() - ev.t < 30 * 60e3 && !['Stop', 'StopFailure', 'SessionStart', 'SessionEnd', 'Notification'].includes(ev.ev);
            if ((s.status && s.status !== 'idle') || (!s.status && busyEv)) return reply(423, { error: '일하는 중입니다', name: s.name });
          }
          fs.writeFileSync(path.join(DIR, 'fire.txt'), s.sid8 + '\n' + s.pid + '\n20'); // 셋째 줄: 세션 종료 훅(harvest 등)이 끝나게 20초까지 기다린다
          elevated('Claude Office 퇴근', 'fire.ps1');
          reply(200, { sid: s.sid8, name: s.name, pid: s.pid });
        });
        return;
      }
      if (url !== '/hire') { // 직원 팝업의 "터미널 탭으로 가기"·"퇴근시키기": 훅이 적어 둔 그 세션의 프로세스 번호를 쓴다
        const sid = (req.url.split('sid=')[1] || '').replace(/[^0-9a-f-]/gi, '').slice(0, 8);
        const pid = pidOf(sid) || ''; // 훅이 번호를 못 찾았으면 Claude Code 세션 파일로 대신 찾는다
        if (!/^[1-9]\d*$/.test(pid)) { res.writeHead(404); return res.end(); } // 훅을 고치기 전에 연 세션은 번호가 없다
        if (url === '/focus') runPs(PS, 'focus-tab.ps1', ['-ClaudePid', pid]);
        else { fs.writeFileSync(path.join(DIR, 'fire.txt'), sid + '\n' + pid + '\n20'); elevated('Claude Office 퇴근', 'fire.ps1'); } // fire.txt 둘째 줄 = 찾아 둔 프로세스 번호 (pid 파일이 아직 "?번호" 일 수 있다)
        res.writeHead(204); return res.end();
      }
      let body = ''; // 채용: 첫 지시(없어도 됨)는 data/hire-prompt.txt 에 잠깐 두고 새 탭이 읽자마자 지운다
      req.on('data', (d) => { body += d; if (body.length > 20000) req.destroy(); });
      req.on('end', () => {
        const f = path.join(DIR, 'hire-prompt.txt');
        // 앞 채용이 아직 지시 파일을 안 읽었으면 덮어쓰지 않는다 (덮으면 앞 탭이 뒤 지시를 읽는다). 2분 넘은 것은 남은 찌꺼기로 본다
        try { if (Date.now() - fs.statSync(f).mtimeMs < 120000) { res.writeHead(409); return res.end(); } } catch {}
        // 첫 줄 = 이어서 열기 여부(C: 그 폴더의 가장 최근 세션을 이어서, N: 새 세션), 둘째 줄 = 폴더, 셋째 줄부터 첫 지시
        // 폴더는 데스크톱 앱이 미리 골라서 보낸다. 비어 있으면 hire.ps1 이 폴더 선택 창을 띄운다(브라우저로 볼 때)
        let dir = ''; try { dir = decodeURIComponent(req.headers['x-office-dir'] || ''); } catch {}
        if (dir && !(path.isAbsolute(dir) && fs.existsSync(dir) && fs.statSync(dir).isDirectory())) { res.writeHead(400); return res.end(); }
        try { fs.writeFileSync(f, (req.headers['x-office-continue'] === '1' ? 'C' : 'N') + '\n' + dir.replace(/[\r\n]/g, '') + '\n' + body.slice(0, 8000)); } catch {}
        if (dir) noteHire(req.headers['x-office-by'], dir);
        elevated('Claude Office 채용', 'hire.ps1');
        res.writeHead(204); res.end();
      });
      return;
    }
    if (url === '/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      poll(); // 기존 접속자에게 먼저 밀어낸 뒤 스냅샷을 떠야 중복/누락이 없다
      send(res, 'init', snapshot()); if (ver) { send(res, 'ver', ver); if (agentState) send(res, 'agent', JSON.parse(agentState)); }
      clients.add(res);
      if (/[?&]app=1\b/.test(req.url)) appClients.add(res); // 데스크톱 앱 화면 (바깥 채용을 받는 곳)
      req.on('close', () => { clients.delete(res); appClients.delete(res); });
      return;
    }
    res.writeHead(404); res.end();
}
