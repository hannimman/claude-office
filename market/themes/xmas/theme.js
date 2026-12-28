// 크리스마스 테마. 옮겨 오기 전 자리: office/05-scene.js 의 SK.hat === 'santa' 분기들 (12-22)
{
const BULB = ['#ff4d4d', '#ffd23f', '#5fd6ff', '#7cffb0'];
THEME('xmas', {
  name: '크리스마스', order: 2, sw: '#d62b2b', wall: '#f6ece6', stripe: '#efe0d8', sky: '#1d2440', night: true, rug: '#c0392b',
  water: '#ff7a7a', led: ['#ff4d4d', '#5fff8f'], cushion: '#d62b2b',
  hi: ['메리 크리스마스!', '산타 할아버지 오셨어요?', '케이크 먹고 싶다'],
  icon: [{ y: '#ffd23f', g: '#2f8a4a', G: '#36a055', R: '#ff4d4d', B: '#5fd6ff', t: '#6b4e30' }, '.....y.....', '....yyy....', '.....g.....', '....gGg....', '...gRggg...', '....gGg....', '...ggggB...', '..ggGgggg..', '.gyggGggRg.', 'ggggggggggg', '.....t.....', '....ttt....'],
  season: (d, md) => md >= '12-01' && md <= '12-26',
  deco: {
    floor() { // 따뜻한 나무 마루(6칸 널빤지, 줄마다 이음매가 엇갈림) + 책상 밑 흰 눈 러그(빨강·초록 테두리, 하늘색 눈꽃)
      for (let ty = 44, r = 0; ty < H; ty += 6, r++) {
        R(0, ty, W, 6, r % 2 ? '#b98a5a' : '#c4955f'); R(0, ty + 5, W, 1, '#9c7046');
        for (let x = (r * 11) % 30; x < W; x += 30) R(x, ty, 1, 5, '#9c7046');
        for (let x = (r * 17) % 23; x + 7 <= W; x += 23) R(x + 4, ty + 2, 3, 1, r % 2 ? '#c4955f' : '#cfa06a'); // 나뭇결
      }
      rug('#f4f1ea', '#c0392b', '#2f8a4a');
      for (let x = 108; x < 232; x += 14) for (let y = 72; y < 130; y += 14) { const c = '#9cc4e8'; R(x, y - 2, 1, 5, c); R(x - 2, y, 5, 1, c); R(x - 1, y - 1, 1, 1, c); R(x + 1, y + 1, 1, 1, c); R(x + 1, y - 1, 1, 1, c); R(x - 1, y + 1, 1, 1, c); }
      return true;
    },
    edge() { // 벽 밑에 소복이 쌓인 눈 + 빨강·초록·금 반짝이 줄 + 구석의 선물·사탕 지팡이 (문 앞 통로는 비워 둔다)
      for (let x = 0; x < W; x++) R(x, 44, 1, 1 + Math.round(1.5 + Math.sin(x * .45) * 1.2 + Math.sin(x * .13) * .8), '#ffffff');
      for (let x = 0; x < W; x += 4) R(x, 41 + (x / 4) % 2, 3, 1, ['#d62b2b', '#2f8a4a', '#ffd23f'][(x / 4) % 3]);
      const gift = (x, y, c, rb) => { R(x, y, 6, 5, c); R(x + 2, y, 2, 5, rb); R(x, y + 2, 6, 1, rb); R(x + 1, y - 1, 2, 1, rb); R(x + 3, y - 1, 2, 1, rb); };
      const cane = (x, y) => { for (let i = 0; i < 7; i++) R(x, y + i, 1, 1, i % 2 ? '#ffffff' : '#d62b2b'); R(x + 1, y - 1, 1, 1, '#ffffff'); R(x + 2, y, 1, 1, '#d62b2b'); };
      gift(40, 53, '#2f8a4a', '#ffd23f'); gift(48, 54, '#d62b2b', '#ffffff'); cane(58, 51); // 캐비닛 앞 (캐비닛에 가리지 않게 조금 아래, 문은 x 84)
      gift(178, 171, '#5b8de4', '#ffffff'); cane(190, 169); // 탁구대와 고양이 방석 사이
    },
    window(b, t) { // 창밖에 눈
      if (RM.matches) return;
      for (let i = 0; i < 9; i++) R(b.x + (i * 7 + Math.floor(Math.sin(t + i) * 2) + 30) % 30, b.y + Math.floor((t * 5 + i * 5) % 22), 1, 1, '#ffffff');
    },
    wall(t) { // 알전구 줄(벽 위, 창틀, 화이트보드) + 문에 리스 + 창턱의 눈
      const k = Math.floor(t * 2);
      const bulb = (x, y, i) => { const c = BULB[(i + k) % 4]; R(x, y, 1, 2, c); if (!RM.matches && (i + k) % 2) { g.globalAlpha = .3; R(x - 1, y - 1, 3, 4, c); g.globalAlpha = 1; } };
      for (let x = 2, i = 0; x < W - 2; x += 6, i++) { R(x, 4 + (i % 2), 6, 1, '#2f6b3a'); bulb(x + 2, 6, i); }
      for (const wx of WINDOWS) for (let x = wx - 1, i = 0; x < wx + 32; x += 4, i++) { R(x, 7, 4, 1, '#2f6b3a'); bulb(x + 1, 8, i + 1); }
      for (let x = 145, i = 0; x < 178; x += 4, i++) { R(x, 8, 4, 1, '#2f6b3a'); bulb(x + 1, 9, i + 2); }
      for (const wx of WINDOWS) { R(wx - 3, 32, 36, 1, '#ffffff'); R(wx + 2, 31, 6, 1, '#ffffff'); R(wx + 20, 31, 8, 1, '#ffffff'); } // 창턱에 쌓인 눈
      R(80, 19, 8, 8, '#2f8a4a'); R(82, 21, 4, 4, '#a87347'); R(83, 26, 2, 2, '#d62b2b'); R(81, 20, 1, 1, '#d62b2b'); R(86, 22, 1, 1, '#ffd23f');
    },
    floorItems(list) {
      list.push([176, () => { // 트리 + 선물
        const t = now / 1000;
        R(22, 172, 4, 4, '#6b4e30'); R(16, 166, 16, 6, '#2f8a4a'); R(18, 160, 12, 6, '#36a055'); R(20, 154, 8, 6, '#2f8a4a'); R(22, 150, 4, 4, '#36a055'); R(23, 147, 2, 3, '#ffd23f');
        [[18, 168], [27, 163], [21, 157], [25, 152], [29, 169]].forEach(([x, y], i) => R(x, y, 1, 1, ['#ff4d4d', '#5fd6ff', '#ffd23f'][(i + Math.floor(t * 2)) % 3]));
        R(8, 171, 6, 5, '#d62b2b'); R(10, 171, 2, 5, '#ffd23f'); R(32, 172, 5, 4, '#5b8de4'); R(34, 172, 1, 4, '#ffffff');
      }]);
      list.push([174, () => { // 탁구대 왼쪽 눈사람 (서 있는 물건이라 사람과 앞뒤를 맞춘다)
        R(96, 168, 7, 6, '#ffffff'); R(97, 163, 5, 5, '#ffffff'); R(98, 165, 1, 1, '#2b2235'); R(100, 165, 1, 1, '#2b2235'); R(99, 166, 1, 1, '#ff8a3c');
        R(97, 162, 5, 1, '#2b2235'); R(98, 159, 3, 3, '#2b2235'); R(96, 168, 7, 1, '#d62b2b');
      }]);
    },
    hat(p, hx, hy, y) { R(hx, y - 1, 10, 2, '#f4f1ea'); R(hx + 1, y - 3, 8, 2, '#d62b2b'); R(hx + 3, y - 5, 6, 2, '#d62b2b'); R(hx + 7, y - 6, 3, 1, '#d62b2b'); R(hx + 9, y - 6, 2, 2, '#ffffff'); },
    shabby(p, hx, hy, t) { // 한쪽으로 축 늘어진 때 탄 산타 모자, 회색으로 바랜 방울, 기운 자국
      R(hx, t - 1, 10, 2, '#cfc6b0'); R(hx + 2, t - 1, 1, 1, '#a89e88'); R(hx + 7, t, 1, 1, '#a89e88');
      R(hx + 1, t - 3, 7, 2, '#a82424'); R(hx - 1, t - 2, 3, 1, '#a82424'); R(hx - 2, t - 1, 2, 3, '#a82424'); R(hx - 3, t + 2, 2, 2, '#9a948a');
      R(hx + 4, t - 3, 2, 1, '#6b4e30'); R(hx + 4, t - 2, 1, 1, '#e8dcc0');
    },
    cat(H0) { // 루돌프: 귀 위로 갈래 뿔 + 반짝이는 빨간 코
      const A = '#8a5a32', r = H0.x + H0.w - 1;
      for (const ax of [H0.x, r]) { R(ax, H0.y - 3, 1, 2, A); R(ax - 1, H0.y - 4, 1, 1, A); R(ax + 1, H0.y - 4, 1, 1, A); }
      if (H0.nose) {
        const [nx, ny, nw = 1] = H0.nose;
        if (!RM.matches && Math.floor(now / 500) % 2) { g.globalAlpha = .35; R(nx - 1, ny - 1, nw + 2, 3, '#ff4d4d'); g.globalAlpha = 1; }
        R(nx, ny, nw, 1, '#ff1a1a');
      }
    },
    cabinet(b) { const m = b.x + (b.w >> 1); R(m - 1, b.y, 2, b.h, '#d62b2b'); R(m - 1, b.y, 2, 1, '#ff6b6b'); R(m - 4, b.y - 2, 3, 2, '#d62b2b'); R(m + 1, b.y - 2, 3, 2, '#d62b2b'); R(m - 1, b.y - 1, 2, 1, '#ffd23f'); }, // 선물 리본
    desk(b) { const k = Math.floor(now / 500), cx = b.x + 12; for (let i = 0; i < 4; i++) R(b.x + 3 + i * 6, b.y + 8, 2, 1, BULB[(i + k + cx) % 4]); }, // 앞판 알전구
  },
});
}
