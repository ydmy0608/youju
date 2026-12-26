const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { turn, InvalidTurn, DS_MODEL } = require('./conversation');
const { runEvidence } = require('./evidence');
const { scanUploads, parseMultipart, InvalidScan } = require('./scan');

const PORT = Number(process.env.PORT || 3100);
const API_KEY = String(process.env.SILICONFLOW_API_KEY || '').trim();
const DAILY_LIMIT = Number(process.env.YJ_DAILY_LIMIT || 3000);
const IP_AI_PER_MIN = Number(process.env.YJ_IP_AI_PER_MIN || 30);
const IP_TOOL_PER_MIN = Number(process.env.YJ_IP_TOOL_PER_MIN || 30);
const GLOBAL_MODEL_PER_MIN = Number(process.env.YJ_GLOBAL_MODEL_PER_MIN || 40);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; media-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
};

let indexHtml = '';
try {
  const raw = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  indexHtml = raw.includes('<head>') ? raw.replace('<head>', '<head><meta name="youju-cloud" content="1">') : '<meta name="youju-cloud" content="1">' + raw;
} catch {
  indexHtml = '<!doctype html><meta charset="utf-8"><h1>页面文件缺失</h1>';
}

let dailyDay = '';
let dailyCount = 0;
let modelMinuteHits = [];
const ipHits = new Map();

function todayCn() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

function clientIp(req) {
  const chain = String(req.headers['x-forwarded-for'] || '')
    .split(',')
    .map(s => s.trim())
    .filter(s => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) || (/^[0-9a-f:]+$/i.test(s) && s.includes(':')));
  const xf = chain.length ? chain[chain.length - 1] : '';
  return (xf || req.socket.remoteAddress || 'unknown').slice(0, 64);
}

function rateOk(bucket, ip, limit, windowMs) {
  const now = Date.now();
  const key = bucket + ':' + ip;
  const arr = (ipHits.get(key) || []).filter(t => now - t < windowMs);
  if (arr.length >= limit) {
    ipHits.set(key, arr);
    return false;
  }
  arr.push(now);
  ipHits.set(key, arr);
  if (ipHits.size > 4000) {
    for (const [k, v] of ipHits) {
      if (!v.length || now - v[v.length - 1] > windowMs * 3) ipHits.delete(k);
    }
  }
  return true;
}

function sendJson(res, code, obj) {
  let body = JSON.stringify(obj);
  if (API_KEY) {
    if (body.includes(API_KEY)) body = body.split(API_KEY).join('[已隐藏]');
    const bodyOnly = API_KEY.replace(/[^a-zA-Z0-9]/g, '').slice(2);
    for (const piece of [bodyOnly.slice(0, 20), bodyOnly.slice(bodyOnly.length - 20)]) {
      if (piece.length === 20 && body.includes(piece)) body = body.split(piece).join('[已隐藏]');
    }
  }
  body = body.replace(/\b(?:sk|pk|sf|ak)-[A-Za-z0-9_-]{20,}/g, '[已隐藏]');
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...SECURITY_HEADERS
  });
  res.end(body);
}

function readBodyBuffer(req, limitBytes) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > limitBytes) {
        reject(new Error('too_large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', err => reject(err));
  });
}

async function readJson(req, limitBytes = 128 * 1024) {
  const buf = await readBodyBuffer(req, limitBytes);
  try {
    return JSON.parse(buf.toString('utf8') || '{}');
  } catch {
    throw new InvalidTurn();
  }
}

function sameOrigin(req) {
  if (req.headers['x-youju'] !== 'local') return false;
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const u = new URL(origin);
    const host = String(req.headers.host || '').split(':')[0];
    return u.hostname === host;
  } catch {
    return false;
  }
}

function dailyAllow() {
  const today = todayCn();
  if (today !== dailyDay) { dailyDay = today; dailyCount = 0; }
  if (dailyCount >= DAILY_LIMIT) return false;
  dailyCount += 1;
  return true;
}

function modelBudgetAllow(info) {
  const now = Date.now();
  modelMinuteHits = modelMinuteHits.filter(t => now - t < 60000);
  if (modelMinuteHits.length >= GLOBAL_MODEL_PER_MIN) { if (info) info.reason = 'minute'; return false; }
  if (!dailyAllow()) { if (info) info.reason = 'daily'; return false; }
  modelMinuteHits.push(now);
  return true;
}

