const path = require('node:path');
const zlib = require('node:zlib');

const MB = 1024 * 1024;
const MAX_UPLOAD = 24 * MB;
const MAX_UNPACKED = 48 * MB;
const MAX_FILES = 32;
const MAX_CHARS = 800000;
const MAX_PAGES = 64;
const TEXT = new Set(['.csv', '.txt', '.md', '.json']);
const SCAN = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.heic', '.heif', '.tif', '.tiff', '.webp', '.bmp']);
const SUPPORTED = new Set([...TEXT, '.docx', '.xlsx', '.pptx', ...SCAN]);

class InvalidScan extends Error {}

let pdfjsLib = null;
function getPdfjs() {
  if (!pdfjsLib) {
    pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');
  }
  return pdfjsLib;
}

let workerPromise = null;
let ocrChain = Promise.resolve();

function getTessWorker() {
  if (!workerPromise) {
    const { createWorker } = require('tesseract.js');
    workerPromise = createWorker(['chi_sim', 'eng'], 1, {
      langPath: path.join(__dirname, 'tessdata'),
      gzip: true,
      cacheMethod: 'none',
      logger: () => {}
    }).catch(err => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

function runOcrQueued(imageBuffer) {
  const job = ocrChain.then(async () => {
    const worker = await getTessWorker();
    let timer = null;
    try {
      const result = await Promise.race([
        worker.recognize(imageBuffer),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('ocr_timeout')), 30000);
        })
      ]);
      let text = String(result && result.data && result.data.text || '').trim();
      text = text.replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '$1');
      text = text.replace(/(\d)\s+(?=[\u4e00-\u9fa5])/g, '$1').replace(/([\u4e00-\u9fa5])\s+(?=\d)/g, '$1');
      return text || '没有识别到清晰文字，建议直接复制通知原文粘贴进来。';
    } catch (e) {
      if (e && e.message === 'ocr_timeout' && workerPromise) {
        const oldP = workerPromise;
        workerPromise = null;
        oldP.then(w => { try { w.terminate(); } catch {} }).catch(() => {});
      }
      throw new InvalidScan('图片文字识别未完成，请换一张更清晰的截图或直接粘贴文字。');
    } finally {
      if (timer) clearTimeout(timer);
    }
  });
  ocrChain = job.then(() => undefined, () => undefined);
  return job;
}

function extname(name) {
  const m = /\.[^./\\]+$/.exec(String(name || ''));
  return m ? m[0].toLowerCase() : '';
}

function safeName(name) {
  const s = String(name || '').replace(/\\/g, '/').split('/').pop().trim().slice(0, 120);
  return s || '材料';
}

function decodeText(data) {
  if (data.length > 4 * MB) throw new InvalidScan('文字材料过大，请分成小文件。');
  const candidates = [];
  if (data.length >= 2 && data[0] === 0xff && data[1] === 0xfe) {
    candidates.push(data.subarray(2).toString('utf16le'));
  } else if (data.length >= 2 && data[0] === 0xfe && data[1] === 0xff) {
    const swapped = Buffer.from(data.subarray(2));
    swapped.swap16();
    candidates.push(swapped.toString('utf16le'));
  } else {
    try { candidates.push(new TextDecoder('utf-8', { fatal: true }).decode(data)); } catch {}
    try { candidates.push(new TextDecoder('gb18030').decode(data)); } catch {}
  }
  for (const c of candidates) {
    const s = c.replace(/^\uFEFF/, '').trim();
    if (s && !s.includes('\x00')) return s;
  }
  throw new InvalidScan('文本为空或编码无法识别，请另存为 UTF-8。');
}

function xmlDecode(s) {
  return String(s || '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, g) => {
    if (g[0] === '#') {
      const hex = g[1] && g[1].toLowerCase() === 'x';
      const n = parseInt(g.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : '';
    }
    return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[g.toLowerCase()] || '';
  });
}

function readZipEntries(buf) {
  if (buf.length < 22 || buf.length > MAX_UPLOAD) throw new InvalidScan('ZIP 文件体积过大。');
  const eocdSig = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
  const eocd = buf.lastIndexOf(eocdSig);
  if (eocd < 0 || eocd + 22 > buf.length) throw new InvalidScan('这个 ZIP 无法读取，请检查是否损坏。');
  const count = buf.readUInt16LE(eocd + 10);
  if (count > 500) throw new InvalidScan('压缩包内文件数量过多。');
  let pos = buf.readUInt32LE(eocd + 16);
  const out = [];
  let totalUncomp = 0;
  for (let i = 0; i < count; i++) {
    if (pos + 46 > buf.length || buf.readUInt32LE(pos) !== 0x02014b50) break;
    const flags = buf.readUInt16LE(pos + 8);
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const uncompSize = buf.readUInt32LE(pos + 24);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localOffset = buf.readUInt32LE(pos + 42);
    const name = buf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    pos += 46 + nameLen + extraLen + commentLen;
    totalUncomp += uncompSize;
    if (flags & 1 || totalUncomp > MAX_UNPACKED || compSize > MAX_UPLOAD) throw new InvalidScan('压缩包加密或解压后体积过大。');
    if (name.endsWith('/') || uncompSize === 0) continue;
    if (localOffset + 30 > buf.length || buf.readUInt32LE(localOffset) !== 0x04034b50) continue;
    const lNameLen = buf.readUInt16LE(localOffset + 26);
    const lExtraLen = buf.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + lNameLen + lExtraLen;
    if (start + compSize > buf.length) continue;
    const slice = buf.subarray(start, start + compSize);
    let data;
    try {
      data = method === 0 ? Buffer.from(slice) : method === 8 ? zlib.inflateRawSync(slice, { maxOutputLength: Math.min(Math.max(uncompSize + 64, 1024), 16 * MB) }) : null;
    } catch { throw new InvalidScan('压缩包内容损坏，无法读取。'); }
    if (!data || (uncompSize && data.length !== uncompSize)) continue;
    out.push({ name, data });
  }
  return out;
}

