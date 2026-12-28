// Claude Office 화면 1/8: 기본 그리기 · 사무실 배치
// 일반 스크립트(모듈 아님)라 전역을 함께 쓴다. index.html 에 적힌 순서대로 실행되니 순서를 바꾸지 말 것

'use strict';
// ───────── 기본 그리기 ─────────
const W = 320, H = 180, S = 4; // 논리 픽셀 320x180, 4배로 그림 (글자는 실제 해상도로)
const cv = document.getElementById('office');
// 브라우저 우클릭 메뉴는 사무실 그림 위에서만 띄운다. MyGo 0.10.0 으로 올린 뒤 직원 상태 창·터미널에서도 떠서(11-30) 막는다.
// 메뉴만 막는다(preventDefault). 터미널의 우클릭 붙여넣기는 원래 되던 대로 둔다(사용자가 자주 씀. 따로 붙여넣으면 두 번 들어간다)
addEventListener('contextmenu', (e) => { if (!(e.target instanceof Element && e.target.closest('#office, #ovl'))) e.preventDefault(); });
const ctx = cv.getContext('2d');
cv.width = W * S; cv.height = H * S;
let g = ctx; // 지금 그리는 대상 (배경 미리 그리기 때 바뀜)
// 글자 배율: 사무실 칸이 줄어 캔버스가 화면에 원래 크기보다 작게 보이면, 줄어든 만큼 이름표·말풍선 글자만 키운다 (그림은 그대로).
// 그래서 화면에 보이는 글자 크기는 칸 폭과 상관없이 같다 (이름표 12px, 직원 말 15px). 큰 화면에서는 1. 최대 3배
let TS = 1;
// 글자 캔버스(#ovl): 사무실 캔버스 위에 겹쳐 화면 실제 해상도(devicePixelRatio)로 글자만 그린다. 사무실 좌표(캔버스 픽셀)를 그대로 쓰게 변환(OV)을 맞춘다
const ovl = document.getElementById('ovl'), octx = ovl.getContext('2d');
let OV = { k: 1, x: 0, y: 0 };
new ResizeObserver(() => {
  const cw = cv.clientWidth, ch = cv.clientHeight, dpr = devicePixelRatio || 1;
  const s = Math.min(cw / cv.width, ch / cv.height); // object-fit: contain 이라 작은 쪽 비율
  if (!(s > 0)) return;
  TS = Math.min(3, Math.max(1, 1 / s));
  ovl.style.width = cw + 'px'; ovl.style.height = ch + 'px';
  ovl.width = Math.round(cw * dpr); ovl.height = Math.round(ch * dpr);
  OV = { k: s * dpr, x: (cw - cv.width * s) / 2 * dpr, y: (ch - cv.height * s) / 2 * dpr }; // 가운데 맞춤으로 남는 여백만큼 밀기
}).observe(cv);
function onOverlay(f) { const keep = g; g = octx; octx.setTransform(OV.k, 0, 0, OV.k, OV.x, OV.y); try { f(); } finally { g = keep; } }
const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x) * S, Math.round(y) * S, w * S, h * S); };
const FONT = 'system-ui, "Malgun Gothic", sans-serif';
function T(s, x, y, c, size = 13, align = 'center', weight = 700, font = FONT) {
  g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x * S, y * S);
}
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let now = performance.now();
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return h >>> 0; };

