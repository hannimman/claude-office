// Claude Code 전역 훅. stdin 훅 JSON에서 필요한 필드만 골라 data/events-YYYY-MM-DD.jsonl 에 한 줄 추가하고 끝낸다.
// 대화 내용, 명령 전문, 파일 내용, 전체 경로는 기록하지 않는다. 예외 하나: 다른 세션 메시지를 받은 세션이 턴을 끝낼 때 마지막 말 앞 80자(last, 12-02 사용자 승인). 어떤 오류가 나도 종료 코드 0.
// 사무실 창은 훅이 띄우지 않는다. 윈도우에 로그인할 때 데스크톱 앱이 자동으로 뜬다(시작 프로그램).
const fs = require('fs');
const path = require('path');

setTimeout(() => process.exit(0), 3000).unref(); // stdin 이 안 닫혀도 Claude Code 를 붙잡지 않음

let buf = '';
process.stdin.setEncoding('utf8'); // 한글이 64KB 조각 경계에서 잘려 깨지지 않게
process.stdin.on('data', (d) => (buf += d));
process.stdin.on('end', () => {
  try {
    const h = JSON.parse(buf);
    const ti = h.tool_input || {};
    const e = { t: Date.now(), ev: h.hook_event_name, sid: String(h.session_id || '').slice(0, 8) };
    // 폴더 이름만. 세션을 연 프로젝트 폴더 기준 (cwd 는 Claude 가 하위 폴더로 cd 하면 바뀌어서 이름표가 달라진다)
    const root = process.env.CLAUDE_PROJECT_DIR || h.cwd;
    if (root) e.proj = path.basename(root);
    if (h.tool_name) e.tool = String(h.tool_name).slice(0, 120); // MCP 도구 이름은 mcp__플러그인__서버__도구 라서 60자를 넘기도 한다
    const file = ti.file_path || ti.notebook_path;
    if (file) e.file = path.basename(String(file)); // 파일명만
    const agent = h.agent_type || ti.subagent_type;
    if (agent) e.agent = String(agent).slice(0, 40);
    if (h.agent_id) e.aid = String(h.agent_id).slice(0, 8);
    if (/^(Agent|Task)$/.test(h.tool_name) && ti.description) e.desc = String(ti.description).slice(0, 20); // 서브에이전트 이름표용 짧은 설명 (작업 지시 본문은 기록 안 함)
    // 명령 실행: Claude 가 붙인 짧은 설명 앞 21자만 (말풍선용. 21자면 화면이 20자 + … 로 자른다). 명령 전문은 기록 안 함
    if (/^(Bash|PowerShell)$/.test(h.tool_name) && ti.description) e.desc = String(ti.description).slice(0, 21);
    // 백그라운드 명령: 띄웠다는 표시와 Claude 가 붙인 짧은 설명만 (명령 전문은 기록 안 함)
    // (Agent 도 run_in_background 를 받지만 그건 서브에이전트라 로봇이 아니다. 명령 실행만)
    if (ti.run_in_background && /^(Bash|PowerShell)$/.test(h.tool_name)) { e.bg = 1; if (ti.description) e.desc = String(ti.description).slice(0, 30); }
    // 응답이 끝날 때 오는 백그라운드 작업 목록: 명령 실행만, ID·상태·설명만 (command 필드는 버림)
    if (Array.isArray(h.background_tasks)) e.bgt = h.background_tasks.filter((b) => b && b.type !== 'subagent')
      .map((b) => ({ id: String(b.id || '').slice(0, 12), st: String(b.status || '').slice(0, 12), d: String(b.description || '').slice(0, 30) }));
    if (h.notification_type) e.ntype = String(h.notification_type).slice(0, 30); // 알림 종류만 (메시지 내용 X)
    // 세션끼리 일 주고받기 (12-02): 보낸 쪽은 받는 세션 이름과 Claude 가 붙인 짧은 요약(30자)만, 받은 쪽은 보낸 세션 이름만. 메시지 본문은 기록 안 함
    if (h.tool_name === 'SendMessage' && ti.to) { e.to = String(ti.to).slice(0, 120); if (ti.summary) e.desc = String(ti.summary).slice(0, 30); }
    if (e.ev === 'UserPromptSubmit' && typeof h.prompt === 'string' && h.prompt.trimStart().startsWith('<cross-session-message')) {
      const head = h.prompt.slice(0, 600), m = head.match(/from-name="([^"]{1,60})"/) || head.match(/from="([^"]{1,120})"/);
      if (m) e.from = m[1];
    }

    const dir = path.join(__dirname, 'data');
    fs.mkdirSync(dir, { recursive: true });
    const d = new Date(), p2 = (n) => String(n).padStart(2, '0');
    const day = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; // 로컬 날짜 YYYY-MM-DD (toLocaleDateString 은 ICU 초기화에 15ms 걸려서 직접 만든다)
    const log = path.join(dir, `events-${day}.jsonl`);
    // 답 없이 멈춘 세션 (12-02, 사용자 승인): 다른 세션에게서 메시지를 받은 적 있는 세션만, 턴을 끝낼 때 마지막 말 앞 80자를 남긴다 (무엇을 묻고 멈췄는지 보이게)
    if (e.ev === 'Stop' && !e.aid && e.sid && gotPeerMsg(log, e.sid)) { const last = lastSaid(h); if (last) e.last = last; }
    // 파일을 고치려는 순간에만: 다른 세션이 내가 마지막으로 본 뒤에 같은 파일을 고쳤으면 Claude 에게 알린다 (평소엔 아무 말 없음)
    if (e.ev === 'PreToolUse' && e.file && EDITS.test(e.tool)) {
      const msg = clash(log, e);
      if (msg) fs.writeSync(1, JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: msg } }));
    }
    fs.appendFileSync(log, JSON.stringify(e) + '\n');
    // 사무실에서 "터미널 탭으로 가기"를 쓰려면 이 세션의 claude 프로세스 번호가 필요하다.
    // 훅에서 찾으면 PowerShell 때문에 Claude Code 가 1초 넘게 멈추고, 떼어 낸 프로세스는 훅이 끝날 때 같이 죽는다.
    // 그래서 부모 프로세스 번호만 "?번호" 로 적고 끝낸다. 늘 켜져 있는 server.js 가 실제 claude 번호로 바꿔 적는다(resolvePids)
    const pidFile = path.join(dir, `pid-${e.sid}.txt`);
    if (e.sid && (e.ev === 'SessionStart' || !fs.existsSync(pidFile))) fs.writeFileSync(pidFile, '?' + process.ppid); // SessionStart 면 다시 찾는다 (claude -c 로 다시 열면 번호가 바뀐다)
  } catch {}
  process.exit(0);
});

