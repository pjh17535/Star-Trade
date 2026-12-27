// StarTrade — multi-service Agent site on Arc.
// 8 services, real on-chain USDC payment, deliverable web modal + document + PDF.
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, timingSafeEqual, createHash, createHmac } from 'node:crypto';
import { execFile } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SERVICES, SERVICE_BY_ID, FIELDS, CHAIN, buildMessage } from './config/services.mjs';
import { verifyMessage } from '/root/.openclaw/workspace/projects/startrade-arc/candidate/node_modules/viem/_esm/index.js';
import PDFDocument from '/root/.openclaw/workspace/projects/startrade-arc/candidate/node_modules/pdfkit/js/pdfkit.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const DATA = join(ROOT, 'data');
if (!existsSync(DATA)) mkdirSync(DATA, { recursive: true });

const PORT = 3080;
const HOST = '127.0.0.1';
const PAY_WINDOW_MS = 30 * 60 * 1000;
const MAX_CONCURRENT_AGENTS = 2;
const MAX_QUEUE = 40;
const AGENT_TIMEOUT_MS = 420_000;
const MAX_BODY = 32 * 1024;
const REPORT_MAX_CHARS = 250_000;
const AGENT_MODEL = 'deepseek/deepseek-v4-flash';
const AGENT_THINKING = 'low';

const seller = JSON.parse(readFileSync(join(DATA, 'seller-wallet.json'), 'utf8'));
const PAY_TO = process.env.PAY_TO || seller.address;
const PAY_CONTRACT = process.env.PAY_CONTRACT || null; // optional payment contract
const PUBLIC_BASE = 'https://startrade.0xq.uk';

const db = new DatabaseSync(join(DATA, 'startrade.db'));
db.exec(`
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  token TEXT NOT NULL,
  birth_date TEXT NOT NULL DEFAULT '',
  birth_time TEXT NOT NULL DEFAULT '',
  utc_offset TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  pay_by INTEGER NOT NULL,
  tx_hash TEXT,
  paid_at INTEGER,
  started_at INTEGER,
  finished_at INTEGER,
  report TEXT,
  failure TEXT,
  session_id TEXT,
  ip TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_tx ON orders(tx_hash) WHERE tx_hash IS NOT NULL;
CREATE TABLE IF NOT EXISTS deliverables (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  service_id TEXT NOT NULL,
  wallet TEXT,
  title TEXT,
  lang TEXT,
  content TEXT NOT NULL,
  input_json TEXT,
  meta_json TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_del_wallet ON deliverables(wallet);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  wallet TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS meta (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS nonces (
  wallet TEXT PRIMARY KEY,
  nonce TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
`);
const cols = {
  service_id: 'TEXT', input_json: 'TEXT', wallet: 'TEXT', agent_model: 'TEXT', agent_provider: 'TEXT',
  usage_json: 'TEXT', price_units: 'TEXT', deliverable_id: 'TEXT',
};
for (const [c, t] of Object.entries(cols)) { try { db.exec(`ALTER TABLE orders ADD COLUMN ${c} ${t}`); } catch {} }

const log = (event, meta = {}) => {
  try { appendFileSync(join(DATA, 'events.log'), JSON.stringify({ t: new Date().toISOString(), event, ...meta }) + '\n'); } catch {}
};

// ---------- signed download links ----------
function getSecret() {
  let r = db.prepare("SELECT v FROM meta WHERE k='dl_secret'").get();
  if (!r) {
    const v = randomBytes(32).toString('hex');
    db.prepare("INSERT INTO meta (k,v) VALUES ('dl_secret',?) ON CONFLICT(k) DO NOTHING").run(v);
    r = db.prepare("SELECT v FROM meta WHERE k='dl_secret'").get();
  }
  return r.v;
}
function signDownload(deliverableId, wallet, ttlMs = 7 * 86400 * 1000) {
  const exp = Date.now() + ttlMs;
  const sig = createHmac('sha256', getSecret()).update(`${deliverableId}|${wallet}|${exp}`).digest('hex').slice(0, 32);
  return `${exp}.${sig}`;
}
function verifyDownload(deliverableId, wallet, k) {
  try {
    const [exp, sig] = String(k || '').split('.');
    if (!exp || !sig || Number(exp) < Date.now()) return false;
    const want = createHmac('sha256', getSecret()).update(`${deliverableId}|${wallet}|${exp}`).digest('hex').slice(0, 32);
    return sig.length === want.length && timingSafeEqual(Buffer.from(sig), Buffer.from(want));
  } catch { return false; }
}
function deliverableAccess(req, d, path) {
  const wallet = authWallet(req);
  if (wallet && wallet === d.wallet) return true;
  const k = new URL(req.url, 'http://localhost').searchParams.get('k');
  return verifyDownload(d.id, d.wallet, k);
}
function signedPdfUrl(d) {
  return `/api/deliverables/${d.id}/pdf?k=${signDownload(d.id, d.wallet || '')}`;
}

