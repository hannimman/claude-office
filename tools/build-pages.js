// claude-office 의 ?demo 화면을 GitHub Pages 용 정적 파일로 만든다. 원본 레포는 읽기만 한다.
// 사용: node tools/build-pages.js <claude-office 폴더> <출력 폴더>   (.github/workflows/pages.yml 이 main 에 push 할 때마다 돌린다)
// 1) server.js 가 GET / 에서 하던 index.html 채우기를 레포 기본값으로 미리 한다
// 2) 사이트 맨 앞 기준 경로(/office/...)를 ./office/... 로 바꾼다 (Pages 는 /claude-office/ 아래에서 열린다)
// 3) 서버에 묻던 것(설정 저장·마켓·세션 이름)은 demo-shim.js 가 이 브라우저(localStorage) 안에서 대신 답한다
// 4) tools/demo-live.js: 가짜 터미널이 대본을 랜덤으로 재생하고 직원이 그에 맞춰 움직인다
// ponytail: 데스크톱 앱이 있어야 하는 것(퇴근·채용·탭 열기·아이템 만들기)은 흉내 내지 않고 바로 실패로 돌려준다
const fs = require('fs');
const path = require('path');

const [src, out] = process.argv.slice(2).map((p) => p && path.resolve(p));
if (!src || !out || !fs.existsSync(path.join(src, 'server.js'))) {
  console.error('사용: node tools/build-pages.js <claude-office 폴더> <출력 폴더>');
  process.exit(1);
}
// 출력 폴더는 통째로 지우고 다시 만든다: 레포 밖이거나, 레포 바로 아래 _ 로 시작하는 폴더(_site)만 허용
const inside = out.startsWith(src + path.sep);
if (out === src || (inside && !(path.dirname(out) === src && path.basename(out).startsWith('_')))) { console.error('출력 폴더는 레포 밖이거나 레포 바로 아래 _site 같은 _ 폴더여야 한다'); process.exit(1); }
const fail = (msg) => { console.error(msg); process.exit(1); };

const KINDS = { objects: 'object.js', features: 'feature.js', themes: 'theme.js' };
// server.js packsIn() 과 같은 규칙: 이름이 소문자·숫자·- 이고 본체 파일이 있는 폴더
const packsIn = (root, kind) => {
  try { return fs.readdirSync(path.join(root, kind)).filter((d) => /^[a-z0-9-]+$/.test(d) && fs.existsSync(path.join(root, kind, d, KINDS[kind]))).sort(); } catch { return []; }
};
const MARKET = path.join(src, 'market');
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch { return {}; } };

// ---- 파일 복사
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const name of ['office', 'objects', 'features', 'themes', 'term', 'market', 'office.ico']) {
  const from = path.join(src, name);
  if (fs.existsSync(from)) fs.cpSync(from, path.join(out, name), { recursive: true });
}
// 마켓 것은 설치하면 서버가 기본 것과 같은 /objects/<id>/ 주소로 내준다. 화면 코드가 그 주소 모양(split('/')[2] = id)에 기대므로 같은 자리에 둔다
const market = [];
for (const kind of Object.keys(KINDS)) {
  const base = packsIn(src, kind);
  for (const id of packsIn(MARKET, kind)) {
    if (base.includes(id)) continue; // 서버도 이름이 같으면 받지 않는다 (taken)
    fs.cpSync(path.join(MARKET, kind, id), path.join(out, kind, id), { recursive: true });
    const it = readJson(path.join(MARKET, kind, id, 'item.json')), text = (k) => String(it[k] ?? '');
    const has = (f) => fs.existsSync(path.join(MARKET, kind, id, f));
    // server.js marketList() 와 같은 모양. have(설치한 버전)는 demo-shim.js 가 채운다
    market.push({ kind, id, name: text('name') || id, icon: text('icon'), desc: text('desc'), author: text('author'), version: String(it.version ?? '?'), have: '', preview: has('preview.png'), dots: has('icon.png'), taken: false });
  }
}

