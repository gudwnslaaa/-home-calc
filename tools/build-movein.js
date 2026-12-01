// 전입신고 기한·확정일자 계산(/move-in/) 생성: node tools/build-movein.js
// 근거: 주민등록법(이사 후 14일 이내 전입신고, 넘기면 5만 원 이하 과태료),
//       주택임대차보호법 제3조(주택 인도 + 전입신고 → 다음 날 0시 대항력), 제3조의2(확정일자 → 우선변제권)
const kit = require('./site-kit');

const EXTRA_STYLE = `<style>
.tl2{list-style:none;margin:6px 0 0;padding:0;position:relative}
.tl2:before{content:"";position:absolute;left:9px;top:6px;bottom:6px;width:2px;background:#353b41}
.tl2 li{position:relative;padding:0 0 14px 30px}
.tl2 li:before{content:"";position:absolute;left:3px;top:6px;width:14px;height:14px;border-radius:50%;background:#262b30;border:2px solid var(--tape)}
.tl2 li.warn:before{background:#b3261e;border-color:#ffb3a0}
.tl2 b{display:block;color:var(--ink)}
.tl2 span{color:var(--muted);font-size:.88rem}
.check{display:flex;align-items:center;gap:10px;font-size:.95rem;color:var(--ink);cursor:pointer;font-weight:500;margin-top:10px}
.check input{width:20px;height:20px;accent-color:#1c2024;margin:0}
</style>`;

const faq = [
  ['전입신고는 언제까지 해야 하나요?', '이사한 날부터 14일 안에 해야 합니다. 정당한 사유 없이 넘기면 5만 원 이하의 과태료가 나올 수 있어요. 기간을 세는 방법이 헷갈릴 수 있으니, 이 계산기는 이사한 날을 첫날로 쳐서 14일째 되는 날을 ‘이날까지 하면 확실한 날’로 보여 줍니다. 법에서 흔히 쓰는 방식처럼 첫날을 빼고 세면 하루 뒤까지인데, 하루 일찍 잡아 두면 셈법이 달라도 걱정이 없어요.'],
  ['대항력은 언제 생기나요?', '집을 넘겨받고(이사) 전입신고까지 마치면 그다음 날 0시부터 대항력이 생깁니다. 그래서 전월세라면 이사한 날 바로 전입신고를 하는 게 좋습니다.'],
  ['확정일자는 왜 받나요?', '대항력을 갖춘 상태에서 임대차계약서에 확정일자까지 받아 두면, 집이 경매로 넘어가도 뒤 순위 권리자보다 먼저 보증금을 돌려받을 수 있는 우선변제권이 생깁니다.'],
  ['어디서 신청하나요?', '전입신고는 정부24에서 온라인으로 하거나 새 주소지 주민센터에서 할 수 있습니다. 확정일자는 주민센터나 인터넷등기소에서 받을 수 있어요. 자세한 절차는 각 기관 안내를 따라 주세요.'],
];

