"""Anonymous discovery and traceable, contiguous excerpts for the local preview."""
import re
import ssl
import time
import unicodedata
from html.parser import HTMLParser
from urllib.parse import quote, unquote, urlencode, urljoin, urlsplit, urlunsplit
from xml.etree import ElementTree as ET

import provider
from school_search import _Html, _PublicHTTPS, _run, _TERMS, lookup, school_info

ENGINES = {'public': '公开搜索', 'dashscope': '百炼联网搜索', 'deepseek': 'DeepSeek 网页搜索'}
_PRIVATE = re.compile(
    r'(?i)手机号?|身份证|学号|姓名|住址|银行卡|密码|密钥|口令|凭证|验证码|已隐藏|'
    r'联系方式|微信号?|电话|邮箱|我叫|我的名字|[\w.-]+@|(?:sk|sf|ak|ghp|api)[_-][\w-]{6,}|'
    r'api[ _-]?key|bearer\s|authorization|[a-z0-9_-]{28,}|\d{6,}|'
    r'(?:\d[ .()_+-]*){11,}|\b(?:\d{1,3}\.){3}\d{1,3}\b')
_DOMAIN = re.compile(r'(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}')
_UNSAFE = re.compile(r'(?i)(?:^|[?&;/])(?:key|code|auth|session|cookie|token|signature|access_token|redirect|'
                     r'return|target|url|goto|next|delete|login|logout|reset|register)(?:[=./?&]|$)|'
                     r'[\x00-\x1f\x7f\\]|https?://|(?:^|/)\.\.(?:/|$)')
_BOT = re.compile(r'安全验证|人机验证|验证码|访问受限|访问过于频繁|页面不存在|请先登录|'
                  r'captcha|security check|access denied|just a moment|enable javascript|验证您是人类', re.I)


def keywords(value):
    if not isinstance(value, str) or len(value) > 160:
        raise ValueError
    q = unicodedata.normalize('NFKC', value).strip()
    if (not 2 <= len(q) <= 160 or _PRIVATE.search(q) or not re.search(r'[一-龥a-zA-Z]', q)
            or re.search(r'(?i)://|www\.|(?:[a-z0-9-]+\.)+(?:cn|com|org|edu|net|io|gov|xyz|me)(?![a-z])', q)
            or re.search(r'[^\w \t\-+()\[\]《》,。;:?!、·“”‘’"\'./=^×÷∞∫∑≤≥≈%→√±*−≠∂]', q)):
        raise ValueError
    # Validate normalized text, but preserve superscripts (x² and x2 differ).
    return ' '.join(value.split())


def public_url(value):
    """No IP literals, non-HTTPS ports, credentials or arbitrary redirects."""
    if not isinstance(value, str) or len(value) > 1800 or re.search(r'[\s\\\x00-\x1f\x7f]', value):
        return ''
    try:
        p = urlsplit(value)
        host = p.hostname or ''
        if (p.scheme != 'https' or host != p.netloc.lower() or not _DOMAIN.fullmatch(host)
                or host.endswith(('.local', '.internal', '.invalid', '.test', '.localhost', '.onion', '.arpa'))
                or p.path.startswith('//') or _UNSAFE.search(unquote(unquote(p.path + '?' + p.query)))):
            return ''
        return urlunsplit(('https', host, quote(p.path or '/', safe="/%:@-._~!$&'()*+,;="),
                           quote(p.query, safe="=&%:+,/?@;-._~"), ''))
    except (UnicodeError, ValueError):
        return ''


