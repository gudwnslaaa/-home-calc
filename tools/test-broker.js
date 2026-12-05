// 중개보수 계산 검사: node tools/test-broker.js
// 기대값은 서울시·경기도 요율표와 국토교통부·언론 보도에 나온 계산 예시로 확인한 금액
const { brokerage } = require('./broker-math');
const W = 10000; // 만 원
const cases = [
  ['매매 7억 → 280만', brokerage('sale', 'house', 70000 * W), 2800000],
  ['매매 9억 → 450만 (9억 이상 0.5%)', brokerage('sale', 'house', 90000 * W), 4500000],
  ['매매 10억 → 500만', brokerage('sale', 'house', 100000 * W), 5000000],
  ['매매 4천만 → 24만 (한도 25만 이내)', brokerage('sale', 'house', 4000 * W), 240000],
  ['매매 4,900만 → 한도 25만', brokerage('sale', 'house', 4900 * W), 250000],
  ['매매 1.9억 → 한도 80만', brokerage('sale', 'house', 19000 * W), 800000],
  ['전세 4억 → 120만', brokerage('jeonse', 'house', 40000 * W), 1200000],
  ['전세 6억 → 240만 (6억 이상 0.4%)', brokerage('jeonse', 'house', 60000 * W), 2400000],
  ['전세 1억 → 30만 (1억 이상 0.3%)', brokerage('jeonse', 'house', 10000 * W), 300000],
  ['월세 1000/60 → 7천만 → 28만', brokerage('monthly', 'house', 1000 * W, 60 * W), 280000],
  ['월세 500/40 → ×70 3,300만 → 16.5만', brokerage('monthly', 'house', 500 * W, 40 * W), 165000],
  ['월세 500/30 → ×70 2,600만 → 13만', brokerage('monthly', 'house', 500 * W, 30 * W), 130000],
  ['월세 1000/40 → 정확히 5천만은 ×100 유지 → 20만', brokerage('monthly', 'house', 1000 * W, 40 * W), 200000],
  ['월세 2000/80 → 1억 → 30만', brokerage('monthly', 'house', 2000 * W, 80 * W), 300000],
  ['오피스텔 월세 1000/70 → 8천만 × 0.4% = 32만', brokerage('monthly', 'officetel', 1000 * W, 70 * W), 320000],
  ['상가 매매 5억 → 0.9% 450만', brokerage('sale', 'other', 50000 * W), 4500000],
];
let fail = 0;
for (const [name, r, want] of cases) {
  const ok = r.fee === want;
  if (!ok) fail++;
  console.log((ok ? '통과' : '실패') + '  ' + name + (ok ? '' : `  (나온 값 ${r.fee}, 기준 ${r.base})`));
}
const v = brokerage('sale', 'house', 70000 * W);
if (v.vat !== 280000 || v.total !== 3080000) { fail++; console.log('실패  부가세 10% 합계'); } else console.log('통과  부가세 10% 합계 308만');
console.log(fail ? `실패 ${fail}개` : `모두 통과 (${cases.length + 1}개)`);
process.exit(fail ? 1 : 0);
