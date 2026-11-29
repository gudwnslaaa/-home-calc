// 침대 사이즈 비교(/bed-size/) 생성: node tools/build-bedsize.js
// 매트리스 크기는 여러 제조사 판매 정보로 두 곳 이상 확인한 값만 씀 (싱글은 업체마다 달라 숫자 없음)
const kit = require('./site-kit');

const BEDS = [
  { k: 'SS', name: '슈퍼싱글', en: 'SS', w: 1100, l: 2000, who: '혼자 넉넉하게' },
  { k: 'Q', name: '퀸', en: 'Q', w: 1500, l: 2000, who: '두 사람이 쓰는 가장 흔한 크기' },
  { k: 'K', name: '킹', en: 'K', w: 1600, l: 2000, who: '퀸보다 10cm 넓게' },
  { k: 'LK', name: '라지킹', en: 'LK', w: 1800, l: 2000, who: '두 사람이 넓게, 아이와 함께' },
];
const m2 = (b) => (b.w * b.l) / 1e6;
const py = (b) => m2(b) * 121 / 400;
const f2 = (n) => n.toFixed(2);

const EXTRA_STYLE = `<style>
.beds{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:6px}
@media (max-width:640px){ .beds{grid-template-columns:1fr 1fr} }
.bed{border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--card);cursor:pointer;text-align:left;font:inherit;color:var(--ink)}
.bed[aria-pressed="true"]{border-color:var(--ink);box-shadow:0 0 0 2px var(--tape) inset}
.bed b{display:block;font-size:1.05rem}
.bed .mm{display:block;font-variant-numeric:tabular-nums;margin-top:2px;white-space:nowrap;font-size:.9rem}
.bed .who{display:block;color:var(--muted);font-size:.82rem;margin-top:4px;line-height:1.4}
.scale{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:14px;margin-top:18px}
.scale svg{width:100%;height:auto;display:block}
.cmp{width:100%;border-collapse:collapse;font-size:.92rem;margin-top:6px}
.cmp th,.cmp td{border-bottom:1px solid var(--line);padding:9px 8px;text-align:right}
.cmp th:first-child,.cmp td:first-child{text-align:left}
</style>`;

const faq = [
  ['슈퍼싱글 사이즈는 얼마인가요?', '슈퍼싱글(SS) 매트리스는 가로 1100 × 세로 2000mm인 제품이 많습니다. 시몬스·씰리·킹스다운·에몬스 같은 여러 브랜드의 슈퍼싱글이 이 크기예요. 프레임은 이보다 커서, 헤드보드가 있으면 길이가 2100mm를 넘기도 합니다.'],
  ['퀸, 킹, 라지킹은 얼마나 다른가요?', '매트리스 기준으로 퀸은 1500 × 2000mm, 킹은 1600 × 2000mm, 라지킹은 1800 × 2000mm인 제품이 많습니다. 길이는 같고 폭만 다르며, 퀸과 라지킹은 폭이 30cm 차이 납니다.'],
  ['싱글 사이즈는 왜 없나요?', '싱글은 브랜드마다 폭이 달라서 한 가지 숫자로 적지 않았습니다. 사려는 제품의 판매 페이지에서 폭을 확인해 가구 배치 도우미에 직접 넣어 보세요.'],
  ['방에 들어가는지는 어떻게 확인하나요?', '이 페이지에서 방 가로·세로를 넣으면 침대마다 양옆과 발치에 남는 공간을 보여 줍니다. 옷장·책상까지 함께 놓아 보려면 ‘가구 배치 도우미에서 넣어 보기’를 누르세요. 그때는 매트리스가 아니라 프레임 바깥 치수로 고쳐 넣는 게 정확합니다.'],
];