// ---------- rate limiting ----------
const buckets = new Map();
function rateAllow(ip, kind, max, windowMs) {
  const now = Date.now();
  const key = ip + '|' + kind;
  let arr = buckets.get(key);
  if (!arr) { arr = []; buckets.set(key, arr); }
  while (arr.length && now - arr[0] > windowMs) arr.shift();
  if (arr.length >= max) return false;
  arr.push(now);
  return true;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, arr] of buckets) { if (!arr.length || now - arr[arr.length - 1] > 24 * 3600 * 1000) buckets.delete(k); }
}, 10 * 60 * 1000).unref();

// ---------- validation ----------
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const OFFSET_RE = /^([+-])(\d{2}):(\d{2})$/;
const SYMBOL_RE = /^[A-Z0-9][A-Z0-9.\-]{0,14}$/;

function validDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return false;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || d < 1) return false;
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return d <= days[mo - 1];
}
function parseInput(serviceId, body) {
  const svc = SERVICE_BY_ID[serviceId];
  if (!svc || !body || typeof body !== 'object' || Array.isArray(body)) return { error: 'invalid_body' };
  const input = body.input && typeof body.input === 'object' ? body.input : {};
  const out = {};
  for (const f of svc.input) {
    const raw = input[f];
    if (f === 'birth') {
      const bd = String(raw?.birthDate ?? input.birthDate ?? '');
      const bt = String(raw?.birthTime ?? input.birthTime ?? '');
      const off = String(raw?.utcOffset ?? input.utcOffset ?? '').trim();
      if (!validDate(bd)) return { error: 'invalid_birth_date' };
      if (!TIME_RE.test(bt)) return { error: 'invalid_birth_time' };
      const om = OFFSET_RE.exec(off);
      if (!om) return { error: 'invalid_utc_offset' };
      const mins = (om[1] === '-' ? -1 : 1) * (Number(om[2]) * 60 + Number(om[3]));
      if (Number(om[3]) > 59 || mins < -720 || mins > 840) return { error: 'invalid_utc_offset' };
      out.birth = `${bd} ${bt}`;
      out.birthDate = bd; out.birthTime = bt; out.utcOffset = off;
    } else if (f === 'gender') {
      const g = String(raw ?? input.gender ?? '');
      if (g !== 'male' && g !== 'female') return { error: 'invalid_gender' };
      out.gender = g;
    } else if (f === 'symbol') {
      const sym = String(raw ?? input.symbol ?? '').trim().toUpperCase().replace(/\/.*$/, '').replace(/[-_](USDT|USDC|USD)$/, '');
      if (!SYMBOL_RE.test(sym)) return { error: 'invalid_symbol' };
      out.symbol = sym;
    } else if (f === 'location') {
      const loc = String(raw ?? input.location ?? '').trim().slice(0, 80);
      if (loc.length < 2) return { error: 'invalid_location' };
      out.location = loc;
    } else if (f === 'wish') {
      const w = String(raw ?? input.wish ?? '').trim().slice(0, 500);
      out.wish = w;
    }
  }
  return { input: out };
}

// ---------- chain ----------
let rpcId = 1;
async function rpc(method, params) {
  const res = await fetch(CHAIN.rpc, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: rpcId++, method, params }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error('rpc_http_' + res.status);
  const j = await res.json();
  if (j.error) throw new Error('rpc_error_' + (j.error.code ?? 'unknown'));
  return j.result;
}
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const pad32 = (addr) => '0x' + addr.toLowerCase().replace(/^0x/, '').padStart(64, '0');

async function verifyPayment(txHash, minUnits, waitMs = 0) {
  if (typeof txHash !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(txHash)) return { ok: false, code: 'invalid_tx_hash' };
  let receipt = null;
  const deadline = Date.now() + Math.max(0, waitMs || 0);
  for (;;) {
    try { receipt = await rpc('eth_getTransactionReceipt', [txHash]); } catch { receipt = null; }
    if (receipt) break;
    if (Date.now() >= deadline) return { ok: false, code: 'tx_not_found' };
    await new Promise((r) => setTimeout(r, 2500));
  }
  if (receipt.status !== '0x1') return { ok: false, code: 'tx_failed' };
  const logs = Array.isArray(receipt.logs) ? receipt.logs : [];
  let total = 0n;
  for (const l of logs) {
    if (typeof l.address !== 'string' || l.address.toLowerCase() !== CHAIN.usdc) continue;
    const topics = Array.isArray(l.topics) ? l.topics : [];
    if ((topics[0] || '').toLowerCase() !== TRANSFER_TOPIC) continue;
    if ((topics[2] || '').toLowerCase() !== pad32(PAY_TO)) continue;
    try { total += BigInt(l.data); } catch { continue; }
  }
  if (total >= minUnits) return { ok: true, value: total.toString() };
  return { ok: false, code: 'no_matching_transfer' };
}

