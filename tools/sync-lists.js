// 손으로 만든 페이지(메인·타일·도배·페인트·바닥·소개·개인정보·문의)의 계산기 목록을 site-kit TOOLS 기준으로 다시 씀
// node tools/sync-lists.js
const fs = require('fs');
const path = require('path');
const kit = require('./site-kit');

function replaceList(html, newList) {
  const start = html.indexOf('<div class="list">');
  if (start < 0) throw new Error('list 없음');
  const re = /<div\b|<\/div>/g;
  re.lastIndex = start;
  let depth = 0, m, end = -1;
  while ((m = re.exec(html))) {
    depth += m[0] === '</div>' ? -1 : 1;
    if (depth === 0) { end = m.index + 6; break; }
  }
  return html.slice(0, start) + newList + html.slice(end);
}

// 메인: 묶음별 목록. 표시용 주석 사이를 통째로 바꿈
const S = '<!-- tools:start -->', E = '<!-- tools:end -->';
function homeBlock() {
  const parts = kit.GROUPS.map((g) => {
    const items = kit.TOOLS.filter((t) => t.group === g.key);
    return `    <section><h2 class="grp-title">${g.name}</h2>\n    <div class="list">\n${items.map((t) => '      ' + kit.itemHtml(t)).join('\n')}\n    </div></section>`;
  });
  return `${S}\n  <div class="groups" id="all-tools">\n${parts.join('\n')}\n  </div>\n  ${E}`;
}
{
  const file = path.join(kit.ROOT, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes(S)) html = html.slice(0, html.indexOf(S)) + homeBlock() + html.slice(html.indexOf(E) + E.length);
  else html = replaceList(html, homeBlock());
  fs.writeFileSync(file, html);
  console.log('목록 갱신: index.html');
}


// 메인: 많이 찾는 계산기(검색량 기준) + 이번 달 추천. 표시용 주석 사이를 통째로 바꿈
{
  const P1 = '<!-- popular:start -->', P2 = '<!-- popular:end -->';
  const POPULAR = ['pyeong', 'vat', 'bedsize', 'brokerage', 'labor', 'insulation'];
  const short = { pyeong: '평수', vat: '부가세', bedsize: '침대 사이즈', brokerage: '중개수수료', labor: '3.3% 인건비', insulation: '뽁뽁이' };
  const chips = POPULAR.map((k) => kit.TOOLS.find((t) => t.key === k)).filter(Boolean)
    .map((t) => `<a class="pop-chip" href="${t.href}">${short[t.key] || t.name}</a>`).join('');
  // 달마다 많이 찾는 것: [계산기 주소, 이름, 가이드 주소, 가이드 이름]
  const SEASON = {
    1: ['/insulation/', '창문 단열·뽁뽁이 계산기', '/guide/water-pipe-freeze/', '수도 동파 예방과 대처'],
    2: ['/move-in/', '전입신고·확정일자 계산기', '/guide/new-home-measure/', '이사 전 새 집 실측 체크리스트'],
    3: ['/brokerage/', '중개수수료(복비) 계산기', '/guide/new-home-measure/', '이사 전 새 집 실측 체크리스트'],
    4: ['/paint/', '페인트 계산기', '/guide/self-paint/', '셀프 페인트칠 순서'],
    5: ['/paint/', '페인트 계산기', '/guide/self-paint/', '셀프 페인트칠 순서'],
    6: ['/wallpaper/', '도배지 계산기', '/guide/mold-wall-repair/', '곰팡이 핀 벽 보수'],
    7: ['/wallpaper/', '도배지 계산기', '/guide/mold-wall-repair/', '곰팡이 핀 벽 보수'],
    8: ['/moving/', '이사 체크리스트', '/guide/renovation-order/', '이사 전 인테리어 공사 순서'],
    9: ['/brokerage/', '중개수수료(복비) 계산기', '/guide/renovation-order/', '이사 전 인테리어 공사 순서'],
    10: ['/insulation/', '창문 단열·뽁뽁이 계산기', '/guide/winter-window/', '겨울 창문 단열, 무엇부터'],
    11: ['/insulation/', '창문 단열·뽁뽁이 계산기', '/guide/winter-window/', '겨울 창문 단열, 무엇부터'],
    12: ['/insulation/', '창문 단열·뽁뽁이 계산기', '/guide/water-pipe-freeze/', '수도 동파 예방과 대처'],
  };
  const block = `${P1}
  <section class="home-pop" aria-labelledby="popTitle">
    <h2 class="grp-title" id="popTitle">많이 찾는 계산기</h2>
    <div class="pop-chips">${chips}</div>
    <p class="season" id="season" hidden></p>
  </section>
  <script>
  (function(){var S=${JSON.stringify(SEASON)};var m=new Date().getMonth()+1,s=S[m],el=document.getElementById('season');if(!s||!el)return;
  el.innerHTML='<b>'+m+'월에 많이 찾아요</b> <a href="'+s[0]+'">'+s[1]+'</a> · <a href="'+s[2]+'">'+s[3]+'</a>';el.hidden=false;})();
  </script>
  ${P2}`;
  const file = path.join(kit.ROOT, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes(P1)) html = html.slice(0, html.indexOf(P1)) + block + html.slice(html.indexOf(P2) + P2.length);
  else html = html.replace('  <section id="recent"', '  ' + block + '\n  <section id="recent"');
  fs.writeFileSync(file, html);
  console.log('많이 찾는 계산기 갱신: index.html');
}

const pages = { 'tile/index.html': 'tile', 'wallpaper/index.html': 'wallpaper', 'paint/index.html': 'paint', 'floor/index.html': 'floor', 'about/index.html': '', 'privacy/index.html': '', 'contact/index.html': '' };
for (const [rel, key] of Object.entries(pages)) {
  const file = path.join(kit.ROOT, rel);
  const html = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, replaceList(html, kit.related(key)));
  console.log('목록 갱신:', rel);
}

// common.js 안의 메뉴·검색용 계산기 목록 갱신
{
  const file = path.join(kit.ROOT, 'common.js');
  let js = fs.readFileSync(file, 'utf8');
  const A = '/* tools:json */', B = '/* /tools:json */';
  const data = JSON.stringify({ groups: kit.GROUPS, tools: kit.TOOLS.map(({ key, group, href, name, sub, kw }) => ({ key, group, href, name, sub, kw: kw || '' })) });
  const line = `${A} const NAV = ${data}; ${B}`;
  const MARK = '/* ===== 앱처럼 쓰기(오프라인) · 최근 쓴 계산기 ===== */';
  if (js.includes(A)) js = js.slice(0, js.indexOf(A)) + line + js.slice(js.indexOf(B) + B.length);
  else js = js.replace(MARK, '/* ===== 전체 계산기 메뉴 · 검색 ===== */\n' + line + '\n\n' + MARK);
  fs.writeFileSync(file, js);
  console.log('메뉴 목록 갱신: common.js');
}
