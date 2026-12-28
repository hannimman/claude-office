// 정수기 오브젝트 (12-22 본체 office/05-scene.js, 07-panels.js 에서 떼어 냄). 이 폴더를 지우면 정수기만 사라진다.
// 물 높이 = 연결된 기능이 내주는 level (0~1, 물 1칸 = 10%). 처음에는 사용량 보기(features/usage)가 붙어 있다. 값이 없으면 가득.
// 본체에서 쓰는 것: R g RM now SK drawHat OBJ
// 처음 1개, 0~10개까지 놓을 수 있다 (12-22)
'use strict';
{
OFFICE.many({
  id: 'cooler', name: '정수기', icon: '💧', desc: '물통이 얹힌 정수기입니다. 물 높이가 달라집니다.',
  takes: { level: '물 높이' },
  start: [{ x: 35, y: 146 }],
  make: () => [{
    place: { w: 11, h: 6 },
    y() { return this.at.y; },
    draw() {
      const { x, y } = this.at, lv = Math.round((this.show('level') ?? 1) * 10);
      R(x, y - 22, 11, 22, '#e9edf2'); R(x, y - 22, 11, 1, '#ffffff'); R(x + 1, y - 1, 9, 1, '#b9c1cc');
      R(x + 3, y - 16, 2, 2, '#e04848'); R(x + 6, y - 16, 2, 2, '#4878e0'); R(x + 2, y - 10, 7, 5, '#cfd6df');
      g.globalAlpha = .45; R(x + 1, y - 34, 9, 12, '#cfefff'); g.globalAlpha = 1;
      R(x + 1, y - 23 - lv, 9, lv, SK.water || '#5fb8ff'); if (lv) R(x + 1, y - 23 - lv, 9, 1, SK.water ? '#ffffff88' : '#a8dcff'); // 스킨이면 물색도 (할로윈 슬라임 등)
      if (lv && lv < 10 && !RM.matches && Math.floor(now / 1500) % 3 === 0) R(x + 4, y - 25 - Math.floor((now % 1500) / 300), 1, 1, '#ffffffaa'); // 공기 방울
      R(x + 3, y - 36, 5, 2, '#5a8fd0');
      drawHat(OBJ, x + 1, y - 36, false); // 스킨 모자를 물통에도
    },
    under: true, // 누르기: 사람보다 나중에 본다 (앞에 선 직원이 눌려야 한다)
    hit(x, y) { return x >= this.at.x - 2 && x < this.at.x + 13 && y >= this.at.y - 38 && y < this.at.y + 2; },
  }],
});
}
