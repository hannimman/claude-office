# Claude Office 마켓

이 문서는 Claude Code, Codex 같은 코딩 에이전트가 읽고 바로 일할 수 있게 쓴 안내서다. 사람은 "이 README 를 읽고 ○○ 오브제를 만들어 줘" 라고 시키면 된다. Claude Code 에서는 `office-item` 플러그인의 스킬이 이 문서를 읽고 순서대로 해 준다 (`/plugin install office-item@office-market`). 사무실 설정 창의 "오피스 아이템 만들기" 는 열려 있는 터미널 탭에 이 스킬을 시킨다.

**Claude Office** 는 Claude Code 세션을 픽셀 사무실의 직원으로 보여 주는 로컬 웹 화면이다 (`http://127.0.0.1:4777`, Windows, Node.js). 이 폴더는 거기에 더하는 아이템을 주고받는 곳이다. Claude Code 플러그인이 아니라서 `/plugin install` 로는 설치되지 않는다.

## 1. 에이전트가 지킬 것

- 규칙의 원본은 이 문서가 아니라 **설치된 Claude Office 안의 규격서**다. 만들기 전에 2장대로 찾아 읽는다. 이 문서와 다르면 규격서를 따른다.
- 본체 파일(`server.js`, `index.html`, `office/`)을 고치지 않는다. 아이템은 자기 폴더 안에서만 만든다.
- 사용자의 `%LOCALAPPDATA%\ClaudeOffice\settings.json` 을 직접 고치지 않는다.
- 4777 서버를 끄거나 다시 켜지 않는다. 시험은 다른 포트로 띄운다 (6장).
- push 하기 전에 사용자에게 화면을 보여 주고 허락을 받는다.
- 아이템 코드는 사무실 화면 안에서 그대로 실행된다. 비밀번호·사내 주소·개인정보를 넣지 않고, 외부로 요청을 보내지 않는다. 남이 올린 것은 코드를 읽고 받는다.

## 2. 설치된 Claude Office 찾기

켜져 있으면 화면이 설치 폴더를 알려 준다 (PowerShell):

```powershell
$html = (Invoke-WebRequest http://127.0.0.1:4777/ -UseBasicParsing).Content
[uri]::UnescapeDataString([regex]::Match($html, 'name="office-dir" content="([^"]*)"').Groups[1].Value)
```

응답이 없으면 예약 작업에서 `server.js` 경로를 본다: `(Get-ScheduledTask 'Claude Office 서버').Actions`. 그것도 없으면 설치되지 않은 PC 다. 사용자에게 알리고 멈춘다.

`http://127.0.0.1:4777/market` 이 404 면 마켓이 없는 예전 판이다. 사용자에게 업데이트가 필요하다고 알린다.

| 읽을 것 (설치 폴더 기준) | 언제 |
|---|---|
| `objects/README.md` | 오브제를 만들 때. 2·3·4장과 4-8(바닥), 4-9(여러 개), 4-10(벽)은 꼭 |
| `features/README.md` | 기능을 만들 때. 오브제가 기능의 값에 반응하게 할 때는 4장 |
| `features/<기능>/GUIDE.md` | 그 기능에 붙일 오브제를 만들 때 |
| `themes/README.md` | 테마를 만들 때. 전부. 없으면 예전 판이니 업데이트가 필요하다고 알린다 |
| `features/GUIDE-양식.md` | 기능을 만들 때 같이 내야 하는 가이드의 양식 |
| `objects/coffee/object.js`, `objects/star/object.js` | 바닥 물건, 벽걸이의 본보기. 움직이는 것과 테마의 본보기는 이 폴더의 `objects/cat`, `themes/xmas` |

## 3. 폴더

```
market/
  objects/<이름>/    object.js + item.json + preview.png      사무실에 놓는 물건 (오브제)
  features/<이름>/   feature.js + GUIDE.md + item.json        누르면 열리는 것, 오브제에 알려 주는 값 (기능)
  themes/<이름>/     theme.js + theme.css + item.json + preview.png + icon.png         사무실 전체의 분위기 (테마)
```

없는 폴더는 처음 올리는 사람이 만든다. 직원 스킨(`people/`), 방문객(`visitors/`), 화면 칸(`panels/`)은 규칙을 정하기 전이라 아직 받지 않는다.

지금 올라와 있는 것은 이 폴더들을 보면 된다. 목록은 따로 적지 않는다.

**이름**: 영문 소문자, 숫자, `-` 만 쓴다. `-숫자` 로 끝내지 않는다. `clock` 처럼 종류 전체를 가리키는 이름 대신 `flip-clock` 처럼 어떤 것인지까지 적는다. 마켓과 설치 폴더에 이미 있는 이름은 쓰지 않는다. 폴더 이름과 코드의 `id` 는 같아야 한다.

**item.json**: 설정 창 > 마켓에 보이는 정보. 다섯 칸 모두 적는다.

```json
{ "name": "양초", "icon": "🕯️", "desc": "바닥에 세워 둔 양초입니다. 짧아집니다.", "author": "만든 사람", "version": "1.0.0" }
```

