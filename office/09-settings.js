// Claude Office 화면 9: 설정 창 (사무실 오른쪽 아래 톱니바퀴). 규격서 objects/README.md 7장
// 오브젝트가 밝힌 name · icon · desc · options 만 보고 칸을 만든다. 오브젝트 이름은 모른다. 어떤 기능을 연결할지도 여기서 고른다 (01-link, 규격서 features/README.md).
// 옵션 칸은 두 곳에 나온다: 이 창, 그리고 "간편설정에도 보이기" 를 켠 것은 간편설정(#voptObj). 둘 다 같은 값(OFFICE.setOpt)을 쓴다
'use strict';
{
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const dlg = $('setDlg'), list = $('setList'), pane = $('setPane'), msg = $('setMsg');
let kind = 'items'; const picks = {}; // 지금 보는 종류(KINDS)와, 종류마다 고른 것
// 설치된 것 = 서버가 불러 준 폴더. 코드가 깨져서 등록을 못 한 것도 목록에는 나온다. 폴더 없이 등록한 것(덧붙이는 기능)은 뒤에
const installed = () => [...new Set([...[...document.querySelectorAll('script[src^="/objects/"]')].map((s) => s.getAttribute('src').split('/')[2]), ...[...REGISTERED.values()].map((o) => o.pack)])];
const main = (pack) => REGISTERED.get(pack); // 이름·옵션은 폴더 이름과 id 가 같은 것이 밝힌다
const isOn = (pack) => !SETTINGS.off[pack];
const pinKey = (o, d) => `${o.box === 'features' ? 'features.' : ''}${o.id}.${d.key}`; // 오브젝트와 기능의 이름이 같아도 안 겹치게
const inMenu = (o, d) => SETTINGS.global[pinKey(o, d)] ?? !!d.global;
async function saved(p, note = '') { // 저장 결과. 실패해도 지금 화면에는 적용돼 있다. note: 실패가 아닌 안내 (빨간 글씨가 아니다)
  msg.replaceChildren(...(note ? [el('span', { textContent: note })] : []));
  if (!await p) msg.textContent = '저장하지 못했어요. 지금 화면에만 적용되고, 새로고침하면 되돌아갑니다.';
}

// 옵션 칸 하나. where: 'set'(설정 창) 또는 'menu'(간편설정). 라디오 이름이 두 곳에서 겹치지 않게 앞에 붙인다
function field(o, d, where) {
  const change = (v) => { saved(OFFICE.setOpt(o, d.key, v)); if (where === 'set') { paintMenu(); paintReset(o); } };
  const now = o.opt(d.key);
  if (d.type === 'radio') {
    const set = el('fieldset', {}, el('legend', { textContent: d.label }));
    for (const [v, text] of d.choices) {
      const r = el('input', { type: 'radio', name: `${where}-${pinKey(o, d)}`, value: v, checked: v === now });
      r.addEventListener('change', (e) => { e.stopPropagation(); change(v); }); // stopPropagation: 간편설정의 방문객 설정(#vopt)이 자기 칸으로 알지 않게
      set.append(el('label', {}, r, ' ' + text));
    }
    return set;
  }
  const box = el('input', { type: 'checkbox', checked: now });
  if (where === 'set') { box.className = 'sw'; box.role = 'switch'; }
  box.addEventListener('change', (e) => { e.stopPropagation(); change(box.checked); });
  return where === 'set' ? el('label', { className: 'swrow' }, el('span', { textContent: d.label }), box) : el('label', {}, box, ' ' + d.label);
}

function paintMenu() { // 간편설정: 켜 둔 오브젝트와 지금 쓸 수 있는 기능의 "간편설정에도 보이기" 옵션만
  $('voptObj').replaceChildren(...[...OBJECTS.values(), ...[...FEATURES.values()].filter((f) => OFFICE.usable(f.id) || f.inSettings)].flatMap((o) => (o.options || []).filter((d) => inMenu(o, d)).map((d) => field(o, d, 'menu'))));
}
// 오브제의 진짜 모습 (12-22 사용자: 이모지로는 어떻게 생긴 물건인지 모른다). 사무실에 그리는 코드로 작은 칸에 그리고, 그려진 데만 잘라 낸다. 꺼 둔 것도 그린다.
// 지금 안 보이는 때가 있는 것은 preview() 를 밝힌다. 아무것도 안 그려지거나 오류면 이모지
const shot = document.createElement('canvas'), sg = shot.getContext('2d', { willReadFrequently: true });
function crop(o, k) { // 오브제를 도트 하나 = k 픽셀로 그려 그려진 데만 잘라 낸 canvas. 못 그리면 null
  shot.width = W * k; shot.height = H * k; sg.setTransform(k / S, 0, 0, k / S, 0, 0); const keep = g; g = sg;
  try { if (o.preview) o.preview(); else { o.drawWall?.(); o.draw?.(); if (!o.draw && !o.drawWall) o.drawDark?.(1); } } catch { return null; } finally { g = keep; }
  const w = shot.width, d = sg.getImageData(0, 0, w, shot.height).data; let l = w, t = shot.height, r = -1, b = -1;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const n = i >> 2, x = n % w, y = (n / w) | 0; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  if (r < 0) return null;
  const c = el('canvas', { width: r - l + 1, height: b - t + 1 }); c.getContext('2d').drawImage(shot, l, t, c.width, c.height, 0, 0, c.width, c.height); return c;
}
const asLook = (c, k) => { c.className = 'look'; c.ariaHidden = 'true'; c.style.setProperty('--w', c.width / k); c.style.setProperty('--h', c.height / k); return c; }; // 작은 것을 한없이 키우지 않게 도트 크기를 알려 준다
function look(pack) { const o = main(pack), c = o && crop(o, 1); return c ? asLook(c, 1) : el('span', { className: 'look', textContent: o?.icon || '📦', ariaHidden: 'true' }); }
OFFICE.shot = (id) => crop(main(id), S)?.toDataURL() ?? null; // 마켓에 올릴 preview.png 만들기 (market/README.md)
function lookMarket(m, small) { // 마켓의 미리보기: 같이 올라온 preview.png (도트 하나 = S 픽셀). 없으면 이모지. small: 목록. icon.png(도트 하나 = 1 픽셀)가 있으면 그것을 (12-23 사용자: 테마는 꾸미기 창과 같은 아이콘)
  const c = el('span', { className: 'look', textContent: m.icon || '📦', ariaHidden: 'true' }); const dots = small && m.dots; if (!dots && !m.preview) return c;
  const img = new Image(); img.onload = () => { const v = el('canvas', { width: img.naturalWidth, height: img.naturalHeight }); v.getContext('2d').drawImage(img, 0, 0); c.replaceWith(asLook(v, dots ? 1 : S)); }; img.src = `/market/${marketKey(m)}/${dots ? 'icon' : 'preview'}.png`; return c;
}
// 설정 창의 종류 (12-23 사용자: 아이템과 기능 말고도 늘어난다). 종류를 더하려면 이 표에 한 칸만 더한다: 왼쪽 메뉴, 목록, 고른 것 기억은 아래가 알아서 한다
// groups(): [[묶음 제목, [이름…]], …] · look(이름): 목록 그림 · label(이름) · state(이름): 오른쪽 작은 글 · dim(이름): 흐리게 · paint(이름): 오른쪽 칸. resets: "처음 배치로 초기화" 가 어울리는지. load(): 열 때마다 서버에서 읽어 올 것이 있으면
const folders = (box) => [...document.querySelectorAll(`script[src^="/${box}/"]`)].map((s) => s.getAttribute('src').split('/')[2]);
const onWall = (pack) => MANY.get(pack)?.wall ?? [...REGISTERED.values()].some((o) => o.pack === pack && o.wall);
const KINDS = {
  items: { icon: '🪑', name: '아이템', resets: true, look, paint: paintItem,
    groups() { const all = installed(); return [['바닥 아이템', all.filter((p) => !onWall(p))], ['벽 아이템', all.filter(onWall)]]; }, // 12-22 사용자: 두 종류
    label: (p) => main(p)?.name || p, state: (p) => (!main(p) ? '오류' : isOn(p) ? '' : '꺼짐'), dim: (p) => !!main(p) && !isOn(p) },
  feats: { icon: '🔗', name: '기능', paint: paintFeat,
    groups: () => [['설치된 기능', [...new Set([...folders('features'), ...FEATURES.keys()])]]], // 코드가 깨져 등록을 못 한 것도 나온다
    look: (id) => el('span', { className: 'look', textContent: FEATURES.get(id)?.icon || '🔗', ariaHidden: 'true' }),
    label: (id) => FEATURES.get(id)?.name || id, state: (id) => { const at = OFFICE.where(id); return !FEATURES.has(id) ? '오류' : at ? OFFICE.targetName(at) : '안 붙음'; } },
  themes: { icon: '🎨', name: '테마', paint: paintTheme, // 12-23 사용자: 마켓에서 받은 테마를 고를 메뉴가 없었다
    groups() { picks.themes ??= skinKey; return [['설치된 테마', [...new Set([...[...$('skins').children].map((b) => b.dataset.k), ...folders('themes')])]]]; }, // 처음 열면 지금 쓰는 테마. 순서는 사무실 꾸미기 창과 같게. 깨져서 등록 못 한 것은 뒤에
    look: themeIcon, label: (k) => SKIN_DEF[k]?.name || k, state: (k) => (!SKIN_DEF[k] ? '오류' : k === skinKey ? '쓰는 중' : '') },
  market: { icon: '🛒', name: '마켓', paint: paintMarket, load: loadMarket, // 받아서 설치하고 지우는 곳 (12-23 사용자)
    groups: () => [[SHELVES[shelf], onShelf(shelf).map(marketKey)]], look: (k) => lookMarket(inMarket(k), true),
    label: (k) => inMarket(k).name, state: (k) => { const m = inMarket(k); return isNewer(m) ? '새 버전' : m.have ? '설치됨' : ''; } },
};
// 마켓: 종류마다 나눠 본다 (12-23 사용자). 종류가 늘면 SHELVES 에 한 칸
const SHELVES = { objects: '오브제', features: '기능', themes: '테마' }; let shelf = 'objects';
let market = null, marketAt = 0, checking = false; const touched = new Set(); // 서버가 준 목록(아직이면 null), 깃허브에서 확인한 때, 이 화면을 연 뒤 설치하거나 지운 것
const marketKey = (m) => `${m.kind}/${m.id}`, inMarket = (k) => market.find((m) => marketKey(m) === k), isNewer = (m) => !!m.have && !!m.version && m.have !== m.version, onShelf = (k) => (market || []).filter((m) => m.kind === k);
function paintBar(fail) { // 목록 위: 종류 단추와 깃허브에서 확인한 때
  for (const b of $('shelves').children) { b.ariaPressed = String(b.dataset.k === shelf); b.lastChild.textContent = market ? onShelf(b.dataset.k).length : ''; }
  $('marketAt').textContent = checking ? '깃허브에서 확인하는 중…' : fail ? '깃허브에 연결 못함 (받아 둔 목록)' : marketAt ? `깃허브 확인 ${new Date(marketAt).toLocaleTimeString('ko', { hour: 'numeric', minute: '2-digit' })}` : '받아 둔 목록';
  $('marketPull').disabled = checking;
}
$('shelves').append(...Object.entries(SHELVES).map(([k, name]) => { const b = el('button', { type: 'button' }, name + ' ', el('span')); b.dataset.k = k; b.addEventListener('click', () => { shelf = k; paintBar(); paintList(); paintPane(); }); return b; }));
const takeMarket = (got) => { if (!got) return false; const same = JSON.stringify(got.items) === JSON.stringify(market); market = got.items; marketAt = got.at; return !same; };
async function loadMarket() { // 받아 둔 목록을 바로 보여 주고, 뒤에서 깃허브을 확인해 달라졌으면 고친다
  paintBar(); const got = await fetch('/market', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null), () => null);
  takeMarket(got); if (kind !== 'market') return; // 기다리는 사이에 다른 종류로 갔다
  paintBar(); paintList(); paintPane(); if (!got) { msg.textContent = '마켓 목록을 읽지 못했어요. 서버가 예전 판이면 다시 켜야 합니다.'; return; } return pullMarket();
}
async function pullMarket() {
  if (checking) return; checking = true; paintBar();
  const r = await post('/market', '{"op":"refresh"}').catch(() => null), changed = takeMarket(await r?.json().catch(() => null)); checking = false;
  paintBar(!r?.ok); if (changed && kind === 'market') { const at = document.activeElement?.dataset?.pack; paintList(); paintPane(); if (at) list.querySelector(`[data-pack="${at}"]`)?.focus(); }
}
$('marketPull').addEventListener('click', pullMarket);
function themeIcon(k) { return asLook(skinIcon(k), 1); }
function paintTheme(k) {
  if (!SKIN_DEF[k]) return pane.replaceChildren(el('h3', { textContent: k }), el('p', { className: 'none', textContent: '오류가 나서 빠졌어요.' }));
  const box = el('div', { className: 'stagebox' }, themeIcon(k)), use = el('button', { type: 'button', id: 'themeUse', ariaLabel: `${SKIN_DEF[k].name || k} 적용` });
  const img = new Image(); img.onload = () => { const v = el('canvas', { width: img.naturalWidth, height: img.naturalHeight }); v.getContext('2d').drawImage(img, 0, 0); box.replaceChildren(asLook(v, S)); }; if (k !== 'base') img.src = `/market/themes/${k}/preview.png`; // 마켓에 없는 테마는 아이콘 그대로
  const paint = () => { const on = k === skinKey; use.textContent = on ? '쓰는 중' : '적용'; use.ariaDisabled = String(on); }; // disabled 대신: 누른 단추에서 초점이 풀리지 않게
  use.addEventListener('click', () => { if (k === skinKey) return; setSkin(k); paint(); markList(); }); paint();
  pane.replaceChildren(el('h3', { textContent: SKIN_DEF[k].name || k }), box, el('p', { className: 'acts' }, use));
}
function paintMarket(k) {
  const p = (className, textContent) => el('p', { className, textContent });
  if (!k) return pane.replaceChildren(p('none', market ? `아직 올라온 것이 없어요: ${SHELVES[shelf]}` : '읽는 중…'));
  const m = inMarket(k), btn = (op, text) => { // 설치 · 새 버전으로 바꾸기 · 삭제
    const b = el('button', { type: 'button', textContent: text, ariaLabel: `${m.name} ${text}` });
    b.addEventListener('click', async () => {
      for (const x of pane.querySelectorAll('.acts button')) x.disabled = true;
      const r = await post('/market', JSON.stringify({ op, kind: m.kind, id: m.id })).catch(() => null), next = await r?.json().catch(() => null);
      if (r?.ok && $('mkWait').hidden) { try { sessionStorage.setItem('office.market', k); } catch {} return reloadPage(); } // 설치하거나 지우면 저절로 새로고침 (12-23 사용자). 만들기 예약(11-make)이 걸려 있으면 예약이 날아가니 단추로 남겨 둔다
      if (r?.ok) touched.add(k); takeMarket(next); paintBar();
      if (kind !== 'market' || !dlg.open) return;
      paintList(); paintPane(); if (!r?.ok) msg.textContent = `${text}하지 못했어요. 다시 해 보세요.`;
      if (picks.market === k) (pane.querySelector('#marketReload') || pane.querySelector('.acts button'))?.focus(); // 다시 그리면서 초점을 잃지 않게
    });
    return b;
  };
  const loaded = !!document.querySelector(`script[src^="/${k}/"]`), acts = el('p', { className: 'acts' }); // loaded: 지금 화면에 불러온 것
  if (!m.have && !m.taken) acts.append(btn('install', '설치')); if (isNewer(m)) acts.append(btn('install', '새 버전으로 바꾸기')); if (m.have) acts.append(btn('remove', '삭제'));
  const re = el('button', { type: 'button', id: 'marketReload', className: 'linkbtn', textContent: '⟳ 새로고침' }); re.addEventListener('click', () => reloadPage());
  const toItem = el('button', { type: 'button', id: 'marketItem', className: 'linkbtn', textContent: isOn(m.id) ? '아이템 설정 보기' : '아이템에서 켜기' }); toItem.addEventListener('click', () => { show('items', m.id); list.querySelector('[aria-current="true"]')?.focus(); });
  pane.replaceChildren(el('h3', { textContent: `${m.icon || '📦'} ${m.name}` }), el('div', { className: 'stagebox' }, lookMarket(m)), p('desc', m.desc),
    p('none', [m.author && `만든 사람 ${m.author}`, m.version ? `버전 ${m.version}` : '마켓에서 내려감', m.have && `설치된 버전 ${m.have}`].filter(Boolean).join(' · ')), acts,
    ...(m.have && loaded && m.kind === 'objects' && !touched.has(k) ? [el('p', { className: 'desc' }, isOn(m.id) ? '사무실에 놓여 있어요. ' : '설치만 되어 있어요. 켜면 사무실에 놓입니다. ', toItem)] : []),
    ...(m.taken && !m.have ? [p('none', '같은 이름이 이미 있어서 받을 수 없어요.')] : []),
    ...(touched.has(k) && (loaded || m.have) ? [el('p', { className: 'desc' }, m.have ? (loaded ? '바꿨어요. 새로고침하면 새 버전이 됩니다. ' : m.kind === 'objects' ? '설치했어요. 새로고침하면 아이템 목록에 나오고, 거기서 켜면 사무실에 놓입니다. ' : '설치했어요. 새로고침하면 쓸 수 있습니다. ') : '지웠어요. 새로고침하면 사무실에서 사라집니다. 자리와 설정은 남아서, 다시 설치하면 그대로 돌아옵니다. ', re)] : []));
}
function paintList() {
  const K = KINDS[kind], groups = K.groups().filter(([, ids]) => ids.length), all = groups.flatMap(([, ids]) => ids);
  if (!all.includes(picks[kind])) picks[kind] = all[0] ?? null;
  list.replaceChildren(...groups.flatMap(([t, ids]) => [el('li', { className: 'kind', textContent: t }), ...ids.map((id) => {
    const b = el('button', { type: 'button' }, K.look(id), el('span', { className: 'nm', textContent: K.label(id) }), el('small')); b.dataset.pack = id;
    b.addEventListener('click', () => { picks[kind] = id; markList(); paintPane(); }); return el('li', {}, b);
  })]));
  markList();
}
function markList() { // 고른 줄 표시와 오른쪽 작은 글만 고친다 (다시 만들면 키보드 초점이 풀린다)
  const K = KINDS[kind];
  for (const b of list.querySelectorAll('button')) { const id = b.dataset.pack; b.ariaCurrent = String(id === picks[kind]); b.classList.toggle('off', !!K.dim?.(id)); b.lastChild.textContent = K.state(id); }
}
const tabs = Object.entries(KINDS).map(([k, K]) => { // 왼쪽 메뉴
  const b = el('button', { type: 'button', role: 'tab', id: 'kind-' + k }, el('span', { textContent: K.icon, ariaHidden: 'true' }), K.name);
  b.addEventListener('click', () => show(k)); return b;
});
$('setKinds').append(...tabs);
function show(k, id) { // 종류 바꾸기. id: 고를 것
  kind = k; if (id) picks[k] = id;
  for (const b of tabs) { const on = b.id === 'kind-' + k; b.ariaSelected = String(on); b.toggleAttribute('focusgroupstart', on); if (on) $('setBody').setAttribute('aria-labelledby', b.id); }
  $('placeReset').hidden = !KINDS[k].resets; $('marketBar').hidden = k !== 'market'; paintList(); paintPane(); paintSkinBtn(); pane.scrollTop = 0; KINDS[k].load?.();
}
const resetId = (o) => (o.box === 'features' ? 'featReset-' + o.id : 'setReset');
function paintReset(o) { const b = $(resetId(o)); if (b) b.disabled = !o.options.some((d) => o.opt(d.key) !== d.default); }
function countRow(id) { // 여러 개 놓을 수 있는 오브제(01-many)의 개수: 빼기 · 숫자 · 더하기 (12-22 사용자: 개수는 그 오브제 화면에서). 옮기는 것은 배치 바꾸기에서
  const m = MANY.get(id); if (!m) return [];
  const btn = (text, label, f) => { const b = el('button', { type: 'button', textContent: text, ariaLabel: label }); b.addEventListener('click', f); return b; };
  const after = () => { paint(); paintLinks(); paintMenu(); paintSkinBtn(); }; // 하나마다 기능을 고르는 줄도 개수를 따라간다
  const less = btn('−', '하나 빼기', () => {
    const n = OFFICE.lastCopy(id), lost = OFFICE.linked(`${id}-${n}`);
    saved(OFFICE.dropCopy(id, n), lost ? freedNote([lost.name || lost.id]) : ''); after();
  });
  const more = btn('+', '하나 더하기', () => {
    const have = OFFICE.copies(id), n = Array.from({ length: m.max }, (_, i) => i + 1).find((k) => !have.includes(k)), r = OFFICE.addCopy(id, m.start[n - 1] || OFFICE.get(`${id}-${have.at(-1)}`)?.at || m.start[0]); // 처음 자리가 있는 번호면 거기, 아니면 마지막 것 옆
    if (r) saved(r.saved); else msg.replaceChildren(el('span', { textContent: '더 놓을 자리가 없어요. 배치 바꾸기에서 자리를 만들어 주세요.' })); after();
  });
  const num = el('output', { ariaLive: 'polite' });
  const paint = () => { const n = OFFICE.copies(id).length, at = document.activeElement; num.textContent = n; less.disabled = n === 0; more.disabled = n >= m.max; if (at === less && less.disabled) more.focus(); if (at === more && more.disabled) less.focus(); }; // 버튼이 꺼지면서 초점을 잃지 않게
  paint(); return [el('div', { className: 'swrow count' }, el('span', { textContent: `개수 (최대 ${m.max}개)` }), el('span', { className: 'step' }, less, num, more))];
}
function optionRows(o) { // 옵션 줄과 "기본값으로 되돌리기". 오브젝트와 기능이 같이 쓴다
  const rows = o.options.map((d) => {
    const pin = el('input', { type: 'checkbox', checked: inMenu(o, d), ariaLabel: `${d.label}: 간편설정에도 보이기` });
    pin.addEventListener('change', () => { const k = pinKey(o, d); SETTINGS.global[k] = pin.checked; saved(OFFICE.save(['global', k], pin.checked)); paintMenu(); });
    return el('div', { className: 'opt' }, field(o, d, 'set'), el('label', { className: 'pin' }, pin, ' 간편설정에도 보이기'));
  });
  const reset = el('button', { type: 'button', id: resetId(o), className: 'linkbtn', textContent: '기본값으로 되돌리기' });
  reset.addEventListener('click', () => {
    const job = Promise.all(o.options.map((d) => OFFICE.setOpt(o, d.key, null))).then((r) => r.every(Boolean));
    paintPane(); paintMenu(); saved(job); $(resetId(o))?.closest('fieldset').querySelector('input').focus(); // 버튼이 꺼지면서 초점을 잃지 않게
  });
  return [...rows, reset];
}
const topic = (s) => s + (/[013678]$/.test(s) || (s.charCodeAt(s.length - 1) - 0xAC00) % 28 > 0 ? '은' : '는'); // 받침이 있으면 "은". 숫자는 읽는 소리로 (1은, 2는)
const freedNote = (names) => (names.length ? `${names.join(', ')} 연결이 풀렸어요.` : '');
const suits = (pack, f) => { const { takes = {} } = main(pack); return Object.keys(f?.gives || {}).filter((k) => takes[k]); }; // 이 오브제가 받는 값(takes)과 기능이 내주는 값(gives)을 맞춰 본다. 서로의 이름은 모른다
const openByKey = (sel) => sel.addEventListener('keydown', (e) => { // 닫힌 칸에서 화살표나 글자를 누르면 목록부터 연다. 그냥 두면 지나가는 기능마다 바로 옮겨져 연결이 풀린다
  if (sel.showPicker && !e.altKey && !e.ctrlKey && !e.metaKey && (/^(Arrow|Page|Home$|End$)/.test(e.key) || (e.key.length === 1 && e.key !== ' '))) { e.preventDefault(); sel.showPicker(); }
});
// 기능 고르는 칸. 설정 창과 배치 바꾸기(10)가 같이 쓴다. t: 연결 대상(폴더, 따로따로면 그중 하나). 글을 돌려주면 바꿀 수 없는 것(책상), null 이면 누를 수 없는 것. done(저장 결과, 안내): 바꾼 뒤
OFFICE.featurePicker = (t, done, dry) => {
  const pack = OFFICE.packOf(t), o = main(pack), name = OFFICE.targetName; if (o?.locked) return `${o.locked} (바꿀 수 없음)`;
  if (!o || !OFFICE.isTarget(t) || !FEATURES.size) return null;
  const sel = el('select', {}, el('option', { value: '', textContent: '없음' }));
  for (const f of [...FEATURES.values()].sort((a, b) => !!suits(pack, b).length - !!suits(pack, a).length)) { // 모양이 반응하는 것부터
    const at = OFFICE.where(f.id);
    sel.append(el('option', { value: f.id, textContent: `${suits(pack, f).length ? '✨ ' : ''}${f.icon || '🔗'} ${f.name || f.id}${at && at !== t ? ` (지금: ${name(at)})` : ''}` }));
  }
  sel.value = OFFICE.linked(t)?.id || '';
  openByKey(sel);
  sel.addEventListener('change', () => {
    const from = sel.value && OFFICE.where(sel.value), go = () => OFFICE.link(t, sel.value), job = dry ? OFFICE.quietly(go) : go(); // from: 옮기기 전 자리
    paintMenu(); paintSkinBtn(); done(job, from && from !== t ? `${name(from)}에서 옮겨 왔어요. ${topic(name(from))} 비었습니다.` : '');
  });
  return sel;
};
function pickRow(t, label, id) { // 고르는 줄 하나
  const sel = OFFICE.featurePicker(t, (job, note) => { paintLinks(); saved(job, note); $(id)?.focus(); }); // 다시 만들면서 초점을 잃지 않게
  if (!sel?.tagName) return sel; sel.id = id; return el('label', { className: 'swrow' }, el('span', { textContent: label }), sel);
}
function wayRow(pack) { // 모두 같이 / 따로따로 (12-22 사용자)
  return el('fieldset', { className: 'way', ariaLabel: '기능 연결 방식' }, ...['모두 같이', '따로따로'].map((text, i) => {
    const r = el('input', { type: 'radio', name: 'linkWay', checked: OFFICE.isSplit(pack) === !!i });
    r.addEventListener('change', () => { const { freed, saved: job } = OFFICE.splitLinks(pack, !!i); paintLinks(); paintMenu(); paintSkinBtn(); saved(job, freedNote(freed)); pane.querySelectorAll('[name=linkWay]')[i].focus(); });
    return el('label', {}, r, ' ' + text);
  }));
}
const hasGuide = (f) => !!document.querySelector(`script[src="/features/${f.id}/feature.js"]`); // 폴더로 깔린 기능은 GUIDE.md 가 필수다. 폴더 없이 등록한 것(덧붙이는 기능)은 없다
function guideBtn(f) { // 이 기능에 붙일 오브제를 만드는 글 (12-22 사용자)
  const b = el('button', { type: 'button', id: 'guide-' + f.id, className: 'linkbtn', textContent: '오브제 가이드 보기', ariaLabel: `${f.name || f.id}: 오브제 가이드 보기` });
  b.addEventListener('click', async () => {
    const body = $('guideBody'); $('gTitle').textContent = f.name || f.id; body.replaceChildren('읽는 중…'); $('guideDlg').showModal(); body.scrollTop = 0;
    const mine = body.firstChild, text = await fetch(`/features/${f.id}/GUIDE.md`, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : null), () => null);
    if (body.firstChild !== mine) return; // 기다리는 사이에 다른 가이드를 열었다
    if (text === null) return body.replaceChildren('가이드를 읽지 못했어요.');
    const doc = mdRender(text), h = doc.querySelector('h1'); if (h) { $('gTitle').textContent = h.textContent; h.remove(); } body.replaceChildren(doc);
  });
  return b;
}
function linkBox(pack) { // 연결된 기능: 방식(여러 개짜리만) + 고르는 칸 + 붙은 기능의 설명
  const box = (...kids) => [el('fieldset', { className: 'opts' }, el('legend', { textContent: '연결된 기능' }), ...kids)], none = (text) => el('p', { className: 'none', textContent: text }), hint = (text) => el('p', { className: 'desc', textContent: text });
  const many = MANY.has(pack) && !main(pack).locked && FEATURES.size, split = OFFICE.isSplit(pack), ns = many ? OFFICE.copies(pack) : [], ts = split ? ns.map((n) => `${pack}-${n}`) : [pack];
  if (many && !ns.length) return box(wayRow(pack), none('놓인 것이 없어요.'));
  const rows = ts.map((t, i) => pickRow(t, split ? OFFICE.targetName(t) : '누르면', split ? `setFeat-${ns[i]}` : 'setFeat')).filter(Boolean);
  if (!rows.length) return []; if (typeof rows[0] === 'string') return box(none(rows[0]));
  const on = ts.map(OFFICE.linked).filter(Boolean), react = [...new Set(on.flatMap((f) => suits(pack, f)))];
  return box(...(many ? [wayRow(pack)] : []), ...rows, ...(split ? [hint('몇 번인지는 배치 바꾸기에서 물건을 누르면 나옵니다.')] : []),
    ...(react.length ? [hint(`✨ 모양이 반응합니다: ${react.map((k) => main(pack).takes[k]).join(', ')}`)] : [...FEATURES.values()].some((f) => suits(pack, f).length) ? [hint('✨ 가 붙은 기능을 고르면 모양도 반응합니다.')] : []),
    ...on.map((f) => { // 붙은 기능의 옵션과 가이드는 기능 메뉴에 있다. 여기서는 설명과 가는 단추만
      const go = el('button', { type: 'button', id: 'go-' + f.id, className: 'linkbtn', textContent: '기능 설정 보기', ariaLabel: `${f.name || f.id}: 기능 설정 보기` });
      go.addEventListener('click', () => { show('feats', f.id); list.querySelector('[aria-current="true"]')?.focus(); });
      return el('div', { className: 'feat' }, ...(split ? [el('b', { textContent: f.name || f.id })] : []), ...(f.desc ? [hint(f.desc)] : []), el('p', { className: 'guide' }, go));
    }));
}
function paintLinks() { // 연결 칸만 다시 만든다. 개수 단추와 스위치는 그대로라 초점이 안 풀린다
  $('setLinks')?.replaceChildren(...linkBox(picks.items));
}
function paintSkinBtn() { const own = [...FEATURES.values()].filter((f) => f.inSettings); $('skinBtn').hidden = own.length > 0 && own.every((f) => OFFICE.usable(f.id)); } // 오브젝트를 눌러서 열 수 있으면 숨긴다 (12-22 사용자)
function atRow(f) { // 기능 메뉴: 이 기능을 붙일 곳. 아이템 메뉴의 "누르면" 과 같은 연결을 반대쪽에서 고른다
  const sel = el('select', { id: 'featAt' }, el('option', { value: '', textContent: '안 붙임' })), now = OFFICE.where(f.id) || '';
  const ts = installed().filter(main).flatMap((p) => (OFFICE.isSplit(p) ? OFFICE.copies(p).map((n) => `${p}-${n}`) : [p])).filter(OFFICE.isTarget), good = (t) => suits(OFFICE.packOf(t), f).length > 0;
  for (const t of ts.sort((a, b) => good(b) - good(a))) { const had = OFFICE.linked(t); sel.append(el('option', { value: t, textContent: `${good(t) ? '✨ ' : ''}${OFFICE.targetName(t)}${had && had !== f ? ` (지금: ${had.name || had.id})` : ''}` })); } // 모양이 반응하는 것부터
  sel.value = now; openByKey(sel);
  sel.addEventListener('change', () => {
    const to = sel.value, lost = to && OFFICE.linked(to), job = to ? OFFICE.link(to, f.id) : OFFICE.link(now, '');
    paintMenu(); paintSkinBtn(); markList(); paintPane(); saved(job, lost ? freedNote([lost.name || lost.id]) : ''); $('featAt').focus();
  });
  return el('label', { className: 'swrow' }, el('span', { textContent: '붙인 곳' }), sel);
}
function paintFeat(feat) {
  const f = FEATURES.get(feat), box = (title, ...kids) => el('fieldset', { className: 'opts' }, el('legend', { textContent: title }), ...kids), p = (className, textContent) => el('p', { className, textContent });
  if (!feat) return pane.replaceChildren(p('none', '설치된 기능이 없어요.'));
  if (!f) return pane.replaceChildren(el('h3', { textContent: feat }), p('none', '오류가 나서 빠졌어요. 새로고침해도 그대로면 이 기능의 코드를 고쳐야 합니다.'));
  const gives = Object.entries(f.gives || {});
  pane.replaceChildren(el('h3', { textContent: `${f.icon || '🔗'} ${f.name || f.id}` }), p('desc', f.desc || ''), box('연결', atRow(f)),
    box('아이템에 알려 주는 값', gives.length ? el('ul', { className: 'gives' }, ...gives.map(([k, what]) => el('li', {}, el('code', { textContent: k }), ' ' + what))) : p('none', '없음. 어디에 붙여도 모양은 그대로이고, 누르면 열립니다.')),
    box('옵션', ...(f.options?.length ? optionRows(f) : [p('none', '조정할 옵션이 없어요.')])), ...(hasGuide(f) ? [el('p', { className: 'guide' }, guideBtn(f))] : []));
  if (f.options?.length) paintReset(f);
}
function paintPane() { msg.textContent = ''; KINDS[kind].paint(picks[kind]); }
function paintItem(pack) {
  if (!pack) return pane.replaceChildren(el('p', { className: 'none', textContent: '설치된 아이템이 없어요.' }));
  const o = main(pack);
  if (!o) return pane.replaceChildren(el('h3', { textContent: pack }), el('p', { className: 'none', textContent: '오류가 나서 빠졌어요. 새로고침해도 그대로면 이 오브젝트의 코드를 고쳐야 합니다.' }));
  const sw = el('input', { type: 'checkbox', className: 'sw', role: 'switch', checked: isOn(pack), ariaLabel: `${o.name || pack} 사용` });
  const opts = el('fieldset', { className: 'opts', disabled: !isOn(pack) }, el('legend', { textContent: '옵션' }));
  sw.addEventListener('change', () => { saved(OFFICE.turn(pack, sw.checked)); opts.disabled = !sw.checked; markList(); paintMenu(); paintSkinBtn(); });
  opts.append(...countRow(pack), ...(o.options?.length ? optionRows(o) : MANY.has(pack) ? [] : [el('p', { className: 'none', textContent: '조정할 옵션이 없어요.' })]));
  pane.replaceChildren(el('label', { className: 'swrow top' }, el('h3', { textContent: o.name || pack }), sw), el('div', { className: 'stagebox' }, look(pack)), el('p', { className: 'desc', textContent: o.desc || '' }), opts, el('div', { id: 'setLinks' }));
  if (o.options?.length) paintReset(o); paintLinks();
}
addEventListener('DOMContentLoaded', () => BOOT.push((async () => { // 설치하거나 지우고 새로고침한 뒤: 보던 마켓 항목을 다시 연다
  let k = null; try { k = sessionStorage.getItem('office.market'); sessionStorage.removeItem('office.market'); } catch {} if (!k) return;
  takeMarket(await fetch('/market', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null), () => null)); if (!market || document.querySelector('dialog[open]')) return;
  shelf = k.split('/')[0]; show('market', inMarket(k) && k); dlg.showModal();
})()));
$('setBtn').addEventListener('click', () => { show(kind); dlg.showModal(); }); // 마지막에 보던 종류로
$('skinBtn').addEventListener('click', () => { dlg.close(); $('skinDlg').showModal(); }); // 테마 고르기 (05). 먼저 닫아야 꾸미기 창을 닫을 때 초점이 톱니바퀴로 돌아간다
OFFICE.on('linksBack', () => { paintMenu(); paintSkinBtn(); if (dlg.open) { markList(); paintPane(); } }); // 배치 바꾸기에서 연결을 취소했거나 배치를 초기화했다 (10)
addEventListener('DOMContentLoaded', paintMenu); // 오브젝트 스크립트가 다 등록한 뒤
}
