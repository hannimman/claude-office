// Claude Office 화면 1c: 기능과 연결. 규격서 features/README.md
// 오브제(모양)와 기능(누르면 열리는 것, 보여 줄 값)을 따로 등록하고 1:1 로 잇는다. 저장은 기능마다 하나: SETTINGS.links[기능] = 오브제 폴더. 없으면 home, 빈 글이면 연결 안 함.
// 오브제는 기능 이름을 모르고 me.show('level') 처럼 값만 읽는다. 기능은 그림을 그리지 않는다.
'use strict';
const FEATURES = new Map();
Object.assign(OFFICE, {
  feature(f) { f.box = 'features'; f.opt = optOf(f); FEATURES.set(f.id, f); return f; },
  callF(f, fn, ...a) { // 기능 함수 부르기. 오류면 그 기능만 뺀다 (OFFICE.call 과 같은 방식)
    if (typeof f?.[fn] !== 'function') return;
    try { return f[fn](...a); } catch (e) { console.error(`[기능 ${f.id}] ${fn} 오류, 뺍니다`, e); OFFICE.dropF(f.id); }
  },
  dropF(id) { FEATURES.delete(id); for (const fs of HEARS.values()) for (const f of fs) if (f.feat && f.owner === id) fs.delete(f); }, // 듣던 소식도 같이
  // 연결 대상: 오브제 폴더('cabinet'), 또는 따로따로로 쓰는 묶음의 하나('cabinet-2'). 따로따로인지는 SETTINGS.split (01-many isSplit)
  targetOf(o) { const k = OFFICE.copyOf({ id: o.one || o.id }); return !k ? o.pack : !OFFICE.isSplit(k.id) ? k.id : `${k.id}-${k.n || Math.min(...OFFICE.copies(k.id))}`; }, // 0번(설정 창 미리보기)은 가장 앞 번호로 친다
  packOf: (t) => OFFICE.copyOf({ id: t })?.id ?? t,
  targetName(t) { const k = OFFICE.copyOf({ id: t }), pack = k ? k.id : t, name = REGISTERED.get(pack)?.name || pack; return k ? `${name} ${k.n}` : name; },
  aim(v) { // 저장된 값이나 home 을 지금 방식에 맞춘다: 모두 같이면 폴더, 따로따로인데 번호가 없으면 가장 앞 번호
    if (typeof v !== 'string') return null;
    const pack = OFFICE.packOf(v); if (!OFFICE.isSplit(pack)) return pack;
    return v !== pack ? v : OFFICE.copies(pack).length ? `${pack}-${Math.min(...OFFICE.copies(pack))}` : null;
  },
  isTarget(t) { const one = OFFICE.copyOf({ id: t }); return [...REGISTERED.values()].some((o) => (one ? o.one : o.pack) === t && o.hit && !o.locked); }, // 누를 수 있는 오브제만 (꺼 둔 것도). locked: 누르면 하는 일이 정해져 있어 바꿀 수 없다 (책상)
  links() { // 연결 대상 → 기능. ponytail: 부를 때마다 계산한다. 기능이 수십 개가 되면 기억해 두기
    const out = new Map(), put = (v, f) => { const t = f && OFFICE.aim(v); if (t && !out.has(t) && OFFICE.isTarget(t)) out.set(t, f); };
    for (const [id, pack] of Object.entries(SETTINGS.links).reverse()) put(pack, FEATURES.get(id)); // 고른 것끼리는 나중 것
    const order = Array.isArray(SETTINGS.installedFeatures) ? SETTINGS.installedFeatures : [], since = (f) => (order.indexOf(f.id) + 1) || Infinity;
    for (const f of [...FEATURES.values()].sort((a, b) => (since(a) === since(b) ? 0 : since(a) - since(b)))) if (!Object.hasOwn(SETTINGS.links, f.id)) put(f.home, f); // home 끼리는 먼저 설치한 것
    return out;
  },
  linked: (t) => OFFICE.links().get(t) || null,
  where: (id) => [...OFFICE.links()].find(([, f]) => f.id === id)?.[0] ?? null,
  usable: (id) => { const t = OFFICE.where(id); return !!t && OFFICE.all().some((o) => o.hit && OFFICE.targetOf(o) === t); }, // 지금 눌러서 열 수 있는지
  value(o, key) { const f = OFFICE.linked(OFFICE.targetOf(o)); return (f && OFFICE.callF(f, key)) ?? null; },
  keepLink(id, v) { delete SETTINGS.links[id]; SETTINGS.links[id] = v; return OFFICE.save(['links', id], v); }, // 지웠다 넣어 맨 뒤로: 고른 것끼리는 나중 것이 이긴다
  async link(t, id) { // 대상에 기능 붙이기. id 가 빈 글이면 떼기만
    const old = OFFICE.linked(t), jobs = [];
    if (old && old.id !== id) jobs.push(OFFICE.keepLink(old.id, ''));
    if (id) jobs.push(OFFICE.keepLink(id, t));
    return (await Promise.all(jobs)).every(Boolean);
  },
  pressable: (o) => !!o.click || !!OFFICE.linked(OFFICE.targetOf(o)),
  press(o, x, y) { // 자기 반응 먼저, 그다음 기능. part: 여러 개짜리에서 몇 번째
    const part = OFFICE.call(o, 'part', x, y); OFFICE.call(o, 'click');
    const f = OFFICE.linked(OFFICE.targetOf(o)); if (f) OFFICE.callF(f, 'open', { part });
  },
});
