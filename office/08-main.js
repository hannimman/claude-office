// Claude Office 화면 8/8: 서버 연결 (SSE)
// 일반 스크립트(모듈 아님)라 전역을 함께 쓴다. index.html 에 적힌 순서대로 실행되니 순서를 바꾸지 말 것

// ───────── 첫 화면 ─────────
// 직원(init), 터미널 탭, 다시 열 마켓 창(BOOT, 09)이 준비되면 보여 준다. 늦으면 index.html 의 1초 시계가 먼저 보여 준다
const nextFrame = () => new Promise(requestAnimationFrame);
async function unveil() {
  const root = document.documentElement, booting = () => root.classList.contains('boot');
  if (!booting()) return; // 서버가 다시 이어진 것
  const terms = globalThis.mygo ? (await globalThis.mygo.call('Term.List').catch(() => null))?.length || 0 : 0;
  while (booting() && (globalThis.mygo && !document.body.classList.contains('term-on') || document.querySelectorAll('#termTabs button').length < terms)) await nextFrame();
  await Promise.allSettled(BOOT); await nextFrame(); await nextFrame(); // 사무실과 터미널이 한 번 그려진 뒤
  showPage();
}

// ───────── 새 버전이면 저절로 새로고침 ─────────
// 12-23 사용자: 새로고침도 알아서. 하던 것을 끊지 않게, 10초 동안 아무것도 안 누르고 열린 창이 없을 때만 한다. 그동안 맨 위 "실시간" 자리에 "업데이트 중…" (12-23 사용자)
const FRESH = { mine: '', stale: false, swap: false, on: false, touched: 0, quiet: 10e3, name: document.querySelector('meta[name="office-version"]').content, agent: null }; // swap: 에이전트가 새 버전으로 바꾸려고 서버를 끄는 중. on: 서버에 이어져 있나
function paintConn() { paintVer(); const up = FRESH.stale || FRESH.swap; $('conn').textContent = up ? '업데이트 중…' : FRESH.on ? '실시간' : '서버 재연결 중…'; $('conn').className = FRESH.on && !up ? 'live' : ''; }
for (const t of ['keydown', 'compositionupdate', 'pointerdown', 'wheel']) addEventListener(t, () => { FRESH.touched = Date.now(); }, { capture: true, passive: true });
function paintVer() { // 맨 아래 오른쪽: 버전과 업데이트가 있는지
  const a = FRESH.agent, b = $('verBar'); b.hidden = !FRESH.name; // 개발하는 원본에는 버전이 없다
  b.textContent = [`v${FRESH.name}`, FRESH.stale || FRESH.swap ? '새 버전 있음' : !a ? '' : a.failed ? '새 버전 적용 실패' : a.ok ? '최신' : '업데이트 확인 못 함'].filter(Boolean).join(' · ');
}
function onVersion(v) { FRESH.swap = false; if (!FRESH.mine) FRESH.mine = v; else if (v !== FRESH.mine) FRESH.stale = true; paintConn(); }
const canFresh = () => Date.now() - FRESH.touched >= FRESH.quiet && !document.querySelector('dialog[open], :popover-open, .placing') && $('mkWait').hidden; // placing: 배치 바꾸는 중. mkWait: 아이템 만들기 예약
setInterval(() => { if (FRESH.stale && canFresh()) reloadPage(); }, 2000);

