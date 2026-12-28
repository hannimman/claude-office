// Claude Office 화면 1b: 바닥 (길 찾기 · 놓을 수 있는 자리). 규격서 objects/README.md 4-8, 5
// 바닥을 2픽셀 칸으로 나누고, 가구와 오브젝트가 바닥에 닿는 네모 둘레를 막는다. 사람들은 막히지 않은 칸이면 어디든 지나다닌다.
'use strict';
const CELL = 2, GW = W / CELL, GH = H / CELL, PAD = 3; // PAD: 발 폭의 여유
const FLOOR = { l: 2, r: 318, t: 50, b: 176 }; // 바닥 테두리
const STANDS = WINDOWS.map((x) => [x + 15, 55]); // 직원이 서는 자리(창가): 덮거나 길을 끊으면 안 된다. 오브젝트가 내준 자리(workStands, place.stands)는 whyNot 이 그때그때 더한다
const WALL = { t: 3, b: 41 }; // 벽에 걸 수 있는 높이: 천장 띠 아래, 걸레받이 위
const WALL_KEEP = [{ x: 74, y: 14, w: 20, h: 30 }, ...WINDOWS.map((x) => ({ x: x - 1, y: 8, w: 32, h: 27 }))]; // 벽걸이가 가리면 안 되는 곳: 문, 창문 (창틀 바깥 한 칸은 걸쳐도 된다: 간식 선반의 처음 자리)
const DOORWAY = { x: 72, y: 44, w: 24, h: 18 }; // 문 앞: 아무것도 못 놓는다
let floorVer = 1; // 배치가 바뀔 때마다 1씩 는다
let placing = false; // 배치 모드 (10-place.js). 켜져 있으면 사무실 누르기가 안 된다
const grids = new Map(); // 통과할 오브젝트 id → 막힌 칸(1). 배치가 바뀌면 비운다
const cellOf = (x, y) => Math.min(GH - 1, Math.max(0, Math.floor(y / CELL))) * GW + Math.min(GW - 1, Math.max(0, Math.floor(x / CELL)));
const cellX = (i) => (i % GW) * CELL + 1, cellY = (i) => Math.floor(i / GW) * CELL + 1; // 칸 가운데
const boxOf = (o, at = o.at) => ({ x: at.x, y: o.place ? at.y - o.place.h : at.y, w: slot(o).w, h: slot(o).h }); // place 의 y 는 아래쪽, wall 의 y 는 위쪽
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const blocksWay = (o) => o.place && o.place.block !== false && !o.noRoom; // noRoom: 놓을 자리가 없어 길을 안 막기로 한 것
const placed = () => OFFICE.all().filter(slot); // 바닥에 놓은 것과 벽에 건 것
const standsOf = (o, at = o.at) => [...(o.place?.stands || []), ...(o.seat ? [[o.seat.x, o.seat.enter]] : [])].map(([x, y]) => [at.x + x, at.y + y]).concat(spotsOf(o, at).map((s) => [s.x, s.y])); // 오브젝트가 밝힌 직원이 서는 자리, 의자 입구, 일하러 오는 자리 (place·wall 의 x, y 기준)
function makeGrid(rects) {
  const G = new Uint8Array(GW * GH);
  for (let i = 0; i < G.length; i++) { const x = cellX(i), y = cellY(i), door = x > 78 && x < 90 && y >= 46; if (x < 3 || x > 317 || y > FLOOR.b || (y < FLOOR.t + PAD && !door)) G[i] = 1; }
  for (const r of rects)
    for (let y = Math.max(0, Math.floor((r.y - PAD) / CELL)); y < GH && y * CELL + 1 < r.y + r.h + PAD; y++)
      for (let x = Math.max(0, Math.floor((r.x - PAD) / CELL)); x < GW && x * CELL + 1 < r.x + r.w + PAD; x++)
        if (x * CELL + 1 > r.x - PAD && y * CELL + 1 > r.y - PAD) G[y * GW + x] = 1;
  return G;
}
function floorGrid(pass = '') { // 물건에 둘러싸여 문에서 못 가는 칸도 막힌 것으로 친다: 거기 있던 사람은 나오고, 아무도 거기로 가지 않는다
  if (!grids.has(pass)) { const G = makeGrid(placed().filter((o) => blocksWay(o) && o.id !== pass).map((o) => boxOf(o))); fromDoor(G).forEach((v, i) => { if (!v) G[i] = 1; }); grids.set(pass, G); }
  return grids.get(pass);
}
function nearestFree(G, x, y) { let best = -1, bd = Infinity; for (let i = 0; i < G.length; i++) if (!G[i]) { const d = (cellX(i) - x) ** 2 + (cellY(i) - y) ** 2; if (d < bd) { bd = d; best = i; } } return best; }
const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
// s 칸에서 t 칸까지 가장 짧은 칸 목록 (A*). t 가 막혔거나 못 가면, 갈 수 있는 칸 중 (tx, ty) 에 가장 가까운 칸까지
function searchCells(G, s, t, tx, ty) {
  const cost = new Float32Array(G.length).fill(Infinity), from = new Int32Array(G.length).fill(-1), done = new Uint8Array(G.length);
  const heap = [], gx = t % GW, gy = Math.floor(t / GW), open = !G[t];
  const est = (i) => { if (!open) return 0; const a = Math.abs(i % GW - gx), b = Math.abs(Math.floor(i / GW) - gy); return Math.max(a, b) + (Math.SQRT2 - 1) * Math.min(a, b); };
  const push = (f, i) => { let k = heap.push([f, i]) - 1; while (k) { const u = (k - 1) >> 1; if (heap[u][0] <= heap[k][0]) break; [heap[u], heap[k]] = [heap[k], heap[u]]; k = u; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let k = 0; ;) { let m = k; const l = 2 * k + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top[1]; };
  let best = s, bd = Infinity; cost[s] = 0; push(est(s), s);
  while (heap.length) {
    const i = pop(); if (done[i]) continue; done[i] = 1;
    const d = (cellX(i) - tx) ** 2 + (cellY(i) - ty) ** 2; if (d < bd) { bd = d; best = i; }
    if (i === t) { best = i; break; }
    const x = i % GW, y = Math.floor(i / GW);
    for (const [ax, ay, c] of STEPS) {
      const nx = x + ax, ny = y + ay; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const n = ny * GW + nx; if (G[n] || done[n] || (ax && ay && (G[y * GW + nx] || G[ny * GW + x]))) continue; // 모서리를 스치는 대각선은 안 된다
      const nc = cost[i] + c; if (nc < cost[n]) { cost[n] = nc; from[n] = i; push(nc + est(n), n); }
    }
  }
  const out = []; for (let i = best; i >= 0; i = from[i]) out.push(i); return out.reverse();
}
function straight(G, a, b) { // a 에서 b 까지 곧게 가도 막힌 칸을 안 지나는지
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)); for (let k = 1; k < n; k++) if (G[cellOf(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n)]) return false; return true;
}
// a 에서 b 까지 가로·세로로 한 번만 꺾어 가는 길 (꺾는 점, b). 막혔으면 null. flat: 가로부터 (걷던 방향을 이어 가면 덜 꺾는다)
function elbow(G, a, b, flat) {
  if (Math.abs(a.x - b.x) < .01 || Math.abs(a.y - b.y) < .01) return straight(G, a, b) ? [b] : null;
  const c = [{ x: b.x, y: a.y }, { x: a.x, y: b.y }]; if (!flat) c.reverse();
  const k = c.find((q) => !G[cellOf(q.x, q.y)] && straight(G, a, q) && straight(G, q, b)); return k ? [k, b] : null;
}
const deskAt = (p) => desks.find((d) => d.seat.x === p.x && d.seat.y === p.y);
// 걷는 길: 지날 점 목록. end = 실제로 서게 될 자리(목적지가 막혔으면 옆 빈 칸), goal = 원래 목적지. 의자는 책상 위쪽 입구로 드나든다
// 가로·세로로만 걷는다: 비스듬히 걸으면 도트가 가로 한 칸, 세로 한 칸 따로 움직여 덜덜 떨린다 (12-22 사용자). free: 비스듬히도 간다 (고양이)
function route(f, t, free) {
  const G = floorGrid(f.pass), sd = deskAt(f), td = deskAt(t), made = (p, end) => Object.assign(p, { end, goal: t });
  if (Math.abs(f.x - t.x) < .5 && Math.abs(f.y - t.y) < .5) return made([], { x: f.x, y: f.y }); // 이미 그 자리
  const a = sd ? { x: sd.seat.x, y: sd.seat.aisle } : G[cellOf(f.x, f.y)] ? (({ i }) => ({ x: cellX(i), y: cellY(i) }))({ i: nearestFree(G, f.x, f.y) }) : { x: f.x, y: f.y };
  const b = td ? { x: td.seat.x, y: td.seat.aisle } : { x: t.x, y: t.y };
  const cells = searchCells(G, cellOf(a.x, a.y), cellOf(b.x, b.y), b.x, b.y), last = cells.at(-1);
  if (td && last !== cellOf(b.x, b.y)) console.error('[바닥] 의자까지 길이 없습니다', t); // 놓기 규칙 때문에 생기지 않아야 한다. 그래도 멈추지 않고 곧장 간다
  const stop = td || last === cellOf(b.x, b.y) ? b : { x: cellX(last), y: cellY(last) };
  const pts = [a, ...cells.slice(1, -1).map((i) => ({ x: cellX(i), y: cellY(i) })), stop], out = a.x === f.x && a.y === f.y ? [] : [a];
  for (let k = 0, flat = !sd; k < pts.length - 1;) { // 한 번에 갈 수 있는 데까지. 의자에서 나올 때는 세로로 나왔으니 세로부터
    let j = pts.length - 1, leg; const go = () => (leg = free ? straight(G, pts[k], pts[j]) && [pts[j]] : elbow(G, pts[k], pts[j], flat));
    while (!go() && j > k + 1) j--;
    leg ||= [pts[j]]; out.push(...leg); const e = leg.at(-2) || pts[k]; flat = Math.abs(leg.at(-1).x - e.x) > Math.abs(leg.at(-1).y - e.y); k = j;
  }
  if (td) out.push({ x: t.x, y: t.y });
  if (out.length && Math.hypot(out.at(-1).x - f.x, out.at(-1).y - f.y) < .5 && out.length === 1) return made([], { x: f.x, y: f.y });
  return made(out, td ? { x: t.x, y: t.y } : stop);
}
// 움직이는 것을 쫓거나 정해진 점으로 갈 때: q 를 t 쪽으로 step 만큼 옮긴다. 다 왔으면(더 갈 수 없으면) true. 길은 q.way 에 기억한다
function stepTo(q, t, step) {
  let w = q.way; const moved = w && Math.hypot(w.goal.x - t.x, w.goal.y - t.y);
  if (!w || w.ver !== floorVer || w.x !== q.x || w.y !== q.y || (moved > .5 && (now > w.again || !w.length))) w = q.way = Object.assign(route(q, { x: t.x, y: t.y }, true), { ver: floorVer, again: now + 150 });
  while (w.length) {
    const p = w[0], d = Math.hypot(p.x - q.x, p.y - q.y);
    if (d > step) { q.x += (p.x - q.x) / d * step; q.y += (p.y - q.y) / d * step; break; }
    q.x = p.x; q.y = p.y; step -= d; w.shift();
  }
  w.x = q.x; w.y = q.y; return !w.length && Math.hypot(w.goal.x - t.x, w.goal.y - t.y) <= .5; // 옛 목적지에 다 온 것은 도착이 아니다. 다음 번에 새 길을 찾는다
}
// 놓을 수 있는지. 되면 '', 안 되면 이유. others: 자리가 이미 정해진 다른 것들
function whyNot(o, at, others = placed().filter((q) => q !== o)) {
  const b = boxOf(o, at), hung = !o.place;
  if (hung && (b.x < FLOOR.l || b.x + b.w > FLOOR.r || b.y < WALL.t || b.y + b.h > WALL.b)) return '벽 안에만 걸 수 있어요';
  if (hung && WALL_KEEP.some((q) => overlap(b, q))) return '문·창문은 가릴 수 없어요';
  if (!hung && (b.x < FLOOR.l || b.x + b.w > FLOOR.r || b.y < FLOOR.t || at.y > FLOOR.b)) return '바닥 안에만 놓을 수 있어요';
  if (!hung && overlap(b, DOORWAY)) return '문 앞은 비워 둬야 해요';
  if (others.some((q) => overlap(b, boxOf(q)))) return '다른 물건이 있는 자리예요';
  const mine = standsOf(o, at); if (hung ? !mine.length : o.place.block === false) return '';
  const G = makeGrid([...others.filter(blocksWay).map((q) => boxOf(q)), ...(hung ? [] : [b])]); // 벽걸이는 길을 안 막는다. 앞에 서는 자리만 본다
  const stands = hung ? [] : [...STANDS, ...workStands(), ...others.filter((q) => !q.noRoom).flatMap((q) => standsOf(q))], shut = ([x, y]) => G[cellOf(x, y)];
  if (stands.some(shut)) return '직원이 서는 자리예요';
  if (mine.some(shut)) return `${hung ? '앞' : '옆'}에 직원이 설 자리가 없어요`;
  const seen = fromDoor(G);
  return [...stands, ...mine].every(([x, y]) => seen[cellOf(x, y)]) ? '' : '길이 막혀요';
}
function fromDoor(G) { // 문에서 걸어서 닿는 칸(1)
  const seen = new Uint8Array(G.length), todo = [cellOf(DOOR.x, DOOR.y)]; seen[todo[0]] = 1;
  while (todo.length) { const i = todo.pop(), x = i % GW; for (const n of [x ? i - 1 : -1, x < GW - 1 ? i + 1 : -1, i - GW, i + GW]) if (n >= 0 && n < G.length && !G[n] && !seen[n]) { seen[n] = 1; todo.push(n); } }
  return seen;
}
function syncDesks() { // 책상 목록을 지금 오브젝트에 맞춘다. 같은 책상이면 주인과 머그를 이어 간다. 없어진 책상과 옮겨진 책상에 있던 [사람, 전 자리] 를 돌려준다
  const old = new Map(desks.map((d) => [d.id, d])), moved = [];
  const next = OFFICE.all().filter((o) => o.seat && o.place && !o.noRoom).map((o, i) => {
    const d = old.get(o.id) || { id: o.id, owner: null, mug: MUGS[i % MUGS.length] }, { x, y } = o.at, was = d.seat; old.delete(o.id);
    Object.assign(d, { cx: x + o.place.w / 2, top: y - 13, seat: { x: x + o.seat.x, y: y + o.seat.y, aisle: y + o.seat.enter } });
    if (d.owner && (was.x !== d.seat.x || was.y !== d.seat.y)) moved.push([d.owner, was]);
    return d;
  });
  desks.splice(0, desks.length, ...next);
  return { lost: [...old.values()].filter((d) => d.owner).map((d) => [d.owner, d.seat]), moved };
}
function nearestPlace(o, want, others) { // 놓을 수 있는 가장 가까운 자리. 없으면 null
  const c = [], put = (x, y) => c.push({ x, y, d: Math.hypot(x - want.x, y - want.y) });
  if (o.place) { for (let y = FLOOR.t; y <= FLOOR.b; y += 2) for (let x = FLOOR.l; x <= FLOOR.r; x += 2) put(x, y); } else for (let y = WALL.t; y <= WALL.b - o.wall.h; y++) for (let x = FLOOR.l; x <= FLOOR.r; x++) put(x, y); // 벽은 좁아서 한 칸씩
  const p = c.sort((a, b) => a.d - b.d).find((q) => !whyNot(o, q, others)); return p ? { x: p.x, y: p.y } : null;
}
// 켜져 있는 오브젝트의 자리를 정한다: 사용자가 옮긴 것 먼저(나중에 옮긴 것부터. SETTINGS.place 의 뒤쪽), 그다음 처음 자리(먼저 설치한 것부터. SETTINGS.installed). 못 쓰는 자리면 가장 가까운 쓸 수 있는 자리 (저장은 안 한다)
function settle() {
  const all = placed(), saved = (o) => { const s = SETTINGS.place[o.id]; return Number.isInteger(s?.x) && Number.isInteger(s?.y) && s.x >= 0 && s.x <= W && s.y >= 0 && s.y <= H ? s : null; }, set = [];
  const order = Object.keys(SETTINGS.place), late = (o) => order.indexOf(o.id);
  const packs = Array.isArray(SETTINGS.installed) ? SETTINGS.installed : [], since = (o) => (packs.indexOf(o.pack) + 1) || (o.place ? Infinity : 0), older = (a, b) => (since(a) === since(b) ? 0 : since(a) - since(b)); // 순서를 모르면 등록 순서대로. 폴더 없이 등록한 벽걸이(덧붙이는 기능 우편함)는 먼저 있던 것으로 친다
  for (const o of [...all.filter(saved).sort((a, b) => late(b) - late(a)), ...all.filter((q) => !saved(q)).sort(older)]) {
    const first = { x: slot(o).x, y: slot(o).y }, want = saved(o) || first; o.noRoom = false;
    let at = whyNot(o, want, set) ? null : want;
    if (!at) at = nearestPlace(o, want, set);
    if (!at) { at = first; o.noRoom = true; }
    const was = o.at; o.at = { x: at.x, y: at.y }; set.push(o);
    if (was.x !== at.x || was.y !== at.y) OFFICE.emit('moved', { id: o.id, dx: at.x - was.x, dy: at.y - was.y });
  }
  floorVer++; grids.clear(); const seats = syncDesks();
  if (typeof fixSeats === 'function') fixSeats(seats); // 앉거나 서던 자리가 바뀐 사람 먼저 (06)
  for (const p of typeof people === 'undefined' ? [] : people) p.reroute();
  OFFICE.emit('floorChanged');
}
addEventListener('DOMContentLoaded', settle);
