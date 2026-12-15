/**
 * Nodex 分流增强脚本（全量版）
 * 源仓库：本地开源包 nodex-config-pack（MIT）
 * 契约：Nodex「规则 → 脚本覆写」main(config, options)；
 *       回写 proxy-groups / rule-providers / rules（内核映射）。
 * 移植自 MyClash 的可行子集：地区组 / 倍率组 / 家宽组 / 服务分流组开关化 /
 *       极简分流 / 屏蔽代理 QUIC / 主组增强。
 * 沙箱限制（做不到）：节点改名、全局过滤节点、自定义节点、链式代理、私有 DNS/hosts。
 * options 均为布尔开关（脚本设置里添加同名开关）；未添加时用默认值（见 DEFAULTS）。
 */
const LITE = false;
const TEST_URL = 'https://www.gstatic.com/generate_204';

const DEFAULTS = {
  blockAds: true,            // 广告拦截
  defaultGroup: true,        // 生成顶层「默认代理」选择组（地区/倍率/其他/测速组为其成员），服务组默认指向它
  regionGroups: true,        // 按节点名生成地区自动选择组
  regionSelect: false,       // 额外生成地区手动选择组
  rateGroups: true,          // 低倍率 / 高倍率组
  homeBroadband: true,       // 家宽（住宅/原生）组
  enhanceMainGroup: true,    // 把生成的组并入主选择组
  addAllNodes: false,        // 服务组直接包含所有节点（否则=主组+地区组）
  minimalMode: false,        // 极简国内外分流（替换订阅规则尾部）
  blockQuic: false,          // 屏蔽非国内目标的 QUIC(UDP/443)
  excludeHighRate: false,    // 生成组中排除高倍率节点
  excludeLowRate: false,     // 生成组中排除低倍率节点
};

