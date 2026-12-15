/**
 * Nodex · MyClash 风格分流脚本（全量版 v3）
 * ------------------------------------------------------------------
 * 改编自 AIsouler/MyClash（MIT）：https://github.com/AIsouler/MyClash
 * 规则集来源：appshubcc/bett-rules（MIT）https://github.com/appshubcc/bett-rules
 * 说明：Nodex 沙箱只允许回写 proxy-groups / rule-providers / rules，
 *       因此本脚本只重建这三部分；DNS/hosts/TUN 仍由「自定义覆写」负责。
 *
 * 与 MyClash 的差异（Nodex 限制）：
 *   - 不能改名/过滤订阅节点 → 只在生成的组成员里排除“广告/信息节点”
 *   - 不能创建 direct 型节点 → 直连一律用内置 DIRECT
 *   - 不能用 default-selected → 用成员排序模拟（AI→美国、TikTok→日本……）
 *   - 不写 dns/hosts/tun/proxies
 *
 * options：布尔开关（Nodex 脚本设置里添加同名开关），未添加时用 DEFAULTS。
 */
var SCRIPT_VERSION = '3.0.0';
var TEST_URL = 'https://www.gstatic.com/generate_204';
var RULE_BASE = 'https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/';
var ICON_BASE = 'https://fastly.jsdelivr.net/gh/AIsouler/MyClash@main/Icons/svg/';

var DEFAULTS = {
  // 结构
  regionGroups: true,
  regionAuto: true,
  rateGroups: true,
  homeBroadband: true,
  otherNodes: true,
  manualSelect: true,
  autoSelect: true,
  loadBalance: true,
  // 节点筛选（只能影响生成的组，不能删节点）
  filterNonRegion: true,
  filterLowRate: false,
  filterHighRate: false,
  // 分流模式
  addAllNodes: false,
  minimalMode: false,
  blockQuic: false,
  geodataMode: false,
  providerProxy: true,
  // 地区组开关
  HK: true, JP: true, US: true, SG: true, TW: true, KR: false,
  // 服务组开关
  FCM: true, YouTube: true, Google: true, AI: true, GitHub: true,
  Microsoft: true, Apple: true, Telegram: true, Steam: true, TikTok: true,
  Twitter: true, Reddit: true, Meta: true, Line: true, Netflix: true,
  Emby: true, PikPak: true, Spotify: true, Crypto: true, PayPal: true,
  Patreon: true, EHentai: true, AdBlock: true
};

// 地区定义（无 lookbehind，兼容 Nodex 的 JS 引擎）
function tokenRe(alt) {
  return new RegExp('(?:^|[^A-Za-z])(?:' + alt + ')(?:[^A-Za-z]|$)', 'i');
}
var REGIONS = [
  { key: 'HK', name: '香港', icon: 'HongKong.svg', re: tokenRe('香港|Hong\\s*Kong|HKG?') },
  { key: 'JP', name: '日本', icon: 'Japan.svg', re: tokenRe('日本|东京|大阪|京都|Japan|JPN?') },
  { key: 'US', name: '美国', icon: 'America.svg', re: tokenRe('美国|纽约|洛杉矶|旧金山|芝加哥|休斯顿|迈阿密|西雅图|波士顿|华盛顿|拉斯维加斯|圣何塞|America|United\\s*States|USA?') },
  { key: 'SG', name: '新加坡', icon: 'Singapore.svg', re: tokenRe('新加坡|狮城|Singapore|SGP?') },
  { key: 'TW', name: '台湾', icon: 'Taiwan.svg', re: tokenRe('台湾|台北|高雄|Taiwan|TWN?') },
  { key: 'KR', name: '韩国', icon: 'Korea.svg', re: tokenRe('韩国|南韩|首尔|釜山|Korea|KOR|KR') }
];
var AU_GUARD = /澳洲|澳大利亚|Australia|Sydney|悉尼|墨尔本|\bAUS\b/i;

