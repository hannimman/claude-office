// Claude Office 화면 10: 배치 모드 (사무실 오른쪽 아래 화살표 단추). 규격서 objects/README.md 4-8 ~ 4-10
// 단추를 누르면 "저장" 으로 바뀌고, 옮긴 것은 화면에만 있다가 저장을 누를 때 한꺼번에 적는다. Esc 는 전부 취소 (12-22 사용자: 안내 줄 없이 단추 하나로). 놓을 수 있는지는 whyNot(01-floor)
'use strict';
const HELD = { o: null, at: null, why: '', dx: 0, dy: 0 }; // 옮기는 중인 것. 놓기 전에는 진짜 자리(o.at)를 바꾸지 않는다
function drawPlacing() {
  const frame = (b, c) => { R(b.x - 1, b.y - 1, b.w + 2, 1, c); R(b.x - 1, b.y + b.h, b.w + 2, 1, c); R(b.x - 1, b.y, 1, b.h, c); R(b.x + b.w, b.y, 1, b.h, c); };
  for (const o of placed()) if (o !== HELD.o) frame(boxOf(o), '#ffffff');
  if (!HELD.o) return;
  const { o, at, why } = HELD, b = boxOf(o, at), c = why ? '#ff4d4d' : '#3ddc84', real = o.at;
  g.globalAlpha = .45; R(b.x, b.y, b.w, b.h, c); g.globalAlpha = 1; frame(b, c);
  const body = o.one ? OFFICE.all().filter((q) => q.one === o.one).sort((p, q) => (OFFICE.call(p, 'y') ?? 0) - (OFFICE.call(q, 'y') ?? 0)) : [o]; // 한 몸이면 같이 (의자와 상판)
  o.at = at; try { for (const q of body) { OFFICE.call(q, 'drawWall'); OFFICE.call(q, 'draw'); } } finally { o.at = real; } // 옮길 자리에 미리 그려 본다
  if (why) { // 못 놓는 까닭을 물건 위에
    g.font = `700 ${13 * TS}px ${FONT}`; const w = g.measureText(why).width / S + 6, x = Math.min(W - w / 2 - 1, Math.max(w / 2 + 1, b.x + b.w / 2)), y = Math.max(8, b.y - 8);
    g.fillStyle = '#c8323c'; g.fillRect((x - w / 2) * S, (y - 5) * S, w * S, 10 * S); T(why, x, y, '#fff', 13 * TS);
  }
}
{
const stage = cv.parentElement, btn = $('placeBtn'), msg = $('placeMsg'), list = $('placeList'), reset = $('placeReset');
const before = new Map(); // 이번에 바꾼 것 → 바꾸기 전 저장값. 이름은 '종류 이름' (place 자리, links 연결, off 치움, many 개수). 저장을 누르면 지금 값을 적고, 취소하면 되돌린다
const touch = (kind, k, from = SETTINGS[kind]) => { if (!before.has(kind + ' ' + k)) before.set(kind + ' ' + k, from[k]); };
let dragging = false, picked = { id: null, n: 0 }; // dragging: 마우스로 끄는 중. picked: 여러 개짜리에서 마지막에 고른 번호
const nameOf = (o) => slot(o).name || o.name || o.id;
const say = (t) => { msg.textContent = t; }; // 화면에는 안 보이고 화면 읽기 프로그램이 읽는다
const alive = (id) => OFFICE.copies(id).filter((n) => OFFICE.get(`${id}-${n}`)); // 고장 나서 빠진 것은 뺀다
const chosen = (id) => (MANY.has(id) ? OFFICE.get(`${id}-${picked.id === id && alive(id).includes(picked.n) ? picked.n : alive(id)[0]}`) : OFFICE.get(id));
function hold(o, at) { HELD.o = o; HELD.at = at; HELD.why = whyNot(o, at); const k = OFFICE.copyOf(o); picked = { id: k?.id ?? null, n: k?.n ?? 0 }; say(`${nameOf(o)}: ${HELD.why || '여기에 놓을 수 있어요'}`); }
function cancel() { HELD.o = null; }
// 고른 물건 옆의 작은 칸: 누르면 열리는 기능을 옮기면서 같이 고른다 (12-22 사용자). 자리처럼 화면에만 바꿔 두고 저장을 누를 때 적는다
const feat = $('placeFeat');
const touchLinks = (was) => { for (const k of Object.keys(SETTINGS.links)) if (SETTINGS.links[k] !== was[k]) touch('links', k, was); };
function remove(o) { // 삭제: 여러 개짜리는 그 하나만 빼고(따로따로면 그것의 연결도 풀린다), 하나짜리는 폴더째 치운다. 설정 창에서 다시 늘리거나 켤 수 있다
  const k = OFFICE.copyOf(o); cancel(); showFeat(null);
  if (k) dropOne(k.id, k.n); else { touch('off', o.pack); OFFICE.quietly(() => OFFICE.turn(o.pack, false)); }
  say(`${nameOf(o)}: 치웠어요. 취소는 Esc`); btn.focus();
}
function dropOne(id, n) { // 풀린 기능의 이름을 돌려준다
  const was = { ...SETTINGS.links }, f = OFFICE.linked(`${id}-${n}`); touch('many', id); touch('place', `${id}-${n}`);
  OFFICE.quietly(() => OFFICE.dropCopy(id, n)); touchLinks(was); OFFICE.emit('linksBack'); return f && (f.name || f.id);
}
function countStep(o, note) { // 개수 (12-23 사용자). 고른 것은 그대로 두고 옆에 늘리고, 다른 것부터 줄인다. 마지막 하나를 줄이면 삭제와 같다
  const { id, n } = OFFICE.copyOf(o), many = OFFICE.copies(id).length, max = MANY.get(id).max, row = document.createElement('div'), text = document.createElement('small'), step = Object.assign(document.createElement('span'), { className: 'step' });
  const button = (textContent, ariaLabel, disabled, f) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent, ariaLabel, disabled }); b.addEventListener('click', f); return b; };
  const after = (i, why) => { showFeat(o, `.step button:nth-of-type(${i}):enabled, .step button:enabled`, { count: why }); say(why || `${MANY.get(id).me.name || id} ${OFFICE.copies(id).length}개`); };
  row.className = 'row'; text.textContent = text.title = note || '';
  step.append(button('−', '하나 줄이기', false, () => { const k = OFFICE.lastCopy(id, n); if (!k) return remove(o); const lost = dropOne(id, k); after(1, lost && `풀림: ${lost}`); }),
    Object.assign(document.createElement('output'), { textContent: many }),
    button('+', '하나 늘리기', many >= max, () => { const was = { ...SETTINGS.place }; touch('many', id); const r = OFFICE.quietly(() => OFFICE.addCopy(id, o.at)); if (r) touch('place', r.o.id, was); after(2, r ? '' : '자리가 없어요'); }));
  row.append('개수', text, step); return row;
}
function waySwitch(o, note) { // 모두 같이 ↔ 이것만 따로 (12-23 사용자). 설정 창의 모두 같이/따로따로와 같은 값. note: 바꾸면서 풀린 연결. 줄 안에 적어 칸 크기가 안 변한다
  const pack = o.pack, row = document.createElement('label'), text = document.createElement('small'), sw = Object.assign(document.createElement('input'), { type: 'checkbox', className: 'sw', role: 'switch', checked: !OFFICE.isSplit(pack) });
  sw.addEventListener('change', () => {
    const was = { ...SETTINGS.links }; touch('split', pack); const { freed } = OFFICE.quietly(() => OFFICE.splitLinks(pack, !sw.checked)); touchLinks(was); OFFICE.emit('linksBack');
    const lost = freed.length ? `${freed.join(', ')} 연결이 풀렸어요` : ''; showFeat(o, '.sw', { way: lost && `풀림: ${freed.join(', ')}` }); say(lost || (OFFICE.isSplit(pack) ? '하나하나 따로 골라요' : '모두 같은 기능을 열어요'));
  });
  text.textContent = text.title = note || ''; row.append('모두 같이', text, sw); return row;
}
function showFeat(o, focus, notes = {}) { // focus: 다시 그린 뒤 초점을 둘 곳. notes: 줄마다 적을 짧은 안내. 줄 수는 개수나 방식이 바뀌어도 그대로다 (누르는 중에 칸이 움직이지 않게)
  const was = { ...SETTINGS.links }, pack = o?.pack, to = o && OFFICE.targetOf(o), all = o && to === pack && MANY.has(pack) && !REGISTERED.get(pack).locked && alive(pack).length > 1, name = o ? OFFICE.targetName(to) + (all ? ' 모두' : '') : ''; // 모두: 고르면 이 종류 전부가 바뀐다
  const pick = o && OFFICE.featurePicker(to, (_, note) => { touchLinks(was); showFeat(o, 'select'); say(note || '기능을 바꿨어요'); }, true);
  feat.hidden = !o; if (!o) return feat.replaceChildren();
  if (pick?.tagName) pick.ariaLabel = `${name} 누르면 열리는 기능`;
  const del = Object.assign(document.createElement('button'), { type: 'button', textContent: '삭제', title: '사무실에서 치웁니다. 설정 창에서 다시 꺼낼 수 있어요', ariaLabel: `${OFFICE.copyOf(o) ? nameOf(o) : name} 삭제` }); del.addEventListener('click', () => remove(o));
  const rows = OFFICE.copyOf(o) ? [countStep(o, notes.count), ...(pick?.tagName ? [waySwitch(o, notes.way)] : [])] : [];
  feat.replaceChildren(`${name} 누르면`, del, ...rows, pick?.tagName ? pick : Object.assign(document.createElement('span'), { textContent: pick || '열리는 것이 없어요' }));
  const r = cv.getBoundingClientRect(), p = stage.getBoundingClientRect(), sc = Math.min(r.width / W, r.height / H), l = r.left - p.left + (r.width - W * sc) / 2, t = r.top - p.top + (r.height - H * sc) / 2, b = boxOf(o), h = feat.offsetHeight;
  const down = t + (b.y + b.h) * sc + 8, up = t + Math.min(b.y, o.place ? b.y - 24 : b.y) * sc - h - 8; // 아래에 자리가 없으면 위로 (바닥 물건은 그림이 네모보다 높다)
  feat.style.left = Math.max(4, Math.min(p.width - feat.offsetWidth - 4, l + (b.x + b.w / 2) * sc - feat.offsetWidth / 2)) + 'px'; feat.style.top = (down + h <= t + H * sc ? down : Math.max(4, up)) + 'px';
  if (focus) (feat.querySelector(focus.split(',')[0]) || feat.querySelector(focus))?.focus();
}
function drop() { // 화면에만 옮긴다. 적는 것은 저장을 누를 때
  const { o, at, why } = HELD; if (!o) return; cancel();
  if (why) { showFeat(o); return say(`${why}. 옮기기 전 자리에 두었어요`); }
  if (at.x === o.at.x && at.y === o.at.y) { hold(o, at); return showFeat(o); } // 누르기만 했다: 골라 둔다. 빈 곳을 누르면 풀린다
  touch('place', o.id); delete SETTINGS.place[o.id]; SETTINGS.place[o.id] = at; settle(); showFeat(o); say(`${nameOf(o)}: 옮겼어요`); // 지웠다 넣어야 맨 뒤로 간다 (겹치면 나중에 옮긴 것이 우선)
}
function show(text, look = '') { btn.querySelector('span').textContent = text; btn.className = 'helpq' + (look && ' ' + look); btn.ariaLabel = btn.title = look === 'save' ? '배치 저장 (취소는 Esc)' : '배치 바꾸기'; }
let back = 0; // 단추를 원래 모양으로 돌리는 타이머
function start() {
  clearTimeout(back); before.clear(); placing = true; cv.style.cursor = ''; stage.classList.add('placing'); $('placeKeys').hidden = false; fill(); show('저장', 'save'); say('물건을 끌어서 옮기세요. 다 옮기면 저장을 누르세요. 취소는 Esc');
}
function leave() { cancel(); showFeat(null); placing = false; stage.classList.remove('placing'); $('placeKeys').hidden = true; btn.focus(); }
async function save() {
  leave(); const spot = (q) => { const [kind, k] = q.split(' '); return Object.keys(SETTINGS[kind]).indexOf(k); }; // 자리와 연결은 적힌 순서가 우선순위라 지금 순서대로 적는다
  const todo = [...before.keys()].filter((q) => { const [kind, k] = q.split(' '); return JSON.stringify(SETTINGS[kind][k]) !== JSON.stringify(before.get(q)); }).sort((a, b) => spot(a) - spot(b)).map((q) => q.split(' ')); before.clear(); if (!todo.length) return show('');
  const ok = (await Promise.all(todo.map(([kind, k]) => OFFICE.save([kind, k], SETTINGS[kind][k] ?? null)))).every(Boolean); if (placing) return; // 그새 다시 눌렀다
  show(ok ? '저장됨' : '저장 못 함', ok ? 'saved' : 'fail'); say(ok ? '배치를 저장했어요' : '저장하지 못했어요. 새로고침하면 되돌아갑니다'); back = setTimeout(() => show(''), ok ? 1500 : 5000);
}
function discard() { // 이번에 옮긴 것을 모두 되돌린다
  for (const [q, v] of before) { const [kind, k] = q.split(' '); delete SETTINGS[kind][k]; if (v !== undefined) SETTINGS[kind][k] = v; }
  before.clear(); OFFICE.refill(); OFFICE.emit('linksBack'); leave(); show(''); say('이번에 바꾼 것을 모두 취소했어요');
}
btn.addEventListener('click', () => (placing ? save() : start()));
// 키보드로 옮기기: 보이지 않는 이름 단추를 Tab 으로 고르고(고른 물건이 초록으로 보인다) 화살표와 Enter. 여러 개짜리는 누를 때마다 다음 것
const groups = () => OFFICE.all().filter((o) => (MANY.has(o.id) ? alive(o.id).length : slot(o) && !OFFICE.copyOf(o))).map((o) => o.id);
function fill() {
  list.replaceChildren(...groups().map((id) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: MANY.has(id) ? OFFICE.get(id).name || id : nameOf(OFFICE.get(id)) }); b.dataset.id = id;
    b.addEventListener('focus', () => { const o = chosen(id); if (o && HELD.o !== o && b.matches(':focus-visible')) { hold(o, { ...o.at }); showFeat(o); } });
    b.addEventListener('click', () => { const ns = MANY.has(id) ? alive(id) : [0], o = MANY.has(id) ? OFFICE.get(`${id}-${ns.find((n) => picked.id === id && n > picked.n) ?? ns[0]}`) : OFFICE.get(id); if (o) { hold(o, { ...o.at }); showFeat(o); } });
    return b;
  }));
}
OFFICE.on('floorChanged', () => { // 배치 모드인 채로 설정 창에서 켜고 끄거나 개수를 바꿨다
  if (!placing) return;
  if (HELD.o && OFFICE.get(HELD.o.id) !== HELD.o) { cancel(); showFeat(null); } // 들고 있던 것이 없어졌다
  if (groups().join() !== [...list.children].map((b) => b.dataset.id).join()) fill();
});
// 처음 배치로 초기화 (설정 창): 원래 사무실로. 자리, 개수, 치운 것, 기능 연결까지 (12-23 사용자). 나중에 받은 오브제는 지우지 않고 설치 직후처럼 꺼 둔다. 옵션과 테마는 그대로. 실수로 누르지 않게 두 번 눌러야 한다
const LAID = ['place', 'split', 'links', 'off']; // 개수(many)는 resetCopies 가 지운다
const added = () => [...document.querySelectorAll('script[data-added]')].map((s) => s.getAttribute('src').split('/')[2]); // 서버가 표시해 준다. 이 파일이 아이템보다 먼저 읽히니 쓸 때마다 찾는다
const fresh = () => [...LAID, 'many'].every((k) => Object.keys(SETTINGS[k]).every((id) => k === 'off' && added().includes(id))) && added().every((id) => SETTINGS.off[id]); // 이미 처음 배치인가
const calm = () => { reset.classList.remove('sure'); reset.textContent = '처음 배치로 초기화'; reset.disabled = fresh(); };
$('setBtn').addEventListener('click', calm);
reset.addEventListener('blur', () => { if (!reset.disabled) calm(); }); // 다른 곳을 누르면 확인을 물린다
reset.addEventListener('click', async () => {
  if (!reset.classList.contains('sure')) { reset.classList.add('sure'); reset.textContent = '자리·개수·기능을 처음으로? 한 번 더 누르세요'; return; }
  const old = LAID.flatMap((k) => Object.keys(SETTINGS[k]).map((id) => [k, id])); cancel(); showFeat(null); before.clear(); for (const k of LAID) SETTINGS[k] = {}; for (const id of added()) SETTINGS.off[id] = true;
  const jobs = [OFFICE.resetCopies(), ...old.filter(([k, id]) => k !== 'off' || !added().includes(id)).map((at) => OFFICE.save(at, null)), ...added().map((id) => OFFICE.save(['off', id], true))]; OFFICE.refill(); // refill: 치웠던 것을 다시 꺼낸다
  OFFICE.emit('linksBack');
  document.querySelector('#setList [aria-current="true"]')?.focus(); calm(); reset.textContent = '처음 배치로 돌렸어요';
  $('setMsg').textContent = (await Promise.all(jobs)).every(Boolean) ? '' : '저장하지 못했어요. 새로고침하면 옮긴 자리로 되돌아갑니다.';
});
// 끌기
const under = ({ x, y }) => placed().filter((o) => { const b = boxOf(o); return (x >= b.x - 2 && x < b.x + b.w + 2 && y >= b.y - 2 && y < b.y + b.h + 2) || OFFICE.call(o, 'hit', x, y); })
  .sort((a, b) => (OFFICE.call(b, 'y') ?? 0) - (OFFICE.call(a, 'y') ?? 0))[0]; // 겹치면 앞에 있는 것