// 服务分流目录：{G} 为目标策略组占位符；default 为默认开关
const SERVICES = [
  { key: 'AI', name: 'AI', default: true, rules: [
    'DOMAIN-SUFFIX,openai.com,{G}', 'DOMAIN-SUFFIX,chatgpt.com,{G}', 'DOMAIN-SUFFIX,oaistatic.com,{G}',
    'DOMAIN-SUFFIX,oaiusercontent.com,{G}', 'DOMAIN-SUFFIX,anthropic.com,{G}', 'DOMAIN-SUFFIX,claude.ai,{G}',
    'DOMAIN-SUFFIX,claude.com,{G}', 'DOMAIN-SUFFIX,perplexity.ai,{G}', 'DOMAIN-SUFFIX,poe.com,{G}',
    'DOMAIN-SUFFIX,cursor.com,{G}', 'DOMAIN-SUFFIX,huggingface.co,{G}', 'DOMAIN-SUFFIX,mistral.ai,{G}',
    'DOMAIN,copilot.microsoft.com,{G}' ] },
  { key: 'YouTube', name: 'YouTube', default: true, rules: [
    'DOMAIN-SUFFIX,youtube.com,{G}', 'DOMAIN-SUFFIX,youtu.be,{G}', 'DOMAIN-SUFFIX,googlevideo.com,{G}',
    'DOMAIN-SUFFIX,ytimg.com,{G}', 'DOMAIN-SUFFIX,youtube-nocookie.com,{G}' ] },
  { key: 'Google', name: 'Google', default: true, rules: [
    'DOMAIN-SUFFIX,google.com,{G}', 'DOMAIN-SUFFIX,googleapis.com,{G}', 'DOMAIN-SUFFIX,gstatic.com,{G}',
    'DOMAIN-SUFFIX,googleusercontent.com,{G}', 'DOMAIN-SUFFIX,gvt1.com,{G}', 'DOMAIN-SUFFIX,gvt2.com,{G}',
    'DOMAIN-SUFFIX,recaptcha.net,{G}' ] },
  { key: 'Telegram', name: 'Telegram', default: true, rules: [
    'DOMAIN-SUFFIX,telegram.org,{G}', 'DOMAIN-SUFFIX,t.me,{G}', 'DOMAIN-SUFFIX,telegra.ph,{G}',
    'DOMAIN-SUFFIX,telegram.me,{G}', 'DOMAIN-SUFFIX,tdesktop.com,{G}',
    'IP-CIDR,91.108.4.0/22,{G},no-resolve', 'IP-CIDR,91.108.8.0/22,{G},no-resolve',
    'IP-CIDR,91.108.12.0/22,{G},no-resolve', 'IP-CIDR,91.108.16.0/22,{G},no-resolve',
    'IP-CIDR,91.108.20.0/22,{G},no-resolve', 'IP-CIDR,91.108.56.0/22,{G},no-resolve',
    'IP-CIDR,149.154.160.0/20,{G},no-resolve', 'IP-CIDR,185.76.151.0/24,{G},no-resolve' ] },
  { key: 'Netflix', name: 'Netflix', default: true, rules: [
    'DOMAIN-SUFFIX,netflix.com,{G}', 'DOMAIN-SUFFIX,nflxvideo.net,{G}', 'DOMAIN-SUFFIX,nflximg.net,{G}',
    'DOMAIN-SUFFIX,nflxso.net,{G}', 'DOMAIN-SUFFIX,nflxext.com,{G}' ] },
  { key: 'Disney', name: 'Disney+', default: true, rules: [
    'DOMAIN-SUFFIX,disneyplus.com,{G}', 'DOMAIN-SUFFIX,bamgrid.com,{G}', 'DOMAIN-SUFFIX,dssott.com,{G}' ] },
  { key: 'Spotify', name: 'Spotify', default: true, rules: [
    'DOMAIN-SUFFIX,spotify.com,{G}', 'DOMAIN-SUFFIX,scdn.co,{G}', 'DOMAIN-SUFFIX,spotifycdn.com,{G}' ] },
  { key: 'TikTok', name: 'TikTok', default: true, rules: [
    'DOMAIN-SUFFIX,tiktok.com,{G}', 'DOMAIN-SUFFIX,tiktokv.com,{G}', 'DOMAIN-SUFFIX,tiktokcdn.com,{G}',
    'DOMAIN-SUFFIX,musical.ly,{G}', 'DOMAIN-SUFFIX,byteoversea.com,{G}' ] },
  { key: 'Twitter', name: 'Twitter', default: true, rules: [
    'DOMAIN-SUFFIX,twitter.com,{G}', 'DOMAIN-SUFFIX,x.com,{G}', 'DOMAIN-SUFFIX,twimg.com,{G}',
    'DOMAIN-SUFFIX,t.co,{G}' ] },
  { key: 'GitHub', name: 'GitHub', default: true, rules: [
    'DOMAIN-SUFFIX,github.com,{G}', 'DOMAIN-SUFFIX,githubusercontent.com,{G}',
    'DOMAIN-SUFFIX,githubassets.com,{G}', 'DOMAIN-SUFFIX,github.io,{G}' ] },
  { key: 'Steam', name: 'Steam', default: true, rules: [
    'DOMAIN-SUFFIX,steamcommunity.com,{G}', 'DOMAIN-SUFFIX,steampowered.com,{G}',
    'DOMAIN-SUFFIX,steamgames.com,{G}', 'DOMAIN-SUFFIX,steamusercontent.com,{G}' ] },
  { key: 'FCM', name: 'FCM', default: true, rules: [
    'DOMAIN-SUFFIX,mtalk.google.com,{G}', 'DOMAIN-SUFFIX,mtalk4.google.com,{G}',
    'DOMAIN-SUFFIX,alt1-mtalk.google.com,{G}', 'DOMAIN-SUFFIX,alt2-mtalk.google.com,{G}',
    'DOMAIN-SUFFIX,alt3-mtalk.google.com,{G}', 'DOMAIN-SUFFIX,alt4-mtalk.google.com,{G}',
    'DOMAIN-SUFFIX,alt5-mtalk.google.com,{G}', 'DOMAIN-SUFFIX,alt6-mtalk.google.com,{G}',
    'DOMAIN-SUFFIX,alt7-mtalk.google.com,{G}', 'DOMAIN-SUFFIX,alt8-mtalk.google.com,{G}',
    'DOMAIN-SUFFIX,clients.google.com,{G}' ] },
  { key: 'Microsoft', name: 'Microsoft', default: false, rules: [
    'DOMAIN-SUFFIX,microsoft.com,{G}', 'DOMAIN-SUFFIX,microsoftonline.com,{G}', 'DOMAIN-SUFFIX,live.com,{G}',
    'DOMAIN-SUFFIX,outlook.com,{G}', 'DOMAIN-SUFFIX,office.com,{G}', 'DOMAIN-SUFFIX,office.net,{G}',
    'DOMAIN-SUFFIX,bing.com,{G}' ] },
  { key: 'Apple', name: 'Apple', default: false, rules: [
    'DOMAIN-SUFFIX,apple.com,{G}', 'DOMAIN-SUFFIX,icloud.com,{G}', 'DOMAIN-SUFFIX,mzstatic.com,{G}',
    'DOMAIN-SUFFIX,aaplimg.com,{G}' ] },
  { key: 'Reddit', name: 'Reddit', default: false, rules: [
    'DOMAIN-SUFFIX,reddit.com,{G}', 'DOMAIN-SUFFIX,redd.it,{G}', 'DOMAIN-SUFFIX,redditmedia.com,{G}' ] },
  { key: 'Meta', name: 'Meta', default: false, rules: [
    'DOMAIN-SUFFIX,facebook.com,{G}', 'DOMAIN-SUFFIX,instagram.com,{G}', 'DOMAIN-SUFFIX,fbcdn.net,{G}',
    'DOMAIN-SUFFIX,whatsapp.com,{G}', 'DOMAIN-SUFFIX,threads.net,{G}' ] },
  { key: 'Line', name: 'Line', default: false, rules: [
    'DOMAIN-SUFFIX,line.me,{G}', 'DOMAIN-SUFFIX,line-apps.com,{G}', 'DOMAIN-SUFFIX,line-scdn.net,{G}' ] },
  { key: 'Emby', name: 'Emby', default: false, rules: [
    'DOMAIN-SUFFIX,emby.media,{G}', 'DOMAIN-KEYWORD,emby,{G}' ] },
  { key: 'PikPak', name: 'PikPak', default: false, rules: [
    'DOMAIN-SUFFIX,pikpak.com,{G}', 'DOMAIN-SUFFIX,pikpakdrive.com,{G}' ] },
  { key: 'Crypto', name: 'Crypto', default: false, rules: [
    'DOMAIN-SUFFIX,binance.com,{G}', 'DOMAIN-SUFFIX,okx.com,{G}', 'DOMAIN-SUFFIX,coinbase.com,{G}',
    'DOMAIN-SUFFIX,coingecko.com,{G}', 'DOMAIN-SUFFIX,coinmarketcap.com,{G}' ] },
  { key: 'PayPal', name: 'PayPal', default: false, rules: [
    'DOMAIN-SUFFIX,paypal.com,{G}', 'DOMAIN-SUFFIX,paypalobjects.com,{G}' ] },
  { key: 'Patreon', name: 'Patreon', default: false, rules: [
    'DOMAIN-SUFFIX,patreon.com,{G}', 'DOMAIN-SUFFIX,patreonusercontent.com,{G}' ] },
  { key: 'EHentai', name: 'EHentai', default: false, rules: [
    'DOMAIN-SUFFIX,e-hentai.org,{G}', 'DOMAIN-SUFFIX,exhentai.org,{G}', 'DOMAIN-SUFFIX,hath.network,{G}' ] },
];
const LITE_KEYS = ['AI','YouTube','Google','Telegram','Netflix','Disney','Spotify','TikTok','Twitter','GitHub','Steam','FCM'];
const SERVICE_DEFAULTS = Object.fromEntries(SERVICES.map(s => [s.key, s.default]));

