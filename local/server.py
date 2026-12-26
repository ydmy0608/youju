"""有据的本机文件读取服务。仅使用 Python 标准库和 macOS 自带的 OCR 框架。"""

import argparse
import io
import json
import os
import re
import shutil
import signal
import socket
import stat
import subprocess
import sys
import tempfile
import threading
import zipfile
import xml.etree.ElementTree as ET
from email.message import Message
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import provider
from evidence import evidence
from conversation import turn, InvalidTurn
from collections import deque
import time

WEB = HERE.parent / "web"
MB = 1024 * 1024
MAX_UPLOAD = 24 * MB
MAX_UNPACKED = 48 * MB
MAX_FILES = 32
MAX_CHARS = 800_000
MAX_PAGES = 64
TEXT = {".csv", ".txt", ".md", ".json"}
SCAN = {".pdf", ".jpg", ".jpeg", ".png", ".heic", ".heif", ".tif", ".tiff", ".webp", ".bmp"}
MIME = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8", ".json": "application/json",
    ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg", ".ico": "image/x-icon", ".webp": "image/webp",
    ".woff2": "font/woff2", ".woff": "font/woff",
}


class Invalid(Exception):
    """Only fixed, non-sensitive user-facing messages may escape in this type."""


def multipart(content_type, body):
    """Accept only flat browser FormData with byte-preserving file parts."""
    header = Message()
    header["Content-Type"] = content_type
    boundary = header.get_boundary() or ""
    if header.get_content_type() != "multipart/form-data" or not re.fullmatch(r"[0-9A-Za-z'()+_,./:=?-]{1,70}", boundary):
        raise Invalid("请用文件选择器重新选择材料。")
    delimiter = b"--" + boundary.encode("ascii")
    if not body.startswith(delimiter + b"\r\n") or not body.rstrip(b"\r\n").endswith(delimiter + b"--"):
        raise Invalid("文件传输不完整，请重试。")
    count = 0
    parts = body[len(delimiter) + 2:].split(b"\r\n" + delimiter, MAX_FILES + 1)
    if len(parts) > MAX_FILES + 1:
        raise Invalid("一次最多选择 32 个文件。")
    for part in parts[:-1]:
        head, sep, data = part.removeprefix(b"\r\n").partition(b"\r\n\r\n")
        if not sep or len(head) > 4096:
            raise Invalid("无法读取文件信息。")
        fields = Message()
        for line in head.decode("utf-8", "replace").split("\r\n"):
            key, _, value = line.partition(":")
            if key.lower() == "content-disposition":
                fields[key] = value.strip()
        if fields.get_param("name", header="content-disposition") != "files":
            continue
        name = fields.get_filename()
        if not name:
            raise Invalid("文件缺少名称。")
        count += len(data)
        if count > MAX_UPLOAD:
            raise Invalid("文件合计不能超过 24 MB。")
        yield name, data


def safe_name(name):
    name = name.replace("\\", "/")
    parts = name.split("/")
    if (len(name) > 512 or len(parts) > 24 or re.search(r"[\x00-\x1f\x7f:\u202a-\u202e\u2066-\u2069]", name)
            or any(p in ("", ".", "..") for p in parts)):
        raise Invalid("文件名或压缩包路径不安全，请整理后再试。")
    if any(p.startswith(".") or p == "__MACOSX" for p in parts):
        return None
    return name


def archive_name(info):
    name = info.orig_filename
    if not (info.flag_bits & 0x800):
        raw = name.encode("cp437")
        for code in ("utf-8", "gb18030"):
            try:
                return raw.decode(code)
            except UnicodeDecodeError:
                pass
    return name


