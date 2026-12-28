// 할로윈 테마. 옮겨 오기 전 자리: office/05-scene.js 등의 SK.hat === 'witch' 분기들 (12-22)
{
const K = '#16141c';
const pumpkin = (x, y) => { R(x - 3, y - 4, 7, 4, '#ff7a1a'); R(x - 2, y - 5, 5, 1, '#ff9a3c'); R(x, y - 6, 1, 1, '#4f9a5a'); R(x - 1, y - 3, 1, 1, '#2b1a0a'); R(x + 1, y - 3, 1, 1, '#2b1a0a'); R(x - 1, y - 1, 3, 1, '#2b1a0a'); };
THEME('halloween', {
  name: '할로윈', order: 1, sw: '#ff7a1a', floor: ['#6b5a49', '#75634f'], wall: '#3f3150', stripe: '#4a3a5e', base: '#2a1f36', sky: '#2a1640', night: true, moon: '#ffb347', rug: '#8a4ab0',
  water: '#8ff06a', led: ['#ff7a1a', '#b66dff'], cushion: '#7a3fa0', cushionTrim: '#2b1a3a',
  cat: ['#3a3046', '#5e4c74', '#c8ff4a'], catGlow: '#ff9a3c', // 눈이 빛나는 검은 고양이. 어두운 바닥에 묻혀서 둘레에 호박빛 테두리
  hi: ['해피 할로윈!', '트릭 오어 트릿!', '사탕 안 주면 장난칠 거예요'],
  icon: [{ g: '#4f9a5a', o: '#ff7a1a', O: '#ffb347', k: '#2b1a0a' }, '.....gg....', '......g....', '..ooOoOoo..', '.oOoooooOo.', 'oookooookoo', 'ookkkookkko', 'ooooooooooo', 'oookokokooo', '.ooookkkoo.', '..ooooooo..', '...........', '...........'],
  season: (d, md) => md >= '10-25' && md <= '10-31',
  deco: {
    floor() { // 어두운 보랏빛 마루 + 은은한 별 무늬 러그 (호박 45개는 난잡해서 뺌, 12-07 사용자)
      planks('#4a3c50', '#54445a', '#2f2538', '#5e4c66'); rug('#2e1a40', '#ff7a1a', '#120c18');
      rugDots((x, y, i) => { if (i % 2) return; R(x, y - 1, 1, 3, '#5a3a78'); R(x - 1, y, 3, 1, '#5a3a78'); });
      return true;
    },
    window(b, t) { // 창밖에 박쥐
      if (RM.matches) return;
      const x = b.x, bx = x + Math.floor((t * 6 + x) % 40) - 6, by = 16 + Math.floor(Math.sin(t * 2) * 2), w = Math.floor(t * 6) % 2;
      if (bx > x && bx < x + 26) { R(bx, by, 3, 1, '#120c18'); R(bx - 2, by - w, 2, 1, '#120c18'); R(bx + 3, by - w, 2, 1, '#120c18'); }
    },
    wall(t) { // 거미줄 + 벽에 붙은 박쥐
      for (let i = 0; i < 8; i++) { R(i, 3 + i, 1, 1, '#d9d4e8'); R(i * 2, 3, 1, 1, '#d9d4e8'); R(0, 3 + i * 2, 1, 1, '#d9d4e8'); }
      for (let i = 0; i < 8; i++) { R(W - 1 - i, 3 + i, 1, 1, '#d9d4e8'); R(W - 1 - i * 2, 3, 1, 1, '#d9d4e8'); }
      for (const [bx, by] of [[64, 30], [138, 8], [184, 30]]) { const w = Math.floor(t * 3 + bx) % 2; R(bx, by, 3, 2, '#120c18'); R(bx - 2, by - w, 2, 1, '#120c18'); R(bx + 3, by - w, 2, 1, '#120c18'); R(bx + 1, by, 1, 1, '#ff4d4d'); }
    },
    floorItems(list) { // 바닥 호박 (캐비닛 위 호박은 아래 cabinet)
      [[12, 174], [200, 176], [66, 54]].forEach(([x, y]) => list.push([y, () => pumpkin(x, y)]));
    },
    hat(p, hx, hy, y) { R(hx - 2, y, 14, 1, '#2b2235'); R(hx + 2, y - 3, 6, 3, '#2b2235'); R(hx + 3, y - 6, 4, 3, '#2b2235'); R(hx + 4, y - 8, 3, 2, '#2b2235'); R(hx + 6, y - 9, 2, 1, '#2b2235'); R(hx + 2, y - 1, 6, 1, '#9b59b6'); },
    shabby(p, hx, hy, t) { // 끝이 꺾여 접힌 마녀 모자, 챙 한쪽이 뜯겨 나감, 덧댄 천
      R(hx - 2, t, 10, 1, K); R(hx + 10, t, 2, 1, K); R(hx + 2, t - 3, 6, 3, K); R(hx + 3, t - 5, 4, 2, K); R(hx + 7, t - 5, 2, 1, K); R(hx + 8, t - 4, 2, 2, K);
      R(hx + 3, t - 2, 2, 2, '#8a7a5a'); R(hx + 5, t - 2, 1, 1, '#d9d4e8');
    },
    cat(H0) { const m = H0.x + (H0.w >> 1); R(H0.x - 1, H0.y - 1, H0.w + 2, 1, '#7a3fa0'); R(m - 1, H0.y - 3, 3, 2, '#2a1f36'); R(m - 1, H0.y - 2, 3, 1, '#ff7a1a'); R(m, H0.y - 4, 1, 1, '#2a1f36'); }, // 작은 마녀 모자
    cabinet(b) { for (let d = 0; d < 3; d++) R(b.x + 6, b.y + 5 + d * 8, 4, 1, '#ff7a1a'); R(b.x, b.y + 1, 3, 1, '#d9d4e8'); R(b.x, b.y + 2, 1, 2, '#d9d4e8'); R(b.x + 1, b.y + 2, 1, 1, '#d9d4e8'); pumpkin(b.x + (b.w >> 1), b.y); }, // 주황 손잡이 + 거미줄 + 위에 얹은 호박
    desk(b) { R(b.x + 1, b.y - 2, 3, 2, '#ff7a1a'); R(b.x + 2, b.y - 3, 1, 1, '#4f9a5a'); }, // 작은 호박
  },
});
}
