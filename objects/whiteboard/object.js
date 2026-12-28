// 화이트보드 (12-22 본체 05-scene 에서 떼어 냄). 할 일을 적을 때마다 메모가 는다. 숫자(todoCount)는 본체 것이다.
// 처음 1개, 0~10개까지 놓을 수 있다 (12-22)
'use strict';
{
OFFICE.many({
  id: 'whiteboard', name: '화이트보드', icon: '📝', desc: '직원이 할 일을 정리하러 옵니다. 정리할 때마다 메모가 늘어납니다. 끄면 책상에서 합니다.',
  start: [{ x: 144, y: 9 }],
  make: () => [{
    wall: { w: 34, h: 28 }, work: { kind: 'board', spots: [{ x: 17, y: 46 }] }, // 벽 어디든 건다. 직원은 바닥에 선다
    drawWall() { // 메모 수(todoCount)는 사무실에 하나라 어느 화이트보드나 같다
      const { x, y } = this.at;
      R(x, y, 34, 26, '#9aa0a8'); R(x + 2, y + 2, 30, 22, '#fbfbf7');
      const notes = ['#ffe27a', '#ffb3c7', '#a8e6ff', '#b8f2a8'];
      for (let i = 0; i < Math.min(todoCount, 8); i++) R(x + 4 + (i % 4) * 7, y + 4 + Math.floor(i / 4) * 9, 5, 5, notes[i % 4]);
      if (!todoCount) { R(x + 6, y + 7, 18, 1, '#5b8de4'); R(x + 6, y + 11, 12, 1, '#e8785a'); R(x + 6, y + 15, 15, 1, '#7bc47f'); }
      R(x, y + 26, 34, 2, '#7d838b');
    },
    under: true, hit(x, y) { return x >= this.at.x && x < this.at.x + 34 && y >= this.at.y && y < this.at.y + 28; },
  }],
});
}
