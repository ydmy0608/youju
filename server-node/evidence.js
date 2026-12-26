const dns = require('node:dns').promises;
const net = require('node:net');

const _PRIVATE = /(?:手机号?|身份证|学号|姓名|住址|银行卡|密码|密钥|口令|凭证|验证码|已隐藏|联系方式|微信号?|电话|邮箱|我叫|我的名字|[\w.-]+@|(?:sk|sf|ak|ghp|api)[_-][\w-]{6,}|api[ _-]?key|bearer\s|authorization|[a-z0-9_-]{28,}|\d{6,}|(?:\d[ .()_+-]*){11,}|\b(?:\d{1,3}\.){3}\d{1,3}\b)/i;
const _DOMAIN = /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
const _EDU_DOMAIN = /^(?:[a-z0-9][a-z0-9-]*\.)+edu\.cn$/;
const _UNSAFE = /(?:^|[?&;/])(?:key|code|auth|session|cookie|token|signature|access_token|redirect|return|target|url|goto|next|delete|login|logout|reset|register)(?:[=./?&]|$)|[\x00-\x1f\x7f\\]|https?:\/\/|(?:^|\/)\.\.(?:\/|$)/i;
const _BOT = /安全验证|人机验证|验证码|访问受限|访问过于频繁|页面不存在|请先登录|captcha|security check|access denied|just a moment|enable javascript|验证您是人类/i;
const _SENSITIVE = /名单|同学录|姓\s*名|身份证|学号|手机号|电话|联系人|联系方式|联系地址|咨询方式|邮箱|电邮|信箱|QQ|微信|二维码|@|https?:\/\/|[0-9０-９]{6,}|老师|教授|辅导员|负责人|经办人|申请人|编辑|审核人|作者|撰稿|记者|通讯员|主任|书记|校长|录取结果|公示结果|拟推荐|获奖者|违纪|处分|家长|遗失|寻物|寻人|个案|[\u4e00-\u9fa5]{2,3}同学/i;
const _PROCEDURE = /时间|期间|截止|安排|申请|提交|报名|登录|登陆|办理|要求|条件|应当|须|需要|不得|请各|请于|下载|上传|发放|查询|范围|对象|方式|流程|材料|选课|发布|开放|举办|举行|开演|入场/;

const _REVIEW = ['复习', '题库', '样题', '练习题', '往年试卷', '模拟题', '复习提纲', '复习资料'];
const _NEW_YEAR = ['元旦晚会', '元旦联欢晚会', '元旦联欢会', '新年联欢晚会', '新年晚会', '新年联欢会', '迎新年晚会', '跨年晚会'];
const _EVENTS = [..._NEW_YEAR, '迎新晚会', '毕业晚会', '联欢会', '晚会', '音乐会', '校庆', '演唱会', '运动会'];
const _TERMS = [..._REVIEW, ...('补考 缓考 期末 考试安排 考试时间 重修 考场 学分认定 竞赛认定 成果认定 竞赛 挑战杯 创新创业 大创 数学建模 报名 推免 保研 奖学金 国奖 助学金 综测 综合测评 综合素质 校园网 网络资费 宿舍 住宿 转专业 选课 教务系统 成绩 课表 校历 寒假 暑假 教材 教学大纲 专升本 四六级 英语四级 英语六级 实习 交换生 图书馆 报到 学费 缴费').split(/\s+/), ..._EVENTS];

const _BOOKS = [
  [/导数|求导|微分|微积分|梯度|链式法则|偏导|极限/i, 'https://zh.d2l.ai/chapter_preliminaries/calculus.html'],
  [/向量|线性代数|范数|点积|矩阵|转置/i, 'https://zh.d2l.ai/chapter_preliminaries/linear-algebra.html'],
  [/概率|条件概率|贝叶斯|独立性|分布|期望/i, 'https://zh.d2l.ai/chapter_preliminaries/probability.html'],
  [/矩阵|行列式|线性代数/i, 'https://oi-wiki.org/math/linear-algebra/matrix/'],
  [/快速排序|快排/i, 'https://oi-wiki.org/basic/quick-sort/'],
  [/二分查找|二分搜索/i, 'https://oi-wiki.org/basic/binary/'],
  [/动态规划|背包问题/i, 'https://oi-wiki.org/dp/'],
  [/栈|队列/i, 'https://oi-wiki.org/ds/stack/'],
  [/树状数组/i, 'https://oi-wiki.org/ds/fenwick/']
];
const _CAMPUS = [['pku.edu.cn', /校园网|网络资费|上网费/, 'https://its.pku.edu.cn/about_1.jsp']];

