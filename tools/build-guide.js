// 공사 가이드(/guide/ 와 /guide/<글>/) 생성: node tools/build-guide.js
// 글은 tools/guides/<주소>.html — 첫 줄에 <!--meta {...}--> (title, desc, date, tools, lead)
const fs = require('fs');
const path = require('path');
const kit = require('./site-kit');

const DIR = path.join(__dirname, 'guides');
const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H11v17H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 4.5A1.5 1.5 0 0 0 18.5 3H13v17h5.5a1.5 1.5 0 0 0 1.5-1.5z"/><path d="M6.5 7.5h2M15.5 7.5h2"/></svg>';
// 처음 올린 6편끼리의 순서(같은 날짜일 때). 새 글은 날짜가 최신인 순서로 자동 정렬된다.
const ORDER = ['renovation-order', 'bathroom-tile', 'wallpaper-quote', 'self-paint', 'floor-choice', 'winter-window'];

const EXTRA_STYLE = `<style>
.gd-meta{font-size:.82rem;color:var(--muted);margin-top:6px}
.gd article h2{margin-top:26px}
.gd article h2:first-child{margin-top:0}
.gd article li{margin-bottom:6px}
.gd-tools{margin-top:18px}
.gd-list .item .sub{white-space:normal}
.gd figure{margin:20px 0;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
.gd figure svg,.gd figure img{display:block;width:100%;height:auto;max-height:420px}
.gd-zoom{display:block;position:relative;cursor:zoom-in}
.gd-zoom::after{content:"눌러서 크게 보기";position:absolute;right:8px;bottom:8px;font-size:.75rem;background:rgba(28,32,36,.78);color:#fff;padding:3px 8px;border-radius:6px}
@media (min-width:900px){.gd-zoom::after{display:none}}
.try-calc{display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:4px 0 8px;padding:0 16px;border-radius:12px;background:#ffc400;color:#1c2024;font-weight:700;text-decoration:none}
.try-calc::after{content:"→"}
.try-calc:hover{background:#e0ab00}
.gd figcaption{font-size:.85rem;color:var(--muted);margin-top:8px;line-height:1.5}
</style>`;

function read(slug) {
  const raw = fs.readFileSync(path.join(DIR, slug + '.html'), 'utf8');
  const m = raw.match(/^<!--meta (\{[\s\S]*?\})-->\n/);
  if (!m) throw new Error('meta 없음: ' + slug);
  return { slug, ...JSON.parse(m[1]), body: raw.slice(m[0].length) };
}

const rank = (g) => { const i = ORDER.indexOf(g.slug); return i < 0 ? 99 : i; };
// 본문 그림은 눌러서 새 창에서 크게 볼 수 있게 링크로 감싼다
const zoomFigures = (body) => body.replace(/(<figure>\s*)(<img src="(\/img\/guide\/[^"]+\.svg)"[^>]*>)/g, '$1<a class="gd-zoom" href="$3" target="_blank" rel="noopener" aria-label="그림 크게 보기 (새 창)">$2</a>');
// '이 예시 그대로 계산해 보기' 버튼: <a class="try-calc" data-try="/tile/" data-state='{"f":{...},"r":{...}}'>글자</a>
// → 계산기 주소 + #s=(입력값). 계산기가 열리면 그 값이 그대로 채워진다(common.js applyHash)
const tryLinks = (body) => body.replace(/<a class="try-calc" data-try="(\/[a-z-]+\/)" data-state='([^']+)'>/g, (m, href, json) => {
  JSON.parse(json); // 잘못 쓴 JSON 이면 빌드를 멈춰서 알린다
  return `<a class="try-calc" href="${href}#s=${Buffer.from(json, 'utf8').toString('base64url')}">`;
});
const guides = fs.readdirSync(DIR)
  .filter((f) => f.endsWith('.html') && !f.startsWith('_'))
  .map((f) => read(f.replace(/\.html$/, '')))
  .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : rank(a) - rank(b)));
const fmtDate = (d) => { const [y, mo, da] = d.split('-').map(Number); return `${y}년 ${mo}월 ${da}일`; };
const toolItems = (keys) => keys.map((k) => kit.TOOLS.find((t) => t.key === k)).filter(Boolean).map(kit.itemHtml).join('');
const guideItem = (g) => `<a class="item" href="/guide/${g.slug}/"><div class="ico">${BOOK}</div><div class="txt"><b>${g.title}</b><span class="sub">${g.lead}</span></div><div class="go">→</div></a>`;

function articleLd(g, url) {
  return `<script type="application/ld+json">
${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.desc, datePublished: g.date, dateModified: g.updated || g.date, inLanguage: 'ko', mainEntityOfPage: url, author: { '@type': 'Organization', name: '집 공사 계산기', url: 'https://jibcalc.com/about/' }, publisher: { '@type': 'Organization', name: '집 공사 계산기', logo: { '@type': 'ImageObject', url: 'https://jibcalc.com/img/logo-512.png' } } }, null, 2)}
</script>
`;
}

