// 상태줄(statusLine) JSON에서 컨텍스트·사용량 숫자만 골라 data/status-<세션>.json 에 덮어쓴다.
// 그리고 상태줄에 나올 글을 찍는다: 모델 | 컨텍스트 막대 | 5시간·주간 사용량, 다음 줄에 마지막으로 한 말 (12-23: 예전 배포본의 context-bar.sh 와 같은 모양. bash 와 jq 가 없어도 된다)
// context-bar.sh 를 쓰는 PC 에서는 그 스크립트가 백그라운드로 부르고 찍은 글은 버린다. 어떤 오류가 나도 조용히 끝낸다.
const fs = require('fs');
const path = require('path');

setTimeout(() => process.exit(0), 3000).unref();

let buf = '';
process.stdin.setEncoding('utf8'); // 한글이 조각 경계에서 잘려 깨지지 않게
process.stdin.on('data', (d) => (buf += d));
process.stdin.on('end', () => {
  try {
    const s = JSON.parse(buf);
    try { fs.writeSync(1, bar(s) + '\n'); } catch {}
    const sid = String(s.session_id || '').slice(0, 8);
    if (sid) {
      const cw = s.context_window || {}, rl = s.rate_limits || {};
      const lim = (r) => r && { pct: r.used_percentage, reset: r.resets_at };
      const out = {
        t: Date.now(), sid,
        proj: s.cwd ? path.basename(s.cwd) : undefined,
        model: s.model && s.model.display_name,
        ctx: cw.used_percentage, ctxSize: cw.context_window_size,
        cost: s.cost && s.cost.total_cost_usd,
        five: lim(rl.five_hour), week: lim(rl.seven_day),      };
      const dir = path.join(__dirname, 'data');
      fs.mkdirSync(dir, { recursive: true });
      // 임시 파일에 쓰고 바꿔 끼운다: 그 자리에 덮어쓰면 서버가 반쯤 쓴 파일을 읽어 표시가 깜빡인다
      const dest = path.join(dir, `status-${sid}.json`), tmp = path.join(dir, `.tmp-${sid}-${process.pid}`);
      fs.writeFileSync(tmp, JSON.stringify(out));
      try { fs.renameSync(tmp, dest); } catch { fs.writeFileSync(dest, JSON.stringify(out)); fs.rmSync(tmp, { force: true }); } // 서버가 읽는 중이라 못 바꾸면 그냥 덮어쓴다
    }
  } catch {}
  process.exit(0);
});

function bar(s) {
  const c = (n, t) => `\x1b[38;5;${n}m${t}`, GRAY = 245, GREEN = 71, cw = s.context_window || {}, rl = s.rate_limits || {};
  const model = s.model?.display_name || s.model?.id || '?', size = Math.floor((cw.context_window_size || 200000) / 1000), max = size >= 1000 ? `${Math.floor(size / 1000)}M` : `${size}k`;
  const known = cw.used_percentage != null, pct = Math.min(100, Math.floor(cw.used_percentage || 0)); // 첫 응답 전에는 값이 없다
  const cells = Array.from({ length: 10 }, (_, i) => (pct - i * 10 >= 8 ? c(GREEN, '█') : pct - i * 10 >= 3 ? c(GREEN, '▄') : c(238, '░'))).join('');
  const lims = [['5시간', rl.five_hour], ['주간', rl.seven_day]].filter(([, r]) => r?.used_percentage != null).map(([n, r]) => [n, Math.floor(r.used_percentage)]); // 계정이 주는 것만
  const text = `${known ? '' : '~'}${pct}% of ${max} tokens`, line = [c(GREEN, model), cells + c(GRAY, ' ' + text), lims.map(([n, p]) => c(p >= 80 ? 167 : p >= 50 ? 178 : 71, `${n} ${p}%`)).join(c(GRAY, ' · '))].filter(Boolean).join(c(GRAY, ' | ')) + '\x1b[0m';
  const width = [model, 'x'.repeat(11) + text, lims.map((l) => l.join(' ') + '%').join(' · ')].filter(Boolean).join(' | ').length, said = [...lastSaid(s.transcript_path)];
  return line + (said.length ? '\n💬 ' + (said.length > width ? said.slice(0, width - 3).join('') + '...' : said.join('')) : '');
}
function lastSaid(file) { // 마지막으로 내가 한 말. 기록 뒤쪽 1MB 만 본다 (긴 대화에서 상태줄이 느려지지 않게)
  try {
    const fd = fs.openSync(file, 'r'), n = fs.fstatSync(fd).size, b = Buffer.alloc(Math.min(n, 1 << 20)); fs.readSync(fd, b, 0, b.length, n - b.length); fs.closeSync(fd);
    for (const l of b.toString('utf8').split('\n').reverse()) {
      if (!l.includes('"type":"user"')) continue; let m; try { m = JSON.parse(l); } catch { continue; } if (m.type !== 'user' || m.isMeta) continue; // isMeta: Claude Code 가 끼워 넣은 글 (그림 경로 등)
      const v = m.message?.content, t = (typeof v === 'string' ? v : Array.isArray(v) ? v.filter((x) => x.type === 'text').map((x) => x.text).join(' ') : '').replace(/\s+/g, ' ').trim();
      if (t && !/^\[Request (interrupted|cancelled)/.test(t)) return t;
    }
  } catch {}
  return '';
}