const SCHOOLS = {
  '广西物流职业技术学院': ['gxlvtc.edu.cn', [], [
    ['教务处', 'https://www.gxlvtc.edu.cn/lmbf/jgsz/jwc__sgbgs_dds_.htm', '学校官网「教务管理」指向这里，可了解考务、选课等职责。'],
    ['办事大厅', 'https://ehall.gxlvtc.edu.cn/index.html', '官网列出的校内服务入口，可能需要登录。']
  ]],
  '广西职业技术大学': ['gxzjy.edu.cn', ['广西职业技术学院'], [
    ['学校介绍和网址', 'https://zsw.gxzjy.edu.cn/index.php?act=view&article_id=2wxaG5PVjBle&module=article&param=29&sys=home', '学校公布的 2026 年招生章程介绍了新旧校名和学校网址。']
  ]],
  '武汉大学': ['whu.edu.cn', ['武大'], [
    ['学生服务导航', 'https://www.whu.edu.cn/yhtd/xs.htm', '学校汇总的学生常用入口，可从这里进入本科生院。'],
    ['本科生院', 'https://uc.whu.edu.cn/', '学校学生服务导航列出的本科生院入口。']
  ]],
  '东北大学秦皇岛分校': ['neuq.edu.cn', ['东北大学秦皇岛校区', '东秦'], [
    ['教务处', 'https://jwc.neuq.edu.cn/', '秦皇岛分校的本科教学通知和教务服务。'],
    ['教学服务指南', 'https://yx.neuq.edu.cn/xxgl/jxfw.htm', '迎新网介绍如何从一网通办进入教务系统。']
  ]],
  '上海交通大学': ['sjtu.edu.cn', ['上海交大'], [
    ['教务处', 'https://www.jwc.sjtu.edu.cn/', '可查看面向学生的教学通知。']
  ]],
  '北京大学': ['pku.edu.cn', ['北大'], [
    ['网络服务', 'https://its.pku.edu.cn/about_10.jsp', '包括教学网、校内门户等常用服务的链接。']
  ]],
  '清华大学': ['tsinghua.edu.cn', [], []]
};

function isEvent(q) { return _EVENTS.some(w => String(q || '').includes(w)); }
function compactText(s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); }

function decodeEntities(s) {
  const map = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', ldquo: '“', rdquo: '”', mdash: '—', ndash: '–', hellip: '…' };
  return String(s || '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, g) => {
    if (g[0] === '#') {
      const hex = g[1] && g[1].toLowerCase() === 'x';
      const n = parseInt(g.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' ';
    }
    return map[g.toLowerCase()] ?? ' ';
  });
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<[^>]{1,500}>/g, ''));
}

function plain(value, limit = 200) {
  const s = stripTags(String(value || '').slice(0, limit * 4)).split(/\s+/).join(' ').slice(0, limit);
  if (!s || _PRIVATE.test(s) || _BOT.test(s) || /[<>]/.test(s)) return '';
  return s;
}

function publicUrl(value) {
  if (typeof value !== 'string' || value.length > 1800 || /[\s\\\x00-\x1f\x7f]/.test(value)) return '';
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase();
    if (u.protocol !== 'https:' || u.port || u.username || u.password) return '';
    if (!_DOMAIN.test(host) || /\.(local|internal|invalid|test|localhost|onion|arpa)$/.test(host)) return '';
    if (u.pathname.startsWith('//')) return '';
    try {
      const dec = decodeURIComponent(decodeURIComponent(u.pathname + '?' + u.search));
      if (_UNSAFE.test(dec)) return '';
    } catch { if (_UNSAFE.test(u.pathname + u.search)) return ''; }
    u.hash = '';
    return u.toString();
  } catch { return ''; }
}

function schoolUrl(raw, domain) {
  if (!_EDU_DOMAIN.test(domain)) return '';
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase();
    if (u.protocol !== 'https:' || u.port || u.username || u.password) return '';
    if (!_EDU_DOMAIN.test(host) || (host !== domain && !host.endsWith('.' + domain))) return '';
    if (u.href.length > 720) return '';
    if (/(?:^|&)(?:token|auth|session|redirect|url|return|next|target|goto)/i.test(u.search.slice(1))) return '';
    u.hash = '';
    return u.toString();
  } catch { return ''; }
}

function isPublicIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    return true;
  }
  if (net.isIPv6(ip)) {
    const l = ip.toLowerCase();
    return !(l === '::' || l === '::1' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe8') || l.startsWith('fe9') || l.startsWith('fea') || l.startsWith('feb') || l.startsWith('::ffff:'));
  }
  return false;
}

async function download(rawUrl, timeoutMs = 6000, domain = '', rss = false) {
  let current = publicUrl(rawUrl);
  if (!current) return '';
  const end = Date.now() + timeoutMs;
  for (let hop = 0; hop < 3; hop++) {
    const remain = end - Date.now();
    if (remain <= 50) return '';
    try {
      const u = new URL(current);
      const host = u.hostname;
      if (domain && host !== domain && !host.endsWith('.' + domain)) return '';
      const addrs = await dns.lookup(host, { all: true });
      if (!addrs.length || !addrs.every(a => isPublicIp(a.address))) return '';
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), Math.max(100, remain));
      try {
        const resp = await fetch(current, {
          method: 'GET',
          redirect: 'manual',
          signal: ctrl.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
            'Accept': rss ? 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.5' : 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5',
            'Accept-Language': 'zh-CN,zh;q=0.9'
          }
        });
        if ([301, 302, 303, 307, 308].includes(resp.status)) {
          const loc = resp.headers.get('location');
          if (!loc || /[\x00-\x1f\\]/.test(loc)) return '';
          current = publicUrl(new URL(loc, current).toString());
          if (!current) return '';
          continue;
        }
        const mime = (resp.headers.get('content-type') || '').toLowerCase();
        const okMime = rss ? /xml|rss/.test(mime) : /html|text\/plain|xml/.test(mime);
        if (resp.status !== 200 || !okMime || !resp.body) return '';
        const reader = resp.body.getReader();
        const chunks = [];
        let total = 0;
        while (total < 900000) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          total += value.byteLength;
          if (Date.now() > end + 800) break;
        }
        const buf = Buffer.concat(chunks.map(c => Buffer.from(c)));
        const headStr = buf.subarray(0, 2000).toString('latin1');
        const isGb = /gb/i.test(mime) || /charset=["']?gb/i.test(headStr);
        return new TextDecoder(isGb ? 'gb18030' : 'utf-8').decode(buf);
      } finally {
        clearTimeout(timer);
      }
    } catch { return ''; }
  }
  return '';
}

function onSite(url, domain) {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return !!domain && (h === domain || h.endsWith('.' + domain));
  } catch { return false; }
}

function schoolInfo(text) {
  const t = String(text || '').replace(/[\s()（）]/g, '');
  const matches = [];
  for (const [name, [domain, aliases]] of Object.entries(SCHOOLS)) {
    for (const alias of [name, ...aliases]) {
      if (alias.length < 3 && t !== alias) continue;
      const esc = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(esc + '(?!附属|附中|珞珈学院|医学部附属)').test(t)) {
        matches.push({ name, aliases: [...aliases], domain, home: 'https://www.' + domain + '/' });
        break;
      }
    }
  }
  return matches.length === 1 ? matches[0] : {};
}

function campusInfo(q) {
  const info = schoolInfo(q);
  if (info && info.name) return info;
  const clean = String(q || '').replace(/^(?:帮我查一下|请问|我在|我想查|请查|我是|学校是)/, '');
  const names = clean.match(/[\u4e00-\u9fa5]{2,20}?(?:大学|学院)(?!生)/g) || [];
  return names.length === 1 ? { name: names[0] } : {};
}

function validateKeywords(value) {
  if (typeof value !== 'string' || value.length > 160) throw new Error('bad_keywords');
  const q = value.normalize('NFKC').trim();
  if (q.length < 2 || q.length > 160 || _PRIVATE.test(q) || !/[\u4e00-\u9fa5a-zA-Z]/.test(q)) throw new Error('bad_keywords');
  if (/(?::\/\/|www\.|(?:[a-z0-9-]+\.)+(?:cn|com|org|edu|net|io|gov|xyz|me)(?![a-z]))/i.test(q)) throw new Error('bad_keywords');
  return value.trim().split(/\s+/).join(' ');
}

function parseBingRss(xml) {
  if (!xml || /<!DOCTYPE|<!ENTITY/i.test(xml)) return [];
  const out = [];
  const re = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = re.exec(xml)) && out.length < 10) {
    const blk = m[1];
    const pick = tag => {
      const r = new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)<\\/' + tag + '>', 'i').exec(blk);
      if (!r) return '';
      return r[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
    };
    const url = pick('link');
    if (url) out.push({ url: decodeEntities(url), title: decodeEntities(pick('title')), snippet: decodeEntities(pick('description')) });
  }
  return out;
}

