// 고양이 오브젝트 (12-22 본체 office/04-pets.js 에서 떼어 냄). 이 폴더를 지우면 고양이·털실·밥그릇·방석·창밖 새가 다 사라진다.
// 하는 일: 자기, 식빵, 털 고르기, 기지개, 하품, 창가에서 새 구경, 털실 놀이, 우다다, 직원에게 부비기, 책상 위 점령, 밥 먹기,
// 징징이 노려보기·괄괄이 피해 숨기, 불 꺼지면 유령 쫓기, 탈것(rideable) 타기. 누르면 "냐~" 하고 하트, 쉬는 직원이 쓰다듬으러 온다.
// 본체에서 쓰는 것: R T deco SK LINES now light people desks sessions WINDOWS jjNow ggNow fusion A_BOT stepTo
// 다른 오브젝트는 이름 대신 능력으로: 탈것은 OFFICE.find('rideable'), 어둠 속에 떠다니는 것은 OFFICE.find('phantom') (유령 등)
'use strict'; // { } 안의 함수가 전역으로 새지 않게 (다른 오브젝트와 이름이 겹쳐도 괜찮다)
{
const ride = () => OFFICE.find('rideable')[0]?.rideable; // 탈것 (로봇 청소기 등. 없으면 undefined)
const phantoms = () => OFFICE.find('phantom').map((o) => o.phantom); // 어둠 속에 떠다니는 것 전부 (유령 등. 없으면 빈 목록)
let me = null; // 아래에서 OFFICE.add 한 고양이 (탈것의 rider 로 넣는다)
const cushion = OFFICE.add({ id: 'cat-cushion', place: { name: '고양이 방석', x: 210, y: 174, w: 34, h: 12, block: false }, y: () => -1, draw: drawCushion }); // 바닥에 깔린 것이라 맨 먼저 그리고, 밟고 지나가도 된다
const bowl = OFFICE.add({ id: 'cat-bowl', place: { name: '고양이 밥그릇', x: 201, y: 170, w: 7, h: 3 }, y: () => bowl.at.y - 1, draw: drawBowl });
const bed = () => [cushion.at.x + 18, cushion.at.y - 6]; // 방석 가운데
const cat = { x: 228, y: 168, z: 0, path: [], speed: 22, state: 'sleep', until: now + 15000, dir: 1, jump: 0, then: null, n: 0, desk: null, say: null };
const yarn = { x: 150, y: 140, vx: 0, vy: 0, spin: 0 };
const hearts = []; // { x, y, born }
let bird = null; // 창밖을 지나가는 새 { y, wx, born }. 창가에서 구경할 때 부른다
function catGo(x, y, then, speed = 22) { cat.path = [[x, y]]; cat.state = 'walk'; cat.then = then; cat.speed = speed; cat.z = 0; cat.desk = null; }
function catStep(t, st) { // t 쪽으로 st 만큼 (물건을 돌아서). 더 갈 수 없으면 true
  const x0 = cat.x, there = stepTo(cat, t, st);
  if (Math.abs(cat.x - x0) > .01) cat.dir = cat.x < x0 ? -1 : 1;
  return there;
}
function catDo(state, ms) { cat.state = state; cat.until = now + ms; }
function catHeart(x, y) { hearts.push({ x, y, born: now }); }
function catMeow(text = rnd(LINES.cat.meow)) { cat.say = { text, until: now + 1600 }; }
function catNext() { // 다음에 할 일 고르기
  cat.chasing = false; cat.hiding = false;
  if (ggNow() || fusion) { cat.hiding = true; return catGo(...bed(), () => catDo('hide', 3000), 80); } // 괄괄이가 무서워서 쿠션으로 도망가 덜덜
  const jj = jjNow();
  if (jj) { // 징징이가 처치될 때까지: 붙지 않고 떨어진 채로 노려보다가 하악질 (번갈아)
    cat.chasing = true;
    const face = () => { cat.dir = cat.x < jj.x ? 1 : -1; };
    const hiss = () => { face(); cat.jump = .6; catMeow(rnd(LINES.cat.hiss)); catDo('hiss', 1800 + Math.random() * 1500); cat.hissed = true; };
    const d = Math.hypot(cat.x - jj.x, cat.y - jj.y - 1);
    if (d >= 20 && d <= 50) { if (cat.hissed) { cat.hissed = false; face(); return catDo('sit', 1200 + Math.random() * 1500); } return hiss(); }
    let side = cat.x < jj.x ? -1 : 1, tx = jj.x + side * 30;
    if (tx < 12 || tx > 312) { side = -side; tx = jj.x + side * 30; }
    return catGo(Math.min(312, Math.max(12, tx)), Math.min(172, Math.max(62, jj.y + 1)), hiss, 60);
  }
  const ph = phantoms();
  if (ph.length && light < .3 && Math.random() < (CHATTY ? .9 : .45)) { // 불 꺼진 사무실: 고양이 눈엔 유령이 보인다 (12-04 사용자). 한 마리 골라 쫓아다니며 폴짝폴짝
    cat.spook = rnd(ph); cat.state = 'spook'; cat.until = now + 10000 + Math.random() * 8000; cat.z = 0; cat.desk = null; cat.jump = .5; cat.paw = false;
    return catMeow(rnd(LINES.cat.startle));
  }
  const r = Math.random(), sitters = people.filter((p) => p.atSeat && p.desk && !p.gone);
  const rd = ride();
  if (r < .07 && rd?.docked && sessions.size) { // 가끔 쉬고 있는 탈것(로봇 청소기 등)에 올라타서 같이 나간다
    return catGo(rd.x, rd.y, () => {
      if (!rd.docked || Math.hypot(rd.x - cat.x, rd.y - cat.y) > 20) return catDo('sit', 3000); // 걸어오는 사이 나갔거나 옮겨졌다 (곧장 가면 방을 가로질러 가구를 뚫는다)
      cat.path = [[rd.x, rd.y + .5, true]]; cat.state = 'walk'; cat.then = catBoard; // true: 마지막 한 걸음은 곧장
    });
  }
  if (r < .14 && rd?.moving) { cat.state = 'hop'; cat.until = now + 8000; return; } // 청소 중인 청소기를 쫓아가 올라탄다
  if (r < .16) return catGo(...bed(), () => catDo('sleep', 12000 + Math.random() * 20000));
  if (r < .27) return catGo(30 + Math.random() * 200, 64 + Math.random() * 100, () => catDo(rnd(['loaf', 'sit']), 6000 + Math.random() * 9000));
  if (r < .37) return catDo('groom', 4000 + Math.random() * 3000);
  if (r < .42) return catDo('stretch', 1800);
  if (r < .46) return catDo('yawn', 1400);
  if (r < .56) { const w = rnd(WINDOWS); return catGo(w + 15, 52, () => { catDo('watch', 9000); bird = { y: 14 + Math.random() * 10, wx: w, born: now }; }); }
  if (r < .66) return catGo(yarn.x - 5, yarn.y, () => { cat.dir = 1; cat.n = 3; catDo('bat', 700); });
  if (r < .72) { cat.n = 5; return zoom(); }
  if (r < .82 && sitters.length) { const p = rnd(sitters); return catGo(p.x + 7, p.y + 1, () => { cat.dir = -1; catDo('rub', 3500); catHeart(cat.x, cat.y - 8); }); }
  if (r < .90 && desks.length) {
    const d = rnd(desks);
    return catGo(d.cx - 4, d.top + 13, () => {
      if (!desks.includes(d) || Math.hypot(d.cx - 4 - cat.x, d.top + 13 - cat.y) > 20) return catDo('sit', 1500); // 걸어오는 사이 없어졌거나 옮겨졌다
      cat.x = d.cx - 4; cat.y = d.top + 13; cat.desk = d; cat.z = 12; cat.jump = .5; catDo('loaf', 8000 + Math.random() * 8000);
      const o = d.owner; if (o && !o.gone) setTimeout(() => o.say(rnd(LINES.staff.catOnDesk)), 900);
    });
  }
  return catGo(bowl.at.x + 10, bowl.at.y,() => { cat.dir = -1; catDo('eat', 5000); });
}
function catBoard() { // 탈것 앞에 도착: 아직 쉬고 있으면 올라타고, 곧 나가게 한다
  const rd = ride();
  if (!rd?.docked) return catDo('sit', 3000);
  cat.jump = .5; catMeow('냥~'); catDo('ride', 180000); cat.rode = false; rd.rider = me;
  rd.start?.();
}
function catRide() { // 타는 중: 탈것 위에 붙어 다니다가, 탈것이 돌아와 쉬거나 시간이 다 되면 내린다
  const rd = ride();
  if (!rd) { cat.z = 0; return catDo('sit', 2000); } // 탈것이 지워졌으면 그 자리에
  if (!rd.docked) cat.rode = true;
  cat.x = rd.x; cat.y = rd.y + .5; cat.z = 3; // y 를 조금 크게: 탈것 다음에 그린다
  if (rd.dir === 'left') cat.dir = -1; else if (rd.dir === 'right') cat.dir = 1;
  if (!(cat.rode && rd.docked) && now < cat.until) return;
  if (rd.rider === me) rd.rider = null;
  cat.z = 0; cat.jump = .5; catMeow(rnd(LINES.cat.land)); cat.y += 3;
  catDo('sit', 2000);
}
function zoom() { // 우다다
  if (cat.n-- <= 0) return catDo('sit', 3000);
  catGo(20 + Math.random() * 220, 60 + Math.random() * 110, zoom, 75);
}
function updateCat(dt) {
  if (cat.desk && !desks.includes(cat.desk)) { cat.desk = null; cat.z = 0; cat.jump = .5; catDo('sit', 1500); } // 올라가 있던 책상이 없어졌다: 바닥으로
  const rd = ride();
  if (rd?.rider === me && cat.state !== 'ride') rd.rider = null; // 타는 중에 탈것이 꺼졌다 켜졌으면 빈자리로
  if (cat.jump > 0) cat.jump = Math.max(0, cat.jump - dt * 2);
  const jj = jjNow();
  if (ggNow() && !cat.hiding && cat.state !== 'walk') { cat.until = 0; cat.n = 0; } // 괄괄이가 오면 바로 도망
  if (jj && !cat.chasing && cat.state !== 'walk') { cat.until = 0; cat.n = 0; } // 징징이가 오면 하던 일(잠, 털실 등)을 멈추고 바로 출동
  if (jj && cat.chasing && cat.state !== 'walk') { // 징징이가 너무 다가오거나 멀어지면 자리를 옮긴다
    const d = Math.hypot(cat.x - jj.x, cat.y - jj.y - 1);
    if (d < 16 || d > 60) cat.until = 0;
  }
  for (let i = hearts.length - 1; i >= 0; i--) if (now - hearts[i].born > 1500) hearts.splice(i, 1);
  if (cat.state === 'ride') return catRide();
  if (cat.state === 'hop') { // 달리는 탈것 쫓아가기: 닿으면 폴짝 올라타고, 8초 안에 못 잡으면 포기
    const rd = ride();
    if (!rd?.moving || now > cat.until) return catDo('sit', 2500);
    const dx = rd.x - cat.x, dy = rd.y + .5 - cat.y, d = Math.hypot(dx, dy), st = 60 * dt;
    if (d > 3) return void catStep({ x: rd.x, y: rd.y + .5 }, st);
    cat.jump = .5; catMeow('냥!'); catDo('ride', 180000); cat.rode = true; rd.rider = me; return;
  }
  if (cat.state === 'spook') { // 유령 쫓기: 유령 발밑까지 달려가서 앞발을 휘두르며 폴짝. 유령은 둥둥 떠서 절대 안 잡힌다. 불이 켜지거나 유령이 없어지면 "어디 갔지?"
    const k = cat.spook;
    if (light > .5 || now > cat.until || !phantoms().includes(k)) { cat.paw = false; catMeow(rnd(LINES.cat.pawStop)); return catDo('sit', 2500); }
    const tx = Math.min(312, Math.max(12, k.x)), ty = Math.min(172, Math.max(62, k.y));
    const d = Math.hypot(tx - cat.x, ty - cat.y); cat.speed = 55;
    cat.paw = d <= 7 || catStep({ x: tx, y: ty }, 55 * dt); // 유령 발밑이 막혀 있으면 갈 수 있는 데서 휘두른다
    if (!cat.paw) return;
    if (!cat.jump && now > (cat.pawAt || 0)) { cat.jump = 1; cat.pawAt = now + 600 + Math.random() * 900; if (Math.random() < .35) catMeow(rnd(LINES.cat.paw)); }
    return;
  }
  // 털실 공: 굴러가다 멈춤
  yarn.x += yarn.vx * dt; yarn.y += yarn.vy * dt; yarn.vx *= Math.pow(.25, dt); yarn.vy *= Math.pow(.25, dt); yarn.spin += Math.abs(yarn.vx) * dt;
  yarn.x = Math.min(312, Math.max(12, yarn.x)); yarn.y = Math.min(172, Math.max(62, yarn.y));
  if (cat.state === 'walk') {
    const [tx, ty, leap] = cat.path[0], st = cat.speed * dt; let there;
    if (leap) { const dx = tx - cat.x, dy = ty - cat.y, d = Math.hypot(dx, dy); there = d <= st; if (there) { cat.x = tx; cat.y = ty; } else { cat.x += dx / d * st; cat.y += dy / d * st; } }
    else there = catStep({ x: tx, y: ty }, st);
    if (there) { cat.path.shift(); if (!cat.path.length) { const f = cat.then; cat.then = null; f ? f() : catDo('sit', 4000); } }
    return;
  }
  if (cat.state === 'bat' && now > cat.until) { // 털실을 툭 치고 쫓아감
    yarn.vx = (cat.dir || 1) * (40 + Math.random() * 50); yarn.vy = (Math.random() - .5) * 60;
    catDo('sit', 99999);
    if (--cat.n > 0) setTimeout(() => catGo(yarn.x - 5 * Math.sign(yarn.vx || 1), yarn.y, () => catDo('bat', 600), 45), 500);
    else cat.until = now + 3000;
    return;
  }
  if (now > cat.until) { if (cat.desk) { cat.z = 0; cat.desk = null; cat.jump = .5; } catNext(); }
}
function petCat() { cat.jump = .6; catMeow(); catHeart(cat.x, cat.y - cat.z - 9); if (cat.state === 'sleep') catDo('yawn', 1400); }
function drawBird() { // 창밖 새
  if (!bird) return;
  const k = (now - bird.born) / 4000;
  if (k > 1) { bird = null; return; }
  const x = Math.round(bird.wx + k * 30), y = Math.round(bird.y + Math.sin(k * 20) * 2), flap = Math.floor(now / 150) % 2;
  R(x, y, 2, 1, '#3a3a4a'); R(x - 1, y - flap, 1, 1, '#3a3a4a'); R(x + 2, y - flap, 1, 1, '#3a3a4a');
}
function drawYarn() {
  const x = Math.round(yarn.x), y = Math.round(yarn.y), k = Math.floor(yarn.spin / 3) % 2;
  g.globalAlpha = .2; R(x - 2, y, 5, 1, '#000'); g.globalAlpha = 1;
  R(x - 2, y - 4, 4, 4, '#e2574c'); R(x - 1, y - 5, 2, 1, '#e2574c'); R(x - 1, y - 4 + k, 2, 1, '#ff8a80'); R(x + 2, y - 1, 2, 1, '#e2574c');
}
function drawBowl() { const { x, y } = bowl.at; R(x, y - 2, 7, 2, '#5b8de4'); R(x + 1, y - 3, 5, 1, '#c98b4a'); }
function drawCatTop() { // 고양이 위에 뜨는 것: 자는 z, 하트, 대사 (할로윈 테두리 안에 넣으면 여기에도 테두리가 생겨서 따로 그린다)
  const x = Math.round(cat.x), y = Math.round(cat.y - cat.z - Math.sin(cat.jump * Math.PI) * 6);
  if (cat.state === 'sleep' && !cat.jump && !RM.matches) { const k = (now / 1100) % 1; g.globalAlpha = 1 - k; T('z', x + 4 + k * 2, y - 7 - k * 4, '#9ab', 11); g.globalAlpha = 1; }
  for (const h of hearts) { // 하트가 위로 떠오름
    const k = (now - h.born) / 1500, h2x = Math.round(h.x + Math.sin(k * 6) * 2), h2y = Math.round(h.y - k * 12);
    g.globalAlpha = Math.max(0, 1 - k); R(h2x - 1, h2y, 1, 1, '#ff6b8a'); R(h2x + 1, h2y, 1, 1, '#ff6b8a'); R(h2x - 1, h2y + 1, 3, 1, '#ff6b8a'); R(h2x, h2y + 2, 1, 1, '#ff6b8a'); g.globalAlpha = 1;
  }
  if (cat.say && now < cat.say.until) { // 검정 글씨 + 얇은 흰 테두리 (밝은 바닥·어두운 할로윈 바닥 둘 다 보이게)
    g.font = `700 ${13 * TS}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)';
    g.strokeText(cat.say.text, x * S, (y - 12) * S); T(cat.say.text, x, y - 12, '#111111', 13 * TS);
  }
}
function drawCat() {
  if (SK.catGlow && !drawCat.inner) { // 테마 catGlow: 어두운 바닥에 묻히는 고양이(할로윈 검은 고양이)는 따로 그린 뒤 둘레에 1px 테두리를 두른다
    const cw = 40 * S, ox = (Math.round(cat.x) - 20) * S, oy = (Math.round(cat.y - cat.z) - 30) * S; // 고양이 둘레만 (모자·점프까지)
    const mk = () => Object.assign(document.createElement('canvas'), { width: cw, height: cw });
    const A = drawCat.a ||= mk(), B = drawCat.b ||= mk(), a = A.getContext('2d'), b = B.getContext('2d'), old = g;
    a.setTransform(1, 0, 0, 1, -ox, -oy); a.clearRect(ox, oy, cw, cw); g = a; drawCat.inner = true;
    try { drawCat(); } finally { drawCat.inner = false; g = old; }
    b.globalCompositeOperation = 'copy'; b.drawImage(A, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = SK.catGlow; b.fillRect(0, 0, cw, cw); b.globalCompositeOperation = 'source-over';
    g.globalAlpha = .75; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(B, ox + dx * S, oy + dy * S); g.globalAlpha = 1;
    g.drawImage(A, ox, oy); drawCatTop(); return;
  }
  const t = now / 1000, x = Math.round(cat.x) + (cat.state === 'hide' && !RM.matches ? Math.floor(now / 60) % 2 : 0), base = Math.round(cat.y), y = Math.round(cat.y - cat.z - Math.sin(cat.jump * Math.PI) * 6);
  const [c, d, EY] = SK.cat || ['#f0a35a', '#c97b3a', '#2b2235'], f = cat.dir, /* 테마 cat: [몸, 무늬, 눈] */ hx = f > 0 ? x + 2 : x - 5, st = cat.state === 'spook' && cat.paw ? 'bat' : cat.state; // 유령 밑에서는 앞발 휘두르는 자세
  if (!cat.z) { g.globalAlpha = .2; R(x - 4, base, 8, 1, '#000'); g.globalAlpha = 1; }
  let H0 = null; // 머리 자리 { x, y, w, nose }: 크리스마스 스킨의 루돌프 뿔·코를 얹는 데 쓴다
  const side = (yy) => [f > 0 ? hx + 3 : hx - 1, yy];
  if (st === 'sleep' && !cat.jump) {
    H0 = { x: x + 1, y: y - 4, w: 3, nose: [x + 4, y - 3] };
    R(x - 4, y - 3, 8, 3, c); R(x - 3, y - 4, 6, 1, c); R(x - 2, y - 3, 1, 1, d); R(x + 1, y - 3, 1, 1, d);
    R(x - 4, y - 1, 3, 1, d); R(x + 2, y - 5, 1, 1, c); R(x + 3, y - 5, 1, 1, c);
  } else if (st === 'loaf' || st === 'hide' || st === 'ride') { // 식빵 자세 (숨을 땐 덜덜 떨며 웅크림, 청소기 위에서도)
    H0 = { x: hx, y: y - 6, w: 3, nose: [hx + 1, y - 4] };
    R(x - 3, y - 4, 7, 4, c); R(x - 1, y - 4, 1, 1, d); R(x + 1, y - 4, 1, 1, d);
    R(hx, y - 6, 3, 3, c); R(hx, y - 7, 1, 1, c); R(hx + 2, y - 7, 1, 1, c);
    R(hx, y - 5, 1, 1, EY); R(hx + 2, y - 5, 1, 1, EY);
    R(f > 0 ? x - 4 : x + 4, y - 1, 1, 1, d);
  } else if (['sit', 'groom', 'yawn', 'watch', 'bat', 'eat', 'rub'].includes(st)) { // 앉은 자세
    const back = st === 'watch', lick = st === 'groom' && Math.floor(t * 3) % 2;
    R(x - 2, y - 5, 4, 5, c); R(x - 1, y - 4, 1, 1, d); R(x + 1, y - 3, 1, 1, d);
    const hy = st === 'eat' ? y - 4 : y - 8, ex = st === 'eat' ? (f > 0 ? x + 2 : x - 5) : x - 2;
    R(ex, hy, 4, 3, c); R(ex, hy - 1, 1, 1, c); R(ex + 3, hy - 1, 1, 1, c);
    H0 = { x: ex, y: hy, w: 4, nose: back ? null : [ex + 1, hy + 2, 2] };
    if (!back) {
      if (st === 'yawn') { R(ex + 1, hy + 1, 2, 2, '#b4485c'); R(ex, hy + 1, 1, 1, EY); R(ex + 3, hy + 1, 1, 1, EY); }
      else if (st === 'groom') { R(ex, hy + 1, 1, 1, EY); R(ex + 3, hy + 1, 1, 1, EY); if (lick) { R(ex + 1, hy + 3, 1, 2, c); R(ex + 2, hy + 2, 1, 1, '#ff8fb1'); } }
      else if (st !== 'eat') { R(ex, hy + 1, 1, 1, EY); R(ex + 3, hy + 1, 1, 1, EY); }
    }
    if (st === 'bat') R(f > 0 ? x + 2 : x - 3, y - 3 - Math.floor(t * 8) % 2, 1, 2, c); // 앞발 툭
    const wag = Math.floor(t * (st === 'watch' ? 5 : 2)) % 2; // 창밖 구경 땐 꼬리를 빠르게
    R(x + 2, y - 1, 2, 1, d); R(x + 3 + wag, y - 3, 1, 2, d);
  } else if (st === 'hiss') { // 하악질: 등을 둥글게 세우고 꼬리털을 부풀린 채 앞발을 휘두름
    const swipe = RM.matches ? 0 : Math.floor(t * 8) % 2;
    R(x - 3, y - 4, 1, 4, c); R(x + 2, y - 4, 1, 4, c); R(x - 3, y - 6, 6, 2, c); R(x - 2, y - 7, 4, 1, c); R(x - 1, y - 7, 1, 1, d); R(x + 1, y - 6, 1, 1, d);
    R(hx, y - 6, 3, 3, c); R(hx, y - 7, 1, 1, c); R(hx + 2, y - 7, 1, 1, c); // 머리 (귀를 세움)
    H0 = { x: hx, y: y - 6, w: 3, nose: side(y - 5) };
    R(hx, y - 5, 1, 1, EY); R(hx + 2, y - 5, 1, 1, EY); R(hx + 1, y - 4, 1, 1, '#b4485c'); // 화난 눈 + 벌린 입
    R(f > 0 ? hx + 3 : hx - 1, y - 6 + swipe * 2, 1, 2, c); // 휘두르는 앞발
    const tx = f > 0 ? x - 5 : x + 3;
    R(tx, y - 10, 2, 5, d); R(tx - 1, y - 9, 1, 1, d); R(tx + 2, y - 8, 1, 1, d); // 부풀린 꼬리
  } else if (st === 'stretch') { // 기지개: 앞은 낮게, 엉덩이는 높게
    R(x - 4, y - 3, 8, 2, c); R(x + (f > 0 ? -4 : 1), y - 5, 4, 2, c);
    R(hx, y - 4, 3, 3, c); R(hx, y - 5, 1, 1, c); R(hx + 2, y - 5, 1, 1, c); R(f > 0 ? hx + 2 : hx, y - 3, 1, 1, EY);
    H0 = { x: hx, y: y - 4, w: 3, nose: side(y - 3) };
    R(f > 0 ? x - 5 : x + 4, y - 7, 1, 3, d);
  } else { // 걷기·달리기
    R(x - 3, y - 4, 6, 3, c); R(x - 1, y - 4, 1, 1, d); R(x + 1, y - 4, 1, 1, d);
    const walk = Math.floor(t * (cat.speed > 40 ? 16 : 8)) % 2;
    R(x - 3, y - 1, 1, 1, d); R(x + 2, y - 1, 1, 1, d); if (!walk) { R(x - 2, y - 1, 1, 1, d); R(x + 1, y - 1, 1, 1, d); }
    R(hx, y - 6, 3, 3, c); R(hx, y - 7, 1, 1, c); R(hx + 2, y - 7, 1, 1, c);
    R(f > 0 ? hx + 2 : hx, y - 5, 1, 1, EY);
    const tx = f > 0 ? x - 4 : x + 3, wag = Math.floor(t * 2) % 2;
    R(tx, y - 5 - wag, 1, 2, d);
    H0 = { x: hx, y: y - 6, w: 3, nose: side(y - 5) };
  }
  if (H0) deco('cat', H0); // 테마 고양이 장식 (루돌프 뿔, 마녀 모자, 목도리…). H0 = 머리 자리 { x, y, w, nose }
  if (!drawCat.inner) drawCatTop();
}
function drawCushion() { // 고양이 방석 (테마 cushion 색, cushionTrim 테두리)
  const x = cushion.at.x, y = cushion.at.y - 12;
  g.globalAlpha = .5; R(x, y, 34, 12, SK.cushion || '#e8a0b4'); g.globalAlpha = 1;
  if (SK.cushion) { // 스킨 방석: 테두리 + 무늬
    const trim = SK.cushionTrim || '#ffffff';
    R(x, y, 34, 1, trim); R(x, y + 11, 34, 1, trim); R(x, y, 1, 12, trim); R(x + 33, y, 1, 12, trim);
    for (let i = 7; i < 34; i += 6) for (let j = 3; j < 10; j += 4) R(x + i, y + j, 1, 1, trim);
  }
}

// ───── 등록 ─────
me = OFFICE.add({
  id: 'cat', name: '고양이', icon: '🐱', desc: '자고, 놀고, 직원에게 부빕니다. 굴러다니는 것이 있으면 올라탑니다. 누르면 하트가 나옵니다.',
  y: () => (cat.desk ? cat.desk.top + 12.5 : cat.y),
  update: updateCat,
  draw: drawCat,
  preview() { const was = { ...cat }; Object.assign(cat, { state: 'sit', path: [], z: 0, desk: null, dir: 1, jump: 0, say: null, paw: false }); try { drawCat(); } finally { Object.assign(cat, was); } }, // 설정 창에 보일 모습: 늘 앉은 모습 (자는 모습은 통닭 같다. 12-22 사용자)
  drawWall: drawBird,
  hit: (x, y) => x >= cat.x - 6 && x < cat.x + 6 && y >= cat.y - cat.z - 10 && y < cat.y - cat.z + 1,
  click: petCat,
  visit: () => (['sleep', 'loaf', 'sit', 'groom'].includes(cat.state) && !cat.desk && !cat.path.length // 쉬는 직원이 쓰다듬으러 온다
    ? { x: Math.round(cat.x) - 10, y: Math.round(cat.y), aisle: A_BOT, label: '🐱 고양이 쓰다듬기', going: '고양이한테 가는 중' } : null),
  visited: (p) => { petCat(); p.say('귀여워~'); },
  riderLines: ['고양이 태우고 다니네 ㅋㅋ', '야옹이 출근했어?', '부럽다…'], // 탈것에 타고 있을 때 탈것에 부딪힌 직원이 하는 말
});
OFFICE.add({ id: 'cat-yarn', y: () => yarn.y, draw: drawYarn });
OFFICE.on('moved', ({ id, dx, dy }) => { if (cat.desk ? id === cat.desk.id : id === 'cat-cushion' && ['sleep', 'hide'].includes(cat.state)) { cat.x += dx; cat.y += dy; } }, 'cat'); // 방석에서 자고 있거나 책상에 올라가 있으면 같이 옮겨진다
OFFICE.on('alarm', () => { cat.jump = 1; }, 'cat'); // 경보가 울리면 깜짝
}
