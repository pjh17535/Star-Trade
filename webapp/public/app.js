// StarTrade frontend — hash-free SPA with History API routes.
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const state = {
  lang: localStorage.getItem('st_lang') || 'en',
  services: [], chain: null, payTo: null, payContract: null, base: '',
  wallet: localStorage.getItem('st_wallet') || null, token: localStorage.getItem('st_token') || null, me: null,
  route: location.pathname,
};

// ---------- i18n ----------
const T = {
  en: {
    nav: ['Home', 'Services', 'My Destiny', 'Whitepaper', 'Docs'],
    heroKicker: 'AI Agents · On-chain settlement · Arc',
    heroTitle1: 'Guidance from', heroTitle2: 'eight AI agents',
    heroLead: 'StarTrade is a marketplace of specialised AI agents — BaZi fortune, market analysis, Western astrology, trading signals. Pay once on Arc, receive a polished report you can keep.',
    explore: 'Explore services', connect: 'Connect wallet', connected: 'Connected',
    homeServices: 'Choose a service', homeServicesSub: 'Hover to preview · click to open',
    zhZone: 'Eastern arts · 4 services', enZone: 'Western sky · 4 services',
    price: 'Price', open: 'Open', perReading: 'per reading',
    servicesTitle: 'The eight agents', servicesSub: 'What each agent does, how it works, and what it needs from you',
    inputNeeded: 'Input needed', features: 'What you get', how: 'How it works', deliverableLang: 'Report language',
    walletTitle: 'My Destiny', walletSub: 'Your connected wallet, balances, activity and delivered documents',
    notConnected: 'No wallet connected', notConnectedSub: 'Connect a wallet and sign a message to open your personal page. Signing is free and does not send a transaction.',
    connectBtn: 'Connect wallet', disconnect: 'Disconnect', copyAddress: 'Copy address', copied: 'Address copied',
    statsOrders: 'Orders', statsDocs: 'Documents', statsPaid: 'Paid', statsAddress: 'Address',
    balanceUsdc: 'USDC balance', balanceNative: 'Native (gas)',
    activity: 'Activity', documents: 'Delivered documents', noActivity: 'No orders yet. Pick a service from the home page.',
    noDocs: 'Delivered documents will appear here.',
    viewDoc: 'Open', download: 'Download', downloadPdf: 'Download PDF', openLink: 'Open document', copy: 'Copy', copied: 'Copied',
    back: 'Back to home', backToService: 'Back to service',
    createOrder: 'Create order & pay', creating: 'Creating order…', paying: 'Waiting for wallet…', verifying: 'Verifying payment…',
    orderCreated: 'Order created. Confirm the payment in your wallet.', payTitle: 'Pay with your wallet', payAmount: 'Amount',
    payTo: 'Pay to', payManual: 'Or send USDC manually to this address and paste the transaction hash',
    txHash: 'Transaction hash', verify: 'Verify payment', verified: 'Payment verified. Your report is being prepared…',
    generating: 'The agent is working on your report', queued: 'Queued', running: 'Generating…', ready: 'Ready', failed: 'Failed', expired: 'Expired',
    viewDeliverable: 'View deliverable', autoOpen: 'Your deliverable is ready', newOrder: 'Order another',
    svcPick: 'Service', priceLabel: 'Price', paid: 'Paid', network: 'Network',
    language: '中文', walletNoWallet: 'No browser wallet found. Install MetaMask or another EIP-1193 wallet, or send USDC manually and paste the hash.',
    signPrompt: 'Sign the message in your wallet to open your personal page.', signing: 'Waiting for signature…',
    whitepaperTitle: 'Whitepaper', whitepaperSub: 'StarTrade on Arc — architecture, settlement and agent delivery',
    docsTitle: 'Documents & links', docsSub: 'Whitepaper, repository, contract addresses and the user guide',
    userguideTitle: 'User guide',
    txSubmitted: 'Transaction submitted. Verifying…',
    fieldBirthDate: 'Birth date', fieldBirthTime: 'Birth time (24h, HH:MM)', fieldUtcOffset: 'UTC offset', fieldGender: 'Gender',
    fieldSymbol: 'Symbol', fieldLocation: 'Birth city, country', fieldWish: 'Message',
    male: 'Male', female: 'Female', optional: 'optional',
    fieldYear: 'Year', fieldMonth: 'Month', fieldDay: 'Day', fieldHour: 'Hour', fieldMinute: 'Minute',
    hintBirthDate: 'Digits only — e.g. 1990 / 08 / 15', hintBirthTime: '24-hour clock, no AM/PM', hintUtcOffset: 'Time zone of the birthplace',
    hintSymbol: 'e.g. BTC, ETH, SOL', hintLocation: 'City, Country', hintWish: 'Up to 500 characters',
    errBirthDate: 'Enter a valid birth date (year 1900–2100).', errBirthTime: 'Enter birth time as 24-hour HH:MM (e.g. 14:30).',
    errGender: 'Select gender.', errSymbol: 'Enter a coin symbol, e.g. BTC.', errLocation: 'Enter birth city and country.',
    usdcNeeded: 'You need Arc Testnet USDC (also used for gas).',
    willAppearInDestiny: 'If the payment already went through, the deliverable will appear in My Destiny automatically once the chain confirms.',
    connectFirst: 'Connect and sign in with your wallet first.',
  },
  zh: {
    nav: ['首页', '服务', '我的命盘', '白皮书', '文档'],
    heroKicker: 'AI 智能体 · 链上结算 · Arc',
    heroTitle1: '来自八位', heroTitle2: 'AI 命理与市场顾问',
    heroLead: 'StarTrade 是专业 AI 智能体市场——八字命理、行情分析、西占星盘、交易信号。在 Arc 上支付一次，获得一份可长期保存的精致报告。',
    explore: '浏览服务', connect: '连接钱包', connected: '已连接',
    homeServices: '选择服务', homeServicesSub: '悬停预览 · 点击进入',
    zhZone: '东方玄学 · 4 项服务', enZone: '西方星象 · 4 项服务',
    price: '价格', open: '进入', perReading: '每次解读',
    servicesTitle: '八项智能体服务', servicesSub: '每项服务做什么、如何实现、需要哪些输入',
    inputNeeded: '所需输入', features: '交付内容', how: '实现原理', deliverableLang: '报告语言',
    walletTitle: '我的命盘', walletSub: '钱包状态、余额、交互记录与交付文档',
    notConnected: '尚未连接钱包', notConnectedSub: '连接钱包并签名即可打开个人页面。签名免费，不会发起交易。',
    connectBtn: '连接钱包', disconnect: '断开连接', copyAddress: '复制地址', copied: '地址已复制',
    statsOrders: '订单数', statsDocs: '文档数', statsPaid: '已支付', statsAddress: '地址',
    balanceUsdc: 'USDC 余额', balanceNative: '原生币（gas）',
    activity: '交互记录', documents: '交付文档', noActivity: '暂无订单。请从首页选择一项服务。',
    noDocs: '交付的文档会显示在这里。',
    viewDoc: '打开', download: '下载', downloadPdf: '下载 PDF', openLink: '打开文档', copy: '复制', copied: '已复制',
    back: '返回首页', backToService: '返回服务',
    createOrder: '创建订单并支付', creating: '正在创建订单…', paying: '等待钱包确认…', verifying: '正在验证支付…',
    orderCreated: '订单已创建，请在钱包中确认支付。', payTitle: '使用钱包支付', payAmount: '金额',
    payTo: '收款地址', payManual: '或手动向该地址转入 USDC，然后粘贴交易哈希',
    txHash: '交易哈希', verify: '验证支付', verified: '支付已验证，报告正在生成…',
    generating: '智能体正在生成报告', queued: '排队中', running: '生成中…', ready: '已完成', failed: '失败', expired: '已过期',
    viewDeliverable: '查看交付物', autoOpen: '交付物已生成', newOrder: '再次下单',
    svcPick: '服务', priceLabel: '价格', paid: '已支付', network: '网络',
    language: 'EN', walletNoWallet: '未检测到浏览器钱包。请安装 MetaMask 或其他 EIP-1193 钱包，或手动转账后粘贴交易哈希。',
    signPrompt: '请在钱包中签名以打开个人页面。', signing: '等待签名…',
    whitepaperTitle: '白皮书', whitepaperSub: 'StarTrade on Arc — 架构、结算与智能体交付',
    docsTitle: '文档与链接', docsSub: '白皮书、代码仓库、合约地址与使用文档',
    userguideTitle: '使用文档',
    txSubmitted: '交易已提交，正在验证…',
    fieldBirthDate: '出生日期', fieldBirthTime: '出生时间（24 小时制，HH:MM）', fieldUtcOffset: 'UTC 时区偏移', fieldGender: '性别',
    fieldSymbol: '币种代码', fieldLocation: '出生城市、国家', fieldWish: '留言内容',
    male: '男', female: '女', optional: '可选',
    fieldYear: '年', fieldMonth: '月', fieldDay: '日', fieldHour: '时', fieldMinute: '分',
    hintBirthDate: '只填数字，如 1990 / 08 / 15', hintBirthTime: '24 小时制，无上午下午', hintUtcOffset: '出生地所在时区',
    hintSymbol: '如 BTC、ETH、SOL', hintLocation: '城市、国家', hintWish: '最多 500 字',
    errBirthDate: '请填写有效的出生日期（年份 1900–2100）。', errBirthTime: '出生时间请填 24 小时制 HH:MM，例如 14:30。',
    errGender: '请选择性别。', errSymbol: '请填写币种代码，如 BTC。', errLocation: '请填写出生城市和国家。',
    usdcNeeded: '需要 Arc 测试网 USDC（同时用作 gas）。',
    willAppearInDestiny: '若付款已经上链，交付物会在链上确认后自动出现在 My Destiny，无需停留等待。',
    connectFirst: '请先连接钱包并完成签名登录。',
  },
};
const t = (k) => (T[state.lang] && T[state.lang][k] !== undefined ? T[state.lang][k] : T.en[k] ?? k);
const L = (obj) => (obj && typeof obj === 'object' ? (obj[state.lang] ?? obj.en ?? obj.zh) : obj);

const GLYPHS = { qian: '☰', kan: '☵', li: '☲', kun: '☷', aries: '♈', leo: '♌', scorpio: '♏', pisces: '♓' };

// ---------- api ----------
async function api(method, path, { token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (token || state.token) headers.authorization = 'Bearer ' + (token || state.token);
  const res = await fetch(path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, cache: 'no-store' });
  const text = await res.text();
  let json = {};
  try { json = text ? JSON.parse(text) : {}; } catch { json = { error: { code: 'bad_response', message: 'Unreadable response.' } }; }
  if (!res.ok) { const e = new Error(json?.error?.message || 'Error ' + res.status); e.code = json?.error?.code; e.status = res.status; e.data = json; throw e; }
  return json;
}
let toastTimer;
function toast(msg) {
  let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = msg; clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), 3200);
}