// 订阅里的“广告/信息节点”特征（仅用于从生成的组里排除，不删节点）
var JUNK = /群|返利|循环|官网|客服|网站|网址|获取|订阅|流量|到期|机场|下次|版本|官址|备用|过期|已用|联系|邮箱|工单|贩卖|通知|倒卖|防止|地址|频道|电报|无法|说明|提示|访问|支持|教程|关注|更新|作者|加入|超时|收藏|优惠|福利|邀请|好友|失联|选择|剩余|公益|发布|登录|禁止|定时|渠道|牢记|永久|余额|阁下|本站|刷新|导航|建议|重置|以下|过滤|⚠️|@|t\.me\/\+|\bexpire\b|\bhttps?:\/\/|\.com|\btraffic\b/iu;

// 规则集定义：key -> [文件, behavior, GEOSITE/GEOIP 兜底]
var PROVIDERS = {
  private: ['geosite/private.mrs', 'domain', 'GEOSITE,private'],
  private_ip: ['geoip/private.mrs', 'ipcidr', null],
  'geolocation-cn': ['geosite/geolocation-cn.mrs', 'domain', 'GEOSITE,geolocation-cn'],
  cn: ['geosite/cn.mrs', 'domain', 'GEOSITE,cn'],
  games_cn: ['geosite/category-games@cn.mrs', 'domain', 'GEOSITE,category-games@cn'],
  games_download_cn: ['geosite/category-game-platforms-download@cn.mrs', 'domain', 'GEOSITE,category-game-platforms-download@cn'],
  synology: ['geosite/synology.mrs', 'domain', 'GEOSITE,synology'],
  nvidia_cn: ['geosite/nvidia@cn.mrs', 'domain', 'GEOSITE,nvidia@cn'],
  apple_cn: ['geosite/apple@cn.mrs', 'domain', 'GEOSITE,apple@cn'],
  microsoft_cn: ['geosite/microsoft@cn.mrs', 'domain', 'GEOSITE,microsoft@cn'],
  'geolocation-!cn': ['geosite/geolocation-!cn.mrs', 'domain', 'GEOSITE,geolocation-!cn'],
  cn_ip: ['geoip/cn.mrs', 'ipcidr', 'GEOIP,CN'],
  googlefcm: ['geosite/googlefcm.mrs', 'domain', 'GEOSITE,googlefcm'],
  youtube: ['geosite/youtube.mrs', 'domain', 'GEOSITE,youtube'],
  google: ['geosite/google.mrs', 'domain', 'GEOSITE,google'],
  google_ip: ['geoip/google.mrs', 'ipcidr', null],
  ai: ['geosite/category-ai-!cn.mrs', 'domain', 'GEOSITE,category-ai-!cn'],
  github: ['geosite/github.mrs', 'domain', 'GEOSITE,github'],
  microsoft: ['geosite/microsoft.mrs', 'domain', 'GEOSITE,microsoft'],
  microsoft_ip: ['geoip/microsoft.mrs', 'ipcidr', null],
  apple: ['geosite/apple.mrs', 'domain', 'GEOSITE,apple'],
  apple_ip: ['geoip/apple.mrs', 'ipcidr', null],
  telegram: ['geosite/telegram.mrs', 'domain', 'GEOSITE,telegram'],
  telegram_ip: ['geoip/telegram.mrs', 'ipcidr', null],
  steam: ['geosite/steam.mrs', 'domain', 'GEOSITE,steam'],
  steam_ip: ['geoip/steam.mrs', 'ipcidr', null],
  tiktok: ['geosite/tiktok.mrs', 'domain', 'GEOSITE,tiktok'],
  tiktok_ip: ['geoip/tiktok.mrs', 'ipcidr', null],
  twitter: ['geosite/twitter.mrs', 'domain', 'GEOSITE,twitter'],
  twitter_ip: ['geoip/twitter.mrs', 'ipcidr', null],
  reddit: ['geosite/reddit.mrs', 'domain', 'GEOSITE,reddit'],
  meta: ['geosite/meta.mrs', 'domain', 'GEOSITE,meta'],
  facebook_ip: ['geoip/facebook.mrs', 'ipcidr', null],
  line: ['geosite/line.mrs', 'domain', 'GEOSITE,line'],
  netflix: ['geosite/netflix.mrs', 'domain', 'GEOSITE,netflix'],
  netflix_ip: ['geoip/netflix.mrs', 'ipcidr', null],
  emby: ['geosite/category-emby.mrs', 'domain', 'GEOSITE,category-emby'],
  pikpak: ['geosite/pikpak.mrs', 'domain', 'GEOSITE,pikpak'],
  spotify: ['geosite/spotify.mrs', 'domain', 'GEOSITE,spotify'],
  spotify_ip: ['geoip/spotify.mrs', 'ipcidr', null],
  cryptocurrency: ['geosite/category-cryptocurrency.mrs', 'domain', 'GEOSITE,category-cryptocurrency'],
  paypal: ['geosite/paypal.mrs', 'domain', 'GEOSITE,paypal'],
  patreon: ['geosite/patreon.mrs', 'domain', 'GEOSITE,patreon'],
  ehentai: ['geosite/ehentai.mrs', 'domain', 'GEOSITE,ehentai'],
  'category-ads': ['geosite/category-ads.mrs', 'domain', 'GEOSITE,category-ads-all']
};

