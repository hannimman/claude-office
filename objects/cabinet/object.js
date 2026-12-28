// 서류 캐비닛 (12-22 본체 05-scene 에서 떼어 냄). 직원이 문서를 읽으러 온다(work: read). 처음 3개, 0~10개. 하나도 없으면 책상에서 읽는다. 바닥 어디든 옮긴다 (12-22 사용자: 벽에 기대지 않아도 된다)
'use strict';
{
OFFICE.many({
  id: 'cabinet', name: '서류 캐비닛', icon: '🗄️', desc: '직원이 파일을 읽을 때 와서 서랍을 엽니다. 하나도 없으면 책상에서 읽습니다.',
  start: [{ x: 10, y: 54 }, { x: 28, y: 54 }, { x: 46, y: 54 }], // 원래 사무실대로 셋 (12-23 사용자)
  make: () => [{
    place: { w: 16, h: 4 }, work: { kind: 'read', spots: [{ x: 8, y: 4 }] }, // 직원은 앞에 선다
    y() { return this.at.y; },
    draw() {
      const { x } = this.at, y = this.at.y - 26; // y: 그림 맨 위
      R(x, y, 16, 26, '#8a9a86'); R(x, y, 16, 1, '#a9b8a5'); R(x, y + 25, 16, 1, '#6a7866');
      for (let d = 0; d < 3; d++) { R(x + 1, y + 2 + d * 8, 14, 7, '#7b8b77'); R(x + 6, y + 5 + d * 8, 4, 1, '#e0dacb'); }
      if (people.some((p) => pose(p) === 'read' && p.task.target.src === this.id)) { R(x - 1, y + 10, 18, 8, '#9aaa96'); R(x + 2, y + 8, 12, 3, '#fffdf5'); R(x + 3, y + 7, 3, 1, '#fffdf5'); R(x + 6, y + 13, 4, 1, '#e0dacb'); } // 서랍이 열렸다
      deco('cabinet', { x, y, w: 16, h: 26 });
    },
    under: true, hit(x, y) { return x >= this.at.x - 1 && x < this.at.x + 17 && y >= this.at.y - 28 && y < this.at.y + 1; },
  }],
});
}