function officeText(data, ext) {
  const entries = readZipEntries(data);
  const find = re => entries.filter(e => re.test(e.name));
  if (ext === '.docx') {
    const docs = find(/^word\/document\.xml$/i);
    if (!docs.length) throw new InvalidScan('文档结构无法识别，请另存为 PDF 或纯文本。');
    const xml = docs[0].data.toString('utf8');
    const paras = [];
    for (const pm of xml.matchAll(/<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g)) {
      const inner = pm[1].replace(/<w:tab[^>]*>/g, '\t').replace(/<w:br[^>]*>/g, '\n');
      let s = '';
      for (const tm of inner.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)) s += xmlDecode(tm[1]);
      for (const bm of inner.matchAll(/\n/g)) void bm;
      const clean = s.trim();
      if (clean) paras.push(clean);
    }
    const text = paras.join('\n');
    if (!text) throw new InvalidScan('文档里暂时没有可提取的文字。');
    return text;
  }
  if (ext === '.xlsx') {
    const shared = [];
    const ss = find(/^xl\/sharedStrings\.xml$/i)[0];
    if (ss) {
      for (const sm of ss.data.toString('utf8').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) {
        let t = '';
        for (const tm of sm[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)) t += xmlDecode(tm[1]);
        shared.push(t);
      }
    }
    const rows = [];
    for (const sh of find(/^xl\/worksheets\/sheet\d+\.xml$/i).sort((a, b) => a.name.localeCompare(b.name))) {
      for (const rm of sh.data.toString('utf8').matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
        const cells = [];
        for (const cm of rm[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
          const type = /t="([^"]+)"/.exec(cm[1])?.[1] || '';
          let val = '';
          if (type === 's') {
            const idx = parseInt((/<v>([\s\S]*?)<\/v>/.exec(cm[2]) || [])[1] || '', 10);
            val = shared[idx] ?? '';
          } else {
            const v = (/<v>([\s\S]*?)<\/v>/.exec(cm[2]) || /<is>([\s\S]*?)<\/is>/.exec(cm[2]) || [])[1] || '';
            val = xmlDecode(v.replace(/<[^>]+>/g, ''));
          }
          if (val) cells.push(val);
        }
        if (cells.length) rows.push(cells.join('  '));
      }
    }
    return rows.join('\n') || '表格内未提取到文字内容。';
  }
  return '';
}

async function pdfPages(buf) {
  const pdfjs = getPdfjs();
  const task = pdfjs.getDocument({
    data: new Uint8Array(buf),
    isEvalSupported: false,
    disableFontFace: true,
    useSystemFonts: false,
    verbosity: 0,
    isOffscreenCanvasSupported: false
  });
  const doc = await task.promise;
  const maxP = Math.min(doc.numPages || 1, 32);
  const pages = [];
  try {
    for (let p = 1; p <= maxP; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const byY = new Map();
      for (const item of tc.items || []) {
        if (!item || typeof item.str !== 'string' || !item.str.trim()) continue;
        const tr = item.transform || [1, 0, 0, 1, 0, 0];
        const y = Math.round(tr[5] / 2.5) * 2.5;
        const x = tr[4];
        if (!byY.has(y)) byY.set(y, []);
        byY.get(y).push({ x, s: item.str });
      }
      const ys = Array.from(byY.keys()).sort((a, b) => b - a);
      const txt = ys.map(y => byY.get(y).sort((a, b) => a.x - b.x).map(o => o.s).join(' ').replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
      pages.push(txt || '（此页未提取到文字，可能是纯图片扫描页，可改发截图。）');
    }
  } finally {
    try { await doc.destroy(); } catch {}
  }
  return pages;
}

function parseMultipart(buf, contentType) {
  const bm = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(String(contentType || ''));
  if (!bm) throw new InvalidScan('上传格式不正确。');
  const boundary = Buffer.from('--' + (bm[1] || bm[2]).trim());
  const files = [];
  let pos = buf.indexOf(boundary);
  while (pos >= 0) {
    let cur = pos + boundary.length;
    if (buf.subarray(cur, cur + 2).toString() === '--') break;
    if (buf.subarray(cur, cur + 2).toString() === '\r\n') cur += 2;
    const headEnd = buf.indexOf(Buffer.from('\r\n\r\n'), cur);
    if (headEnd < 0) break;
    const head = buf.subarray(cur, headEnd).toString('utf8');
    const nextBoundary = buf.indexOf(boundary, headEnd + 4);
    if (nextBoundary < 0) break;
    const dataEnd = Math.max(headEnd + 4, nextBoundary - 2);
    const disp = /content-disposition:([^\r\n]+)/i.exec(head)?.[1] || '';
    const fnMatch = /filename\*?=(?:UTF-8''|)(?:"([^"]*)"|([^;\r\n]*))/i.exec(disp);
    let filename = '';
    if (fnMatch) {
      filename = fnMatch[1] ?? fnMatch[2] ?? '';
      try { filename = decodeURIComponent(filename); } catch {}
    }
    if (filename) files.push({ name: filename, data: buf.subarray(headEnd + 4, dataEnd) });
    pos = nextBoundary;
  }
  return files;
}