// ───────── 연결 ─────────
function connect() {
  const es = new EventSource(NATIVE ? '/events?app=1' : '/events'); // 앱 화면이라고 알려야 바깥 채용(hire-here.ps1)이 이 화면으로 온다
  es.addEventListener('init', (m) => { onInit(JSON.parse(m.data)); unveil(); });
  es.addEventListener('hireTerm', async (m) => { // 다른 Claude 세션이 hire-here.ps1 로 부른 채용: 앱 안 터미널에 열고 결과를 서버로 돌려준다
    const q = JSON.parse(m.data); let r;
    try { const info = await globalThis.officeTerm.hire(q.dir, q.cont, q.prompt, true); r = { ok: true, id: info.id, name: info.name }; }
    catch (e) { r = { ok: false, error: String(e?.message || e) }; }
    fetch('/hire-term-done?id=' + q.id, { method: 'POST', body: JSON.stringify(r) }).catch(() => {});
  });
  es.addEventListener('ver', (m) => onVersion(JSON.parse(m.data)));
  es.addEventListener('agent', (m) => { FRESH.agent = JSON.parse(m.data); paintVer(); }); // { ok 깃허브에 닿았나, failed 새 버전이 안 켜져 되돌렸나 }
  es.addEventListener('swap', () => { FRESH.swap = true; paintConn(); });
  es.addEventListener('ev', (m) => onEvent(JSON.parse(m.data)));
  es.addEventListener('day', (m) => { const { week: w, ...st } = JSON.parse(m.data); stats = { evs: {}, bySid: {}, ...st }; if (w) { week = w; restar(); } renderStats(); }); // 자정: 통계와 이 주의 사원(지난 7일)을 새로
  es.addEventListener('status', (m) => { status = JSON.parse(m.data); syncFromStatus(false); renderStats(); });
  es.onopen = () => { FRESH.on = true; paintConn(); };
  es.onerror = () => { FRESH.on = false; paintConn(); };
}
function demo() { // ?demo : 서버 없이 가짜 이벤트로 구경
  $('conn').textContent = '데모 모드'; $('conn').className = 'live';
  onInit({ stats: { count: 0, sessions: [], tools: {}, hours: {}, evs: {}, bySid: {} }, events: [] });
  const ss = [['demo0001', 'shop-api'], ['demo0002', 'blog']];
  const mk = (o) => ({ t: Date.now(), ...o });
  ss.forEach(([sid, proj], k) => setTimeout(() => onEvent(mk({ ev: 'SessionStart', sid, proj })), 300 + k * 2500));
  const picks = [['UserPromptSubmit'], ['PreToolUse', 'Read', 'index.ts'], ['PreToolUse', 'Grep'], ['PreToolUse', 'Edit', 'app.css'], ['PreToolUse', 'Write', 'README.md'],
    ['PreToolUse', 'Bash'], ['PreToolUse', 'WebSearch'], ['PreToolUse', 'TodoWrite'], ['PreToolUse', 'Agent', null, 'Explore'], ['SubagentStart', null, null, 'Explore'],
    ['SubagentStop', null, null, 'Explore'], ['PostToolUseFailure', 'Bash'], ['PreCompact'], ['PermissionRequest', 'Bash'], ['Stop'], ['Stop']];
  const reset = Date.now() / 1000 + 7600;
  status = { demo0001: { t: 1, sid: 'demo0001', ctx: 40, model: 'Demo', cost: 1.2, five: { pct: 35, reset }, week: { pct: 20, reset: reset + 300000 } }, demo0002: { t: 0, sid: 'demo0002', ctx: 75 } };
  setTimeout(() => setInterval(() => {
    for (const s of Object.values(status)) s.ctx = s.ctx >= 98 ? 30 : s.ctx + 3; // 차오르다가 압축되는 흉내
    status.demo0001.five.pct = Math.min(100, status.demo0001.five.pct + 2); status.demo0001.week.pct = Math.min(100, status.demo0001.week.pct + 1);
    const [sid, proj] = Math.random() < .6 ? ss[0] : ss[1];
    const [ev, tool, file, agent] = rnd(picks);
    onEvent(mk({ ev, sid, proj, tool, file, agent }));
  }, 1800), 5000);
}
addEventListener('DOMContentLoaded', () => (new URLSearchParams(location.search).has('demo') ? demo() : connect())); // 책상(objects/desk)이 다 놓인 뒤에 직원을 받는다. 먼저 받으면 새로고침할 때마다 서 있다가 앉으러 간다

// 60fps 상한 (144Hz 모니터에서도 60을 넘지 않는다). 30fps 는 사용자가 "너무 끊긴다"고 해서 되돌림
let lastFrame = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (ts - lastFrame < 15) return;
  lastFrame = ts;
  const dt = Math.min(.05, (ts - now) / 1000); now = ts; update(dt); draw();
}
requestAnimationFrame(frame);
