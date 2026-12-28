// 새해(설날) 테마. 옮겨 오기 전 자리: office/05-scene.js 등의 SK.hat === 'party' 분기들 (12-22)
// 낮 하늘에 연, 색동 띠·청사초롱·비단 복주머니, 직원은 색동 소매 + 갓. 빨강+금색 조합은 중국풍이라 피한다
{
const SAEK = ['#e8304a', '#ffd23f', '#3cb44c', '#2b6fd6', '#ff7ab0']; // 색동 다섯 빛깔
const K = '#16141c';
const pouch = (x, y, i) => { // 비단 복주머니 (분홍·연두·하늘 중 하나, 매듭 끈은 다른 색)
  const [c, d, s] = [['#ff8fb1', '#d8608a', '#2b6fd6'], ['#7cd67c', '#3c9a48', '#e8304a'], ['#6fb6ff', '#3a7ad0', '#ff8fb1']][i % 3];
  R(x + 1, y, 4, 1, s); R(x + 2, y - 1, 2, 1, s); R(x, y + 1, 6, 4, c); R(x + 1, y + 5, 4, 1, d); R(x + 1, y + 2, 4, 1, '#ffffff99');
};
// ponytail: 설날은 음력이라 날짜표로 넣었다(2027~2035). 그 뒤는 표에 줄을 더하면 된다
const SEOLLAL = { 2027: '02-07', 2028: '01-27', 2029: '02-13', 2030: '02-03', 2031: '01-23', 2032: '02-11', 2033: '01-31', 2034: '02-19', 2035: '02-08' };
THEME('newyear', {
  name: '새해', order: 3, sw: '#ff8fb1', wall: '#fff3d6', stripe: '#f8e6c0', sky: '#8fd3ff', rug: '#f2b84a',
  water: '#bfe8ff', led: ['#ff8fb1', '#7cd67c'], cushion: '#ff8fb1', cushionTrim: '#fff6c0',
  hi: ['새해 복 많이 받으세요!', '세뱃돈 주세요!', '떡국 먹고 한 살 더!', '올해도 잘 부탁해요!'],
  icon: [{ p: '#ff8fb1', P: '#ffc0d4', d: '#d8608a', b: '#2b6fd6', y: '#ffd23f' }, '...........', '.pp.ppp.pp.', '..ppppppp..', '....ppp....', '...bbbbb...', '..ppbpbpp..', '.pPpbpbppp.', 'pPppppppppp', 'pPpppyypppp', 'ppppppppppp', '.ppppppppp.', '..ddddddd..'],
  season(d, md) {
    const seol = SEOLLAL[d.getFullYear()];
    if (seol) { const s = new Date(d.getFullYear() + '-' + seol + 'T00:00'), diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - s) / 864e5); if (diff >= -2 && diff <= 2) return true; } // 설 연휴 앞뒤 이틀
    return md >= '12-31' || md <= '01-03';
  },
  deco: {
    floor() { // 노란 장판 + 색동 마름모 돗자리
      for (let ty = 44; ty < H; ty += 12) for (let tx = 0; tx < W; tx += 12) { const w = Math.min(12, W - tx); R(tx, ty, w, 12, ((tx + ty) / 12) % 2 ? '#e6c27a' : '#ebc984'); R(tx, ty, w, 1, '#c9a35a'); R(tx, ty, 1, 12, '#c9a35a'); }
      rug('#f6e7c8', '#ff8fb1', '#6fb6ff');
      rugDots((x, y, i) => { const c = ['#ff8fb1', '#7cd67c', '#6fb6ff', '#f2b84a'][i % 4]; R(x, y - 2, 1, 1, c); R(x - 1, y - 1, 3, 1, c); R(x - 2, y, 5, 1, c); R(x - 1, y + 1, 3, 1, c); R(x, y + 2, 1, 1, c); R(x, y, 1, 1, '#fff6c0'); });
      return true;
    },
    window(b, t) { // 창밖에 방패연 두 개가 바람에 흔들림
      if (RM.matches) return;
      for (const [ox, oy, i] of [[6, 12, 0], [19, 15, 1]]) {
        const kx = b.x + ox + Math.round(Math.sin(t * 1.3 + i * 2) * 2), ky = oy + Math.round(Math.cos(t * 1.1 + i) * 1);
        R(kx, ky, 5, 6, '#ffffff'); R(kx, ky, 5, 1, i ? '#2b6fd6' : '#e8304a'); R(kx, ky + 5, 5, 1, i ? '#2b6fd6' : '#e8304a'); R(kx + 2, ky + 2, 1, 2, '#8fd3ff'); // 방패연 (가운데 구멍)
        for (let j = 0; j < 4; j++) R(kx + 2 + Math.round(Math.sin(t * 4 + j) * 1), ky + 6 + j, 1, 1, SAEK[(j + i) % 5]); // 색동 꼬리
      }
    },
    wall(t) { // 천장 아래 색동 띠 + 청사초롱 + 복주머니 + 현수막
      for (let i = 0; i < 5; i++) R(0, 3 + i, W, 1, SAEK[(i + Math.floor(t * 3)) % 5]);
      for (const [lx, ly] of [[66, 10], [137, 10], [183, 10], [232, 10]]) { // 청사초롱: 위 빨강, 아래 파랑, 흔들흔들, 불빛 깜빡
        const sw = RM.matches ? 0 : Math.round(Math.sin(t * 2 + lx) * 1), cx = lx + sw;
        R(lx + 2, 8, 1, ly - 8, '#6b4e30'); R(cx, ly, 5, 1, '#3a2a1a'); R(cx, ly + 1, 5, 3, '#e8304a'); R(cx, ly + 4, 5, 3, '#2b6fd6'); R(cx, ly + 7, 5, 1, '#3a2a1a'); R(cx + 2, ly + 8, 1, 2, '#ffd23f');
        if (!RM.matches && Math.floor(t * 2 + lx) % 2) { g.globalAlpha = .3; R(cx - 1, ly, 7, 8, '#fff0a0'); g.globalAlpha = 1; }
      }
      pouch(9, 31, 0); pouch(237, 31, 2); // 벽에 건 복주머니
      const k = Math.floor(t * 2);
      R(104, 35, 70, 7, '#fffaf0'); for (let i = 0; i < 70; i += 2) { R(104 + i, 35, 2, 1, SAEK[(i / 2 + k) % 5]); R(104 + i, 41, 2, 1, SAEK[(i / 2 + k + 2) % 5]); } // 흰 바탕 + 색동 테
      T('새해 福 많이 받으세요', 139, 38.8, '#1f3a6b', 15, 'center', 700);
    },
    particles(t) { // 색동 꽃가루: 빙글 돌며(가로·세로 번갈아) 흩날림
      for (let i = 0; i < 50; i++) {
        const x = (i * 37 + Math.floor(Math.sin(t * 1.5 + i) * 4)) % (W - 2), y = 44 + ((t * (12 + i % 7 * 2) + i * 23) % 136), flip = Math.floor(t * 4 + i) % 2;
        R(x, y, flip ? 2 : 1, flip ? 1 : 2, SAEK[i % 5]);
      }
    },
    hat(p, hx, hy, y, back) { // 갓: 넓고 비치는 챙 + 높은 원통 모자 + 구슬 갓끈 (물건엔 복주머니)
      if (p.kind === 'obj') { // 물건 위엔 福 자 쓴 큰 복주머니 (서버 표지는 위가 천장이라 오른쪽 옆에)
        const top = y < 12, px = top ? hx + 8 : hx + 1, py = top ? y + 1 : y - 10, [c, d, st] = [['#ff8fb1', '#d8608a', '#2b6fd6'], ['#7cd67c', '#3c9a48', '#e8304a'], ['#6fb6ff', '#3a7ad0', '#ff8fb1']][hx % 3];
        R(px + 2, py, 5, 1, st); R(px + 3, py - 1, 3, 1, st); R(px + 1, py + 1, 7, 1, c); R(px, py + 2, 9, 6, c); R(px + 1, py + 8, 7, 1, d);
        T('福', px + 4.5, py + 5, '#1f3a6b', 20, 'center', 700); return;
      }
      g.globalAlpha = .8; R(hx - 3, y - 1, 16, 1, K); R(hx - 2, y - 2, 14, 1, K); g.globalAlpha = 1; // 챙 (말총이라 살짝 비침)
      R(hx + 2, y - 7, 6, 5, K); R(hx + 3, y - 8, 4, 1, K); R(hx + 2, y - 3, 6, 1, '#3a3442'); // 모자 몸통 + 띠
      R(hx + 3, y - 7, 1, 3, '#3a3442'); // 윤기
      if (!back) for (let j = 0; j < 5; j++) { R(hx, y + 1 + j * 2, 1, 1, '#c8823c'); R(hx + 9, y + 1 + j * 2, 1, 1, '#c8823c'); } // 구슬 갓끈
    },
    shabby(p, hx, hy, t, back) { // 삐딱하게 기운 갓, 챙이 반쯤 부러져 덜렁, 갓끈은 한쪽만
      g.globalAlpha = .8; R(hx - 3, t - 1, 8, 1, K); R(hx + 5, t, 4, 1, K); R(hx + 9, t + 1, 3, 1, K); g.globalAlpha = 1;
      R(hx, t - 6, 6, 5, K); R(hx + 1, t - 7, 4, 1, K); R(hx + 6, t - 5, 1, 4, K); R(hx + 2, t - 5, 2, 1, '#8a7a5a');
      if (!back) for (let j = 0; j < 4; j++) R(hx, t + 1 + j * 2, 1, 1, '#c8823c');
    },
    outfit(p, o) { // 색동 소매 + 흰 동정
      const { x, by, back, lUp, rUp, wave } = o;
      for (let j = 0; j < 3; j++) { R(x + 1, (lUp ? by - 3 : by) + j, 1, 1, SAEK[j]); R(x + 8 + (rUp ? wave : 0), (rUp ? by - 3 : by) + j, 1, 1, SAEK[j + 2]); }
      if (!back) { R(x + 3, by, 1, 1, '#ffffff'); R(x + 6, by, 1, 1, '#ffffff'); R(x + 4, by + 1, 2, 1, '#ffffff'); }
    },
    cat(H0) { for (let i = 0; i < H0.w; i++) R(H0.x + i, H0.y + 3, 1, 1, ['#ff8fb1', '#f2d24a', '#7cd67c', '#6fb6ff'][i % 4]); }, // 색동 목도리
    cabinet(b) { for (let i = 0; i < 5; i++) R(b.x, b.y + i, b.w, 1, SAEK[i]); }, // 캐비닛 머리에 색동 띠
    desk(b) { const cx = b.x + 12; pouch(b.x, b.y - 4, cx % 3); }, // 책상 위 복주머니
  },
});
}