async function scanUploads(filesRaw) {
  // Unpack zip up to 2 levels, matching local behavior
  const unpacked = [];
  let totalBytes = 0;
  function visit(label, data, level) {
    const name = safeName(label);
    const ext = extname(name);
    if (ext === '.zip' || data.length > 4 && data[0] === 0x50 && data[1] === 0x4b && !SUPPORTED.has(ext) && level < 2) {
      if (level >= 2) return;
      for (const item of readZipEntries(data).slice(0, MAX_FILES)) {
        totalBytes += item.data.length;
        if (totalBytes > MAX_UNPACKED) throw new InvalidScan('解压后体积过大，请拆分材料。');
        visit(level === 0 ? name + '/' + item.name : name.split('/').slice(0, level).join('/') + '/' + item.name, item.data, level + 1);
      }
      return;
    }
    if (unpacked.length >= MAX_FILES) return;
    totalBytes += data.length;
    if (totalBytes > MAX_UNPACKED) throw new InvalidScan('上传解压总量过大，请分批处理。');
    if (data.length > 0) unpacked.push({ label, name, ext, data });
  }
  for (const f of filesRaw) {
    if (unpacked.length >= MAX_FILES) break;
    const label = safeName(f.name);
    visit(label, f.data, 0);
  }
  if (!unpacked.length) throw new InvalidScan('未找到可读取的材料。');

  const out = [];
  let totalChars = 0, totalPages = 0;

  for (const item of unpacked) {
    const entry = { name: item.label.slice(0, 120), pages: [], error: '' };
    try {
      if (item.data.length > MAX_UPLOAD) throw new InvalidScan('单个文件超过大小限制，请拆分后重试。');
      if (item.ext === '.zip') throw new InvalidScan('压缩包嵌套层数过多或无法展开，请解压后再传。');
      if (TEXT.has(item.ext)) {
        entry.pages = [decodeText(item.data)];
      } else if (item.ext === '.docx' || item.ext === '.xlsx') {
        entry.pages = [officeText(item.data, item.ext)];
      } else if (item.ext === '.pdf') {
        entry.pages = await pdfPages(item.data);
      } else if (SCAN.has(item.ext)) {
        if (item.ext === '.tif' || item.ext === '.tiff') throw new InvalidScan('TIFF 格式请在本地 Mac 服务版识别，或先转成 PNG/JPG 截图。');
        let img = item.data;
        if (item.ext === '.heic' || item.ext === '.heif') {
          const heicConvert = require('heic-convert');
          img = await heicConvert({ buffer: item.data, format: 'PNG', quality: 1 });
        } else if (item.ext === '.webp') {
          throw new InvalidScan('WebP 图片请另存为 PNG 或 JPG 后再上传识别。');
        }
        entry.pages = [await runOcrQueued(img)];
      } else {
        throw new InvalidScan('暂不支持该文件格式。可上传 TXT、DOCX、PDF、图片（JPG/PNG/HEIC）或粘贴文字。');
      }
      for (const p of entry.pages) {
        totalChars += p.length;
      }
      totalPages += entry.pages.length;
      if (totalChars > MAX_CHARS) throw new InvalidScan('提取文字总量过大，请只保留需要的页面。');
      if (totalPages > MAX_PAGES) throw new InvalidScan('页数过多，请只上传需要的页面。');
    } catch (e) {
      entry.pages = entry.pages || [];
      if (e instanceof InvalidScan) entry.error = e.message;
      else entry.error = '未能完整读取该文件，请转换为清晰的 PDF、图片或纯文本后重试。';
    }
    out.push(entry);
  }
  if (!out.some(f => f.pages.length)) throw new InvalidScan(out[0] && out[0].error || '没有提取到可用文字。');
  return { files: out };
}

module.exports = { scanUploads, parseMultipart, InvalidScan };
