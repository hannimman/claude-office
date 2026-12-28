// 전자시계 (12-23 본체 office/05-scene.js 에서 떼어 냄: 시계도 치울 수 있어야 한다). 이 폴더를 지우면 시계만 사라진다.
// 벽 어디든 건다 (wall). 본체에서 쓰는 것: R T
// 처음 1개, 0~10개까지 놓을 수 있다
'use strict';
{
const FMT = new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }); // 한 번만 만든다 (toLocaleTimeString 에 옵션을 주면 프레임마다 새로 만든다)
OFFICE.many({
  id: 'wall-clock', name: '전자시계', icon: '🕒', desc: '벽에 걸린 전자시계입니다. 지금 시각을 보여 줍니다.',
  start: [{ x: 20, y: 7 }],
  make: () => [{
    wall: { w: 36, h: 11 },
    drawWall() { const { x, y } = this.at; R(x, y, 36, 11, '#2a2a33'); T(FMT.format(new Date()), x + 18, y + 5.7, '#7cffb0', 30, 'center', 700, 'ui-monospace, Consolas, monospace'); },
    under: true, // 누르기: 사람보다 나중에 본다
    hit(x, y) { return x >= this.at.x && x < this.at.x + 36 && y >= this.at.y && y < this.at.y + 11; },
  }],
});
}
