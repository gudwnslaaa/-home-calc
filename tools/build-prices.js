// 내 단가표(/prices/) 생성: node tools/build-prices.js
// 자재 단가·기사 일당을 이 기기(localStorage 'jibcalc-prices')에 저장. 계산기 가격 칸과 견적서에 자동으로 들어간다(common.js)
const kit = require('./site-kit');

const ITEMS = [ // [key, 이름, 단위, 계산기 주소, 계산기 이름]
  ['tile_box', '타일', '박스당', '/tile/', '타일 수량 계산기'],
  ['wall_roll', '벽지', '롤당', '/wallpaper/', '도배지 계산기'],
  ['wall_point', '포인트 벽지', '롤당', '/wallpaper/', '도배지 계산기'],
  ['paint_18', '페인트', '18L 한 통', '/paint/', '페인트 계산기'],
  ['paint_4', '페인트', '4L 한 통', '/paint/', '페인트 계산기'],
  ['paint_1', '페인트', '1L 한 통', '/paint/', '페인트 계산기'],
  ['vinyl_m', '장판', '1m당', '/floor/', '장판·마루 계산기'],
  ['wood_box', '마루', '박스당', '/floor/', '장판·마루 계산기'],
  ['bubble_roll', '단열 뽁뽁이', '한 롤', '/insulation/', '창문 단열 계산기'],
  ['wage', '기사 1인', '일당', '/labor/', '인건비·3.3% 계산기'],
];

const EXTRA_STYLE = `<style>
.pt{display:grid;gap:10px}
.pr{display:grid;grid-template-columns:1fr 160px;gap:10px;align-items:center;border:1px solid var(--line);border-radius:12px;background:var(--card);padding:12px 14px}
.pr b{display:block;font-size:1rem}
.pr .u{color:var(--muted);font-size:.84rem}
.pr a{font-size:.84rem}
.pr input{text-align:right}
.pr.saved{border-color:var(--tape-deep);background:var(--accent-soft)}
.pt-foot{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px}
.pt-foot button{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid var(--line);background:var(--card);font:inherit;cursor:pointer}
.pt-foot button.arm{color:#b3261e;border-color:#b3261e}
.pt-foot span{color:var(--muted);font-size:.86rem}
@media (max-width:420px){.pr{grid-template-columns:1fr 130px}}
</style>`;

const faq = [
  ['내 단가표에 넣은 가격은 어디에 저장되나요?', '지금 쓰는 휴대폰이나 PC의 브라우저 안에만 저장됩니다. 운영자에게 보내지지 않아요. 다른 기기에서 쓰려면 처음 화면 아래의 ‘내 데이터 내보내기’로 백업 파일을 만들어 옮기면 됩니다.'],
  ['계산기에 어떻게 들어가나요?', '타일·도배·페인트·장판·뽁뽁이 계산기의 가격 칸이 비어 있으면 저장한 단가가 자동으로 들어가 예상 비용이 바로 나옵니다. 계산기에서 가격을 직접 고치면 그 값이 우선이고, ‘내 단가로 저장’을 누르면 단가표가 바뀝니다.'],
  ['견적서에도 들어가나요?', '계산기에서 ‘견적서에 담기’나 ‘자재 목록 → 견적서로 보내기’를 하면 수량과 함께 단가도 넘어가서, 견적서 금액이 바로 계산됩니다.'],
];

