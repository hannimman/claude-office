// 사무실 안 터미널. 데스크톱 앱(MyGo)에서만 동작한다. 브라우저로 열면 아무것도 안 한다.
// 앱(Go)이 ConPTY 로 띄운 PowerShell + claude 를 xterm.js 로 보여 주고, 키 입력을 Term.Write 로 돌려보낸다.
// 오른쪽 칸을 "활동 피드 | 터미널" 탭으로 나눈다. 터미널 탭을 보는 동안 오른쪽 칸이 넓어지고 사무실은 왼쪽에서 계속 움직인다.
// 직원(이나 그 책상)을 누르면 터미널 탭으로 바뀌고 그 직원의 터미널이 뜬다. index.html 의 전역 sessions 를 읽는다.
import { Terminal } from '/term/xterm.mjs';
import { Unicode11Addon } from '/term/addon-unicode11.mjs';

const N = globalThis.mygo;
if (N && document.getElementById('termPane')) init();

function init() {
  const $ = (id) => document.getElementById(id);
  const tabTerm = $('tabTerm'), termPane = $('termPane');
  const tabs = $('termTabs'), box = $('termBox'), killBtn = $('termKill'), infoBtn = $('termInfo'), empty = $('termEmpty');
  const main = document.querySelector('main'), split = $('split');
  const all = new Map(); // 터미널 번호 → { info, term, el, opened, ended }
  const early = new Map(); // 목록에 올리기 전에 도착한 출력
  const sidOf = new Map(); // 터미널 번호 → 세션 ID (훅이 pid 파일을 쓴 뒤에 알 수 있다)
  const gone = new Set(); // 목록에 올리기 전에 끝난 터미널 번호 (make 가 거른다)
  let current = 0;
  document.body.classList.add('app'); // 피드·터미널 어느 탭이든 경계선 배치(index.html body.app)
  const termOn = () => document.body.classList.contains('term-on');
  // 앱에 사무실 폴더를 알려 준다 (서버가 화면에 심어 준 값). 채용·짝 찾기 전에 끝나 있어야 한다
  const dirMeta = document.querySelector('meta[name="office-dir"]')?.content || '';
  const ready = dirMeta.startsWith('__') ? Promise.resolve() : N.call('Term.SetOffice', decodeURIComponent(dirMeta)).catch(() => {});

  // ── 오른쪽 칸 = 터미널만 (활동 피드는 사무실 아래 칸으로 옮겼다) ──
  function side(quiet) { // quiet: 포커스를 가져오지 않는다
    termPane.hidden = false; tabTerm.ariaSelected = 'true';
    document.body.classList.add('term-on');
    const t = all.get(current);
    if (t) requestAnimationFrame(() => { fit(t); if (!quiet) t.term.focus(); });
  }
  tabTerm.hidden = false;
  side();
  tabTerm.addEventListener('click', () => { const id = current || [...all.keys()][0]; if (id) show(id); else side(); });

  // ── 폭 조절 경계선 (마지막 폭은 기억) ──
  const setW = (w) => {
    const r = main.getBoundingClientRect();
    w = Math.round(Math.min(Math.max(w, 420), r.width - 320));
    main.style.setProperty('--termw', w + 'px');
    try { localStorage.setItem('office.termw', w); } catch {}
  };
  try { const w = +localStorage.getItem('office.termw'); if (w) main.style.setProperty('--termw', w + 'px'); } catch {}
  split.addEventListener('pointerdown', (e) => {
    split.setPointerCapture(e.pointerId);
    const move = (ev) => setW(main.getBoundingClientRect().right - 16 - ev.clientX);
    split.addEventListener('pointermove', move);
    split.addEventListener('lostpointercapture', () => split.removeEventListener('pointermove', move), { once: true });
  });
  split.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: 40, ArrowRight: -40 }[e.key];
    if (d) { e.preventDefault(); setW(document.querySelector('aside').getBoundingClientRect().width + d); }
  });

  // ── 터미널 ──
  function make(info, back = '') { // back: 새로고침 뒤 다시 붙을 때 앱이 쥐고 있던 화면(Replay)
    if (all.has(info.id)) return all.get(info.id);
    if (gone.has(info.id)) return null; // 목록에 올리기 전에 이미 끝난 터미널
    const el = document.createElement('div');
    el.className = 'tpane';
    el.hidden = true;
    box.append(el);
    const term = new Terminal({
      cols: info.cols || 80, rows: info.rows || 24, // 실제 터미널과 같은 폭 (새로고침 후 다시 그릴 때 줄이 안 섞이게)
      allowProposedApi: true, // term.unicode(Unicode 11 폭 규칙)에 필요
      fontFamily: 'Cascadia Mono, D2Coding, Consolas, monospace',
      fontSize: 14,
      cursorBlink: true,
      scrollback: 5000,
      allowTransparency: true, // 배경을 비워서 #termBox 의 테마 배경이 보이게 한다 (테마 배경을 끄면 #termPane 의 단색이 보인다)
      theme: { background: '#00000000' },
    });
    const t = { info, term, el, opened: false, ended: false };
    // 그림 문자(📁 등) 폭을 Claude Code 와 같게(2칸) 센다. 기본(Unicode 6)은 1칸으로 세서 상태줄 글자가 한 칸씩 어긋나 "64%"가 "646"처럼 남는다
    term.loadAddon(new Unicode11Addon());
    term.unicode.activeVersion = '11';
    // 앱으로 보내기는 한 줄로 세운다. 앱(MyGo)은 호출마다 따로 처리해서, 1ms 안에 붙어 간 "어"와 Enter, 글자와 스페이스의 순서가 뒤바뀔 수 있다
    // ("왔어"가 "왔"만 전송, "근데 네가"가 "근 데네가"). 앞의 보내기가 끝날 때까지 들어온 것은 모아서 다음에 한 번에 보낸다
    let pend = '', busy = false;
    const pump = () => {
      if (busy || !pend || t.ended) return;
      const d = pend; pend = ''; busy = true;
      N.call('Term.Write', info.id, d).catch(() => {}).finally(() => { busy = false; pump(); });
    };
    // 한글 조합 중 Shift/Ctrl+Enter: 확정 글자(조합 끝 e.data)가 onData 로 나온 다음에 키 시퀀스를 붙인다.
    // 예전엔 20ms 뒤에 따로 보내서, 그 사이 친 다음 글자가 줄바꿈보다 먼저 가는 일이 있었다
    let composing = false, lastComp = '', waitSeq = '', waitTimer = 0;
    el.addEventListener('compositionstart', () => { composing = true; }, true);
    el.addEventListener('compositionend', (e) => { composing = false; lastComp = e.data || ''; }, true);
    const flushSeq = () => { clearTimeout(waitTimer); lastComp = ''; pend += waitSeq; waitSeq = ''; pump(); };
    const out = (d) => {
      pend += d;
      if (lastComp && d.includes(lastComp)) lastComp = '';
      if (waitSeq && !composing && !lastComp) flushSeq(); else pump();
    };
    term.onData(out);
    // xterm.js 는 Shift+Enter, Ctrl+Enter 를 그냥 Enter 로 보낸다. 그래서 Claude Code 가 구분하지 못한다(Windows Terminal 은 구분해서 보냄).
    // Claude Code 가 어느 터미널에서나 받는 키로 바꿔 보낸다: Shift+Enter → ESC+Enter(줄바꿈, Claude Code 의 /terminal-setup 이 VS Code 에 거는 값과 같음),
    // Ctrl+Enter → ctrl+x ctrl+s(지금 보내기). ctrl+j(\n)는 Enter 로 읽혀서 전송돼 버린다
    term.attachCustomKeyEventHandler((e) => {
      // Windows Terminal 과 같게: Ctrl+V(·Ctrl+Shift+V)는 글자 붙여넣기, Ctrl+C(·Ctrl+Shift+C)는 선택한 글자가 있으면 복사.
      // xterm.js 는 Ctrl+V 를 제어 문자(^V)로 보내서 Claude Code 의 Alt+V(이미지 붙여넣기)로만 붙여 넣을 수 있었다. Alt+V 는 그대로 Claude Code 로 간다
      if (e.ctrlKey && !e.altKey && !e.metaKey) {
        if (e.code === 'KeyV') return false; // xterm 이 처리하지 않으면 브라우저 붙여넣기가 일어나고, xterm 이 paste 이벤트로 받아 보낸다
        if (e.code === 'KeyC' && term.hasSelection()) {
          if (e.type === 'keydown') { navigator.clipboard.writeText(term.getSelection()).catch(() => {}); term.clearSelection(); }
          e.preventDefault(); return false;
        }
      }
      const enter = e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter'; // 한글 조합 중엔 key 가 'Process' 라 code 도 본다
      if (!enter || e.altKey || e.metaKey || e.shiftKey === e.ctrlKey) return true; // 둘 중 하나만 눌렀을 때만
      // 한글 조합 중에 Enter 를 누르면 keydown 이 두 번 온다(조합 끝내기 229, 진짜 Enter 13). 229 는 건드리지 않고(막으면 글자 확정이 깨짐) 진짜 Enter 에서만 보낸다
      if (e.keyCode === 229) return true;
      if (e.type === 'keydown') {
        const seq = e.shiftKey ? '\x1b\r' : '\x18\x13';
        if (!composing && !lastComp) out(seq); // 조합 중이 아니면 바로 (줄 세우기를 거친다)
        else { waitSeq += seq; clearTimeout(waitTimer); waitTimer = setTimeout(flushSeq, 100); } // 확정 글자 뒤에. 100ms 안에 안 오면 그냥 보낸다
      }
      e.preventDefault();
      return false;
    });
    all.set(info.id, t);
    if (back) { term.write(back); t.nudge = true; } // 처음 맞출 때 claude 에게 다시 그리게 한다 (fit 참고)
    if (early.has(info.id)) { term.write(early.get(info.id)); early.delete(info.id); }
    render();
    return t;
  }

  // 칸 크기로 열/줄 수를 맞춘다 (fit 애드온 대신)
  function fit(t) {
    const cell = t.term._core?._renderService?.dimensions?.css?.cell;
    if (!t.opened || !cell?.width || t.el.hidden || !termOn() || document.visibilityState === 'hidden') return;
    const r = t.el.getBoundingClientRect();
    // 창을 최소화하거나 숨기는 중에는 칸이 쪼그라든다. 그 크기로 맞추면 claude 가 좁은 폭으로 다시 그려서 화면이 망가진다
    if (r.width < 300 || r.height < 120) return;
    const cols = Math.max(20, Math.floor((r.width - 12) / cell.width));
    const rows = Math.max(5, Math.floor((r.height - 8) / cell.height));
    if (t.nudge && !t.ended) { // 새로고침 뒤 다시 붙은 화면: Replay 는 앞부분이 잘린 옛 출력이라 커서 이동이 어긋나 글자 조각("7" 등)이 남는다.
      t.nudge = false;            // 폭을 한 칸 줄였다 되돌려서 claude 가 화면을 처음부터 다시 그리게 한다
      t.term.resize(cols, rows);
      N.call('Term.Resize', t.info.id, cols - 1, rows).catch(() => {}).finally(() => setTimeout(() => N.call('Term.Resize', t.info.id, t.term.cols, t.term.rows).catch(() => {}), 150)); // 그 사이 폭이 바뀌었으면 지금 폭으로
      return;
    }
    if (cols === t.term.cols && rows === t.term.rows) return;
    t.term.resize(cols, rows);
    if (!t.ended) N.call('Term.Resize', t.info.id, cols, rows).catch(() => {});
  }
  new ResizeObserver(() => all.get(current) && fit(all.get(current))).observe(box);
  document.addEventListener('visibilitychange', () => { const t = all.get(current); if (t) requestAnimationFrame(() => fit(t)); });

  // 터미널 이름 탭: 팀 색 점 + 상태(✋ 기다림, ✔ 끝남, ⏹ 꺼짐). 상태가 바뀔 때만 다시 그린다
  const personOf = (id) => { const sid = sidOf.get(id); return sid ? sessions.get(sid) : null; };
  const stateOf = (t) => { const p = personOf(t.info.id); return t.ended ? 'end' : p?.hand ? 'hand' : p?.done ? 'done' : ''; };
  let painted = '';
  let sureFor = 0, sureTimer = 0; // "정말 끌까요?" 를 띄운 터미널 번호
  const calm = () => { clearTimeout(sureTimer); sureFor = 0; killBtn.classList.remove('sure'); killBtn.textContent = '🚪 터미널 끄기'; };
  // 끄기로 끈 세션 ID → 끈 시각. 12시간 지난 것은 버린다
  const skipSids = () => {
    try {
      const o = JSON.parse(localStorage.getItem('office.skipsid') || '{}');
      for (const k in o) if (Date.now() - o[k] > 12 * 3600e3) delete o[k];
      return o;
    } catch { return {}; }
  };
  function render() {
    const list = [...all.values()];
    painted = list.map((t) => t.info.id + stateOf(t) + (t.info.id === current) + (personOf(t.info.id)?.look?.shirt || '')).join('|') + sidOf.get(current);
    tabs.replaceChildren(...list.map((t) => {
      const b = document.createElement('button'), st = stateOf(t), on = t.info.id === current;
      b.type = 'button';
      b.textContent = t.info.name + ({ hand: ' ✋', done: ' ✔', end: ' ⏹' }[st] || '');
      b.ariaSelected = String(on);
      b.toggleAttribute('focusgroupstart', on);
      b.classList.toggle('hand', st === 'hand');
      b.style.setProperty('--team', personOf(t.info.id)?.look?.shirt || '#8f8aa0');
      b.addEventListener('click', () => show(t.info.id));
      return b;
    }));
    tabs.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
    const t = all.get(current);
    empty.hidden = all.size > 0;
    killBtn.hidden = !t;
    if (sureFor !== current) calm(); // 다른 탭으로 바뀌었을 때만 확인 상태를 푼다
    infoBtn.hidden = !sidOf.get(current);
    // 피드를 보는 동안 어느 터미널이 손을 들면 "터미널" 탭이 깜빡인다
    const hands = list.filter((x) => stateOf(x) === 'hand' && !(termOn() && x.info.id === current)).length;
    tabTerm.textContent = '🖥️ 터미널' + (hands ? ` ✋${hands}` : '');
    tabTerm.classList.toggle('alert', hands > 0);
  }
  setInterval(() => {
    const sig = [...all.values()].map((t) => t.info.id + stateOf(t) + (t.info.id === current) + (personOf(t.info.id)?.look?.shirt || '')).join('|') + sidOf.get(current);
    if (sig !== painted) render();
  }, 500);

  function show(id, quiet) { // quiet: 포커스를 가져오지 않는다 (유령 복원처럼 사용자가 누르지 않았을 때)
    const t = all.get(id);
    if (!t) return false;
    current = id;
    try { localStorage.setItem('office.term', id); } catch {} // 새로고침 뒤 이 탭을 다시 연다
    for (const o of all.values()) o.el.hidden = o !== t;
    side(quiet);
    if (!t.opened) { t.term.open(t.el); t.opened = true; }
    render();
    requestAnimationFrame(() => { fit(t); if (!quiet) t.term.focus(); });
    return true;
  }

  infoBtn.addEventListener('click', () => globalThis.officeSessInfo?.(sidOf.get(current)));

  // 끄기: 실수로 누르지 않게 두 번. 확인 상태는 4초 뒤 저절로 풀린다. 끝난 터미널은 탭만 지운다
  killBtn.addEventListener('click', async () => {
    const t = all.get(current);
    if (!t) return;
    if (sureFor !== current) {
      calm(); sureFor = current; killBtn.classList.add('sure'); killBtn.textContent = '정말 끌까요? 한 번 더';
      sureTimer = setTimeout(calm, 4000);
      return;
    }
    calm();
    // 끄면 claude 의 SessionEnd 훅이 못 돌아 서버가 유령으로 적을 수 있다. 다음 실행 때 되살리지 않게 적어 둔다
    let sid = sidOf.get(t.info.id);
    if (!sid) { // 아직 짝이 안 맺어졌으면(채용 직후 등) 사무실의 세션마다 이 터미널인지 물어본다
      const known = new Set(sidOf.values());
      for (const s of sessions.keys()) if (!known.has(s) && (await N.call('Term.Find', s).catch(() => 0)) === t.info.id) { sid = s; break; }
    }
    if (sid) try { const o = skipSids(); o[sid] = Date.now(); localStorage.setItem('office.skipsid', JSON.stringify(o)); } catch {}
    N.call('Term.Close', t.info.id).catch(() => {});
  });

  // 끝난 터미널은 탭째 지운다. 보고 있던 터미널이면 남은 터미널로 넘어간다
  function drop(t) {
    t.term.dispose(); t.el.remove(); all.delete(t.info.id); sidOf.delete(t.info.id);
    if (current !== t.info.id) return render();
    const next = [...all.keys()].at(-1);
    current = 0;
    if (next && termOn()) show(next); else { current = next || 0; render(); }
  }
  // 직원이 퇴근하면 짝을 푼다. /clear 면 claude 는 그대로 돌고 세션 ID 만 바뀌어서, 새 ID 로 출근하면 짝 찾기가 다시 맺는다.
  // /exit·퇴근시키기처럼 진짜 끝났으면 PowerShell 만 남으니, 3초 뒤 안에 claude 가 없으면 터미널도 끈다(꺼지면 term:exit 에서 탭이 지워진다)
  setInterval(() => {
    for (const [id, sid] of sidOf) {
      const p = sessions.get(sid);
      if (p && !p.gone && !p.leaving) continue;
      sidOf.delete(id); render();
      setTimeout(async () => {
        if (!all.has(id) || all.get(id).ended || sidOf.has(id)) return; // 그사이 새 세션과 짝이 맺어졌으면(/clear) 그대로
        const alive = await N.call('Term.HasClaude', id).catch(() => true); // 모르면 끄지 않는다
        if (!alive) { all.get(id).ended = true; N.call('Term.Close', id).catch(() => {}); }
      }, 3000);
    }
  }, 1000);

  // 세션 ID ↔ 터미널 짝 찾기: 훅이 pid 파일을 쓴 뒤에야 알 수 있어서 짝이 없는 터미널이 있는 동안 1.5초마다 묻는다.
  // 모든 터미널이 짝을 찾았으면 묻지 않는다 (앱 밖 터미널의 세션은 끝내 짝이 없어서, 안 막으면 영원히 프로세스 목록을 뜬다)
  let finding = false;
  setInterval(async () => {
    await ready;
    if (finding || ![...all.keys()].some((id) => !sidOf.has(id) && !all.get(id).ended)) return;
    finding = true; // 앞 차례가 안 끝났으면 겹쳐 돌지 않게
    try {
      const known = new Set(sidOf.values());
      for (const [sid, p] of sessions) {
        if (p.gone || known.has(sid)) continue;
        const id = await N.call('Term.Find', sid).catch(() => 0);
        if (id && all.has(id) && !sidOf.has(id)) { sidOf.set(id, sid); render(); }
      }
    } finally { finding = false; }
  }, 1500);

  N.on('term:out', ({ id, data }) => {
    const t = all.get(id);
    if (t) t.term.write(data);
    else early.set(id, ((early.get(id) || '') + data).slice(-200000)); // 화면이 아직 못 붙은 터미널 출력은 최근 것만
  });
  N.on('term:exit', ({ id }) => { const t = all.get(id); if (t) drop(t); else { gone.add(id); early.delete(id); } });

  globalThis.officeTerm = {
    async hire(dir, cont, prompt, quiet) { // quiet: 바깥 세션이 부른 채용(hire-here.ps1). 보던 터미널이 있으면 화면을 안 바꾸고 탭만 더한다
      await ready;
      const info = await N.call('Term.Hire', dir, cont, prompt, 120, 30);
      make(info);
      if (!quiet) return show(info.id);
      if (!current) show(info.id, true); else render();
      return info;
    },
    // 그 폴더의 터미널이 이미 열려 있으면 그걸 연다(출입문 즐겨찾기). 터미널 이름 = 폴더 이름(Go filepath.Base)
    openByDir(dir) {
      const base = (dir.split(/[\\/]/).filter(Boolean).pop() || '').toLowerCase();
      for (const t of all.values()) if (!t.ended && t.info.name.toLowerCase() === base) return show(t.info.id);
      return false;
    },
    // 지금 화면에 보이는 터미널의 직원 (승인 대기 띠는 이 직원을 뺀다. 승인 창이 이미 눈앞에 있으니까)
    visibleSid() { return termOn() && document.visibilityState === 'visible' ? sidOf.get(current) || '' : ''; },
    // 그 직원이 이 앱 안 터미널에서 일하는지 (짝을 이미 찾은 경우만)
    has(sid) { for (const s of sidOf.values()) if (s === sid) return true; return false; },
    // 직원이 이 앱 안 터미널에서 일하고 있으면 그 터미널을 연다. 아니면 false (바깥 터미널 탭으로 가는 기존 방식)
    async openBySid(sid) {
      await listed; // 새로고침 직후엔 다시 붙기가 끝난 뒤에 찾는다
      for (const [id, s] of sidOf) if (s === sid) return show(id);
      const id = await N.call('Term.Find', sid).catch(() => 0);
      if (!id || !all.has(id)) return false;
      sidOf.set(id, sid);
      return show(id);
    },
  };

  // 화면을 새로고침했으면 앱에 남아 있는 터미널에 다시 붙는다
  // Replay(지금까지의 화면) → 그 뒤에 온 출력(early) 순서로 쓴다. 예전엔 실시간 출력 위에 Replay 를 또 써서 화면이 겹쳤다.
  // ponytail: Replay 를 부르기 직전에 이미 출발한 출력 한 조각은 겹칠 수 있다. 문제 되면 Replay 가 바이트 위치를 돌려주게
  const listed = N.call('Term.List').then(async (list) => {
    for (const info of list.sort((a, b) => a.id - b.id)) { // 앱은 순서 없이 돌려준다. 번호(만든 순서)대로 탭을 세운다
      early.delete(info.id); // 여기까지 온 출력은 Replay 에 들어 있다
      make(info, await N.call('Term.Replay', info.id).catch(() => ''));
    }
    // 새로고침 전에 보던 터미널 탭을 다시 연다 (앱을 껐다 켜서 번호가 바뀌었으면 마지막 탭)
    let last = 0; try { last = +localStorage.getItem('office.term') || 0; } catch {}
    if (!current && all.size) show(all.has(last) ? last : [...all.keys()].at(-1));
  }).catch(() => {});

  // 앱이 켜진 뒤 처음 한 번만: 재부팅·강제 종료로 비정상 종료된 세션(서버의 /ghosts)을 사무실 터미널에서 다시 연다.
  // 서버가 유령을 30초마다 찾으므로 몇 번 나눠서 본다. 보던 터미널이 없을 때만 복원한 터미널을 보여 준다(포커스는 안 뺏는다).
  // 그 사이 새로고침해도 이어서 보도록 마감 시각과 이미 연 세션을 sessionStorage 에 둔다
  N.call('Term.FirstLoad').then((first) => {
    let until = first ? Date.now() + 90000 : 0, tried = new Set();
    try {
      if (first) {
        sessionStorage.setItem('office.restoreUntil', until);
        sessionStorage.removeItem('office.restored');
        localStorage.removeItem('office.term'); // 지난 실행의 터미널 번호는 이번 번호와 상관없다
      } else {
        until = +sessionStorage.getItem('office.restoreUntil') || 0;
        tried = new Set(JSON.parse(sessionStorage.getItem('office.restored') || '[]'));
      }
    } catch {}
    const passed = 90000 - (until - Date.now()); // 앱을 켠 뒤 지난 시간
    if (passed >= 90000) return;
    const restore = async () => {
      await ready; await listed;
      const sids = await fetch('/ghosts', { cache: 'no-store' }).then((r) => r.json()).catch(() => []);
      const skip = skipSids(); // 끄기로 끈 세션은 되살리지 않는다
      for (const sid of sids) {
        if (tried.has(sid) || skip[sid] || globalThis.officeTerm.has(sid)) continue;
        tried.add(sid);
        try { sessionStorage.setItem('office.restored', JSON.stringify([...tried])); } catch {}
        const info = await N.call('Term.Resume', sid, 120, 30).catch(() => null);
        // 짝은 출근(SessionStart) 뒤에 짝 찾기가 맺는다. 미리 맺으면 아직 퇴근 상태라 바로 꺼진다
        if (info && make(info) && !current) show(info.id, true);
      }
    };
    // 새로고침으로 이어 볼 때는 남은 차례만 돌고, 끊겼을지 모르는 차례 대신 3초 뒤 한 번 더 본다
    const times = first ? [6000, 40000, 75000] : [3000, ...[6000, 40000, 75000].filter((ms) => ms > passed + 3000).map((ms) => ms - passed)];
    for (const ms of times) setTimeout(restore, ms);
  }).catch(() => {});
}
