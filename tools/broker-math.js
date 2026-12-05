// 중개보수(복비) 상한 계산 — 페이지(/brokerage/)에 그대로 넣어 쓰고, test-broker.js 로 검사한다.
// 근거: 공인중개사법 시행규칙 제20조, 별표 1(주택 중개보수 상한요율, 2021.10.19 시행)
//       오피스텔(전용 85㎡ 이하·부엌·화장실 등 갖춘 주거용): 매매·교환 1천분의 5, 임대차 등 1천분의 4
//       그 밖(상가·토지 등): 1천분의 9 이내
//       월세 거래금액 = 보증금 + 월세×100, 이 값이 5천만 원 미만이면 보증금 + 월세×70 (제20조 제5항)
const BROKER_BANDS = {
  sale: [ // [미만 기준, 요율, 한도액]
    [50000000, 0.006, 250000],
    [200000000, 0.005, 800000],
    [900000000, 0.004, 0],
    [1200000000, 0.005, 0],
    [1500000000, 0.006, 0],
    [Infinity, 0.007, 0],
  ],
  lease: [
    [50000000, 0.005, 200000],
    [100000000, 0.004, 300000],
    [600000000, 0.003, 0],
    [1200000000, 0.004, 0],
    [1500000000, 0.005, 0],
    [Infinity, 0.006, 0],
  ],
};

// deal: 'sale'(매매·교환) | 'jeonse'(전세) | 'monthly'(월세) · kind: 'house' | 'officetel' | 'other'
// amount: 매매가 또는 보증금(원), rent: 월세(원)
function brokerage(deal, kind, amount, rent) {
  amount = Math.max(0, Math.round(Number(amount) || 0));
  rent = Math.max(0, Math.round(Number(rent) || 0));
  let base = amount, conv = '';
  if (deal === 'monthly') {
    base = amount + rent * 100; conv = 'x100';
    if (base < 50000000) { base = amount + rent * 70; conv = 'x70'; }
  }
  const isSale = deal === 'sale';
  let rate, limit = 0, band = '';
  if (kind === 'other') {
    rate = 0.009; band = '주택 외 · 1천분의 9 이내';
  } else if (kind === 'officetel') {
    rate = isSale ? 0.005 : 0.004; band = '주거용 오피스텔 · ' + (isSale ? '매매' : '임대차');
  } else {
    const rows = BROKER_BANDS[isSale ? 'sale' : 'lease'];
    const i = rows.findIndex((r) => base < r[0]);
    rate = rows[i][1]; limit = rows[i][2];
    const lo = i === 0 ? 0 : rows[i - 1][0];
    const hi = rows[i][0];
    const eok = (n) => (n >= 100000000 ? (n / 100000000) + '억' : (n / 10000000) + '천만');
    band = (i === 0 ? eok(hi) + ' 원 미만' : hi === Infinity ? eok(lo) + ' 원 이상' : eok(lo) + '~' + eok(hi) + ' 원');
  }
  const raw = Math.floor(base * rate);
  const fee = limit && raw > limit ? limit : raw;
  const vat = Math.floor(fee * 0.1);
  return { base, conv, rate, limit, raw, fee, vat, total: fee + vat, band, capped: !!(limit && raw > limit) };
}

const inline = () => 'const BROKER_BANDS = ' + JSON.stringify(BROKER_BANDS).replace(/null/g, 'Infinity') + ';\n' + brokerage.toString();
module.exports = { brokerage, BROKER_BANDS, inline };
