// MyClash-style Nodex script regression checks: node Test/myclash-style.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'Script', 'nodexScriptMyClash.js'), 'utf8');
const sandbox = {};
vm.runInNewContext(source + '\n;main', sandbox);
const main = sandbox.main;
let pass = 0;
let fail = 0;
function ok(value, message) {
  if (value) pass++;
  else { fail++; console.error('FAIL: ' + message); }
}
function config() {
  return {
    'proxy-groups': [{ name: 'Airport', type: 'select', proxies: ['Auto'] }],
    'rule-providers': {},
    rules: ['DOMAIN-SUFFIX,airport.example,DIRECT', 'MATCH,Airport'],
    proxies: [
      { name: '香港 01', type: 'ss' }, { name: '日本 01', type: 'ss' },
      { name: '美国 01 *3', type: 'ss' }, { name: '新加坡 01', type: 'ss' },
      { name: '台湾 01', type: 'ss' }, { name: '韩国 01', type: 'ss' },
      { name: '澳大利亚 01', type: 'ss' }, { name: '低倍免费节点', type: 'ss' },
      { name: '家宽原生 IP', type: 'ss' }, { name: '官网 https://example.com', type: 'ss' }
    ]
  };
}
function acyclic(cfg) {
  const groups = cfg['proxy-groups'];
  const map = new Map(groups.map(g => [g.name, (g.proxies || []).filter(p => groups.some(x => x.name === p))]));
  const state = new Map();
  function visit(name) {
    if (state.get(name) === 1) return false;
    if (state.get(name) === 2) return true;
    state.set(name, 1);
    for (const next of map.get(name) || []) if (!visit(next)) return false;
    state.set(name, 2);
    return true;
  }
  return [...map.keys()].every(visit);
}

const result = main(config(), {});
const groups = result['proxy-groups'];
const names = groups.map(g => g.name);
const defaultGroup = groups.find(g => g.name === '#默认代理');
ok(names[0] === '#默认代理', 'default proxy group is first');
ok(['香港', '日本', '美国', '新加坡', '台湾'].every(n => names.includes(n)), 'enabled region groups created');
ok(!names.includes('韩国') && !names.includes('澳大利亚'), 'disabled Korea and AU guard');
ok(['低倍率节点', '高倍率节点', '家宽节点', '其他节点'].every(n => names.includes(n)), 'rate, home, and other groups created');
ok(['手动选择', '自动选择', '负载均衡', '直连', '漏网之鱼', 'GLOBAL'].every(n => names.includes(n)), 'MyClash base and global groups created');
ok(['香港', '美国', '低倍率节点', '高倍率节点', '家宽节点', '其他节点', '手动选择', '自动选择', '负载均衡'].every(n => defaultGroup.proxies.includes(n)), 'default group contains generated choices');
ok(!result.proxies || result.proxies[0].type === 'ss', 'input proxy objects are not rewritten');
ok(!result.rules.includes('DOMAIN-SUFFIX,airport.example,DIRECT'), 'subscription rules are replaced');
ok(result.rules[0] === 'RULE-SET,category-ads,AdBlock', 'ad rule is first and targets AdBlock group');
ok(result.rules.includes('RULE-SET,geolocation-!cn,#默认代理'), 'non-CN domain fallback uses the default group');
ok(result.rules.includes('RULE-SET,cn_ip,DIRECT'), 'CN IP fallback is direct');
ok(result.rules.includes('RULE-SET,google,Google'), 'service rules target service strategy group');
ok(result['rule-providers'].google.url.includes('bett-rules@meta/geo/geosite/google.mrs'), 'bett-rules provider URL');
ok(result['rule-providers'].google.proxy === '#默认代理', 'rule providers are routed through default proxy');
ok(acyclic(result), 'default groups are acyclic');

const geo = main(config(), { geodataMode: true });
ok(geo.rules.includes('GEOSITE,google,Google') && geo.rules.includes('GEOIP,CN,DIRECT'), 'geodata fallback emits supported built-in rule forms');
ok(!geo.rules.some(r => /GEOIP,(?:google|private|telegram|netflix)/.test(r)), 'fallback avoids unsupported service GEOIP aliases');
ok(Object.keys(geo['rule-providers']).length === 0, 'geodata fallback needs no remote providers');

const minimal = main(config(), { minimalMode: true, geodataMode: true });
ok(!minimal['proxy-groups'].some(g => ['AI', 'YouTube', '香港', '漏网之鱼'].includes(g.name)), 'minimal mode omits detailed groups');
ok(minimal.rules.includes('GEOSITE,cn,DIRECT') && minimal.rules.includes('GEOIP,CN,DIRECT'), 'minimal mode uses CN domain and IP direct rules');
ok(minimal.rules[minimal.rules.length - 2] === 'MATCH,#默认代理', 'minimal mode MATCH targets default proxy');
ok(acyclic(minimal), 'minimal mode groups are acyclic');

const toggled = main(config(), { AI: false, AdBlock: false, regionGroups: false, providerProxy: false });
ok(!toggled['proxy-groups'].some(g => g.name === 'AI'), 'AI service toggle works');
ok(!toggled.rules.some(r => r.includes('category-ads')) && !toggled['proxy-groups'].some(g => g.name === 'AdBlock'), 'ad-block toggle works');
ok(!toggled['rule-providers'].google.proxy, 'providerProxy toggle works');
ok(toggled['proxy-groups'].length <= 1500 && toggled.rules.every(r => typeof r === 'string' && r.length <= 4096), 'Nodex output limits respected');

console.log('MyClash-style PASS ' + pass + ' / FAIL ' + fail);
process.exit(fail ? 1 : 0);
