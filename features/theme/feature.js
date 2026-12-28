// 사무실 꾸미기: 테마 고르는 창을 연다. 창과 테마는 본체 것이다(05-scene). 눌러서 열 곳이 없으면 설정 창에 단추가 나온다(inSettings).
'use strict';
OFFICE.feature({ id: 'theme', name: '사무실 꾸미기', icon: '🎨', desc: '할로윈, 크리스마스 같은 테마를 고릅니다.', home: 'coffee', inSettings: true, open() { $('skinDlg').showModal(); } });
