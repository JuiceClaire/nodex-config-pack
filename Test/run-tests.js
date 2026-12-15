// Nodex 配置包自动化测试：node Test/run-tests.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
function loadScript(file) {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Script', file), 'utf8');
  const sandbox = {};
  vm.runInNewContext(code + '\n;main', sandbox);
  return sandbox.main;
}
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; } else { fail++; console.error('FAIL: ' + msg); } }
function baseConfig() {
  return {
    'proxy-groups': [
      { name: 'Flybit', type: 'select', proxies: ['自动选择', '🇭🇰 香港 | 04'] },
      { name: '自动选择', type: 'url-test', url: 'https://www.gstatic.com/generate_204', proxies: [] },
      { name: '故障转移', type: 'fallback', proxies: [] },
    ],
    'rule-providers': {},
    proxies: [
      { name: '🇭🇰 香港 | 04', type: 'anytls' }, { name: '香港|05 *0.2', type: 'anytls' },
      { name: '🇯🇵 日本 | 11', type: 'hysteria2' }, { name: '🇺🇸 美国 | 11 *3', type: 'hysteria2' },
      { name: '🇸🇬 新加坡 | 01', type: 'anytls' }, { name: '🇹🇼 台湾 | 02', type: 'anytls' },
      { name: '🇰🇷 韩国 | 01', type: 'anytls' }, { name: '澳大利亚 | 01', type: 'anytls' },
      { name: '🇭🇰 家宽 | 原生 01', type: 'anytls' }, { name: '普通节点无地区', type: 'ss' },
    ],
    rules: ['DOMAIN-SUFFIX,example.com,DIRECT', 'GEOIP,CN,DIRECT', 'MATCH,Flybit'],
  };
}
const full = loadScript('nodexScript.js');
const lite = loadScript('nodexScriptLite.js');

// 1 默认全量
let c = full(baseConfig(), {});
const gn = c['proxy-groups'].map(g => g.name);
ok(gn.includes('🇭🇰 香港') && gn.includes('🇯🇵 日本') && gn.includes('🇺🇸 美国'), 'region groups created');
ok(gn.includes('🇰🇷 韩国'), 'full includes KR');
ok(!gn.includes('🇦🇺 澳大利亚'), 'AU not a region group');
const us = c['proxy-groups'].find(g => g.name === '🇺🇸 美国');
ok(us.proxies.includes('🇺🇸 美国 | 11 *3') && !us.proxies.includes('澳大利亚 | 01'), 'AU guard keeps AU out of US');
ok(gn.includes('低倍率') && gn.includes('高倍率') && gn.includes('家宽'), 'rate + home groups');
ok(gn.includes('AI') && gn.includes('YouTube') && gn.includes('Telegram'), 'service groups');
ok(!gn.includes('Microsoft') && !gn.includes('EHentai'), 'default-off services absent');
const mainG = c['proxy-groups'].find(g => g.name === 'Flybit');
ok(mainG.proxies.includes('AI') && mainG.proxies.includes('🇭🇰 香港'), 'main group enhanced');
ok(c.rules[0] === 'GEOSITE,category-ads-all,REJECT', 'ads first');
ok(c.rules.includes('DOMAIN-SUFFIX,openai.com,AI'), 'service rule targets group');
ok(c.rules.includes('IP-CIDR,149.154.160.0/20,Telegram,no-resolve'), 'telegram IP rule shape');
ok(c.rules[c.rules.length - 1] === 'MATCH,#默认代理', 'subscription tail preserved (MATCH retargeted)');
ok(c.rules.includes('DOMAIN-SUFFIX,steamcontent.com,DIRECT'), 'cn download direct prefix');
// 2 幂等
const c2 = full(JSON.parse(JSON.stringify(c)), {});
ok(JSON.stringify(c2.rules) === JSON.stringify(c.rules), 'idempotent rules');
ok(c2['proxy-groups'].length === c['proxy-groups'].length, 'idempotent groups');
// 3 开关
let c3 = full(baseConfig(), { blockAds: false, regionGroups: false, rateGroups: false, homeBroadband: false, AI: false, minimalMode: true, blockQuic: true });
ok(!c3.rules.includes('GEOSITE,category-ads-all,REJECT'), 'blockAds off');
ok(!c3['proxy-groups'].some(g => g.name === '🇭🇰 香港'), 'regionGroups off');
ok(!c3['proxy-groups'].some(g => g.name === 'AI'), 'AI off');
ok(c3.rules.includes('AND,((NETWORK,udp),(DST-PORT,443),(NOT,((GEOIP,CN,no-resolve)))),REJECT'), 'quic block rule');
ok(c3.rules[c3.rules.length - 1] === 'MATCH,#默认代理' && c3.rules.includes('GEOSITE,cn,DIRECT') && !c3.rules.includes('DOMAIN-SUFFIX,example.com,DIRECT'), 'minimalMode tail');
// 4 空节点 / 无 select
let c4 = full({ 'proxy-groups': [{ name: 'X', type: 'select', proxies: [] }], proxies: [], rules: ['MATCH,X'] }, {});
ok(c4.rules.length === 1 && c4['proxy-groups'].length === 1, 'empty proxies unchanged');
let c5 = full({ 'proxy-groups': [{ name: 'Auto', type: 'url-test', proxies: [] }], proxies: [{ name: '🇭🇰 香港 | 01', type: 'ss' }], rules: ['MATCH,Auto'] }, {});
ok(c5['proxy-groups'].some(g => g.name === 'AI' && g.proxies.includes('Auto')), 'fallback to first group');
// 5 重名保护
let c6 = full(Object.assign(baseConfig(), { 'proxy-groups': baseConfig()['proxy-groups'].concat([{ name: 'AI', type: 'select', proxies: [] }]) }), {});
ok(c6['proxy-groups'].filter(g => g.name === 'AI').length === 1, 'no duplicate group names');
// 6 排除倍率
let c7 = full(baseConfig(), { excludeHighRate: true });
const hk7 = c7['proxy-groups'].find(g => g.name === '🇭🇰 香港');
ok(hk7 && !hk7.proxies.some(n => /\*3/.test(n)), 'excludeHighRate applies to region members');
// 7 精简版
let c8 = lite(baseConfig(), {});
const gn8 = c8['proxy-groups'].map(g => g.name);
ok(!gn8.includes('🇰🇷 韩国') && !gn8.includes('家宽') && !gn8.includes('Reddit'), 'lite trims KR/home/extras');
ok(gn8.includes('AI') && gn8.includes('GitHub'), 'lite keeps core services');
// 8 契约形状
ok(Array.isArray(c['proxy-groups']) && c['proxy-groups'].length <= 1500, 'groups array within limit');
ok(c['proxy-groups'].every(g => g && typeof g.name === 'string' && g.name), 'group names valid');
ok(typeof c['rule-providers'] === 'object' && !Array.isArray(c['rule-providers']), 'providers object');
ok(Array.isArray(c.rules) && c.rules.length <= 15000 && c.rules.every(r => typeof r === 'string' && r.length <= 4096 && !/[\u0000-\u001f\u007f]/.test(r)), 'rules strings valid');

