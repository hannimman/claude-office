# Claude Office

켜 둔 Claude Code 세션들을 픽셀 사무실에서 일하는 직원으로 보여 준다. 내 PC 에서만 도는 웹 화면이고, 사무실에 놓을 물건이나 테마를 만들어서 마켓에 올리고 받을 수 있다.

![사무실](docs/office.png)

세션 하나가 직원 한 명이다. 파일을 읽을 때는 캐비닛으로 걸어가고, 명령을 돌릴 때는 서버 랙으로 간다. 승인을 기다리는 동안에는 손을 들고 있다. 직원을 누르면 오른쪽에 그 세션의 터미널이 열린다.

서버는 npm 패키지 없이 Node.js 로만 짰고 `127.0.0.1` 에서만 열린다. 대화 본문, 명령 전문, 전체 경로는 저장하지 않는다. 딱 한 경우, 다른 세션에게 메시지를 받은 세션이 멈추면 마지막 말을 80자까지 남긴다. 저장하는 항목은 `hook.js` 에서 전부 볼 수 있다.

만들게 된 이유와 고생한 버그는 [만든 이야기](docs/만든-이야기.md)에 적었다.

> 구조를 보여 주려고 올린 참고용 레포다. Windows 와 Node.js 22 에서 만들었다. 설치 프로그램, 자동 업데이트, 데스크톱 앱은 빠져 있다. 터미널은 데스크톱 앱에서 실제로 동작한다. 이 레포에는 앱이 없어서 예시 화면으로 대신했다. 아래 스크린샷도 데모 화면이다.

