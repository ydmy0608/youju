"""默认离线。加 --live 只发送下列公开例题，不访问云模型或本地授权。"""
import io
import json
import os
from pathlib import Path
import sys
import time
from types import SimpleNamespace
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit

os.environ['YJ_NO_CLOUD'] = '1'
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'local'))
import conversation
import evidence as ev
import provider
import server


SITE = 'https://www.example.org/'
TEXT = '求复合函数的导数时，可以使用链式法则，把外层导数与内层导数相乘。'
PAGE = '\n<head><title>高数教材</title></head><body><p>' + TEXT.replace('导数', '<a>导数</a>') + '</p></body>'
QUERY = '高数 导数 链式法则'
RSS = '<rss><channel><item><link>' + SITE + '</link><title>高数</title><description>导数的搜索摘要</description></item></channel></rss>'
SO = '<h3 class="res-title"><a href="/redirect" data-mdurl="' + SITE + '">复合函数的<em>导数</em></a></h3>'


def http(path, obj=None, local=True, origin='http://127.0.0.1:8989'):
    """Exercise the HTTP handler and JSON boundary without binding a port."""
    body = b'' if obj is None else json.dumps(obj, ensure_ascii=False).encode()
    lines = [('GET' if obj is None else 'POST') + ' ' + path + ' HTTP/1.1',
             'Host: 127.0.0.1:8989', 'Origin: ' + origin, 'Content-Type: application/json',
             'Content-Length: ' + str(len(body))]
    if local:
        lines.append('X-Youju: local')
    incoming = io.BytesIO(('\r\n'.join(lines) + '\r\n\r\n').encode() + body)
    response = bytearray()
    sock = SimpleNamespace(settimeout=lambda _: None, makefile=lambda *_: incoming, sendall=response.extend)
    stub = SimpleNamespace(server_port=8989, scanner=SimpleNamespace(state='starting', message=''))
    server.Handler(sock, ('127.0.0.1', 1), stub)
    headers, _, raw = response.partition(b'\r\n\r\n')
    return int(headers.split()[1]), json.loads(raw)


