// 플립시계: 벽에 거는 24시간 시계. 숫자 네 개가 저마다 한 장씩 넘어간다. 누르면 차르륵 돌다가 왼쪽부터 지금 시각에 멈춘다
// 본체에서 쓰는 것: R g S RM now
'use strict';
{
const FLIP = 1000, SPIN = 110; // 한 장 넘어가는 시간(ms): 시각이 바뀔 때, 차르륵 돌 때
const DIGITS = ['7555557', '2622227', '7117447', '7117117', '5557111', '7447117', '7447557', '7111111', '7557557', '7557117'].map((s) => [...s].map(Number)); // 0~9. 숫자마다 7줄, 한 줄은 3칸(4·2·1)
const row = (x, y, d, r, card) => { // 카드의 r 번째 줄(0~8)을 y 에 그린다. 숫자는 1~7 줄
  R(x, y, 5, 1, card); const bits = DIGITS[d][r - 1] || 0;
  for (let i = 0; i < 3; i++) if (bits & (4 >> i)) R(x + 1 + i, y, 1, 1, '#f4f1e8');
};
function card(x, y, was, d, p) { // was 에서 d 로 넘어가는 중. p: 0~1, 1 이면 다 넘어갔다. 위 4줄, 아래 5줄
  const TOP = '#3a3d47', LOW = '#2c2f38', LIT = '#525663';
  for (let r = 0; r < 4; r++) row(x, y + r, d, r, TOP); // 위 뒤쪽에는 새 숫자가 이미 있다
  for (let r = 4; r < 9; r++) row(x, y + r, p < 1 ? was : d, r, LOW);
  if (p < 1) { // 넘어가는 한 장. 도트보다 잘게 그려야 부드럽다. 눕혀질수록 납작하고 넓고 밝다 (앞으로 튀어나와 보이게)
    const tall = Math.abs(Math.cos(p * Math.PI)), up = p < .5, n = up ? 4 : 5, h = n * tall, top = up ? y + 4 - h : y + 4, wide = (1 - tall) * 1.2, src = up ? was : d, px = (a, b, w, k, c) => { g.fillStyle = c; g.fillRect(Math.round(a * S), Math.round(b * S), Math.round(w * S), Math.ceil(k * S)); };
    px(x, y + 4, 5, (1 - tall) * 3, 'rgb(0 0 0 / .45)'); // 아래 장에 지는 그림자
    px(x - wide, top, 5 + wide * 2, h, tall < .6 ? '#a9b0c4' : '#7a8196');
    const cell = (5 + wide * 2) / 5;
    for (let r = 0; r < n; r++) for (let c = 0; c < 3; c++) if ((DIGITS[src][(up ? r : r + 4) - 1] || 0) & (4 >> c)) px(x - wide + (1 + c) * cell, top + r * tall, cell, tall, '#ffffff');
    px(x - wide, up ? top : top + h - .25, 5 + wide * 2, .25, '#ffffff'); // 장의 끝선
  }
  R(x, y + 4, 5, .25, 'rgb(15 17 22 / .45)'); // 가운데 이음매. 옅게 해야 숫자가 잘려 보이지 않는다
}
OFFICE.many({
  id: 'flip-clock', name: '플립시계', icon: '🕙', desc: '숫자가 한 장씩 넘어가는 벽걸이 시계입니다. 누르면 차르륵 돌아갑니다.',
  start: [{ x: 270, y: 5 }],
  make: () => [{
    wall: { w: 29, h: 13 }, seen: [], spin: -Infinity, // seen: 숫자마다 { d 지금, was 앞의 것, at 바뀐 때 }, spin: 누른 때
    drawWall() {
      const { x, y } = this.at, t = new Date(), now4 = [t.getHours(), t.getMinutes()].map((n) => String(n).padStart(2, '0')).join('');
      R(x, y, 29, 13, '#15171d'); R(x, y, 29, 1, '#4a4e5a'); R(x + 1, y + 12, 27, 1, '#0b0c10'); // 틀
      for (const dy of [4, 8]) R(x + 14, y + dy, 1, 1, '#f4f1e8'); // 쌍점
      [...now4].forEach((c, i) => {
        const d = Number(c), s = (this.seen[i] ??= { d, was: d, at: -Infinity }), cx = x + 2 + i * 6 + (i > 1 ? 2 : 0), turns = 6 + i * 4, k = (now - this.spin) / SPIN; // turns: 오른쪽 숫자일수록 오래 돈다
        if (s.d !== d) { s.was = s.d; s.d = d; s.at = now; }
        if (RM.matches) card(cx, y + 2, d, d, 1);
        else if (k < turns) { const v = (d + 100 - turns + 1 + Math.floor(k)) % 10; card(cx, y + 2, (v + 9) % 10, v, k % 1); } // 한 장씩 올라가 마지막 장이 지금 숫자
        else card(cx, y + 2, s.was, d, Math.min(1, (now - s.at) / FLIP));
      });
    },
    under: true, // 앞에 선 직원이 먼저 눌린다
    hit(x, y) { return x >= this.at.x && x < this.at.x + 29 && y >= this.at.y && y < this.at.y + 13; },
    click() { this.spin = now; },
  }],
});
}