**[데모 바로 보기](https://hannimman.github.io/claude-office/)**

## 실행

```
node server.js
```

`http://127.0.0.1:4777/?demo` 를 열면 세션을 연결하지 않아도 직원 둘과 터미널 예시 화면을 볼 수 있다.

내 세션을 띄우려면 `hooks.example.json` 의 경로를 내 폴더로 고친 다음 `~/.claude/settings.json` 의 `hooks` 에 합친다. 그리고 `http://127.0.0.1:4777` 을 열면 된다.

## 화면

### 기능

물건을 누르면 붙어 있는 기능이 열린다.

| 사용량 보기 (정수기) | 이 주의 사원 (액자) | 사무실 꾸미기 (커피머신) |
|---|---|---|
| ![사용량 보기](docs/feature-usage.png) | ![이 주의 사원](docs/feature-top3.png) | ![사무실 꾸미기](docs/feature-theme.png) |
| 사용량이 늘면 물이 줄어든다 | 이번 주에 가장 바빴던 폴더의 얼굴이 걸린다 | 설치한 테마 중에서 고른다 |

어느 물건에 붙일지는 설정 창에서 바꾼다.

![기능 설정](docs/settings-feature.png)

### 오브제

사무실에 놓는 물건이다. 필요 없는 건 끄고, 책상이나 화분은 여러 개 놓을 수 있다.

![아이템 설정](docs/settings-item.png)

배치 모드를 켜면 마우스로 끌어서 옮길 수 있다. 직원들은 바뀐 자리에 맞춰 길을 다시 찾는다.

![배치 모드](docs/placing.png)

마켓에 있는 오브제:

<table><tr><td align="center"><img src="market/objects/battery/preview.png" height="60" alt="배터리"><br>배터리</td><td align="center"><img src="market/objects/cat/preview.png" height="60" alt="고양이"><br>고양이</td><td align="center"><img src="market/objects/flip-clock/preview.png" height="60" alt="플립시계"><br>플립시계</td><td align="center"><img src="market/objects/ghost/preview.png" height="60" alt="유령"><br>유령</td><td align="center"><img src="market/objects/grandfather-clock/preview.png" height="60" alt="괘종시계"><br>괘종시계</td></tr><tr><td align="center"><img src="market/objects/plant/preview.png" height="48" alt="화분"><br>화분</td><td align="center"><img src="market/objects/pong/preview.png" height="48" alt="탁구대"><br>탁구대</td><td align="center"><img src="market/objects/snacks/preview.png" height="48" alt="간식 선반"><br>간식 선반</td><td align="center"><img src="market/objects/vac/preview.png" height="48" alt="로봇 청소기"><br>로봇 청소기</td></tr></table>

### 테마

테마를 바꾸면 벽과 바닥은 물론이고 직원 모자와 터미널 배경도 바뀐다.

![크리스마스 테마](docs/theme-xmas.png)

<table><tr><td align="center"><img src="market/themes/spring/preview.png" width="260" alt="봄"><br>봄</td><td align="center"><img src="market/themes/summer/preview.png" width="260" alt="여름"><br>여름</td><td align="center"><img src="market/themes/halloween/preview.png" width="260" alt="핼러윈"><br>핼러윈</td></tr><tr><td align="center"><img src="market/themes/xmas/preview.png" width="260" alt="크리스마스"><br>크리스마스</td><td align="center"><img src="market/themes/newyear/preview.png" width="260" alt="새해"><br>새해</td><td align="center"><img src="market/themes/retro/preview.png" width="260" alt="8비트"><br>8비트</td></tr><tr><td align="center"><img src="market/themes/outer-space/preview.png" width="260" alt="우주공간"><br>우주공간</td></tr></table>

### 아이템 만들기

갖고 싶은 물건을 글로 적고 터미널 탭을 고르면 그 탭의 Claude 가 만들기 시작한다.

![아이템 만들기](docs/make-item.png)

## 물건, 기능, 테마

셋 다 폴더 하나로 되어 있다. 폴더를 넣으면 사무실에 나타나고 지우면 없어진다. 따로 등록하는 목록은 없다.

| 종류 | 무엇 | 폴더 | 규격서 |
|---|---|---|---|
| 오브제 | 사무실에 놓는 물건 | `objects/<이름>/object.js` | [objects/README.md](objects/README.md) |
| 기능 | 물건을 누르면 열리는 창, 물건에 넘겨주는 값 | `features/<이름>/feature.js` | [features/README.md](features/README.md) |
| 테마 | 벽, 바닥, 장식, 색 | `themes/<이름>/theme.js` | [themes/README.md](themes/README.md) |

### 물건과 기능 연결

물건 코드에는 기능 이름이 없고, 기능 코드에도 물건 이름이 없다. 기능이 `level` 같은 값을 내주면 물건이 그 값을 읽어서 자기 모양을 바꾼다.

```
기능 "사용량 보기" ── level: 0.7 ──▶ 정수기: 물이 70% 찬다
                                └──▶ 배터리: 칸이 70% 찬다
기능 "이 주의 사원" ── face: 이름 ──▶ 액자: 그 얼굴이 걸린다
```

정수기에 붙어 있던 사용량 보기를 배터리로 옮기면 이번에는 배터리 칸이 준다. `level` 을 읽는 모래시계를 만들면 그것도 바로 붙는다.

### 물건끼리 알아보기

마켓의 고양이는 가끔 로봇 청소기를 탄다. 그런데 고양이 코드는 청소기를 직접 찾지 않고 `rideable` 표시가 있는 물건을 찾는다. 청소기를 지워도 고양이는 멀쩡하고, 다른 탈것을 만들어 같은 표시를 달면 그것도 탄다.

## 마켓

사무실 오른쪽 아래 톱니바퀴를 누르고 마켓으로 들어간다. 목록은 이 레포의 `market/` 폴더에서 읽어 온다.

![마켓 오브제](docs/market.png)

![마켓 테마](docs/market-theme.png)

```
market/objects/cat/  ──설치──▶  %LOCALAPPDATA%\ClaudeOffice\objects\cat/  ──켜기──▶  사무실
  object.js  item.json  preview.png
```

설치한 물건은 꺼진 채로 들어온다. 설정 창에서 켜야 사무실에 놓인다. 저장 위치가 본체 폴더 밖이라 본체를 새 버전으로 바꿔도 받아 둔 물건과 배치는 남는다.

설치 전에 보이는 미리보기는 같이 올라온 `preview.png` 다. 이때는 물건의 코드가 실행되지 않는다. 켠 뒤에는 사무실 화면에서 그대로 실행되니까 남이 만든 건 코드를 한 번 읽어 보고 켜는 게 좋다.

만든 걸 올리려면 `market/` 에 폴더를 넣고 `item.json` 에 버전을 적으면 된다.

## 말로 물건 만들기

규격서는 Claude 같은 코딩 에이전트가 읽을 걸 생각하고 썼다. [office-item 스킬](plugins/office-item/skills/office-item/SKILL.md)을 깔면 Claude 가 규격서를 읽고 물건을 만든 다음, 화면에 띄워서 보여 준다. 괜찮으면 마켓에 올리는 것까지 해 준다. 자세한 내용은 [market/README.md](market/README.md)에 있다.

```
claude plugin marketplace add <이 레포 폴더>
claude plugin install office-item@office-market
```

설치한 뒤 Claude Code 에 "오피스 오브제로 모래시계 만들어 줘" 라고 하면 된다.

## 구조

```
Claude Code ─(훅)→ hook.js → data/events-날짜.jsonl ─┐
Claude Code ─(상태줄)→ tap.js → data/status-*.json ──┴→ server.js ─(SSE)→ index.html + office/*.js (canvas)
                                                           ├ objects/  features/  themes/        기본 아이템
                                                           ├ %LOCALAPPDATA%\ClaudeOffice\         받은 것, 만든 것, 설정
                                                           └ market/                              마켓
```

| 파일 | 하는 일 |
|---|---|
| `hook.js` | 훅으로 들어온 내용 중 필요한 것만 파일에 적기 |
| `server.js` | 기록을 화면으로 보내기, 아이템 폴더와 마켓 읽기 |
| `office/01-*.js` | 그리기, 길 찾기, 여러 개 놓기, 기능 연결 |
| `office/02 ~ 08` | 직원, 방문객, 장면, 이벤트, 패널 |
| `office/09 ~ 11` | 설정 창과 마켓, 배치 모드, 아이템 만들기 창 |

터미널 화면에는 [xterm.js](https://github.com/xtermjs/xterm.js)(MIT)를 썼다.

개인이 만든 비공식 프로젝트이고 Anthropic 과는 관계없다.
