// 사용량 보기: 사용 한도(5시간·주간)를 보여 준다. level = 남은 양 0~1 (정수기는 물 높이로 그린다). 숫자는 본체 것(limits)이라 이 폴더를 지워도 계속 모인다.
'use strict';
{
const NAME = { five: '5시간', week: '주간' };
const base = () => { // 고른 기준의 한도. 계정이 그 한도를 안 주면 있는 것으로 (12-14 사용자: 계정마다 둘 다 주거나 주간만 준다). 정보가 없으면 undefined
  const l = limits(), rows = Object.keys(NAME).filter((k) => l[k]).map((k) => ({ ...l[k], key: k })).sort((a, b) => b.pct - a.pct), want = me.opt('base');
  return rows.find((r) => r.key === want) || rows[0];
};
const left = (r) => Math.max(0, 100 - r.pct);
const me = OFFICE.feature({
  id: 'usage', name: '사용량 보기', icon: '📊', desc: '사용 한도와 초기화까지 남은 시간을 보여 줍니다.', home: 'cooler',
  options: [{ key: 'base', label: '남은 양 기준', type: 'radio', choices: [['max', '더 많이 쓴 쪽'], ['five', '5시간'], ['week', '주간']], default: 'max' }],
  gives: { level: '남은 양 0~1. 정보가 없으면 null' }, // 이 값에 반응하는 오브제 만들기는 GUIDE.md
  level() { const r = base(); return r ? left(r) / 100 : null; },
  open() {
    const l = limits(), r = base(), row = (q) => `${q.pct}% · 초기화까지 ${untilText(q.reset).replace(/^ · (리셋까지 )?/, '') || '-'}`;
    showInfo('📊 사용량', r ? [...Object.keys(NAME).filter((k) => l[k]).map((k) => [`${NAME[k]} 사용`, row(l[k])]), ['남은 양', `${left(r)}% (${NAME[r.key]} 기준)`]] : [['상태', '아직 정보 없음 (상태줄 값이 들어오면 채워집니다)']]);
  },
});
}
