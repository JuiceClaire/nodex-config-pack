# Nodex Config Pack · 分流增强 & DNS 防泄露配置包

基于 [Mihomo](https://github.com/MetaCubeX/mihomo) 内核的 **Nodex 原生覆写脚本与配置**：
国内直连 / 国外代理精准分流、AI 与流媒体强制代理、广告拦截、地区/倍率/家宽自动分组、
**系统代理或 TUN/VPN 下 DNS 零泄露到运营商**。订阅更新后依然生效。

> 适用客户端：**Nodex（Windows / Android / iOS）**。其他 mihomo 系客户端（Clash Verge、FlClash、Mihomo Party、Bettbox 等）
> 请参考 [MyClash](https://github.com/AIsouler/MyClash)（契约不同，脚本不可互换）；本包 `dns:` 段思路可移植。

> 🟢 **第一次用？直接看 [手把手教程 Docs/StepByStep.md](Docs/StepByStep.md)**（Windows 双模式 / Android / iOS / 验证 / 排错，全程约 10 分钟）。

## 特色功能
- 🛡️ **无 DNS 泄露**：系统代理模式 = 系统 DNS 指向内核 + redir-host + DNS 分流闭环；TUN/VPN 模式 = fake-ip + dns-hijack
- 🧩 **服务分流组开关化**：AI / YouTube / Google / Telegram / Netflix / Disney+ / Spotify / TikTok / Twitter / GitHub / Steam / FCM 等 23 组按需启用
- 🌏 **地区节点自动分组**：港/日/新/台/韩/美 按节点名识别生成 url-test 组（澳大利亚防误判）
- 🪙 **倍率 / 家宽组**：低倍率、高倍率、家宽（住宅/原生）自动归类
- 🧹 **主组增强 / 极简分流 / 屏蔽代理 QUIC / 广告拦截** 等布尔开关
- 🪶 **零占位符**：不写死策略组名与机场信息，任何订阅开箱即用
- 📱 **移动端同包适用**（VPN 接管，无需改系统 DNS）
- ✅ **自动化测试**：36 项契约断言 + YAML 校验

## 目录结构
```
Script/   nodexScript.js（全量） nodexScriptLite.js（精简）
Config/   nodexConfig.yaml / nodexConfigLite.yaml（静态覆写）
          dns-override.system-proxy.yaml（桌面系统代理）
          dns-override.tun-fakeip.yaml（桌面 TUN） / dns-override.mobile.yaml（手机，无 listen）
Docs/     DNSProcessingFlow.md  NodexContract.md  Mobile.md  FAQ.md
Test/     run-tests.js（node）  validate_yaml.py（python+pyyaml）
Icons/    14 个服务组 SVG 图标（可选，group.icon 引用）
set-system-dns.ps1   可选：系统 DNS 指向内核（含兜底/回滚）
```

## 版本选择
- **全量版**：23 个服务组 + 韩国家宽等全开关，适合精细分流
- **精简版**：12 个核心服务组、无韩国/家宽，配置更简洁
两者引擎相同，仅目录与默认值差异。

## 安装 · 模式 A：Windows 系统代理（不开 TUN）
1. 订阅 → ⋯ → **自定义覆写**：粘贴 `Config/dns-override.system-proxy.yaml`，校验、保存。
2. 规则 → **脚本覆写** → 新增脚本：粘贴 `Script/nodexScript.js`（或 Lite），校验、保存、**打开开关**。
3. 系统 DNS 指向内核（二选一）：设置 → 网络 → WLAN/以太网 → DNS 手动：`127.0.0.1` / 备用 `223.5.5.5`；
   或管理员 PowerShell `.\set-system-dns.ps1`（`-IncludeIPv6` 才动 IPv6）。兜底公共 DNS 保证内核关闭时不断网。
4. 开系统代理开关；`ipconfig /flushdns`；**完全重启浏览器**后验证。
> 想要静态方案（无脚本）：改粘 `Config/nodexConfig.yaml` 整份（含 dns+组+规则），限制见下。

## 安装 · 模式 B：Windows TUN / 手机 VPN
1. 自定义覆写粘贴 `Config/dns-override.tun-fakeip.yaml`（桌面 TUN）；手机改粘 `dns-override.mobile.yaml`；脚本同模式 A 第 2 步。
2. 桌面开"虚拟网卡(TUN)"（首次管理员授权）；手机连接 VPN 即可，**无需改系统 DNS**。详见 [Docs/Mobile.md](Docs/Mobile.md)。

## 脚本开关（options，布尔；脚本设置里添加同名开关）
| 开关 | 默认 | 作用 |
| --- | --- | --- |
| blockAds | true | 广告拦截 |
| regionGroups / regionSelect | true / false | 地区自动组 / 地区手动组 |
| rateGroups / homeBroadband | true / true（Lite 后者 false） | 倍率组 / 家宽组 |
| enhanceMainGroup | true | 生成组并入主选择组 |
| addAllNodes | false | 服务组含所有节点（否则主组+地区组） |
| minimalMode | false | 极简国内外分流（替换订阅规则尾部） |
| blockQuic | false | 屏蔽非国内 QUIC(UDP/443) |
| excludeHighRate / excludeLowRate | false | 生成组排除高/低倍率节点 |
| 服务名（AI/YouTube/Google/Telegram/Netflix/Disney/Spotify/TikTok/Twitter/GitHub/Steam/FCM） | true | 对应服务组与规则 |
| Microsoft/Apple/Reddit/Meta/Line/Emby/PikPak/Crypto/PayPal/Patreon/EHentai | false | 按需开启（Microsoft/Apple 默认关以免误伤更新下载） |

## 静态配置的限制
YAML 无法动态识别节点：地区/倍率/家宽用 `include-all + filter` 正则近似；空地区组由服务组内"自动选择"兜底；
无自定义节点/改名/过滤。动态能力请用脚本版。

## 验证
- ippure.com/DNS-Leak-Detect / browserscan.net/zh/dns-leak：DNS 出口应全境外、无运营商条目
- `nslookup google.com` 应答服务器 = 127.0.0.1/::1；模式 B 返回 198.18.x.x
- Nodex 首页"DNS 查询"：国外域名经 dns.google/cloudflare-dns，节点域名经国内 DoH
- 分流抽查：百度/B站直连低延迟；Google/OpenAI/ChatGPT 走代理可达
- 开发自测：`npm test`（36 断言）、`npm run validate:yaml`

## 回滚
清空覆写 / 关删脚本 / `.\set-system-dns.ps1 -Rollback` / 关 TUN → 回到订阅原状。

## 已知边界
- 系统代理模式管不到不走代理或硬编码外部 DNS 的程序；全接管请 TUN/VPN
- WebRTC/STUN 的 IP 暴露非 DNS 问题，按需浏览器关闭
- 节点改名/全局过滤/自定义节点/链式/私有 DNS 自动化受 Nodex 沙箱限制不可行（[Docs/NodexContract.md](Docs/NodexContract.md)）
- Windows SMHNR 并行多网卡 DNS 查询：见 [Docs/DNSProcessingFlow.md](Docs/DNSProcessingFlow.md) 对策

## 与 MyClash 的关系
同类互补项目（MIT，1.4k★）：强项为机场私有 DNS/hosts 处理、节点规范化、Bettbox GUI；契约为整份配置重建，
**不适用 Nodex**。本包为 Nodex 原生契约 + 系统代理 DNS 闭环（MyClash 未覆盖）。对照表见 Docs/NodexContract.md。
本包吸收其 SMHNR/严格路由经验与部分服务目录思路，致谢。

## 致谢与许可
geo 数据：MetaCubeX / v2fly 社区；内核：MetaCubeX mihomo；对照项目：AIsouler/MyClash。
代码与配置：MIT（见 LICENSE）。图标为原创简笔 SVG。
免责声明：仅供网络调试与隐私保护学习，遵守当地法律法规。