function parseBingHtml(html) {
  const out = [];
  const re = /<li[^>]*class="[^"]*b_algo[^"]*"[^>]*>([\s\S]*?)<\/li>/gi;
  let m;
  while ((m = re.exec(html)) && out.length < 10) {
    const blk = m[1];
    const am = /<h2[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i.exec(blk);
    if (!am) continue;
    const pm = /<p[^>]*>([\s\S]*?)<\/p>/i.exec(blk);
    out.push({ url: decodeEntities(am[1]), title: stripTags(am[2]), snippet: pm ? stripTags(pm[1]) : '' });
  }
  return out;
}

function parseSoHtml(html) {
  const out = [];
  const re = /<h3[^>]*class="[^"]*res-title[^"]*"[^>]*>([\s\S]*?)<\/h3>/gi;
  let m;
  while ((m = re.exec(html)) && out.length < 10) {
    const h3 = m[1];
    const am = /<a\b([^>]*)>([\s\S]*?)<\/a>/i.exec(h3);
    if (!am) continue;
    const dm = /data-mdurl\s*=\s*["']([^"']+)["']/i.exec(am[1]);
    if (!dm) continue;
    out.push({ url: decodeEntities(dm[1]), title: stripTags(am[2]), snippet: '' });
  }
  return out;
}

async function bingSearch(query, timeoutMs) {
  const base = 'https://cn.bing.com/search?q=' + encodeURIComponent(query);
  const xml = await download(base + '&format=rss', timeoutMs, 'bing.com', true);
  if (xml) {
    const items = parseBingRss(xml);
    if (items.length) return items;
  }
  const html = await download(base, timeoutMs, 'bing.com', false);
  return html ? parseBingHtml(html) : [];
}

async function soSearch(query, timeoutMs) {
  const html = await download('https://www.so.com/s?q=' + encodeURIComponent(query), timeoutMs, 'so.com', false);
  return html ? parseSoHtml(html) : [];
}

function makeRows(items, channel) {
  const rows = [], seen = new Set();
  for (const it of Array.isArray(items) ? items : []) {
    const url = publicUrl(it && it.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const title = plain(it.title, 160) || new URL(url).hostname;
    const snippet = plain(it.snippet || '', 220);
    rows.push({ title, url, channel, date: '', kind: 'result', read: false, snippet, reason: snippet ? '仅有搜索摘要，未核对正文' : '仅有链接，未核对正文' });
    if (rows.length === 20) break;
  }
  return rows;
}

function termsFor(q) {
  const tokens = String(q || '').toLowerCase().match(/[\u4e00-\u9fa5]{2,}|[a-z0-9]{2,}/g) || [];
  const ignore = new Set(['什么', '如何', '怎么', '为什么', '定义', '解释', '原理', '区别', '材料', '需要', '哪些', '可以', '举例', '计算', '中的', '公式', '检索', '内容', '大学', '高等数学', '高数', '例题', '证明', '请问', 'the', 'and']);
  const words = [];
  for (const t of tokens) {
    if (ignore.has(t)) continue;
    words.push(t);
    if (t.length > 2 && t.charCodeAt(0) >= 0x4e00) {
      for (let i = 0; i < t.length - 1; i++) {
        const sub = t.slice(i, i + 2);
        if (!ignore.has(sub)) words.push(sub);
      }
    }
  }
  if (q.includes('求导')) words.push('导数');
  return Array.from(new Set(words.length ? words : tokens)).slice(0, 50);
}

function topicQuery(q) {
  const info = campusInfo(q);
  let s = String(q || '');
  if (info && info.name) {
    for (const name of [info.name, ...(info.aliases || [])]) s = s.split(name).join(' ');
  }
  s = s.replace(/20\d\d年?/g, ' ').replace(/\s+/g, ' ').trim();
  return s || (info.name || '');
}

function topicTerms(query) {
  const main = topicQuery(query);
  let required = _TERMS.filter(t => main.includes(t) && !['报名', '缴费', '成绩', '期末', '竞赛'].includes(t));
  for (const phrase of ['国家奖学金', '国家励志奖学金', '国家助学金']) {
    if (main.includes(phrase)) { required = [phrase]; break; }
  }
  if (required.includes('校园网')) required.push('网络资费', '上网费');
  return [Array.from(new Set([...termsFor(main), ...required])), Array.from(new Set(required))];
}

function excerpt(body, terms, required = []) {
  let best = '', highest = 0;
  for (const rawLine of String(body || '').split('\n')) {
    const block = rawLine.split(/\s+/).join(' ');
    if (block.length < 16) continue;
    for (let start = 0; start < block.length; start += 360) {
      const line = block.slice(start, start + 520);
      const low = line.toLowerCase();
      const matches = terms.filter(t => low.includes(t));
      if (!matches.length || (required.length && !required.some(t => low.includes(t)))) continue;
      const priPool = required.filter(t => low.includes(t));
      const primary = (priPool.length ? priPool : matches).sort((a, b) => b.length - a.length)[0];
      const offset = Math.max(0, Math.min(low.indexOf(primary) - 74, line.length - 220));
      const sample = line.slice(offset, offset + 220).trim();
      if (sample.length < 16 || _PRIVATE.test(sample) || _BOT.test(sample)) continue;
      if (/[<>]|https?:\/\/|\uFFFD/.test(sample)) continue;
      if ((sample.match(/[\u4e00-\u9fa5a-zA-Z]/g) || []).length < 9) continue;
      const score = matches.filter(t => sample.toLowerCase().includes(t)).reduce((acc, t) => acc + t.length * t.length, 0) + Math.min(sample.length, 90) / 90;
      if (score > highest) { best = sample; highest = score; }
    }
  }
  return best;
}

function htmlToDoc(html) {
  const tm = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const title = tm ? stripTags(tm[1]).replace(/\s+/g, ' ').trim() : '';
  let body = html.replace(/<!--[\s\S]*?-->/g, ' ');
  body = body.replace(/<(script|style|noscript|header|footer|nav|template|aside|svg|form|button|h1|h2|h3|h4|h5|h6)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  body = body.replace(/<\/?(p|br|li|td|tr|div|article|section)\b[^>]*>/gi, '\n');
  body = body.replace(/<[^>]+>/g, '');
  body = decodeEntities(body);
  return { title, body };
}

function htmlLinks(html, baseUrl) {
  const out = [];
  const clean = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(clean))) {
    const hm = /href\s*=\s*["']([^"']+)["']/i.exec(m[1]);
    if (!hm) continue;
    try {
      const u = new URL(decodeEntities(hm[1]), baseUrl);
      out.push([u.toString(), stripTags(m[2]).replace(/\s+/g, ' ').trim()]);
    } catch {}
  }
  return out;
}

function passageOk(url, title, body, terms, required, info) {
  if (info && info.name && !onSite(url, info.domain) && !title.includes(info.name) && !body.includes(info.name)) return '';
  return excerpt(body, terms, required);
}

async function readArticle(url, terms, timeoutMs, domain = '', required = [], info = {}) {
  let dom = domain;
  if (!dom && info && onSite(url, info.domain)) dom = info.domain;
  const raw = await download(url, timeoutMs, dom, false);
  if (!raw) return null;
  const doc = htmlToDoc(raw);
  if (_BOT.test(doc.title)) return null;
  const sample = passageOk(url, doc.title, doc.body, terms, required, info);
  const title = plain(doc.title, 140);
  if (sample && sample !== title.replace(/\s+/g, ' ')) return { url, title, sample };
  return null;
}

function eventApplies(query, title, name) {
  const years = query.match(/20\d{2}/g) || [];
  if (years.length && !title.includes(years[years.length - 1])) return false;
  if (_NEW_YEAR.some(w => query.includes(w)) && !_NEW_YEAR.some(w => title.includes(w))) return false;
  if (!query.includes('音乐会') && title.includes('音乐会') && !title.includes('晚会')) return false;
  const dept = (query.split(name).join('')).match(/[\u4e00-\u9fa5]{1,15}(?:学院|学部|校区)/);
  if (dept) return title.includes(dept[0]);
  return !/学院|学部|校区|外国留学生|专场|系新年|系元旦/.test(title.split(name).join(''));
}

async function fetchLimited(url, domain, timeoutMs) {
  const raw = await download(url, timeoutMs, domain, false);
  return raw || null;
}

async function discoverSchool(school, timeoutMs) {
  if (!/^[\u4e00-\u9fa5]{2,23}(?:大学|学院|高等专科学校)$/.test(school)) return null;
  const html = await fetchLimited('https://laosheng.top/fuwu/yuanxiao', '', timeoutMs);
  if (!html) return null;
  const domains = new Set();
  for (const [href, label] of htmlLinks(html, 'https://laosheng.top/fuwu/yuanxiao')) {
    if (label !== school) continue;
    const m = /^https?:\/\/(?:www\.)?([a-z0-9-]+\.edu\.cn)\/?$/i.exec(href);
    if (m) domains.add(m[1].toLowerCase());
  }
  if (domains.size !== 1) return null;
  const domain = Array.from(domains)[0];
  const base = 'https://www.' + domain + '/';
  const raw = await fetchLimited(base, domain, timeoutMs);
  if (!raw) return null;
  const doc = htmlToDoc(raw);
  const comp = doc.title.replace(/[\s()（）]/g, '');
  const esc = school.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!new RegExp('^' + esc + '(?:$|[|_—-]|首页|官网|官方网站|中文)').test(comp)) return null;
  return { info: { name: school, aliases: [], domain, home: base }, page: [base, raw] };
}

