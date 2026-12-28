// Claude Office 화면 1d: 여러 개 놓을 수 있는 오브제. 규격서 objects/README.md 4-9
// 묶음 하나가 '이름-1', '이름-2' … 를 보통 오브젝트로 등록한다. 그래서 놓기 검사·길 찾기·자리 저장·배치 모드가 그대로 된다.
// 이름·옵션·스위치·연결은 묶음에 하나다. 지금 있는 번호는 SETTINGS.many[묶음] 에, 자리는 SETTINGS.place 에 있다.
'use strict';
const MANY = new Map(), MAX_COPIES = 10;
function buildCopy(m, n) { // 하나를 이루는 것들 (등록은 아직). 첫째가 몸통이고 나머지는 그 자리를 따라간다
  const { me, start } = m, id = `${me.id}-${n}`, parts = m.make(n), body = parts[0];
  parts.forEach((o, i) => { o.id = i ? `${id}-${i + 1}` : id; o.one = id; o.opt = me.opt; o.show = (key) => OFFICE.value(o, key); if (me.locked) o.locked = me.locked; if (i) Object.defineProperty(o, 'at', { get: () => body.at }); }); // one: 한 몸 (01-draw detach)
  const k = body.wall ? 'wall' : 'place'; body[k] = { ...body[k], ...(start[n - 1] || start[0]), name: `${me.name || me.id} ${n}` }; body.at = { x: body[k].x, y: body[k].y };
  return parts;
}
const addParts = (m, parts) => { for (const o of parts) OFFICE.add(o, m.me.pack).opt = m.me.opt; }; // 옵션은 묶음 것을 읽는다
function keepCopies(id, list) { // 지금 있는 번호를 적는다. 처음 개수와 같으면 지운다
  const first = MANY.get(id).start.map((_, i) => i + 1), same = list.join() === first.join();
  if (same) delete SETTINGS.many[id]; else SETTINGS.many[id] = list;
  return OFFICE.save(['many', id], same ? null : list);
}
Object.assign(OFFICE, {
  many({ start, make, max = MAX_COPIES, ...head }) {
    const m = { start, make, max: Math.min(max, MAX_COPIES) };
    const me = m.me = OFFICE.add({ preview() { for (const o of buildCopy(m, 0).sort((a, b) => (a.y?.() ?? 0) - (b.y?.() ?? 0))) { o.drawWall?.(); o.draw?.(); } }, ...head, many: true }); // preview: 설정 창에 보일 모습 (0개일 때도 하나)
    m.wall = !!make(1)[0].wall; MANY.set(me.id, m); // wall: 벽 아이템인지 (0개일 때도 설정 창 목록이 안다)
    const old = SETTINGS.place[me.id], first = me.id + '-1'; // 하나짜리였을 때 옮겨 둔 자리를 1번이 한 번만 이어받는다
    if (old) { delete SETTINGS.place[me.id]; const at = SETTINGS.place[first] ??= old; OFFICE.save(['place', first], at).then((ok) => ok && OFFICE.save(['place', me.id], null)); }
    for (const n of OFFICE.copies(me.id)) addParts(m, buildCopy(m, n));
    return me;
  },
  copies(id) { // 지금 있는 번호. 저장된 값이 없거나 깨졌으면 처음 개수
    const v = SETTINGS.many[id], m = MANY.get(id);
    return Array.isArray(v) && v.length <= m.max && new Set(v).size === v.length && v.every((n) => Number.isInteger(n) && n >= 1 && n <= m.max) ? [...v] : m.start.map((_, i) => i + 1);
  },
  isSplit: (pack) => SETTINGS.split[pack] === true && MANY.has(pack), // 기능을 하나하나 따로 붙이는 묶음인지. 아니면 모두 같이
  splitLinks(pack, on) { // 모두 같이 ↔ 따로따로. 가장 앞 번호의 기능 하나를 이어 가고 나머지는 푼다. freed: 풀린 기능 이름
    const have = OFFICE.copies(pack).sort((a, b) => a - b), seen = (on ? [pack] : have.map((n) => `${pack}-${n}`)).map(OFFICE.linked).filter(Boolean), [keep] = seen;
    if (on) SETTINGS.split[pack] = true; else delete SETTINGS.split[pack];
    const jobs = [OFFICE.save(['split', pack], on || null)];
    if (keep) { // 하나도 안 붙어 있으면(0개일 때도) 연결은 건드리지 않는다
      for (const f of FEATURES.values()) { const v = Object.hasOwn(SETTINGS.links, f.id) ? SETTINGS.links[f.id] : f.home; if (f !== keep && typeof v === 'string' && OFFICE.packOf(v) === pack) jobs.push(OFFICE.keepLink(f.id, '')); }
      jobs.push(OFFICE.keepLink(keep.id, on ? `${pack}-${have[0]}` : pack));
    }
    return { freed: seen.slice(1).map((f) => f.name || f.id), saved: Promise.all(jobs).then((r) => r.every(Boolean)) };
  },
  freeCopy(id, n) { // 따로따로인 묶음에서 하나를 빼기 전에 그것의 연결을 푼다. 나중에 같은 번호가 생겨도 저절로 붙지 않게
    if (!OFFICE.isSplit(id)) return [];
    const t = `${id}-${n}`, f = OFFICE.linked(t), first = n === Math.min(...OFFICE.copies(id)); // first: 번호 없는 값(home)은 가장 앞 번호로 읽으니, 앞의 것을 빼면 밀려 있던 것까지 푼다. 안 그러면 다음 번호에 저절로 붙는다
    const waiting = first ? [...FEATURES.values()].filter((q) => (Object.hasOwn(SETTINGS.links, q.id) ? SETTINGS.links[q.id] : q.home) === id).map((q) => q.id) : [];
    return [...new Set([...Object.keys(SETTINGS.links).filter((k) => SETTINGS.links[k] === t), ...(f ? [f.id] : []), ...waiting])].map((k) => OFFICE.keepLink(k, ''));
  },
  copyOf(o) { const k = o && /^(.+)-(\d+)$/.exec(o.id); return k && MANY.has(k[1]) ? { id: k[1], n: +k[2] } : null; },
  addCopy(id, want, n) { // want 에서 가장 가까운 놓을 수 있는 자리에 하나 더. n: 번호 (뺀 것을 되돌릴 때). 다 찼거나 자리가 없으면 null
    const m = MANY.get(id), have = OFFICE.copies(id); n ??= Array.from({ length: m.max }, (_, i) => i + 1).find((k) => !have.includes(k));
    if (!n || have.includes(n) || have.length >= m.max) return null;
    const parts = buildCopy(m, n), o = parts[0]; want = { x: Math.round(want.x), y: Math.round(want.y) }; // 저장은 정수만 받는다
    const at = whyNot(o, want) ? nearestPlace(o, want, placed()) : want; if (!at) return null;
    const jobs = [keepCopies(id, [...have, n].sort((a, b) => a - b))]; delete SETTINGS.place[o.id];
    const first = m.start[n - 1]; if (at.x !== first?.x || at.y !== first?.y) { SETTINGS.place[o.id] = at; jobs.push(OFFICE.save(['place', o.id], at)); } // 이 번호의 처음 자리면 적을 것이 없다
    addParts(m, parts); settle();
    return { o, saved: Promise.all(jobs).then((r) => r.every(Boolean)) };
  },
  async dropCopy(id, n) {
    const oid = `${id}-${n}`, jobs = [...OFFICE.freeCopy(id, n), keepCopies(id, OFFICE.copies(id).filter((k) => k !== n)), OFFICE.save(['place', oid], null)];
    delete SETTINGS.place[oid]; OFFICE.detach(oid); settle();
    return (await Promise.all(jobs)).every(Boolean);
  },
  lastCopy(id, keep) { // 하나 줄일 때 뺄 번호: 비어 있는 것(주인 없는 책상)부터, 그중 나중 번호부터. keep: 남길 번호
    const have = OFFICE.copies(id).filter((n) => n !== keep), idle = have.filter((n) => !desks.find((d) => d.id === `${id}-${n}`)?.owner);
    return (idle.length ? idle : have).at(-1);
  },
  refill() { // 설정(SETTINGS)을 되돌린 뒤 화면을 거기에 맞춘다: 뺐던 것을 다시 만들고, 늘렸던 것을 빼고, 꺼진 것과 켜진 것을 다시 가린다
    for (const [id, m] of MANY) for (let n = 1, have = OFFICE.copies(id); n <= m.max; n++) { const on = REGISTERED.has(`${id}-${n}`); if (on && !have.includes(n)) OFFICE.detach(`${id}-${n}`); else if (!on && have.includes(n)) addParts(m, buildCopy(m, n)); }
    OBJECTS.clear(); for (const o of REGISTERED.values()) if (!SETTINGS.off[o.pack]) OBJECTS.set(o.id, o); settle();
  },
  async resetCopies() { // 개수를 처음으로. 저장된 자리(SETTINGS.place)는 부르는 쪽이 지운다
    const ids = Object.keys(SETTINGS.many), had = new Map([...MANY.keys()].map((id) => [id, OFFICE.copies(id)])), jobs = [];
    for (const [id, m] of MANY) for (const n of had.get(id)) if (n > m.start.length) jobs.push(...OFFICE.freeCopy(id, n));
    SETTINGS.many = {};
    for (const [id, m] of MANY) {
      const old = had.get(id), first = OFFICE.copies(id);
      for (const n of old) if (!first.includes(n)) OFFICE.detach(`${id}-${n}`);
      for (const n of first) if (!old.includes(n)) addParts(m, buildCopy(m, n));
    }
    settle(); return (await Promise.all([...jobs, ...ids.map((id) => OFFICE.save(['many', id], null))])).every(Boolean); // 지운 폴더의 개수도 지운다
  },
});
