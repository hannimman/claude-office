// 책상 (12-22 본체 office/05-scene.js, 01-draw.js 에서 떼어 냄). 직원이 앉는 자리(능력 seat)다. 처음 10개, 0~10개까지 놓을 수 있고 없으면 직원은 서서 일한다.
// 상태(주인, 타자, 서류 더미)는 본체가 deskInfo 로 알려 주고 여기서는 그리기만 한다. 누르면 그 직원의 터미널 탭으로 간다(본체 goTerminal). 다른 기능은 붙일 수 없다(locked)
// 본체에서 쓰는 것: R deco now deskInfo drawFlag goTerminal
'use strict';
{
const start = []; for (const y of [85, 129]) for (const x of [96, 124, 152, 180, 208]) start.push({ x, y });
function drawTop(cx, top, { owner: o, on, typing, papers: c, done, mug }) { // cx: 가운데, top: 상판 위
  R(cx - 11, top + 7, 2, 6, '#6b4e30'); R(cx + 9, top + 7, 2, 6, '#6b4e30');
  R(cx - 12, top, 24, 7, '#c79a64'); R(cx - 12, top, 24, 1, '#dcb47e'); R(cx - 12, top + 7, 24, 4, '#8f6a42');
  // 모니터 (화면이 보이게)
  R(cx + 2, top - 9, 11, 8, '#2c2f38'); R(cx + 6, top - 1, 3, 1, '#2c2f38');
  R(cx + 3, top - 8, 9, 6, on ? '#1f3350' : '#15171c');
  if (on) {
    const k = typing ? Math.floor(now / (typing === 'fast' ? 140 : 500)) : 0, cols = ['#7cffb0', '#5fd6ff', '#ffcf5a', '#ff8fb1'];
    for (let i = 0; i < 4; i++) R(cx + 4, top - 7 + i * 1.5, 2 + ((k + i * 3 + cx) % 6), 1, cols[(i + k) % 4]);
  }
  R(cx - 7, top + 2, 8, 2, '#ece8de'); // 키보드
  R(cx + 9, top + 2, 2, 2, mug);
  deco('desk', { x: cx - 12, y: top, w: 24, h: 11 }); // 테마 장식 (책상 상판·앞판 테두리 기준)
  if (typing) {
    const f = Math.floor(now / (typing === 'fast' ? 110 : 380)) % 2;
    R(cx - 7 + f, top + 2, 2, 1, o.look.skin); R(cx - 2 - f, top + 2, 2, 1, o.look.skin);
  }
  if (done) drawFlag(cx + 11, top - 16);
  // 서류 더미 = 그 세션의 컨텍스트 사용률. 90% 넘으면 바닥으로 흘러넘친다
  if (c != null) {
    const h = Math.round(Math.min(c, 100) / 100 * 16);
    for (let i = 0; i < h; i++) R(cx - 12 + ((i * 7 + cx) % 3 === 0 ? 1 : 0), top + 1 - i, 4, 1, i % 2 ? '#e6e0d0' : '#fffdf5');
    if (h) R(cx - 11, top + 2 - h, 2, 1, '#9ab0c8'); // 맨 위 장의 글씨
    if (c >= 90) [[-15, 13], [-9, 15], [4, 14], [11, 12], [-3, 16]].forEach(([dx, dy], i) => R(cx + dx, top + dy, 2 + (i % 2), 1, '#fffdf5'));
  }
}
OFFICE.many({
  id: 'desk', name: '책상', icon: '🪑', desc: '직원이 앉아서 일합니다. 책상이 모자라면 서서 일합니다.',
  locked: '터미널 탭으로 가기', start,
  make: () => [{ // 직원이 의자와 상판 사이에 앉아 보이게 둘로 나눠 그린다
    place: { w: 24, h: 19 }, seat: { x: 10, y: -9, enter: -29 }, // 바닥 네모는 의자까지. enter: 의자로 드나드는 위쪽 입구
    y() { return this.at.y - 1; },
    draw() { drawTop(this.at.x + 12, this.at.y - 13, deskInfo(this)); }, // 배치 모드의 미리보기는 at 만 바뀐다
    under: true, hit(x, y) { return x >= this.at.x - 1 && x < this.at.x + 25 && y >= this.at.y - 31 && y < this.at.y + 1; },
    click() { goTerminal(deskInfo(this).owner); },
  }, {
    y() { return this.at.y - 17; },
    draw() { const x = this.at.x + 10, y = this.at.y - 9; R(x - 6, y - 18, 12, 11, '#4d5468'); R(x - 5, y - 17, 10, 2, '#5d6680'); },
  }],
});
}