class EvidenceTest(unittest.TestCase):
    def setUp(self):
        # Even a failed mock must not use a live connection.
        guard = patch.object(ev, '_PublicHTTPS', side_effect=AssertionError('离线测试禁止外连'))
        self.addCleanup(guard.stop)
        self.transport = guard.start()

    def tearDown(self):
        self.transport.assert_not_called()

    def test_no_cloud_precedes_local_grant(self):
        with patch.dict(os.environ, {'YJ_USE_LOCAL_GRANT': '1'}), patch.object(provider.zipfile, 'ZipFile') as doc:
            code, data = http('/api/status')
            self.assertEqual(code, 200)
            self.assertEqual(data['models'], [])
            self.assertEqual(data['evidenceEngines'], ['public'])
            for name in ('silicon', 'deepseek', 'bailian'):
                self.assertFalse(provider.credential(name))
                with self.assertRaises(provider.Unavailable):
                    provider.request(name, '/')
            doc.assert_not_called()

    def test_only_explicit_public_fields(self):
        for q in ('', 'x', '导数' * 90, '学号 示例', '姓名 示例', '已隐藏', '示例＠example.org',
                  '请查网址 example.org的内容', 'https://example.org/', '密码 演示', '示例 １２３４５６'):
            with self.assertRaises(ValueError, msg=q):
                ev.evidence({'q': q})
        for extra in ({'material': '演示'}, {'history': []}, {'engine': []}, {'engine': 'arbitrary'}):
            self.assertEqual(http('/api/evidence', {'q': QUERY, **extra})[0], 400)
        self.assertEqual(http('/api/evidence', {'q': QUERY}, local=False)[0], 403)
        self.assertEqual(http('/api/evidence', {'q': QUERY}, origin='https://example.org')[0], 403)
        self.assertEqual(ev.keywords(' 高数  极限 x→0 '), '高数 极限 x→0')
        self.assertEqual(ev.keywords('求导 x²'), '求导 x²')

    def test_link_constraints(self):
        for url in ('http://example.org/', 'https://127.0.0.1/', 'https://localhost/',
                    'https://example.org:443/', 'https://example.org/?redirect=example.org',
                    'https://example.org/?%74oken=sample', 'https://user@example.org/', 'javascript:void(0)'):
            self.assertFalse(ev.public_url(url))
        self.assertEqual(ev.public_url(SITE + '#top'), SITE)
        self.assertFalse(ev.download(SITE, time.monotonic()+1, domain='pku.edu.cn'))

    def test_parse_both_search_pages(self):
        with patch.object(ev, 'download', side_effect=lambda u,*a,**k: RSS if 'bing.com' in u else SO):
            self.assertEqual(ev.bing(QUERY, time.monotonic()+1)[0]['snippet'], '导数的搜索摘要')
            self.assertEqual(ev.so(QUERY, time.monotonic()+1), [{'url': SITE, 'title': '复合函数的导数'}])
            self.assertEqual(len(ev.public_search(QUERY, time.monotonic()+1)), 1)

    def test_focused_search_does_not_weaken_topic_requirement(self):
        q = '国家奖学金 本专科生 申请条件'
        with patch.object(ev, 'bing', return_value=[]) as bing, patch.object(ev, 'so', return_value=[]) as so:
            ev.public_search(q, time.monotonic()+1)
        self.assertEqual(bing.call_args.args[0], '奖学金')
        self.assertEqual(so.call_args.args[0], q)
        self.assertFalse(ev.excerpt('本校设有多类奖学金项目，可以向各自学院咨询。', *ev.topic_terms(q)))

    def test_http_proof_contract(self):
        def download(url, *_args, **_kwargs):
            if 'bing.com' in url:
                return RSS
            return PAGE if url == SITE else ''
        with patch.object(ev, 'download', side_effect=download):
            code, obj = http('/api/evidence', {'q': QUERY, 'engine': 'public'})
        self.assertEqual(code, 200)
        self.assertEqual(set(obj), {'status', 'engine', 'sources'})
        self.assertEqual(len(obj['sources']), 1)
        row = obj['sources'][0]
        self.assertTrue(row['read'])
        self.assertEqual((row['snippet'], row['title'], row['url']), (TEXT, '高数教材', SITE))
        self.assertEqual(set(row), {'title', 'snippet', 'read', 'reason', 'channel', 'kind', 'date', 'url'})

    def test_unread_and_catalog_are_distinct(self):
        with patch.object(ev, 'download', side_effect=lambda u,*a,**k: RSS if 'bing.com' in u else PAGE if 'd2l.ai' in u else ''):
            obj = ev.evidence({'q': QUERY})
        self.assertEqual(len(obj['sources']), 2)
        rows = {x['channel']: x for x in obj['sources']}
        self.assertFalse(rows['必应公开搜索（链式法则）']['read'])
        self.assertTrue(rows['公开教材目录']['read'])
        self.assertIn('其中 0 条', obj['status'])
        self.assertIn('另从公开教材目录读到 1 条', obj['status'])

    def test_wrong_school_and_topic(self):
        q = '北京大学 校园网 收费标准'
        terms, required = ev.topic_terms(q)
        info = ev.campus_info(q)
        campus = 'https://its.pku.edu.cn/'
        wrong = '北京大学附近有很多适合毕业旅行的北京旅游景点。'
        other = '浙江大学校园网面向学校师生开放，用户可以查询收费标准。'
        self.assertFalse(ev.passage(campus, '', wrong, terms, required, info))
        self.assertFalse(ev.passage(SITE, '', other, terms, required, info))
        self.assertTrue(ev.passage(campus, '', other[4:], terms, required, info))

    def test_no_headers_navigation_or_challenges(self):
        for markup in ('<header>' + TEXT + '</header>', '<h1>' + TEXT + '</h1>',
                       '<nav>' + TEXT + '</nav>', '<title>安全验证</title>' + PAGE,
                       '<script>' + TEXT + '</script>'):
            with patch.object(ev, 'download', return_value=markup):
                self.assertFalse(ev.read_article(SITE, ['导数'], time.monotonic()+1))

    def test_cloud_contract_with_simulated_responses(self):
        fake = {'url': SITE, 'title': '导数', 'snippet': '搜索摘要', 'content': TEXT}
        with patch.object(provider, 'request', return_value={'results': [fake]}), patch.object(ev, 'download', return_value=''):
            result = ev.evidence({'q': QUERY, 'engine': 'deepseek'})
            self.assertTrue(result['sources'][0]['read'])
            self.assertEqual(result['sources'][0]['snippet'], TEXT)
        with patch.object(provider, 'request', return_value={'output': {'search_info': {'search_results': [fake]}}}), patch.object(ev, 'download', return_value=''):
            result = ev.evidence({'q': QUERY, 'engine': 'dashscope'})
            self.assertFalse(result['sources'][0]['read'])
        with patch.object(provider, 'request', return_value={'output': {'text': SITE}}):
            self.assertEqual(provider.search('', QUERY), [])

    def test_missing_cloud_and_disconnected(self):
        with patch.object(ev, 'download', side_effect=OSError) as download, patch.object(ev, 'public_search') as public:
            for channel in ('deepseek', 'dashscope'):
                obj = ev.evidence({'q': QUERY, 'engine': channel})
                self.assertEqual(obj['sources'], [])
                self.assertEqual(obj['engine'], ev.ENGINES[channel])
                self.assertIn('改选「公开搜索」', obj['status'])
            public.assert_not_called()
            download.assert_not_called()
        with patch.object(ev, 'download', side_effect=OSError):
            obj = ev.evidence({'q': QUERY, 'engine': 'public'})
            self.assertEqual(obj['sources'], [])
            self.assertIn('未返回可用网页', obj['status'])

    def test_cloud_failure_and_empty_results_never_forward(self):
        with patch.object(ev, 'public_search') as public, patch.object(ev, 'lookup') as campus, \
                patch.object(ev, 'download') as download:
            for channel in ('deepseek', 'dashscope'):
                for response in ({}, {'results': [], 'output': {'search_info': {}}}, TimeoutError()):
                    with self.subTest(channel=channel, response=response), \
                            patch.object(provider, 'request', side_effect=[response]) as request:
                        status, obj = http('/api/evidence', {'q': '北京大学 校园网', 'engine': channel})
                        self.assertEqual(status, 200)
                        self.assertEqual(obj['engine'], ev.ENGINES[channel])
                        self.assertEqual(obj['sources'], [])
                        self.assertIn('未转发关键词', obj['status'])
                        self.assertIn('改选「公开搜索」', obj['status'])
                        request.assert_called_once()
            public.assert_not_called()
            campus.assert_not_called()
            download.assert_not_called()

    def test_cloud_unread_link_does_not_start_school_search(self):
        fake = {'url': 'https://its.pku.edu.cn/', 'title': '北京大学 校园网'}
        result = {'results': [fake], 'output': {'search_info': {'search_results': [fake]}}}
        with patch.object(provider, 'request', return_value=result), patch.object(ev, 'public_search') as public, \
                patch.object(ev, 'lookup') as campus, patch.object(ev, 'download', return_value='') as download:
            for channel in ('deepseek', 'dashscope'):
                obj = ev.evidence({'q': '北京大学 校园网', 'engine': channel})
                self.assertEqual(len(obj['sources']), 1)
                self.assertFalse(obj['sources'][0]['read'])
                self.assertIn('改选「公开搜索」', obj['status'])
            self.assertEqual([c.args[0] for c in download.call_args_list], [fake['url'], fake['url']])
            public.assert_not_called()
            campus.assert_not_called()

    def test_child_environment_excludes_credentials(self):
        fake_env = {'YJ_NO_CLOUD': '1', 'PATH': '/usr/bin', 'LANG': 'C', 'TMPDIR': '/tmp',
                    'SILICONFLOW_API_KEY': 'fake', 'DASHSCOPE_API_KEY': 'fake',
                    'DEEPSEEK_API_KEY': 'fake', 'YJ_USE_LOCAL_GRANT': '1', 'OTHER_SECRET': 'fake'}
        expected = {'PATH': '/usr/bin', 'LANG': 'C', 'TMPDIR': '/tmp'}
        with patch.object(os, 'environ', fake_env):
            self.assertEqual(server.child_environment(), expected)
            self.assertEqual(server.child_environment(TMPDIR='/tmp/scan'), {**expected, 'TMPDIR': '/tmp/scan'})

    def test_school_limits(self):
        rows = conversation.validated_sources([{'url': 'https://its.pku.edu.cn/'}, {'url': SITE},
                                               {'url': 'https://pku.edu.cn.example.org/'}], 'pku.edu.cn')
        self.assertEqual([x['url'] for x in rows], ['https://its.pku.edu.cn/'])

    def test_school_fallback_does_not_join_separate_quotes(self):
        first = '请在本学期选课系统中查询可选课程。'
        school = {'status': '校站查询', 'sources': [
            {'url': 'https://its.pku.edu.cn/', 'kind': 'result', 'title': '选课通知',
             'read': True, 'snippet': first + ' … 如有疑问请向教务处咨询。'},
            {'url': 'https://www.pku.edu.cn/', 'kind': 'entry', 'title': '官网',
             'read': False, 'snippet': '校站主页导航'}]}
        with patch.object(ev, 'public_search', return_value=[]), patch.object(ev, 'lookup', return_value=school):
            obj = ev.evidence({'q': '北京大学 选课'})
        self.assertEqual(obj['sources'][0]['snippet'], first)
        self.assertFalse(obj['sources'][1]['snippet'])


def live():
    """Report actual results only, never raw pages, personal data, or service credentials."""
    for q in (QUERY, '北京大学 校园网 收费标准', '浙江大学 本科生 转专业 申请', '转专业', '奖学金'):
        start = time.monotonic()
        status, data = http('/api/evidence', {'q': q, 'engine': 'public'})
        print(q, status, round(time.monotonic()-start, 2), '秒', data.get('status', '未收到结果'), flush=True)
        for row in data.get('sources', []):
            if row['read']:
                print(' ', row['channel'], urlsplit(row['url']).hostname, len(row['snippet']), '字', flush=True)


if __name__ == '__main__':
    if sys.argv[1:] == ['--live']:
        live()
    else:
        unittest.main(verbosity=2)
