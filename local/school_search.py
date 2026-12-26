"""只读浏览公开校网。问题和关键词只在进程内匹配，不传给网页或目录。"""
import http.client
import ipaddress
import queue
import re
import socket
import ssl
import threading
import time
from functools import lru_cache
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, urlunsplit

# 主站与分校分开登记。仅收录办学主体或学校自己明确链接的入口。
# https://www.moe.gov.cn/srcsite/A03/s181/202606/t20260616_1440844.html
_SCHOOLS = {
    '广西物流职业技术学院': ('gxlvtc.edu.cn', (), [
        ('教务处', 'https://www.gxlvtc.edu.cn/lmbf/jgsz/jwc__sgbgs_dds_.htm',
         '学校官网「教务管理」指向这里，可了解考务、选课等职责。'),
        ('办事大厅', 'https://ehall.gxlvtc.edu.cn/index.html', '官网列出的校内服务入口，可能需要登录。'),
    ]),
    '广西职业技术大学': ('gxzjy.edu.cn', ('广西职业技术学院',), [
        ('学校介绍和网址', 'https://zsw.gxzjy.edu.cn/index.php?act=view&article_id=2wxaG5PVjBle&module=article&param=29&sys=home',
         '学校公布的 2026 年招生章程介绍了新旧校名和学校网址。'),
    ]),
    '武汉大学': ('whu.edu.cn', ('武大',), [
        ('学生服务导航', 'https://www.whu.edu.cn/yhtd/xs.htm', '学校汇总的学生常用入口，可从这里进入本科生院。'),
        ('本科生院', 'https://uc.whu.edu.cn/', '学校学生服务导航列出的本科生院入口。'),
    ]),
    '东北大学秦皇岛分校': ('neuq.edu.cn', ('东北大学秦皇岛校区', '东秦'), [
        ('教务处', 'https://jwc.neuq.edu.cn/', '秦皇岛分校的本科教学通知和教务服务。'),
        ('教学服务指南', 'https://yx.neuq.edu.cn/xxgl/jxfw.htm', '迎新网介绍如何从一网通办进入教务系统。'),
    ]),
    '上海交通大学': ('sjtu.edu.cn', ('上海交大',), [
        ('教务处', 'https://www.jwc.sjtu.edu.cn/', '可查看面向学生的教学通知。'),
    ]),
    '北京大学': ('pku.edu.cn', ('北大',), [
        ('网络服务', 'https://its.pku.edu.cn/about_10.jsp', '包括教学网、校内门户等常用服务的链接。'),
    ]),
    '清华大学': ('tsinghua.edu.cn', (), []),
}
_DIRECTORY = 'https://laosheng.top/fuwu/yuanxiao'
_LIMIT = threading.BoundedSemaphore(10)
_DOMAIN = re.compile(r'(?:[a-z0-9][a-z0-9-]*\.)+edu\.cn')
_REVIEW = ('复习', '题库', '样题', '练习题', '往年试卷', '模拟题', '复习提纲', '复习资料')
_NEW_YEAR = ('元旦晚会','元旦联欢晚会','元旦联欢会','新年联欢晚会','新年晚会','新年联欢会','迎新年晚会','跨年晚会')
_EVENTS = _NEW_YEAR + ('迎新晚会','毕业晚会','联欢会','晚会','音乐会','校庆','演唱会','运动会')
_TERMS = _REVIEW + tuple('补考 缓考 期末 考试安排 考试时间 重修 考场 学分认定 竞赛认定 成果认定 竞赛 挑战杯 创新创业 大创 数学建模 报名 推免 保研 奖学金 国奖 助学金 综测 综合测评 综合素质 校园网 网络资费 宿舍 住宿 转专业 选课 教务系统 成绩 课表 校历 寒假 暑假 教材 教学大纲 专升本 四六级 英语四级 英语六级 实习 交换生 图书馆 报到 学费 缴费'.split())


_TERMS += _EVENTS


def is_event(query):
    return any(word in query for word in _EVENTS)