def download(url, end, rss=False, domain=''):
    """Each hop is DNS-checked and TLS-pinned to a public IP by _PublicHTTPS."""
    for _ in range(3):
        url = public_url(url)
        remain = end - time.monotonic()
        if not url or remain <= 0:
            return ''
        p = urlsplit(url)
        if domain and p.hostname != domain and not p.hostname.endswith('.' + domain):
            return ''
        conn = _PublicHTTPS(p.hostname, timeout=min(remain, 3.8), context=ssl.create_default_context())
        try:
            conn.request('GET', p.path + ('?' + p.query if p.query else ''),
                         headers={'User-Agent': 'Youju/3.0 public-evidence', 'Accept-Encoding': 'identity'})
            resp = conn.getresponse()
            if resp.status in (301, 302, 303, 307, 308):
                target = resp.getheader('Location')
                if not target or re.search(r'[\x00-\x1f\\]', target):
                    return ''
                url = urljoin(url, target)
                continue
            mime = resp.getheader('Content-Type', '').lower()
            if resp.status != 200 or not any(t in mime for t in (('xml', 'rss') if rss else ('html', 'text/plain'))):
                return ''
            data = bytearray()
            while len(data) < 900_000 and time.monotonic() < end:
                block = resp.read1(16_384)
                if not block:
                    break
                data.extend(block)
            charset = 'gb18030' if 'gb' in mime or re.search(rb'(?i)charset=["\x27]?gb', data[:2000]) else 'utf-8'
            return data.decode(charset, 'replace')
        finally:
            conn.close()
    return ''


def plain(value, limit):
    if not isinstance(value, str):
        return ''
    s = ' '.join(re.sub(r'<[^>]{1,180}>', '', value[:limit * 4]).split())[:limit]
    if _PRIVATE.search(s) or _BOT.search(s) or re.search(r'[<>\ud800-\udfff]', s):
        return ''
    return s


class SearchPage(HTMLParser):
    """Fallback for search responses that have no RSS items."""
    def __init__(self):
        super().__init__()
        self.items = []
        self.hit = None
        self.field = ''

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'li' and 'b_algo' in (a.get('class') or '').split():
            self.hit = {'title': '', 'snippet': '', 'url': ''}
            self.items.append(self.hit)
        if self.hit is None:
            return
        if tag == 'h2':
            self.field = 'title'
        elif tag == 'a' and self.field == 'title':
            self.hit['url'] = a.get('href') or ''
        elif tag == 'p' and not self.hit['snippet']:
            self.field = 'snippet'

    def handle_data(self, data):
        if self.field and self.hit is not None:
            self.hit[self.field] += data

    def handle_endtag(self, tag):
        if tag in ('p', 'h2', 'li'):
            self.field = ''
        if tag == 'li':
            self.hit = None


def bing(query, end):
    base = 'https://cn.bing.com/search?' + urlencode({'q': query})
    xml = download(base + '&format=rss', end, rss=True, domain='bing.com')
    if xml and not re.search(r'(?i)<!DOCTYPE|<!ENTITY', xml):
        try:
            items = [{'url': x.findtext('link'), 'title': x.findtext('title'), 'snippet': x.findtext('description')}
                     for x in ET.fromstring(xml).findall('./channel/item')]
            if items:
                return items[:10]
        except ET.ParseError:
            pass
    page = SearchPage()
    page.feed(download(base, end, domain='bing.com'))
    return page.items[:10]


class SoPage(HTMLParser):
    """Use direct targets embedded in public results, never the redirect link."""
    def __init__(self):
        super().__init__()
        self.items = []
        self.in_title = False
        self.hit = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'h3':
            self.in_title = 'res-title' in (a.get('class') or '').split()
        if tag == 'a' and self.in_title and a.get('data-mdurl'):
            self.hit = {'title': '', 'url': a['data-mdurl']}

    def handle_data(self, data):
        if self.hit is not None:
            self.hit['title'] += data

    def handle_endtag(self, tag):
        if tag == 'h3':
            self.in_title = False
        if tag in ('h3', 'a') and self.hit is not None:
            self.items.append(self.hit)
            self.hit = None


def so(query, end):
    page = SoPage()
    page.feed(download('https://www.so.com/s?' + urlencode({'q': query}), end, domain='so.com'))
    return page.items[:10]


def public_search(query, end):
    # One full phrase, one narrower query drawn only from the approved terms.
    # School and topic checks still run locally against the complete request.
    topics = [t for t in _TERMS if t in query and t not in ('期末', '报名', '缴费', '成绩', '考试时间')]
    if not topics:
        topics = [m[0] for pat, _ in _BOOKS for m in re.finditer(pat, query, re.I) if len(m[0]) > 1]
    short = max(topics, key=len, default=query)
    bing_channel = '必应公开搜索' if short == query else f'必应公开搜索（{short}）'
    jobs = [lambda: ('360 搜索', so(query, end)), lambda: (bing_channel, bing(short, end))]
    results = dict(_run(jobs, end))
    rows, urls = [], set()
    for channel in ('360 搜索', bing_channel):
        for row in make_rows(results.get(channel), channel):
            if row['url'] not in urls:
                rows.append(row)
                urls.add(row['url'])
    return rows