// ---------- wallet ----------
const eth = () => window.ethereum;
function short(a) { return a ? a.slice(0, 6) + '…' + a.slice(-4) : ''; }
async function ensureChain() {
  const e = eth(); if (!e) throw new Error(t('walletNoWallet'));
  const chainId = '0x' + state.chain.id.toString(16);
  const cur = await e.request({ method: 'eth_chainId' });
  if (cur.toLowerCase() === chainId) return;
  try { await e.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] }); }
  catch (err) {
    if (!err || err.code !== 4902) throw err;
    await e.request({ method: 'wallet_addEthereumChain', params: [{
      chainId, chainName: state.chain.name,
      nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 18 },
      rpcUrls: [state.chain.rpc], blockExplorerUrls: [state.chain.explorer],
    }] });
  }
}
async function connectWallet({ silent = false } = {}) {
  const e = eth();
  if (!e) { if (!silent) toast(t('walletNoWallet')); return false; }
  const [addr] = await e.request({ method: 'eth_requestAccounts' });
  if (!addr) return false;
  const next = addr.toLowerCase();
  // A session token belongs to exactly one wallet. Switching accounts must drop the old
  // token and ask for a fresh signature, otherwise the previous wallet's history is shown.
  if (state.wallet !== next || (state.me && String(state.me.wallet || '').toLowerCase() !== next)) {
    state.token = null; state.me = null;
    localStorage.removeItem('st_token');
  }
  state.wallet = next;
  localStorage.setItem('st_wallet', state.wallet);
  await refreshMe();
  if (!state.me) {
    state.token = null; localStorage.removeItem('st_token');
    try {
      const { nonce, message } = await api('POST', '/api/auth/nonce', { body: { address: state.wallet } });
      const signature = await e.request({ method: 'personal_sign', params: [message, addr] });
      const r = await api('POST', '/api/auth/verify', { body: { address: state.wallet, signature } });
      state.token = r.token; localStorage.setItem('st_token', r.token);
      await refreshMe();
    } catch (err) { if (!silent) toast(err.message || 'Sign-in failed'); }
  }
  return !!state.me;
}
async function refreshMe() {
  if (!state.token) { state.me = null; return; }
  try {
    const me = await api('GET', '/api/me');
    const meWallet = String(me.wallet || '').toLowerCase();
    if (state.wallet && meWallet !== state.wallet) {
      // Stale token from a different wallet: discard it instead of showing foreign data.
      state.me = null; state.token = null; localStorage.removeItem('st_token');
      return;
    }
    if (meWallet) { state.wallet = meWallet; localStorage.setItem('st_wallet', meWallet); }
    state.me = me;
  }
  catch (e) {
    state.me = null;
    if (e && e.status === 401) { state.token = null; localStorage.removeItem('st_token'); }
  }
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    ta.remove(); return ok;
  }
}
function disconnect() {
  state.wallet = null; state.token = null; state.me = null;
  localStorage.removeItem('st_wallet'); localStorage.removeItem('st_token');
  render();
}
function walletButton() {
  if (state.wallet && state.me) {
    return `<details class="wmenu">
      <summary class="wbtn connected" title="${esc(state.wallet)}">● ${short(state.wallet)} <span class="caret">▾</span></summary>
      <div class="wmenu-pop">
        <div class="wmenu-addr mono">${esc(state.wallet)}</div>
        <button type="button" data-act="copy-wallet">${t('copyAddress')}</button>
        <button type="button" data-act="wallet">${t('walletTitle')}</button>
        <button type="button" data-act="disconnect" class="danger">${t('disconnect')}</button>
      </div>
    </details>`;
  }
  return `<button class="wbtn" data-act="connect">${t('connect')}</button>`;
}

// ---------- markdown ----------
function md(src) {
  const lines = String(src || '').replace(/\r/g, '').split('\n');
  let html = '', inTable = false, inCode = false, list = false;
  const inline = (s) => esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  const closeList = () => { if (list) { html += '</ul>'; list = false; } };
  const closeTable = () => { if (inTable) { html += '</table>'; inTable = false; } };
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (/^```/.test(line)) { inCode = !inCode; closeList(); closeTable(); html += inCode ? '<pre><code>' : '</code></pre>'; continue; }
    if (inCode) { html += esc(line) + '\n'; continue; }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const next = lines[i + 1] || '';
      if (/^\s*\|[\s:|-]+\|\s*$/.test(next)) { closeList(); if (!inTable) { html += '<table><thead><tr>' + cells.map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>'; inTable = true; } i++; continue; }
      if (!inTable) { closeList(); html += '<table><tbody>'; inTable = true; }
      html += '<tr>' + cells.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>'; continue;
    } else closeTable();
    if (/^\s*[-*•]\s+/.test(line)) { if (!list) { html += '<ul>'; list = true; } html += '<li>' + inline(line.replace(/^\s*[-*•]\s+/, '')) + '</li>'; continue; }
    closeList();
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) { const n = Math.min(h[1].length, 3); html += `<h${n}>${inline(h[2])}</h${n}>`; continue; }
    if (/^\s*(---|___|\*\*\*)\s*$/.test(line)) { html += '<hr/>'; continue; }
    if (!line.trim()) { html += ''; continue; }
    html += '<p>' + inline(line) + '</p>';
  }
  closeList(); closeTable();
  return html;
}

// ---------- modal ----------
let modalState = null;
function closeModal() { modalState = null; $('#modal-root').innerHTML = ''; document.body.style.overflow = ''; }
function openDeliverableModal(d, { auto = false } = {}) {
  modalState = { ...d };
  const svc = state.services.find((s) => s.id === d.serviceId);
  const svcName = svc ? L(svc.name) : d.serviceId;
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-back" data-close="1">
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-head">
        <div class="seal">${GLYPHS[svc?.glyph] || '✦'}</div>
        <div style="flex:1">
          <h3>${esc(d.title || svcName)}</h3>
          <div class="meta">${esc(svcName)} · ${new Date(d.createdAt).toLocaleString()} · ${d.lang === 'zh-Hans' ? '中文' : 'English'}${d.model ? ' · ' + esc(d.model) : ''}${auto ? ' · ' + t('autoOpen') : ''}</div>
        </div>
      </div>
      <div class="modal-body"><div class="report-md">${md(d.content)}</div></div>
      <div class="modal-foot">
        <a class="btn primary" href="${esc(d.pdfUrl || ('/api/deliverables/' + d.id + '/pdf'))}" target="_blank" rel="noopener">${t('downloadPdf')}</a>
        <button class="btn ghost" data-act="copy-report">${t('copy')}</button>
        <button class="btn ghost" data-act="close-modal">✕</button>
      </div>
    </div>
  </div>`;
  document.body.style.overflow = 'hidden';
  $('.modal-back').addEventListener('click', (e) => { if (e.target.dataset.close) closeModal(); });
  $('[data-act="close-modal"]').addEventListener('click', closeModal);
  $('[data-act="copy-report"]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(modalState.content); toast(t('copied')); } catch { toast('Copy failed'); }
  });
}

// ---------- visuals ----------
const cornerNode = (svc, glyph, x, y, stroke, fill) => `
    <g class="corner-svc" data-svc="${svc.id}" transform="translate(${x} ${y})">
      <circle r="46" fill="rgba(9,15,26,.92)" stroke="${stroke}" stroke-width="1.6"/>
      <circle class="halo" r="46" fill="none" stroke="${stroke}" stroke-width="1" opacity=".0"/>
      <text y="6" text-anchor="middle" font-size="38" fill="${fill}" font-family="serif">${glyph}</text>
      <text y="70" text-anchor="middle" font-size="15" fill="#e9eef7" font-family="sans-serif" font-weight="600">${esc(L(svc.name))}</text>
      <text y="90" text-anchor="middle" font-size="12" fill="#8fa0b8" font-family="sans-serif">${esc(svc.price.display)} USDC · click</text>
    </g>`;

const baguaSvg = () => `
<svg viewBox="0 0 400 390" xmlns="http://www.w3.org/2000/svg" aria-label="Bagua">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#e8b14b" stop-opacity=".3"/><stop offset="70%" stop-color="#e8b14b" stop-opacity=".04"/><stop offset="100%" stop-color="#e8b14b" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="200" cy="190" r="180" fill="url(#bgGlow)"/>
  <g class="bagua-ring">
    <circle cx="200" cy="190" r="120" fill="none" stroke="rgba(232,177,75,.28)" stroke-width="1.2"/>
    <circle cx="200" cy="190" r="92" fill="none" stroke="rgba(232,177,75,.16)" stroke-width="1"/>
    <circle cx="200" cy="190" r="152" fill="none" stroke="rgba(232,177,75,.14)" stroke-width="1" stroke-dasharray="1 9"/>
    ${[0,45,90,135,180,225,270,315].map((a) => `<g transform="rotate(${a} 200 190)"><line x1="200" y1="34" x2="200" y2="70" stroke="rgba(232,177,75,.3)" stroke-width="1"/></g>`).join('')}
  </g>
  <g class="bagua-ring-rev">
    <circle cx="200" cy="190" r="106" fill="none" stroke="rgba(154,123,255,.18)" stroke-width="1" stroke-dasharray="2 6"/>
  </g>
  <circle cx="200" cy="190" r="52" fill="rgba(10,18,32,.92)" stroke="rgba(232,177,75,.45)" stroke-width="1.2"/>
  <path d="M200 138a52 52 0 0 1 0 104a26 26 0 0 1 0-52a26 26 0 0 0 0-52z" fill="rgba(232,177,75,.18)"/>
  <circle cx="200" cy="164" r="5" fill="rgba(232,177,75,.6)"/><circle cx="200" cy="216" r="5" fill="rgba(10,18,32,.95)" stroke="rgba(232,177,75,.35)"/>
  ${[['caishen','☰',84,76],['mingli','☵',316,76],['gushen','☲',84,304],['gongdexiang','☷',316,304]].map(([id,gl,x,y]) => {
    const svc = state.services.find((z) => z.id === id); return svc ? cornerNode(svc, gl, x, y, 'rgba(232,177,75,.5)', '#f7d488') : '';
  }).join('')}
</svg>`;