def _event_applies(query, title, name):
    """A past report or a department event cannot prove a university-wide programme."""
    years=re.findall(r'20\d{2}',query)
    if years and years[-1] not in title:
        return False
    if any(word in query for word in _NEW_YEAR) and not any(word in title for word in _NEW_YEAR):
        return False
    if '音乐会' not in query and '音乐会' in title and '晚会' not in title:
        return False
    department=re.search(r'[一-龥]{1,15}(?:学院|学部|校区)',query.replace(name,''))
    if department:
        return department[0] in title
    return not re.search(r'学院|学部|校区|外国留学生|专场|系新年|系元旦',title.replace(name,''))


def _compact(text):
    return re.sub(r'[\s()（）]', '', str(text or ''))


def school_info(text):
    """只识别明确的校名。两所学校同时出现时，留给上层请用户确认。"""
    text = _compact(text)
    matches = []
    for name, (domain, aliases, _) in _SCHOOLS.items():
        for alias in (name, *aliases):
            if len(alias) < 3 and text != alias:
                continue
            if not re.search(re.escape(alias) + r'(?!附属|附中|珞珈学院|医学部附属)', text):
                continue
            matches.append(dict(name=name, aliases=list(aliases), domain=domain, home='https://www.' + domain + '/'))
            break
    return matches[0] if len(matches) == 1 else {}


class _Html(HTMLParser):
    _breaks = {'p', 'br', 'li', 'td', 'tr', 'div', 'article', 'section', 'h1', 'h2', 'h3', 'h4'}
    _ignore = {'script', 'style', 'noscript', 'header', 'footer', 'nav', 'template', 'aside'}

    def __init__(self):
        super().__init__()
        self.links = []
        self.title = ''
        self.in_title = False
        self.link = None
        self.ignored = 0
        self.body = []

    def handle_starttag(self, tag, attrs):
        if tag in self._ignore:
            self.ignored += 1
        if tag in self._breaks:
            self.body.append('\n')
        if tag == 'title':
            self.in_title = True
        elif tag == 'a':
            a = dict(attrs)
            self.link = [a.get('href') or '', a.get('title') or '', '']

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.link is not None:
            self.link[2] += data
        elif not self.ignored and not self.in_title:
            self.body.append(data)

    def handle_endtag(self, tag):
        if tag in self._ignore:
            self.ignored = max(self.ignored - 1, 0)
        if tag in self._breaks:
            self.body.append('\n')
        if tag == 'title':
            self.in_title = False
        elif tag == 'a' and self.link is not None:
            href, tip, text = self.link
            title = ' '.join((text.strip() or tip).split())[:140]
            if ('...' in title or '…' in title) and tip:
                title = ' '.join(tip.split())[:140]
            if href and title:
                self.links.append((href, title))
            self.link = None


def _url(url, domain):
    """仅允许同校 HTTPS 链接，排除凭证、跳转参数、非标准端口和可执行协议。"""
    try:
        p = urlsplit(url)
        host = p.hostname or ''
        if (not _DOMAIN.fullmatch(domain) or not _DOMAIN.fullmatch(host) or
                not (host == domain or host.endswith('.' + domain)) or
                p.netloc.lower() != host or p.scheme != 'https' or
                re.search(r'[\x00-\x20\\]', url) or len(url) > 720 or
                re.search(r'(?i)(?:^|&)(?:token|auth|session|redirect|url|return|next|target|goto)', p.query)):
            return ''
        return urlunsplit(('https', host, p.path or '/', p.query, ''))
    except ValueError:
        return ''


