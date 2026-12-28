// GitHub Pages 데모 전용 (tools/build-pages.js 가 index.html 에 넣는다. 원래 코드는 고치지 않는다)
// 가짜 터미널 두 개가 사람 요청 + AI 답변 대본을 랜덤으로 골라 재생하고, 터미널에 도구가 찍히는 순간 같은 이벤트를 사무실에 보내 직원이 움직이게 한다
// office/00-demo.js 보다 먼저 읽혀 globalThis.mygo 를 차지하고(그쪽은 mygo 가 있으면 건너뛴다), 08-main.js 의 demo() 를 바꾼다
'use strict';
(() => {
  const c = (n, s) => `\x1b[${n}m${s}\x1b[0m`, dot = (n) => c(n, '●'), NL = '\r\n', R = (s) => c(31, s), G = (s) => c(32, s);
  const head = (dir) => [c(90, `PS C:\\work\\${dir}>`) + ' claude', '', c('38;5;173', '✻') + c(1, ' Claude Code') + c(90, '  (데모 화면)'), ''].join(NL) + NL;
  // 대본 한 쌍 = 사람 요청(ask) + AI 가 한 일(steps) + AI 답변(end)
  // step: [도구, 터미널에 찍을 인자, 결과 한 줄, 사무실에 보낼 파일 이름]. 'ASK' 는 승인 기다리기(손 들기), 'AGENT' 는 하위 에이전트
  const POOL = [
    { ask: '장바구니 합계가 틀려. 고쳐 줘', steps: [['Read', 'cart.ts', '84줄 읽음', 'cart.ts'], ['Grep', '"total"', '3곳 찾음'], ['Edit', 'cart.ts', R('- total += item.price') + '  ' + G('+ total += item.price * item.qty'), 'cart.ts'], ['Bash', 'npm test', G('12개 통과')]], end: ['수량을 곱하지 않던 것을 고쳤습니다.', '시험 12개가 모두 통과합니다.'] },
    { ask: '주문 API 에 페이지 나누기 넣어 줘', steps: [['Read', 'routes/orders.ts', '120줄 읽음', 'orders.ts'], ['Edit', 'routes/orders.ts', G('+ const { page = 1, size = 20 } = req.query'), 'orders.ts'], ['Write', 'tests/orders.test.ts', '새 파일 42줄', 'orders.test.ts'], ['Bash', 'npm test', G('15개 통과')]], end: ['?page=2&size=20 처럼 나눠 받을 수 있게 했습니다.', '시험도 3개 더했어요.'] },
    { ask: '배포 전에 보안 점검 한번 해 줘', steps: [['AGENT', 'Explore', '입력 검사 없는 곳 2곳'], ['Read', 'middleware/auth.ts', '58줄 읽음', 'auth.ts'], ['ASK', 'npm audit fix', '승인 기다리는 중…'], ['Bash', 'npm audit fix', G('취약점 0개')]], end: ['로그인 검사가 빠진 경로 2곳을 막았고', '오래된 패키지 3개를 올렸습니다.'] },
    { ask: '느린 상품 검색 원인 찾아 줘', steps: [['Grep', '"findProducts"', '5곳 찾음'], ['Read', 'db/products.sql', '31줄 읽음', 'products.sql'], ['WebSearch', 'postgres ILIKE index', '결과 8개'], ['Edit', 'db/products.sql', G('+ CREATE INDEX ... USING gin (name gin_trgm_ops)'), 'products.sql'], ['Bash', 'npm run bench', G('820ms → 35ms')]], end: ['이름 검색에 인덱스가 없어서 전체를 훑고 있었어요.', '인덱스를 더해 23배 빨라졌습니다.'] },
    { ask: '오피스 오브제로 모래시계 만들어 줘', steps: [['Skill', 'office-item', '규격서 읽는 중'], ['Read', 'objects/README.md', '530줄 읽음', 'README.md'], ['Write', 'hourglass/object.js', '새 파일 96줄', 'object.js'], ['Bash', 'node check.js hourglass', G('규격 맞음')]], end: ['사용량이 줄면 모래가 내려가는 모래시계입니다.', '시험 화면을 브라우저로 열어 두었어요.'] },
    { ask: '글 목록에 태그 필터 달아 줘', steps: [['Read', 'src/PostList.tsx', '77줄 읽음', 'PostList.tsx'], ['TodoWrite', '할 일 3개', '태그 모으기 · 버튼 · 주소 반영'], ['Edit', 'src/PostList.tsx', G('+ const [tag, setTag] = useState(null)'), 'PostList.tsx'], ['Edit', 'src/app.css', G('+ .tag.on { background: var(--accent) }'), 'app.css'], ['Bash', 'npm run build', G('빌드 성공')]], end: ['태그를 누르면 그 글만 보이고', '주소에도 ?tag= 로 남습니다.'] },
    { ask: 'README 를 영어로도 써 줘', steps: [['Read', 'README.md', '64줄 읽음', 'README.md'], ['Write', 'README.en.md', '새 파일 66줄', 'README.en.md'], ['Edit', 'README.md', G('+ [English](README.en.md)'), 'README.md']], end: ['README.en.md 를 만들고', '한글 README 맨 위에 링크를 걸었습니다.'] },
    { ask: '빌드가 갑자기 깨졌어', steps: [['Bash', 'npm run build', R('Error: Cannot find module "./theme"')], ['Grep', '"./theme"', '2곳 찾음'], ['Read', 'src/main.tsx', '40줄 읽음', 'main.tsx'], ['Edit', 'src/main.tsx', R("- import './theme'") + '  ' + G("+ import './themes/index'"), 'main.tsx'], ['Bash', 'npm run build', G('빌드 성공')]], end: ['어제 폴더 이름을 바꾸면서 경로 하나가 남아 있었어요.', '고쳤고 빌드가 다시 됩니다.'] },
    { ask: '다크 모드 넣어 줘', steps: [['Grep', '"#fff"', '색 고정 14곳'], ['Edit', 'src/app.css', G('+ @media (prefers-color-scheme: dark) { ... }'), 'app.css'], ['Read', 'src/Header.tsx', '52줄 읽음', 'Header.tsx'], ['Edit', 'src/Header.tsx', G('+ <ThemeToggle />'), 'Header.tsx']], end: ['색을 변수로 모으고 어두운 색 묶음을 더했어요.', '오른쪽 위 단추로 바꿀 수 있습니다.'] },
    { ask: '이 함수 너무 길어. 나눠 줘', steps: [['Read', 'src/report.ts', '310줄 읽음', 'report.ts'], ['TodoWrite', '할 일 4개', '읽기 · 계산 · 표 만들기 · 저장'], ['Edit', 'src/report.ts', G('+ function sumByMonth(rows) { ... }'), 'report.ts'], ['Bash', 'npm test', R('1개 실패')], ['Edit', 'src/report.ts', G('+ if (!rows.length) return []'), 'report.ts'], ['Bash', 'npm test', G('28개 통과')]], end: ['한 함수를 넷으로 나눴습니다.', '빈 목록일 때 터지던 것도 같이 고쳤어요.'] },
    { ask: '회원가입 폼 검증 붙여 줘', steps: [['Read', 'src/SignUp.tsx', '96줄 읽음', 'SignUp.tsx'], ['WebSearch', 'email input validation pattern', '결과 6개'], ['Edit', 'src/SignUp.tsx', G('+ if (pw.length < 8) return setErr("8자 이상")'), 'SignUp.tsx'], ['Write', 'src/SignUp.test.tsx', '새 파일 38줄', 'SignUp.test.tsx'], ['Bash', 'npm test', G('9개 통과')]], end: ['이메일 모양과 비밀번호 길이를 검사합니다.', '틀리면 칸 아래에 바로 알려 줘요.'] },
    { ask: '오늘 바꾼 거 커밋하고 올려 줘', steps: [['Bash', 'git status', '파일 4개 바뀜'], ['Bash', 'git diff --stat', '+86 −23'], ['ASK', 'git push', '승인 기다리는 중…'], ['Bash', 'git push', G('main → main')]], end: ['"feat: 태그 필터" 로 커밋해서 올렸습니다.', 'CI 도 초록불이에요.'] },
  ];
  const TABS = [{ id: 1, name: 'shop-api', sid: 'demo0001' }, { id: 2, name: 'blog', sid: 'demo0002' }].map((t) => ({ ...t, cols: 80, rows: 30, text: head(t.name), last: -1 }));
  const hear = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = (t, s) => { t.text += s; if (t.text.length > 60000) t.text = head(t.name) + t.text.slice(-40000); (hear['term:out'] || []).forEach((f) => f({ id: t.id, data: s })); };
  const line = (t, s = '') => out(t, s + NL);
  const pick = (t) => { // 랜덤으로 고르되, 이 탭이 방금 한 것과 다른 탭이 하고 있는 것은 피한다
    const busy = TABS.map((x) => x.last), free = POOL.map((_, i) => i).filter((i) => !busy.includes(i));
    t.last = free[Math.floor(Math.random() * free.length)]; return POOL[t.last];
  };
  const calls = { List: () => TABS.map(({ id, name, cols, rows }) => ({ id, name, cols, rows })), Replay: (id) => TABS.find((t) => t.id === id)?.text || '', Find: (sid) => TABS.find((t) => t.sid === sid)?.id || 0, HasClaude: () => true, FirstLoad: () => false, SetOffice: () => {}, Resize: () => {}, Write: () => {} };
  if (!globalThis.mygo && new URLSearchParams(location.search).has('demo')) globalThis.mygo = {
    on(name, f) { (hear[name] ||= []).push(f); },
    call: async (name, ...a) => { const f = calls[name.replace('Term.', '')]; if (!f) throw new Error('데모에서는 할 수 없어요'); return f(...a); },
  };

  async function play(t, ev) { // 대본 하나: 요청을 한 글자씩 치고, 도구마다 터미널과 사무실에 같이 알린다
    const p = pick(t), send = (o) => ev({ sid: t.sid, proj: t.name, ...o });
    out(t, c(90, '> '));
    for (const ch of p.ask) { out(t, ch); await wait(45 + Math.random() * 60); }
    line(t); line(t); send({ ev: 'UserPromptSubmit' }); await wait(1200);
    for (const [tool, arg, res, file] of p.steps) {
      if (tool === 'ASK') { line(t, dot(33) + c(1, ' Bash') + `(${arg})`); line(t, c(33, '  ⎿  ' + res)); send({ ev: 'PermissionRequest', tool: 'Bash' }); await wait(5000); continue; }
      if (tool === 'AGENT') {
        line(t, dot(32) + c(1, ' Agent') + `(${arg})`); send({ ev: 'PreToolUse', tool: 'Agent', agent: arg }); send({ ev: 'SubagentStart', agent: arg });
        await wait(6000); line(t, c(90, '  ⎿  ') + res); send({ ev: 'SubagentStop', agent: arg }); await wait(1500); continue;
      }
      line(t, dot(32) + c(1, ' ' + tool) + `(${arg})`); send({ ev: 'PreToolUse', tool, file });
      await wait(2600 + Math.random() * 1800);
      line(t, c(90, '  ⎿  ') + res); await wait(900);
    }
    line(t); p.end.forEach((s, i) => line(t, (i ? '  ' : dot(37) + ' ') + s)); line(t); send({ ev: 'Stop' });
  }

  window.OFFICE_DEMO_LIVE = {
    hook() { // 08-main.js 를 읽은 직후에 부른다: 무작위 이벤트 데모 대신 대본 재생
      if (typeof demo !== 'function' || !globalThis.mygo?.on) return;
      window.demo = function () {
        $('conn').textContent = '데모 모드'; $('conn').className = 'live';
        onInit({ stats: { count: 0, sessions: [], tools: {}, hours: {}, evs: {}, bySid: {} }, events: [] });
        const ev = (o) => onEvent({ t: Date.now(), ...o }), reset = Date.now() / 1000 + 7600;
        status = { demo0001: { t: 1, sid: 'demo0001', ctx: 40, model: 'Demo', cost: 1.2, five: { pct: 35, reset }, week: { pct: 20, reset: reset + 300000 } }, demo0002: { t: 0, sid: 'demo0002', ctx: 75 } };
        setInterval(() => { for (const s of Object.values(status)) s.ctx = s.ctx >= 98 ? 30 : s.ctx + 2; status.demo0001.five.pct = Math.min(100, status.demo0001.five.pct + 1); }, 4000);
        TABS.forEach((t, k) => setTimeout(async () => { ev({ ev: 'SessionStart', sid: t.sid, proj: t.name }); await wait(2500); for (;;) { await play(t, ev); await wait(6000 + Math.random() * 6000); } }, 300 + k * 7000));
      };
    },
  };
})();
