// 서버 랙 (12-22 본체 05-scene 에서 떼어 냄). 직원이 명령을 실행하러 온다(work: exec). 처음 3개, 0~10개. 바닥 어디든 옮긴다
// 연결된 기능이 lamps(상태 목록)를 내주면 값이 있는 것만 차례로 랙에 주고 왼쪽에 띠를 켠다. 남는 랙은 불이 없고, 누르면 첫째 것을 연다
'use strict';
{
const COL = { ok: '#5fff8f', run: '#5fd6ff', warn: '#ffcf5a', bad: '#ff4d4d', idle: '#6a7080' };
function mine(o) { // 이 랙이 맡은 상태 { part: 목록에서 몇 번째, level }. 값이 하나도 없으면 part 는 undefined. 따로따로면 이 랙만 받으니 첫째 것
  const lamps = o.show('lamps') || [], on = [...lamps.keys()].filter((i) => lamps[i]), k = OFFICE.isSplit('rack') ? 0 : OFFICE.copies('rack').filter((n) => OFFICE.get(`rack-${n}`)).indexOf(OFFICE.copyOf(o).n);
  return { part: on[k] ?? on[0], level: lamps[on[k]] };
}
function lamp(x, y, level) { // 초록 정상, 파랑 진행 중, 노랑 확인 필요, 빨강 문제, 회색 기록 없음. 노랑·빨강은 깜빡임
  if (!level) return;
  const blink = (level === 'bad' || level === 'warn') && !RM.matches && Math.floor(now / (level === 'bad' ? 300 : 700)) % 2;
  R(x + 1, y + 1, 1, 30, blink ? '#2b2f38' : COL[level] || COL.idle);
  if (level === 'bad' && blink) { g.globalAlpha = .25; R(x - 1, y - 2, 16, 36, '#ff4d4d'); g.globalAlpha = 1; }
}
OFFICE.many({
  id: 'rack', name: '서버 랙', icon: '🖥️', desc: '직원이 명령을 실행할 때 옵니다. 랙마다 상태 불이 있습니다. 하나도 없으면 책상에서 실행합니다.',
  takes: { lamps: '상태 불' },
  start: [{ x: 256, y: 54 }, { x: 274, y: 54 }, { x: 292, y: 54 }], // 원래 사무실대로 셋 (12-23 사용자)
  make: () => [{
    place: { w: 14, h: 4 }, work: { kind: 'exec', spots: [{ x: 7, y: 4 }] }, // 직원은 앞에 선다
    y() { return this.at.y; },
    draw() {
      const fast = now < execUntil, t = now / 1000, { x } = this.at, y = this.at.y - 32 /* 그림 맨 위 */, using = people.some((p) => pose(p) === 'exec' && p.task.target.src === this.id);
      R(x, y, 14, 32, '#2b2f38'); R(x + 1, y + 1, 12, 30, '#363b46');
      for (let r = 0; r < 7; r++) {
        R(x + 2, y + 2 + r * 4, 10, 3, '#1f232a');
        for (let c = 0; c < 3; c++) {
          const on = Math.sin(x * 7 + r * 13 + c * 31 + t * (fast ? 11 : 1.6) * (1 + c * .37)) > (using ? -.2 : .3);
          if (on) R(x + 7 + c * 2, y + 3 + r * 4, 1, 1, SK.led ? SK.led[(c + r) % 2] : c === 2 ? '#ffcf5a' : '#5fff8f');
        }
      }
      lamp(x, y, mine(this).level);
    },
    under: true, hit(x, y) { return x >= this.at.x && x < this.at.x + 14 && y >= this.at.y - 32 && y < this.at.y + 1; }, part() { return mine(this).part; },
  }],
});
}
