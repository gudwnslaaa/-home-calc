# 공사 가이드 글마다 링크 미리보기 그림(1200×630) 만들기: python3 tools/make-guide-og.py
# 이미 있는 그림은 건너뛴다(--all 이면 모두 다시). 결과: img/og/guide-<주소>.jpg, img/og/guide.jpg(목록)
import json, re, sys, pathlib, html
ROOT = pathlib.Path(__file__).resolve().parent.parent
from playwright.sync_api import sync_playwright
from PIL import Image
out = ROOT / 'img' / 'og'; out.mkdir(parents=True, exist_ok=True)
LOGO = (ROOT / 'img' / 'logo-mark.svg').read_text()
BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H11v17H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 4.5A1.5 1.5 0 0 0 18.5 3H13v17h5.5a1.5 1.5 0 0 0 1.5-1.5z"/></svg>'
TPL = '''<html><head><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;700&display=swap" rel="stylesheet"><style>
body{margin:0;width:1200px;height:630px;background:#1c2024;color:#f2f3ef;font-family:"IBM Plex Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo",sans-serif;position:relative;overflow:hidden}
.tape{position:absolute;left:0;right:0;top:0;height:46px;background-color:#ffc400;
 background-image:repeating-linear-gradient(90deg,#1c2024 0 2px,transparent 2px 100px),repeating-linear-gradient(90deg,#1c2024 0 2px,transparent 2px 20px);
 background-size:100% 30px,100% 14px;background-repeat:no-repeat}
.tag{position:absolute;left:90px;top:104px;display:flex;align-items:center;gap:12px;font-size:30px;font-weight:700;color:#ffc400}
.tag svg{width:40px;height:40px}
h1{position:absolute;left:90px;top:168px;margin:0;font-size:{SIZE}px;line-height:1.22;font-weight:700;letter-spacing:-1.5px;max-width:1020px;word-break:keep-all}
.brand{position:absolute;left:92px;bottom:48px;font-size:30px;font-weight:700;color:#ffc400;display:flex;align-items:center;gap:14px}.brand svg{width:46px;height:46px}
</style></head><body><div class="tape"></div><div class="tag">{BOOK}공사 가이드</div><h1>{TITLE}</h1>
<div class="brand">{LOGO}jibcalc.com · 집 공사 계산기</div></body></html>'''
def items():
    d = ROOT / 'tools' / 'guides'
    for f in sorted(d.glob('*.html')):
        if f.name.startswith('_'): continue
        m = re.match(r'<!--meta (\{.*?\})-->', f.read_text(encoding='utf-8'), re.S)
        yield 'guide-' + f.stem, json.loads(m.group(1))['title']
    yield 'guide', '집 공사 가이드 – 공사 순서·자재 수량·견적 읽는 법'
force = '--all' in sys.argv
todo = [(k, t) for k, t in items() if force or not (out / f'{k}.jpg').exists()]
if todo:
    with sync_playwright() as pw:
        b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 1200, 'height': 630})
        for k, t in todo:
            size = 72 if len(t) <= 26 else 62 if len(t) <= 40 else 54
            # 제목의 쉼표·대시 뒤에서 줄을 나눠 읽기 쉽게
            t2 = html.escape(t).replace(', ', ',<br>').replace(' – ', '<br>')
            pg.set_content(TPL.replace('{LOGO}', LOGO).replace('{BOOK}', BOOK).replace('{TITLE}', t2).replace('{SIZE}', str(size)))
            pg.wait_for_timeout(500)
            pg.screenshot(path='/tmp/og-guide.png')
            Image.open('/tmp/og-guide.png').convert('RGB').save(out / f'{k}.jpg', quality=86, optimize=True)
            print('만듦', k)
        b.close()
print('가이드 공유 그림:', len(todo), '개 새로 만듦')
