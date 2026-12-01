// 계산기 페이지에 '현장 노트'(실제 계산 예시·흔한 실수) 넣기: node tools/inject-notes.js
// tools/notes/<페이지>.html 내용을 <페이지>/index.html 의 '다른 계산기' 목록 바로 위에 넣는다.
// 다시 실행하면 표시(<!-- notes -->) 사이를 새 내용으로 바꾼다.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const DIR = path.join(__dirname, 'notes');
const START = '  <!-- notes -->\n', END = '  <!-- /notes -->\n';
let n = 0;
for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith('.html'))) {
  const page = path.join(ROOT, f.replace(/\.html$/, ''), 'index.html');
  if (!fs.existsSync(page)) { console.error('페이지 없음:', page); process.exitCode = 1; continue; }
  let html = fs.readFileSync(page, 'utf8');
  const body = START + fs.readFileSync(path.join(DIR, f), 'utf8') + END;
  const a = html.indexOf(START);
  if (a >= 0) {
    const b = html.indexOf(END, a);
    html = html.slice(0, a) + body + html.slice(b + END.length);
  } else {
    const at = html.indexOf('  <section class="related">');
    if (at < 0) { console.error('넣을 자리 없음:', page); process.exitCode = 1; continue; }
    html = html.slice(0, at) + body + html.slice(at);
  }
  fs.writeFileSync(page, html);
  n++;
}
console.log('현장 노트:', n, '개 페이지');