// ───────── 테마 (12-22 사용자: 테마를 폴더 하나로 떼어 배포) ─────────
// 규격서: themes/README.md. themes/<이름>/theme.js 가 THEME('이름', {...}) 로 등록한다. 서버가 themes 폴더를 읽어 이 파일 바로 뒤에 불러 준다(index.html 의 <!--THEMES-->).
// 테마 파일은 { } 로 감싸서 자기 상수가 다른 테마와 겹치지 않게 한다. 그리는 함수는 그릴 때 불리니 R·T 같은 전역은 마음대로 써도 된다.
// 색: sw(버튼 색) floor wall stripe brick base sky night moon rug water led cushion cushionTrim cat catGlow · hi(출근 인사) · icon · season(d, md)
// 그림(deco): floor edge window wall floorItems particles hat shabby outfit cat cabinet desk plant (05-scene 의 각 자리 주석 참고)
const SKIN_DEF = { base: { name: '기본', sw: '#8fb0d9' } };
const THEME = (k, def) => { SKIN_DEF[k] = def; };
// 물건에 붙는 장식. 물건은 자기 테두리 b = { x, y, w, h } 를 넘기고, 테마는 그 테두리 기준으로만 그린다(물건을 옮기거나 키워도 따라감).
// 우선순위: 물건 자기 장식(DECO_OWN.물건.테마) > 테마 기본 장식(SK.deco.물건) > 없음. DECO_OWN.물건 = false 면 테마 장식을 받지 않는다.
// ponytail: DECO_OWN 은 아직 비어 있다. 물건을 확장으로 떼어 낼 때 그 확장이 채운다
const DECO_OWN = {};
// 테마 그림은 모두 이걸로 부른다. 테마가 오류를 내도 사무실은 계속 돈다: 그 그림 하나만 끄고 콘솔에 남긴다 (매 프레임 오류가 쌓이지 않게).
// 테마 폴더를 지우면 THEME 이 안 불려 목록에서 빠지고, 고른 테마가 없으면 기본으로 돌아간다(05 skinKey).
function deco(name, b, ...a) {
  const own = DECO_OWN[name];
  if (own === false) return;
  const f = own?.[skinKey] || SK.deco?.[name];
  if (!f) return;
  try { return f(b, ...a); }
  catch (e) { console.error(`[테마 ${skinKey}] ${name} 그림 오류, 끕니다`, e); if (own?.[skinKey] === f) delete own[skinKey]; else delete SK.deco[name]; g.globalAlpha = 1; }
}