function topicsOf(query) {
  const terms = _TERMS.filter(t => query.includes(t));
  const specific = [];
  for (const t of terms) if (!['复习', '报名', '时间'].includes(t) || specific.length < 2) specific.push(t);
  if (!specific.length) {
    const generic = new Set(['发布', '怎么', '在哪', '通知', '学生', '报名通知', '学校', '学期', '最新', '校内', '公开', '秋季', '春季', '查询', '入口', '安排', '校网', '学年', '报名时间']);
    for (const m of query.match(/[\u4e00-\u9fa5]{2,12}/g) || []) {
      const t = m.replace(/(?:时间|申请|报名|流程|通知|办法|安排|在哪里|怎么查|多少钱)$/, '');
      if (t.length >= 2 && !t.endsWith('大学') && !t.endsWith('学院') && !t.endsWith('学年') && !t.endsWith('学期') && !generic.has(t) && !terms.some(k => t.includes(k))) specific.push(t);
    }
  }
  const all = Array.from(new Set([...terms, ...specific]));
  return [all, Array.from(new Set(specific))];
}

async function lookupSchool(name, query) {
  const q = String(query || '').slice(0, 500);
  const event = isEvent(q);
  let info = schoolInfo(name);
  let pages = [];
  if (!info || !info.name) {
    const found = await discoverSchool(name, 4000);
    if (!found) return { sources: [], status: '我还没核实学校官网。请确认完整校名，或贴一段学校通知。' };
    info = found.info;
    pages = [found.page];
  }
  const domain = info.domain, home = info.home;
  const entries = [];
  if (domain !== 'gxzjy.edu.cn') entries.push({ title: name + '官网', url: home, snippet: '学校公开主页，可查看最新通知。', kind: 'entry', read: false });
  let paths = SCHOOLS[name] ? SCHOOLS[name][2] : [];
  if (event && name === '北京大学') {
    paths = [
      ['新闻网', 'https://news.pku.edu.cn/', '核对主办单位与活动届次，往届报道仅供参考。'],
      ['百周年纪念讲堂 · 活动购票', 'https://hall.pku.edu.cn/hdgp/index.htm', '查看讲堂公开演出日程，音乐会与校级联欢晚会可能是不同场次。']
    ];
  } else if (event && name === '清华大学') {
    paths = [
      ['清华新闻网', 'https://www.tsinghua.edu.cn/news.htm', '学校新闻网公开报道，核对活动年份与主办单位。'],
      ['新清华学堂 · 演出票务', 'https://www.xinqinghua.com/', '查看新清华学堂公开演出日程，注意与校级联欢晚会的区别。']
    ];
  }
  for (const [label, url, hint] of paths) entries.push({ title: name + ' · ' + label, url, snippet: hint, kind: 'entry', read: false });
  if (!pages.length) {
    const urls = [home, ...entries.filter(e => e.url !== home && !e.title.includes('办事大厅')).map(e => e.url)];
    const fetched = await Promise.all(urls.slice(0, 3).map(u => fetchLimited(u, domain, 2500).then(html => html ? [u, html] : null)));
    pages = fetched.filter(Boolean);
  }
  const [terms, important] = topicsOf(q);
  const hits = new Map();
  for (const [base, docHtml] of pages) {
    for (const [href, title] of htmlLinks(docHtml, base)) {
      if (title.length < 5 || title.length > 140 || _SENSITIVE.test(title) || /采购|招标|成交|磋商|招聘|招租/.test(title)) continue;
      if (important.length && !important.some(t => title.includes(t))) continue;
      if (event && !eventApplies(q, title, name)) continue;
      const wanted = q.match(/(20\d{2})[年\s—–-]+(20\d{2})/), given = title.match(/(20\d{2})[年\s—–-]+(20\d{2})/);
      if (wanted && given && (wanted[1] !== given[1] || wanted[2] !== given[2])) continue;
      let skip = false;
      for (const [x, y] of [['春季', '秋季'], ['秋季', '春季']]) {
        if (q.includes(x) && !q.includes(y) && title.includes(y) && !title.includes(x)) skip = true;
      }
      if (skip) continue;
      const score = terms.reduce((acc, t) => acc + (title.includes(t) ? t.length : 0), 0);
      if (!score) continue;
      const url = schoolUrl(href, domain);
      if (url && url !== base && !entries.some(e => e.url === url)) hits.set(url, { score, title });
    }
  }
  const top = Array.from(hits.entries()).sort((a, b) => b[1].score - a[1].score || a[0].localeCompare(b[0])).slice(0, 4);
  const results = top.map(([url, v]) => ({ title: v.title, url, kind: 'result', read: false, snippet: '校网公开链接，仅标题匹配，还未核对正文。' }));
  const targets = results.filter(r => !/\.(?:pdf|xlsx?|docx?|pptx?|zip|rar)(?:\?|$)/i.test(r.url)).slice(0, 3);
  const readRes = await Promise.all(targets.map(async r => {
    const html = await fetchLimited(r.url, domain, 3000);
    if (!html) return null;
    const doc = htmlToDoc(html);
    const s = excerpt(doc.body, terms, important.length ? important : []);
    if (s && _PROCEDURE.test(s)) return [r.url, s];
    if (s && !important.length) return [r.url, s];
    return null;
  }));
  const snips = new Map(readRes.filter(Boolean));
  for (const r of results) {
    if (snips.has(r.url)) { r.snippet = snips.get(r.url); r.read = true; }
  }
  results.sort((a, b) => Number(b.read) - Number(a.read));
  let status;
  if (snips.size) status = `我在校网找到了 ${results.length} 条相关链接，其中 ${snips.size} 条有可核对的正文摘录。`;
  else if (results.length) status = `我在校网找到了 ${results.length} 条标题相关的链接，还没核对正文。`;
  else if (pages.length && event) status = '在这次能打开的校网页面里，还没找到能确认这场活动的通知。请留意主办单位与活动年份。';
  else if (pages.length) {
    status = '这次打开的校网页面里没找到匹配的公开链接。';
    if (_REVIEW.some(t => q.includes(t))) status += '课程群和登录后的内容查不到。';
  } else status = '暂时连不上学校的公开页面。下面是之前核对过的入口。';
  return { sources: [...results, ...entries], status };
}

