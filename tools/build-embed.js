// 다른 사이트에 넣는 계산기(/embed/<계산기>/)와 안내 페이지(/embed/) 만들기: node tools/build-embed.js
// 완성된 계산기 페이지를 복사해서 광고 코드·구조화 데이터를 빼고, 검색 제외(noindex)·새 창 링크·출처 표시를 붙인다.
// build-all.js 에서 버전 표시(stamp-assets) 바로 앞에 실행한다.
const fs = require('fs');
const path = require('path');
const kit = require('./site-kit');

// key: 원래 페이지 폴더, h: 퍼가기 코드의 처음 높이(px, 바깥 페이지가 스크립트를 막아도 이 높이로 보임)
const EMBEDS = [
  { key: 'pyeong', h: 1150 },
  { key: 'insulation', h: 1740 },
  { key: 'bed-size', h: 1640 },
  { key: 'vat', h: 1150 },
  { key: 'labor', h: 1250 },
  { key: 'tile', h: 1580 },
  { key: 'wallpaper', h: 1560 },
  { key: 'paint', h: 1860 },
  { key: 'floor', h: 1480 },
  { key: 'area', h: 1380 },
  { key: 'brokerage', h: 1300 },
];

const ROOT = kit.ROOT;
const toolOf = (key) => kit.TOOLS.find((t) => t.href === `/${key}/`) || kit.TOOLS.find((t) => t.key === key);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function makeEmbed({ key }) {
  const src = path.join(ROOT, key, 'index.html');
  let html = fs.readFileSync(src, 'utf8');
  const t = toolOf(key);
  const name = t ? t.name : key;
  html = html
    .replace(/<script async src="https:\/\/pagead2\.googlesyndication\.com[^>]*><\/script>\n?/g, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '')
    .replace(/<meta name="robots"[^>]*>\n?/g, '')
    .replace('<head>', '<head>\n<base target="_blank">\n<meta name="robots" content="noindex, follow">')
    .replace(/<body([^>]*)>/, (m, a) => (/class="/.test(a) ? m.replace('class="', 'class="embed ') : `<body${a} class="embed">`))
    .replace('</main>', `  <p class="embed-credit"><a href="https://jibcalc.com/${key}/">${esc(name)}</a> · 집 공사 계산기 jibcalc.com</p>\n</main>`);
  if (!html.includes('embed-credit')) {
    // main 태그가 없는 페이지: 스크립트 앞에 출처 표시
    html = html.replace('<script src="/common.js', `<p class="embed-credit" style="padding:0 16px"><a href="https://jibcalc.com/${key}/">${esc(name)}</a> · 집 공사 계산기 jibcalc.com</p>\n<script src="/common.js`);
  }
  kit.write(`embed/${key}/index.html`, html);
  return { key, name, sub: t ? t.sub : '' };
}

function code(e) {
  return `<iframe src="https://jibcalc.com/embed/${e.key}/" title="${e.name} – 집 공사 계산기" style="width:100%;max-width:760px;height:${e.h}px;border:0" loading="lazy"></iframe>
<p style="font-size:13px;margin:4px 0 0"><a href="https://jibcalc.com/${e.key}/">${e.name}</a> 제공: 집 공사 계산기</p>
<script>window.addEventListener('message',function(m){if(m.origin!=='https://jibcalc.com'||!m.data||!m.data.jibcalcH)return;document.querySelectorAll('iframe[src^="https://jibcalc.com/embed/"]').forEach(function(f){if(f.contentWindow===m.source)f.style.height=m.data.jibcalcH+'px';});});</script>`;
}

const built = EMBEDS.map((e) => ({ ...e, ...makeEmbed(e) }));

const STYLE = `<style>
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.em-item{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:16px;margin:0 0 14px}
.em-item h2{font-size:1.05rem;margin:0 0 4px}
.em-item p{margin:0 0 10px;color:var(--muted);font-size:.9rem}
.em-item textarea{width:100%;min-height:96px;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;border:1px solid var(--line);border-radius:10px;padding:10px;resize:vertical;background:var(--soft);color:var(--ink)}
.em-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.em-btns button{font:inherit;font-size:.9rem;padding:8px 14px;border-radius:10px;border:1px solid var(--line);background:var(--card);cursor:pointer}
.em-btns button.primary{background:#ffc400;border-color:#ffc400;color:#1c2024;font-weight:700}
.em-prev{margin-top:12px}
.em-prev iframe{width:100%;border:1px solid var(--line);border-radius:10px;height:640px}
</style>`;

const items = built.map((e) => `  <section class="em-item" id="em-${e.key}">
    <h2>${esc(e.name)}</h2>
    <p>${esc(e.sub)}</p>
    <label class="sr-only" for="code-${e.key}">${esc(e.name)} 넣기 코드</label>
    <textarea id="code-${e.key}" readonly>${esc(code(e))}</textarea>
    <div class="em-btns"><button type="button" class="primary" data-copy="code-${e.key}">코드 복사</button><button type="button" data-prev="${e.key}">미리 보기</button></div>
    <div class="em-prev" id="prev-${e.key}" hidden></div>
  </section>`).join('\n');

const page = kit.head({
  title: '블로그·홈페이지에 계산기 넣기 – 집 공사 계산기',
  desc: '평수 계산기, 뽁뽁이 계산기, 부가세·3.3% 계산기, 타일·도배·페인트·바닥 계산기를 티스토리·워드프레스·업체 홈페이지에 무료로 넣을 수 있는 코드입니다.',
  url: 'https://jibcalc.com/embed/',
  extraStyle: STYLE,
}) + `  <header>
    ${kit.back('/', '집 공사 계산기 처음으로')}
    <h1>블로그·홈페이지에 계산기 넣기</h1>
    <p>집 공사 계산기를 내 블로그나 업체 홈페이지에 무료로 넣을 수 있어요. 아래 코드를 복사해서 글의 HTML 편집 화면에 붙여 넣으면 됩니다.</p>
  </header>

  <section class="card" style="margin-bottom:18px">
    <h2 style="font-size:1rem;margin:0 0 8px">이렇게 쓰세요</h2>
    <ol style="margin:0;padding-left:20px;line-height:1.7">
      <li>넣고 싶은 계산기의 <b>코드 복사</b>를 누릅니다.</li>
      <li>티스토리는 글쓰기에서 <b>HTML 모드</b>로 바꾸고, 워드프레스는 <b>사용자 정의 HTML</b> 블록을 넣은 뒤 붙여 넣습니다.</li>
      <li>저장하면 계산기가 글 안에 보입니다. 높이는 계산기 내용에 맞춰 자동으로 바뀌어요.</li>
    </ol>
    <p class="hint" style="margin:10px 0 0">무료로 쓰실 수 있고, 코드 아래의 출처 링크만 남겨 주세요. 네이버 블로그는 글에 외부 코드(iframe)를 넣을 수 없어서, 계산기 주소를 링크로 넣어 주시면 됩니다. 계산기 안에서 입력한 값은 방문자 기기 안에서만 계산하고 어디로도 보내지 않습니다.</p>
  </section>

${items}
${kit.foot('넣은 계산기에는 광고가 나오지 않습니다. 계산 결과는 참고용 추정치입니다.')}
<script>
document.addEventListener('click', function (ev) {
  var c = ev.target.closest('[data-copy]');
  if (c) {
    var ta = document.getElementById(c.dataset.copy);
    var done = function () { c.textContent = '복사했어요'; setTimeout(function () { c.textContent = '코드 복사'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); document.execCommand('copy'); done(); });
    else { ta.select(); document.execCommand('copy'); done(); }
    return;
  }
  var p = ev.target.closest('[data-prev]');
  if (p) {
    var box = document.getElementById('prev-' + p.dataset.prev);
    if (box.hidden) { box.innerHTML = '<iframe src="/embed/' + p.dataset.prev + '/" title="미리 보기" loading="lazy"></iframe>'; box.hidden = false; p.textContent = '미리 보기 닫기'; }
    else { box.innerHTML = ''; box.hidden = true; p.textContent = '미리 보기'; }
  }
});
window.addEventListener('message', function (m) {
  if (!m.data || !m.data.jibcalcH) return;
  document.querySelectorAll('.em-prev iframe').forEach(function (f) { if (f.contentWindow === m.source) f.style.height = m.data.jibcalcH + 'px'; });
});
</script>
<script src="/common.js"></script>
</body>
</html>
`;
kit.write('embed/index.html', page);

// 사이트맵: 안내 페이지만 넣는다(계산기 복사본은 검색 제외)
{
  const file = path.join(ROOT, 'sitemap.xml');
  let s = fs.readFileSync(file, 'utf8');
  if (!s.includes('https://jibcalc.com/embed/')) {
    s = s.replace('  <url><loc>https://jibcalc.com/about/', '  <url><loc>https://jibcalc.com/embed/</loc><lastmod>2026-12-02</lastmod></url>\n  <url><loc>https://jibcalc.com/about/');
    fs.writeFileSync(file, s);
  }
}
console.log('퍼가기:', built.length, '개 계산기');