// ---- 복사한 js/mjs 안의 경로 바꾸기
// '/office/..' "/objects/.." `/features/${..}` '/market' 처럼 따옴표 바로 뒤에 오는 사이트 맨 앞 경로만
const ROOTS = /(['"`])\/(office|objects|themes|features|term|market|chiikawa)(?=[/'"`$])/g;
let changed = 0;
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!/\.m?js$/.test(e.name)) continue;
    // ES 모듈 import 는 문서가 아니라 그 파일 위치 기준이라 따로: term/term.js 의 '/term/xterm.mjs' → './xterm.mjs'
    const fromImport = (text) => text.replace(/(\b(?:from|import)\s*)(['"])\/([^'"]+)\2/g, (m, kw, q, rest) => {
      const rel = path.relative(path.dirname(p), path.join(out, rest)).split(path.sep).join('/');
      return kw + q + (rel.startsWith('.') ? rel : './' + rel) + q;
    });
    const before = fs.readFileSync(p, 'utf8'), after = fromImport(before).replace(ROOTS, '$1./$2');
    if (after !== before) { fs.writeFileSync(p, after); changed++; }
  }
};
walk(out);

// ---- demo-shim.js: 서버 대신 답하기
const shim = `// GitHub Pages 데모 전용 (build-pages.js 가 만든다). 서버가 하던 일을 이 브라우저 안에서 대신한다
(() => {
  const SET = 'claude-office-demo-settings', GOT = 'claude-office-demo-installed';
  const MARKET = ${JSON.stringify(market)};
  const load = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
  const keep = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const json = (code, body) => Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status: code, headers: { 'Content-Type': 'application/json' } }));
  const list = () => { const got = load(GOT); return { items: MARKET.map((m) => ({ ...m, have: got[m.kind + '/' + m.id] || '' })), at: Date.now() }; };
  // server.js saveSetting: at 자리에 v 를 넣는다. null 이면 지운다. 지웠다 넣어 맨 뒤로 (자리는 나중에 옮긴 것이 우선)
  const setAt = (all, at, v) => {
    if (!Array.isArray(at) || !at.length || at.some((k) => typeof k !== 'string' || !/^[a-zA-Z0-9.-]{1,80}$/.test(k))) return false;
    let o = all; for (const k of at.slice(0, -1)) o = o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? o[k] : (o[k] = {});
    delete o[at.at(-1)]; if (v !== null) o[at.at(-1)] = v; return true;
  };
  // server.js marketDo: 설치·삭제. 새로 설치한 오브제는 꺼 둔 채로 (사무실에 놓는 것은 설정 창에서 켤 때)
  const marketDo = ({ op, kind, id }) => {
    const m = MARKET.find((x) => x.kind === kind && x.id === id), got = load(GOT), k = kind + '/' + id;
    if (!m || !['install', 'remove'].includes(op)) return 400;
    if (op === 'remove') { if (!got[k]) return 404; delete got[k]; keep(GOT, got); return 200; }
    if (!got[k] && kind === 'objects') { const s = load(SET); setAt(s, ['off', id], true); keep(SET, s); }
    got[k] = m.version; keep(GOT, got); return 200;
  };
  const real = fetch.bind(window), NEEDS_APP = /^\\/(focus|fire|fire-here|open|hire|hire-term|hire-term-done|skill)$/;
  window.fetch = (url, opt = {}) => {
    const u = new URL(url, location.href), p = u.pathname.replace(/^.*?\\/(?=(settings|market|names|skill|focus|fire|fire-here|open|hire|hire-term|hire-term-done)$)/, '/'), post = opt.method === 'POST';
    let body = null; try { body = post && opt.body ? JSON.parse(opt.body) : null; } catch {}
    if (/\\/chiikawa\\//.test(u.pathname)) return Promise.resolve(new Response(null, { status: 404 })); // 레포에 없는 손님 그림: 묻지 않고 없음
    if (p === '/names') return json(200, { n: {}, by: {} });
    if (p === '/settings' && post) { const s = load(SET); if (!body || !setAt(s, body.at, body.v ?? null)) return json(400); keep(SET, s); return json(204); }
    if (p === '/market') return json(post && body?.op !== 'refresh' ? marketDo(body || {}) : 200, list());
    if (p === '/skill' && !post) return json(200, { state: 'none' });
    if (NEEDS_APP.test(p)) return json(503); // 데스크톱 앱이 있어야 하는 기능
    return real(url, opt);
  };
  // index.html 이 부른다: 설정 채우기, 설치한 마켓 것의 태그 넣기 (서버가 <!--OBJECTS--> 등에 넣던 것)
  window.OFFICE_DEMO = {
    settings() { document.querySelector('meta[name="office-settings"]').content = encodeURIComponent(JSON.stringify(load(SET))); },
    tags(kind) {
      const got = load(GOT);
      for (const m of MARKET) if (m.kind === kind && got[kind + '/' + m.id]) document.write(
        kind === 'themes' ? '<link rel="stylesheet" href="./themes/' + m.id + '/theme.css"><script src="./themes/' + m.id + '/theme.js"><\\/script>'
          : '<script src="./' + kind + '/' + m.id + '/' + (kind === 'objects' ? 'object.js" data-added' : 'feature.js"') + '><\\/script>');
    },
  };
})();
`;
fs.writeFileSync(path.join(out, 'demo-shim.js'), shim);
fs.copyFileSync(path.join(__dirname, 'demo-live.js'), path.join(out, 'demo-live.js'));