const constellationSvg = () => `
<svg viewBox="0 0 400 390" xmlns="http://www.w3.org/2000/svg" aria-label="Constellation">
  <defs>
    <radialGradient id="skyGlow" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#9a7bff" stop-opacity=".28"/><stop offset="70%" stop-color="#59d3ff" stop-opacity=".05"/><stop offset="100%" stop-color="#59d3ff" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="200" cy="185" r="180" fill="url(#skyGlow)"/>
  <g class="bagua-ring-rev"><ellipse cx="200" cy="185" rx="168" ry="78" fill="none" stroke="rgba(154,123,255,.3)" stroke-width="1" stroke-dasharray="4 6"/></g>
  <g class="bagua-ring"><ellipse cx="200" cy="185" rx="118" ry="160" fill="none" stroke="rgba(89,211,255,.22)" stroke-width="1"/></g>
  ${Array.from({ length: 42 }, (_, i) => { const x = 24 + (i * 97) % 352, y = 18 + (i * 53) % 340; return `<circle class="star-dot" cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.5}" fill="#d9e7ff" opacity=".55" style="animation-delay:${(i % 7) * 0.4}s"/>`; }).join('')}
  <g class="const-glow" style="transform-origin:200px 185px">
    <path class="const-line" d="M84 76 L316 76 L316 304 L84 304 Z"/>
    <path class="const-line" d="M84 76 L316 304 M316 76 L84 304"/>
  </g>
  ${[['crypto_oracle','♈',84,76],['oracle_astrology','♌',316,76],['crypto_trade_analyzer','♏',84,304],['blessing_tip','♓',316,304]].map(([id,gl,x,y]) => {
    const svc = state.services.find((z) => z.id === id); return svc ? cornerNode(svc, gl, x, y, 'rgba(154,123,255,.55)', '#c9b8ff') : '';
  }).join('')}