// ---------- worker ----------
const queue = [];
let running = 0;
function enqueue(orderId) { if (!queue.includes(orderId)) { queue.push(orderId); pump(); } }
function pump() {
  while (running < MAX_CONCURRENT_AGENTS && queue.length > 0) {
    const id = queue.shift();
    running += 1;
    runAgent(id).catch((e) => log('worker_error', { id, err: String(e).slice(0, 160) })).finally(() => { running -= 1; pump(); });
  }
}
const EXPLORER_API = 'https://explorer.testnet.arc.io/api/v2';
const PAY_SELECTOR = '0xb12137eb';
let reconciling = false;
async function creditOrderFromChain(orderId, txHash, value, via) {
  const upd = db.prepare("UPDATE orders SET status='QUEUED', tx_hash=?, paid_at=? WHERE id=? AND status='AWAITING_PAYMENT'").run(txHash, Date.now(), orderId);
  if (upd.changes === 1) { log('payment_verified', { id: orderId, value: String(value), via }); enqueue(orderId); }
}
async function reconcilePayments() {
  if (!PAY_CONTRACT || reconciling) return;
  reconciling = true;
  try {
    const pend = db.prepare("SELECT id, price_units FROM orders WHERE status='AWAITING_PAYMENT'").all();
    if (!pend.length) return;
    const byRef = new Map(pend.map((o) => ['0x' + createHash('sha256').update(o.id).digest('hex'), o]));
    let url = `${EXPLORER_API}/addresses/${PAY_CONTRACT}/transactions`;
    for (let page = 0; page < 5 && url; page++) {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error('explorer_http_' + res.status);
      const j = await res.json();
      for (const it of j.items || []) {
        if (it.status !== 'ok') continue;
        const raw = (it.raw_input || '').toLowerCase();
        if (!raw.startsWith(PAY_SELECTOR)) continue;
        const ref = '0x' + raw.slice(10, 74);
        const row = byRef.get(ref);
        if (!row) continue;
        const v = await verifyPayment(it.hash, BigInt(row.price_units || 100000n), 15000);
        if (v.ok) { await creditOrderFromChain(row.id, it.hash, v.value, 'OrderPaid'); byRef.delete(ref); }
      }
      const np = j.next_page_params;
      url = np ? `${EXPLORER_API}/addresses/${PAY_CONTRACT}/transactions?` + new URLSearchParams(Object.entries(np).map(([k, v]) => [k, String(v)])).toString() : null;
    }
  } catch (e) {
    log('reconcile_error', { err: String(e).slice(0, 200) });
  } finally { reconciling = false; }
}
setInterval(() => { reconcilePayments().catch(() => {}); }, 15000).unref();

function extractMeta(stdout) {
  try {
    const doc = JSON.parse(stdout);
    const r = doc && doc.result;
    const raw = r && r.meta;
    const m = raw && raw.agentMeta ? raw.agentMeta : raw;
    if (!m || typeof m !== 'object') return {};
    const u = m.usage && typeof m.usage === 'object' ? m.usage : null;
    return {
      model: typeof m.model === 'string' ? m.model : null,
      provider: typeof m.provider === 'string' ? m.provider : null,
      usage: u ? { input: u.input ?? null, output: u.output ?? null, cacheRead: u.cacheRead ?? null, reasoning: u.reasoningTokens ?? null, total: u.total ?? null, costUsd: u.cost && typeof u.cost.total === 'number' ? u.cost.total : null } : null,
    };
  } catch { return {}; }
}
function extractText(stdout) {
  let doc;
  try { doc = JSON.parse(stdout); } catch { return null; }
  if (!doc || typeof doc !== 'object') return null;
  const st = typeof doc.status === 'string' ? doc.status.toLowerCase() : '';
  if (st && !['ok', 'success', 'completed'].includes(st)) return null;
  const cands = [];
  const r = doc.result;
  if (r && typeof r === 'object') cands.push(r.payloads, r.text, r.output);
  cands.push(doc.payloads, doc.text, doc.output);
  for (const c of cands) {
    if (Array.isArray(c)) {
      const texts = c.map((x) => (x && typeof x === 'object' && typeof x.text === 'string' ? x.text : '')).filter(Boolean);
      if (texts.length) return texts.join('\n\n');
    } else if (typeof c === 'string' && c) return c;
  }
  return null;
}

