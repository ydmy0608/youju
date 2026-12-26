"""Transport for the desktop preview. Read only credentials for explicitly selected services."""
import http.client
import json
import os
from pathlib import Path
import re
import ssl
import zipfile
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
SF = 'api.siliconflow.cn'
ALI = 'dashscope.aliyuncs.com'
DS = 'deepseek-ai/DeepSeek-V4.1-Flash'
QW = 'qwen3.8-flash'

class Unavailable(Exception):
    """Only sanitized error codes may leave the transport."""


def credential(provider='silicon'):
    if os.environ.get('YJ_NO_CLOUD') == '1':
        return ''
    if provider == 'deepseek':
        return os.environ.get('DEEPSEEK_API_KEY','').strip()
    if provider == 'bailian':
        return os.environ.get('DASHSCOPE_API_KEY','').strip()
    if provider != 'silicon':
        return ''
    v = os.environ.get('SILICONFLOW_API_KEY','').strip()
    if v or os.environ.get('YJ_USE_LOCAL_GRANT') != '1':
        return v
    try:
        f = ROOT.parent / '硅基流动API.docx'
        if not f.is_file() or f.is_symlink() or f.stat().st_size > 2_000_000:
            return ''
        with zipfile.ZipFile(f) as doc:
            if doc.getinfo('word/document.xml').file_size > 500_000:
                return ''
            data = ElementTree.fromstring(doc.read('word/document.xml'))
        lines = [''.join(n.text or '' for n in p.iter() if n.tag.endswith('}t')).strip()
                 for p in data.iter() if p.tag.endswith('}p')]
        tokens = set(re.findall(r'(?<![a-zA-Z0-9_-])[A-Za-z0-9_-]{28,160}(?![a-zA-Z0-9_-])','\n'.join(lines)))
        return tokens.pop() if len(tokens)==1 else ''
    except Exception:
        return ''


def request(provider, path, body=None, timeout=26):
    if os.environ.get('YJ_NO_CLOUD') == '1':
        raise Unavailable('missing')
    host = {'silicon': SF, 'bailian': ALI, 'deepseek': 'api.deepseek.com'}[provider]
    if provider == 'bailian':
        workspace = os.environ.get('DASHSCOPE_WORKSPACE','').strip()
        if workspace:
            if not re.fullmatch('llm-[a-zA-Z0-9-]{1,72}',workspace):
                raise Unavailable('workspace')
            host = workspace+'.cn-beijing.maas.aliyuncs.com'
    secret = credential(provider)
    if not secret:
        raise Unavailable('missing')
    conn = http.client.HTTPSConnection(host, timeout=timeout, context=ssl.create_default_context())
    try:
        conn.request('GET' if body is None else 'POST',path,
                     None if body is None else json.dumps(body,ensure_ascii=False).encode('utf8'),
                     {'Authorization':'Bearer '+secret,'Content-Type':'application/json','Accept':'application/json'})
        resp = conn.getresponse()
        if resp.status != 200:
            raise Unavailable('http-'+str(resp.status))
        raw = resp.read(2_000_001)
        if len(raw)>2_000_000 or secret.encode() in raw:
            raise Unavailable('invalid')
        return json.loads(raw)
    except Unavailable:
        raise
    except TimeoutError:
        raise Unavailable('timeout') from None
    except ssl.SSLError:
        raise Unavailable('tls') from None
    except OSError:
        raise Unavailable('network') from None
    except Exception:
        raise Unavailable('invalid') from None
    finally:
        conn.close()


def catalog():
    items = request('silicon','/v1/models',timeout=9)['data']
    return sorted(m['id'] for m in items if re.fullmatch(r'(?:Pro/)?(?:deepseek-ai/DeepSeek-V4[\w.-]*|Qwen/Qwen3[\w.-]*|zai-org/GLM-[\w.-]*)',m.get('id','')))

Q27 = 'Qwen/Qwen3.8-27B'
FREE = 'Qwen/Qwen2.5-7B-Instruct'
MODELS = {DS:'silicon', FREE:'silicon', Q27:'silicon', QW:'bailian'}


def configuration():
    available = {p for p in set(MODELS.values()) if credential(p)}
    names = [m for m, p in MODELS.items() if p in available]
    engines = ['public']
    if 'bailian' in available:
        engines.append('dashscope')
    if credential('deepseek'):
        engines.append('deepseek')
    return {'personal': os.environ.get('YJ_USE_LOCAL_GRANT')!='1', 'models': names, 'search': 'dashscope' if QW in names else 'school',
            'evidenceEngines': engines, 'evidenceDefault': 'public', 'version': '3.1'}


def complete(model, system, data):
    user = json.dumps(data, ensure_ascii=False, separators=(',',':'))
    if model not in MODELS:
        raise Unavailable('model')
    if MODELS[model]=='bailian':
        result = request('bailian','/compatible-mode/v1/chat/completions',{
            'model':QW,'enable_thinking':False,'response_format':{'type':'json_object'},
            'max_tokens':1600,'messages':[{'role':'system','content':system},{'role':'user','content':user}]})
    else:
        body={'model':model,'enable_thinking':False,'temperature':0.2,'max_tokens':1600,
              'response_format':{'type':'json_object'},
              'messages':[{'role':'system','content':system},{'role':'user','content':user}]}
        if model == FREE:
            body.pop('enable_thinking',None)
        result=request('silicon','/v1/chat/completions',body)
    try:
        choice = result['choices'][0]
        obj = json.loads(choice['message']['content'])
        if not isinstance(obj,dict) or choice.get('finish_reason')=='length':
            raise ValueError
        return obj
    except (ValueError,TypeError,IndexError,KeyError):
        raise Unavailable('format') from None


def search(school, keywords, domain=''):
    opts = {'search_strategy':'max','forced_search':True,'enable_source':True,'enable_citation':True}
    if domain:
        opts['assigned_site_list']=[domain]
    prompt = ('查学校公开信息。仅查指定学校官网或其教学部门。学校与关键词为 '+school+' '+keywords
              if school else '搜索公开网络，优先原始公告、教材或机构原文。只列来源，不推测。检索词为 '+keywords)
    result = request('bailian','/api/v1/services/aigc/multimodal-generation/generation',{
        'model':QW,'input':{'messages':[{'role':'user','content':[{'text':prompt}]}]},
        'parameters':{'enable_search':True,'enable_thinking':False,'max_tokens':500,'search_options':opts}},16)
    # Never turn generated citations or a nonzero usage counter into search hits.
    info = (result.get('output') or {}).get('search_info') or {}
    return info.get('search_results') or []
