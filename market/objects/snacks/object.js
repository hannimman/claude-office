// 간식 선반 (12-22 본체 office/05-scene.js 에서 떼어 냄). 이 폴더를 지우면 선반만 사라진다. 그냥 귀여움 (늘 가득).
// 벽 어디든 건다 (wall). 빈 벽이 없으면(noRoom) 처음 자리 아래에 한 줄만 건다 (12-22 사용자: 켜 둔 오브제는 보여야 한다). 두 줄은 테마 장식이나 바닥과 겹친다.
// 본체에서 쓰는 것: R
// 처음 1개, 0~10개까지 놓을 수 있다 (12-22)
'use strict';
{
const rows = (o) => { const { x, y } = o.at; return o.noRoom ? [[x + 2, y + 19]] : [[x, y + 4], [x, y + 15]]; }; // 판자 왼쪽 끝
OFFICE.many({
  id: 'snacks', name: '간식 선반', icon: '🍪', desc: '벽에 걸린 간식 선반입니다. 늘 가득 차 있습니다. 자리가 좁으면 한 줄로 걸립니다.',
  start: [{ x: 223, y: 18 }],
  make: () => [{
    wall: { w: 22, h: 16 }, // 두 줄 선반이 차지하는 벽
    y: () => 0, // 가구 중 맨 뒤. drawWall 이 아닌 까닭: 테마 벽 장식보다 앞에 그려야 한다
    draw() {
      const cols = ['#e8785a', '#f2c94c', '#7bc47f', '#b98be8', '#5b8de4'];
      for (const [x, y] of rows(this)) { // 판자 하나에 다섯 개씩
        R(x, y, 22, 1, '#8a6a48');
        cols.forEach((c, i) => { R(x + 1 + i * 4, y - 4, 3, 4, c); R(x + 1 + i * 4, y - 4, 3, 1, '#ffffff88'); });
      }
    },
    under: true, hit(x, y) { return rows(this).some(([rx, ry]) => x >= rx && x < rx + 22 && y >= ry - 4 && y < ry + 1); }, // 기능을 연결하면 눌린다
  }],
});
}