class _PublicHTTPS(http.client.HTTPSConnection):
    """连接所检查的公网 IP，TLS 校验仍使用原始主机名。"""
    def connect(self):
        end = time.monotonic() + self.timeout
        addresses = socket.getaddrinfo(self.host, 443, type=socket.SOCK_STREAM)
        # 有些校园网主站同时发布 AAAA 和 A 记录，外网 IPv6 不一定可达。
        addresses.sort(key=lambda a: a[0] != socket.AF_INET)
        for family, kind, proto, _, address in addresses:
            ip = ipaddress.ip_address(address[0])
            if (not ip.is_global or ip.is_multicast or ip.is_reserved or
                    (ip.version == 6 and ip not in ipaddress.ip_network('2000::/3')) or
                    getattr(ip, 'teredo', None) or
                    getattr(ip, 'ipv4_mapped', None) or getattr(ip, 'sixtofour', None)):
                continue
            if time.monotonic() >= end:
                break
            raw = socket.socket(family, kind, proto)
            try:
                raw.settimeout(max(.1, end - time.monotonic()))
                raw.connect(address)
                self.sock = self._context.wrap_socket(raw, server_hostname=self.host)
                return
            except OSError:
                raw.close()
        raise OSError('无法连接公开站点')


def _article(url, domain):
    """只读取公开的校内静态文章，拒绝查询参数、任意端口与站外重定向。"""
    if not _url(url, domain):
        return False
    p = urlsplit(url)
    return (not p.query and bool(re.fullmatch(r'/[a-zA-Z0-9_/-]+\.s?html?', p.path))
            and not re.search(r'(?i)login|logout|delete|reset|register|redirect', p.path))


def _read(url, domain, end, article=False, until=b''):
    for _ in range(3):
        if article and not _article(url, domain):
            return None
        if url != _DIRECTORY and not _url(url, domain):
            return None
        remain = end - time.monotonic()
        if remain <= 0:
            return None
        p = urlsplit(url)
        conn = _PublicHTTPS(p.hostname, timeout=min(4.2, remain), context=ssl.create_default_context())
        try:
            conn.request('GET', p.path + ('?' + p.query if p.query else ''),
                         headers={'Accept': 'text/html', 'User-Agent': 'Youju/2.1 campus-links'})
            r = conn.getresponse()
            if r.status in (301, 302, 303, 307, 308) and url != _DIRECTORY:
                url = urljoin(url, r.getheader('Location', ''))
                continue
            if r.status != 200 or 'html' not in r.getheader('Content-Type', '').lower():
                return None
            data = bytearray()
            while len(data) < 600000 and time.monotonic() < end:
                block = r.read1(16384)
                if not block:
                    break
                data.extend(block)
                if until and until in data and b'</a>' in data[data.find(until):]:
                    break
            doc = _Html()
            charset = 'gb18030' if re.search(rb'(?i)charset=["\x27]?gb', data[:2000]) else 'utf-8'
            doc.feed(data.decode(charset, 'replace'))
            return url, doc
        finally:
            conn.close()
    return None


@lru_cache(maxsize=128)
def _directory(day, school):
    """公共网址索引仅用来发现候选域名。必须再次核实校方网页标题。"""
    # 冷启动时找到完全匹配的链接即可停止下载，校名仅用于本地判断。
    page = _read(_DIRECTORY, '', time.monotonic() + 4.5, until=('>' + school + '</').encode())
    if not page:
        raise OSError()
    domains = set()
    for href, label in page[1].links:
        if label != school:
            continue
        m = re.fullmatch(r'https?://(?:www\.)?([a-z0-9-]+\.edu\.cn)/?', href, re.I)
        if m:
            domains.add(m.group(1).lower())
    if not domains:
        raise OSError()
    return domains


