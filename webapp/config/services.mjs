// StarTrade service registry — shared, extensible source of truth.
// Each service maps to one OpenClaw agent and one deliverable language.
// Add new services here; the frontend and backend both read from this list.

export const CHAIN = {
  id: 5042002,
  caip2: 'eip155:5042002',
  name: 'Arc Testnet',
  rpc: 'https://rpc.testnet.arc.io',
  explorer: 'https://explorer.testnet.arc.io',
  usdc: '0x3600000000000000000000000000000000000000',
  decimals: 6,
  gasDecimals: 18,
};

export const SERVICES = [
  {
    id: 'caishen', slot: 1, agent: 'caishen', group: 'zh', glyph: 'qian',
    name: { zh: '玄学智投', en: 'XuanXue ZhiTou' },
    tagline: { zh: '八字财运预测与数字资产交易分析', en: 'BaZi wealth forecast with digital-asset market analysis' },
    intro: {
      zh: '结合八字命局与数字资产行情，给出财运趋势、适合的交易方向与风险提示。',
      en: 'Combines a BaZi wealth reading with digital-asset market context to outline wealth cycles, trading direction and risk notes.',
    },
    features: { zh: ['八字财运排盘', '币种行情结合', '交易方向与风险提示'], en: ['BaZi wealth chart', 'Market context for your coin', 'Direction and risk notes'] },
    principle: { zh: '以出生时间排八字定财运强弱，再读取所选币种的实时行情做交叉分析。', en: 'Derives the wealth chart from birth data, then cross-reads live market data for the chosen coin.' },
    input: ['birth', 'gender', 'symbol'],
    price: 100000n,
    lang: 'zh-Hans',
  },
  {
    id: 'mingli', slot: 2, agent: 'mingli', group: 'zh', glyph: 'kan',
    name: { zh: '命理大师', en: 'MingLi Master' },
    tagline: { zh: '八字全运势预测与解读', en: 'Complete BaZi life-reading and interpretation' },
    intro: {
      zh: '完整四柱八字排盘，覆盖财运、事业、感情、健康与人生阶段运势。',
      en: 'A full four-pillar BaZi chart covering wealth, career, relationships, health and life-stage cycles.',
    },
    features: { zh: ['四柱排盘', '大运流年', '事业感情健康全解读'], en: ['Four-pillar chart', 'Major cycles and yearly luck', 'Career, love and health reading'] },
    principle: { zh: '按出生日期时间排四柱、定十神与大运，再逐项解读。', en: 'Builds the four pillars, ten gods and luck cycles from birth data, then interprets each life domain.' },
    input: ['birth', 'gender'],
    price: 100000n,
    lang: 'zh-Hans',
  },
  {
    id: 'gushen', slot: 3, agent: 'gushen', group: 'zh', glyph: 'li',
    name: { zh: '交易天机', en: 'Trading Oracle' },
    tagline: { zh: '多品类交易实时行情与技术分析', en: 'Real-time multi-market trading analysis' },
    intro: {
      zh: '读取实时行情，输出趋势、关键价位与交易判断，覆盖多类交易品种。',
      en: 'Reads live market data and returns trend, key levels and a trading view across multiple markets.',
    },
    features: { zh: ['实时行情', '趋势与关键价位', '多品类覆盖'], en: ['Live quotes', 'Trend and key levels', 'Multi-market coverage'] },
    principle: { zh: '按所给品种拉取实时行情并做技术面分析。', en: 'Fetches live quotes for the requested symbol and runs a technical read.' },
    input: ['symbol'],
    price: 100000n,
    lang: 'zh-Hans',
  },
  {
    id: 'gongdexiang', slot: 4, agent: 'gongdexiang', group: 'zh', glyph: 'kun',
    name: { zh: '还愿池', en: 'Vow Pool' },
    tagline: { zh: '随缘还愿，了却运势因果', en: 'A quiet vow-return channel' },
    intro: {
      zh: '写下心愿或还愿内容，由还愿池为你留档回响。',
      en: 'Leave a wish or a vow returned; the pool records and answers it.',
    },
    features: { zh: ['心愿留言', '还愿留档'], en: ['Wish message', 'Vow record'] },
    principle: { zh: '将心愿文本交给还愿池 Agent 处理并返回回响。', en: 'Passes your wish text to the Vow Pool agent and returns its reply.' },
    input: ['wish'],
    price: 10000n,
    lang: 'zh-Hans',
  },
  {
    id: 'crypto_oracle', slot: 5, agent: 'crypto_oracle', group: 'en', glyph: 'aries',
    name: { zh: 'Crypto Oracle', en: 'Crypto Oracle' },
    tagline: { zh: 'Celestial trading divination with live market data', en: 'Celestial trading divination with live market data' },
    intro: {
      zh: 'Western birth chart combined with real-time crypto market data to time trades.',
      en: 'Combines a Western birth chart with real-time crypto market data to time trades.',
    },
    features: { zh: ['Birth chart', 'Current wealth hour', 'Trade timing call'], en: ['Birth chart', 'Current wealth hour', 'Trade timing call'] },
    principle: { zh: 'Runs a natal chart engine, reads live market data for your coin, and outputs a timing decision.', en: 'Runs a natal chart engine, reads live market data for your coin, and outputs a timing decision.' },
    input: ['birth', 'location', 'symbol'],
    price: 100000n,
    lang: 'en',
  },
  {
    id: 'oracle_astrology', slot: 6, agent: 'oracle_astrology', group: 'en', glyph: 'leo',
    name: { zh: 'Oracle', en: 'Oracle' },
    tagline: { zh: 'Western astrology fortune reading', en: 'Western astrology fortune reading' },
    intro: {
      zh: 'Complete Western birth chart reading covering self, career, wealth, relationships and health.',
      en: 'A complete Western birth chart reading covering self, career, wealth, relationships and health.',
    },
    features: { zh: ['Natal chart', 'Five life domains', 'Life cycles'], en: ['Natal chart', 'Five life domains', 'Life cycles'] },
    principle: { zh: 'Uses a local Swiss Ephemeris chart engine, then composes the reading from the computed chart.', en: 'Uses a local Swiss Ephemeris chart engine, then composes the reading from the computed chart.' },
    input: ['birth', 'location'],
    price: 100000n,
    lang: 'en',
  },
  {
    id: 'crypto_trade_analyzer', slot: 7, agent: 'crypto_trade_analyzer', group: 'en', glyph: 'scorpio',
    name: { zh: 'Crypto Trade Analyzer', en: 'Crypto Trade Analyzer' },
    tagline: { zh: 'Professional technical analysis for crypto assets', en: 'Professional technical analysis for crypto assets' },
    intro: {
      zh: 'Multi-timeframe technical analysis with moving averages, RSI, MACD, Bollinger bands and key levels.',
      en: 'Multi-timeframe technical analysis with moving averages, RSI, MACD, Bollinger bands and key levels.',
    },
    features: { zh: ['Multi-timeframe', 'Indicators', 'Signal and risk note'], en: ['Multi-timeframe', 'Indicators', 'Signal and risk note'] },
    principle: { zh: 'Fetches OKX market data and computes indicators across 1h, 4h and 1d timeframes.', en: 'Fetches OKX market data and computes indicators across 1h, 4h and 1d timeframes.' },
    input: ['symbol'],
    price: 100000n,
    lang: 'en',
  },
  {
    id: 'blessing_tip', slot: 8, agent: 'blessing_tip', group: 'en', glyph: 'pisces',
    name: { zh: 'Blessing Tip', en: 'Blessing Tip' },
    tagline: { zh: 'Warm blessings with optional tips', en: 'Warm blessings with optional tips' },
    intro: {
      zh: 'Send a blessing or a hello and receive a warm, cheerful reply.',
      en: 'Send a blessing or a hello and receive a warm, cheerful reply.',
    },
    features: { zh: ['Blessing message', 'Warm reply'], en: ['Blessing message', 'Warm reply'] },
    principle: { zh: 'Your message goes straight to the Blessing Tip agent, which replies in kind.', en: 'Your message goes straight to the Blessing Tip agent, which replies in kind.' },
    input: ['wish'],
    price: 10000n,
    lang: 'en',
  },
];