// 크기 비교 그림 (같은 축척으로 나란히)
function scaleSvg() {
  const S = 0.1, gap = 40, pad = 20;
  const W = BEDS.reduce((t, b) => t + b.w * S, 0) + gap * (BEDS.length - 1) + pad * 2;
  const H = 2000 * S + 80;
  let x = pad;
  const parts = BEDS.map((b) => {
    const w = b.w * S, h = b.l * S;
    const g = `<g><rect x="${x}" y="20" width="${w}" height="${h}" rx="6" fill="#fff3c4" stroke="#1c2024" stroke-width="2"/>
      <rect x="${x + 8}" y="28" width="${w - 16}" height="26" rx="5" fill="#ffe58a"/>
      <text x="${x + w / 2}" y="${20 + h / 2}" text-anchor="middle" font-size="26" font-weight="700" fill="#1c2024">${b.name}</text>
      <text x="${x + w / 2}" y="${20 + h / 2 + 30}" text-anchor="middle" font-size="18" fill="#5b636b">${b.w}×${b.l}</text>
      <text x="${x + w / 2}" y="${h + 50}" text-anchor="middle" font-size="20" fill="#5b636b">폭 ${b.w / 10}cm</text></g>`;
    x += w + gap;
    return g;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="슈퍼싱글·퀸·킹·라지킹 매트리스 크기를 같은 축척으로 비교한 그림" font-family="inherit">${parts}</svg>`;
}

const html = kit.head({
  title: '침대 사이즈 비교 – 슈퍼싱글·퀸·킹·라지킹 크기(mm), 우리 방에 들어갈까?',
  desc: '슈퍼싱글 1100×2000, 퀸 1500×2000, 킹 1600×2000, 라지킹 1800×2000mm. 침대 사이즈를 같은 축척 그림으로 비교하고, 방 크기를 넣으면 양옆·발치에 남는 공간을 바로 계산합니다.',
  url: 'https://jibcalc.com/bed-size/',
  jsonld: kit.faqJsonLd(faq),
  extraStyle: EXTRA_STYLE,
}) + `  <header>
    ${kit.back('/', '집 공사 계산기 처음으로')}
    <h1>침대 사이즈 비교</h1>
    <p>매트리스 크기를 한눈에 보고, 우리 방에 넣었을 때 남는 공간까지 바로 확인하세요.</p>
  </header>

  <section class="card">
    <h2><span class="num">1</span>침대 고르기</h2>
    <div class="beds" role="group" aria-label="침대 크기">
${BEDS.map((b, i) => `      <button type="button" class="bed" data-k="${b.k}" aria-pressed="${i === 1}"><b>${b.name} <small style="color:var(--muted);font-weight:400">${b.en}</small></b><span class="mm">${b.w} × ${b.l}mm</span><span class="who">${b.who}</span></button>`).join('\n')}
    </div>
    <input type="hidden" id="bed" value="Q">
    <p class="hint">여러 브랜드 매트리스에서 공통으로 쓰는 크기예요. 프레임은 이보다 커요.</p>
  </section>

  <section class="card">
    <h2><span class="num">2</span>방 크기 (cm)</h2>
    <div class="grid g2">
      <div><label for="rw">방 가로 (cm)</label><input id="rw" data-cm="1" data-unit="none" type="number" inputmode="numeric" min="100" step="1" value="330"></div>
      <div><label for="rd">방 세로 (cm)</label><input id="rd" data-unit="none" type="number" inputmode="numeric" min="100" step="1" value="360"></div>
      <div><label for="fx">프레임이 더 큰 만큼 (cm)</label><input id="fx" data-unit="none" type="number" inputmode="numeric" min="0" step="1" value="0"></div>
    </div>
    <p class="hint">침대 머리를 벽에 붙이고 방 가운데에 둔다고 보고 계산해요. 프레임 크기를 알면 매트리스보다 큰 만큼(예: 길이 +17cm)을 넣으세요.</p>
  </section>

  <section class="card result" aria-live="polite">
    <h2>우리 방에 넣으면</h2>
    <div class="big">
      <div class="stat"><div class="k">양옆에 남는 공간</div><div class="v" id="rSide">0<small>cm씩</small></div></div>
      <div class="stat"><div class="k">발치에 남는 공간</div><div class="v" id="rFoot">0<small>cm</small></div></div>
    </div>
    <div class="detail" id="rDetail"></div>
    <div class="actions" style="margin-top:12px"><a class="btn primary" id="goRoom" href="/room/">가구 배치 도우미에서 넣어 보기</a></div>
  </section>

  <!-- 애드센스 승인 후 광고 코드를 여기에 넣으세요 -->
  <div class="ad-slot"></div>

  <div class="scale">${scaleSvg()}</div>

  <article>
    <h2>침대 사이즈 한눈에 보기</h2>
    <table class="cmp">
      <thead><tr><th>크기</th><th>가로 × 세로 (mm)</th><th>바닥 면적</th><th>평</th></tr></thead>
      <tbody>
${BEDS.map((b) => `        <tr><td><b>${b.name}</b> (${b.en})</td><td>${b.w} × ${b.l}</td><td>${f2(m2(b))}㎡</td><td>${f2(py(b))}평</td></tr>`).join('\n')}
      </tbody>
    </table>
    <p>네 가지 모두 길이는 2000mm로 같고 폭만 다릅니다. 퀸에서 라지킹으로 바꾸면 폭이 30cm 늘어나는데, 방에서는 양옆 통로가 15cm씩 줄어드는 셈이에요.</p>

    <h2>매트리스 크기와 프레임 크기는 달라요</h2>
    <p>위 크기는 매트리스 기준입니다. 방에 실제로 들어가는 건 프레임이라, 헤드보드나 테두리가 있으면 더 커집니다. 예를 들어 슈퍼싱글 매트리스(1100 × 2000mm)를 올리는 프레임 중에는 길이가 2170mm인 제품도 있어요. 사기 전에 판매 페이지에서 ‘프레임 전체 크기’를 꼭 확인하세요.</p>

    <h2>방에 넣기 전에 볼 것</h2>
    <ul>
      <li>침대 옆으로 지나다닐 폭과, 옷장 문·서랍을 열 공간이 남는지</li>
      <li>방문이 열리는 자리에 침대 모서리가 걸리지 않는지</li>
      <li>엘리베이터·현관·방문을 매트리스가 통과할 수 있는지 (특히 라지킹)</li>
    </ul>
    <p>옷장·책상까지 함께 놓아 보려면 <a href="/room/">가구 배치 도우미</a>를, 방 넓이를 평으로 보고 싶다면 <a href="/pyeong/">평수 계산기</a>를 쓰세요.</p>

    <h2>자주 묻는 질문</h2>
${faq.map(([q, a]) => `    <h3>${q}</h3>\n    <p>${a}</p>`).join('\n')}
  </article>

  <section class="related">
    <h2>다른 계산기도 필요하신가요?</h2>
    ${kit.related('bedsize')}
  </section>
${kit.foot('매트리스 크기는 여러 제조사 제품에서 공통으로 쓰는 값이에요. 실제 제품 치수는 판매 페이지에서 확인하세요.')}
<script>
const BEDS = ${JSON.stringify(Object.fromEntries(BEDS.map((b) => [b.k, b])))};
const $ = id => document.getElementById(id);
function calc(){
  const b = BEDS[$('bed').value] || BEDS.Q;
  const W = parseFloat($('rw').value) || 0, D = parseFloat($('rd').value) || 0, fx = Math.max(0, parseFloat($('fx').value) || 0);
  const bw = b.w / 10, bl = b.l / 10 + fx;
  // 침대 길이를 방의 긴 쪽 방향으로
  const long = Math.max(W, D), short = Math.min(W, D);
  const side = (short - bw) / 2, foot = long - bl;
  const fits = side >= 0 && foot >= 0;
  $('rSide').innerHTML = (fits ? Math.floor(side) : 0) + '<small>cm씩</small>';
  $('rFoot').innerHTML = (fits ? Math.floor(foot) : 0) + '<small>cm</small>';
  const area = W * D / 10000;
  let h = '<b>' + b.name + '</b> ' + b.w + ' × ' + b.l + 'mm' + (fx ? ' (프레임 +' + fx + 'cm)' : '') + ' · 방 ' + area.toFixed(2) + '㎡ (' + (area * 121 / 400).toFixed(2) + '평)';
  if (!W || !D) h = '방 가로·세로를 넣어 주세요.';
  else if (!fits) h += '<br><b>이 방에는 침대 머리를 벽에 붙여 넣기 어려워요.</b> 방 크기를 다시 확인하거나 더 작은 침대를 골라 보세요.';
  else {
    h += '<br>침대가 바닥의 ' + Math.round(bw * bl / (W * D) * 100) + '%를 차지해요';
    const others = Object.values(BEDS).filter(x => x.k !== b.k).map(x => { const s = (short - x.w / 10) / 2; return x.name + ' ' + (s >= 0 ? Math.floor(s) + 'cm' : '안 들어감'); });
    h += '<br>다른 크기의 양옆 공간: ' + others.join(' · ');
    h += '<br>한쪽 벽에 붙이면 반대쪽에 ' + Math.floor(short - bw) + 'cm가 한 번에 남아요';
  }
  $('rDetail').innerHTML = h;
  $('goRoom').href = '/room/?w=' + (W / 100) + '&l=' + (D / 100) + '&bed=' + b.k;
}
document.querySelectorAll('.bed').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.bed').forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
  $('bed').value = btn.dataset.k; calc();
}));
document.addEventListener('input', calc);
calc();
</script>
<script src="/common.js"></script>
</body>
</html>
`;

kit.write('bed-size/index.html', html);
console.log('생성 완료: /bed-size/');