const html = kit.head({
  title: '전입신고 기간·확정일자 계산기 – 이사 날짜로 마감일·대항력 생기는 날 확인',
  desc: '이사 날짜를 넣으면 전입신고 마감일(14일)과 대항력이 생기는 때(전입신고 다음 날 0시), 확정일자를 받을 때를 날짜로 바로 보여 줍니다. 전월세 보증금을 지키는 순서를 한 번에 확인하세요.',
  url: 'https://jibcalc.com/move-in/',
  jsonld: kit.faqJsonLd(faq),
  extraStyle: EXTRA_STYLE,
}) + `  <header>
    ${kit.back('/', '집 공사 계산기 처음으로')}
    <h1>전입신고 기간 · 확정일자 계산기</h1>
    <p>이사 날짜만 넣으면 전입신고 마감일과 대항력이 생기는 날을 날짜로 알려 드려요.</p>
  </header>

  <section class="card">
    <h2><span class="num">1</span>날짜 넣기</h2>
    <div class="grid g2">
      <div><label for="mv">이사한 날 (집을 넘겨받은 날)</label><input id="mv" type="date"></div>
      <div><label for="rp">전입신고 한 날 (했거나 할 날)</label><input id="rp" type="date"></div>
    </div>
    <label class="check"><input id="tenant" type="checkbox" checked> 전월세로 들어가요 (대항력·확정일자 보기)</label>
    <p class="hint">전입신고 날짜를 비우면 이사한 날 바로 한다고 보고 계산해요.</p>
  </section>

  <section class="card result" aria-live="polite">
    <h2>날짜로 보면</h2>
    <div class="big">
      <div class="stat"><div class="k">전입신고 마감</div><div class="v" id="rDue">-</div></div>
      <div class="stat"><div class="k">마감까지</div><div class="v" id="rLeft">-<small>일</small></div></div>
    </div>
    <ul class="tl2 detail" id="rTl"></ul>
    <div class="detail" id="rDetail"></div>
  </section>

  <!-- 애드센스 승인 후 광고 코드를 여기에 넣으세요 -->
  <div class="ad-slot"></div>

  <article>
    <h2>전입신고, 이사한 날 바로 하는 게 좋은 이유</h2>
    <p>전입신고는 이사한 날부터 14일 안에만 하면 되지만, 전월세라면 미루지 않는 게 좋습니다. 보증금을 지키는 힘인 대항력은 집을 넘겨받고 전입신고까지 마친 <b>다음 날 0시</b>부터 생기기 때문이에요. 이사한 날 바로 신고하면 다음 날 0시부터, 일주일 뒤에 하면 그만큼 늦게 생깁니다.</p>

    <h2>확정일자까지 받아야 하는 이유</h2>
    <p>대항력만으로는 집이 경매로 넘어갔을 때 보증금을 먼저 돌려받을 순서가 보장되지 않습니다. 임대차계약서에 확정일자를 받아 두면 뒤 순위 권리자보다 먼저 돌려받을 수 있는 우선변제권이 생겨요. 전입신고와 같은 날 받아 두는 게 가장 간단합니다.</p>

    <h2>어디서 하나요</h2>
    <ul>
      <li><b>전입신고:</b> 정부24 온라인 또는 새 주소지 주민센터</li>
      <li><b>확정일자:</b> 주민센터 또는 인터넷등기소</li>
      <li><b>우편물 주소:</b> 전입신고만으로 다 바뀌지 않아요. 주거이전 우편물 전송 서비스를 따로 신청하세요.</li>
    </ul>
    <p>이사 한 달 전부터 할 일은 <a href="/moving/">이사 체크리스트</a>에, 새 집에 가구가 들어가는지는 <a href="/room/">가구 배치 도우미</a>에서 확인하세요.</p>

    <h2>자주 묻는 질문</h2>
${faq.map(([q, a]) => `    <h3>${q}</h3>\n    <p>${a}</p>`).join('\n')}
  </article>

  <section class="related">
    <h2>다른 계산기도 필요하신가요?</h2>
    ${kit.related('movein')}
  </section>
${kit.foot('날짜 계산은 참고용입니다. 법적 효력과 절차는 주민센터·정부24·인터넷등기소 안내를 따르세요. 법률 상담이 필요하면 전문가와 상의하세요.')}
<script>
const $ = id => document.getElementById(id);
const W = ['일', '월', '화', '수', '목', '금', '토'];
const day = 86400000;
const D = v => v ? new Date(v + 'T00:00:00') : null;
const fmt = d => d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '. (' + W[d.getDay()] + ')';
const short = d => (d.getMonth() + 1) + '/' + d.getDate() + '<small> (' + W[d.getDay()] + ')</small>';
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function today(){ const t = new Date(); t.setHours(0, 0, 0, 0); return t; }
function calc(){
  const mv = D($('mv').value);
  if (!mv) { $('rDue').innerHTML = '-'; $('rLeft').innerHTML = '-<small>일</small>'; $('rTl').innerHTML = ''; $('rDetail').innerHTML = '이사한 날을 넣어 주세요.'; return; }
  const rp = D($('rp').value) || mv;
  const due = new Date(mv.getTime() + 13 * day); // 이사한 날을 첫날로 14일째
  const now = today();
  const left = Math.round((due - now) / day);
  $('rDue').innerHTML = short(due);
  $('rLeft').innerHTML = left > 0 ? left + '<small>일 남음</small>' : left === 0 ? '오늘<small>까지</small>' : '지남<small></small>';
  const late = rp > due;
  const items = [];
  items.push(['이사한 날', fmt(mv), '']);
  items.push(['전입신고', fmt(rp) + (rp.getTime() === mv.getTime() ? ' · 이사한 날 바로' : ' · 이사 ' + Math.round((rp - mv) / day) + '일 뒤'), late ? 'warn' : '']);
  if ($('tenant').checked) {
    const oppose = new Date(Math.max(rp, mv) + day);
    items.push(['대항력 생김', fmt(oppose) + ' 0시부터 (집을 넘겨받고 전입신고한 다음 날)', '']);
    items.push(['확정일자', '전입신고와 같은 날 받아 두면 대항력과 함께 우선변제권을 갖춰요', '']);
  }
  items.push(['전입신고 마감 (이날까지 하면 확실)', fmt(due) + ' · 이사한 날을 첫날로 14일째. 첫날을 빼고 세는 방식이면 하루 뒤인 ' + fmt(new Date(due.getTime() + day)) + '까지예요', late ? 'warn' : '']);
  $('rTl').innerHTML = items.map(([t, d, c]) => '<li class="' + c + '"><b>' + t + '</b><span>' + d + '</span></li>').join('');
  $('rDetail').innerHTML = late
    ? '<b style="color:#ffb3a0">전입신고 날짜가 마감보다 늦어요.</b> 정당한 사유 없이 14일을 넘기면 5만 원 이하의 과태료가 나올 수 있으니 서둘러 주세요.'
    : ($('tenant').checked && rp > mv ? '전입신고를 이사한 날 바로 하면 대항력이 ' + Math.round((rp - mv) / day) + '일 빨리 생겨요.' : '정부24에서 온라인으로 하거나 주민센터에 가서 할 수 있어요.');
}
['mv', 'rp', 'tenant'].forEach(id => $(id).addEventListener(id === 'tenant' ? 'change' : 'input', calc));
document.addEventListener('change', calc);
if (!$('mv').value) $('mv').value = iso(today());
calc();
</script>
<script src="/common.js"></script>
</body>
</html>
`;

kit.write('move-in/index.html', html);
console.log('생성 완료: /move-in/');