function gotPeerMsg(log, sid) { // 오늘 기록 뒤쪽 256KB 에 이 세션이 다른 세션 메시지를 받은 줄이 있나
  try { const b = fs.readFileSync(log); return new RegExp(`"ev":"UserPromptSubmit","sid":"${sid}"[^\\n]*"from":`).test(b.subarray(Math.max(0, b.length - 262144)).toString('utf8')); } catch { return false; }
}
function lastSaid(h) { // 마지막 말: 훅 입력에 있으면 그것, 없으면 대화 기록 파일 뒤쪽에서 마지막 assistant 글. 한 줄 80자
  let s = typeof h.last_assistant_message === 'string' ? h.last_assistant_message : '';
  if (!s && h.transcript_path) try {
    const b = fs.readFileSync(h.transcript_path), lines = b.subarray(Math.max(0, b.length - 262144)).toString('utf8').split('\n');
    for (let i = lines.length - 1; i >= 0 && !s; i--) {
      if (!lines[i].includes('"assistant"')) continue;
      let o; try { o = JSON.parse(lines[i]); } catch { continue; }
      const c = o.message?.role === 'assistant' && o.message.content;
      if (Array.isArray(c)) s = c.filter((x) => x.type === 'text').map((x) => x.text).join(' ');
    }
  } catch {}
  s = s.replace(/\s+/g, ' ').trim();
  return s.length > 80 ? s.slice(0, 80) + '…' : s;
}
// 같은 폴더·같은 파일명을 다른 세션이 최근 30분 안에, 내가 마지막으로 읽거나 고친 뒤에 고쳤는지 본다.
// 기록에는 파일명만 있으므로 하위 폴더의 같은 이름 파일과 헷갈릴 수 있다(알림만 하고 막지는 않음).
const EDITS = /^(Edit|Write|MultiEdit|NotebookEdit)$/;
function clash(log, e) {
  let text = '';
  try { const b = fs.readFileSync(log); text = b.subarray(Math.max(0, b.length - 262144)).toString('utf8'); } catch { return ''; } // 뒤쪽 256KB 면 30분치로 충분
  let mine = 0, theirs = null;
  for (const line of text.split('\n')) {
    if (!line.includes(`"file":${JSON.stringify(e.file)}`)) continue;
    let o; try { o = JSON.parse(line); } catch { continue; }
    if (o.proj !== e.proj || o.ev !== 'PreToolUse') continue;
    if (o.sid === e.sid) mine = o.t; else if (EDITS.test(o.tool)) theirs = o;
  }
  if (!theirs || theirs.t < mine || e.t - theirs.t > 30 * 60000) return '';
  const min = Math.max(1, Math.round((e.t - theirs.t) / 60000));
  return `[Claude Office] 다른 Claude Code 세션(${theirs.sid})이 ${min}분 전에 ${e.file} 파일을 고쳤습니다. 이 세션이 그 파일을 마지막으로 읽은 뒤의 변경입니다. 고치기 전에 파일을 다시 읽고, 그 세션의 변경을 되돌리지 않게 주의하세요.`;
}
