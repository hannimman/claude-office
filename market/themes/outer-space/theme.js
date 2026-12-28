// 우주공간 테마: 별이 가득한 벽, 달 표면 바닥, 창밖의 지구와 토성. 직원은 우주복과 유리 헬멧
'use strict';
{
const WHITE = '#f2f4fb', GREY = '#b9bfd6', DARK = '#5d6284', RED = '#ff5d5d', CYAN = '#6fe3ff', GOLD = '#ffcf5a';
// 둥근 것: 반지름 r 의 원을 가로줄로 채운다. color(dy) 가 줄마다 색을 고른다
const disc = (cx, cy, r, color) => { for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt((r + .4) ** 2 - dy * dy)); R(cx - w, cy + dy, w * 2 + 1, 1, color(dy)); } };
const crater = (x, y, w) => { // 달 구덩이: 납작한 타원. 위쪽 안벽은 그늘, 아래쪽 테두리는 밝게
  const h = Math.max(2, Math.round(w / 5)), cx = x + w / 2, half = (dy, k) => Math.round(Math.sqrt(Math.max(0, 1 - (dy / (h + .5)) ** 2)) * (w / 2 + k));
  for (let dy = -h; dy <= h; dy++) { const o = half(dy, 1), n = half(dy, -1); R(Math.round(cx - o), y + dy, o * 2, 1, dy > 0 ? '#bcc1d8' : '#aab0ca'); R(Math.round(cx - n), y + dy, n * 2, 1, dy < -h / 3 ? '#757a9c' : '#878cad'); }
};
const flag = (x, y) => { // 달에 꽂은 깃발
  R(x, y - 17, 1, 17, WHITE); R(x + 1, y - 17, 10, 6, '#4d6bff'); R(x + 1, y - 12, 10, 1, '#3a52cc');
  R(x + 4, y - 16, 3, 3, GOLD); R(x + 8, y - 15, 1, 1, WHITE); R(x - 1, y - 1, 3, 1, '#74789a');
};
const rocket = (x, y) => { // 세워 둔 로켓. x 는 가운데, y 는 바닥
  R(x - 9, y - 1, 19, 1, '#74789a');
  R(x, y - 31, 1, 2, RED); R(x - 1, y - 29, 3, 2, RED); R(x - 2, y - 27, 5, 2, RED); R(x - 3, y - 25, 7, 2, '#d94848');
  R(x - 4, y - 23, 9, 16, WHITE); R(x + 3, y - 23, 2, 16, GREY); R(x - 4, y - 10, 9, 1, RED);
  R(x - 2, y - 21, 5, 5, DARK); R(x - 1, y - 20, 3, 3, CYAN); R(x - 1, y - 20, 1, 1, '#ffffff');
  R(x - 6, y - 11, 2, 7, RED); R(x - 8, y - 7, 2, 6, RED); R(x + 5, y - 11, 2, 7, '#d94848'); R(x + 7, y - 7, 2, 6, '#d94848');
  R(x - 3, y - 7, 7, 2, DARK); R(x - 2, y - 5, 5, 2, '#3c4060');
};
THEME('outer-space', {
  name: '우주공간', sw: '#4d6bff',
  floor: ['#999eba', '#a1a6c1'], wall: '#14152e', stripe: '#14152e', base: '#8086a8', rug: '#343a63',
  sky: '#0a0b1c', night: true, moon: '#0a0b1c', // 기본 달은 하늘색으로 감추고 창밖에 행성을 그린다
  water: CYAN, led: [CYAN, '#b98cff'], cushion: '#4d6bff', cushionTrim: '#e6e9f5',
  hi: ['지구에서 왔어요', '도킹 완료!', '오늘은 무중력이네요', '산소 챙겼어요'],
  icon: [{ r: RED, w: WHITE, g: GREY, c: CYAN, d: DARK, o: '#ffb340' },
    '.....r.....', '....rrr....', '...wwwwg...', '...wddwg...', '...wdcwg...', '...wwwwg...', '..rwwwwgr..', '.rrwwwwgrr.', '.rrrrrrrrr.', '.r..ddd..r.', '....ooo....', '.....o.....'],
  deco: {
    floor() { // 달 표면 + 착륙장
      R(0, 44, W, H - 44, '#9ca1bd');
      const rand = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; // 늘 같은 자리에 흩뿌린다
      for (let i = 0; i < 260; i++) R(Math.floor(rand(i, 1) * W), 44 + Math.floor(rand(i, 2) * (H - 44)), i % 4 ? 1 : 2, 1, i % 3 ? '#8f94b2' : '#b0b5cf');
      for (const [x, y, w] of [[62, 66, 12], [12, 92, 15], [74, 116, 9], [54, 150, 14], [92, 164, 10], [150, 160, 16], [216, 150, 11], [262, 92, 14], [292, 128, 17], [252, 164, 12], [246, 122, 7], [30, 122, 8]]) crater(x, y, w);
      rug('#343a63', GOLD, '#5b64a0');
      rugDots((x, y, i) => R(x, y, 1, 1, i % 3 ? '#4a5288' : '#8d97d8'));
      return true;
    },
    edge() { // 벽 전체가 하늘: 성운, 은하수, 멀리 있는 별. 벽 밑은 달의 지평선
      R(0, 0, W, 3, '#3c4060'); for (let x = 6; x < W; x += 20) R(x, 1, 2, 1, '#8086a8');
      g.globalAlpha = .13;
      for (const [cx, cy, c] of [[14, 30, '#b04dff'], [128, 14, '#4d6bff'], [184, 26, '#b04dff'], [244, 18, '#ff5da8'], [262, 14, '#b04dff'], [304, 28, '#4d6bff']]) for (let dy = -9; dy <= 9; dy++) { const yy = cy + dy, w = Math.round(Math.sqrt(81 - dy * dy) * 2.4); if (yy >= 3 && yy < 41) R(Math.max(0, cx - w), yy, Math.min(W, cx + w) - Math.max(0, cx - w), 1, c); }
      g.globalAlpha = 1;
      for (let i = 0; i < 110; i++) R((i * 67 + i * i * 3) % W, 4 + (i * 29 + (i >> 3)) % 35, 1, 1, ['#5b608c', '#8d93c4', '#c9cdf0'][i % 3]);
      for (let x = 0; x < W; x++) { const h = Math.round(1.5 + Math.sin(x / 9) + Math.sin(x / 23) * 1.2); if (h > 0) R(x, 41 - h, 1, h, '#8086a8'); }
      R(0, 43, W, 1, '#6a6f92');
    },
    window(b, t) { // 왼쪽 창은 지구, 나머지는 토성
      if (RM.matches) t = 0;
      if (b.x === WINDOWS[0]) {
        const cx = b.x + 8, cy = b.y + 14;
        disc(cx, cy, 7, () => '#2f7fe0');
        for (const [dx, dy, w] of [[-4, -4, 5], [-5, -3, 4], [-3, -2, 2], [1, 0, 4], [1, 1, 5], [2, 2, 3], [-5, 3, 2]]) R(cx + dx, cy + dy, w, 1, '#4fc26a');
        R(cx - 2, cy - 7, 5, 1, WHITE); R(cx - 2, cy + 6, 4, 1, WHITE);
        const c = Math.floor(t / 2) % 5; R(cx - 5 + c, cy - 1, 4, 1, '#dcecff'); R(cx - 1 + c, cy + 4, 3, 1, '#dcecff');
        R(b.x + 23, b.y + 4, 3, 3, '#c9cdf0'); R(b.x + 24, b.y + 5, 1, 1, '#8d93c4'); // 지구 옆의 작은 달
      } else {
        const cx = b.x + 22, cy = b.y + 16;
        disc(cx, cy, 4, (dy) => (dy % 2 ? '#e8b86a' : '#f4d08c'));
        R(cx - 7, cy + 1, 15, 1, '#c9a0ff'); R(cx - 6, cy, 2, 1, '#8f6bd0'); R(cx + 5, cy, 2, 1, '#8f6bd0');
      }
    },
    wall(t) { // 반짝이는 큰 별
      if (RM.matches) t = 0;
      [[12, 9], [66, 9], [97, 6], [139, 8], [184, 7], [230, 8], [314, 9]].forEach(([x, y], i) => {
        const k = Math.floor(t * 1.5 + i * 1.7) % 4, c = i % 2 ? '#fff3b8' : '#cfe6ff';
        R(x, y, 1, 1, '#ffffff'); if (k) { R(x - 1, y, 1, 1, c); R(x + 1, y, 1, 1, c); R(x, y - 1, 1, 1, c); R(x, y + 1, 1, 1, c); }
      });
    },
    floorItems(list) { list.push([177, () => rocket(18, 177)], [175, () => flag(35, 175)]); },
    particles(t) { // 천천히 떠오르는 별가루와 가끔 지나가는 별똥별
      for (let i = 0; i < 18; i++) { const x = (i * 53 + Math.floor(Math.sin(t * .5 + i) * 4) + W) % W, y = H - ((t * (2 + i % 3) + i * 31) % (H - 46)); g.globalAlpha = .35 + .3 * Math.sin(t * 2 + i); R(x, y, 1, 1, i % 3 ? '#ffffff' : CYAN); }
      const k = (t % 14) / 1.1; // 14초에 한 번, 1.1초 동안 오른쪽 벽 위를 지난다
      if (k < 1) for (let i = 0; i < 9; i++) { g.globalAlpha = (1 - i / 9) * (1 - k * .4); R(Math.round(300 - k * 66) + i, Math.round(5 + k * 17) - Math.floor(i / 3), 1, 1, i ? '#cfe6ff' : '#ffffff'); }
      g.globalAlpha = 1;
    },
    hat(p, hx, hy, y) {
      if (p.kind === 'obj') { R(hx + 4, y - 3, 1, 3, GREY); R(hx + 3, y - 5, 3, 2, RED); return; } // 물건에는 작은 안테나
      const top = y - 3, bot = hy + 8;
      g.globalAlpha = .16; R(hx - 1, top + 1, 12, bot - top - 1, '#bfe6ff'); g.globalAlpha = 1;
      R(hx + 1, top, 8, 1, WHITE); R(hx - 1, top + 1, 2, 1, WHITE); R(hx + 9, top + 1, 2, 1, WHITE); // 유리 테두리
      R(hx - 2, top + 2, 1, bot - top - 3, WHITE); R(hx + 11, top + 2, 1, bot - top - 3, WHITE);
      R(hx - 1, bot - 1, 1, 1, GREY); R(hx + 10, bot - 1, 1, 1, GREY); R(hx, bot, 10, 1, GREY);
      R(hx + 8, top + 2, 1, 1, '#ffffff'); R(hx + 9, top + 3, 1, 2, '#ffffff'); // 빛 반사
      R(hx - 3, hy + 3, 1, 3, RED); R(hx + 12, hy + 3, 1, 3, RED);
    },
    shabby(p, hx, hy, y) { // 금 가고 테이프로 붙인 헬멧, 휜 안테나
      const top = y - 3, C = '#a8a68e';
      R(hx + 1, top, 3, 1, C); R(hx + 6, top, 3, 1, C); R(hx - 1, top + 1, 2, 1, C); R(hx + 9, top + 1, 2, 1, C);
      R(hx - 2, top + 2, 1, 3, C); R(hx + 11, top + 2, 1, 6, C); R(hx - 2, top + 7, 1, 2, C);
      R(hx + 7, top + 1, 1, 1, '#ffffff'); R(hx + 6, top + 2, 1, 1, '#ffffff');
      R(hx + 9, top, 3, 2, '#8a7a5a'); R(hx + 2, top - 2, 1, 2, C); R(hx, top - 3, 2, 1, C); R(hx - 1, top - 3, 1, 2, '#8a4a4a');
    },
    outfit(p, o) { // 우주복: 흰 몸통, 가슴의 조작판. 팔 끝 띠는 그 사람 옷 색
      if (!['main', 'agent', 'guest'].includes(p.kind)) return;
      const { x, y, by, back, lUp, rUp, wave, L } = o, rx = x + 8 + (rUp ? wave : 0);
      R(x + 2, by, 6, 4, WHITE); R(x + 2, by + 3, 6, 1, L.shirt);
      if (back) { R(x + 2, by, 6, 3, GREY); R(x + 3, by + 1, 1, 1, CYAN); R(x + 6, by + 1, 1, 1, RED); } // 등에 멘 산소통
      else { R(x + 3, by + 1, 4, 1, DARK); R(x + 3, by + 1, 1, 1, RED); R(x + 5, by + 1, 1, 1, CYAN); }
      const ly = lUp ? by - 3 : by, ry = rUp ? by - 3 : by;
      R(x + 1, ly, 1, 3, WHITE); R(x + 1, ly + 1, 1, 1, L.shirt); R(rx, ry, 1, 3, WHITE); R(rx, ry + 1, 1, 1, L.shirt);
      R(x + 3, y + 13, 4, 1, WHITE); R(x + 3, y + 14, 4, 1, GREY);
    },
    cat(H0) { const m = H0.x + (H0.w >> 1); R(m, H0.y - 3, 1, 3, GREY); R(m - 1, H0.y - 5, 3, 2, CYAN); R(m - 1, H0.y - 5, 1, 1, '#ffffff'); }, // 안테나 머리띠
    cabinet(b) { const x = b.x + (b.w >> 1); R(x - 3, b.y - 1, 7, 1, DARK); R(x, b.y - 3, 1, 2, GREY); R(x - 3, b.y - 6, 1, 1, WHITE); R(x - 2, b.y - 5, 2, 2, WHITE); R(x, b.y - 4, 2, 1, WHITE); R(x + 1, b.y - 6, 1, 1, RED); }, // 위성 안테나
    desk(b) { const x = b.x + 1, y = b.y; R(x + 2, y - 1, 3, 1, DARK); R(x + 2, y - 6, 3, 5, '#f4d08c'); R(x + 1, y - 5, 5, 3, '#f4d08c'); R(x + 1, y - 3, 5, 1, '#d9a558'); R(x, y - 4, 7, 1, '#b98cff'); }, // 작은 토성 모형
  },
});
}
