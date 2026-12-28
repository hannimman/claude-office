// 액자 (12-22 본체 office/05-scene.js, 07-panels.js 에서 떼어 냄). 이 폴더를 지우면 액자만 사라진다.
// 연결된 기능이 내주는 face(폴더 이름)의 얼굴을 건다. 처음에는 이 주의 사원(features/top3)이 붙어 있다. 값이 없으면 빈 액자.
// 벽 어디든 건다 (wall). 본체에서 쓰는 것: R EYE BLUSH faceOf sessions
// 처음 1개, 0~10개까지 놓을 수 있다 (12-22)
'use strict';
{
OFFICE.many({
  id: 'star', name: '액자', icon: '🖼️', desc: '벽에 걸린 액자입니다. 얼굴을 걸 수 있습니다.',
  takes: { face: '걸린 얼굴' },
  start: [{ x: 58, y: 5 }],
  make: () => [{
    wall: { w: 13, h: 17 },
    drawWall() {
      const { x, y } = this.at, hx = x + 1, hy = y + 4;
      R(x, y, 13, 17, '#d9a520'); R(x + 1, y + 1, 11, 15, '#fff4d6');
      const who = this.show('face'); if (!who) return; // 켜 둔 오브젝트는 보여야 한다: 빈 액자
      const L = faceOf(who), hair = L.hair, live = [...sessions.values()].find((p) => p.proj === who);
      R(hx + 2, hy + 9, 6, 2, live ? live.look.shirt : '#8f9cb3');
      R(hx + 1, hy, 8, 1, hair); R(hx, hy + 1, 10, 3, hair); R(hx + 1, hy + 3, 8, 5, L.skin); R(hx + 2, hy + 8, 6, 1, L.skin);
      R(hx, hy + 4, 1, 3, hair); R(hx + 9, hy + 4, 1, 3, hair); R(hx + 1, hy + 3, 3, 1, hair); R(hx + 7, hy + 3, 2, 1, hair);
      R(hx + 2, hy + 6, 2, 1, EYE); R(hx + 6, hy + 6, 2, 1, EYE); R(hx + 4, hy + 7, 2, 1, '#d0506a'); R(hx + 1, hy + 7, 1, 1, BLUSH); R(hx + 8, hy + 7, 1, 1, BLUSH);
      const cx = hx + 2, cy = hy - 3; // 왕관
      R(cx, cy + 1, 6, 2, '#ffd23f'); R(cx, cy, 1, 1, '#ffd23f'); R(cx + 2, cy - 1, 2, 2, '#ffd23f'); R(cx + 5, cy, 1, 1, '#ffd23f'); R(cx + 2, cy + 1, 2, 1, '#e2574c');
    },
    under: true, // 누르기: 사람보다 나중에 본다
    hit(x, y) { return x >= this.at.x - 1 && x < this.at.x + 14 && y >= this.at.y - 3 && y < this.at.y + 18; },
  }],
});
}