def unpack(uploads):
    """Keep archive paths as display labels only. Never extract a zip to disk."""
    files = []
    expanded = 0
    entries = 0

    def visit(name, data, level):
        nonlocal expanded, entries
        if len(data) > MAX_UPLOAD:
            raise Invalid("单个材料不能超过 24 MB。")
        if not name.lower().endswith(".zip"):
            if len(files) >= MAX_FILES:
                raise Invalid("展开后最多 32 个文件，请分批导入。")
            files.append((name, data))
            return
        if level >= 2:
            raise Invalid("压缩包内只允许再嵌套一层 ZIP。")
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                entries += len(z.infolist())
                if entries > 160:
                    raise Invalid("压缩包目录过多，请只选需要的文件。")
                for item in z.infolist():
                    if item.is_dir():
                        continue
                    label = safe_name(archive_name(item))
                    if not label:
                        continue
                    if item.flag_bits & 1 or stat.S_ISLNK(item.external_attr >> 16):
                        raise Invalid("请移除压缩包中的加密文件或符号链接。")
                    if item.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED):
                        raise Invalid("请使用兼容的常规 ZIP 压缩方式。")
                    expanded += item.file_size
                    if (expanded > MAX_UNPACKED or item.file_size > MAX_UPLOAD
                            or (item.file_size > MB and item.file_size > 200 * item.compress_size)):
                        raise Invalid("解压后体积或压缩比过大，请拆分材料。")
                    with z.open(item) as f:
                        piece = f.read(item.file_size + 1)
                    if len(piece) != item.file_size:
                        raise Invalid("压缩包目录与内容不符。")
                    visit(label if not level else name + "/" + label, piece, level + 1)
        except Invalid:
            raise
        except Exception:
            raise Invalid("这个 ZIP 无法读取，请检查是否损坏、加密或格式不兼容。") from None

    for raw, data in uploads:
        name = safe_name(raw)
        if name:
            visit(name, data, 0)
    if not files:
        raise Invalid("未找到可读取的材料。")
    return files


def read_text(data):
    if len(data) > 4 * MB:
        raise Invalid("文字材料过大，请分成小文件。")
    encodings = ("utf-16",) if data[:2] in (b"\xff\xfe", b"\xfe\xff") else ("utf-8-sig", "gb18030")
    for code in encodings:
        try:
            s = data.decode(code).strip()
            if s and "\x00" not in s:
                return s
        except UnicodeError:
            pass
    raise Invalid("文本为空或编码无法识别，请另存为 UTF-8。")


def office_text(data, ext):
    """Extract visible paragraphs or ordinary cell values. Never run formulas or macros."""
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        if len(z.infolist()) > 500 or sum(x.file_size for x in z.infolist()) > MAX_UNPACKED:
            raise Invalid("文档解压后过大，请另存为纯文本。")
        def xml(name):
            if z.getinfo(name).file_size > 6 * MB:
                raise Invalid("单个文档过大，请拆分材料。")
            payload = z.read(name)
            if b'<!' in payload or b'\x00' in payload:
                raise Invalid("文档编码不支持，请另存为纯文本。")
            return ET.fromstring(payload)
        def words(e):
            return ''.join(t.text or '' for t in e.iterfind('.//{*}t'))
        if ext == ".docx":
            return ['\n'.join(words(e) for e in xml("word/document.xml").iterfind('.//{*}p'))]
        shared = [words(e) for e in xml('xl/sharedStrings.xml')] if 'xl/sharedStrings.xml' in z.namelist() else []
        sheets = []
        for name in sorted(n for n in z.namelist() if re.fullmatch(r'xl/worksheets/sheet\d+\.xml', n)):
            lines = [name + '（原始单元格，日期序号和公式请查原件）']
            size = 0
            for row in xml(name).iterfind('.//{*}row'):
                cells = []
                for c in row.iterfind('{*}c'):
                    v = c.findtext('{*}v', '')
                    if c.get('t') == 's':
                        v = shared[int(v)]
                    elif c.get('t') == 'inlineStr':
                        v = words(c)
                    size += len(v)+1
                    if size > MAX_CHARS:
                        raise Invalid("表格文字过多，请单独导出相关区域。")
                    cells.append(v)
                lines.append('\t'.join(cells))
            sheets.append('\n'.join(lines))
            if len(sheets) > 16:
                raise Invalid("工作表过多，请单独导出。")
        return sheets