// ───────── 오브젝트 (12-22 사용자: 오브젝트를 폴더 하나로 떼어 배포) ─────────
// objects/<이름>/object.js 가 OFFICE.add({...}) 로 등록한다. 서버가 objects 폴더를 읽어 08-main.js 뒤에 불러 준다(index.html 의 <!--OBJECTS-->).
// 방향은 한쪽: 오브젝트는 본체 전역(R, deco, people, LINES …)을 써도 되지만 본체는 오브젝트 이름을 모른다. 다른 오브젝트도 이름 대신 능력으로 찾는다.
// 등록 모양(다 선택): { id, y() 그리는 순서(바닥 y), update(dt), draw(), hit(x, y) 눌렸는지, click() 자기 반응 (창을 여는 일은 기능으로: features/README.md), part(x, y) 여러 개 중 몇 번째를 눌렀는지,
//   drawWall() 벽에 붙은 그림 (가구보다 뒤), drawDark(어두운 정도 0~1) 불이 꺼질 때 어둠 위에 그리는 그림,
//   visit() 쉬는 직원이 찾아올 자리 { x, y, aisle, label, going } 또는 null, visited(p) 도착했을 때,
//   play() 쉬는 직원 둘이 놀 거리 { ms, hello, bye, …할 일 속성 } 또는 null (서는 자리는 place.stands 앞의 둘),
//   rest() 쉬는 직원 혼자 할 거리 { ms, hello, …할 일 속성 } 또는 null (서는 자리는 place.stands 첫째),
//   taskTick(p) 내가 준 할 일을 그 자리에서 하는 동안 매번, taskPose(p) → { hop, left, right } 자세, taskDraw(p, { x, y, by }) 손에 든 것 덧그리기, taskHold 는 같은데 머리보다 뒤에,
//   work 직원이 일하러 오는 자리 { kind: 'read' | 'exec' | 'board', spots: [{ x, y }] } (place 나 wall 이 있으면 그 x, y 기준),
//   그 밖의 능력은 아무 이름이나: 예) rideable(올라탈 수 있음): { x, y, dir, docked, moving, rider, start() } }
// 소식: OFFICE.on('이름', f, id) / OFFICE.emit('이름', 데이터). 본체가 보내는 소식: alarm, moved, floorChanged 와 직원 소식(06 news). 규격서 6장
// 오브젝트가 오류를 내면 그 오브젝트만 빼고 사무실은 계속 돈다 (매 프레임 오류가 쌓이지 않게)
const OBJECTS = new Map(), HEARS = new Map(); // OBJECTS: 지금 켜져 있는 것만
// 설정 (규격서 7장): 서버가 settings.json 을 화면에 심어 준다. 바꾼 값은 하나씩 서버로 보낸다(통째로 보내면 다른 창에서 바꾼 값을 덮어쓴다)
// 모양: { objects: { mouse: { appear: false } }, global: { 'mouse.appear': true }, off: { cat: true }, links: { usage: 'plant' }, features: { usage: { base: 'week' } }, many: { plant: [1, 3] }, split: { cabinet: true } }. 사용자가 바꾼 것만 있다
const SETTINGS = (() => { let s; try { s = JSON.parse(decodeURIComponent(document.querySelector('meta[name="office-settings"]').content)); } catch {} return { ...s, objects: { ...s?.objects }, global: { ...s?.global }, off: { ...s?.off }, place: { ...s?.place }, links: { ...s?.links }, features: { ...s?.features }, many: { ...s?.many }, split: { ...s?.split } }; })();
// 지금 옵션 값을 읽는 함수. 저장된 값이 없거나 이제 없는 선택지면 처음 값. o.box: 저장하는 칸 (objects 오브젝트, features 기능)
const optOf = (o) => (key) => {
  const d = o.options?.find((x) => x.key === key), v = SETTINGS[o.box][o.id]?.[key];
  return d && (d.type === 'radio' ? d.choices.some(([c]) => c === v) : typeof v === 'boolean') ? v : d?.default;
};
const slot = (o) => o.place || o.wall; // 자리를 밝힌 곳: 바닥(place) 또는 벽(wall)
const REGISTERED = new Map(); // 꺼 둔 것까지 등록된 전부 (설정 창이 본다)
let saving = Promise.resolve(true);
const OFFICE = {
  add(o, pack) {
    o.pack = pack || document.currentScript?.src.match(/\/objects\/([^/]+)\//)?.[1] || o.id; // 어느 폴더 것인지. 켜고 끄기는 폴더째. pack: 화면이 다 뜬 뒤에 더할 때 (01-many)
    o.box = 'objects'; o.opt = optOf(o); o.show = (key) => OFFICE.value(o, key); // show: 연결된 기능이 내주는 값 (01-link)
    if (slot(o)) o.at = { x: slot(o).x, y: slot(o).y }; // 지금 자리. settle(01-floor)이 정한다
    REGISTERED.set(o.id, o); if (!SETTINGS.off[o.pack]) OBJECTS.set(o.id, o);
    return o;
  },
  turn(pack, on) { // 폴더째 켜고 끄기. 꺼도 상태는 그대로 두고 그리기·움직이기·능력 찾기에서만 빠진다
    if (on) delete SETTINGS.off[pack]; else SETTINGS.off[pack] = true;
    OBJECTS.clear(); for (const o of REGISTERED.values()) if (!SETTINGS.off[o.pack]) OBJECTS.set(o.id, o); // 다시 담아서 처음 순서를 지킨다
    settle();
    return OFFICE.save(['off', pack], on ? null : true);
  },
  setOpt(o, key, v) { // v 가 null 이면 처음 값으로. 오브젝트와 기능 모두
    const all = SETTINGS[o.box][o.id] = { ...SETTINGS[o.box][o.id] }; // 펼쳐 담기: 저장값이 깨져 객체가 아니어도 쓸 수 있게
    if (v === null) delete all[key]; else all[key] = v;
    (o.box === 'features' ? OFFICE.callF : OFFICE.call)(o, 'onOption', key, o.opt(key));
    return OFFICE.save([o.box, o.id, key], v);
  },
  quietly(f) { OFFICE.quiet = true; try { return f(); } finally { OFFICE.quiet = false; } }, // f 가 바꾸는 것을 화면에만. 적는 것은 나중에 (배치 바꾸기의 저장 단추)
  save(at, v) { if (OFFICE.quiet) return Promise.resolve(true); return saving = saving.then(() => post('/settings', JSON.stringify({ at, v }))).then((r) => r.ok, () => false); }, // 순서대로 하나씩. 저장됐으면 true
  place(o, at) { // 사용자가 옮긴 자리. at 이 null 이면 처음 자리로
    delete SETTINGS.place[o.id]; if (at) SETTINGS.place[o.id] = at; // 지웠다 넣어야 맨 뒤로 간다 (겹치면 나중에 옮긴 것이 우선. settle)
    settle(); return OFFICE.save(['place', o.id], at);
  },
  detach(id) { // 빼기만 한다. 배치를 다시 정해야 하면 true. 한 몸(one: 책상의 의자와 상판)이면 같이 빠진다
    const { one } = REGISTERED.get(id) || {}; let floor = false;
    for (const k of one ? [...REGISTERED.values()].filter((q) => q.one === one).map((q) => q.id) : [id]) {
      const had = OBJECTS.get(k); if (had?.at || had?.work) floor = true;
      OBJECTS.delete(k); REGISTERED.delete(k); for (const fs of HEARS.values()) for (const f of fs) if (f.owner === k && !f.feat) fs.delete(f);
    }
    return floor;
  },
  remove(id) { if (OFFICE.detach(id)) settle(); },
  get: (id) => OBJECTS.get(id),
  all: () => [...OBJECTS.values()],
  find: (able) => [...OBJECTS.values()].filter((o) => o[able]), // 능력으로 찾기: OFFICE.find('rideable')
  on(ev, f, owner) { f.owner = owner; f.feat = typeof FEATURES !== 'undefined' && FEATURES.has(owner) && !REGISTERED.has(owner); /* 듣는 쪽이 기능인지 (01-link) */ if (!HEARS.has(ev)) HEARS.set(ev, new Set()); HEARS.get(ev).add(f); },
  emit(ev, data) { for (const f of HEARS.get(ev) || []) if (f.feat || OBJECTS.has(f.owner) || !REGISTERED.has(f.owner)) /* 꺼 둔 것은 못 듣는다 */ try { f(data); } catch (e) { console.error(`[${f.feat ? '기능' : '오브젝트'} ${f.owner}] ${ev} 소식 처리 오류, 뺍니다`, e); HEARS.get(ev).delete(f); if (f.feat) OFFICE.dropF(f.owner); else if (f.owner) OFFICE.remove(f.owner); } },
  call(o, fn, ...a) { // 오브젝트 함수 부르기 (없으면 undefined, 오류면 그 오브젝트를 뺀다)
    if (!o || typeof o[fn] !== 'function') return;
    try { return o[fn](...a); } catch (e) { console.error(`[오브젝트 ${o.id}] ${fn} 오류, 뺍니다`, e); OFFICE.remove(o.id); g.globalAlpha = 1; }
  },
};

// ───────── 사무실 배치 ─────────
const A_TOP = 56, A_MID = 96, A_BOT = 150; // 복도(가로 이동은 여기서만)
const DOOR = { x: 84, y: 48, aisle: A_TOP };
const WINDOWS = [100, 192];
const desks = []; // 책상 { id, cx, top, seat, owner, mug }: 직원이 앉는 자리(능력 seat)를 밝힌 오브젝트에서 만든다 (01-floor syncDesks). 배열은 바꾸지 않고 고쳐 쓴다
const MUGS = Array.from({ length: 10 }, () => rnd(['#e46a5b', '#5b8de4', '#f2c94c', '#7bc47f'])); // 책상마다 머그 색
const spot = {
  window: () => ({ x: rnd(WINDOWS) + 15, y: 55, aisle: A_TOP }),
};
// 같은 역할(rest, play, visit)을 가진 것 가운데 하나를 골고루 고른다 → [오브젝트, 내준 것] 또는 undefined. 지금 못 내주면(null) 다음 것. 하나뿐이면 난수를 안 쓴다
function offer(role, ok = () => true) {
  const list = OFFICE.find(role).filter(ok);
  while (list.length) { const [o] = list.splice(list.length > 1 ? Math.floor(Math.random() * list.length) : 0, 1), v = OFFICE.call(o, role); if (v) return [o, v]; }
}
// 직원이 일하러 가는 자리는 오브젝트가 내준다 (능력 work). 없으면 자기 책상에서 한다. from: 자리만 다른 종류로 (서브에이전트 출동은 할 일과 자리를 따로 뽑는다)
const spotsOf = (o, at = o.at) => (o.work?.spots || []).map((s) => (at ? { ...s, x: at.x + s.x, y: (o.wall ? o.wall.y : at.y) + s.y } : s)); // 자리(place, wall)가 있으면 그 기준이라 물건을 따라간다. 벽에 높이 걸어도 직원은 바닥에 선다
const workStands = () => OFFICE.find('work').filter((o) => !o.at).flatMap((o) => spotsOf(o).map((s) => [s.x, s.y])); // 자리를 안 밝힌 것만. 나머지는 standsOf(01-floor)
function workAt(p, kind, ms, from = kind) {
  const all = OFFICE.find('work').filter((o) => o.work.kind === from && !o.noRoom).flatMap((o) => spotsOf(o).map((s) => ({ ...s, aisle: A_TOP, src: o.id, at: o.at }))); // at: 그새 물건이 옮겨지면 그만둔다 (02 reroute)
  if (all.length) p.doTask(kind, all.length > 1 ? rnd(all) : all[0], ms); else if (p.seat) p.doTask('type', p.seat, ms);
}