# Public reading lists are always attributed separately from search results.
# Entries are used only after a live download with a matching excerpt.
_BOOKS = (
    ('导数|求导|微分|微积分|梯度|链式法则|偏导|极限', 'https://zh.d2l.ai/chapter_preliminaries/calculus.html'),
    ('向量|线性代数|范数|点积|矩阵|转置', 'https://zh.d2l.ai/chapter_preliminaries/linear-algebra.html'),
    ('概率|条件概率|贝叶斯|独立性|分布|期望', 'https://zh.d2l.ai/chapter_preliminaries/probability.html'),
    ('矩阵|行列式|线性代数', 'https://oi-wiki.org/math/linear-algebra/matrix/'),
    ('快速排序|快排', 'https://oi-wiki.org/basic/quick-sort/'),
    ('二分查找|二分搜索', 'https://oi-wiki.org/basic/binary/'),
    ('动态规划|背包问题', 'https://oi-wiki.org/dp/'),
    ('栈|队列', 'https://oi-wiki.org/ds/stack/'),
    ('树状数组', 'https://oi-wiki.org/ds/fenwick/'),
    ('derivative|differentiation', 'https://openstax.org/books/calculus-volume-1/pages/3-1-defining-the-derivative'),
)

# These are live reading targets, not stored answers or search results.
_CAMPUS = (
    ('pku.edu.cn', '校园网|网络资费|上网费', 'https://its.pku.edu.cn/about_1.jsp'),
)


def campus_info(q):
    info = school_info(q)
    if info:
        return info
    q = re.sub(r'^(?:帮我查一下|请问|我在|我想查|请查|我是|学校是)', '', q)
    names = re.findall(r'[一-龥]{2,20}?(?:大学|学院)(?!生)', q)
    return {'name': names[0]} if len(names) == 1 else {}


def topic_query(q):
    """A campus name or the year alone should not qualify a passage."""
    info = campus_info(q)
    if info:
        for name in (info['name'], *info.get('aliases', [])):
            q = q.replace(name, ' ')
    return re.sub(r'20\d\d年?', ' ', q).strip() or info.get('name', '')


def terms_for(q):
    tokens = re.findall(r'[一-龥]{2,}|[a-z0-9]{2,}', q.lower())
    ignore = {'什么','如何','怎么','为什么','定义','解释','原理','区别','材料','需要','哪些','可以',
              '举例','计算','中的','公式','检索','内容','大学','高等数学','高数','例题','证明','请问','the','and'}
    words = []
    for token in tokens:
        if token in ignore:
            continue
        words.append(token)
        if len(token) > 2 and '一' <= token[0] <= '龥':
            words.extend(token[i:i+2] for i in range(len(token)-1) if token[i:i+2] not in ignore)
    if '求导' in q:
        words.append('导数')
    if '链式法则' in q:
        words = [t for t in words if t not in ('链式','式法','法则')]
    return list(dict.fromkeys(words or tokens))[:50]


def excerpt(body, terms, required=()):
    """Return one continuous match, never a generated paraphrase or a title."""
    best, highest = '', 0
    for block in body.splitlines():
        block = ' '.join(block.split())
        if len(block) < 16:
            continue
        for start in range(0, len(block), 360):
            line = block[start:start+520]
            low = line.lower()
            matches = [t for t in terms if t in low]
            if not matches or (required and not any(t in low for t in required)):
                continue
            primary = max((t for t in required if t in low), key=len, default=max(matches, key=len))
            offset = max(0, min(low.index(primary) - 74, len(line)-220))
            sample = line[offset:offset+220].strip()
            if (len(sample) < 16 or _PRIVATE.search(sample) or _BOT.search(sample)
                    or re.search(r'[<>\ud800-\udfff]|https?://|�', sample) or len(re.findall(r'[一-龥a-zA-Z]',sample)) < 9):
                continue
            score = sum(len(t)**2 for t in matches if t in sample.lower()) + min(len(sample), 90) / 90
            if score > highest:
                best, highest = sample, score
    return best