// ---- index.html 채우기
const baseTags = {
  '<!--THEMES-->': packsIn(src, 'themes').map((d) => `<link rel="stylesheet" href="/themes/${d}/theme.css"><script src="/themes/${d}/theme.js"></script>`),
  '<!--FEATURES-->': packsIn(src, 'features').map((d) => `<script src="/features/${d}/feature.js"></script>`),
  '<!--OBJECTS-->': packsIn(src, 'objects').map((d) => `<script src="/objects/${d}/object.js"></script>`),
};
const kindOf = { '<!--THEMES-->': 'themes', '<!--FEATURES-->': 'features', '<!--OBJECTS-->': 'objects' };
// 토큰·폴더 경로는 비운다: 내 PC 정보가 페이지에 들어가지 않는다. 버전이 비면 버전 표시줄이 숨는다
const fills = {
  __OFFICE_TOKEN__: '', __OFFICE_VERSION__: '', __OFFICE_DIR__: '',
  '<meta name="office-settings" content="__OFFICE_SETTINGS__">': '<meta name="office-settings" content=""><script>OFFICE_DEMO.settings()</script>',
  ...Object.fromEntries(Object.entries(baseTags).map(([k, v]) => [k, [...v, `<script>OFFICE_DEMO.tags('${kindOf[k]}')</script>`].join('\n')])),
};
// ?demo 없이 열어도 데모로 (서버가 없으니 실시간 연결은 의미가 없다)
const head = `<script>if(!new URLSearchParams(location.search).has('demo'))location.replace('?demo'+(location.search?'&'+location.search.slice(1):''))</script>
<script src="./demo-shim.js"></script>
<script src="./demo-live.js"></script>`;
// 08-main.js 의 demo() 가 정의된 직후에 대본 재생으로 바꾼다 (office/00-demo.js 보다 demo-live.js 가 먼저 읽혀 가짜 터미널을 차지한다)
const MAIN = '<script src="/office/08-main.js"></script>';

let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
for (const [k, v] of Object.entries(fills)) {
  if (!html.includes(k)) fail('index.html 에 자리표시자가 없다: ' + k);
  html = html.replace(k, () => v);
}
if (!/<head>/i.test(html)) fail('index.html 에 <head> 가 없다');
if (!html.includes(MAIN)) fail('index.html 에 08-main.js 태그가 없다');
html = html.replace(MAIN, () => MAIN + '\n<script>OFFICE_DEMO_LIVE.hook()</script>');
html = html.replace(/<head>/i, (h) => h + '\n' + head).replace(/(src|href)="\/(?!\/)/g, '$1="./');
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.writeFileSync(path.join(out, '.nojekyll'), '');

const left = html.match(/(src|href)="\/(?!\/)|__OFFICE_[A-Z]+__|<!--(THEMES|FEATURES|OBJECTS)-->/g);
if (left) fail('남은 절대경로/자리표시자: ' + left.join(', '));
console.log(`완료: ${out}\n  js 경로 바꾼 파일 ${changed}개, 기본 오브제 ${baseTags['<!--OBJECTS-->'].length} 기능 ${baseTags['<!--FEATURES-->'].length}, 마켓 ${market.length}개`);
