"""从本版源文件生成便携 HTML 与 Mac 体验包。离线构建，不读取本机授权或个人目录。"""
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import sys

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT/'web'
SINGLE = ROOT/'有据V3.1-离线体验.html'
ARCHIVE = ROOT/'有据V3.1-Mac体验包.zip'
assets = {}
def load(path):
    assert path.is_file() and not path.is_symlink() and ROOT in path.resolve().parents
    text = path.read_text('utf-8')
    assets[str(path.relative_to(ROOT))] = text
    return text

def inline(page):
    content = load(page)
    def style(m):
        css=load(page.parent/m[1])
        assert '</style' not in css.lower()
        return '<style>'+css+'</style>'
    def script(m):
        js=load(page.parent/m[1])
        js=js.replace("const checkPath='check/index.html'", "const checkPath='?tool=check'").replace("checkPath+'?school=", "checkPath+'&school=")
        js=js.replace("go('trial.html'", "go('?tool=trial'").replace('href="../index.html"', 'href="?view=home"')
        return '<script>\n'+js.replace('</script',r'<\/script')+'\n</script>'
    content=re.sub(r'<link rel="stylesheet" href="([a-z./-]+)">',style,content)
    content=re.sub(r'<script src="([a-z./-]+)"></script>',script,content)
    assert '<script src' not in content and 'rel="stylesheet"' not in content
    return content.replace('href="index.html?view=about"', 'href="?view=about"')

pages={'main':inline(WEB/'index.html'),'trial':inline(WEB/'trial.html'),'check':inline(WEB/'check/index.html')}
# 只可选择已嵌入的三个固定页面，用户参数不会写进文档。
encoded=json.dumps(pages,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
html='''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>有据 · 离线体验</title></head><body><noscript>请在浏览器中启用 JavaScript。</noscript><script>
(()=>{const pages='''+encoded+''';
const t=new URLSearchParams(location.search).get("tool");
const selected=t==="trial"||t==="check"?t:"main";
document.open();document.write(pages[selected]);document.close()})();
</script></body></html>'''
SINGLE.write_text(html,'utf-8')
print(SINGLE.name,len(html.encode()),'bytes')
if '--html' in sys.argv:
    sys.exit(0)
for n in ['server.py','scan.swift','evidence.py','provider.py','conversation.py','school_search.py']:
    load(ROOT/'local'/n)
for n in ['使用说明.md','启动有据.command','自选服务.command']:
    load(ROOT/n)
# 体验包移除本机授权文件读取分支。普通启动不使用任何已存在的云账户。
script=assets['启动有据.command']
assets['启动有据.command']=script[:script.index('# 仅原工作目录')] + '''if [[ "${YJ_USE_LOCAL_GRANT:-}" != "0" ]]; then
    export YJ_NO_CLOUD=1
fi
export YJ_USE_LOCAL_GRANT=0
''' + script[script.index('exec python3'):]
provider=assets['local/provider.py']
provider=provider[:provider.index("    v = os.environ.get('SILICONFLOW_API_KEY'")] + """    return os.environ.get('SILICONFLOW_API_KEY', '').strip()


""" +provider[provider.index('def request('):]
compile(provider,'provider.py','exec')
assets['local/provider.py']=provider
assets[SINGLE.name]=html
for name,data in assets.items():
    assert '/Users/' not in data and not re.search(r'(?:sk-|sk_)[a-zA-Z0-9_-]{22,}',data),name
    assert not name.endswith(('.docx','.env','.json','.log','.pyc'))
with ZipFile(ARCHIVE,'w') as bundle:
    for name,data in sorted(assets.items()):
        entry=ZipInfo('有据V3.1/'+name)
        entry.create_system=3
        entry.external_attr=(0o100755 if name.endswith('.command') else 0o100644)<<16
        bundle.writestr(entry,data.encode('utf8'),compress_type=ZIP_DEFLATED,compresslevel=9)
with ZipFile(ARCHIVE) as bundle:
    assert bundle.testzip() is None
    assert all('硅基流动API.docx'.encode() not in bundle.read(f) for f in bundle.namelist() if f.endswith('.py'))
    print(ARCHIVE.name,len(bundle.namelist()),'files','CRC OK')