def _discover(school, end):
    if not re.fullmatch(r'[\u4e00-\u9fff]{2,23}(?:大学|学院|高等专科学校)', school):
        return None
    domains = _directory(int(time.time() // 86400), school)
    if len(domains) != 1:
        return None
    domain = next(iter(domains))
    page = _read('https://www.' + domain + '/', domain, end)
    if not page or not re.match(re.escape(school) + r'(?:$|[|_—-]|首页|官网|官方网站|中文)', _compact(page[1].title)):
        return None
    return dict(name=school, aliases=[], domain=domain, home=page[0]), page


def _run(jobs, end):
    """等待上限包含系统解析 DNS 和 TLS 握手，避免任一学校拖住问答。"""
    done = queue.Queue()
    def work(job):
        try:
            result = job()
        except (OSError, UnicodeError, ValueError, http.client.HTTPException, AssertionError):
            result = None
        finally:
            _LIMIT.release()
        done.put(result)
    count = 0
    for job in jobs:
        if _LIMIT.acquire(blocking=False):
            threading.Thread(target=work, args=(job,), daemon=True).start()
            count += 1
    for _ in range(count):
        try:
            value = done.get(timeout=max(0, end - time.monotonic()))
        except queue.Empty:
            break
        if value:
            yield value


_SENSITIVE = re.compile(
    r'(?i)名单|同学录|姓\s*名|身份证|学号|手机号|电话|联系人|联系方式|联系地址|咨询方式|'
    r'邮箱|电邮|信箱|QQ|微信|二维码|@|https?://|[0-9０-９]{6,}|(?<!\d)(?!20\d\d[-—\s]+20\d\d)\d{3,}[-—\s]+\d{3,}|'
    r'老师|教授|辅导员|负责人|经办人|申请人|编辑|审核人|作者|撰稿|记者|通讯员|主任|书记|校长|'
    r'录取结果|公示结果|拟推荐|获奖者|违纪|处分|家长|遗失|寻物|寻人|个案|[\u4e00-\u9fff]{2,3}同学'
)
_PROCEDURE = re.compile(
    r'时间|期间|截止|安排|申请|提交|报名|登录|登陆|办理|要求|条件|应当|须|需要|不得|'
    r'请各|请于|下载|上传|发放|查询|范围|对象|方式|流程|材料|选课|发布|开放|举办|举行|开演|入场'
)


def _excerpt(row, domain, terms, end):
    page = _read(row['url'], domain, end, article=True)
    if not page:
        return None
    actual, doc = page
    if not _article(actual, domain) or _SENSITIVE.search(doc.title):
        return None
    fragments = []
    for block in ''.join(doc.body).splitlines():
        block = ' '.join(block.split())
        if not block or _SENSITIVE.search(block):
            continue
        for line in re.split(r'(?<=[。！？])', block):
            if (not 12 <= len(line) <= 200 or line in row['title']
                    or not _PROCEDURE.search(line) or not any(t in line for t in terms)):
                continue
            if line not in fragments and sum(map(len, fragments)) + len(line) <= 260:
                fragments.append(line)
        if len(fragments) >= 2:
            break
    if fragments:
        return row['url'], ' … '.join(fragments[:2])
    return None


def _topics(query):
    # “报名/选课” describes an action, not a reason to include unrelated notices.
    terms = [t for t in _TERMS if t in query]
    if any(t in query for t in _NEW_YEAR):
        return list(_NEW_YEAR),list(_NEW_YEAR)
    if is_event(query):
        exact=max((t for t in _EVENTS if t in query),key=len)
        return [exact],[exact]
    if set(terms).intersection(_REVIEW):
        return list(_REVIEW), list(_REVIEW)
    specific = [t for t in terms if t not in ('报名','缴费','选课','成绩','学费','期末','考试时间','考试安排','考场','竞赛')]
    groups = [('推免','保研','推荐免试'),('奖学金','国奖'),('综测','综合测评','综合素质'),
              ('校园网','网络资费'),('四六级','四、六级','英语四级','英语六级','CET'),
              ('转专业','专业分流'),('重修','重学'),('宿舍','住宿'),('大创','大学生创新创业训练')]
    aliases = [word for group in groups if any(k in query for k in group) for word in group]
    specific += aliases
    # Fall back to concrete keyword phrases for unfamiliar topics on public sites.
    if not specific:
        generic = {'发布','怎么','在哪','通知','学生','报名通知','学校','学期','最新','校内','公开','秋季','春季','查询','入口','安排','校网','学年','报名时间'}
        for t in re.findall(r'[一-龥]{2,12}',query):
            t=re.sub(r'(?:时间|申请|报名|流程|通知|办法|安排|在哪里|怎么查|多少钱)$','',t)
            if (len(t)>=2 and not t.endswith(('大学','学院','学年','学期'))
                    and t not in generic and not any(k in t for k in terms)):
                specific.append(t)
    return list(dict.fromkeys(terms+specific)), list(dict.fromkeys(specific))


def lookup(school: str, query: str) -> dict:
    end = time.monotonic() + 5.8
    query = str(query or '')[:500]
    event = is_event(query)
    info = school_info(school)
    pages = []
    if not info:
        found = next(_run([lambda: _discover(_compact(school), end)], end), None)
        if not found:
            return dict(sources=[], status='我还没核实学校官网。请确认完整校名，或贴一段学校通知。')
        info, page = found
        pages.append(page)
    name, domain, home = info['name'], info['domain'], info['home']
    entries = []
    if domain != 'gxzjy.edu.cn':
        entries.append(dict(title=name + '官网', url=home, snippet='学校公开主页，可查看最新通知。', kind='entry', read=False))
    paths = _SCHOOLS.get(name, (None, (), []))[2]
    if event:
        paths = [
            ('新闻网','https://news.pku.edu.cn/','核对主办单位与活动届次，往届报道仅供参考。'),
            ('百周年纪念讲堂 · 活动购票','https://hall.pku.edu.cn/hdgp/index.htm','查看讲堂公开演出日程，音乐会与校级联欢晚会可能是不同场次。')
        ] if name=='北京大学' else []
    for label, url, hint in paths:
        entries.append(dict(title=name + ' · ' + label, url=url, snippet=hint, kind='entry', read=False))
    if not pages:
        urls = [home] + [e['url'] for e in entries if e['url'] != home and '办事大厅' not in e['title']]
        first = end - 2.4
        pages = list(_run([lambda u=u: _read(u, domain, first) for u in urls[:3]], first))

    # 先按主题匹配校网链接，再尝试获取正文。标题本身不能作为办理条件的依据。
    terms, important = _topics(query)
    hits = {}
    for base, doc in pages:
        for href, title in doc.links:
            if (not 5 <= len(title) <= 140 or _SENSITIVE.search(title)
                    or re.search('采购|招标|成交|磋商|招聘|招租', title)):
                continue
            if important and not any(t in title for t in important):
                continue
            if event and not _event_applies(query,title,name):
                continue
            wanted=re.search(r'(20[0-9]{2})[年\s—–-]+(20[0-9]{2})',query)
            given=re.search(r'(20[0-9]{2})[年\s—–-]+(20[0-9]{2})',title)
            if wanted and given and wanted.groups()!=given.groups():
                continue
            if any(x in query and y not in query and y in title and x not in title
                   for x,y in [('春季','秋季'),('秋季','春季')]):
                continue
            score = sum(len(t) for t in terms if t in title)
            if not score:
                continue
            try:
                url = _url(urljoin(base, href), domain)
            except ValueError:
                continue
            if url and url != base and not any(url == e['url'] for e in entries):
                hits[url] = (score, title)
    results = [dict(title=title, url=url, kind='result', read=False, snippet='校网公开链接，仅标题匹配，还未核对正文。')
               for url, (_, title) in sorted(hits.items(), key=lambda x: (-x[1][0], x[0]))[:4]]
    targets = [r for r in results if _article(r['url'], domain)][:3]
    snippets = dict(_run([lambda item=r: _excerpt(item, domain, terms, end) for r in targets], end))
    for row in results:
        if row['url'] in snippets:
            row.update(snippet=snippets[row['url']], read=True)
    results.sort(key=lambda row: not row['read'])
    if snippets:
        status = f'我在校网找到了 {len(results)} 条相关链接，其中 {len(snippets)} 条有可核对的正文摘录。'
    elif results:
        status = f'我在校网找到了 {len(results)} 条标题相关的链接，还没核对正文。'
    elif pages and event:
        status = '在这次能打开的校网页面里，还没找到能确认这场活动的通知。请留意主办单位与活动年份。'
    elif pages:
        status = '这次打开的校网页面里没找到匹配的公开链接。'
        if any(t in query for t in _REVIEW):
            status += '课程群和登录后的内容查不到。'
    else:
        status = '暂时连不上学校的公开页面。下面是之前核对过的入口。'
    return dict(sources=results + entries, status=status)
