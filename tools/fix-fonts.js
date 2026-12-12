// 글꼴(구글 폰트)을 화면 그리기를 막지 않게 불러오기: node tools/fix-fonts.js
// <link href="…fonts.googleapis…" rel="stylesheet"> → preload 후 적용(+스크립트 꺼진 경우 noscript)
// 글꼴이 늦게 와도 시스템 글꼴로 먼저 보여 주고, 도착하면 바뀐다(display=swap).
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const RE = /<link href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)" rel="stylesheet">/g;
let n = 0;
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'tools') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) {
      const s = fs.readFileSync(p, 'utf8');
      if (!RE.test(s)) { RE.lastIndex = 0; continue; }
      RE.lastIndex = 0;
      const out = s.replace(RE, (m, url) => `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="preload" as="style" href="${url}" onload="this.onload=null;this.rel='stylesheet'">\n<noscript><link rel="stylesheet" href="${url}"></noscript>`);
      fs.writeFileSync(p, out); n++;
    }
  }
})(ROOT);
console.log('글꼴 불러오기 정리:', n, '개 페이지');
