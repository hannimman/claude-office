// 커피머신과 커피 탁자 (12-22 본체 office/02-people.js, 05-scene.js 등에서 떼어 냄). 이 폴더를 지우면 커피만 사라진다. 처음에는 사무실 꾸미기(features/theme)가 붙어 있고, 지우면 설정 창에서 바꾼다.
// 쉬는 직원이 가끔 혼자 와서 한 잔 마신다. 옮기면 그림·김·모자·누르는 곳·서는 자리가 모두 따라간다.
// 본체에서 쓰는 것: R g RM now rnd people pose LINES drawHat OBJ
// 처음 1개, 0~10개까지 놓을 수 있다 (12-22)
'use strict';
{
const steam = (x, y) => { // 김. 움직임 줄이기면 없다
  if (RM.matches) return;
  const k = (now / 400) % 3;
  g.globalAlpha = .5; R(x + (Math.floor(k) % 2), y - Math.floor(k * 2), 1, 1, '#ffffff'); g.globalAlpha = 1;
};
OFFICE.many({
  id: 'coffee', name: '커피머신', icon: '☕', desc: '쉬는 직원이 가끔 커피를 마시러 옵니다.',
  start: [{ x: 4, y: 147 }],
  make: () => [{
    place: { w: 26, h: 13, stands: [[13, 3]] }, // stands: 탁자 앞, 마시는 자리
    y() { return this.at.y - 5; },
    drawWall() { // 탁자. 다리가 바닥 네모보다 앞으로 나와서, 사람·쓰레기보다 늘 먼저 그린다 (draw 에서 그리면 옆을 지나는 사람을 덮는다)
      const { x, y } = this.at;
      R(x, y - 7, 26, 3, '#b9a58a'); R(x + 1, y - 4, 2, 7, '#8a7a62'); R(x + 23, y - 4, 2, 7, '#8a7a62');
    },
    draw() { // 커피머신
      const x = this.at.x + 5, y = this.at.y - 19;
      R(x, y, 12, 12, '#444b55'); R(x + 1, y + 1, 10, 3, '#5a636f'); R(x + 8, y + 2, 2, 1, now % 1000 < 500 ? '#ff5050' : '#7a2a2a');
      R(x + 3, y + 6, 6, 4, '#2a2e35'); R(x + 5, y + 8, 2, 2, '#ffffff');
      if (people.some((p) => pose(p) === this.id)) steam(x + 6, y + 6); // 할 일 이름 = 이 커피머신의 id
      drawHat(OBJ, x + 1, y, false); // 스킨 모자를 커피머신에도
    },
    rest: () => ({ ms: 5000, hello: Math.random() < .25 ? rnd(LINES.staff.coffeeGripe) : rnd(LINES.staff.coffee), // 4번에 1번은 투덜
      label: '☕ 커피', going: '커피 마시러 가는 중', litter: 'cup' }),
    taskHold(p, { x, by }) { R(x + 8, by + 1, 2, 2, '#ffffff'); R(x + 8, by + 1, 2, 1, '#7a4a2a'); steam(x + 9, by - 1); }, // 손에 든 잔
    under: true, // 누르기: 사람보다 나중에 본다 (앞에 선 직원이 눌려야 한다)
    hit(x, y) { return x >= this.at.x && x < this.at.x + 27 && y >= this.at.y - 21 && y < this.at.y + 3; },
  }],
});
}
