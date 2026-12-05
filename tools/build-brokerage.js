// 중개수수료(복비) 계산기(/brokerage/) 생성: node tools/build-brokerage.js
// 근거: 공인중개사법 시행규칙 제20조·별표 1 (서울시·경기도 요율표로 교차 확인, 2026년 12월)
const kit = require('./site-kit');
const bm = require('./broker-math');
const mm = require('./money-math');

const EXTRA_STYLE = `<style>
.seg{display:flex;gap:6px;background:var(--field);border:1px solid var(--line);border-radius:12px;padding:4px;margin-bottom:12px}
.seg button{flex:1;height:44px;border:0;border-radius:9px;background:transparent;color:var(--muted);font:inherit;font-size:.92rem;cursor:pointer}
.seg button.on{background:var(--card);color:var(--ink);box-shadow:0 0 0 1px var(--line);font-weight:700}
.kor{margin-top:6px;font-size:.85rem;color:var(--muted)}
.presets{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.presets button{height:40px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--muted);font:inherit;font-size:.85rem;cursor:pointer}
#rFee,#rTotal{font-size:clamp(1.2rem,4.4vw,1.45rem);white-space:nowrap}
table.bt{width:100%;border-collapse:collapse;font-size:.9rem;margin:10px 0}
table.bt th,table.bt td{border-bottom:1px solid var(--line);padding:8px 6px;text-align:left}
table.bt td:nth-child(2),table.bt td:nth-child(3){text-align:right;white-space:nowrap}
</style>`;

const faq = [
  ['중개수수료는 꼭 상한까지 내야 하나요?', '아닙니다. 표에 나온 요율과 한도액은 넘을 수 없는 상한이고, 실제 금액은 그 안에서 중개사와 협의해 정합니다. 계약 전에 중개보수를 얼마로 할지 미리 이야기해 두는 게 좋습니다.'],
  ['월세는 거래금액을 어떻게 계산하나요?', '보증금에 월세의 100배를 더한 금액을 거래금액으로 봅니다. 이렇게 더한 금액이 5천만 원 미만이면 100배 대신 70배를 곱해 다시 계산합니다. 보증금 500만 원에 월세 40만 원이면 100배로는 4,500만 원이라 70배로 다시 계산해 3,300만 원이 됩니다.'],
  ['부가세도 따로 내나요?', '중개보수의 부가가치세는 별도입니다. 일반과세자인 중개사무소는 보수의 10%가 붙을 수 있고, 간이과세자인 사무소는 계산이 다릅니다. 이 계산기는 일반과세자 10%를 더한 금액을 함께 보여 드려요.'],
  ['언제 내나요?', '따로 약정하지 않았다면 거래대금 지급이 끝난 날, 보통 잔금일에 냅니다. 매도인과 매수인, 임대인과 임차인이 각자 자기 쪽 중개사에게 냅니다.'],
];

const QUICK = [
  ['sale', 50000, 0, '매매 5억'], ['sale', 90000, 0, '매매 9억'], ['jeonse', 30000, 0, '전세 3억'],
  ['monthly', 1000, 60, '월세 1000/60'], ['monthly', 500, 40, '월세 500/40'],
];
const won = (n) => n.toLocaleString('ko-KR');
const sale = bm.BROKER_BANDS.sale, lease = bm.BROKER_BANDS.lease;
const bandName = (rows, i) => {
  const e = (n) => (n >= 100000000 ? n / 100000000 + '억' : n / 10000000 + '천만');
  const lo = i === 0 ? 0 : rows[i - 1][0], hi = rows[i][0];
  return i === 0 ? e(hi) + ' 원 미만' : hi === Infinity ? e(lo) + ' 원 이상' : e(lo) + ' ~ ' + e(hi) + ' 원 미만';
};
const tableRows = (rows) => rows.map((r, i) => `<tr><td>${bandName(rows, i)}</td><td>${(r[1] * 100).toFixed(1)}%</td><td>${r[2] ? won(r[2] / 10000) + '만 원' : '없음'}</td></tr>`).join('');

