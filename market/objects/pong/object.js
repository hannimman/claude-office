// 탁구대 (12-22 본체 office/02-people.js, 05-scene.js 등에서 떼어 냄). 이 폴더를 지우면 탁구만 사라지고 쉬는 직원은 수다만 떤다.
// 쉬는 직원 둘이 마주 서서 친다. 공이 오면 폴짝 뛰며 채를 휘두르고, 치면서 떠든다. 옮기면 그림·공·서는 자리가 모두 따라간다.
// 본체에서 쓰는 것: R RM now rnd people pose LINES
// 처음 1개, 0~10개까지 놓을 수 있다 (12-22)
'use strict';
{
const ballK = () => (RM.matches ? .5 : (now / 650) % 2);
const ballU = () => { const k = ballK(); return k < 1 ? k : 2 - k; }; // 공 자리 0(왼쪽) ~ 1(오른쪽). 양쪽을 오간다
const onLeft = (o, p) => p.x < o.at.x;
const hitNow = (o, p) => (onLeft(o, p) ? ballU() < .18 : ballU() > .82); // 공이 내 쪽에 왔나 (치는 순간)
OFFICE.many({
  id: 'pong', name: '탁구대', icon: '🏓', desc: '쉬는 직원 둘이 가끔 탁구를 칩니다. 끄면 수다만 떱니다.',
  start: [{ x: 122, y: 171 }],
  make: () => [{
    place: { w: 36, h: 11, stands: [[-8, -5], [44, -5]] }, // stands: 양옆에 서는 자리
    y() { return this.at.y - 6; },
    draw() {
      const { x } = this.at, y = this.at.y - 11; // y: 상판 위쪽
      R(x + 2, y + 7, 2, 4, '#3a3f4a'); R(x + 32, y + 7, 2, 4, '#3a3f4a');
      R(x, y, 36, 7, '#2f8a5f'); R(x, y, 36, 1, '#e9f5ee'); R(x, y + 6, 36, 1, '#e9f5ee'); R(x, y + 3, 36, 1, '#ffffff66');
      R(x + 17, y - 1, 2, 8, '#f4f4f4');
      if (people.filter((p) => pose(p) === this.id).length < 2) { R(x + 6, y + 2, 3, 2, '#e2574c'); R(x + 27, y + 3, 3, 2, '#e2574c'); return; } // 쉬는 탁구채. 할 일 이름 = 이 탁구대의 id
      R(x + 1 + ballU() * 34, y + 2 - Math.round(Math.sin((ballK() % 1) * Math.PI) * 6), 1, 1, '#ffffff');
    },
    play() { return people.some((p) => p.task?.obj === this.id) ? null : { // 이 대에서 치는 중이거나 치러 오는 중이면 null
      ms: 22000, hello: ['탁구 한 판? 🏓', '좋지!'], bye: [rnd(LINES.staff.pongWin), rnd(LINES.staff.pongLose)],
      label: '🏓 탁구', going: '탁구 치러 가는 중', litter: 'tissue' }; },
    taskTick(p) { // 치면서 떠들기
      const t = p.task; if (now <= (t.nextLine || 0)) return;
      if (t.nextLine) { const [s, m] = rnd(LINES.staff.pong); p.say(s, 1600); p.feel(m, 1400); }
      t.nextLine = now + 2500 + Math.random() * 4000;
    },
    taskPose(p) { const hit = hitNow(this, p); return { hop: hit ? 2 : 0, left: hit && !onLeft(this, p), right: hit && onLeft(this, p) }; }, // 폴짝 뛰며 탁구대 쪽 팔을 든다
    taskDraw(p, { x, by }) { // 탁구채 (손에 들고)
      const l = onLeft(this, p), px = l ? x + 9 : x - 1, py = hitNow(this, p) ? by - 6 : by + 2;
      R(px, py, 2, 2, '#e2574c'); R(px + (l ? 0 : 1), py + 2, 1, 1, '#8a5a3a');
    },
    under: true, hit(x, y) { return x >= this.at.x && x < this.at.x + 36 && y >= this.at.y - 13 && y < this.at.y + 1; }, // 기능을 연결하면 눌린다
  }],
});
}