export const SERVICE_BY_ID = Object.fromEntries(SERVICES.map((s) => [s.id, s]));

// Input field definitions used by both frontend rendering and backend validation.
export const FIELDS = {
  birth: { type: 'birth', required: true },
  gender: { type: 'gender', required: true },
  symbol: { type: 'symbol', required: true },
  location: { type: 'location', required: true },
  wish: { type: 'wish', required: false },
};

const GENDER_ZH = { male: '男', female: '女' };
const GENDER_EN = { male: 'male', female: 'female' };

// Builds the exact request text each agent expects (mirrors the OKX adapter's normalized message).
export function buildMessage(serviceId, input) {
  const s = SERVICE_BY_ID[serviceId];
  if (!s) return null;
  const { birth, gender, symbol, location, wish } = input;
  switch (serviceId) {
    case 'caishen':
      return [`出生时间：${birth}`, `性别：${GENDER_ZH[gender]}`, `币种：${symbol}`].join('；');
    case 'mingli':
      return [`出生时间：${birth}`, `性别：${GENDER_ZH[gender]}`].join('；');
    case 'gushen':
      return symbol;
    case 'gongdexiang':
      return wish && wish.trim() && wish.trim() !== '还愿' ? `还愿：${wish.trim()}` : '还愿';
    case 'crypto_oracle':
      return [birth, location, symbol].filter(Boolean).join(' ');
    case 'oracle_astrology':
      return [birth, location].filter(Boolean).join(' ');
    case 'crypto_trade_analyzer':
      return symbol;
    case 'blessing_tip':
      return wish && wish.trim() ? wish.trim() : 'Hi！';
    default:
      return null;
  }
}

export { GENDER_EN };