const html = kit.head({
  title: '중개수수료 계산기 – 매매·전세·월세 복비 상한 바로 계산',
  desc: '매매가나 보증금·월세를 넣으면 법정 상한요율로 부동산 중개수수료(복비) 상한과 부가세 포함 금액을 바로 계산합니다. 월세 환산(×100, ×70), 구간별 요율표, 오피스텔 요율까지 한 번에.',
  url: 'https://jibcalc.com/brokerage/',
  jsonld: kit.faqJsonLd(faq),
  extraStyle: EXTRA_STYLE,
}) + `  <header>
    ${kit.back('/', '집 공사 계산기 처음으로')}
    <h1>중개수수료(복비) 계산기</h1>
    <p>매매가나 보증금·월세를 넣으면 법정 상한요율로 중개수수료 상한을 계산합니다.</p>
  </header>

  <section class="card">
    <h2><span class="num">1</span>거래 고르기</h2>
    <div class="seg" id="segDeal">
      <button type="button" class="on" data-v="sale">매매</button>
      <button type="button" data-v="jeonse">전세</button>
      <button type="button" data-v="monthly">월세</button>
    </div>
    <div class="seg" id="segKind">
      <button type="button" class="on" data-v="house">주택·아파트</button>
      <button type="button" data-v="officetel">주거용 오피스텔</button>
      <button type="button" data-v="other">상가·토지 등</button>
    </div>
    <input type="hidden" id="deal" value="sale"><input type="hidden" id="kind" value="house">
    <div class="grid g2">
      <div><label for="amt" id="amtLabel">매매가 (만 원)</label><input id="amt" type="number" inputmode="numeric" min="0" step="100" value="50000" data-unit="none"><div class="kor" id="amtKor"></div></div>
      <div id="rentBox" hidden><label for="rent">월세 (만 원)</label><input id="rent" type="number" inputmode="numeric" min="0" step="1" value="60" data-unit="none"></div>
    </div>
    <div class="presets">${QUICK.map(([d, a, r, t]) => `<button type="button" data-d="${d}" data-a="${a}" data-r="${r}">${t}</button>`).join('')}</div>
    <p class="hint">주거용 오피스텔은 전용 85㎡ 이하이고 부엌·화장실·목욕시설을 갖춘 경우예요. 금액은 이 화면에서만 계산하고 어디로도 보내지 않아요.</p>
  </section>

  <section class="card result" aria-live="polite">
    <h2>계산 결과</h2>
    <div class="big grid g2">
      <div class="stat"><div class="k">중개보수 상한</div><div class="v" id="rFee">0<small>원</small></div></div>
      <div class="stat"><div class="k">부가세 10% 포함</div><div class="v" id="rTotal">0<small>원</small></div></div>
    </div>
    <div class="detail" id="rDetail"></div>
  </section>

  <!-- 애드센스 승인 후 광고 코드를 여기에 넣으세요 -->
  <div class="ad-slot"></div>

  <article>
    <h2>중개수수료 계산하는 법</h2>
    <p>중개수수료(중개보수)는 <b>거래금액 × 상한요율</b>로 구하고, 구간에 한도액이 있으면 그 금액을 넘지 못합니다. 이렇게 나온 금액은 받을 수 있는 최대치이고, 실제로 낼 금액은 그 안에서 중개사와 협의해 정해요. 예를 들어 7억 원 아파트를 사면 2억~9억 원 구간 0.4%라 상한은 280만 원이고, 일반과세 중개사무소라면 부가세 28만 원이 더해집니다.</p>

    <h2>주택 매매·교환 상한요율</h2>
    <div class="table-wrap"><table class="bt"><thead><tr><th>거래금액</th><th>상한요율</th><th>한도액</th></tr></thead><tbody>${tableRows(sale)}</tbody></table></div>

    <h2>주택 전세·월세(임대차) 상한요율</h2>
    <div class="table-wrap"><table class="bt"><thead><tr><th>거래금액</th><th>상한요율</th><th>한도액</th></tr></thead><tbody>${tableRows(lease)}</tbody></table></div>
    <p>주거용 오피스텔(전용 85㎡ 이하, 부엌·화장실 등을 갖춘 경우)은 매매 0.5%, 임대차 0.4%가 상한이고, 상가·토지처럼 주택이 아닌 곳은 0.9% 안에서 협의합니다. 위 요율은 공인중개사법 시행규칙 별표 1 기준이에요. 시·도 조례는 이 범위에서 정하므로, 계약하는 지역의 요율표를 중개사무소 게시물이나 시·도 누리집에서 한 번 확인하세요.</p>

    <h2>월세는 ‘환산 금액’으로 계산해요</h2>
    <p>월세 계약은 <b>보증금 + 월세 × 100</b>을 거래금액으로 봅니다. 이 금액이 5천만 원 미만이면 <b>보증금 + 월세 × 70</b>으로 다시 계산해요.</p>
    <ul>
      <li>보증금 1,000만 원 · 월세 60만 원 → 1,000만 + 6,000만 = 7,000만 원 → 0.4% → 상한 28만 원</li>
      <li>보증금 500만 원 · 월세 40만 원 → 100배로는 4,500만 원이라 70배로 다시 계산 → 3,300만 원 → 0.5% → 상한 16만 5천 원</li>
      <li>보증금 1,000만 원 · 월세 40만 원 → 정확히 5,000만 원이라 ‘미만’이 아니므로 100배 그대로 → 0.4% → 상한 20만 원</li>
    </ul>

    <h2>계약 전에 확인하면 좋은 것</h2>
    <ul>
      <li><b>보수 금액을 미리 정하기:</b> 상한 안에서 협의할 수 있으니 계약 전에 금액을 이야기해 두세요.</li>
      <li><b>부가세 여부:</b> 중개사무소가 일반과세자인지 간이과세자인지에 따라 부가세가 달라집니다.</li>
      <li><b>현금영수증:</b> 중개보수도 현금영수증을 요청할 수 있어요.</li>
      <li><b>이사 날짜 정리:</b> 잔금일과 이사일이 정해지면 <a href="/move-in/">전입신고·확정일자 계산기</a>로 마감일을, <a href="/moving/">이사 체크리스트</a>로 할 일을 정리하세요.</li>
    </ul>

    <h2>자주 묻는 질문</h2>
${faq.map(([q, a]) => `    <h3>${q}</h3>\n    <p>${a}</p>`).join('\n')}
  </article>

  <section class="related">
    <h2>다른 계산기도 필요하신가요?</h2>
    ${kit.related('brokerage')}
  </section>
${kit.foot('계산 결과는 법정 상한을 계산한 참고값입니다. 실제 중개보수는 상한 안에서 협의하며, 지역 조례와 계약 내용에 따라 달라질 수 있습니다. 기준 확인: 2026년 12월.')}
<script>
${bm.inline()}
${mm.inline()}
const $ = id => document.getElementById(id);
const won = n => n.toLocaleString('ko-KR');
const man = n => { const e = Math.floor(n / 100000000), r = Math.round((n % 100000000) / 10000); return (e ? e + '억 ' : '') + (r ? won(r) + '만 ' : '') + '원'; };
function setSeg(id, v){ $(id).value = v; document.querySelectorAll('#seg' + (id === 'deal' ? 'Deal' : 'Kind') + ' button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); }
function calc(){
  const d = $('deal').value, k = $('kind').value;
  $('rentBox').hidden = d !== 'monthly';
  $('amtLabel').textContent = d === 'sale' ? '매매가 (만 원)' : '보증금 (만 원)';
  const a = (parseFloat($('amt').value) || 0) * 10000;
  const rent = d === 'monthly' ? (parseFloat($('rent').value) || 0) * 10000 : 0;
  $('amtKor').textContent = a > 0 ? man(a) : '';
  if (!a && !rent) { $('rFee').innerHTML = '0<small>원</small>'; $('rTotal').innerHTML = '0<small>원</small>'; $('rDetail').innerHTML = '금액을 넣어 주세요.'; return; }
  const r = brokerage(d, k, a, rent);
  $('rFee').innerHTML = won(r.fee) + '<small>원</small>';
  $('rTotal').innerHTML = won(r.total) + '<small>원</small>';
  const lines = [];
  if (d === 'monthly') lines.push('거래금액: 보증금 ' + man(a) + ' + 월세 ' + man(rent) + ' × ' + (r.conv === 'x70' ? '70 (100배로는 5천만 원 미만이라 다시 계산)' : '100') + ' = <b>' + man(r.base) + '</b>');
  else lines.push('거래금액: <b>' + man(r.base) + '</b>');
  lines.push('적용 구간: ' + r.band + ' · 상한요율 <b>' + (r.rate * 100).toFixed(1) + '%</b>' + (r.limit ? ' · 한도액 ' + won(r.limit) + '원' : ''));
  lines.push(won(r.base) + '원 × ' + (r.rate * 100).toFixed(1) + '% = ' + won(r.raw) + '원' + (r.capped ? ' → 한도액 <b>' + won(r.limit) + '원</b> 적용' : ''));
  lines.push('일반과세 중개사무소라면 부가세 ' + won(r.vat) + '원을 더해 <b>' + won(r.total) + '원</b>까지예요. 한글로는 일금 ' + hangul(r.total) + '원정.');
  lines.push(k === 'other' ? '상가·토지 등은 0.9% 안에서 중개사가 정한 요율로 협의합니다.' : '이 금액은 상한이고, 실제 보수는 이 안에서 협의해 정해요. 매도인·매수인(임대인·임차인)이 각자 자기 쪽 중개사에게 냅니다.');
  $('rDetail').innerHTML = lines.join('<br>');
}
document.querySelectorAll('#segDeal button').forEach(b => b.addEventListener('click', () => { setSeg('deal', b.dataset.v); calc(); }));
document.querySelectorAll('#segKind button').forEach(b => b.addEventListener('click', () => { setSeg('kind', b.dataset.v); calc(); }));
document.querySelectorAll('.presets button').forEach(b => b.addEventListener('click', () => { setSeg('deal', b.dataset.d); $('amt').value = b.dataset.a; $('rent').value = b.dataset.r || $('rent').value; calc(); }));
document.addEventListener('input', calc);
document.addEventListener('change', () => { setSeg('deal', $('deal').value); setSeg('kind', $('kind').value); calc(); });
calc();
</script>
<script src="/common.js"></script>
</body>
</html>
`;

kit.write('brokerage/index.html', html);
console.log('생성 완료: /brokerage/');