const REGIONS = [
  { key: 'HK', label: '🇭🇰 香港', re: /香港|Hong ?Kong|HKG|🇭|\bHK\b/i },
  { key: 'JP', label: '🇯🇵 日本', re: /日本|Japan|JPN|东京|大阪|🇯🇵|\bJP\b/i },
  { key: 'SG', label: '🇸🇬 新加坡', re: /新加坡|Singapore|SGP|狮城|🇸🇬|\bSG\b/i },
  { key: 'TW', label: '🇨🇳 台湾', re: /台湾|Taiwan|TWN|台北|高雄|🇹🇼|\bTW\b/i },
  { key: 'KR', label: '🇰🇷 韩国', re: /韩国|Korea|KOR|首尔|🇰🇷|\bKR\b/i },
  { key: 'US', label: '🇺🇸 美国', re: /美国|United ?States|USA|洛杉矶|西雅图|纽约|圣何塞|硅谷|🇺🇸|\bUS\b/i },
];
const AU_GUARD = /澳洲|澳大利亚|Australia|Sydney|悉尼|墨尔本|\bAU\b/i;

// 国内直连前置（下载/更新/联网检测，避免被服务组误代理）
const CN_DIRECT_PREFIX = [
  'DOMAIN-SUFFIX,steamcontent.com,DIRECT', 'DOMAIN-SUFFIX,steamserver.net,DIRECT',
  'DOMAIN-SUFFIX,steamstatic.com,DIRECT', 'DOMAIN-SUFFIX,steamchina.com,DIRECT',
  'DOMAIN-SUFFIX,windowsupdate.com,DIRECT', 'DOMAIN-SUFFIX,delivery.mp.microsoft.com,DIRECT',
  'DOMAIN-SUFFIX,msftconnecttest.com,DIRECT', 'DOMAIN-SUFFIX,msftncsi.com,DIRECT',
];
const PRIVATE_RULES = [
  'GEOSITE,private,DIRECT',
  'IP-CIDR,127.0.0.0/8,DIRECT,no-resolve', 'IP-CIDR,10.0.0.0/8,DIRECT,no-resolve',
  'IP-CIDR,172.16.0.0/12,DIRECT,no-resolve', 'IP-CIDR,192.168.0.0/16,DIRECT,no-resolve',
  'IP-CIDR,100.64.0.0/10,DIRECT,no-resolve', 'IP-CIDR6,fe80::/10,DIRECT,no-resolve',
  'IP-CIDR6,fc00::/7,DIRECT,no-resolve',
];