**preview.png**: 설치하기 전에 마켓에 보이는 모습. 오브제에는 꼭 넣는다 (없으면 `icon` 만 보인다). 손으로 그리지 않고 6장대로 실제 모습에서 뽑는다. 테마에도 넣는 것이 좋다. 기능은 선택이다.

**icon.png**: 테마에만, 꼭 넣는다. 마켓 목록에 보이는 도트 아이콘이고, 사무실 꾸미기 단추의 그림과 같아야 한다. 따로 그리지 않고 6장대로 `theme.js` 의 `icon` 에서 뽑는다.

## 4. 사무실에 연결되는 방식

1. 서버는 화면을 열 때마다 두 곳의 `objects/`, `features/`, `themes/` 를 읽는다: 설치 폴더(기본 아이템)와 `%LOCALAPPDATA%\ClaudeOffice\`(마켓에서 받은 것). 이름이 같으면 기본 아이템이 이긴다. 폴더를 넣고 빼면 새로고침만 하면 된다.
2. 각 파일은 일반 `<script>` 로 불린다. 모듈이 아니다. `import` 를 쓰지 않고, 전역 `OFFICE` 에 등록한다.
3. **오브제는 모양, 기능은 동작과 값**이다. 서로의 이름을 모르고 값 이름으로만 만난다. 오브제는 `takes` 에 읽을 값을, 기능은 `gives` 에 내줄 값을 적는다. 둘을 붙이는 것은 사용자가 설정 창에서 한다.
4. 공용 값 이름: `level`(0~1, 남은 양), `count`(건수), `face`(얼굴), `lamps`(상태 목록). 뜻이 같으면 이 이름을 쓴다. 자세한 모양은 `features/README.md` 4장.
5. 오류를 내는 아이템은 본체가 그것만 빼고 브라우저 콘솔에 남긴다.

## 5. 만들기

### 오브제

그대로 도는 가장 작은 예. 붙은 기능이 `level` 을 내주면 그만큼 짧아지는 양초다.

```js
// 양초: 연결된 기능이 level(0~1)을 내주면 그만큼 짧아진다. 값이 없으면 새 양초
'use strict';
{
OFFICE.many({
  id: 'pillar-candle', name: '양초', icon: '🕯️', desc: '바닥에 세워 둔 양초입니다. 짧아집니다.',
  takes: { level: '양초 길이' },
  start: [{ x: 40, y: 172 }],
  make: () => [{
    place: { w: 9, h: 4 },
    y() { return this.at.y; },
    draw() {
      const { x, y } = this.at, h = 4 + Math.round((this.show('level') ?? 1) * 14);
      R(x, y - 2, 9, 2, '#8a6a3a'); R(x + 2, y - 2 - h, 5, h, '#f3ead2');
      R(x + 4, y - 5 - h, 1, 3, RM.matches || Math.floor(now / 200) % 2 ? '#ffb340' : '#ffd66b');
    },
    under: true,
    hit(x, y) { return x >= this.at.x && x < this.at.x + 9 && y >= this.at.y - 23 && y < this.at.y; },
  }],
});
}
```

- 화면은 가로 320, 세로 180 의 논리 픽셀이다. 바닥 물건의 `this.at` 은 왼쪽 **아래**, 벽걸이는 왼쪽 **위**다.
- `R(x, y, 폭, 높이, 색)` 으로 그린다. 다른 그리기 함수는 `objects/README.md` 4-2.
- 가만히 있는 물건은 `OFFICE.many`(사용자가 0~10개), 스스로 움직이는 것은 `OFFICE.add` 로 등록한다.
- 벽걸이는 `place` 대신 `wall: { w, h }` 를 쓴다.
- `make` 안의 함수는 `draw() { … }` 모양으로 쓴다. 화살표 함수는 `this.at` 을 못 읽는다.
- 값은 그릴 때마다 `this.show('level')` 로 읽는다. `null` 이어도 멀쩡한 모습을 그린다.
- `hit` 이 있어야 기능을 붙일 수 있다. 창을 여는 일은 오브제가 아니라 기능이 한다.
- 움직임은 `RM.matches`(움직임 줄이기)가 참이면 멈춘다.
- `desc` 는 자기 이야기만 한다. 다른 오브제나 기능의 이름을 적지 않는다.

### 기능

`OFFICE.feature({ id, name, icon, desc, home, gives, open(), options })` 로 등록한다. 예제와 필드 뜻은 `features/README.md` 3장. `gives` 에 적은 이름마다 같은 이름의 함수가 있어야 하고, 모르는 값은 `null` 을 돌려준다. 이 기능에 붙일 오브제를 만드는 글 `GUIDE.md` 를 꼭 같이 낸다.

### 테마

`theme.js` 에서 `THEME('이름', { name, sw, 색…, deco: { 그림… } })` 로 등록하고, `theme.css` 에 터미널 배경을 적는다. 둘 다 있어야 한다. 고르는 단추에 나올 도트 아이콘 `icon`(11×12칸)도 꼭 그린다. 그대로 도는 예와 색·그림 자리의 뜻은 `themes/README.md` 에 있다. 벽과 바닥은 왼쪽 끝에서 오른쪽 끝까지 하나로 그린다. 오브제를 새로 놓는 것이 아니라 이미 있는 것에 어울리는 색과 장식을 준다.

## 6. 시험

실제 사무실과 설정을 건드리지 않게 다른 포트와 빈 폴더로 띄운다. 그 폴더의 `objects/`, `features/`, `themes/` 에 만든 것을 넣으면 불린다. 아래는 오브제의 예이고, 다른 종류는 폴더 이름만 바꾼다.

```powershell
$office = '<2장에서 찾은 설치 폴더>'; $try = Join-Path $env:TEMP 'office-try'
New-Item -ItemType Directory -Force "$try\objects" | Out-Null
Copy-Item -Recurse -Force .\office\objects\<이름> "$try\objects\"
$env:PORT = '4790'; $env:OFFICE_DATA = $try; node "$office\server.js"
```

`http://127.0.0.1:4790/` 에서 본다. 직원이 있는 모습은 `http://127.0.0.1:4790/?demo`. 끝나면 띄운 node 만 끈다.

