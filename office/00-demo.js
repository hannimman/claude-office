// ?demo 로 열었을 때만: 데스크톱 앱이 없어도 터미널 칸을 볼 수 있게 가짜 터미널 두 개를 붙인다. 진짜 명령은 돌지 않는다
// 앱(MyGo)이 화면에 넣어 주는 globalThis.mygo 와 모양이 같다. term/term.js 보다 먼저 읽혀야 한다
'use strict';
if (!globalThis.mygo && new URLSearchParams(location.search).has('demo')) {
  const c = (n, s) => `\x1b[${n}m${s}\x1b[0m`, dot = (n) => c(n, '●'), say = (...l) => l.join('\r\n') + '\r\n';
  const tabs = [
    { id: 1, name: 'shop-api', cols: 80, rows: 30, sid: 'demo0001', text: say(c(90, 'PS C:\\work\\shop-api>') + ' claude', '', c('38;5;173', '✻') + c(1, ' Claude Code') + c(90, '  (데모 화면)'), '',
      c(90, '> ') + '장바구니 합계가 틀려. 고쳐 줘', '', dot(32) + c(1, ' Read') + '(cart.ts)', c(90, '  ⎿  84줄 읽음'), dot(32) + c(1, ' Edit') + '(cart.ts)', c(31, '     - total += item.price'), c(32, '     + total += item.price * item.qty'), '',
      dot(32) + c(1, ' Bash') + '(npm test)', c(90, '  ⎿  ') + c(32, '12개 통과'), '', dot(37) + ' 수량을 곱하지 않던 것을 고쳤습니다.', '  시험 12개가 모두 통과합니다.', '', c(90, '> ')) },
    { id: 2, name: 'blog', cols: 80, rows: 30, sid: 'demo0002', text: say(c(90, 'PS C:\\work\\blog>') + ' claude', '', c('38;5;173', '✻') + c(1, ' Claude Code') + c(90, '  (데모 화면)'), '',
      c(90, '> ') + '오피스 오브제로 모래시계 만들어 줘', '', dot(32) + c(1, ' Skill') + '(office-item)', dot(32) + c(1, ' Read') + '(objects/README.md)', dot(32) + c(1, ' Write') + '(hourglass/object.js)', '',
      dot(37) + ' 사용량이 줄면 모래가 내려가는 모래시계입니다.', '  시험 화면을 브라우저로 열어 두었어요.', '', c(90, '> ')) },
  ];
  const calls = { List: () => tabs.map(({ id, name, cols, rows }) => ({ id, name, cols, rows })), Replay: (id) => tabs.find((t) => t.id === id)?.text || '', Find: (sid) => tabs.find((t) => t.sid === sid)?.id || 0, HasClaude: () => true, FirstLoad: () => false, SetOffice: () => {}, Resize: () => {}, Write: () => {} };
  globalThis.mygo = { on() {}, call: async (name, ...a) => { const f = calls[name.replace('Term.', '')]; if (!f) throw new Error('데모에서는 할 수 없어요'); return f(...a); } };
}
