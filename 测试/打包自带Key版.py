"""从 web 源码生成「自带 Key 自由版」单文件离线 HTML。不改动标准离线 HTML，也不内置任何 Key。"""
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'
OUT = ROOT / '有据V3.1-自带Key自由版.html'


def load(path):
    assert path.is_file() and not path.is_symlink() and ROOT in path.resolve().parents
    return path.read_text('utf-8')


def inline(page):
    content = load(page)
    def style(m):
        css = load(page.parent / m[1])
        assert '</style' not in css.lower()
        return '<style>' + css + '</style>'
    def script(m):
        js = load(page.parent / m[1])
        js = js.replace("const checkPath='check/index.html'", "const checkPath='?tool=check'").replace("checkPath+'?school=", "checkPath+'&school=")
        js = js.replace("go('trial.html'", "go('?tool=trial'").replace('href="../index.html"', 'href="?view=home"')
        return '<script>\n' + js.replace('</script', r'<\/script') + '\n</script>'
    content = re.sub(r'<link rel="stylesheet" href="([a-z./-]+)">', style, content)
    content = re.sub(r'<script src="([a-z./-]+)"></script>', script, content)
    assert '<script src' not in content and 'rel="stylesheet"' not in content
    return content.replace('href="index.html?view=about"', 'href="?view=about"')


byok_css = '''
.byok-form .byok-lead{margin:0 0 12px;line-height:1.6}
.byok-form .byok-label{display:block;font-weight:600;margin:12px 0 5px}
.byok-form input[type=text],.byok-form input[type=password],.byok-form select,.byok-form #bkBase,.byok-form #bkModel{width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #cfd8d2;border-radius:8px;font-size:14px;background:#fff;color:#16251d}
.byok-keyrow{display:flex;gap:8px;align-items:center}
.byok-keyrow input{flex:1}
.byok-form .byok-tip{display:block;color:#5b6f64;font-size:12px;margin-top:4px}
.byok-form .byok-store{margin:14px 0 8px;padding:10px 12px;background:#f4f8f5;border-radius:8px;font-size:13px;line-height:1.9}
.byok-form .byok-store label{display:block;cursor:pointer}
.byok-result{margin:10px 0;font-size:13px}
.byok-result>div,.byok-hint{padding:10px 12px;border-radius:8px;line-height:1.55;word-break:break-word}
.byok-ok{background:#e4f7ec;color:#0b6b3d;border:1px solid #b8e8cc}
.byok-bad{background:#fdecec;color:#a61b1b;border:1px solid #f5c2c2}
.byok-warn{background:#fff8e5;color:#7a5200;border:1px solid #f3df9c}
.byok-hint{background:#eef5ff;color:#1e4b8f;border:1px solid #cfe0fa;margin-bottom:8px}
.sj-info ul{margin:6px 0 8px;padding-left:20px}
.sj-info li{margin:4px 0}
'''

main_html = inline(WEB / 'index.html')
assert '<title>有据 · 校园问答</title>' in main_html
main_html = main_html.replace('<title>有据 · 校园问答</title>', '<title>有据 V3.1 · 自带 Key 自由版</title>', 1)
main_html = main_html.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="youju-byok" content="1">', 1)
main_html = main_html.replace('</head><body>', '<style>' + byok_css + '</style></head><body>', 1)

marker = '// Model requests are stateless.'
mpos = main_html.index(marker)
spos = main_html.rfind('<script>', 0, mpos)
assert spos > 0
byok_js = load(WEB / 'byok.js').replace('</script', r'<\/script')
main_html = main_html[:spos] + '<script>\n' + byok_js + '\n</script>\n' + main_html[spos:]

pages = {'main': main_html, 'trial': inline(WEB / 'trial.html'), 'check': inline(WEB / 'check/index.html')}
encoded = json.dumps(pages, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
html = '''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>有据 V3.1 · 自带 Key 自由版</title></head><body><noscript>请在浏览器中启用 JavaScript。</noscript><script>
(()=>{const pages=''' + encoded + ''';
const t=new URLSearchParams(location.search).get("tool");
const selected=t==="trial"||t==="check"?t:"main";
document.open();document.write(pages[selected]);document.close()})();
</script></body></html>'''

assert 'name="youju-byok"' in main_html and 'window.Byok' in main_html and 'youju-byok' in html
assert '/Users/' not in html
assert '硅基流动API.docx' not in html
assert not re.search(r'(?:sk|pk|sf)-[A-Za-z0-9_-]{22,}', html), 'embedded secret pattern found!'

OUT.write_text(html, 'utf-8')
print(OUT.name, len(html.encode('utf-8')), 'bytes · self-check OK (no embedded key)')
