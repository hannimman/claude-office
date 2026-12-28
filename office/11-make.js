// Claude Office 화면 11: 오피스 아이템 만들기 (12-23 사용자). 설정 창에서 누르면 열려 있는 터미널 탭 중 어디에서 만들지 고르고,
// 그 세션에 office-market 의 office-item 스킬을 시키는 글을 넣는다. 규격서 위치와 붙일 기능을 같이 알려 줘서 찾는 일부터 하지 않게 한다
'use strict';
{
const dlg = $('makeDlg'), list = $('mkTabs'), feat = $('mkFeat'), go = $('mkGo'), msg = $('mkMsg');
const SKILL = '~/.claude/plugins/marketplaces/office-market/plugins/office-item/skills/office-item/SKILL.md'; // 플러그인을 안 깔았거나, 깔기 전에 연 세션도 이 글을 읽고 할 수 있다
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const kindOf = () => dlg.querySelector('[name=mkKind]:checked').value;
const HINT = { 오브제: '남은 만큼 짧아지는 양초', 기능: '오늘 할 일을 적는 메모', 테마: '낙엽이 날리는 가을' };
const paintKind = () => { $('mkFeatRow').hidden = kindOf() !== '오브제'; $('mkWant').placeholder = `예: ${HINT[kindOf()]}. 비워 두면 그 세션이 물어봅니다`; };
const call = (f, ...a) => globalThis.mygo.call('Term.' + f, ...a);

function order() { // 세션에 넣을 글 한 줄
  const dir = decodeURIComponent(document.querySelector('meta[name="office-dir"]').content), f = kindOf() === '오브제' && FEATURES.get(feat.value), want = $('mkWant').value.trim(), read = (kindOf() === '테마' ? ['themes'] : ['objects', 'features']).map((d) => `${dir}\\${d}\\README.md`);
  if (f && document.querySelector(`script[src="/features/${f.id}/feature.js"]`)) read.push(`${location.origin}/features/${f.id}/GUIDE.md`);
  const gives = Object.entries(f?.gives || {}).map(([k, what]) => `${k}(${what})`).join(', ');
  return [`office-item 스킬로 오피스 아이템을 만들어 줘. 종류: ${kindOf()}.`, want && `만들 것: ${want}.`, f && `붙일 기능: ${f.name || f.id}(${f.id}), 내주는 값: ${gives || '없음'}.`,
    `설치 폴더: ${dir}. 먼저 읽을 규격: ${read.join(' , ')} . 스킬이 없으면 ${SKILL} 를 읽고 그대로 해 줘.`].filter(Boolean).join(' ').replace(/[\x00-\x1f\x7f-\x9f]+/g, ' '); // 줄바꿈이나 제어 글자가 터미널에서 키로 읽히지 않게
}

const here = (p) => !!p && !p.gone && !p.leaving; // 짝이 된 세션을 모르면 승인 창이 떠 있는지도 몰라서 못 고른다
const state = (p) => (!here(p) ? '세션 확인 중' : p.hand ? '✋ 답을 기다리는 중 (답하면 시작)' : p.busy ? '일하는 중 (이어서 시작)' : '쉬는 중');
let skill = ''; // 서버가 본 스킬 상태 (server.js skillState). 확인 중이면 빈 글, 예전 서버라 모르면 '?'
const ready = () => { go.disabled = !(skill === 'on' || skill === '?') || !list.querySelector('[name=mkTab]:checked'); };
function paintSkill(text, button) { // 맨 위 줄: 스킬이 깔려 있는지 먼저 알려 준다 (12-23 사용자)
  const b = button && el('button', { type: 'button', id: 'mkInstall', textContent: button }); b?.addEventListener('click', install); $('mkSkill').replaceChildren(el('span', { textContent: text }), ...(b ? [b] : [])); ready();
}
const SAYS = { on: ['✅ office-item 스킬이 설치되어 있어요.'], off: ['⚠️ office-item 스킬이 꺼져 있어요.', '켜기'], none: ['⚠️ office-item 스킬이 없어요. 먼저 설치해 주세요.', '설치'], '?': ['스킬이 있는지 확인하지 못했어요.'],
  market: ['⚠️ office-market 마켓플레이스부터 등록해야 해요. 터미널에서: claude plugin marketplace add <이 레포 폴더>'] };
async function checkSkill() {
  skill = ''; paintSkill('스킬을 확인하는 중…'); const s = await fetch('/skill', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null), () => null);
  skill = SAYS[s?.state] ? s.state : '?'; paintSkill(...SAYS[skill]);
}
async function install() {
  const was = skill; skill = ''; paintSkill(was === 'off' ? '켜는 중…' : '설치하는 중… (10초쯤)'); const r = await post('/skill').catch(() => null), s = await r?.json().catch(() => null);
  skill = SAYS[s?.state] ? s.state : was; paintSkill(...SAYS[skill]); if (skill !== 'on') msg.textContent = `못 했어요. 터미널에서 해 보세요: claude plugin ${was === 'off' ? 'enable' : 'install'} office-item@office-market`; else { msg.textContent = ''; list.querySelector('input:enabled')?.focus(); }
}
let turn = 0;
async function paintTabs() {
  const mine = ++turn, note = (t) => list.replaceChildren(el('legend', { textContent: '어느 탭에서 만들까요?' }), el('p', { textContent: t })); go.disabled = true;
  if (!globalThis.mygo) return note('⚠️ 터미널 탭은 Claude Office 앱에서만 고를 수 있어요. 아래 "글 복사" 로 복사해서 쓰는 세션에 붙여 넣으세요.');
  note('탭을 찾는 중…');
  const tabs = await call('List').catch(() => []), who = new Map();
  for (const sid of tabs.length ? [...sessions.keys()] : []) { const id = await call('Find', sid).catch(() => 0); if (id && !(who.has(id) && here(sessions.get(who.get(id))))) who.set(id, sid); } // 한 탭에 옛 세션과 새 세션(/clear)이 같이 잡히면 살아 있는 쪽
  if (mine !== turn) return; // 그사이 다시 열었다
  if (!tabs.length) return note('⚠️ 열린 터미널 탭이 없어요. 사무실 출입문을 눌러 세션을 먼저 열어 주세요.');
  const rows = tabs.sort((a, b) => a.id - b.id).map((t) => {
    const sid = who.get(t.id), p = sessions.get(sid), no = !here(p), r = el('input', { type: 'radio', name: 'mkTab', value: t.id, disabled: no }); r.dataset.sid = sid || '';
    return el('label', { className: no ? 'no' : '' }, r, ` ${t.name}`, el('small', { textContent: state(p) }));
  });
  list.replaceChildren(el('legend', { textContent: '어느 탭에서 만들까요?' }), ...rows);
  if (rows.every((r) => r.firstChild.disabled)) list.append(el('p', { textContent: '⚠️ Claude 가 켜진 탭을 못 찾았어요. 잠시 뒤 다시 열거나 새 세션을 열어 주세요.' }));
}
OFFICE.makeItem = (id = '') => { // id: 미리 골라 둘 기능
  feat.replaceChildren(el('option', { value: '', textContent: '없음' }), ...[...FEATURES.values()].map((f) => el('option', { value: f.id, textContent: `${f.icon || '🔗'} ${f.name || f.id}` })));
  feat.value = id; if (id) dlg.querySelector('[name=mkKind][value=오브제]').checked = true;
  paintKind(); msg.textContent = ''; if (!dlg.open) dlg.showModal(); return Promise.all([checkSkill(), paintTabs()]);
};
dlg.addEventListener('change', (e) => { if (e.target.name === 'mkKind') paintKind(); if (e.target.name === 'mkTab') ready(); });
$('mkCopy').addEventListener('click', () => navigator.clipboard.writeText(order()).then(() => { msg.textContent = '복사했어요. 쓰는 세션에 붙여 넣으세요.'; }, () => { msg.textContent = '복사하지 못했어요.'; }));
// 승인 창이 떠 있을 때 Enter 가 들어가면 승인이 눌린다 (12-23 사용자: 그런 탭도 고를 수 있어야 한다). 그래서 답할 때까지 기다렸다가 넣는다
// ponytail: 예약은 하나, 화면 메모리에만 있다. 새로고침하면 없어진다
let job = null; const wait = $('mkWait'), nap = (ms) => new Promise((r) => setTimeout(r, ms));
const drop = () => { job = null; wait.hidden = true; };
async function calm(j) { // 승인 창이 닫히고 1초 동안 다시 안 뜰 때까지 (연달아 묻는 때가 있다). 취소됐거나 세션이 끝났으면 false
  for (let ok = sessions.get(j.sid)?.hand ? 0 : 4; ; ok++) {
    if (job !== j) return false; const p = sessions.get(j.sid); if (!here(p)) throw 0;
    if (p.hand) { ok = 0; $('mkWaitText').textContent = `🛠️ "${j.name}" 탭에서 답하면 아이템 만들기를 시작합니다`; wait.hidden = false; } else if (ok >= 4) { wait.hidden = true; return true; }
    await nap(250);
  }
}
async function send(j) { // 넣기 직전마다 다시 본다. claude 가 꺼져 있으면 글이 PowerShell 명령으로 돌아 버린다
  if (!await calm(j)) return; if (await call('Find', j.sid) !== j.id || !await call('HasClaude', j.id)) throw 0;
  if (!await calm(j)) return; await call('Write', j.id, `\x1b[200~${j.text}\x1b[201~`); // 붙여넣기로 감싼다. Enter 는 붙여넣기가 끝난 뒤 따로 (같이 보내면 줄바꿈으로 읽힌다)
  await nap(300); if (!await calm(j)) return; await call('Write', j.id, '\r');
}
go.addEventListener('click', async () => {
  const pick = list.querySelector('[name=mkTab]:checked'); if (!pick) return;
  const j = job = { id: +pick.value, sid: pick.dataset.sid, text: order(), name: pick.parentElement.childNodes[1].textContent.trim() }, later = sessions.get(j.sid)?.hand, close = () => { dlg.close(); $('setDlg').close(); globalThis.officeTerm?.openBySid(j.sid); };
  go.disabled = true; if (later) close(); // 그 탭에서 답할 수 있게 먼저 보여 준다
  try { await send(j); if (job === j) { drop(); if (!later) close(); } } catch {
    if (job !== j) return; drop(); await OFFICE.makeItem(FEATURES.has(feat.value) ? feat.value : ''); msg.textContent = '그 탭에 넣지 못했어요. 다시 고르거나 "글 복사" 로 붙여 넣어 주세요.';
  }
});
$('mkWaitNo').addEventListener('click', drop);
$('makeBtn').addEventListener('click', () => OFFICE.makeItem());
}