// 服务分流目录（顺序 = MyClash 的 serviceConfigs 顺序）
var SERVICES = [
  { key: 'FCM', name: 'FCM', icon: 'Fcm.svg', direct: true, rules: ['googlefcm'] },
  { key: 'YouTube', name: 'YouTube', icon: 'YouTube.svg', rules: ['youtube'] },
  { key: 'Google', name: 'Google', icon: 'Google.svg', rules: ['google'], ipRules: ['google_ip'] },
  { key: 'AI', name: 'AI', icon: 'OpenAI.svg', prefer: 'US', rules: ['ai'],
    extra: ['DOMAIN,cdn.usefathom.com,{G}', 'DOMAIN-SUFFIX,intercom.io,{G}', 'DOMAIN-SUFFIX,intercomcdn.com,{G}'] },
  { key: 'GitHub', name: 'GitHub', icon: 'GitHub.svg', rules: ['github'] },
  { key: 'Microsoft', name: 'Microsoft', icon: 'Microsoft.svg', direct: true, rules: ['microsoft'], ipRules: ['microsoft_ip'] },
  { key: 'Apple', name: 'Apple', icon: 'Apple.svg', direct: true, rules: ['apple'], ipRules: ['apple_ip'] },
  { key: 'Telegram', name: 'Telegram', icon: 'Telegram.svg', rules: ['telegram'], ipRules: ['telegram_ip'] },
  { key: 'Steam', name: 'Steam', icon: 'Steam.svg', direct: true, rules: ['steam'], ipRules: ['steam_ip'] },
  { key: 'TikTok', name: 'TikTok', icon: 'TikTok.svg', prefer: 'JP', rules: ['tiktok'], ipRules: ['tiktok_ip'] },
  { key: 'Twitter', name: 'Twitter', icon: 'Twitter.svg', rules: ['twitter'], ipRules: ['twitter_ip'] },
  { key: 'Reddit', name: 'Reddit', icon: 'Reddit.svg', rules: ['reddit'] },
  { key: 'Meta', name: 'Meta', icon: 'Meta.svg', rules: ['meta'], ipRules: ['facebook_ip'] },
  { key: 'Line', name: 'Line', icon: 'Line.svg', rules: ['line'] },
  { key: 'Netflix', name: 'Netflix', icon: 'Netflix.svg', rules: ['netflix'], ipRules: ['netflix_ip'] },
  { key: 'Emby', name: 'Emby', icon: 'Emby.svg', direct: true, rules: ['emby'] },
  { key: 'PikPak', name: 'PikPak', icon: 'PikPak.svg', direct: true, rules: ['pikpak'] },
  { key: 'Spotify', name: 'Spotify', icon: 'Spotify.svg', direct: true, rules: ['spotify'], ipRules: ['spotify_ip'] },
  { key: 'Crypto', name: 'Crypto', icon: 'Bitcoin.svg', prefer: 'JP', rules: ['cryptocurrency'] },
  { key: 'PayPal', name: 'PayPal', icon: 'PayPal.svg', prefer: 'US', rules: ['paypal'] },
  { key: 'Patreon', name: 'Patreon', icon: 'Patreon.svg', prefer: 'HK', rules: ['patreon'] },
  { key: 'EHentai', name: 'EHentai', icon: 'EHentai.svg', prefer: 'US', direct: true, rules: ['ehentai'] }
];

