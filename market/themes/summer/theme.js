// 여름 테마. 옮겨 오기 전 자리: office/05-scene.js 등의 SK.hat === 'summer' 분기들 (12-22)
// 바다 창밖, 야자수, 튜브, 코코넛 주스. 직원은 밀짚모자 + 선글라스 + 수영복(래시가드·비키니). 파랑·초록 계열
{
const ring = (x, y) => { // 튜브: 파랑·흰 줄무늬 도넛
  const B = '#2b9ad6'; R(x + 1, y, 5, 1, B); R(x + 1, y + 6, 5, 1, B); R(x, y + 1, 2, 5, B); R(x + 5, y + 1, 2, 5, B); R(x + 2, y + 1, 3, 1, B); R(x + 2, y + 5, 3, 1, B); // 가운데는 뚫림
  R(x, y + 2, 1, 2, '#ffffff'); R(x + 6, y + 3, 1, 2, '#ffffff'); R(x + 2, y, 2, 1, '#ffffff'); R(x + 3, y + 6, 2, 1, '#ffffff');
};
const coconut = (x, y) => { // 코코넛 주스: 갈색 열매 + 흰 속 + 분홍 빨대 + 초록 잎
  R(x, y + 1, 5, 4, '#8a5a32'); R(x + 1, y + 5, 3, 1, '#6b3e1e'); R(x + 1, y + 1, 3, 1, '#f4f1ea'); R(x + 3, y - 2, 1, 3, '#ff8fb1'); R(x + 4, y - 2, 1, 1, '#ff8fb1'); R(x, y, 2, 1, '#3cb44c');
};
THEME('summer', {
  name: '여름', order: 5, sw: '#2bc4c4', floor: ['#f2e2b6', '#eadaa8'], wall: '#dff5ff', stripe: '#c8ecfb', base: '#2b9ad6', sky: '#5cc8ff', rug: '#3cc8e8',
  water: '#5ce0d0', led: ['#5ce0e0', '#7cd67c'], cushion: '#3cc8e8',
  hi: ['더워요~ 바다 가고 싶다', '코코넛 주스 한 잔!', '에어컨 틀어 주세요', '휴가 언제 가요?'],
  icon: [{ g: '#3cb44c', G: '#7cd67c', t: '#8a5a32', b: '#2b9ad6', c: '#6b3e1e' }, '..gGg.gGg..', '.g...g...g.', 'g...GgG...g', '...g.t.g...', '.....tc....', '.....tcc...', '....t......', '....t......', '....t......', '...tt......', 'bbbbbbbbbbb', '.b.b.b.b.b.'],
  season: (d, md) => md >= '07-20' && md <= '08-20',
  deco: {
    floor() { // 모래사장 + 파라솔 그늘, 불가사리
      R(0, 44, W, H - 44, '#f2e2b6');
      for (let i = 0; i < 336; i++) R((i * 73) % W, 44 + (i * 37) % (H - 44), 1, 1, i % 3 ? '#e2cd98' : '#fff4d6');
      g.globalAlpha = .13; for (const [cx, cy] of [[130, 98], [200, 96]]) for (let dy = -26; dy <= 26; dy++) { const w = Math.round(Math.sqrt(26 * 26 - dy * dy) * 1.5); R(cx - w, cy + dy, w * 2, 1, '#6a5a30'); } g.globalAlpha = 1; // 책상 자리에 파라솔 그늘 둘 (줄무늬 타월은 책상·사람이 묻혀서 뺌, 12-07 사용자)
      const star = (x, y) => { R(x - 2, y, 5, 1, '#ff8a5c'); R(x, y - 2, 1, 5, '#ff8a5c'); R(x - 1, y + 1, 1, 2, '#ff8a5c'); R(x + 1, y + 1, 1, 2, '#ff8a5c'); R(x, y, 1, 1, '#ffd0b0'); };
      star(80, 118); star(62, 64);
      return true;
    },
    window(b, t) { // 수평선 아래 바다, 반짝이는 파도, 해, 갈매기
      const x = b.x; if (RM.matches) t = 0;
      R(x + 21, 12, 5, 5, '#fff6a0'); R(x + 22, 11, 3, 1, '#fff6a0'); R(x + 22, 17, 3, 1, '#fff6a0');
      R(x, 24, 30, 8, '#2b7fd6'); R(x, 24, 30, 1, '#5cb0ff');
      for (let i = 0; i < 6; i++) { const wx = x + (i * 7 + Math.floor(t * 3)) % 30; R(wx, 26 + (i % 3) * 2, 2, 1, '#ffffff'); }
      const gx = x + Math.floor((t * 4 + x) % 34) - 2; if (gx > x && gx < x + 27) { R(gx, 15, 1, 1, '#ffffff'); R(gx + 1, 16, 1, 1, '#ffffff'); R(gx + 2, 15, 1, 1, '#ffffff'); }
    },
    wall(t) { // 천장 아래 물결 띠 + 벽에 건 튜브 + 양 구석 야자 잎
      const k = Math.floor(t * 2);
      for (let x = 0; x < W; x += 4) { const up = ((x / 4 + k) % 2); R(x, 3 + up, 4, 1, '#2b9ad6'); R(x, 5 + up, 4, 1, '#5ce0e0'); }
      for (const rx of [64, 135, 181]) ring(rx, 18 + (RM.matches ? 0 : Math.round(Math.sin(t * 1.5 + rx)))); // 살랑살랑
      for (const [lx, d] of [[0, 1], [W - 1, -1]]) for (let i = 0; i < 4; i++) { R(lx + d * i * 3, 8 + i * 3, 3, 1, i % 2 ? '#7cd67c' : '#3cb44c'); R(lx + d * (i * 3 + 1), 9 + i * 3, 2, 1, '#3cb44c'); }
    },
    floorItems(list) {
      list.push([176, () => { // 왼쪽 아래 야자수 (잎이 바람에 흔들)
        const sw = RM.matches ? 0 : Math.round(Math.sin(now / 700));
        for (let i = 0; i < 4; i++) R(22 + Math.floor(i / 2), 172 - i * 4, 3, 4, i % 2 ? '#8a5a32' : '#a8743e'); // 줄기 (마디)
        const tx = 24 + sw, ty = 158, G1 = '#3cb44c', G2 = '#2f8a3a', G3 = '#7cd67c';
        for (const d of [-1, 1]) { // 양쪽으로 축 늘어진 잎 두 장씩
          for (let i = 0; i < 9; i++) R(tx + d * i - (d < 0 ? 1 : 0), ty - 1 + Math.floor(i * i / 16), 2, 2, i % 3 ? G1 : G2);
          for (let i = 0; i < 7; i++) R(tx + d * i - (d < 0 ? 1 : 0), ty - 4 + Math.floor(i * i / 9), 2, 2, i % 2 ? G3 : G1);
        }
        R(tx - 1, ty - 6, 2, 3, G1); R(tx, ty - 7, 1, 1, G3); // 위로 솟은 새 잎
        R(tx - 2, ty, 2, 2, '#6b3e1e'); R(tx + 1, ty + 1, 2, 2, '#6b3e1e'); // 코코넛 열매
        R(8, 176, 30, 2, '#eadaa8');
      }]);
      list.push([156, () => ring(168, 150)]); // 바닥에 내려놓은 튜브
      list.push([172, () => { const b = Math.floor(now / 300) % 2; R(104, 166, 6, 6, '#ffffff'); R(104, 166, 3, 3, b ? '#2b9ad6' : '#7cd67c'); R(107, 169, 3, 3, b ? '#7cd67c' : '#2b9ad6'); R(105, 166, 4, 1, '#ffffff'); }]); // 비치볼
    },
    particles(t) { // 떠오르는 물방울
      for (let i = 0; i < 23; i++) { const x = (i * 53 + Math.floor(Math.sin(t + i) * 3)) % (W - 2), y = 180 - ((t * (6 + i % 4 * 2) + i * 31) % 136); g.globalAlpha = .55; R(x, y, 2, 2, '#bfefff'); R(x, y, 1, 1, '#ffffff'); g.globalAlpha = 1; }
    },
    hat(p, hx, hy, y, back) {
      if (p.kind === 'obj') { const top = y < 12; coconut(top ? hx + 9 : hx + 3, top ? y + 2 : y - 6); return; }
      const ST = '#e8c872', fy = hy + 5; // fy: 눈 높이 (징징이는 y 를 2 올려 두었으니 hy 기준)
      R(hx - 2, y, 14, 1, ST); R(hx - 1, y - 1, 12, 1, '#d8b45a'); R(hx + 1, y - 4, 8, 3, ST); R(hx + 2, y - 5, 6, 1, ST); R(hx + 1, y - 2, 8, 1, '#2b9ad6'); // 밀짚모자 + 파란 띠
      if (!back && !p.beat) { R(hx + 1, fy, 3, 2, '#1a2a3a'); R(hx + 6, fy, 3, 2, '#1a2a3a'); R(hx + 4, fy, 2, 1, '#1a2a3a'); R(hx + 1, fy, 1, 1, '#7ad0ff'); R(hx + 6, fy, 1, 1, '#7ad0ff'); } // 선글라스
    },
    shabby(p, hx, hy, t, back) { // 구멍 숭숭 난 밀짚모자, 알 하나 빠진 선글라스, 벌겋게 탄 얼굴
      const ST = '#c8a858';
      R(hx - 2, t, 4, 1, ST); R(hx + 4, t, 3, 1, ST); R(hx + 9, t, 3, 1, ST); R(hx + 1, t - 4, 8, 3, ST); R(hx + 3, t - 3, 1, 1, '#6b5a3a'); R(hx + 6, t - 2, 1, 1, '#6b5a3a'); R(hx + 1, t - 2, 8, 1, '#7a8a9a');
      if (!back && !p.beat) { g.globalAlpha = .35; R(hx + 1, hy + 4, 8, 4, '#ff3a2a'); g.globalAlpha = 1; R(hx + 1, hy + 5, 3, 2, '#1a2a3a'); R(hx + 4, hy + 5, 2, 1, '#1a2a3a'); R(hx + 6, hy + 5, 3, 1, '#1a2a3a'); R(hx + 8, hy + 6, 1, 1, '#1a2a3a'); }
    },
    outfit(p, o) { // 수영복: 사람마다 래시가드(파랑 줄무늬) 또는 비키니(초록·하늘)
      if (!['main', 'agent', 'guest'].includes(p.kind)) return;
      const { x, y, by, back, lUp, rUp, wave, L } = o;
      const id = String(p.sid || p.name || ''), bik = [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 2;
      R(x + 3, y + 13, 4, 2, L.skin); R(x + 3, y + 15, 2, 1, '#5ce0e0'); R(x + 5, y + 15, 2, 1, '#5ce0e0'); // 맨다리 + 슬리퍼
      if (bik) { // 비키니: 맨살에 위·아래 조각
        R(x + 2, by, 6, 4, L.skin); R(x + 1, lUp ? by - 3 : by, 1, 3, L.skin); R(x + 8 + (rUp ? wave : 0), rUp ? by - 3 : by, 1, 3, L.skin);
        if (!back) { R(x + 2, by, 2, 1, '#3cb44c'); R(x + 6, by, 2, 1, '#3cb44c'); R(x + 4, by, 2, 1, '#7cd67c'); } else R(x + 2, by, 6, 1, '#3cb44c');
        R(x + 2, by + 3, 6, 1, '#3cb44c'); R(x + 3, y + 13, 4, 1, '#3cb44c');
      } else { // 래시가드: 파랑·흰 가로 줄무늬 + 반바지
        for (let j = 0; j < 4; j++) R(x + 2, by + j, 6, 1, j % 2 ? '#ffffff' : '#2b9ad6');
        R(x + 1, lUp ? by - 3 : by, 1, 2, '#2b9ad6'); R(x + 8 + (rUp ? wave : 0), rUp ? by - 3 : by, 1, 2, '#2b9ad6');
        R(x + 3, y + 13, 4, 1, '#1f6fb0'); R(x + 3, y + 14, 4, 1, '#2b9ad6');
      }
    },
    cat(H0) { if (H0.nose) { R(H0.x, H0.y + 1, H0.w, 1, '#1b1726'); R(H0.x, H0.y + 1, 1, 1, '#8fd3ff'); } }, // 선글라스
    cabinet(b) { for (let i = 0; i < b.w; i += 2) R(b.x + i, b.y + (i % 4 ? 1 : 0), 2, 1, '#2b9ad6'); R(b.x + 1, b.y + b.h - 3, b.w - 2, 1, '#5ce0e0'); }, // 물결 테
    desk(b) { coconut(b.x, b.y - 5); }, // 책상 위 코코넛 주스
  },
});
}