async function handleAi(req, res) {
  if (!sameOrigin(req)) return sendJson(res, 403, { error: '请求来源校验未通过，请在本站页面中提问。' });
  if (!API_KEY) return sendJson(res, 503, { error: '云端模型通道暂未就绪，请稍后再试。' });
  if (!rateOk('ai', clientIp(req), IP_AI_PER_MIN, 60000)) {
    return sendJson(res, 429, { error: '提问有点密集，请过几十秒后再试。' });
  }
  let body;
  try {
    body = await readJson(req, 160 * 1024);
  } catch {
    return sendJson(res, 400, { error: '问题内容格式不正确或过长，请缩短后再发送。' });
  }
  const budgetInfo = { reason: '' };
  try {
    const result = await turn(body, API_KEY, () => modelBudgetAllow(budgetInfo));
    console.log('[AI_TURN] ' + JSON.stringify({
      ts: Date.now(), httpStatus: 200, model: result.model,
      qPreview: String((body && body.q) || '').replace(/\d{6,19}/g, '〔已脱敏〕').slice(0, 30),
      school: result.school || '', hasAsk: Boolean(result.ask),
      answerChars: String(result.answer || '').length,
      sources: Array.isArray(result.sources) ? result.sources.length : 0,
      refs: Array.isArray(result.refs) ? result.refs.length : 0,
      seconds: result.seconds
    }));
    return sendJson(res, 200, result);
  } catch (e) {
    if (e && e.code === 'BudgetStop') {
      const reason = budgetInfo.reason === 'daily' ? 'daily' : 'minute';
      console.log('[AI_TURN] ' + JSON.stringify({ ts: Date.now(), httpStatus: 429, result: 'budget_limit', reason }));
      if (reason === 'daily') {
        return sendJson(res, 429, { budget: 'daily', error: '今日云端问答体验额度已用完，您仍可立即使用免模型的「只查校网 / 本机核验」，或下载主帖离线工具版 HTML。' });
      }
      return sendJson(res, 429, { budget: 'minute', error: '当前云端体验使用较集中，请过几十秒再试，或切到免模型的「只查校网 / 本机核验」。' });
    }
    if (e instanceof InvalidTurn) {
      console.log('[AI_TURN] ' + JSON.stringify({ ts: Date.now(), httpStatus: 400, result: 'invalid_input' }));
      return sendJson(res, 400, { error: '请检查问题长度、材料授权和敏感信息。可以分段提问。' });
    }
    const msg = e && e.code === 'Unavailable'
      ? '模型服务暂时繁忙，请点下方「重试」再试一次，或切到本机核验。'
      : '服务临时繁忙，请点「重试」再试一次。';
    return sendJson(res, 503, { error: msg });
  }
}

async function handleEvidence(req, res) {
  if (!sameOrigin(req)) return sendJson(res, 403, { error: '请求来源校验未通过，请在本站页面中查询。' });
  if (!rateOk('ev', clientIp(req), IP_TOOL_PER_MIN, 60000)) {
    return sendJson(res, 429, { error: '查询频率较高，请稍候再试。' });
  }
  let body;
  try {
    body = await readJson(req, 32 * 1024);
  } catch {
    return sendJson(res, 400, { error: '检索关键词格式不正确。' });
  }
  try {
    const result = await runEvidence(body);
    return sendJson(res, 200, result);
  } catch (e) {
    return sendJson(res, 400, { error: '请输入 2 到 160 字的关键词，不要包含手机号、学号、证件号、网址或文件后缀。' });
  }
}

async function handleScan(req, res) {
  if (!sameOrigin(req)) return sendJson(res, 403, { error: '请求来源校验未通过，请在本站页面上传材料。' });
  if (!rateOk('scan', clientIp(req), 20, 60000)) {
    return sendJson(res, 429, { error: '上传太频繁，请稍候再试。' });
  }
  const ctype = String(req.headers['content-type'] || '');
  if (!ctype.includes('multipart/form-data')) {
    return sendJson(res, 400, { error: '请通过文件选择器上传材料。' });
  }
  let buf;
  try {
    buf = await readBodyBuffer(req, 24 * 1024 * 1024);
  } catch {
    return sendJson(res, 400, { error: '文件过大，单个文件请控制在 24MB 以内。' });
  }
  try {
    const files = parseMultipart(buf, ctype).slice(0, 32);
    const result = await scanUploads(files);
    return sendJson(res, 200, result);
  } catch (e) {
    const msg = e instanceof InvalidScan ? e.message : '材料读取失败，请检查文件是否损坏或加密。';
    return sendJson(res, 400, { error: msg });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const pathname = (req.url || '/').split('?')[0];
    if (pathname === '/api/status') {
      return sendJson(res, 200, {
        personal: false,
        models: API_KEY ? ['deepseek-ai/DeepSeek-V4.1-Flash', 'Qwen/Qwen2.5-7B-Instruct'] : [],
        search: 'school',
        evidenceEngines: ['public'],
        evidenceDefault: 'public',
        version: '3.1',
        ocr: true,
        state: 'ready',
        message: '云端完整服务已就绪（模型问答、校站/公开检索、材料解析可用）'
      });
    }
    if (pathname === '/api/ai' && req.method === 'POST') return await handleAi(req, res);
    if (pathname === '/api/evidence' && req.method === 'POST') return await handleEvidence(req, res);
    if (pathname === '/api/scan' && req.method === 'POST') return await handleScan(req, res);
    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: '未找到对应接口。' });
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        ...SECURITY_HEADERS
      });
      res.end(req.method === 'HEAD' ? '' : indexHtml);
      return;
    }
    sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (e) {
    if (!res.headersSent) sendJson(res, 500, { error: '服务临时异常，请稍后重试。' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Youju FULL cloud FunctionWeb listening on 0.0.0.0:' + PORT + ' modelReady=' + Boolean(API_KEY));
});