var PREFIX = [
  ['private', 'DIRECT', false],
  ['private_ip', 'DIRECT', true],
  ['geolocation-cn', 'DIRECT', false],
  ['games_cn', 'DIRECT', false],
  ['games_download_cn', 'DIRECT', false],
  ['synology', 'DIRECT', false],
  ['nvidia_cn', 'DIRECT', false],
  ['apple_cn', 'DIRECT', false],
  ['microsoft_cn', 'DIRECT', false]
];
var PREFIX_DOMAINS = [
  'DOMAIN,fsend.cn,DIRECT',
  'DOMAIN,international-gfe.download.nvidia.com,DIRECT',
  'DOMAIN-SUFFIX,ctaiot.com,DIRECT'
];

function detectRegion(name) {
  if (AU_GUARD.test(name)) return null;
  for (var i = 0; i < REGIONS.length; i++) {
    if (REGIONS[i].re.test(name)) return REGIONS[i];
  }
  return null;
}

function parseRate(name) {
  var m = name.match(/[*xX×✕✖⨯]\s*(\d+(?:\.\d+)?)/) ||
          name.match(/倍率\s*[:：]?\s*(\d+(?:\.\d+)?)/) ||
          name.match(/(\d+(?:\.\d+)?)\s*[×✕✖⨯倍]/);
  return m ? parseFloat(m[1]) : 1;
}

function isLowRate(name, rate) {
  if (/剩|期/.test(name)) return false;
  return rate < 1 || /低倍|免费|实验性|\bfree\b/i.test(name);
}