for (const g of guides) {
  const url = `https://jibcalc.com/guide/${g.slug}/`;
  const others = guides.filter((o) => o.slug !== g.slug).slice(0, 6);
  const html = kit.head({ title: `${g.title} – 집 공사 가이드`, desc: g.desc, url, jsonld: articleLd(g, url), extraStyle: EXTRA_STYLE }) + `  <header>
    ${kit.back('/guide/', '공사 가이드 목록')}
    <h1>${g.title}</h1>
    <p>${g.lead}</p>
    <p class="gd-meta">집 공사 계산기 · ${fmtDate(g.date)} 작성</p>
  </header>

  <div class="gd">
  <article>
${tryLinks(zoomFigures(g.body.trim()))}
  </article>
  </div>

  <section class="related gd-tools">
    <h2>이 글과 함께 쓰는 계산기</h2>
    <div class="list">${toolItems(g.tools)}</div>
  </section>

  <section class="related gd-list">
    <h2>다른 공사 가이드</h2>
    <div class="list">${others.map(guideItem).join('')}</div>
  </section>
${kit.foot('가이드는 일반적인 기준을 정리한 참고 자료입니다. 집 상태와 제품에 따라 달라질 수 있으니 시공 전 시공자·제조사 안내를 꼭 확인하세요.')}
<script src="/common.js"></script>
</body>
</html>
`;
  kit.write(`guide/${g.slug}/index.html`, html);
}

const listUrl = 'https://jibcalc.com/guide/';
kit.write('guide/index.html', kit.head({
  title: '집 공사 가이드 – 공사 순서·자재 수량·견적 읽는 법',
  desc: '인테리어 공사 순서, 욕실 타일 수량, 도배 견적서 읽는 법, 셀프 페인트칠, 바닥재 고르기, 겨울 창문 단열까지. 계산기와 함께 보는 집 공사 가이드입니다.',
  url: listUrl,
  extraStyle: EXTRA_STYLE,
}) + `  <header>
    ${kit.back('/', '집 공사 계산기 처음으로')}
    <h1>집 공사 가이드</h1>
    <p>계산기 숫자만으로는 알기 어려운 것들, 공사 순서와 재는 법, 견적서 보는 법을 정리했습니다. 글마다 함께 쓰면 좋은 계산기를 연결해 두었어요.</p>
  </header>

  <section class="related gd-list" style="margin-top:0">
    <div class="list">${guides.map(guideItem).join('')}</div>
  </section>
${kit.foot('가이드는 일반적인 기준을 정리한 참고 자료입니다.')}
<script src="/common.js"></script>
</body>
</html>
`);
console.log('가이드:', guides.length, '편');

// 홈 화면 '공사 가이드' 목록 (index.html 의 guides 표시 사이)
{
  const file = path.join(kit.ROOT, 'index.html');
  const s = fs.readFileSync(file, 'utf8');
  const a = '  <!-- guides:start -->\n', b = '  <!-- guides:end -->\n';
  const i = s.indexOf(a), j = s.indexOf(b);
  if (i >= 0 && j > i) {
    const block = `  <section style="margin:0 0 22px"><h2 class="grp-title">공사 가이드</h2><div class="list">${guides.slice(0, 6).map(guideItem).join('')}</div><p class="hint" style="margin-top:8px"><a href="/guide/">가이드 전체 보기</a></p></section>\n`;
    fs.writeFileSync(file, s.slice(0, i + a.length) + block + s.slice(j));
  }
}

// 사이트맵의 가이드 주소를 글 목록과 맞춘다
{
  const file = path.join(kit.ROOT, 'sitemap.xml');
  let s = fs.readFileSync(file, 'utf8');
  s = s.replace(/  <url><loc>https:\/\/jibcalc\.com\/guide\/[^<]*<\/loc>[^\n]*\n/g, '');
  const newest = guides.reduce((m, g) => ((g.updated || g.date) > m ? (g.updated || g.date) : m), '');
  const lines = [`  <url><loc>https://jibcalc.com/guide/</loc><lastmod>${newest}</lastmod></url>\n`]
    .concat(guides.map((g) => `  <url><loc>https://jibcalc.com/guide/${g.slug}/</loc><lastmod>${g.updated || g.date}</lastmod></url>\n`));
  s = s.replace('  <url><loc>https://jibcalc.com/about/', lines.join('') + '  <url><loc>https://jibcalc.com/about/');
  fs.writeFileSync(file, s);
}

// RSS 피드(/rss.xml): 네이버 서치어드바이저·구글이 새 글을 빨리 가져가게
{
  const xmlEsc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rfc = (d) => new Date(d + 'T09:00:00+09:00').toUTCString();
  const latest = guides.slice(0, 20);
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>집 공사 계산기 – 공사 가이드</title>
<link>https://jibcalc.com/guide/</link>
<description>공사 순서, 자재 수량 잡는 법, 견적서 읽는 법처럼 집 공사 전에 알아 두면 좋은 내용을 계산 예시와 함께 정리합니다.</description>
<language>ko</language>
<atom:link href="https://jibcalc.com/rss.xml" rel="self" type="application/rss+xml"/>
<lastBuildDate>${rfc(latest[0] ? (latest[0].updated || latest[0].date) : '2026-12-02')}</lastBuildDate>
${latest.map((g) => `<item>
<title>${xmlEsc(g.title)}</title>
<link>https://jibcalc.com/guide/${g.slug}/</link>
<guid isPermaLink="true">https://jibcalc.com/guide/${g.slug}/</guid>
<pubDate>${rfc(g.date)}</pubDate>
<description>${xmlEsc(g.desc)}</description>
</item>`).join('\n')}
</channel>
</rss>
`;
  fs.writeFileSync(path.join(kit.ROOT, 'rss.xml'), rss);
}