const html = kit.head({
  title: '내 단가표 – 자재 단가·일당 저장해서 계산기·견적서에 자동 반영',
  desc: '타일·벽지·페인트·장판·마루·뽁뽁이 단가와 기사 일당을 한 번 저장해 두면 집 공사 계산기의 예상 비용과 견적서에 자동으로 들어갑니다. 이 기기에만 저장됩니다.',
  url: 'https://jibcalc.com/prices/',
  jsonld: kit.faqJsonLd(faq),
  extraStyle: EXTRA_STYLE,
  noindex: true,
}) + `  <header>
    ${kit.back('/', '집 공사 계산기 처음으로')}
    <h1>내 단가표</h1>
    <p>자주 쓰는 자재 단가와 일당을 저장해 두면 계산기 예상 비용과 견적서에 자동으로 들어가요. 이 기기에만 저장됩니다.</p>
  </header>

  <section class="card">
    <h2><span class="num">1</span>단가 넣기</h2>
    <div class="pt">
${ITEMS.map(([k, n, u, href, cn]) => `      <div class="pr" data-k="${k}"><div><b>${n} <span class="u">${u}</span></b><a href="${href}">${cn}에서 쓰기</a></div><label class="sr-only" for="pr-${k}">${n} ${u} 가격(원)</label><input class="pv" id="pr-${k}" data-key="${k}" type="number" inputmode="numeric" min="0" step="10" placeholder="원" data-unit="none"></div>`).join('\n')}
    </div>
    <div class="pt-foot">
      <span id="ptState">넣는 즉시 저장돼요.</span>
      <button type="button" id="ptClear">모두 지우기</button>
    </div>
  </section>

  <article>
    <h2>이렇게 쓰면 편해요</h2>
    <ol>
      <li>자주 쓰는 자재 거래처 단가와 기사 일당을 한 번 넣어 둡니다.</li>
      <li>현장에서 계산기를 열면 가격 칸이 미리 채워져, 수량과 함께 예상 비용이 바로 나와요.</li>
      <li>‘견적서에 담기’를 누르면 수량과 단가가 같이 넘어가 견적서 금액이 자동으로 계산됩니다.</li>
      <li>단가가 바뀌면 여기서 고치거나, 계산기 가격 칸 아래 ‘이 값으로 내 단가 바꾸기’를 누르세요.</li>
    </ol>
    <h2>자주 묻는 질문</h2>
${faq.map(([q, a]) => `    <h3>${q}</h3>\n    <p>${a}</p>`).join('\n')}
  </article>

  <section class="related">
    <h2>함께 쓰는 계산기</h2>
    ${kit.related('prices')}
  </section>
${kit.foot('저장한 단가는 이 기기에만 있어요. 브라우저의 사이트 데이터를 지우면 함께 지워집니다.')}
<script>
(function(){
  var KEY = 'jibcalc-prices', ls = null;
  try { ls = window.localStorage; ls.getItem('x'); } catch (e) { ls = null; }
  var state = document.getElementById('ptState');
  if (!ls) { state.textContent = '이 브라우저에서는 저장할 수 없어요(사생활 보호 모드 등).'; return; }
  function read(){ try { var o = JSON.parse(ls.getItem(KEY)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function write(o){ try { ls.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function show(){
    var o = read(), n = 0;
    document.querySelectorAll('.pv').forEach(function(el){
      var v = +o[el.dataset.key] || 0;
      if (document.activeElement !== el) el.value = v > 0 ? v : '';
      el.closest('.pr').classList.toggle('saved', v > 0);
      if (v > 0) n++;
    });
    state.textContent = n ? '저장된 단가 ' + n + '개 · 넣는 즉시 저장돼요.' : '넣는 즉시 저장돼요.';
  }
  document.addEventListener('input', function(e){
    var el = e.target.closest('.pv'); if (!el) return;
    var o = read(), v = Math.round(parseFloat(el.value) || 0);
    if (v > 0 && v < 1e9) o[el.dataset.key] = v; else delete o[el.dataset.key];
    write(o);
    el.closest('.pr').classList.toggle('saved', v > 0);
    var n = Object.keys(o).length;
    state.textContent = n ? '저장된 단가 ' + n + '개 · 넣는 즉시 저장돼요.' : '넣는 즉시 저장돼요.';
  });
  var clr = document.getElementById('ptClear'), armT;
  clr.addEventListener('click', function(){
    if (!clr.classList.contains('arm')) { clr.classList.add('arm'); clr.textContent = '정말 모두 지울까요? 한 번 더 누르기'; armT = setTimeout(function(){ clr.classList.remove('arm'); clr.textContent = '모두 지우기'; }, 3500); return; }
    clearTimeout(armT); try { ls.removeItem(KEY); } catch (e) {}
    clr.classList.remove('arm'); clr.textContent = '모두 지우기'; show();
  });
  window.addEventListener('storage', show);
  show();
})();
</script>
<script src="/common.js"></script>
</body>
</html>
`;

kit.write('prices/index.html', html);
console.log('생성 완료: /prices/');