function parseRate(name) {
  let m = name.match(/[*xX×]\s*(\d+(?:\.\d+)?)/) || name.match(/倍率\s*[:：]?\s*(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : 1;
}
function detectRegion(name) {
  if (AU_GUARD.test(name)) return null;
  for (const r of REGIONS) {
    if (r.key === 'KR' && LITE) continue;
    if (r.re.test(name)) return r;
  }
  return null;
}

function main(config, options) {
  const opt = (k) => (options && typeof options[k] === 'boolean') ? options[k] : (k in SERVICE_DEFAULTS ? SERVICE_DEFAULTS[k] : DEFAULTS[k]);
  const groups = Array.isArray(config['proxy-groups']) ? config['proxy-groups'] : [];
  const providers = (config['rule-providers'] && typeof config['rule-providers'] === 'object') ? config['rule-providers'] : {};
  const baseRules = Array.isArray(config.rules) ? config.rules : [];
  const names = (Array.isArray(config.proxies) ? config.proxies : []).map(p => p && p.name).filter(n => typeof n === 'string' && n);
  if (!names.length || !groups.length) return config;

  const mainGroup = groups.find(g => g && g.type === 'select') || groups[0];
  const target = mainGroup.name;
  const groupNames = new Set(groups.map(g => g && g.name));
  const proxyNames = new Set(names);

  const nodeBacked = groups.filter(g => g && (g.type === 'url-test' || g.type === 'fallback' || g.type === 'load-balance')).map(g => g.name);
  const rateOf = new Map(names.map(n => [n, parseRate(n)]));
  const usable = names.filter(n => !(opt('excludeHighRate') && rateOf.get(n) > 1) && !(opt('excludeLowRate') && rateOf.get(n) < 1));

  const generated = [];
  const addGroup = (g) => {
    let n = g.name;
    if (groupNames.has(n)) return n; // 同名组已存在（含上一轮生成）→ 复用，保证幂等
    if (proxyNames.has(n)) {         // 与节点重名 → 加后缀防自指环
      const cand = n + '·组';
      if (groupNames.has(cand)) return cand;
      n = cand;
      while (proxyNames.has(n) || groupNames.has(n)) n += '·组';
    }
    groupNames.add(n); generated.push({ ...g, name: n }); return n;
  };
  const urlTest = (name, members) => ({ name, type: 'url-test', url: TEST_URL, interval: 300, tolerance: 50, proxies: members });

  const regionLabels = [];
  if (opt('regionGroups')) {
    for (const r of REGIONS) {
      if (r.key === 'KR' && LITE) continue;
      const members = usable.filter(n => { const d = detectRegion(n); return d && d.key === r.key; });
      if (!members.length) continue;
      regionLabels.push(addGroup(urlTest(r.label, members)));
      if (opt('regionSelect')) addGroup({ name: r.label + '·手动', type: 'select', proxies: members });
    }
  }
  const rateNames = [];
  if (opt('rateGroups')) {
    const low = usable.filter(n => rateOf.get(n) < 1);
    const high = usable.filter(n => rateOf.get(n) > 1);
    if (low.length) rateNames.push(addGroup(urlTest('低倍率', low)));
    if (high.length) rateNames.push(addGroup(urlTest('高倍率', high)));
  }
  let homeName = null;
  if (opt('homeBroadband') && !LITE) {
    const home = usable.filter(n => /家宽|住宅|原生|Residential|Native/i.test(n));
    if (home.length) homeName = addGroup(urlTest('家宽', home));
  }

  let otherName = null;
  if (opt('defaultGroup')) {
    const others = usable.filter(n => !detectRegion(n));
    if (others.length) otherName = addGroup({ name: '其他节点', type: 'select', proxies: others });
  }
  let defaultName = null;
  if (opt('defaultGroup')) {
    const dm = [...regionLabels, ...rateNames];
    if (homeName) dm.push(homeName);
    if (otherName) dm.push(otherName);
    dm.push(...nodeBacked);
    // Nodex 界面按组名排序（localeCompare），'#' 排在字母/汉字前 → 保证置顶显示
    if (dm.length) defaultName = addGroup({ name: '#默认代理', type: 'select', proxies: [...new Set(dm)] });
  }

  const catalog = LITE ? SERVICES.filter(s => LITE_KEYS.includes(s.key)) : SERVICES;
  const serviceNames = [];
  const svcFinal = {};
  for (const s of catalog) {
    if (!opt(s.key)) continue;
    // 成员不含主组：主组会并入服务组（enhanceMainGroup），含主组会成环被内核拒绝
    let members = opt('addAllNodes') ? usable.slice() : [...(defaultName ? [defaultName] : []), ...regionLabels, ...rateNames, ...nodeBacked];
    if (!members.length) members = usable.slice();
    const fn = addGroup({ name: s.name, type: 'select', proxies: [...new Set(members)] });
    serviceNames.push(fn); svcFinal[s.key] = fn;
  }

  const generatedNames = generated.map(g => g.name);
  let outGroups = groups.map(g => {
    if (opt('enhanceMainGroup') && g && g.name === target && g.type === 'select') {
      return { ...g, proxies: [...new Set([...(Array.isArray(g.proxies) ? g.proxies : []), ...generatedNames])] };
    }
    return g;
  });
  outGroups = outGroups.concat(generated);
  if (defaultName) outGroups = [outGroups.find(g => g.name === defaultName), ...outGroups.filter(g => g.name !== defaultName)];

  const prepend = [];
  if (opt('blockAds')) prepend.push('GEOSITE,category-ads-all,REJECT');
  prepend.push(...PRIVATE_RULES, ...CN_DIRECT_PREFIX);
  if (opt('blockQuic')) prepend.push('AND,((NETWORK,udp),(DST-PORT,443),(NOT,((GEOIP,CN,no-resolve)))),REJECT');
  for (const s of catalog) {
    if (!opt(s.key)) continue;
    for (const tpl of s.rules) prepend.push(tpl.split('{G}').join(svcFinal[s.key]));
  }
  const matchTarget = defaultName || target;
  const tail = opt('minimalMode')
    ? ['GEOSITE,cn,DIRECT', 'GEOIP,CN,DIRECT', 'MATCH,' + matchTarget]
    : baseRules.map(r => (defaultName && typeof r === 'string' && r.startsWith('MATCH,')) ? 'MATCH,' + defaultName : r);
  const seen = new Set();
  const outRules = [];
  for (const r of prepend.concat(tail)) {
    if (typeof r !== 'string' || !r || seen.has(r)) continue;
    seen.add(r); outRules.push(r);
  }

  config['proxy-groups'] = outGroups;
  config['rule-providers'] = providers;
  config.rules = outRules;
  return config;
}
