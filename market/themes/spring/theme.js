// 봄 테마. 옮겨 오기 전 자리: office/05-scene.js 등의 SK.hat === 'spring' 분기들 (12-22)
// 창밖 벚나무, 벽 위 벚꽃 가지, 꽃잎이 흩날림. 직원은 벚꽃 머리핀
{
const blossom = (x, y, big) => { // 벚꽃 한 송이: 분홍 꽃잎 4장 + 노란 가운데 (big 이면 꽃잎 2칸)
  const P = '#ffb7c9', w = big ? 2 : 1;
  R(x - w, y, w, 1, P); R(x + 1, y, w, 1, P); R(x, y - w, 1, w, P); R(x, y + 1, 1, w, P); R(x, y, 1, 1, '#ffd23f');
};
THEME('spring', {
  name: '봄', order: 4, sw: '#ff9ab8', wall: '#fff2f6', stripe: '#ffe3ec', base: '#e88aa8', sky: '#a8dcff', rug: '#ffb7c9',
  water: '#ffc8d8', led: ['#ff9ab8', '#9be07c'], cushion: '#ffb7c9',
  hi: ['벚꽃 보러 가요!', '봄바람 좋다~', '점심은 벚꽃 아래서!', '꽃가루 알레르기가…'],
  icon: [{ p: '#ffb7c9', P: '#ff8fb1', y: '#ffd23f', w: '#fff2f6' }, '...........', '....pp.....', '...pPPp....', '.pp.PP.pp..', 'pPPpyypPPp.', 'pPPyyyyPPp.', '.ppyyyypp..', '..pPPpPPp..', '.pPPp.pPPp.', '.pPp...pPp.', '..p.....p..', '...........'],
  season: (d, md) => md >= '03-28' && md <= '04-12',
  deco: {
    floor() { // 밝은 마루 + 연두 꽃밭 러그
      planks('#e8cfa8', '#f0d9b4', '#c9a982', '#f6e2c4'); rug('#cdeaa8', '#ff9ab8', '#ffffff');
      rugDots((x, y, i) => { const c = i % 2 ? '#ff9ab8' : '#ffffff'; R(x - 1, y, 3, 1, c); R(x, y - 1, 1, 3, c); R(x, y, 1, 1, '#ffe066'); if (i % 3 === 0) R(x + 4, y + 4, 1, 2, '#7cc860'); }, 12);
      return true;
    },
    window(b) { // 창밖: 아래로 벚나무 꽃 덩어리
      const x = b.x;
      for (const [cx, cy, r] of [[x + 6, 28, 7], [x + 17, 30, 6], [x + 27, 27, 6]]) for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); R(Math.max(x, cx - w), cy + dy, Math.min(cx + w, x + 30) - Math.max(x, cx - w), 1, '#ffc8d8'); }
      for (let i = 0; i < 14; i++) { const px = x + (i * 7) % 29, py = 22 + (i * 5) % 10; R(px, py, 1, 1, i % 2 ? '#ff9ab8' : '#ffffff'); } // 꽃송이 점
      R(x + 15, 31, 2, 1, '#8a5a3a');
    },
    wall() { // 천장 아래 벚꽃 가지 + 꽃 무리
      for (let x = 0; x < W; x++) R(x, 4 + Math.round(Math.sin(x / 9) * 1.5), 1, 1, '#8a5a3a');
      for (let x = 4; x < W; x += 9) { const y = 5 + Math.round(Math.sin(x / 9) * 1.5); blossom(x, y + 1, x % 18 === 4); if (x % 27 === 13) blossom(x + 3, y + 4, false); }
    },
    floorItems(list) {
      list.push([176, () => { // 왼쪽 아래 벚나무 + 발밑 꽃잎
        // 굵은 줄기가 비스듬히 갈라져 가지를 뻗고, 가지 끝마다 꽃 무리가 구름처럼 뭉게뭉게 (한 덩어리 공 모양이 아니게)
        const BR = '#5a3a2a', BL = '#7a5238';
        R(22, 164, 4, 12, BR); R(21, 172, 6, 4, BR); R(23, 165, 1, 9, BL); // 밑동
        line(23, 165, 14, 152, BR); line(24, 165, 15, 152, BR); line(25, 164, 34, 150, BR); line(25, 163, 35, 150, BR); line(24, 164, 25, 146, BR); // 큰 가지 셋
        line(14, 152, 6, 149, BR); line(15, 153, 10, 158, BR); line(34, 150, 42, 152, BR); line(30, 156, 39, 158, BR); line(25, 148, 20, 143, BR); line(25, 148, 31, 142, BR); // 잔가지
        const puff = (cx, cy, w, h) => { // 꽃 무리: 가운데 연분홍, 위쪽 하이라이트, 아래쪽 진분홍 그늘, 가장자리는 들쭉날쭉
          for (let dy = -h; dy <= h; dy++) { const k = Math.round(w * Math.sqrt(1 - (dy * dy) / ((h + .5) * (h + .5)))); R(cx - k + ((dy + cx) % 2), cy + dy, k * 2 - ((dy + cx) % 2), 1, dy > h / 2 ? '#ff9ab8' : '#ffc8d8'); }
          R(cx - Math.floor(w / 2), cy - h + 1, Math.max(1, w - 1), 1, '#ffe6ee'); R(cx - w + 1, cy, 1, 1, '#ffe6ee'); R(cx + w - 2, cy + 1, 1, 1, '#ff8fb1');
        };
        for (const [cx, cy, w, h] of [[7, 148, 5, 3], [14, 145, 6, 4], [21, 141, 6, 4], [30, 140, 6, 4], [38, 145, 6, 4], [43, 151, 4, 3], [11, 156, 5, 3], [38, 157, 5, 3], [25, 150, 5, 3]]) puff(cx, cy, w, h);
        if (!RM.matches) for (let i = 0; i < 6; i++) { const k = ((now / 2600) + i / 6) % 1; R(10 + i * 6 + Math.round(Math.sin(k * 9 + i) * 2), 150 + Math.floor(k * 26), 1, 1, i % 2 ? '#ffb7c9' : '#ffe6ee'); } // 나무에서 떨어지는 꽃잎
        for (let i = 0; i < 14; i++) R(6 + (i * 13) % 36, 175 + (i % 3), 2, 1, i % 2 ? '#ffb7c9' : '#ff9ab8');
      }]);
    },
    particles(t) { // 비스듬히 날리는 꽃잎
      for (let i = 0; i < 44; i++) { const y = 44 + ((t * (7 + i % 5 * 2) + i * 29) % 136), x = ((i * 41 + t * (5 + i % 3 * 2) + Math.sin(t * 2 + i) * 4) % (W + 2) + W + 2) % (W + 2) - 2, f = Math.floor(t * 3 + i) % 3; R(x, y, f ? 2 : 1, 1, i % 3 ? '#ffb7c9' : '#ff9ab8'); }
    },
    hat(p, hx, hy, y) {
      if (p.kind === 'obj') { const top = y < 12, vx = top ? hx + 10 : hx + 4, vy = top ? y + 4 : y - 4; R(vx, vy, 3, 4, '#e8f4ff'); R(vx, vy, 3, 1, '#bcd8f0'); R(vx + 1, vy - 3, 1, 3, '#8a5a3a'); blossom(vx + 1, vy - 4, false); blossom(vx - 1, vy - 2, false); blossom(vx + 3, vy - 2, false); return; } // 물건 위엔 벚꽃 꽂은 병
      blossom(hx + 8, y + 1, false); blossom(hx + 6, y - 1, false); // 머리 오른쪽에 벚꽃 핀 두 송이
    },
    shabby(p, hx, hy, t) { // 머리에 꽂은 꽃은 시들어 축 처짐 (갈색 꽃잎이 뚝뚝)
      R(hx + 7, t - 1, 1, 3, '#6b5a3a'); R(hx + 8, t - 2, 2, 1, '#8a6a4a'); R(hx + 9, t - 1, 2, 2, '#b08a6a'); R(hx + 10, t + 1, 1, 1, '#b08a6a');
      if (!RM.matches) { const k = (now / 1600) % 1; R(hx + 10, t + 2 + Math.floor(k * 10), 1, 1, '#b08a6a'); }
    },
    cat(H0) { const e = H0.x + H0.w - 1; R(e - 1, H0.y - 2, 3, 1, '#ff9ab8'); R(e, H0.y - 3, 1, 3, '#ff9ab8'); R(e, H0.y - 2, 1, 1, '#ffe066'); }, // 귀에 벚꽃
    cabinet(b) { R(b.x + 2, b.y - 1, b.w - 4, 1, '#8a5a3a'); blossom(b.x + 4, b.y - 2, false); blossom(b.x + 9, b.y - 2, false); blossom(b.x + 13, b.y - 1, false); }, // 위에 걸친 벚꽃 가지
    desk(b) { R(b.x, b.y - 3, 3, 3, '#e8f4ff'); R(b.x + 1, b.y - 6, 1, 3, '#8a5a3a'); blossom(b.x + 1, b.y - 7, false); }, // 책상 위 벚꽃 한 가지
  },
});
}