cv.addEventListener('pointerdown', (ev) => {
  if (!placing || ev.button) return;
  const p = officeXY(ev), o = under(p); showFeat(null); if (!o) return cancel(); // 빈 곳이면 고른 것을 놓고 칸만 닫는다 (12-23 사용자). 끌지 못하면 이름 단추와 화살표로 옮긴다
  cv.setPointerCapture(ev.pointerId); dragging = true; // 창 밖에서 손을 떼도 pointerup 을 받는다
  HELD.dx = o.at.x - p.x; HELD.dy = o.at.y - p.y;
  hold(o, { ...o.at });
});
cv.addEventListener('pointermove', (ev) => {
  if (!placing || !HELD.o || !cv.hasPointerCapture(ev.pointerId)) return;
  const p = officeXY(ev); hold(HELD.o, { x: Math.round(p.x + HELD.dx), y: Math.round(p.y + HELD.dy) });
});
cv.addEventListener('pointerup', (ev) => { if (placing && cv.hasPointerCapture(ev.pointerId)) { dragging = false; drop(); } }); // 왼쪽 버튼으로 잡은 것만 (오른쪽 버튼은 잡지 않는다)
for (const t of ['pointercancel', 'lostpointercapture']) cv.addEventListener(t, () => { if (placing && dragging) { dragging = false; cancel(); } }); // 끌기가 끊기면 원래 자리에 (놓은 뒤에 오는 것은 지나간다)
const ARROW = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] };
addEventListener('keydown', (ev) => {
  if (!placing || document.querySelector('dialog[open]')) return; // 창이 떠 있으면 그 창의 키다
  if (ev.key === 'Escape') { ev.preventDefault(); return discard(); }
  const { id } = ev.target.dataset || {}, o = id && list.contains(ev.target) && chosen(id), k = ARROW[ev.key]; if (!o) return;
  if (k) { ev.preventDefault(); const at = HELD.o === o ? HELD.at : o.at; hold(o, { x: at.x + k[0], y: at.y + k[1] }); }
  else if (ev.key === 'Enter' && HELD.o === o && (HELD.at.x !== o.at.x || HELD.at.y !== o.at.y)) { ev.preventDefault(); drop(); }
});
}