def child_environment(**updates):
    """Pass macOS runtime and build settings only, never the server's cloud credentials."""
    allowed = ('PATH', 'HOME', 'USER', 'LOGNAME', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TMPDIR',
               'DEVELOPER_DIR', 'SDKROOT', 'TOOLCHAINS', '__CF_USER_TEXT_ENCODING')
    return {**{k: os.environ[k] for k in allowed if k in os.environ}, **updates}


class Scanner:
    def __init__(self, folder):
        self.folder = folder
        self.tool = str(folder / "scan")
        self.ready = threading.Event()
        self.state = "starting"
        self.message = "正在准备本机识别，文字材料可直接读取。"

    def compile(self):
        try:
            swiftc = shutil.which("swiftc")
            source = HERE / "scan.swift"
            if swiftc and source.is_file():
                cache = str(self.folder / "modules")
                env = child_environment(TMPDIR=str(self.folder), CLANG_MODULE_CACHE_PATH=cache,
                                        SWIFT_MODULECACHE_PATH=cache, XDG_CACHE_HOME=str(self.folder))
                result = subprocess.run([swiftc, "-module-cache-path", cache, str(source), "-o", self.tool],
                                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                        env=env, timeout=90, cwd=self.folder)
                if result.returncode == 0:
                    self.message = "本机 PDF 和图片识别已就绪。"
                    self.state = "ready"
                    return
        except (OSError, subprocess.TimeoutExpired):
            pass
        finally:
            if self.state != "ready":
                self.message = "本机识别未启动。可手动录入或导入文本，请检查 Mac 命令行开发工具。"
                self.state = "unavailable"
            self.ready.set()

    def recognize(self, jobs):
        if not self.ready.wait(95) or self.state != "ready":
            return [{"pages": [], "error": "本机识别尚不可用，请改用文本或手动录入。"} for _ in jobs]
        try:
            with tempfile.TemporaryDirectory(prefix="batch-", dir=self.folder) as tmp:
                paths = []
                for i, (ext, data) in enumerate(jobs):
                    p = Path(tmp) / (str(i) + ext)
                    p.write_bytes(data)
                    paths.append(str(p))
                result = subprocess.run([self.tool, *paths], cwd=tmp, timeout=100,
                                        env=child_environment(TMPDIR=tmp), check=True,
                                        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
                parsed = json.loads(result.stdout)
                if not isinstance(parsed, list) or len(parsed) != len(jobs):
                    raise ValueError()
                return parsed
        except subprocess.TimeoutExpired:
            reason = "识别超时，请减少图片或 PDF 页数。"
        except (OSError, ValueError, subprocess.SubprocessError):
            reason = "图像识别未完成，请拆分文件或改为手动录入。"
        return [{"pages": [], "error": reason} for _ in jobs]

    def scan(self, inputs):
        output = []
        jobs = []
        targets = []
        for name, data in inputs:
            item = {"name": name, "pages": [], "error": ""}
            output.append(item)
            ext = Path(name).suffix.lower()
            if not data:
                item["error"] = "材料为空，请重新导出。"
            elif ext in TEXT:
                try:
                    item["pages"] = [read_text(data)]
                except Invalid as problem:
                    item["error"] = str(problem)
            elif ext in (".docx", ".xlsx"):
                try:
                    item["pages"] = office_text(data, ext)
                    if not any(p.strip() for p in item["pages"]):
                        item["error"] = "未提取到正文，图片请单独导入。"
                except Exception:
                    item["error"] = "文档读取失败，请转为 PDF 或纯文本。"
            elif ext in SCAN:
                targets.append(item)
                jobs.append((ext, data))
            else:
                item["error"] = "暂不支持这个格式，可转为 PDF、图片或文本。"
        if jobs:
            for item, result in zip(targets, self.recognize(jobs)):
                pages = result.get("pages", [])
                if isinstance(pages, list) and all(isinstance(x, str) for x in pages):
                    item["pages"] = pages
                # Do not surface runtime errors that may contain temporary file paths.
                error = result.get("error", "")
                if error or not any(x.strip() for x in item["pages"]):
                    item["error"] = (error if isinstance(error, str) and 0 < len(error) <= 120
                                     and not re.search(r"[/\\]", error)
                                     else "未能读取全部页面，请人工核对或换用更清晰的文件。")
        if sum(len(i["pages"]) for i in output) > MAX_PAGES:
            raise Invalid("一次最多读取 64 页，请拆分后重试。")
        if sum(len(page) for i in output for page in i["pages"]) > MAX_CHARS:
            raise Invalid("本批文字过多，请拆分后重试。")
        return {"files": output}


class LocalServer(ThreadingHTTPServer):
    daemon_threads = False
    allow_reuse_address = False
    request_queue_size = 12

    def handle_error(self, request, client_address):
        # Avoid leaking request details in the terminal, including on disconnect.
        pass


class Handler(BaseHTTPRequestHandler):
    slot = threading.BoundedSemaphore(1)
    timeout = 15
    queries = threading.BoundedSemaphore(3)
    times = deque()
    rate_lock = threading.Lock()

    def log_message(self, *args):
        pass

    def send_error(self, code, *args, **kwargs):
        self.reply_json(code, {"error": "请求格式或方法不受支持。"})

    def reply(self, status, mime, payload):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; connect-src 'self'; img-src 'self' data: blob:; form-action 'self'")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(payload)

    def reply_json(self, status, obj):
        self.reply(status, "application/json; charset=utf-8", json.dumps(obj, ensure_ascii=False).encode("utf-8"))

    def permitted(self):
        host = self.headers.get("Host", "")
        port = self.server.server_port
        if (host not in (f"127.0.0.1:{port}", f"localhost:{port}")
                or len(self.headers.get_all("Host", [])) != 1
                or self.headers.get("Origin", "http://" + host) != "http://" + host
                or self.headers.get("Sec-Fetch-Site") in ("cross-site", "same-site")):
            self.reply_json(403, {"error": "请从本机有据窗口打开。"})
            return False
        return True

    def do_GET(self):
        if not self.permitted():
            return
        try:
            path = unquote(urlsplit(self.path).path)
            if path == "/api/status":
                s = self.server.scanner
                self.reply_json(200, {**provider.configuration(), "ocr": s.state == "ready", "state": s.state, "message": s.message})
                return
            label = "index.html" if path == "/" else safe_name(path[1:])
            dest = (WEB / label).resolve() if label else None
            if (dest and WEB in dest.parents and dest.suffix.lower() in MIME and dest.is_file()
                    and dest.stat().st_size <= 32 * MB):
                self.reply(200, MIME[dest.suffix.lower()], dest.read_bytes())
                return
        except (Invalid, OSError, RuntimeError, ValueError):
            pass
        self.reply_json(404, {"error": "未找到页面。"})

    do_HEAD = do_GET

    def ask(self, n):
        is_evidence = self.path == '/api/evidence'
        if not 0<n<=(4096 if is_evidence else 200000) or self.headers.get_content_type() != 'application/json':
            self.reply_json(400, {"error": "请缩短问题或材料，再试一次。"})
            return
        if not self.queries.acquire(False):
            self.reply_json(429, {"error": "还有问题没回答完，稍后再试。"})
            return
        try:
            with self.rate_lock:
                now = time.monotonic()
                while self.times and self.times[0] < now-60:
                    self.times.popleft()
                if len(self.times) >= 24:
                    self.reply_json(429, {"error": "这一分钟已经问了很多次，请稍等片刻。"})
                    return
                self.times.append(now)
            data = json.loads(self.rfile.read(n))
            result = evidence(data) if is_evidence else turn(data)
            self.reply_json(200,result)
        except (InvalidTurn, ValueError, TypeError):
            if is_evidence:
                self.reply_json(400, {"error":"只填写 2–160 字公开关键词，请移除网址、个人信息和长串数字。"})
                return
            self.reply_json(400, {"error":"请检查问题长度、材料授权和敏感信息。可以分段提问。"})
        except provider.Unavailable as e:
            reason = {"missing":"没有配置所选模型，请切换模型或用本机核验。","workspace":"请检查百炼北京地域的工作空间设置。",
                      "http-401":"服务商拒绝了凭证，请检查是否已过期。","http-402":"模型服务的可用额度不足。",
                      "http-403":"当前账号暂时无权使用这个模型。","http-429":"模型请求太频繁，请稍后重试。",
                      "timeout":"模型响应较慢，稍后再试或切换模型。","network":"暂时连接不上模型，请检查网络后重试。",
                      "format":"模型回答不完整，请重试一次。","tls":"无法验证模型服务的证书。"}
            self.reply_json(502, {"error":reason.get(str(e),"模型服务暂时不可用，请重试或切换模型。")})
        except Exception:
            self.reply_json(502, {"error":"这次没有收到有效答复。请重试，或使用本机核验。"})
        finally:
            self.queries.release()

    def do_POST(self):
        if not self.permitted():
            return
        if self.path not in ("/api/scan","/api/ai","/api/evidence") or self.headers.get("X-Youju") != "local":
            self.reply_json(403, {"error": "请从有据页面导入。"})
            return
        raw = self.headers.get("Content-Length", "")
        if not re.fullmatch("[0-9]{1,9}", raw) or self.headers.get("Transfer-Encoding") or len(self.headers.get_all("Content-Length", [])) != 1:
            self.reply_json(400, {"error": "无法确认文件大小。"})
            return
        n = int(raw)
        if self.path in ("/api/ai", "/api/evidence"):
            return self.ask(n)
        if n > MAX_UPLOAD + 128 * 1024:
            self.reply_json(413, {"error": "文件合计不能超过 24 MB。"})
            return
        if not self.slot.acquire(False):
            self.reply_json(429, {"error": "另一批材料正在读取，请稍后再试。"})
            return
        try:
            data = self.rfile.read(n)
            if len(data) != n:
                raise Invalid("未收到完整文件。")
            parsed = unpack(multipart(self.headers.get("Content-Type", ""), data))
            result = self.server.scanner.scan(parsed)
            encoded = json.dumps(result,ensure_ascii=False)
            for service in ('silicon','bailian','deepseek'):
                key = provider.credential(service)
                if key and key in encoded:
                    raise Invalid("识别到服务凭证，已阻止导入。")
            self.reply_json(200, result)
        except Invalid as problem:
            self.reply_json(400, {"error": str(problem)})
        except (TimeoutError, socket.timeout):
            self.reply_json(408, {"error": "读取超时，请减少材料数量。"})
        except Exception:
            self.reply_json(400, {"error": "材料读取失败，请检查文件格式后重试。"})
        finally:
            self.slot.release()


def main():
    options = argparse.ArgumentParser(description="有据 · 仅供本机访问")
    options.add_argument("--port", type=int, default=0)
    options.add_argument("--no-open", action="store_true")
    args = options.parse_args()
    os.umask(0o077)
    with tempfile.TemporaryDirectory(prefix="youju-") as tmp, LocalServer(("127.0.0.1", args.port), Handler) as server:
        server.scanner = Scanner(Path(tmp))
        startup = threading.Thread(target=server.scanner.compile)
        startup.start()
        url = "http://127.0.0.1:%d/" % server.server_port
        print("有据 V3.1 已启动  " + url + "\n请保留这个窗口。退出时按 Control + C。", flush=True)
        try:
            if not args.no_open and sys.platform == "darwin":
                subprocess.run(["/usr/bin/open", url], env=child_environment(), check=False)
            signal.signal(signal.SIGTERM, signal.default_int_handler)
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            startup.join()


if __name__ == "__main__":
    main()