</svg>`;

// ---------- pages ----------
function header() {
  const path = state.route;
  const nav = [['/', 0], ['/services', 1], ['/wallet', 2], ['/whitepaper', 3], ['/docs', 4]];
  const active = nav.findIndex(([p]) => p === path);
  return `<header class="top"><div class="wrap topbar">
    <a class="brand" href="/" data-nav>
      <svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="14" stroke="#e8b14b" stroke-width="1.4"/><path d="M16 4a12 12 0 0 1 0 24a6 6 0 0 1 0-12a6 6 0 0 0 0-12z" fill="rgba(232,177,75,.35)"/><circle cx="16" cy="10" r="2" fill="#e8b14b"/></svg>
      Star<span class="sub">Trade</span>
    </a>
    <nav class="tabs">${nav.map(([p, i]) => `<a href="${p}" data-nav class="${active === i ? 'active' : ''}">${t('nav')[i]}</a>`).join('')}</nav>
    <span class="spacer"></span>
    <button class="langbtn" data-act="lang">${t('language')}</button>
    ${walletButton()}
  </div></header>`;
}
function footer() {
  return `<footer class="foot"><div class="wrap row">
    <div>© 2026 StarTrade · Arc Testnet · USDC settlement</div>
    <div><a href="/whitepaper" data-nav>Whitepaper</a> · <a href="/docs" data-nav>Docs</a></div>
  </div></footer>`;
}

function serviceTip(svc) {
  const name = L(svc.name);
  const other = state.lang === 'zh' ? svc.name.en : svc.name.zh;
  return `<h4>${esc(name)}</h4><div class="zh">${esc(other)}</div><p>${esc(L(svc.intro))}</p><div class="price">${esc(L(svc.price.display))} USDC · ${t('perReading')}</div>`;
}

function homePage() {
  const zh = state.services.filter((s) => s.group === 'zh');
  const en = state.services.filter((s) => s.group === 'en');
  const posZh = { qian: [200, 62], kan: [318, 130], li: [318, 250], kun: [200, 318] };
  const posEn = { aries: [200, 62], leo: [318, 130], scorpio: [318, 250], pisces: [200, 318] };
  return `<div class="wrap">
    <section class="hero">
      <div>
        <span class="kicker">${t('heroKicker')}</span>
        <h1>${t('heroTitle1')}<br><span class="g">${t('heroTitle2')}</span></h1>
        <p class="lead">${t('heroLead')}</p>
        <div class="hero-cta">
          <a class="btn primary" href="/services" data-nav>${t('explore')} →</a>
          ${state.wallet && state.me ? `<a class="btn ghost" href="/wallet" data-nav>${t('walletTitle')}</a>` : `<button class="btn ghost" data-act="connect">${t('connect')}</button>`}
        </div>
      </div>
      <div class="orb">
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <defs><radialGradient id="og" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#e8b14b" stop-opacity=".3"/><stop offset="100%" stop-color="#e8b14b" stop-opacity="0"/></radialGradient></defs>
          <circle cx="200" cy="150" r="140" fill="url(#og)"/>
          <g class="bagua-ring"><circle cx="200" cy="150" r="105" fill="none" stroke="rgba(232,177,75,.35)" stroke-dasharray="2 7"/></g>
          <g class="bagua-ring-rev"><circle cx="200" cy="150" r="78" fill="none" stroke="rgba(154,123,255,.4)" stroke-dasharray="5 9"/></g>
          <circle cx="200" cy="150" r="48" fill="rgba(10,18,32,.92)" stroke="rgba(232,177,75,.55)"/>
          <text x="200" y="162" text-anchor="middle" font-size="34" fill="#f7d488" font-family="serif">☯</text>
          <g class="const-glow"><path d="M60 60 L340 240 M340 60 L60 240" stroke="rgba(154,123,255,.2)" stroke-width="1"/></g>
        </svg>
      </div>
    </section>

    <section class="sect" id="svc">
      <h2>${t('homeServices')}</h2>
      <p class="sub">${t('homeServicesSub')}</p>
      <div class="svc-zone">
        <div class="panel">
          <div class="zone-label"><span class="dot"></span>${t('zhZone')}</div>
          <div class="zone-visual" id="viz-zh">${baguaSvg()}</div>
        </div>
        <div class="panel">
          <div class="zone-label"><span class="dot v"></span>${t('enZone')}</div>
          <div class="zone-visual" id="viz-en">${constellationSvg()}</div>
        </div>
      </div>
    </section>
  </div>
  <div class="tip" id="svc-tip"></div>`;
}

function bindHome() {
  const tip = $('#svc-tip');
  const show = (svc, ev) => {
    if (!tip) return;
    tip.innerHTML = serviceTip(svc);
    tip.classList.add('show');
    const r = ev.currentTarget.getBoundingClientRect();
    const x = Math.min(window.innerWidth - 300, Math.max(10, r.left + r.width / 2 - 140));
    const y = r.bottom + window.scrollY + 10;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  };
  const hide = () => tip && tip.classList.remove('show');
  $$('.corner-svc,.gua,.star').forEach((el) => {
    const id = el.dataset.svc || el.dataset.gua || el.dataset.star;
    const svc = state.services.find((s) => s.id === id);
    if (!svc) return;
    el.addEventListener('mouseenter', (ev) => show(svc, ev));
    el.addEventListener('mouseleave', hide);
    el.addEventListener('mousemove', (ev) => { if (!tip || !tip.classList.contains('show')) return; });
    el.addEventListener('click', () => navigate('/agent/' + id));
  });
}

function servicesPage() {
  return `<div class="wrap sect">
    <h2>${t('servicesTitle')}</h2>
    <p class="sub">${t('servicesSub')}</p>
    <div class="grid2">
      ${state.services.map((s) => `<div class="card">
        <div style="display:flex;align-items:center;gap:12px">
          <div style="font-size:30px;color:var(--gold);font-family:serif">${GLYPHS[s.glyph] || '✦'}</div>
          <div><h3 style="margin:0;font-size:18px">${esc(L(s.name))}</h3><div class="muted" style="font-size:12.5px">${esc(state.lang === 'zh' ? s.name.en : s.name.zh)}</div></div>
          <span class="spacer" style="flex:1"></span>
          <span class="pill info">${esc(L(s.price.display))} USDC</span>
        </div>
        <p class="muted" style="margin:12px 0 0">${esc(L(s.intro))}</p>
        <div style="margin-top:14px"><div class="muted" style="font-size:12px;text-transform:uppercase;letter-spacing:.6px">${t('features')}</div>
          <ul style="margin:6px 0 0;padding-left:18px">${(L(s.features) || []).map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>
        <div style="margin-top:12px"><div class="muted" style="font-size:12px;text-transform:uppercase;letter-spacing:.6px">${t('how')}</div>
          <p style="margin:6px 0 0;font-size:13.5px">${esc(L(s.principle))}</p></div>
        <div style="margin-top:12px"><div class="muted" style="font-size:12px;text-transform:uppercase;letter-spacing:.6px">${t('inputNeeded')}</div>
          <p style="margin:6px 0 0;font-size:13.5px">${s.input.map((f) => ({birth:t('fieldBirthDate') + ' / ' + t('fieldBirthTime') + ' / ' + t('fieldUtcOffset'), gender:t('fieldGender'), symbol:t('fieldSymbol'), location:t('fieldLocation'), wish:t('fieldWish')}[f] || f)).join(' · ')}</p></div>
        <div style="margin-top:12px"><span class="muted" style="font-size:12px">${t('deliverableLang')}:</span> <span class="pill">${s.lang === 'zh-Hans' ? '中文' : 'English'}</span></div>
        <div style="margin-top:16px"><a class="btn primary" href="/agent/${s.id}" data-nav>${t('open')} →</a></div>
      </div>`).join('')}
    </div>
  </div>`;
}

function walletPage() {
  if (!state.wallet || !state.me) {
    return `<div class="wrap sect">
      <h2>${t('walletTitle')}</h2><p class="sub">${t('walletSub')}</p>
      <div class="card" style="max-width:640px">
        <h3 style="margin-top:0">${t('notConnected')}</h3>
        <p class="muted">${t('notConnectedSub')}</p>
        <button class="btn primary" data-act="connect">${t('connectBtn')}</button>
      </div>
    </div>`;
  }
  const me = state.me;
  const paid = (Number(me.stats.totalPaidUnits) / 1e6).toFixed(2);
  return `<div class="wrap sect">
    <h2>${t('walletTitle')}</h2><p class="sub">${t('walletSub')}</p>
    <div class="balance-grid">
      <div class="stat-card">
        <div class="lbl">${t('balanceUsdc')}</div>
        <div class="val">${me.balances ? (Number(me.balances.usdc) / 1e6).toFixed(4) : '—'} <span style="font-size:14px">USDC</span></div>
        <div class="sub">${esc(state.chain.name)}</div>
      </div>
      <div class="stat-card">
        <div class="lbl">${t('statsOrders')} / ${t('statsDocs')}</div>
        <div class="val">${me.stats.orders} <span style="font-size:15px;color:var(--muted)">/ ${me.stats.deliverables}</span></div>
        <div class="sub">${t('statsPaid')}: ${paid} USDC</div>
      </div>
      <div class="stat-card">
        <div class="lbl">${t('statsAddress')}</div>
        <div class="mono" style="margin-top:8px;word-break:break-all">${esc(me.wallet)}</div>
        <div style="margin-top:8px"><button class="btn ghost" data-act="copy-wallet">${t('copyAddress')}</button></div>
        <div class="sub">${t('balanceNative')}: ${me.balances ? (Number(me.balances.native) / 1e18).toFixed(4) : '—'}</div>
      </div>
    </div>
    <div class="card" style="margin-bottom:18px">
      <h3 style="margin-top:0">${t('documents')}</h3>
      ${me.deliverables.length === 0 ? `<p class="muted">${t('noDocs')}</p>` : `<table class="list"><thead><tr><th>Title</th><th>Service</th><th>Date</th><th>Lang</th><th></th></tr></thead><tbody>
        ${me.deliverables.map((d) => { const svc = state.services.find((s) => s.id === d.service_id); return `<tr>
          <td>${esc(d.title)}</td><td>${esc(svc ? L(svc.name) : d.service_id)}</td><td>${new Date(d.created_at).toLocaleDateString()}</td><td>${d.lang === 'zh-Hans' ? '中文' : 'EN'}</td>
          <td style="white-space:nowrap"><button class="btn ghost" data-act="open-doc" data-id="${d.id}">${t('viewDoc')}</button>
          <a class="btn ghost" href="${d.pdfUrl}" target="_blank" rel="noopener">PDF</a></td></tr>`; }).join('')}
      </tbody></table>`}
    </div>
    <div class="card">
      <h3 style="margin-top:0">${t('activity')}</h3>
      ${me.orders.length === 0 ? `<p class="muted">${t('noActivity')}</p>` : `<table class="list"><thead><tr><th>Order</th><th>Service</th><th>Status</th><th>Price</th><th>Date</th><th></th></tr></thead><tbody>
        ${me.orders.map((o) => { const svc = state.services.find((s) => s.id === o.serviceId); return `<tr>
          <td class="mono">${esc(o.orderId)}</td><td>${esc(svc ? L(svc.name) : o.serviceId)}</td><td><span class="pill ${o.status === 'REPORT_READY' ? 'ok' : o.status === 'FAILED' || o.status === 'EXPIRED' ? 'err' : 'warn'}">${esc(o.status)}</span></td>
          <td>${esc(o.price.display)} USDC</td><td>${new Date(o.createdAt).toLocaleString()}</td>
          <td>${o.deliverableId ? `<button class="btn ghost" data-act="open-doc" data-id="${o.deliverableId}">${t('viewDoc')}</button>` : ''}</td></tr>`; }).join('')}
      </tbody></table>`}
    </div>
    <div style="margin-top:16px"><button class="btn ghost" data-act="disconnect">${t('disconnect')}</button></div>
  </div>`;
}

const WP = {
  en: {
    intro: 'StarTrade is a settlement-and-delivery layer for specialised AI agents. Each agent is a domain expert — BaZi fortune, Western astrology, technical market analysis, trading divination — exposed as a fixed-price service. A buyer pays in USDC on Arc, the payment is verified from the transaction receipt, the agent executes exactly once for that order, and the result is stored as a document that can be read on the web and exported as PDF.',
    s: [
      ['1. Design goals', [
        'Deterministic commerce: one order, one price, one agent run, one deliverable, no subscription state.',
        'Non-custodial settlement: funds move directly from the buyer to the treasury; the platform never holds buyer funds.',
        'Buyer isolation: every run uses a fresh agent session id, so no buyer context is shared, replayed or leaked across orders.',
        'Verifiable delivery: each deliverable carries the service, input snapshot, model metadata and timestamp.',
        'Extensibility: services, chains and surfaces (web today; mini-program surfaces later) share one registry and one order model.',
      ]],
      ['2. Network and assets', [
        'Settlement network: Arc Testnet, chain id 5042002, CAIP-2 eip155:5042002.',
        `Native gas token: USDC at 0x3600000000000000000000000000000000000000 (18-decimal gas accounting, 6-decimal ERC-20 balances).`,
        'Service prices are denominated in USDC base units (1 USDC = 1,000,000 units). Main services are priced at 0.1 USDC (100,000 units); the two light services (Vow Pool, Blessing Tip) are priced at 0.01 USDC (10,000 units).',
        'Treasury: the company wallet receives all payments; the platform holds no balances.',
      ]],
      ['3. Payment architecture', [
        'Two settlement paths are accepted and both are verified from the transaction receipt, never from client claims:',
        '(a) Direct transfer — the buyer calls USDC.transfer(treasury, price). The server scans the receipt logs for a Transfer event whose from is any address, to equals the treasury, and whose value is at least the order price.',
        '(b) Payment contract — StarTradePay.pay(orderRef, slot). The buyer first approves the contract for the exact price; pay() marks the orderRef as used (replay protection), pulls USDC with transferFrom, forwards it to the treasury and emits OrderPaid(orderRef, slot, payer, amount).',
        'Price table: the contract owner sets one uint256 price per service slot (1–8) with setPrice(slot, amount), so on-chain pricing can evolve without redeploying.',
        'Replay protection is enforced twice: on-chain by the used[orderRef] mapping, and off-chain by a unique index on the transaction hash in the order table.',
        'Order lifecycle: AWAITING_PAYMENT (30-minute window) → QUEUED (payment verified) → RUNNING → REPORT_READY, or FAILED / EXPIRED. A failed run is recorded and never silently re-billed.',
      ]],
      ['4. Order reference derivation', [
        'Each order id is ord_<18 hex>. The contract reference is orderRef = sha256(orderId), passed as bytes32 to pay(). Deriving the reference from the order id means the on-chain event and the off-chain order are joinable without exposing buyer data.',
        'The order token is a 24-byte random secret returned once at creation; all order API calls require it as a bearer token, so an order cannot be inspected or completed by order id alone.',
      ]],
      ['5. Agent execution', [
        'Agents are OpenClaw agents, one per service: caishen, mingli, gushen, gongdexiang, crypto_oracle, oracle_astrology, crypto_trade_analyzer, blessing_tip.',
        'Execution: openclaw agent --agent <id> --session-id <uuid v4> --message <normalised request> --json --model deepseek/deepseek-v4-flash --thinking low. Each call is bounded (420 s timeout) and buffered; only the final text payload is stored.',
        'Model: DeepSeek-V4-Flash served by DeepSeek directly (provider deepseek), chosen for structured long-form Chinese and English output at low cost. Per-run cost recorded from the provider usage block is roughly ¥0.03 off-peak (~$0.004) for a 6–7k character report.',
        'Concurrency: two agent runs in parallel, a FIFO queue of 40, per-IP order limits (20/hour, 60/day), per-IP verification limits (30 per 10 minutes) and a daily cap of 400 paid orders.',
        'Input normalisation is per service: BaZi services receive birth date, time, UTC offset and gender; market services receive a symbol; astrology services receive birth plus city/country; the light services receive free text.',
      ]],
      ['6. Domain engines and formulas', [
        'BaZi (caishen, mingli): four pillars are derived from the local birth datetime and the solar terms; ten gods (十神) follow from the day master and the five-element relations; luck cycles (大运) advance from the month pillar with the standard gender/direction rule. Interpretation covers wealth, career, relationships, health.',
        'Western astrology (oracle_astrology, crypto_oracle): a local Swiss Ephemeris engine (pyswisseph, Moshier mode, no external ephemeris files) computes natal planets, houses, Ascendant/Midheaven and transits; the reading is composed from the computed chart. Crypto Oracle adds the current hour wealth-luck (UTC+0, 24-hour clock) and live market data for the requested symbol.',
        'Technical analysis (crypto_trade_analyzer, gushen): market data from the OKX public API. Indicators: SMA(7/25/99), EMA(12/26), RSI(14) = 100 − 100/(1 + avgGain/avgLoss), MACD(12,26,9) = EMA12 − EMA26 with a 9-period signal, Bollinger Bands(20, 2) = SMA20 ± 2σ, volume change, 24h high/low range, multi-timeframe check over 1h, 4h and 1d, plus short-term support/resistance and a trend/signal verdict.',
      ]],
      ['7. External data sources', [
        'Arc RPC: https://rpc.testnet.arc.io (eth_getTransactionReceipt, eth_getBalance, eth_call, eth_chainId).',
        'OKX public market API for quotes and candles; OKX.AI marketplace for listing and discoveries.',
        'Circle faucet for testnet USDC; Arc explorer for receipt and event inspection.',
        'DeepSeek API for model inference. No buyer personal data is sent beyond the service input itself.',
      ]],
      ['8. Deliverables and documents', [
        'A deliverable row stores: id (del_ + 16 hex), order id, service id, owning wallet, title, language, full report text, input snapshot, model/provider/usage metadata and creation time.',
        'The web deliverable is rendered from a fixed template — seal, service name, timestamp, model, structured Markdown body — and is produced as a modal that opens automatically when the run finishes.',
        'The PDF is generated server-side with PDFKit and an embedded Noto Sans CJK font, so Chinese and English reports render identically offline. PDFs are served only to a signed-in session holding the owning wallet.',
        'Ownership: a deliverable is bound to the wallet connected at order time; an order created before sign-in can be claimed once with its order token.',
      ]],
      ['9. Identity and accounts', [
        'Wallet identity only: POST /api/auth/nonce issues a single-use nonce; the buyer signs the message with personal_sign; the server verifies with viem verifyMessage and issues a 30-day session token.',
        'Sessions and nonces are stored server-side; no email, password or custodial key exists. Disconnecting deletes only local state.',
      ]],
      ['10. Extensibility and isolation', [
        'config/services.mjs is the single registry: service id, slot, group, glyph, copy, input facets, price and output language. Adding a service means adding a registry entry and, if it needs a new contract price, one setPrice call.',
        'The order model is surface-agnostic: the web UI, and later mini-program surfaces (Douyin, WeChat, Xiaohongshu), consume the same order/deliverable API. Channel-specific shells stay outside this repository so that a mainland deployment cannot fork the settlement or agent logic.',
        'Contract, treasury and chain parameters are configuration (PAY_TO, PAY_CONTRACT, CHAIN), so a different network or a second treasury is a config change, not a rewrite.',
      ]],
      ['11. Risk, limits and disclaimers', [
        'Reports are AI-generated interpretations, not financial, medical or legal advice, and are not reviewed by a human.',
        'Arc Testnet assets carry no real-world value; prices are test prices until a production deployment is approved.',
        'Capacity limits and rate limits are deliberate: they keep agent compute available to genuine buyers and bound the cost of abuse.',
      ]],
    ],
  },
  zh: {
    intro: 'StarTrade 是一套面向专业 AI 智能体的结算与交付层。每个智能体是一个领域专家（八字命理、西方占星、技术面行情分析、交易占卜），以固定价格对外提供服务。买家在 Arc 上用 USDC 支付，服务端从交易回执验证付款，智能体对该订单只执行一次，结果保存为文档，可网页阅读并导出 PDF。',
    s: [
      ['1. 设计目标', [
        '确定性交易：一单一价、一次执行、一份交付物，无订阅状态。',
        '非托管结算：资金由买家直接进入公司钱包，平台不持有买家资金。',
        '买家隔离：每次执行使用全新会话 id，买家上下文不会跨单共享、重放或泄露。',
        '可验证交付：每份交付物带服务、输入快照、模型信息与时间戳。',
        '可扩展：服务、链与前端形态（当前网页，后续小程序）共用一套注册表与订单模型。',
      ]],
      ['2. 网络与资产', [
        '结算网络：Arc Testnet，chain id 5042002，CAIP-2 eip155:5042002。',
        `原生 gas 代币：USDC，合约地址 0x3600000000000000000000000000000000000000（gas 按 18 位、ERC-20 余额按 6 位核算）。`,
        '服务价格以 USDC 最小单位计价（1 USDC = 1,000,000）。主力服务 0.1 USDC（100,000），还愿池与 Blessing Tip 两项轻服务 0.01 USDC（10,000）。',
        '收款：所有付款进入公司钱包；平台不沉淀资金。',
      ]],
      ['3. 支付架构', [
        '接受两条结算路径，均以交易回执为准，不信任客户端声明：',
        '(a) 直接转账——买家调用 USDC.transfer(treasury, price)。服务端扫描回执日志，找到 Transfer 事件且 to 为 treasury、金额不小于订单价格。',
        '(b) 支付合约——StarTradePay.pay(orderRef, slot)。买家先对合约授权精确金额，pay() 将 orderRef 标记为已用（防重放），用 transferFrom 拉取 USDC 并转入 treasury，同时发出 OrderPaid(orderRef, slot, payer, amount)。',
        '价格表：合约 owner 通过 setPrice(slot, amount) 为 1–8 号服务槽设置 uint256 价格，链上调价无需重新部署。',
        '防重放双保险：链上 used[orderRef] 映射 + 订单表交易哈希唯一索引。',
        '订单生命周期：AWAITING_PAYMENT（30 分钟支付窗口）→ QUEUED（付款已验证）→ RUNNING → REPORT_READY，或 FAILED / EXPIRED。失败会记录且不会静默再次扣费。',
      ]],
      ['4. 订单引用派生', [
        '订单号为 ord_<18 位十六进制>。合约引用 orderRef = sha256(orderId)，以 bytes32 传入 pay()，使链上事件与链下订单可关联而不暴露买家数据。',
        '订单令牌是创建时一次性返回的 24 字节随机密钥，所有订单接口以 Bearer 令牌鉴权，仅凭订单号无法查询或完成订单。',
      ]],
      ['5. 智能体执行', [
        '智能体为 OpenClaw Agent，每个服务一个：caishen、mingli、gushen、gongdexiang、crypto_oracle、oracle_astrology、crypto_trade_analyzer、blessing_tip。',
        '执行方式：openclaw agent --agent <id> --session-id <uuid v4> --message <规范化请求> --json --model deepseek/deepseek-v4-flash --thinking low。单次有 420 秒超时，仅保存最终文本载荷。',
        '模型：由 DeepSeek 官方直接提供的 DeepSeek-V4-Flash（provider=deepseek），选择它是因为中英文长文结构稳定且成本低。一次 6–7 千字报告按用量记录约 ¥0.03（空闲时段，约 $0.004）。',
        '并发与限流：同时 2 个任务、队列 40、单 IP 下单 20/小时与 60/天、验证 30/10 分钟、每日付费订单上限 400。',
        '输入按服务规范化：命理类接收出生日期时间、UTC 偏移与性别；行情类接收币种；占星类接收出生信息加城市国家；轻服务接收自由文本。',
      ]],
      ['6. 领域引擎与计算公式', [
        '八字（caishen、mingli）：按本地出生时间与节气排四柱；十神依日主与五行生克推出；大运从月柱按性别阴阳顺逆推进。解读覆盖财运、事业、感情、健康。',
        '西占（oracle_astrology、crypto_oracle）：本地 Swiss Ephemeris 引擎（pyswisseph，Moshier 模式，不依赖外部星历文件）计算本命行星、宫位、上升/天顶与行运；解读基于计算结果生成。Crypto Oracle 叠加当前小时财富运（UTC+0，24 小时制）与所请求币种的实时行情。',
        '技术分析（crypto_trade_analyzer、gushen）：行情来自 OKX 公共接口。指标：SMA(7/25/99)、EMA(12/26)、RSI(14) = 100 − 100/(1 + 平均涨幅/平均跌幅)、MACD(12,26,9) = EMA12 − EMA26 及 9 周期信号线、布林带(20,2) = SMA20 ± 2σ、成交量变化、24h 高低区间、1h/4h/1d 多周期检查、短期支撑/阻力与趋势判断。',
      ]],
      ['7. 外部数据来源', [
        'Arc RPC：https://rpc.testnet.arc.io（eth_getTransactionReceipt、eth_getBalance、eth_call、eth_chainId）。',
        'OKX 公共行情接口（报价与 K 线）；OKX.AI 市场（上架与发现）。',
        'Circle 测试币水龙头；Arc 浏览器（回执与事件查询）。',
        'DeepSeek API（模型推理）。除服务输入本身外，不向外部发送买家个人数据。',
      ]],
      ['8. 交付物与文档', [
        '交付物记录字段：id（del_ + 16 位hex）、订单号、服务、所属钱包、标题、语言、报告全文、输入快照、模型/提供方/用量元数据与创建时间。',
        '网页交付物使用固定模板渲染——印章、服务名、时间、模型、结构化正文——智能体完成后自动以弹窗呈现。',
        'PDF 由服务端 PDFKit 配合内嵌 Noto Sans CJK 字体生成，中英文报告离线渲染一致；仅持有对应钱包的已登录会话可下载。',
        '归属：交付物绑定下单时已连接的钱包；登录前创建的订单可用订单令牌认领一次。',
      ]],
      ['9. 身份与账户', [
        '仅钱包身份：POST /api/auth/nonce 发放一次性 nonce，买家以 personal_sign 签名，服务端用 viem verifyMessage 验证后签发 30 天会话令牌。',
        '会话与 nonce 存于服务端；没有邮箱、密码或托管私钥。断开连接只清除本地状态。',
      ]],
      ['10. 可扩展性与隔离', [
        'config/services.mjs 是唯一注册表：服务 id、槽位、分组、图形、文案、输入项、价格与输出语言。新增服务只需加一条注册表条目，并在合约上补一次 setPrice。',
        '订单模型与前端形态无关：网页端与后续小程序端（抖音、微信、小红书）共用同一套订单/交付接口。渠道专属外壳不放进本仓库，避免大陆部署分叉结算与智能体逻辑。',
        '合约、收款地址与链参数均为配置（PAY_TO、PAY_CONTRACT、CHAIN），换网络或换收款钱包是改配置而非改代码。',
      ]],
      ['11. 风险、边界与声明', [
        '报告为 AI 生成的解读，不构成金融、医疗或法律建议，未经人工复核。',
        'Arc 测试网资产无真实价值；在生产部署获批前价格为测试价。',
        '容量与频率限制是有意设计：保证真实买家可用并约束滥用成本。',
      ]],
    ],
  },
};

function whitepaperPage() {
  const w = WP[state.lang] || WP.en;
  return `<div class="wrap sect" style="max-width:1040px">
    <span class="kicker">Whitepaper · v1.0 · 2026</span>
    <h2>${t('whitepaperTitle')}</h2><p class="sub">${t('whitepaperSub')}</p>
    <div class="card" style="line-height:1.85">
      <p style="font-size:15.5px">${esc(w.intro)}</p>
      ${w.s.map(([h, items]) => `<h3 style="margin-top:26px;color:var(--gold2)">${esc(h)}</h3>
        ${items.map((it) => `<p style="margin:8px 0">${esc(it)}</p>`).join('')}`).join('')}
      <hr style="border:0;border-top:1px solid var(--line);margin:24px 0"/>
      <div class="mono" style="color:var(--muted)">StarTrade · treasury ${esc(state.payTo)} · payment contract ${esc(state.payContract || '—')} · USDC ${esc(state.chain.usdc)} · Arc Testnet ${esc(String(state.chain.id))}</div>
    </div>
  </div>`;
}

const DOCS = {
  en: {
    groups: {
      contract: 'Deployed contracts', model: 'Models', sources: 'External data sources', formulas: 'Formulas in the inference pipeline', links: 'Links',
    },
    items: [
      ['contract', 'StarTradePay', 'Payment contract, owner = treasury wallet. pay(orderRef, slot) pulls USDC and forwards it; setPrice(slot, amount) sets per-slot prices.', '0xfcf770453a856A56eaa9a1F1AbEb0262a0eaFB30'],
      ['contract', 'USDC (Arc Testnet)', 'ERC-20 settlement and gas asset (6-decimal balances).', '0x3600000000000000000000000000000000000000'],
      ['contract', 'Treasury / owner wallet', 'Receives every payment; contract owner.', '0xe5096af190d36cbc4363699d561ee651c07c276a'],
      ['model', 'DeepSeek-V4-Flash', 'Provider deepseek (official). Executes all eight agents; 1M context, 384k max output, thinking mode low.', 'deepseek/deepseek-v4-flash'],
      ['sources', 'Arc RPC', 'eth_getTransactionReceipt, eth_getBalance, eth_call, eth_chainId, eth_blockNumber.', 'https://rpc.testnet.arc.io'],
      ['sources', 'OKX public market API', 'Spot quotes, candles and 24h stats for gushen and crypto_trade_analyzer.', 'okx.com public API'],
      ['sources', 'Swiss Ephemeris (pyswisseph)', 'Local natal and transit ephemeris in Moshier mode for oracle_astrology and crypto_oracle.', 'local engine'],
      ['sources', 'Circle faucet', 'Testnet USDC for buyers (also used for gas).', 'faucet.circle.com'],
    ],
    formulas: [
      'BaZi: four pillars from local birth time and solar terms; ten gods from day master interaction; luck cycles from the month pillar (direction by gender and year stem polarity).',
      'RSI(14) = 100 − 100 / (1 + avgGain / avgLoss)',
      'MACD(12,26,9) = EMA(12) − EMA(26), signal = EMA(9) of MACD',
      'SMA(n) = Σ close / n for n = 7, 25, 99; EMA(n) = EMA(n−1) + k·(close − EMA(n−1)), k = 2/(n+1)',
      'Bollinger(20,2) = SMA(20) ± 2 × σ(20)',
      'Order reference: orderRef = sha256(orderId)',
      'Price verification: USDC Transfer to treasury with value ≥ slot price (100,000 = 0.1 USDC; 10,000 = 0.01 USDC)',
    ],
  },
  zh: {
    groups: {
      contract: '已部署合约', model: '使用模型', sources: '外部数据来源', formulas: '推理流程中的计算公式', links: '链接',
    },
    items: [
      ['contract', 'StarTradePay', '支付合约，owner 为收款钱包。pay(orderRef, slot) 拉取 USDC 并转入收款钱包；setPrice(slot, amount) 设置各槽位价格。', '0xfcf770453a856A56eaa9a1F1AbEb0262a0eaFB30'],
      ['contract', 'USDC（Arc 测试网）', 'ERC-20 结算与 gas 资产（余额 6 位小数）。', '0x3600000000000000000000000000000000000000'],
      ['contract', '收款 / owner 钱包', '接收全部付款，合约所有者。', '0xe5096af190d36cbc4363699d561ee651c07c276a'],
      ['model', 'DeepSeek-V4-Flash', 'DeepSeek 官方（provider=deepseek）。驱动全部 8 个智能体；1M 上下文、最大 384k 输出、thinking=low。', 'deepseek/deepseek-v4-flash'],
      ['sources', 'Arc RPC', 'eth_getTransactionReceipt、eth_getBalance、eth_call、eth_chainId、eth_blockNumber。', 'https://rpc.testnet.arc.io'],
      ['sources', 'OKX 公共行情接口', '为 gushen、crypto_trade_analyzer 提供现货报价、K 线与 24h 统计。', 'okx.com public API'],
      ['sources', 'Swiss Ephemeris（pyswisseph）', '本地本命与行运星历（Moshier 模式），用于 oracle_astrology 与 crypto_oracle。', 'local engine'],
      ['sources', 'Circle 水龙头', '买家领取测试网 USDC（同时作 gas）。', 'faucet.circle.com'],
    ],
    formulas: [
      '八字：按本地出生时间与节气排四柱；十神依日主生克推出；大运按月柱顺逆（依性别与年干阴阳）。',
      'RSI(14) = 100 − 100 / (1 + 平均涨幅 / 平均跌幅)',
      'MACD(12,26,9) = EMA(12) − EMA(26)，信号线 = MACD 的 EMA(9)',
      'SMA(n) = Σ close / n（n = 7, 25, 99）；EMA(n) = EMA(n−1) + k·(close − EMA(n−1))，k = 2/(n+1)',
      '布林带(20,2) = SMA(20) ± 2 × σ(20)',
      '订单引用：orderRef = sha256(orderId)',
      '价格验证：USDC Transfer 至 treasury 且金额 ≥ 槽位价格（100,000 = 0.1 USDC；10,000 = 0.01 USDC）',
    ],
  },
};

function docsPage() {
  const d = DOCS[state.lang] || DOCS.en;
  const by = (k) => d.items.filter((it) => it[0] === k);
  const tbl = (k) => `<div class="card" style="margin-bottom:18px"><h3 style="margin-top:0">${esc(d.groups[k])}</h3>
    <table class="list"><thead><tr><th>Name</th><th>Description</th><th>Value</th></tr></thead><tbody>
    ${by(k).map(([, name, desc, val]) => `<tr><td style="white-space:nowrap">${esc(name)}</td><td class="muted">${esc(desc)}</td><td class="mono">${esc(val)}</td></tr>`).join('')}
    </tbody></table></div>`;
  return `<div class="wrap sect" style="max-width:1040px">
    <h2>${t('docsTitle')}</h2><p class="sub">${t('docsSub')}</p>
    <div class="grid2" style="margin-bottom:18px">
      <a class="card" href="/whitepaper" data-nav style="display:block"><h3 style="margin-top:0">${t('whitepaperTitle')}</h3><p class="muted">StarTrade on Arc — architecture, settlement, delivery.</p></a>
      <a class="card" href="/userguide" data-nav style="display:block"><h3 style="margin-top:0">${t('userguideTitle')}</h3><p class="muted">Step-by-step guide for buyers.</p></a>
    </div>
    <div class="card" style="margin-bottom:18px"><h3 style="margin-top:0">${esc(d.groups.links)}</h3>
      <p style="margin:6px 0">GitHub: <a href="https://github.com/pjh17535/Star-Trade" target="_blank" rel="noopener">github.com/pjh17535/Star-Trade</a></p>
      <p style="margin:6px 0">Explorer: <a href="${esc(state.chain.explorer)}" target="_blank" rel="noopener">${esc(state.chain.explorer)}</a></p>
      <p style="margin:6px 0">Site: <a href="https://startrade.0xq.uk">startrade.0xq.uk</a></p>
    </div>
    ${tbl('contract')}${tbl('model')}${tbl('sources')}
    <div class="card"><h3 style="margin-top:0">${esc(d.groups.formulas)}</h3>
      <ul style="margin:0;padding-left:20px;line-height:1.9">${d.formulas.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>
  </div>`;
}

function userguidePage() {
  return `<div class="wrap sect" style="max-width:860px">
    <h2>${t('userguideTitle')}</h2>
    <div class="card" style="line-height:1.9">
      <h3 style="margin-top:0">1. Get Arc Testnet USDC</h3><p class="muted">Use the Circle faucet (faucet.circle.com), select Arc Testnet, and request USDC to your wallet address. On Arc, USDC is also the gas token.</p>
      <h3>2. Connect a wallet</h3><p class="muted">Click “Connect wallet”, approve the connection and sign the one-time sign-in message. Signing is free and does not send a transaction.</p>
      <h3>3. Choose a service</h3><p class="muted">From the home page hover a glyph or card to preview a service, then click it to open its page.</p>
      <h3>4. Fill the input and pay</h3><p class="muted">Enter the required details, press “Create order &amp; pay”, and confirm the USDC transfer in your wallet. If no wallet is connected, the site prompts you to connect at this point.</p>
      <h3>5. Wait for the deliverable</h3><p class="muted">The agent runs once for your order (usually under a minute). When it finishes, the report opens automatically as a web deliverable; you can also download it as PDF.</p>
      <h3>6. Your personal page</h3><p class="muted">The Wallet tab lists your orders and documents. Each document can be opened or downloaded as PDF.</p>
      <h3>7. Troubleshooting</h3><p class="muted">If the payment hash is rejected, confirm the transfer was on Arc Testnet, to the displayed treasury address, in USDC, for at least the service price. If an order expires (30 minutes), create a new one.</p>
    </div>
  </div>`;
}

function agentPage(id) {
  const svc = state.services.find((s) => s.id === id);
  if (!svc) return `<div class="wrap sect"><h2>Service not found</h2><a class="btn ghost" href="/" data-nav>${t('back')}</a></div>`;
  const fields = svc.input.map((f) => fieldHtml(f)).join('');
  return `<div class="wrap sect">
    <a class="btn ghost" href="/" data-nav style="margin-bottom:16px">← ${t('back')}</a>
    <div class="agent-grid">
      <div class="card">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
          <div style="font-size:34px;color:var(--gold);font-family:serif">${GLYPHS[svc.glyph] || '✦'}</div>
          <div><h2 style="margin:0;font-size:22px">${esc(L(svc.name))}</h2><div class="muted" style="font-size:13px">${esc(L(svc.tagline))}</div></div>
        </div>
        <p class="muted" style="font-size:13.5px">${esc(L(svc.intro))}</p>
        <div class="pricebar"><span>${t('price')}</span><strong>${esc(L(svc.price.display))} USDC</strong></div>
        <div class="muted" style="font-size:12px">${t('deliverableLang')}: ${svc.lang === 'zh-Hans' ? '中文' : 'English'}</div>
        <form id="order-form" autocomplete="off" novalidate>
          ${fields}
          <button class="btn primary" id="pay-btn" type="submit" style="width:100%;margin-top:20px">${t('createOrder')}</button>
          <div class="err" id="form-err"></div>
          <div class="okmsg" id="form-ok"></div>
        </form>
      </div>
      <div class="card" id="flow-card">
        <h3 style="margin-top:0">${t('payTitle')}</h3>
        <div id="flow-body" class="muted">${esc(L(svc.principle))}</div>
      </div>
    </div>
  </div>`;
}

const COIN_LIST = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'DOT', 'MATIC', 'AVAX', 'UNI', 'LINK', 'ATOM', 'LTC', 'FIL', 'NEAR', 'APT', 'ARB', 'OP', 'SUI', 'PEPE'];

function offsetLabel(mins) {
  const sign = mins < 0 ? '-' : '+';
  const a = Math.abs(mins);
  return sign + String(Math.floor(a / 60)).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0');
}
function offsetList() {
  const set = new Set();
  for (let m = -720; m <= 840; m += 30) set.add(offsetLabel(m));
  ['-09:30', '+05:45', '+12:45', '+13:45'].forEach((x) => set.add(x));
  const local = -new Date().getTimezoneOffset();
  set.add(offsetLabel(local));
  return [...set].sort((x, y) => Number(x.replace(':', '')) - Number(y.replace(':', '')));
}
function localOffset() { return offsetLabel(-new Date().getTimezoneOffset()); }

function fieldHtml(f) {
  if (f === 'birth') {
    const offs = offsetList();
    const def = localOffset();
    return `<div class="field">
      <label>${t('fieldBirthDate')}</label>
      <div class="seg" data-seg="date">
        <input name="birthYear" inputmode="numeric" maxlength="4" placeholder="YYYY" aria-label="${t('fieldYear')}" autocomplete="bday-year" required />
        <span class="seg-sep">/</span>
        <input name="birthMonth" inputmode="numeric" maxlength="2" placeholder="MM" aria-label="${t('fieldMonth')}" autocomplete="bday-month" data-pad="1" required />
        <span class="seg-sep">/</span>
        <input name="birthDay" inputmode="numeric" maxlength="2" placeholder="DD" aria-label="${t('fieldDay')}" autocomplete="bday-day" data-pad="1" required />
      </div>
      <div class="hint">${t('hintBirthDate')}</div>
    </div>
    <div class="field">
      <label>${t('fieldBirthTime')}</label>
      <div class="seg seg-time" data-seg="time">
        <input name="birthHour" inputmode="numeric" maxlength="2" placeholder="HH" aria-label="${t('fieldHour')}" data-pad="1" required />
        <span class="seg-sep">:</span>
        <input name="birthMinute" inputmode="numeric" maxlength="2" placeholder="MM" aria-label="${t('fieldMinute')}" data-pad="1" required />
      </div>
      <div class="hint">${t('hintBirthTime')}</div>
    </div>
    <div class="field">
      <label for="f-utcOffset">${t('fieldUtcOffset')}</label>
      <select id="f-utcOffset" name="utcOffset" required>${offs.map((o) => `<option value="${o}"${o === def ? ' selected' : ''}>UTC${o}</option>`).join('')}</select>
      <div class="hint">${t('hintUtcOffset')}</div>
    </div>`;
  }
  if (f === 'gender') {
    return `<div class="field">
      <label>${t('fieldGender')}</label>
      <div class="chips" role="radiogroup" aria-label="${t('fieldGender')}">
        <label class="chip opt"><input type="radio" name="gender" value="male" required /><span>${t('male')}</span></label>
        <label class="chip opt"><input type="radio" name="gender" value="female" required /><span>${t('female')}</span></label>
      </div>
    </div>`;
  }
  if (f === 'symbol') {
    return `<div class="field">
      <label for="f-symbol">${t('fieldSymbol')}</label>
      <div class="chips coin-chips">${COIN_LIST.slice(0, 8).map((c) => `<button type="button" class="chip coin" data-coin="${c}"><span>${c}</span></button>`).join('')}</div>
      <input id="f-symbol" name="symbol" type="text" maxlength="16" placeholder="BTC" autocapitalize="characters" spellcheck="false" required />
      <div class="hint">${t('hintSymbol')}</div>
    </div>`;
  }
  if (f === 'location') {
    return `<div class="field">
      <label for="f-location">${t('fieldLocation')}</label>
      <input id="f-location" name="location" type="text" maxlength="80" placeholder="Shanghai, China" required />
      <div class="hint">${t('hintLocation')}</div>
    </div>`;
  }
  if (f === 'wish') {
    return `<div class="field">
      <label for="f-wish">${t('fieldWish')} <span class="muted">(${t('optional')})</span></label>
      <textarea id="f-wish" name="wish" rows="3" maxlength="500"></textarea>
      <div class="hint"><span id="wish-count">0</span>/500 · ${t('hintWish')}</div>
    </div>`;
  }
  return '';
}

// Segmented inputs (bank/medical-app pattern): type digits only, auto-advance between boxes,
// backspace returns to the previous box, paste distributes digits, no delimiters to type.
function bindSegmented(root) {
  root.querySelectorAll('.seg').forEach((seg) => {
    const boxes = [...seg.querySelectorAll('input')];
    boxes.forEach((box, i) => {
      const width = Number(box.getAttribute('maxlength')) || 2;
      box.addEventListener('input', () => {
        const digits = box.value.replace(/\D/g, '').slice(0, width);
        if (digits !== box.value) box.value = digits;
        if (i === boxes.length - 1) {
          // last box of this segment: move into the next segment when it completes
          if (digits.length === width) {
            const segs = [...root.querySelectorAll('.seg')];
            const nextSeg = segs[segs.indexOf(seg) + 1];
            const nextBox = nextSeg && nextSeg.querySelector('input');
            if (nextBox) nextBox.focus();
          }
          return;
        }
        // auto-advance when the value cannot grow further: full width, or a leading digit
        // that already makes the next digit impossible (e.g. month 8 -> 08, day 4 -> 04)
        const first = digits[0];
        const impossible = width === 2 && digits.length === 1 && (
          (box.name === 'birthMonth' && first > '1') ||
          (box.name === 'birthDay' && first > '3') ||
          (box.name === 'birthHour' && first > '2')
        );
        if (digits.length === width || impossible) {
          if (impossible) box.value = digits.padStart(2, '0');
          boxes[i + 1].focus();
        }
      });
      box.addEventListener('keydown', (ev) => {
        if (ev.key === 'Backspace' && box.value === '' && i > 0) { boxes[i - 1].focus(); ev.preventDefault(); }
        if (ev.key === 'ArrowLeft' && i > 0 && box.selectionStart === 0) { boxes[i - 1].focus(); ev.preventDefault(); }
        if (ev.key === 'ArrowRight' && i < boxes.length - 1 && box.selectionStart === box.value.length) { boxes[i + 1].focus(); ev.preventDefault(); }
      });
      box.addEventListener('paste', (ev) => {
        const text = (ev.clipboardData || window.clipboardData).getData('text') || '';
        const digits = text.replace(/\D/g, '');
        if (!digits) return;
        ev.preventDefault();
        let pos = 0;
        for (let j = i; j < boxes.length && pos < digits.length; j++) {
          const w = Number(boxes[j].getAttribute('maxlength')) || 2;
          boxes[j].value = digits.slice(pos, pos + w);
          pos += w;
        }
        const next = boxes.find((b) => !b.value) || boxes[boxes.length - 1];
        next.focus();
      });
      box.addEventListener('blur', () => {
        if (box.dataset.pad === '1' && box.value && box.value.length < width) box.value = box.value.padStart(width, '0');
      });
      box.addEventListener('focus', () => { try { box.select(); } catch {} });
    });
  });
  const wish = root.querySelector('#f-wish');
  if (wish) {
    const c = root.querySelector('#wish-count');
    const upd = () => { if (c) c.textContent = String(wish.value.length); };
    wish.addEventListener('input', upd); upd();
  }
  const sym = root.querySelector('#f-symbol');
  if (sym) sym.addEventListener('blur', () => { sym.value = sym.value.trim().toUpperCase(); });
  root.querySelectorAll('[data-coin]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!sym) return;
      sym.value = b.dataset.coin;
      root.querySelectorAll('[data-coin]').forEach((x) => x.classList.toggle('on', x === b));
      sym.focus();
    });
    if (sym && sym.value && sym.value.toUpperCase() === b.dataset.coin) b.classList.add('on');
  });
  if (sym) sym.addEventListener('input', () => {
    root.querySelectorAll('[data-coin]').forEach((x) => x.classList.toggle('on', x.dataset.coin === sym.value.trim().toUpperCase()));
  });
}

function validateInput(input, svc) {
  if (svc.input.includes('birth')) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.birthDate || '');
    if (!m) return t('errBirthDate');
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || d < 1) return t('errBirthDate');
    const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (d > days[mo - 1]) return t('errBirthDate');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.birthTime || '')) return t('errBirthTime');
    if (!/^[+-]\d{2}:\d{2}$/.test(input.utcOffset || '')) return t('errUtcOffset');
  }
  if (svc.input.includes('gender') && !input.gender) return t('errGender');
  if (svc.input.includes('symbol') && !/^[A-Z0-9][A-Z0-9.\-]{0,14}$/.test(input.symbol || '')) return t('errSymbol');
  if (svc.input.includes('location') && (input.location || '').length < 2) return t('errLocation');
  return null;
}

function collectInput(form, svc) {
  const el = (name) => form.elements[name];
  const input = {};
  if (svc.input.includes('birth')) {
    const y = (el('birthYear')?.value || '').trim();
    const mo = (el('birthMonth')?.value || '').trim();
    const d = (el('birthDay')?.value || '').trim();
    const hh = (el('birthHour')?.value || '').trim();
    const mm = (el('birthMinute')?.value || '').trim();
    input.birthDate = y && mo && d ? `${y.padStart(4, '0')}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}` : '';
    input.birthTime = hh && mm ? `${hh.padStart(2, '0')}:${mm.padStart(2, '0')}` : '';
    input.utcOffset = el('utcOffset')?.value || '';
  }
  if (svc.input.includes('gender')) input.gender = el('gender')?.value || '';
  if (svc.input.includes('symbol')) input.symbol = (el('symbol')?.value || '').trim().toUpperCase();
  if (svc.input.includes('location')) input.location = (el('location')?.value || '').trim();
  if (svc.input.includes('wish')) input.wish = (el('wish')?.value || '').trim();
  return input;
}

async function waitReceipt(hash, timeoutMs = 180000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      const res = await fetch(state.chain.rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getTransactionReceipt', params: [hash] }) });
      const j = await res.json();
      if (j.result) return j.result;
    } catch {}
    if (Date.now() >= deadline) return null;
    await new Promise((z) => setTimeout(z, 2000));
  }
}
async function rpcCall(to, data) {
  const res = await fetch(state.chain.rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to, data }, 'latest'] }) });
  const j = await res.json();
  return j.result || '0x';
}
async function payWithWallet(order, svc) {
  const e = eth();
  if (!e) throw new Error(t('walletNoWallet'));
  await ensureChain();
  const [from] = await e.request({ method: 'eth_accounts' });
  const units = BigInt(order.price.amountBaseUnits);
  const usdc = '0x' + state.chain.usdc.slice(2).toLowerCase();
  const pad = (n) => n.toString(16).padStart(64, '0');
  if (state.payContract) {
    const c = state.payContract.toLowerCase();
    // check allowance first: skip the approve step when it already covers this order
    let allowanceOk = false;
    try {
      const data = '0xdd62ed3e' + from.slice(2).toLowerCase().padStart(64, '0') + c.slice(2).padStart(64, '0');
      allowanceOk = BigInt(await rpcCall(usdc, data)) >= units;
    } catch {}
    if (!allowanceOk) {
      const approveData = '0x095ea7b3' + c.replace(/^0x/, '').padStart(64, '0') + pad(units);
      const h1 = await e.request({ method: 'eth_sendTransaction', params: [{ from, to: usdc, data: approveData }] });
      const r1 = await waitReceipt(h1, 180000);
      if (!r1 || r1.status !== '0x1') throw new Error('USDC approval failed');
    }
    // pay(orderRef, slot): requested immediately after the approval confirms
    const ref = (order.orderRef || '0x' + order.orderId).replace(/^0x/, '').padStart(64, '0').slice(0, 64);
    const payData = '0xb12137eb' + ref + pad(BigInt(svc.slot));
    return e.request({ method: 'eth_sendTransaction', params: [{ from, to: state.payContract, data: payData }] });
  }
  const recipient = order.payTo.toLowerCase().replace(/^0x/, '').padStart(64, '0');
  const amount = units.toString(16).padStart(64, '0');
  return e.request({ method: 'eth_sendTransaction', params: [{ from, to: usdc, data: '0xa9059cbb' + recipient + amount }] });
}

function renderFlow(svc, order, phase, message) {
  const body = $('#flow-body'); if (!body) return;
  const steps = ['payTitle', 'verifying', 'generating'];
  const on = phase === 'order' ? 0 : phase === 'verify' ? 1 : 2;
  body.innerHTML = `
    <div class="steps-line">${steps.map((_, i) => `<i class="${i <= on ? 'on' : ''}"></i>`).join('')}</div>
    <div style="margin:10px 0 14px" class="muted">${esc(message || '')}</div>
    ${order ? `<div class="pricebar"><span>${t('payAmount')}</span><strong>${esc(order.price.display)} USDC</strong></div>
      <div class="mono" style="margin:10px 0">${esc(order.orderId)}</div>
      <div class="muted" style="font-size:12px">${t('payTo')}</div><div class="mono">${esc(order.payTo)}</div>
      ${order.txHash ? `<div class="muted" style="font-size:12px;margin-top:10px">tx</div><div class="mono">${esc(order.txHash)}</div>` : ''}
      ${phase === 'order' ? `<button class="btn ghost" style="margin-top:14px;width:100%" data-act="pay-again">${t('payTitle')}</button>` : ''}
      ${phase === 'verify' ? `<label>${t('txHash')}</label><input id="manual-tx" type="text" placeholder="0x…" /><button class="btn ghost" style="margin-top:10px;width:100%" data-act="verify-tx">${t('verify')}</button>` : ''}
    ` : ''}`;
}

let pollTimer = null;
function stopPoll() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }
async function pollOrder(orderId, token, svc) {
  stopPoll();
  const tick = async () => {
    try {
      const o = await api('GET', '/api/orders/' + orderId, { token });
      if (o.status === 'REPORT_READY') {
        stopPoll();
        const d = await api('GET', `/api/orders/${orderId}/deliverable`, { token });
        const payBtn = $('#pay-btn'); if (payBtn) { payBtn.disabled = false; payBtn.textContent = t('newOrder'); }
        const ok = $('#form-ok'); if (ok) ok.textContent = t('autoOpen');
        const flow = $('#flow-body'); if (flow) flow.innerHTML = `<div class="muted">${t('autoOpen')}</div><div style="margin-top:12px"><button class="btn ghost" data-act="reopen" data-id="${d.id}">${t('viewDeliverable')}</button></div>`;
        openDeliverableModal(d, { auto: true });
        await refreshMe(); if (state.route === '/wallet') render();
      } else if (o.status === 'FAILED' || o.status === 'EXPIRED') {
        stopPoll();
        const err = $('#form-err'); if (err) err.textContent = o.failure || o.status;
        const payBtn = $('#pay-btn'); if (payBtn) { payBtn.disabled = false; payBtn.textContent = t('createOrder'); }
      } else {
        const flow = $('#flow-body');
        if (flow) flow.innerHTML = `<div class="muted">${t('generating')}…</div><div class="mono" style="margin-top:10px">${esc(orderId)}</div>`;
      }
    } catch {}
  };
  pollTimer = setInterval(tick, 2500);
  tick();
}

function bindAgent(id) {
  const svc = state.services.find((s) => s.id === id);
  if (!svc) return;
  const form = $('#order-form');
  if (!form) return;
  bindSegmented(form);
  const err = $('#form-err'), ok = $('#form-ok'), btn = $('#pay-btn');
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    err.textContent = ''; ok.textContent = '';
    btn.disabled = true; btn.textContent = t('creating');
    try {
      if (!state.wallet || !state.me) {
        btn.textContent = t('paying');
        const okc = await connectWallet({ silent: true });
        if (!okc) throw new Error(t('connectFirst'));
      }
      const input = collectInput(form, svc);
      const bad = validateInput(input, svc);
      if (bad) throw new Error(bad);
      const order = await api('POST', '/api/orders', { body: { serviceId: svc.id, input, wallet: state.wallet } });
      const token = order.token;
      window.__lastOrderToken = token; window.__lastOrderId = order.orderId; window.__lastOrder = { order, svc };
      renderFlow(svc, order, 'order', t('orderCreated'));
      btn.textContent = t('paying');
      let txHash = null;
      try {
        txHash = await payWithWallet(order, svc);
      } catch (e1) {
        renderFlow(svc, order, 'order', t('payManual') + (e1?.message ? ' (' + e1.message + ')' : ''));
        btn.disabled = false; btn.textContent = t('createOrder');
        return;
      }
      renderFlow(svc, order, 'verify', t('txSubmitted'));
      btn.textContent = t('verifying');
      let o = null, lastErr = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try { o = await api('POST', `/api/orders/${order.orderId}/tx`, { token, body: { txHash } }); break; }
        catch (e2) {
          lastErr = e2;
          if (e2.code === 'tx_not_found' && attempt < 2) { await new Promise((r) => setTimeout(r, 4000)); continue; }
          break;
        }
      }
      if (!o) {
        renderFlow(svc, order, 'verify', (lastErr?.message || 'Verification failed') + ' — ' + t('willAppearInDestiny'));
        btn.disabled = false; btn.textContent = t('createOrder');
        return;
      }
      renderFlow(svc, o, 'generating', t('verified'));
      btn.textContent = t('generating') + '…';
      pollOrder(order.orderId, token, svc);
    } catch (e) {
      err.textContent = e.message || 'Error';
      btn.disabled = false; btn.textContent = t('createOrder');
    }
  });
  // delegated actions in flow card
  const flow = $('#flow-body');
  if (flow) flow.addEventListener('click', async (ev) => {
    const act = ev.target?.dataset?.act; if (!act) return;
    if (act === 'reopen') {
      const d = await api('GET', '/api/deliverables/' + ev.target.dataset.id);
      openDeliverableModal(d);
    }
  });
}

// ---------- router ----------
function render() {
  const path = state.route;
  let body = '';
  if (path === '/') body = homePage();
  else if (path === '/services') body = servicesPage();
  else if (path === '/wallet') body = walletPage();
  else if (path === '/whitepaper') body = whitepaperPage();
  else if (path === '/docs') body = docsPage();
  else if (path === '/userguide') body = userguidePage();
  else if (path.startsWith('/agent/')) body = agentPage(path.slice('/agent/'.length));
  else body = homePage();
  $('#app').innerHTML = header() + body + footer();
  if (path === '/') bindHome();
  if (path.startsWith('/agent/')) bindAgent(path.slice('/agent/'.length));
  if (path === '/wallet') {
    $$('[data-act="open-doc"]').forEach((b) => b.addEventListener('click', async () => {
      try { const d = await api('GET', '/api/deliverables/' + b.dataset.id); openDeliverableModal(d); } catch (e) { toast(e.message); }
    }));
  }
  window.scrollTo(0, 0);
}
function navigate(path) {
  if (state.route === path) return;
  history.pushState({}, '', path);
  state.route = path;
  stopPoll();
  render();
}
document.addEventListener('click', async (ev) => {
  if (!ev.target.closest('details.wmenu')) document.querySelectorAll('details.wmenu[open]').forEach((d) => { d.open = false; });
  const nav = ev.target.closest('[data-nav]');
  if (nav) { ev.preventDefault(); navigate(nav.getAttribute('href')); return; }
  const act = ev.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  if (act === 'lang') { state.lang = state.lang === 'en' ? 'zh' : 'en'; localStorage.setItem('st_lang', state.lang); render(); }
  else if (act === 'connect') { const ok = await connectWallet(); if (ok) { await refreshMe(); render(); } }
  else if (act === 'pay-again') {
    const ctx = window.__lastOrder; if (!ctx) return;
    const btn = $('#pay-btn'); const err = $('#form-err');
    try {
      if (btn) { btn.disabled = true; btn.textContent = t('paying'); }
      const txHash = await payWithWallet(ctx.order, ctx.svc);
      renderFlow(ctx.svc, ctx.order, 'verify', t('txSubmitted'));
      let o = null, lastErr = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try { o = await api('POST', `/api/orders/${ctx.order.orderId}/tx`, { token: window.__lastOrderToken, body: { txHash } }); break; }
        catch (e2) { lastErr = e2; if (e2.code === 'tx_not_found' && attempt < 2) { await new Promise((r) => setTimeout(r, 4000)); continue; } break; }
      }
      if (!o) { renderFlow(ctx.svc, ctx.order, 'verify', (lastErr?.message || 'Verification failed') + ' — ' + t('willAppearInDestiny')); return; }
      renderFlow(ctx.svc, o, 'generating', t('verified'));
      pollOrder(ctx.order.orderId, window.__lastOrderToken, ctx.svc);
    } catch (e) { if (err) err.textContent = e.message || 'Error'; if (btn) { btn.disabled = false; btn.textContent = t('createOrder'); } }
  }
  else if (act === 'copy-wallet') {
    document.querySelectorAll('details.wmenu[open]').forEach((d) => { d.open = false; });
    const ok = await copyText(state.wallet || '');
    toast(ok ? t('copied') : (state.wallet || ''));
  }
  else if (act === 'disconnect') disconnect();
  else if (act === 'wallet') navigate('/wallet');
  else if (act === 'close-modal') closeModal();
  else if (act === 'verify-tx') {
    const input = $('#manual-tx'); const err = $('#form-err');
    const orderId = $('.mono')?.textContent?.trim();
    // find order id from flow: re-read from last created
    const tx = input?.value?.trim();
    if (!tx) return;
    try {
      const orderIdFromDom = [...$$('#flow-body .mono')].map((e) => e.textContent.trim()).find((s) => s.startsWith('ord_'));
      if (!orderIdFromDom) return;
      const token = (window.__lastOrderId === orderIdFromDom ? window.__lastOrderToken : null) || localStorage.getItem('st_last_order_token_' + orderIdFromDom);
      const o = await api('POST', `/api/orders/${orderIdFromDom}/tx`, { token, body: { txHash: tx } });
      toast(t('verified')); const svc = state.services.find((s) => s.id === o.serviceId); renderFlow(svc, o, 'generating', t('verified')); pollOrder(orderIdFromDom, token, svc);
    } catch (e) { if (err) err.textContent = e.message; }
  }
});
window.addEventListener('popstate', () => { state.route = location.pathname; stopPoll(); render(); });

// expose last token for manual verify
const _origApi = api;
async function boot() {
  try {
    const r = await api('GET', '/api/services');
    state.services = r.services; state.chain = r.chain; state.payTo = r.payTo; state.payContract = r.payContract; state.base = r.base;
  } catch (e) { document.getElementById('app').innerHTML = '<div class="wrap sect"><h2>Service unavailable</h2></div>'; return; }
  if (state.token) {
    if (!state.wallet) { state.token = null; localStorage.removeItem('st_token'); }
    else await refreshMe();
  }
  if (window.ethereum) {
    try {
      const accts = await window.ethereum.request({ method: 'eth_accounts' });
      const active = accts && accts[0] ? accts[0].toLowerCase() : null;
      if (state.wallet && active !== state.wallet) {
        // Browser account changed since last visit: do not show the previous wallet's data.
        state.wallet = null; state.token = null; state.me = null;
        localStorage.removeItem('st_token'); localStorage.removeItem('st_wallet');
      }
    } catch {}
    if (typeof window.ethereum.on === 'function') {
      window.ethereum.on('accountsChanged', (accts) => {
        const active = accts && accts[0] ? accts[0].toLowerCase() : null;
        if (active !== state.wallet) {
          state.wallet = null; state.token = null; state.me = null;
          localStorage.removeItem('st_token'); localStorage.removeItem('st_wallet');
          render();
        }
      });
    }
  }
  render();
}
boot();
