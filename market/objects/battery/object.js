// 배터리: 연결된 기능이 level(0~1)을 내주면 그만큼 칸이 켜진다. 값이 없으면 가득. features/usage/GUIDE.md 를 보고 만들었다
// 본체에서 쓰는 것: R RM now
'use strict';
OFFICE.many({
  id: 'battery', name: '배터리', icon: '🔋', desc: '바닥에 세워 둔 큰 배터리입니다. 칸이 하나씩 꺼집니다.',
  takes: { level: '켜진 칸' },
  start: [{ x: 180, y: 172 }],
  make: () => [{
    place: { w: 13, h: 5 },
    y() { return this.at.y; },
    draw() {
      const { x, y } = this.at, n = Math.ceil((this.show('level') ?? 1) * 5); // 켜진 칸 0~5. 조금이라도 남았으면 한 칸은 켠다
      R(x + 4, y - 25, 5, 3, '#9aa3b2'); R(x, y - 22, 13, 22, '#5a6374'); R(x, y - 22, 1, 22, '#7d8798'); R(x + 1, y - 21, 11, 20, '#1f232c'); // 꼭지, 몸통, 안쪽
      const c = n > 2 ? '#5fd068' : n === 2 ? '#f2c94c' : '#e2574c', dim = n === 1 && !RM.matches && Math.floor(now / 600) % 2; // 마지막 칸은 깜빡인다
      for (let i = 0; i < 5; i++) R(x + 2, y - 5 - i * 4, 9, 3, i < n && !dim ? c : '#333947');
    },
    under: true, // 앞에 선 직원이 먼저 눌린다
    hit(x, y) { return x >= this.at.x && x < this.at.x + 13 && y >= this.at.y - 25 && y < this.at.y; },
  }],
});