async function enrichRows(rows, query, budgetMs, domain = '', books = false) {
  const info = campusInfo(query);
  const [terms, required] = topicTerms(query);
  const priority = row => {
    const val = (row.title + row.snippet).toLowerCase();
    const institutional = /\.(edu\.cn|gov\.cn|edu|gov)$/.test(new URL(row.url).hostname);
    return [
      onSite(row.url, info.domain) ? 1 : 0,
      required.some(t => val.includes(t.toLowerCase())) ? 1 : 0,
      (info.name || '') && val.includes((info.name || '').toLowerCase()) ? 1 : 0,
      institutional ? 1 : 0,
      terms.reduce((acc, t) => acc + (val.includes(t) ? t.length * t.length : 0), 0)
    ];
  };
  const cmpPri = (a, b) => {
    const pa = priority(a), pb = priority(b);
    for (let i = 0; i < pa.length; i++) if (pa[i] !== pb[i]) return pb[i] - pa[i];
    return 0;
  };
  const todo = rows.filter(r => !r.read && r.kind === 'result').sort(cmpPri);
  const urls = [];
  for (const row of todo) {
    if (/\.(?:pdf|xlsx?|docx?|pptx?|zip|rar|png|jpe?g)(?:\?|$)/i.test(row.url)) row.reason = '附件链接，未读取文件';
    else if (info && info.name && !(priority(row)[0] || priority(row)[1] || priority(row)[2])) row.reason = '校名和主题匹配不足，未读取';
    else if (urls.length === 6) row.reason = '本次优先核对其他网页';
    else { row.reason = '未能提取匹配主题的公开正文'; urls.push(row.url); }
  }
  let catalog = [];
  if (books) {
    if (info && info.name) catalog = _CAMPUS.filter(([site, pat]) => info.domain === site && pat.test(query)).map(x => x[2]).filter(u => !urls.includes(u)).slice(0, 2);
    else catalog = _BOOKS.filter(([pat]) => pat.test(query)).map(x => x[1]).filter(u => !urls.includes(u)).slice(0, 2);
  }
  const perUrlMs = Math.max(1500, Math.min(4200, budgetMs));
  const found = await Promise.all([...catalog, ...urls].map(u => readArticle(u, terms, perUrlMs, domain, required, info)));
  const foundMap = new Map(found.filter(Boolean).map(f => [f.url, f]));
  for (const row of rows) {
    const f = foundMap.get(row.url);
    if (f) { row.snippet = f.sample; row.read = true; row.reason = '网页正文摘录'; if (f.title) row.title = f.title; }
  }
  for (const url of catalog) {
    const f = foundMap.get(url);
    if (f && !rows.some(r => r.url === url)) {
      rows.push({ title: f.title || new URL(url).hostname, url, kind: 'result', snippet: f.sample, channel: info && info.name ? '公开校站目录' : '公开教材目录', read: true, date: '', reason: info && info.name ? '校站正文摘录' : '公开教材原文摘录' });
    }
  }
  rows.sort((a, b) => {
    if (a.read !== b.read) return Number(b.read) - Number(a.read);
    const dirA = a.channel === '公开教材目录' || a.channel === '公开校站目录' ? 1 : 0;
    const dirB = b.channel === '公开教材目录' || b.channel === '公开校站目录' ? 1 : 0;
    if (dirA !== dirB) return dirB - dirA;
    return cmpPri(a, b);
  });
}

