// 사이트 전체 다시 만들기: node tools/build-all.js
// 순서: 기본 스타일 → 생성형 페이지 → 목록·메뉴 → 공통 파일 버전 표시(항상 마지막)
const { execFileSync } = require('child_process');
const path = require('path');
const run = (f) => execFileSync(process.execPath, [path.join(__dirname, f)], { stdio: ['ignore', 'pipe', 'inherit'] });
run('apply-theme.js');
for (const b of ['vat', 'labor', 'estimate', 'area', 'pyeong', 'waste', 'measure', 'schedule', 'insulation', 'room', 'moving', 'order', 'bedsize', 'movein', 'brokerage', 'prices', '404']) run(`build-${b}.js`);
// 새 가이드 글의 공유 그림(없는 것만). 파이썬·playwright 가 없으면 건너뛰고 기본 그림을 쓴다.
try { execFileSync('python3', [path.join(__dirname, 'make-guide-og.py')], { stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { console.error('가이드 공유 그림 건너뜀'); }
run('build-guide.js');
run('inject-notes.js');
run('sync-lists.js');
run('build-embed.js');
run('fix-fonts.js');
process.stdout.write(run('stamp-assets.js'));