function main(config, options) {
  var opt = function (k) {
    if (options && typeof options[k] === 'boolean') return options[k];
    return DEFAULTS[k] === true;
  };
  var geodata = opt('geodataMode');

  var rawProxies = Array.isArray(config.proxies) ? config.proxies : [];
  var names = [];
  for (var i = 0; i < rawProxies.length; i++) {
    var p = rawProxies[i];
    if (!p || typeof p.name !== 'string' || !p.name) continue;
    var t = String(p.type || '').toLowerCase();
    if (t === 'direct' || t === 'reject' || t === 'rematch') continue;
    if (p.name === 'DIRECT' || p.name === 'REJECT' || p.name === 'PASS' || p.name === 'COMPATIBLE') continue;
    if (names.indexOf(p.name) === -1) names.push(p.name);
  }
  if (!names.length) return config;

  // ---------- 节点分类 ----------
  var rateOf = {};
  for (var r0 = 0; r0 < names.length; r0++) rateOf[names[r0]] = parseRate(names[r0]);

  var usable = names.filter(function (n) {
    if (opt('filterHighRate') && rateOf[n] >= 2) return false;
    if (opt('filterLowRate') && isLowRate(n, rateOf[n])) return false;
    return true;
  });
  if (opt('filterNonRegion')) {
    var filtered = usable.filter(function (n) { return detectRegion(n) || !JUNK.test(n); });
    if (filtered.length) usable = filtered;
  }
  if (!usable.length) usable = names.slice();

  var nodeSet = {};
  for (var n0 = 0; n0 < names.length; n0++) nodeSet[names[n0]] = true;

  // ---------- 组构建工具 ----------
  var groups = [];
  var groupNames = {};
  function addGroup(g) {
    var name = g.name;
    if (nodeSet[name] === true || groupNames[name] === true) {
      name = g.name + '·组';
      while (nodeSet[name] === true || groupNames[name] === true) name += '·组';
    }
    groupNames[name] = true;
    var out = {};
    for (var k in g) out[k] = g[k];
    out.name = name;
    groups.push(out);
    return name;
  }
  function urlTest(name, members, icon, hidden) {
    return addGroup({ name: name, type: 'url-test', url: TEST_URL, interval: 300, tolerance: 50,
      lazy: true, hidden: hidden !== false, icon: icon ? ICON_BASE + icon : undefined, proxies: members });
  }
  function selectGroup(name, members, icon, hidden) {
    return addGroup({ name: name, type: 'select', icon: icon ? ICON_BASE + icon : undefined,
      hidden: hidden === true, proxies: members });
  }

  // ---------- 地区组 ----------
  var regionSelect = {};
  var regionOrder = [];
  if (!opt('minimalMode') && opt('regionGroups')) {
    for (var ri = 0; ri < REGIONS.length; ri++) {
      var region = REGIONS[ri];
      if (!opt(region.key)) continue;
      var members = usable.filter(function (n) { return detectRegion(n) === region; });
      if (!members.length) continue;
      var selectMembers = members;
      if (opt('regionAuto')) {
        var autoName = urlTest(region.name + '-自动选择', members, 'Auto.svg');
        selectMembers = [autoName].concat(members);
      }
      regionSelect[region.key] = selectGroup(region.name, selectMembers, region.icon);
      regionOrder.push(regionSelect[region.key]);
    }
  }

  // ---------- 倍率 / 家宽 / 其他 ----------
  if (!opt('minimalMode') && opt('rateGroups')) {
    var low = usable.filter(function (n) { return isLowRate(n, rateOf[n]); });
    var high = usable.filter(function (n) { return rateOf[n] >= 2; });
    if (low.length) regionOrder.push(urlTest('低倍率节点', low, 'Available.svg'));
    if (high.length) regionOrder.push(urlTest('高倍率节点', high, 'Airport.svg'));
  }
  if (!opt('minimalMode') && opt('homeBroadband')) {
    var home = usable.filter(function (n) { return /家宽|住宅|原生\s*IP|家庭宽带|\bISP\b|\bRES\b|residential/i.test(n); });
    if (home.length) regionOrder.push(urlTest('家宽节点', home, 'Home.svg'));
  }
  var otherName = null;
  var noRegion = usable.filter(function (n) { return !detectRegion(n); });
  if (!opt('minimalMode') && opt('otherNodes') && noRegion.length) {
    var otherAuto = opt('regionAuto') ? urlTest('其他节点-自动选择', noRegion, 'Auto.svg') : null;
    otherName = selectGroup('其他节点', otherAuto ? [otherAuto].concat(noRegion) : noRegion, 'WorldMap.svg');
    regionOrder.push(otherName);
  }

  // ---------- 基础组 ----------
  var baseNames = [];
  if (!opt('minimalMode') && opt('manualSelect')) baseNames.push(selectGroup('手动选择', usable.slice(), 'Static.svg'));
  if (opt('autoSelect')) baseNames.push(urlTest('自动选择', usable.slice(), 'Auto.svg'));
  if (!opt('minimalMode') && opt('loadBalance')) {
    baseNames.push(addGroup({ name: '负载均衡', type: 'load-balance', strategy: 'sticky-sessions',
      url: TEST_URL, interval: 300, lazy: true, hidden: true, icon: ICON_BASE + 'RoundRobin.svg',
      proxies: usable.slice() }));
  }

  // ---------- #默认代理（MyClash 的「默认代理」）----------
  var defaultMembers = [];
  for (var d0 = 0; d0 < regionOrder.length; d0++) defaultMembers.push(regionOrder[d0]);
  for (var b0 = 0; b0 < baseNames.length; b0++) defaultMembers.push(baseNames[b0]);
  if (opt('minimalMode')) defaultMembers = usable.slice();
  if (!defaultMembers.length) defaultMembers = usable.slice();
  var defaultName = selectGroup('#默认代理', defaultMembers, 'Proxy.svg');

  // MyClash 的 DIRECT 入口；Nodex 不允许脚本创建自定义 direct 节点。
  var directName = selectGroup('直连', ['DIRECT'], 'China.svg', true);

  // ---------- 服务组 ----------
  var svcGroup = {};
  var svcEnabled = [];
  for (var s0 = 0; s0 < SERVICES.length; s0++) {
    var svc = SERVICES[s0];
    if (opt('minimalMode') || !opt(svc.key)) continue;
    var members2 = [];
    if (svc.prefer && regionSelect[svc.prefer]) members2.push(regionSelect[svc.prefer]);
    members2.push(defaultName);
    for (var b1 = 0; b1 < baseNames.length; b1++) members2.push(baseNames[b1]);
    for (var d1 = 0; d1 < regionOrder.length; d1++) members2.push(regionOrder[d1]);
    if (opt('addAllNodes')) members2 = members2.concat(usable);
    if (svc.direct) members2.push(directName);
    var uniq = [];
    for (var m0 = 0; m0 < members2.length; m0++) if (uniq.indexOf(members2[m0]) === -1) uniq.push(members2[m0]);
    svcGroup[svc.key] = selectGroup(svc.name, uniq, svc.icon);
    svcEnabled.push(svc);
  }
  if (!opt('minimalMode') && opt('AdBlock')) {
    svcGroup.AdBlock = selectGroup('AdBlock', ['REJECT', 'REJECT-DROP', 'PASS'], 'AdBlock.svg', true);
  }

  var leakName = null;
  if (!opt('minimalMode')) {
    var leakMembers = [defaultName, directName].concat(regionOrder);
    leakName = selectGroup('漏网之鱼', leakMembers, 'Stack.svg');
  }

  // GLOBAL 聚合组，供手动全局选择。
  var globalMembers = [defaultName];
  for (var gm0 = 0; gm0 < svcEnabled.length; gm0++) globalMembers.push(svcGroup[svcEnabled[gm0].key]);
  if (svcGroup.AdBlock) globalMembers.push(svcGroup.AdBlock);
  if (leakName) globalMembers.push(leakName);
  globalMembers.push(directName);
  for (var gm1 = 0; gm1 < regionOrder.length; gm1++) globalMembers.push(regionOrder[gm1]);
  for (var gm2 = 0; gm2 < baseNames.length; gm2++) globalMembers.push(baseNames[gm2]);
  var globalName = selectGroup('GLOBAL', globalMembers, 'Global.svg');

  // ---------- 规则 ----------
  function ruleFor(key, target, noResolve) {
    var def = PROVIDERS[key];
    if (!def) throw new Error('未知规则集: ' + key);
    var tail = noResolve ? ',no-resolve' : '';
    if (geodata) return def[2] ? def[2] + ',' + target + tail : null;
    return 'RULE-SET,' + key + ',' + target + tail;
  }

  var rules = [];
  var seen = {};
  function push(rule) {
    if (typeof rule !== 'string' || !rule || seen[rule] === true) return;
    seen[rule] = true;
    rules.push(rule);
  }

  var minimal = opt('minimalMode');
  if (!minimal && opt('AdBlock')) push(geodata ? 'GEOSITE,category-ads-all,AdBlock' : 'RULE-SET,category-ads,AdBlock');
  if (minimal) {
    if (geodata) {
      push('GEOSITE,private,DIRECT');
      push('IP-CIDR,127.0.0.0/8,DIRECT,no-resolve');
      push('IP-CIDR,10.0.0.0/8,DIRECT,no-resolve');
      push('IP-CIDR,172.16.0.0/12,DIRECT,no-resolve');
      push('IP-CIDR,192.168.0.0/16,DIRECT,no-resolve');
      push('IP-CIDR,100.64.0.0/10,DIRECT,no-resolve');
      push('IP-CIDR6,fc00::/7,DIRECT,no-resolve');
      push('IP-CIDR6,fe80::/10,DIRECT,no-resolve');
    } else {
      push(ruleFor('private', 'DIRECT'));
      push(ruleFor('private_ip', 'DIRECT', true));
    }
    push(ruleFor('cn', 'DIRECT'));
    push(ruleFor('cn_ip', 'DIRECT'));
    push('MATCH,' + defaultName);
  } else {
    for (var p0 = 0; p0 < PREFIX.length; p0++) push(ruleFor(PREFIX[p0][0], PREFIX[p0][1], PREFIX[p0][2]));
    if (geodata) {
      push('IP-CIDR,127.0.0.0/8,DIRECT,no-resolve');
      push('IP-CIDR,10.0.0.0/8,DIRECT,no-resolve');
      push('IP-CIDR,172.16.0.0/12,DIRECT,no-resolve');
      push('IP-CIDR,192.168.0.0/16,DIRECT,no-resolve');
      push('IP-CIDR,100.64.0.0/10,DIRECT,no-resolve');
      push('IP-CIDR6,fc00::/7,DIRECT,no-resolve');
      push('IP-CIDR6,fe80::/10,DIRECT,no-resolve');
    }
    for (var pd = 0; pd < PREFIX_DOMAINS.length; pd++) push(PREFIX_DOMAINS[pd]);
    if (opt('blockQuic')) push('AND,((NETWORK,UDP),(DST-PORT,443),(NOT,((GEOIP,CN,no-resolve)))),REJECT');

    for (var s1 = 0; s1 < svcEnabled.length; s1++) {
      var sv = svcEnabled[s1];
      var target = svcGroup[sv.key];
      for (var r1 = 0; r1 < sv.rules.length; r1++) push(ruleFor(sv.rules[r1], target));
      if (sv.extra) for (var e1 = 0; e1 < sv.extra.length; e1++) push(sv.extra[e1].split('{G}').join(target));
    }

    push(ruleFor('geolocation-!cn', defaultName));
    push(ruleFor('cn_ip', 'DIRECT'));
    push(ruleFor('private_ip', 'DIRECT', true));
    for (var s2 = 0; s2 < svcEnabled.length; s2++) {
      var sv2 = svcEnabled[s2];
      if (!sv2.ipRules) continue;
      for (var r2 = 0; r2 < sv2.ipRules.length; r2++) push(ruleFor(sv2.ipRules[r2], svcGroup[sv2.key]));
    }
    push('MATCH,' + (leakName || defaultName));
  }
  push('NETWORK,UDP,REJECT');

  // ---------- rule-providers ----------
  var providers = {};
  if (!geodata) {
    var keys = minimal ? ['private', 'private_ip', 'cn', 'cn_ip'] :
      ['private', 'private_ip', 'geolocation-cn', 'games_cn', 'games_download_cn',
      'synology', 'nvidia_cn', 'apple_cn', 'microsoft_cn', 'geolocation-!cn', 'cn_ip'];
    if (!minimal && opt('AdBlock')) keys.push('category-ads');
    for (var s3 = 0; s3 < svcEnabled.length; s3++) {
      var sv3 = svcEnabled[s3];
      for (var r3 = 0; r3 < sv3.rules.length; r3++) if (keys.indexOf(sv3.rules[r3]) === -1) keys.push(sv3.rules[r3]);
      if (sv3.ipRules) for (var r4 = 0; r4 < sv3.ipRules.length; r4++) if (keys.indexOf(sv3.ipRules[r4]) === -1) keys.push(sv3.ipRules[r4]);
    }
    for (var k0 = 0; k0 < keys.length; k0++) {
      var key = keys[k0];
      var def2 = PROVIDERS[key];
      if (!def2) continue;
      var provider = {
        type: 'http', format: 'mrs', behavior: def2[1], interval: 86400,
        url: RULE_BASE + def2[0], path: './ruleset/myclash-' + key.replace(/[^a-z0-9_-]/gi, '_') + '.mrs'
      };
      if (opt('providerProxy')) provider.proxy = defaultName;
      providers[key] = provider;
    }
  }

  var ordered = [];
  for (var g0 = 0; g0 < groups.length; g0++) if (groups[g0].name === defaultName) ordered.push(groups[g0]);
  for (var g1 = 0; g1 < groups.length; g1++) if (groups[g1].name !== defaultName) ordered.push(groups[g1]);

  config['proxy-groups'] = ordered;
  config['rule-providers'] = providers;
  config.rules = rules;
  return config;
}