const titleFor = (svc, input, report) => {
  const base = svc.name.zh;
  const subject = (svc.input.includes('symbol') && input.symbol) ? ` · ${input.symbol}` : (input.birthDate ? ` · ${input.birthDate}` : '');
  const first = (report || '').split('\n').map((l) => l.replace(/^#+\s*/, '').trim()).filter(Boolean)[0];
  return `${base}${subject}${first ? ' — ' + first.slice(0, 40) : ''}`;
};

function runAgent(orderId) {
  return new Promise((resolve) => {
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!row) return resolve();
    const svc = SERVICE_BY_ID[row.service_id] || SERVICE_BY_ID.mingli;
    let input = {};
    try { input = JSON.parse(row.input_json || '{}'); } catch {}
    const msg = buildMessage(svc.id, input);
    if (!msg) {
      db.prepare("UPDATE orders SET status='FAILED', finished_at=?, failure='BAD_INPUT' WHERE id=?").run(Date.now(), orderId);
      return resolve();
    }
    const sid = randomUUID();
    db.prepare('UPDATE orders SET status=?, started_at=?, session_id=? WHERE id=?').run('RUNNING', Date.now(), sid, orderId);
    const args = ['agent', '--agent', svc.agent, '--session-id', sid, '--message', msg, '--json', '--model', AGENT_MODEL, '--thinking', AGENT_THINKING];
    execFile('/usr/bin/openclaw', args, { timeout: AGENT_TIMEOUT_MS, maxBuffer: 32 * 1024 * 1024, killSignal: 'SIGKILL' }, (err, stdout) => {
      if (err) {
        log('agent_failed', { id: orderId, service: svc.id, code: err.killed ? 'timeout' : 'exit' });
        db.prepare('UPDATE orders SET status=?, finished_at=?, failure=? WHERE id=?').run('FAILED', Date.now(), err.killed ? 'AGENT_TIMEOUT' : 'AGENT_ERROR', orderId);
        return resolve();
      }
      const meta = extractMeta(stdout);
      const text = extractText(stdout);
      if (!text || !text.trim()) {
        log('agent_empty', { id: orderId, service: svc.id });
        db.prepare('UPDATE orders SET status=?, finished_at=?, failure=? WHERE id=?').run('FAILED', Date.now(), 'EMPTY_REPORT', orderId);
        return resolve();
      }
      const clipped = text.slice(0, REPORT_MAX_CHARS);
      const delId = 'del_' + randomUUID().replace(/-/g, '').slice(0, 16);
      const now = Date.now();
      db.prepare(`INSERT INTO deliverables (id, order_id, service_id, wallet, title, lang, content, input_json, meta_json, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?)`).run(delId, orderId, svc.id, row.wallet || null, titleFor(svc, input, clipped), svc.lang, clipped,
          row.input_json, JSON.stringify({ model: meta.model, provider: meta.provider, usage: meta.usage, service: svc.id }), now);
      db.prepare('UPDATE orders SET status=?, finished_at=?, report=?, failure=NULL, agent_model=?, agent_provider=?, usage_json=?, deliverable_id=? WHERE id=?')
        .run('REPORT_READY', now, clipped, meta.model || null, meta.provider || null, meta.usage ? JSON.stringify(meta.usage) : null, delId, orderId);
      log('agent_ready', { id: orderId, service: svc.id, chars: clipped.length, model: meta.model || 'unknown', provider: meta.provider || 'unknown', usage: meta.usage || null });
      resolve();
    });
  });
}
for (const r of db.prepare("SELECT id FROM orders WHERE status = 'QUEUED'").all()) enqueue(r.id);
reconcilePayments().catch(() => {});

// ---------- pdf ----------
const CJK_FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';
const CJK_FONT_BOLD = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc';
const stripMd = (t) => t
  .replace(/```[\s\S]*?```/g, (m) => m.replace(/```[a-z]*\n?/g, ''))
  .replace(/\*\*(.*?)\*\*/g, '$1').replace(/^#{1,6}\s*/gm, '').replace(/\|/g, ' | ');

function buildPdf(deliverable, svc, input, res, disposition = 'attachment') {
  res.writeHead(200, {
    'content-type': 'application/pdf',
    'content-disposition': `${disposition}; filename="startrade-${deliverable.id}.pdf"`,
    'cache-control': 'no-store',
  });
  const doc = new PDFDocument({ size: 'A4', margins: { top: 64, bottom: 64, left: 56, right: 56 }, info: { Title: deliverable.title || 'StarTrade Report', Author: 'StarTrade' } });
  doc.pipe(res);
  doc.registerFont('cjk', CJK_FONT, 'NotoSansCJKsc-Regular');
  doc.registerFont('cjkb', CJK_FONT_BOLD, 'NotoSansCJKsc-Bold');
  doc.font('cjkb').fontSize(20).fillColor('#1a1205').text('StarTrade', { align: 'left' });
  doc.moveDown(0.2);
  doc.font('cjk').fontSize(10).fillColor('#777').text('Agent delivery document · Arc Testnet · ' + new Date(deliverable.created_at).toISOString().slice(0, 10));
  doc.moveDown(0.8);
  doc.font('cjkb').fontSize(16).fillColor('#111').text(deliverable.title || svc.name.zh);
  doc.moveDown(0.4);
  const meta = [];
  meta.push(`Service: ${svc.name.en} / ${svc.name.zh}`);
  meta.push(`Report language: ${svc.lang === 'zh-Hans' ? '中文' : 'English'}`);
  meta.push(`Order: ${deliverable.order_id}`);
  if (input.symbol) meta.push(`Symbol: ${input.symbol}`);
  if (input.birth) meta.push(`Birth: ${input.birth} (UTC offset ${input.utcOffset || ''})`.trim());
  if (input.location) meta.push(`Location: ${input.location}`);
  doc.font('cjk').fontSize(9).fillColor('#666').text(meta.join('\n'));
  doc.moveDown(0.8);
  doc.moveTo(56, doc.y).lineTo(595 - 56, doc.y).strokeColor('#d9c39a').stroke();
  doc.moveDown(0.8);
  doc.font('cjk').fontSize(10.5).fillColor('#1b1b1b').text(stripMd(deliverable.content || ''), { align: 'left', lineGap: 3 });
  doc.end();
}

// ---------- http helpers ----------
const SECURITY_HEADERS = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store' };
function send(res, status, obj) {
  res.writeHead(status, { ...SECURITY_HEADERS, 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error('too_large'), { code: 413 })); req.destroy(); return; } chunks.push(c); });
    req.on('end', () => { if (!size) return resolve({}); try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(Object.assign(new Error('bad_json'), { code: 400 })); } });
    req.on('error', reject);
  });
}
const clientIp = (req) => (req.headers['cf-connecting-ip'] || req.socket.remoteAddress || '').replace(/^::ffff:/, '');
const tokenEq = (a, b) => { const x = Buffer.from(String(a || '')); const y = Buffer.from(String(b || '')); return x.length === y.length && timingSafeEqual(x, y); };
const normAddr = (a) => (typeof a === 'string' && /^0x[0-9a-fA-F]{40}$/.test(a) ? a.toLowerCase() : null);

function authWallet(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return null;
  const s = db.prepare('SELECT * FROM sessions WHERE token = ?').get(token);
  if (!s || s.expires_at < Date.now()) return null;
  return s.wallet;
}

const publicSvc = (s) => ({
  id: s.id, slot: s.slot, group: s.group, glyph: s.glyph, agent: s.agent,
  name: s.name, tagline: s.tagline, intro: s.intro, features: s.features, principle: s.principle,
  input: s.input, price: { amountBaseUnits: s.price.toString(), decimals: 6, display: (Number(s.price) / 1e6).toString(), asset: 'USDC' },
  lang: s.lang,
});

const orderView = (r) => {
  const svc = SERVICE_BY_ID[r.service_id] || SERVICE_BY_ID.mingli;
  let input = {}; try { input = JSON.parse(r.input_json || '{}'); } catch {}
  return {
    orderId: r.id, serviceId: svc.id, status: r.status,
    input: r.service_id ? input : { birthDate: r.birth_date, birthTime: r.birth_time, utcOffset: r.utc_offset, gender: r.gender },
    createdAt: new Date(r.created_at).toISOString(), payBy: new Date(r.pay_by).toISOString(),
    price: { amountBaseUnits: (r.price_units || svc.price.toString()), decimals: 6, asset: 'USDC', display: (Number(r.price_units || svc.price.toString()) / 1e6).toString() },
    network: CHAIN.caip2, asset: CHAIN.usdc, payTo: PAY_TO, txHash: r.tx_hash || null,
    failure: r.failure || null, deliverableId: r.deliverable_id || null,
    wallet: r.wallet || null,
    orderRef: '0x' + createHash('sha256').update(r.id).digest('hex'),
  };
};

function page(name) {
  return readFileSync(join(ROOT, 'public', name));
}

// ---------- routes ----------
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname;
  try {
    // static
    if (req.method === 'GET' && (path === '/app.js' || path === '/styles.css' || path === '/favicon.svg')) {
      const type = path.endsWith('.js') ? 'application/javascript; charset=utf-8' : path.endsWith('.css') ? 'text/css; charset=utf-8' : 'image/svg+xml';
      res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': type, 'cache-control': 'no-cache' });
      return res.end(page(path.slice(1)));
    }
    if (req.method === 'GET' && (path === '/' || path === '/services' || path === '/wallet' || path === '/whitepaper' || path === '/docs' || path === '/userguide' || path.startsWith('/agent/'))) {
      res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': 'text/html; charset=utf-8' });
      return res.end(page('index.html'));
    }

    if (path === '/api/health') return send(res, 200, { ok: true, queue: queue.length, running, max: MAX_CONCURRENT_AGENTS, services: SERVICES.length });
    if (path === '/api/services') {
      return send(res, 200, { chain: CHAIN, payTo: PAY_TO, payContract: PAY_CONTRACT, base: PUBLIC_BASE, services: SERVICES.map(publicSvc) });
    }

    // ---- auth ----
    if (req.method === 'POST' && path === '/api/auth/nonce') {
      let body; try { body = await readJson(req); } catch (e) { return send(res, e.code || 400, { error: { code: 'bad_request', message: 'Invalid body.' } }); }
      const wallet = normAddr(body.address);
      if (!wallet) return send(res, 400, { error: { code: 'invalid_address', message: 'Invalid wallet address.' } });
      const nonce = randomBytes(16).toString('hex');
      db.prepare('INSERT INTO nonces (wallet, nonce, created_at) VALUES (?,?,?) ON CONFLICT(wallet) DO UPDATE SET nonce=excluded.nonce, created_at=excluded.created_at').run(wallet, nonce, Date.now());
      return send(res, 200, { nonce, message: `StarTrade wants you to sign in with your wallet:\n${wallet}\n\nNonce: ${nonce}` });
    }
    if (req.method === 'POST' && path === '/api/auth/verify') {
      let body; try { body = await readJson(req); } catch (e) { return send(res, e.code || 400, { error: { code: 'bad_request', message: 'Invalid body.' } }); }
      const wallet = normAddr(body.address);
      if (!wallet || typeof body.signature !== 'string') return send(res, 400, { error: { code: 'invalid_request', message: 'Address and signature are required.' } });
      const n = db.prepare('SELECT * FROM nonces WHERE wallet = ?').get(wallet);
      if (!n || Date.now() - n.created_at > 10 * 60 * 1000) { log('auth_failed', { code: 'nonce_expired' }); return send(res, 400, { error: { code: 'nonce_expired', message: 'Sign-in request expired. Try again.' } }); }
      const message = `StarTrade wants you to sign in with your wallet:\n${wallet}\n\nNonce: ${n.nonce}`;
      let valid = false;
      try { valid = await verifyMessage({ address: wallet, message, signature: body.signature }); } catch { valid = false; }
      if (!valid) { log('auth_failed', { code: 'bad_signature' }); return send(res, 401, { error: { code: 'bad_signature', message: 'Signature verification failed.' } }); }
      db.prepare('DELETE FROM nonces WHERE wallet = ?').run(wallet);
      const token = randomBytes(32).toString('hex');
      db.prepare('INSERT INTO sessions (token, wallet, created_at, expires_at) VALUES (?,?,?,?)').run(token, wallet, Date.now(), Date.now() + 30 * 86400 * 1000);
      return send(res, 200, { token, wallet });
    }
    if (req.method === 'GET' && path === '/api/me') {
      const wallet = authWallet(req);
      if (!wallet) return send(res, 401, { error: { code: 'unauthorized', message: 'Connect and sign in with your wallet.' } });
      const dels = db.prepare('SELECT id, order_id, service_id, title, lang, created_at, length(content) AS chars FROM deliverables WHERE wallet = ? ORDER BY created_at DESC LIMIT 200').all(wallet)
        .map((x) => ({ ...x, pdfUrl: signedPdfUrl({ id: x.id, wallet }) }));
      const orders = db.prepare('SELECT * FROM orders WHERE wallet = ? ORDER BY created_at DESC LIMIT 200').all(wallet);
      const totalPaid = orders.filter((o) => o.paid_at).reduce((s, o) => s + Number(BigInt(o.price_units || '0')), 0);
      let balances = null;
      try {
        const [nativeHex, usdcHex] = await Promise.all([
          rpc('eth_getBalance', [wallet, 'latest']),
          rpc('eth_call', [{ to: CHAIN.usdc, data: '0x70a08231' + wallet.replace(/^0x/, '').padStart(64, '0') }, 'latest']),
        ]);
        balances = { native: BigInt(nativeHex).toString(), usdc: BigInt(usdcHex || '0x0').toString(), token: 'USDC', decimals: 6 };
      } catch {}
      return send(res, 200, { wallet, deliverables: dels, orders: orders.map(orderView), stats: { orders: orders.length, deliverables: dels.length, totalPaidUnits: String(totalPaid) }, balances });
    }
    if (req.method === 'POST' && path === '/api/me/claim') {
      const wallet = authWallet(req);
      if (!wallet) return send(res, 401, { error: { code: 'unauthorized', message: 'Connect and sign in with your wallet.' } });
      let body; try { body = await readJson(req); } catch (e) { return send(res, e.code || 400, { error: { code: 'bad_request', message: 'Invalid body.' } }); }
      const orderId = typeof body.orderId === 'string' ? body.orderId : '';
      const token = typeof body.token === 'string' ? body.token : '';
      const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      if (!row || !tokenEq(token, row.token)) return send(res, 404, { error: { code: 'not_found', message: 'Order not found.' } });
      if (row.wallet && row.wallet !== wallet) return send(res, 409, { error: { code: 'claimed', message: 'This order is linked to another wallet.' } });
      db.prepare('UPDATE orders SET wallet = ? WHERE id = ?').run(wallet, orderId);
      db.prepare('UPDATE deliverables SET wallet = ? WHERE order_id = ?').run(wallet, orderId);
      return send(res, 200, { ok: true });
    }

    // ---- orders ----
    if (req.method === 'POST' && path === '/api/orders') {
      const ip = clientIp(req);
      if (!rateAllow(ip, 'order_hour', 20, 3600_000) || !rateAllow(ip, 'order_day', 60, 86400_000)) {
        return send(res, 429, { error: { code: 'rate_limited', message: 'Too many orders from this address. Try again later.' } });
      }
      let body; try { body = await readJson(req); } catch (e) { return send(res, e.code || 400, { error: { code: 'bad_request', message: 'Invalid body.' } }); }
      const svc = SERVICE_BY_ID[body.serviceId];
      if (!svc) return send(res, 400, { error: { code: 'invalid_service', message: 'Unknown service.' } });
      const parsed = parseInput(svc.id, body);
      if (parsed.error) return send(res, 400, { error: { code: parsed.error, message: 'Check the input fields.' } });
      const wallet = body.wallet ? normAddr(body.wallet) : null;
      const now0 = Date.now();
      db.prepare("UPDATE orders SET status='EXPIRED' WHERE status='AWAITING_PAYMENT' AND pay_by < ?").run(now0);
      const working = db.prepare("SELECT COUNT(*) AS n FROM orders WHERE status IN ('QUEUED','RUNNING')").get().n;
      if (working >= MAX_QUEUE) return send(res, 429, { error: { code: 'busy', message: 'The service queue is full. Try again shortly.' } });
      const openUnpaid = db.prepare("SELECT COUNT(*) AS n FROM orders WHERE status='AWAITING_PAYMENT' AND pay_by >= ?").get(now0).n;
      if (openUnpaid >= 300) return send(res, 429, { error: { code: 'busy', message: 'Too many open orders right now. Try again shortly.' } });
      const dayStart = new Date(); dayStart.setUTCHours(0, 0, 0, 0);
      const runsToday = db.prepare('SELECT COUNT(*) AS n FROM orders WHERE paid_at IS NOT NULL AND paid_at >= ?').get(dayStart.getTime()).n;
      if (runsToday >= 400) return send(res, 429, { error: { code: 'daily_cap', message: 'Daily capacity reached. Try again tomorrow (UTC).' } });
      const id = 'ord_' + randomBytes(9).toString('hex');
      const token = randomBytes(24).toString('hex');
      db.prepare(`INSERT INTO orders (id, token, service_id, input_json, wallet, status, created_at, pay_by, ip, price_units, birth_date, birth_time, utc_offset, gender)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, token, svc.id, JSON.stringify(parsed.input), wallet, 'AWAITING_PAYMENT', now0, now0 + PAY_WINDOW_MS, ip,
          svc.price.toString(), parsed.input.birthDate || '', parsed.input.birthTime || '', parsed.input.utcOffset || '', parsed.input.gender || '');
      log('order_created', { id, service: svc.id });
      const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
      return send(res, 201, { ...orderView(row), token });
    }

    const om = /^\/api\/orders\/(ord_[a-f0-9]{18})(?:\/(tx|deliverable(?:\/pdf)?))?$/.exec(path);
    if (om) {
      const id = om[1], action = om[2];
      const auth = req.headers.authorization || '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
      const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
      if (!row || !tokenEq(token, row.token)) return send(res, 404, { error: { code: 'not_found', message: 'Order not found.' } });
      if (req.method === 'GET' && !action) return send(res, 200, orderView(row));
      if (req.method === 'GET' && action && action.startsWith('deliverable')) {
        if (row.status !== 'REPORT_READY' || !row.deliverable_id) return send(res, 409, { error: { code: 'not_ready', message: 'Deliverable is not ready.' }, status: row.status });
        const d = db.prepare('SELECT * FROM deliverables WHERE id = ?').get(row.deliverable_id);
        if (!d) return send(res, 404, { error: { code: 'not_found', message: 'Deliverable missing.' } });
        const svc = SERVICE_BY_ID[d.service_id];
        let dInput = {}; try { dInput = JSON.parse(d.input_json || '{}'); } catch {}
        if (action === 'deliverable/pdf') return buildPdf(d, svc, dInput, res);
        let input = {}; try { input = JSON.parse(d.input_json || '{}'); } catch {}
        let meta = {}; try { meta = JSON.parse(d.meta_json || '{}'); } catch {}
        return send(res, 200, {
          id: d.id, orderId: d.order_id, serviceId: d.service_id, title: d.title, lang: d.lang,
          content: d.content, input, createdAt: new Date(d.created_at).toISOString(),
          model: meta.model || null, provider: meta.provider || null,
          pdfUrl: signedPdfUrl(d),
          service: { id: svc.id, name: svc.name, lang: svc.lang },
          notes: ['Generated by a live AI agent for this order. Not reviewed by a human; not financial advice.'],
        });
      }
      if (req.method === 'POST' && action === 'tx') {
        if (row.status !== 'AWAITING_PAYMENT') return send(res, 409, { error: { code: 'already_paid', message: 'This order is already past payment.' }, status: row.status });
        if (Date.now() > row.pay_by) {
          db.prepare("UPDATE orders SET status='EXPIRED' WHERE id=?").run(id);
          return send(res, 409, { error: { code: 'expired', message: 'The payment window expired.' } });
        }
        if (!rateAllow(clientIp(req), 'verify_10m', 30, 600_000)) return send(res, 429, { error: { code: 'rate_limited', message: 'Too many payment submissions. Try again later.' } });
        let body; try { body = await readJson(req); } catch (e) { return send(res, e.code || 400, { error: { code: 'bad_request', message: 'Invalid body.' } }); }
        const txHash = typeof body?.txHash === 'string' ? body.txHash.toLowerCase() : '';
        const used = db.prepare('SELECT id FROM orders WHERE tx_hash = ?').get(txHash);
        if (used && used.id !== id) return send(res, 409, { error: { code: 'tx_already_used', message: 'This transaction was already used.' } });
        const need = BigInt(row.price_units || SERVICE_BY_ID[row.service_id]?.price || 100000n);
        const v = await verifyPayment(txHash, need, 45000);
        if (!v.ok) { log('payment_rejected', { id, code: v.code }); return send(res, 402, { error: { code: v.code, message: 'Payment could not be verified on Arc.' } }); }
        let upd;
        try { upd = db.prepare("UPDATE orders SET status='QUEUED', tx_hash=?, paid_at=? WHERE id=? AND status='AWAITING_PAYMENT'").run(txHash, Date.now(), id); }
        catch { return send(res, 409, { error: { code: 'tx_already_used', message: 'This transaction was already used.' } }); }
        if (upd.changes === 1) { log('payment_verified', { id, value: v.value }); enqueue(id); }
        return send(res, 200, orderView(db.prepare('SELECT * FROM orders WHERE id = ?').get(id)));
      }
    }

    const dm = /^\/api\/deliverables\/(del_[a-f0-9]{16})(\/pdf)?$/.exec(path);
    if (dm && req.method === 'GET') {
      const d = db.prepare('SELECT * FROM deliverables WHERE id = ?').get(dm[1]);
      if (!d) return send(res, 404, { error: { code: 'not_found', message: 'Deliverable not found.' } });
      if (!deliverableAccess(req, d, path)) return send(res, 401, { error: { code: 'unauthorized', message: 'Sign in with the owning wallet.' } });
      const svc = SERVICE_BY_ID[d.service_id];
      let input = {}; try { input = JSON.parse(d.input_json || '{}'); } catch {}
      if (dm[2] === '/pdf') { const inline = new URL(req.url, 'http://localhost').searchParams.get('inline') === '1'; return buildPdf(d, svc, input, res, inline ? 'inline' : 'attachment'); }
      let meta = {}; try { meta = JSON.parse(d.meta_json || '{}'); } catch {}
      return send(res, 200, { id: d.id, orderId: d.order_id, serviceId: d.service_id, title: d.title, lang: d.lang, content: d.content, input, createdAt: new Date(d.created_at).toISOString(), model: meta.model || null, provider: meta.provider || null, pdfUrl: signedPdfUrl(d), service: { id: svc.id, name: svc.name, lang: svc.lang } });
    }

    if (req.method === 'GET' && path === '/deploy') {
      res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': 'text/html; charset=utf-8' });
      return res.end(page('deploy.html'));
    }
    if (req.method === 'GET' && path === '/api/deploy/spec') {
      const abi = JSON.parse(readFileSync(join(ROOT, '..', 'contracts', 'StarTradePay.abi.json'), 'utf8'));
      const bytecode = readFileSync(join(ROOT, '..', 'contracts', 'StarTradePay.bytecode.txt'), 'utf8').trim();
      return send(res, 200, {
        chain: CHAIN, usdc: CHAIN.usdc, bytecode, abi,
        selectors: { setPrice: '0x6a00670b', pay: '0xb12137eb', transferOwnership: '0xf2fde38b' },
        deployed: PAY_CONTRACT || null,
        slots: SERVICES.map((s) => ({ slot: s.slot, id: s.id, price: s.price.toString() })),
        treasury: PAY_TO,
      });
    }
    // legacy single-page route
    if (req.method === 'GET' && path === '/index.html') { res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': 'text/html; charset=utf-8' }); return res.end(page('index.html')); }

    return send(res, 404, { error: { code: 'not_found', message: 'No such route.' } });
  } catch (e) {
    log('handler_error', { path, err: String(e && e.stack ? e.stack : e).slice(0, 300) });
    try { if (!res.headersSent) return send(res, 500, { error: { code: 'internal', message: 'Service error.' } }); } catch {}
  }
});

rpc('eth_chainId', []).then((c) => log('boot', { chainIdOk: c === '0x' + CHAIN.id.toString(16), queue: queue.length, running, services: SERVICES.length })).catch(() => log('boot', { chainIdOk: false }));
server.listen(PORT, HOST, () => console.log('startrade-web listening on ' + HOST + ':' + PORT + ' payTo=' + PAY_TO + ' services=' + SERVICES.length));