class Article(_Html):
    # Keep inline hyperlinks, including terms used as links, so quotes stay contiguous.
    _ignore = _Html._ignore | {'svg', 'form', 'button', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'}

    def handle_data(self, data):
        if self.ignored:
            return
        if self.in_title:
            self.title += data
        else:
            self.body.append(data)


def on_site(url, domain):
    host = urlsplit(url).hostname or ''
    return bool(domain) and (host == domain or host.endswith('.' + domain))


def topic_terms(query):
    main = topic_query(query)
    required = [t for t in _TERMS if t in main and t not in ('报名', '缴费', '成绩', '期末', '竞赛')]
    for phrase in ('国家奖学金', '国家励志奖学金', '国家助学金'):
        if phrase in main:
            required = [phrase]
            break
    if '校园网' in required:
        required += ['网络资费', '上网费']
    if '链式法则' in main:
        required += ['链式法则', '链式规则']
    return list(dict.fromkeys(terms_for(main) + required)), required


def passage(url, title, body, terms, required, info):
    # For a non-campus host require the school itself in the fetched document.
    if (info and not on_site(url, info.get('domain'))
            and info['name'] not in title and info['name'] not in body):
        return ''
    return excerpt(body, terms, required)


def read_article(url, terms, end, domain='', required=(), info=None):
    info = info or {}
    if not domain and on_site(url, info.get('domain')):
        domain = info['domain']
    raw = download(url, end, domain=domain)
    if not raw:
        return None
    doc = Article()
    doc.feed(raw)
    if _BOT.search(doc.title):
        return None
    sample = passage(url, doc.title, ''.join(doc.body), terms, required, info)
    if sample and sample != ' '.join(doc.title.split()):
        return url, plain(doc.title, 140), sample


def make_rows(items, channel):
    rows, seen = [], set()
    for it in items if isinstance(items, list) else []:
        if not isinstance(it, dict):
            continue
        url = public_url(it.get('url'))
        if not url or url in seen:
            continue
        seen.add(url)
        title = plain(it.get('title'), 160) or urlsplit(url).hostname
        snippet = plain(it.get('snippet'), 220)
        date = it.get('date')
        date = date[:10] if isinstance(date, str) and re.match(r'^\d{4}-\d\d-\d\d', date) else ''
        rows.append(dict(title=title, url=url, channel=channel, date=date, kind='result', read=False,
                         snippet=snippet, reason='仅有搜索摘要，未核对正文' if snippet else '仅有链接，未核对正文'))
        if len(rows) == 20:
            break
    return rows


def enrich(rows, query, end, domain='', books=False):
    info = campus_info(query)
    terms, required = topic_terms(query)
    def priority(row):
        value = (row['title'] + row['snippet']).lower()
        institutional = urlsplit(row['url']).hostname.endswith(('.edu.cn', '.gov.cn', '.edu', '.gov'))
        return (on_site(row['url'], info.get('domain')), any(t in value for t in required),
                info.get('name', '') in value, institutional, sum(len(t)**2 for t in terms if t in value))
    todo = sorted((r for r in rows if not r['read'] and r['kind'] == 'result'), key=priority, reverse=True)
    urls = []
    for row in todo:
        if re.search(r'(?i)\.(?:pdf|xlsx?|docx?|pptx?|zip|rar|png|jpe?g)(?:\?|$)', row['url']):
            row['reason'] = '附件链接，未读取文件'
        elif info and not any(priority(row)[:3]):
            row['reason'] = '校名和主题匹配不足，未读取'
        elif len(urls) == 6:
            row['reason'] = '本次优先核对其他网页'
        else:
            row['reason'] = '未能提取匹配主题的公开正文'
            urls.append(row['url'])
    catalog = []
    if books:
        if info:
            catalog = [url for site, pat, url in _CAMPUS if info.get('domain') == site
                       and re.search(pat, query) and url not in urls][:2]
        else:
            catalog = [url for pat, url in _BOOKS if re.search(pat, query, re.I) and url not in urls][:2]
    found = {u: (t, s) for u,t,s in _run([lambda u=u: read_article(u, terms, end, domain, required, info)
                                          for u in catalog + urls], end)}
    for row in rows:
        if row['url'] in found:
            title, sample = found[row['url']]
            row.update(snippet=sample, read=True, reason='网页正文摘录')
            if title:
                row['title'] = title
    for url in catalog:
        if url in found and not any(r['url'] == url for r in rows):
            title, sample = found[url]
            rows.append(dict(title=title or urlsplit(url).hostname, url=url, kind='result', snippet=sample,
                             channel='公开校站目录' if info else '公开教材目录', read=True,
                             date='', reason='校站正文摘录' if info else '公开教材原文摘录'))
    rows.sort(key=lambda r: (r['read'], r.get('channel') in ('公开教材目录', '公开校站目录'), priority(r)),
              reverse=True)


def deepseek(query):
    result = provider.request('deepseek', '/v1/tools/search',
                              {'query': query, 'count': 10, 'need_content': True}, timeout=10)
    items = result.get('results') if isinstance(result, dict) else None
    rows = make_rows(items, ENGINES['deepseek'])
    bodies = {public_url(it.get('url')): it.get('content') for it in items or [] if isinstance(it, dict)}
    terms, required = topic_terms(query)
    info = campus_info(query)
    for row in rows:
        body = bodies.get(row['url'])
        sample = passage(row['url'], '', body[:500_000], terms, required, info) if isinstance(body, str) else ''
        if sample:
            row.update(snippet=sample, read=True, reason='搜索服务返回的正文摘录')
    return rows


def evidence(data):
    if not isinstance(data, dict) or set(data) - {'q', 'engine'}:
        raise ValueError
    query = keywords(data.get('q'))
    engine = data.get('engine', 'public')
    if not isinstance(engine, str) or engine not in ENGINES:
        raise ValueError
    rows, messages = [], []
    if engine != 'public':
        problem = '没有返回可用来源'
        try:
            if engine == 'deepseek':
                rows = deepseek(query)
            else:
                rows = make_rows(provider.search('', query), ENGINES[engine])
        except (provider.Unavailable, OSError, ValueError, TypeError, KeyError, AttributeError):
            problem = '暂不可用'
        if not rows:
            return {'engine': ENGINES[engine], 'sources': [],
                    'status': f'{ENGINES[engine]}{problem}。未转发关键词。可改选「公开搜索」后重新确认。'}
    else:
        end = time.monotonic() + 5
        rows = public_search(query, end)
    label = ENGINES[engine]
    count = len(rows)
    enrich(rows, query, time.monotonic() + 5, books=engine == 'public')
    info = campus_info(query)
    directory = '公开校站目录' if info else '公开教材目录'
    reads = sum(r['read'] and r['channel'] != directory for r in rows)
    if count:
        messages.append(f'{label}找到 {count} 条候选，其中 {reads} 条读到了相关原文。')
    else:
        messages.append('公开搜索未返回可用网页。')
    if len(rows) > count:
        messages.append(f'另从{directory}读到 {len(rows)-count} 条相关原文。')
        label = label + '与' + directory if count else directory
    if engine != 'public' and not reads:
        messages.append('可改选「公开搜索」后重新确认。')
    if engine == 'public' and not any(r['read'] for r in rows) and info:
        school = lookup(info['name'], topic_query(query))
        urls = {r['url'] for r in rows}
        additions = []
        for row in school['sources']:
            url = public_url(row['url'])
            if not url or url in urls:
                continue
            # The campus helper may join several non-adjacent sentences for chat.
            # Evidence comparison accepts only a single, contiguous excerpt.
            sample = row['snippet'].split(' … ', 1)[0] if row['read'] else ''
            additions.append(dict(row, url=url, snippet=sample, date='', channel='公开校站',
                                  reason='校站正文摘录' if sample else '公开校站入口或标题'))
            urls.add(url)
        if additions:
            label += '与公开校站'
            messages.append(school['status'])
            rows.extend(additions)
    return {'engine': label, 'status': ''.join(messages), 'sources': rows}
