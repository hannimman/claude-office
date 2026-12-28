// 화분 (12-22 본체 office/05-scene.js, 01-floor.js 에서 떼어 냄). 처음 두 개, 0~10개까지 놓을 수 있다. 이 폴더를 지우면 화분만 사라지고 그 자리로 다닐 수 있다.
// 그냥 귀여움. 테마가 화분을 통째로 바꿀 수 있다 (8비트 파리지옥): deco('plant', 테두리)
// 본체에서 쓰는 것: R deco
'use strict';
{
OFFICE.many({
  id: 'plant', name: '화분', icon: '🪴', desc: '사무실 바닥에 놓는 화분입니다.',
  start: [{ x: 88, y: 172 }, { x: 60, y: 146 }],
  make: () => [{
    place: { w: 8, h: 4 },
    y() { return this.at.y; },
    draw() {
      const x = this.at.x + 4, { y } = this.at; // x: 화분 가운데, y: 바닥
      if (deco('plant', { x: x - 4, y: y - 12, w: 8, h: 12 })) return; // 테마가 그렸으면 기본 화분은 안 그린다
      R(x - 3, y - 4, 6, 4, '#c26a3d'); R(x - 2, y - 4, 4, 1, '#d98455'); R(x - 4, y - 9, 3, 4, '#4f9a5a'); R(x + 1, y - 10, 3, 5, '#5fb06a'); R(x - 1, y - 12, 2, 6, '#4f9a5a');
    },
    under: true, hit(x, y) { return x >= this.at.x - 1 && x < this.at.x + 9 && y >= this.at.y - 13 && y < this.at.y + 1; }, // 기능을 연결하면 눌린다
  }],
});
}