// 9 策略组无环（内核会拒绝 loop）
function assertAcyclic(cfg, msg) {
  const map = new Map(cfg['proxy-groups'].map(g => [g.name, (g.proxies || []).filter(p => cfg['proxy-groups'].some(x => x.name === p))]));
  const state = new Map();
  let cyclic = false;
  const dfs = (n) => {
    if (state.get(n) === 1) { cyclic = true; return; }
    if (state.get(n) === 2) return;
    state.set(n, 1);
    for (const m of map.get(n) || []) dfs(m);
    state.set(n, 2);
  };
  for (const n of map.keys()) dfs(n);
  ok(!cyclic, msg);
}
assertAcyclic(c, 'no proxy-group cycle (default)');
assertAcyclic(full(baseConfig(), { addAllNodes: true, regionGroups: false, rateGroups: false }), 'no cycle with addAllNodes and no generated node groups');
assertAcyclic(lite(baseConfig(), {}), 'no cycle (lite)');


// 10 组名与节点名重名 → 自动改名且无环
let c10 = baseConfig();
c10.proxies.push({ name: '🇰🇷 韩国', type: 'ss' }, { name: 'AI', type: 'ss' });
let r10 = full(c10, {});
const gn10 = r10['proxy-groups'].map(g => g.name);
ok(gn10.includes('🇰🇷 韩国·组') && gn10.includes('AI·组'), 'collision renamed with ·组');
ok(r10.rules.includes('DOMAIN-SUFFIX,openai.com,AI·组'), 'service rules follow renamed group');
assertAcyclic(r10, 'no cycle with name collisions');


// 11 默认代理组结构
ok(c['proxy-groups'][0].name === '#默认代理', 'default group first');
const dg = c['proxy-groups'][0];
ok(!dg.proxies.includes('Flybit'), 'default group excludes main select (no cycle)');
ok(dg.proxies.includes('🇭🇰 香港') && dg.proxies.includes('低倍率') && dg.proxies.includes('其他节点') && dg.proxies.includes('自动选择'), 'default group members');
ok(c['proxy-groups'].find(g => g.name === 'AI').proxies[0] === '#默认代理', 'service defaults to default group');
ok(c.rules[c.rules.length - 1] === 'MATCH,#默认代理', 'MATCH rewritten to default group');
let c11 = full(baseConfig(), { defaultGroup: false });
ok(!c11['proxy-groups'].some(g => g.name === '#默认代理'), 'defaultGroup off removes group');
ok(c11.rules[c11.rules.length - 1] === 'MATCH,Flybit', 'defaultGroup off keeps MATCH');
assertAcyclic(c11, 'no cycle with defaultGroup off');

console.log('PASS ' + pass + ' / FAIL ' + fail);
process.exit(fail ? 1 : 0);
