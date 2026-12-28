// 이 주의 사원: 지난 7일 이벤트가 많은 폴더 TOP 3. face = 1등 폴더 이름 (액자는 그 얼굴을 그린다). 숫자는 본체 것(starProj, weekRank)이라 지워도 이름표 왕관은 그대로다.
'use strict';
OFFICE.feature({
  id: 'top3', name: '이 주의 사원', icon: '🏆', desc: '지난 7일 동안 가장 바빴던 폴더 TOP 3 을 보여 줍니다.', home: 'star',
  gives: { face: '1등 폴더 이름. 기록이 없으면 null' }, // 이 값에 반응하는 오브제 만들기는 GUIDE.md
  face: () => starProj || null,
  open() {
    const medal = ['🥇', '🥈', '🥉'], top = weekRank().slice(0, 3);
    showInfo('🏆 이 주의 사원', [...(top.length ? top.map(([p, n], i) => [`${medal[i]} ${p}`, `${n.toLocaleString('ko-KR')}건`]) : [['상태', '아직 기록이 없어요']]),
      ['기준', '지난 7일(오늘 포함) 이벤트 수'], ['상', '출근하면 이름표에 왕관 👑 + 금테']]);
  },
});