1. 브라우저 콘솔에 오류가 없고, 처음 자리에 그려지는가
2. 크게 확대해서 모양과 글자가 읽히는가
3. 눌리는가. 설정 창(오른쪽 아래 톱니바퀴)에서 기능을 붙이면 열리고, `takes` 에 적은 값에 모양이 반응하는가
4. 배치 바꾸기에서 옮기고, 개수를 0개와 여러 개로 바꿔도 괜찮은가
5. 폴더를 빼고 새로고침해도 사무실이 도는가

테마는 위 목록 대신 `themes/README.md` 6장의 목록으로 확인한다.

**사용자에게 보여 주기**: 큰 문제가 없으면 만든 것이 적용된 시험 화면을 사용자의 브라우저로 바로 열어 준다. 사용자가 볼 때까지 서버를 켜 둔다.

```powershell
Start-Process 'http://127.0.0.1:4790/?demo'
```

오브제는 열면 바로 놓여 있다. 테마는 골라야 보이므로, 열기 전에 **시험 폴더의 복사본에만** 아래 한 줄을 더해 열자마자 적용되게 한다. 만들던 원본에는 넣지 않는다. 올라가면 받은 사람의 테마가 멋대로 바뀐다. 원본을 고쳐 다시 복사하면 이 줄도 다시 더한다.

```powershell
Add-Content -Encoding utf8 "$try\themes\<이름>\theme.js" "`ntry { localStorage.setItem('office.skin', '<이름>'); } catch {}"
```

다 됐으면 시험 화면의 브라우저 콘솔에서 `OFFICE.shot('<이름>')` 을 부른다. 배경이 빈 PNG 의 data URL 이 나온다. 앞의 `data:image/png;base64,` 를 떼고 풀어서 `preview.png` 로 저장한다. 모양을 고치면 다시 뽑는다. 테마는 `?demo` 화면에서 `setSkin('<이름>')` 을 부르고 잠시 뒤 `cv.toDataURL()` 로 사무실 전체를 뽑고, `skinIcon('<이름>').toDataURL()` 을 `icon.png` 로 저장한다.

## 7. 올리기 (등록)

1. 레포를 받는다: 이 레포를 clone 한다. `~/.claude/plugins/marketplaces/office-market` 는 Claude Code 가 통째로 바꿔 받는 복사본이다. 거기서 작업하지 않는다.
2. `market/<종류>/<이름>/` 에 파일과 `item.json`, `preview.png` (테마는 `icon.png` 도) 를 넣는다. 목록 파일은 없다. 폴더를 넣으면 등록된다.
3. 이미 있는 것을 고쳤으면 `item.json` 의 `version` 을 올린다. 올려야 받은 사람에게 "새 버전" 이 뜬다. 이름(`id`)은 바꾸지 않는다. 사용자의 자리와 기능 연결이 옛 이름으로 저장돼 있다.
4. 아이템을 올릴 때는 `market/` 안의 자기 폴더만 바꾼다. 본체와 섞지 않는다.
5. 사용자 허락을 받고 push 한다. push 권한이 없으면 브랜치를 올려 Merge Request 를 만든다.

## 8. 받기와 지우기 (사용자)

1. Claude Code 에 이 마켓플레이스를 한 번 등록한다: `/plugin marketplace add <이 레포 주소나 폴더>`
2. 사무실 오른쪽 아래 톱니바퀴 > **마켓** 에서 고르고 **설치**, **새로고침**. 설치만 되고 놓이지는 않는다. **아이템**에서 켜면 사무실에 놓인다. 테마는 **사무실 꾸미기**에서 고른다. 지울 때는 같은 곳에서 **삭제**. 자리와 설정은 남아서 다시 설치하면 이어진다.
3. 마켓을 열 때마다 깃허브에서 새 목록을 확인한다. "깃허브에 연결 못함" 이 나오면 터미널에서 `claude plugin marketplace update office-market` 가 되는지 본다.
