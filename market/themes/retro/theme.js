// 8비트 테마. 옮겨 오기 전 자리: office/05-scene.js 등의 SK.hat === 'cap' 분기들 (12-22)
// 8비트 게임 느낌: 파란 하늘, 벽돌 벽, 초록 덤불, 금화. 특정 게임 캐릭터·로고는 넣지 않는다
{
const coin = (x, y, t) => { // 빙글 도는 금화 (폭이 3 → 1 → 3)
  const w = [3, 2, 1, 2][Math.floor(t * 5 + x) % 4], cx = x + Math.floor((3 - w) / 2);
  R(cx, y, w, 4, '#fcd800'); if (w > 1) R(cx, y + 1, 1, 2, '#fff6a0'); R(cx, y + 3, w, 1, '#c89000');
};
const walker = { x: 110, dir: 1 }; // 바닥을 왔다 갔다 하는 화난 벽돌이
function drawWalker() {
  if (!RM.matches) { walker.x += walker.dir * .25; if (walker.x > 196 || walker.x < 104) walker.dir *= -1; }
  const x = Math.round(walker.x), y = 166, step = Math.floor(now / 200) % 2;
  R(x, y, 8, 6, '#c8641e'); R(x, y + 3, 8, 1, '#8a3c10'); R(x + 4, y, 1, 3, '#8a3c10'); R(x + 2, y + 4, 1, 2, '#8a3c10');
  const e = walker.dir > 0 ? 1 : 0; // 가는 쪽을 본다
  R(x + 1 + e, y + 1, 2, 2, '#ffffff'); R(x + 5 + e, y + 1, 2, 2, '#ffffff'); R(x + 2 + e, y + 2, 1, 1, '#1a1a1a'); R(x + 6 + e, y + 2, 1, 1, '#1a1a1a');
  R(x + 1 + e, y, 2, 1, '#1a1a1a'); R(x + 5 + e, y, 2, 1, '#1a1a1a'); // 화난 눈썹
  R(x + (step ? 0 : 1), y + 6, 3, 2, '#3a2418'); R(x + (step ? 5 : 4), y + 6, 3, 2, '#3a2418'); // 발
}
THEME('retro', {
  name: '8비트', order: 6, sw: '#e83c3c', floor: ['#c8783c', '#b86a30'], wall: '#c8641e', brick: '#8a3c10', base: '#6a2c08', sky: '#5c94fc', rug: '#3cb44c',
  water: '#5cd8fc', led: ['#fcd800', '#3cb44c'], cushion: '#e83c3c',
  cat: ['#5cc84c', '#2f8a3a', '#2b2235'], // 초록 공룡 고양이
  hi: ['렛츠고!', '오늘도 스테이지 클리어!', '코인 모으러 왔어요'],
  icon: [{ y: '#fcd800', w: '#fff6a0', o: '#c89000' }, '...........', '....yyy....', '..yyyyyyy..', '..ywyoyyy..', '.yywyoyyyy.', '.yywyoyyyy.', '.yywyoyyyy.', '.yywyoyyyy.', '..yyyyyyy..', '..yyoooyy..', '....yyy....', '...........'],
  deco: {
    floor() { // 땅 블록 + 잔디 체크 러그에 금화
      for (let ty = 44; ty < H; ty += 8) for (let tx = 0; tx < W; tx += 8) { R(tx, ty, 8, 8, '#c8783c'); R(tx, ty, 8, 1, '#e89858'); R(tx, ty, 1, 8, '#e89858'); R(tx, ty + 7, 8, 1, '#8a3c10'); R(tx + 7, ty, 1, 8, '#8a3c10'); }
      rug('#3cb44c', '#1e6a28', null);
      for (let x = 100; x < 236; x += 4) for (let y = 64; y < 134; y += 4) if (((x + y) / 4) % 2) R(x, y, 4, 4, '#34a044');
      rugDots((x, y, i) => { if (i % 2) return; R(x - 1, y - 2, 2, 1, '#fcd800'); R(x - 2, y - 1, 4, 3, '#fcd800'); R(x - 1, y + 2, 2, 1, '#fcd800'); R(x - 1, y - 1, 1, 3, '#c89000'); });
      return true;
    },
    window(b) { // 창밖 초록 언덕
      if (RM.matches) return;
      const x = b.x; R(x + 2, 26, 12, 6, '#3cb44c'); R(x + 4, 24, 8, 2, '#3cb44c'); R(x + 6, 23, 4, 1, '#3cb44c'); R(x + 7, 26, 1, 2, '#1e6a28'); R(x + 18, 28, 12, 4, '#58d058'); R(x + 20, 27, 8, 1, '#58d058');
    },
    wall(t) { // 빈 벽에 금화가 둥실, 벽 아래에 초록 덤불
      for (const [cx, cy] of [[66, 20], [137, 18], [183, 22]]) coin(cx, cy + (RM.matches ? 0 : Math.round(Math.sin(t * 2 + cx))), t);
      for (const bx of [134, 180, 228]) { R(bx, 38, 12, 3, '#3cb44c'); R(bx + 2, 36, 8, 2, '#3cb44c'); R(bx + 3, 35, 2, 1, '#58d058'); R(bx + 7, 35, 2, 1, '#58d058'); }
    },
    floorItems(list) {
      list.push([174, drawWalker]);
      list.push([176, () => { // 구석의 초록 언덕 + 떠 있는 벽돌 블록 위 금화
        R(6, 166, 30, 10, '#3cb44c'); R(10, 162, 22, 4, '#3cb44c'); R(15, 159, 12, 3, '#3cb44c'); R(18, 157, 6, 2, '#58d058');
        R(14, 166, 1, 3, '#1e6a28'); R(25, 164, 1, 3, '#1e6a28'); R(20, 170, 1, 3, '#1e6a28');
      }], [152, () => {
        for (let i = 0; i < 3; i++) { R(160 + i * 8, 146, 8, 6, '#c8641e'); R(160 + i * 8, 149, 8, 1, '#8a3c10'); R(160 + i * 8, 146, 1, 3, '#8a3c10'); R(164 + i * 8, 149, 1, 3, '#8a3c10'); }
        coin(171, 139 + (RM.matches ? 0 : Math.round(Math.sin(now / 400))), now / 1000);
      }]);
    },
    hat(p, hx, hy, y, back) {
      if (p.kind === 'jj' || p.kind === 'gg') { // 악당: 모자 대신 양옆 뿔 + 빨간 뻗친 머리 (괄괄이는 작게)
        const HN = '#f4e0a0', big = p.kind === 'jj';
        for (const [bx, tip] of [[hx - 2, hx - 3], [hx + 10, hx + 12]]) { R(bx, y, 2, 2, HN); R(tip, y - 2, 1, 2, HN); R(tip === hx - 3 ? hx - 2 : hx + 11, y - 1, 1, 1, HN); }
        const HR = '#e8501e';
        if (big) { R(hx + 2, y - 3, 6, 3, HR); R(hx + 3, y - 5, 1, 2, HR); R(hx + 6, y - 5, 1, 2, HR); R(hx + 4, y - 4, 2, 1, HR); }
        else { R(hx + 3, y - 4, 4, 2, HR); R(hx + 4, y - 5, 1, 1, HR); }
        return;
      }
      if (p.kind === 'obj') { // 물건 위엔 모자 대신 반짝이며 통통 튀는 별 (색이 돌아간다)
        const k = Math.floor(now / 120), c = RM.matches ? '#fcd800' : ['#fcd800', '#ffffff', '#ff9a3c', '#fcd800'][k % 4], o = '#c89000';
        const top = y < 12; // 서버 표지는 천장에 붙어 있어 위가 없다: 표지 오른쪽 옆에
        const sx = top ? hx + 9 : hx + 2, sy = (top ? y + 2 : y - 9) - (RM.matches ? 0 : Math.round(Math.abs(Math.sin(now / 300)) * 2));
        ['....#....', '...###...', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.###.###.', '.##...##.', '##.....##'].forEach((row, yy) =>
          [...row].forEach((ch, xx) => ch === '#' && R(sx - 1 + xx, sy - 2 + yy, 1, 1, c)));
        R(sx + 2, sy + 2, 1, 2, '#1a1a1a'); R(sx + 4, sy + 2, 1, 2, '#1a1a1a'); // 눈
        R(sx + 3, sy - 2, 1, 1, o);
        return;
      }
      // 머리보다 불룩한 둥근 빵모자 + 앞 챙. 사람마다 빨강·초록 (로고는 없음)
      const id = String(p.sid || p.name || ''), green = [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 2;
      const [c, d, l] = green ? ['#3cb44c', '#1e7a2c', '#7ce07c'] : ['#e83c3c', '#a82020', '#ff8080'];
      R(hx - 1, y - 2, 12, 2, c); R(hx, y - 4, 10, 2, c); R(hx + 2, y - 5, 6, 1, c); R(hx + 2, y - 4, 3, 1, l);
      if (!back) R(hx - 1, y, 12, 1, d); else R(hx - 1, y, 12, 1, c);
    },
    outfit(p, o) { // 악당: 등에 가시 등껍질 (앞모습이면 양옆으로 삐져나옴)
      if (p.kind !== 'jj' && p.kind !== 'gg') return;
      const { x, by, back } = o, SG = '#3cb44c', SD = '#1e7a2c', SP = '#f4f1ea';
      if (back) { R(x, by - 1, 10, 6, SG); R(x, by + 5, 10, 1, '#f4e0a0'); R(x + 3, by + 1, 4, 2, SD); for (const [sx, sy] of [[x + 1, by], [x + 4, by - 2], [x + 8, by], [x + 2, by + 3], [x + 7, by + 3]]) R(sx, sy, 1, 1, SP); }
      else { R(x - 2, by - 1, 2, 5, SG); R(x + 10, by - 1, 2, 5, SG); R(x - 3, by, 1, 1, SP); R(x + 12, by, 1, 1, SP); R(x - 3, by + 2, 1, 1, SP); R(x + 12, by + 2, 1, 1, SP); }
    },
    cat(H0) { // 머리 위 빨간 볏 + 흰 주둥이
      R(H0.x + 1, H0.y - 2, 1, 2, '#e83c3c'); if (H0.w > 3) R(H0.x + 2, H0.y - 2, 1, 2, '#e83c3c');
      if (H0.nose) R(H0.nose[0], H0.nose[1], H0.nose[2] || 1, 1, '#ffffff');
    },
    cabinet(b) { for (let d = 0; d < 3; d++) R(b.x + 6, b.y + 5 + d * 8, 4, 1, '#fcd800'); for (const [dx, dy] of [[1, 1], [b.w - 2, 1], [1, b.h - 3], [b.w - 2, b.h - 3]]) R(b.x + dx, b.y + dy, 1, 1, '#2b2235'); }, // 금 손잡이 + 모서리 못
    desk(b) { coin(b.x + 1, b.y - 4, now / 1000); }, // 책상 위 금화
    plant(b) { // 파리지옥 화분. 평소엔 천천히, 사람이 가까우면 빠르게 입을 다문다
      const x = b.x + (b.w >> 1), y = b.y + b.h;
      const near = people.some((p) => !p.outside && Math.abs(p.x - x) < 16 && Math.abs(p.y - y) < 12);
      const open = RM.matches || Math.floor(now / (near ? 150 : 700)) % 2, sw = RM.matches ? 0 : Math.round(Math.sin(now / 500));
      R(x - 3, y - 4, 6, 4, '#c26a3d'); R(x - 2, y - 4, 4, 1, '#d98455');
      R(x, y - 10, 1, 6, '#2f7a3a'); R(x - 3, y - 7, 3, 2, '#4f9a5a'); R(x + 1, y - 8, 3, 2, '#4f9a5a'); // 줄기 + 잎
      const hx = x - 3 + sw, hy = y - 16;
      const RD = '#e02828', DK = '#8a1010', SP = '#ffffff'; // 빨간 머리 + 흰 가시
      if (open) { // 위턱·아래턱이 벌어지고 안쪽에 이빨
        R(hx, hy, 7, 2, RD); R(hx + 1, hy - 1, 5, 1, RD); R(hx + 1, hy + 2, 5, 2, DK); R(hx, hy + 4, 7, 2, RD); R(hx + 1, hy + 6, 5, 1, RD);
        for (let i = 1; i < 6; i += 2) { R(hx + i, hy + 2, 1, 1, SP); R(hx + i + 1, hy + 3, 1, 1, SP); }
      } else { // 다문 입: 동그란 빨간 머리에 이빨 줄
        R(hx, hy + 1, 7, 5, RD); R(hx + 1, hy, 5, 1, RD); R(hx, hy + 3, 7, 1, DK); for (let i = 0; i < 7; i += 2) R(hx + i, hy + 3, 1, 1, SP);
        R(hx - 1, hy + 2, 1, 1, SP); R(hx + 7, hy + 2, 1, 1, SP); R(hx + 3, hy - 1, 1, 1, SP); R(hx - 1, hy + 5, 1, 1, SP); R(hx + 7, hy + 5, 1, 1, SP);
      }
      return true;
    },
  },
});
}
