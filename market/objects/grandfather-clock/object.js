// 괘종시계: 진짜 시각을 가리키고 추가 흔들린다. 누르면 댕~ 울리며 시각을 알려 주고, 가까운 직원이 한마디 한다
// 본체에서 쓰는 것: R T g S TS RM now sessions
'use strict';
{
const RING = 3000, NEAR = 150; // 울리는 시간(ms), 시계 소리가 들리는 거리
const FACE = [5, 9, 11, 13, 13, 15, 15, 15, 15, 15, 13, 13, 11, 9, 5]; // 둥근 시계판의 줄마다 폭 (15줄)
const dot = (x, y, w, c) => { g.fillStyle = c; g.fillRect(Math.round((x - w / 2) * S), Math.round((y - w / 2) * S), Math.round(w * S), Math.round(w * S)); }; // 도트보다 잘게. 바늘은 도트로 그리면 못 읽는다
const hand = (cx, cy, turn, len, w, c) => { const a = turn * 2 * Math.PI; for (let i = -.8; i <= len; i += .25) dot(cx + Math.sin(a) * i, cy - Math.cos(a) * i, w, c); }; // turn: 12시부터 한 바퀴를 0~1 로
OFFICE.many({
  id: 'grandfather-clock', name: '괘종시계', icon: '🕰️', desc: '바닥에 세우는 큰 시계입니다. 누르면 울리고 지금 시각을 알려 줍니다.',
  start: [{ x: 10, y: 116 }],
  make: () => [{
    until: 0, // 이때까지 울린다
    place: { w: 19, h: 5 },
    y() { return this.at.y; },
    draw() {
      const { x, y } = this.at, d = new Date(), h = d.getHours(), m = d.getMinutes(), on = now < this.until, cx = x + 9.5, cy = y - 35.5;
      R(x + 5, y - 49, 9, 2, '#6b3f22'); R(x + 2, y - 47, 15, 2, '#8a5a3a'); R(x, y - 45, 19, 43, '#7a4a2a'); R(x, y - 45, 1, 43, '#96613c'); R(x - 1, y - 2, 21, 2, '#5a3319'); // 지붕, 몸통, 받침
      FACE.forEach((w, i) => { R(x + 9 - (w - 1) / 2 - 1, y - 43 + i, w + 2, 1, '#c9a24a'); }); R(x + 7, y - 44, 5, 1, '#c9a24a'); R(x + 7, y - 28, 5, 1, '#c9a24a'); // 금테
      FACE.forEach((w, i) => R(x + 9 - (w - 1) / 2, y - 43 + i, w, 1, '#fffaf0')); // 시계판
      for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI; dot(cx + Math.sin(a) * 6.5, cy - Math.cos(a) * 6.5, i % 3 ? .5 : 1, i % 3 ? '#8d8272' : '#3a2f28'); } // 눈금. 12, 3, 6, 9시는 크게
      hand(cx, cy, (h % 12 + m / 60) / 12, 3.4, 1.25, '#1c1720'); hand(cx, cy, m / 60, 5.6, .75, '#c0392b'); dot(cx, cy, 1.5, '#1c1720'); // 시침은 짧고 굵게, 분침은 길고 빨갛게
      const k = RM.matches ? 0 : Math.sin(now / (on ? 90 : 400)) * 4; // 추의 좌우 흔들림. 울릴 때는 빠르게
      R(x + 3, y - 25, 13, 21, '#2e1b10'); for (let i = 0; i <= 14; i += .5) dot(cx + k * i / 14, y - 24.5 + i, 1, '#c9a24a'); dot(cx + k, y - 9.5, 3.5, '#f2c94c'); // 유리창, 줄, 추
      if (on) { const w = 28 * TS, t = 6 * TS, top = y - 51 - t; g.fillStyle = '#2b2235'; g.fillRect((cx - w / 2 - .5) * S, (top - .5) * S, (w + 1) * S, (t + 1) * S); g.fillStyle = '#ffffff'; g.fillRect((cx - w / 2) * S, top * S, w * S, t * S); T(`댕~ ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(m).padStart(2, '0')}`, cx, top + t / 2, '#2b2235', 14 * TS); }
    },
    under: true, // 앞에 선 직원이 먼저 눌린다
    hit(x, y) { return x >= this.at.x - 1 && x < this.at.x + 20 && y >= this.at.y - 49 && y < this.at.y; },
    click() {
      this.until = now + RING;
      const far = (p) => Math.hypot(p.x - this.at.x, p.y - this.at.y), p = [...sessions.values()].filter((q) => !q.gone && !q.outside && far(q) < NEAR).sort((a, b) => far(a) - far(b))[0], d = new Date();
      p?.quip(`벌써 ${d.getHours() % 12 || 12}시 ${d.getMinutes()}분이네`, RING); // 아무도 없으면 혼자 울린다
    },
  }],
});
}