async function publicSearch(query, budgetMs) {
  const topics = _TERMS.filter(t => query.includes(t) && !['期末', '报名', '缴费', '成绩', '考试时间'].includes(t));
  const short = topics.length ? topics.sort((a, b) => b.length - a.length)[0] : query;
  const bingChannel = short === query ? '必应公开搜索' : `必应公开搜索（${short}）`;
  const [soRes, bingRes] = await Promise.allSettled([soSearch(query, budgetMs), bingSearch(short, budgetMs)]);
  const rows = [], seen = new Set();
  for (const [res, ch] of [[soRes, '360 搜索'], [bingRes, bingChannel]]) {
    const items = res.status === 'fulfilled' ? res.value : [];
    for (const row of makeRows(items, ch)) {
      if (seen.has(row.url)) continue;
      seen.add(row.url);
      rows.push(row);
    }
  }
  return rows;
}

async function runEvidence(data) {
  if (!data || typeof data !== 'object') throw new Error('bad_body');
  const query = validateKeywords(data.q);
  const engine = data.engine || 'public';
  if (engine !== 'public') {
    return { engine: engine === 'dashscope' ? '百炼联网搜索' : 'DeepSeek 网页搜索', sources: [], status: '该联网搜索模型渠道未在云端配置，未转发关键词。可改选「公开搜索」后重新确认。' };
  }
  const label = '公开搜索';
  const rows = await publicSearch(query, 6500);
  const count = rows.length;
  await enrichRows(rows, query, 6500, '', true);
  const info = campusInfo(query);
  const directory = info && info.name ? '公开校站目录' : '公开教材目录';
  const reads = rows.filter(r => r.read && r.channel !== directory).length;
  const messages = [];
  let labelOut = label;
  messages.push(count ? `${label}找到 ${count} 条候选，其中 ${reads} 条读到了相关原文。` : '公开搜索未返回可用网页。');
  if (rows.length > count) {
    messages.push(`另从${directory}读到 ${rows.length - count} 条相关原文。`);
    labelOut = count ? label + '与' + directory : directory;
  }
  if (!rows.some(r => r.read) && info && info.name) {
    const school = await lookupSchool(info.name, topicQuery(query));
    const urls = new Set(rows.map(r => r.url));
    const additions = [];
    for (const row of school.sources) {
      const url = publicUrl(row.url) || schoolUrl(row.url, info.domain);
      if (!url || urls.has(url)) continue;
      const sample = row.read ? String(row.snippet || '').split(' … ', 1)[0] : '';
      additions.push({ ...row, url, snippet: sample, date: '', channel: '公开校站', reason: sample ? '校站正文摘录' : '公开校站入口或标题' });
      urls.add(url);
    }
    if (additions.length) {
      labelOut += '与公开校站';
      messages.push(school.status);
      rows.push(...additions);
    }
  }
  return { engine: labelOut, status: messages.join(''), sources: rows };
}

module.exports = { runEvidence, lookupSchool, schoolInfo, SCHOOLS, TERMS: _TERMS, isEvent, publicUrl, makeRows, plain, campusInfo };
