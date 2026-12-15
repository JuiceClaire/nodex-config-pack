# Nodex 脚本沙箱契约与可移植性矩阵

## 契约（逆向自 Nodex v2026.1213.113354 客户端 bundle）
- 入口：`function main(config, options)`，同步函数。
- 输入 config：`proxy-groups`（完整组对象，url 被掩码为占位符）、`rule-providers`（url/path 掩码）、
  `rules`（字符串数组）、`proxies`（**仅 name 与 type**）。
- 回写：内核映射后校验 `{groups, providers, rules}`：
  groups ≤ 1500 且 name 合法；providers ≤ 1500 键；rules ≤ 15000 条、单条 ≤ 4096 字符、无控制字符。
  返回"修改后的 config"即可（客户端示例契约），掩码 url 会被链式恢复为订阅原值。
- options：布尔开关表（≤64 个，脚本设置里添加）；未添加的键为 undefined → 脚本内自定默认。
- 执行位置：客户端本地；**订阅更新后脚本继续生效**。

## 可移植性矩阵（MyClash 功能 → Nodex）
| MyClash 功能 | Nodex 可行性 | 本包实现 |
| --- | --- | --- |
| 服务分流组开关 | ✅ groups/rules 可写 | SERVICES 目录 + options |
| 地区自动分组 | ✅ 节点 name 可得 | REGIONS 正则 + url-test 组 |
| 地区手动组 | ✅ | regionSelect |
| 高/低倍率组 | ✅ 倍率在 name 中 | parseRate + 组 |
| 家宽组 | ✅ 关键词近似 | homeBroadband |
| 主组并入生成组 | ✅ groups 可改 | enhanceMainGroup |
| 极简国内外分流 | ✅ rules 可替换 | minimalMode |
| 屏蔽代理 QUIC | ✅ 逻辑规则 | blockQuic |
| 广告拦截 | ✅ | blockAds |
| 节点改名/补国旗 | ❌ proxies 只读 name/type | 不做 |
| 全局过滤节点 | ❌ 不能删 proxies | 仅生成组成员排除（excludeHigh/LowRate） |
| 自定义节点/链式代理 | ❌ 需写 proxies | 不做 |
| 私有 DNS/hosts 自动化 | ❌ 脚本不可写 dns/hosts | 覆写 YAML 手工（见 DNSProcessingFlow） |
| IPv4/IPv6 优先 per-node | ❌ 需写 proxies | 不做（dns.ipv6 全局开关替代） |

## 与 MyClash 契约差异
MyClash：`main(config)` 重建整份配置（含 proxies/dns/hosts），选项为脚本顶部常量或 Bettbox GUI。
Nodex：沙箱仅三件套回写 + 布尔 options。**两者脚本不可互换**；DNS 段思路可互通。

## MyClash 风格适配脚本
[`Script/nodexScriptMyClash.js`](../Script/nodexScriptMyClash.js) 是单独的全量适配版本：保留默认版脚本不变，按 Nodex 契约重建策略组、规则集和 rules；默认引用 bett-rules 的 MRS 文件，可通过 `geodataMode` 选项切换到内置 GEOSITE/GEOIP。该版本不写 proxies、DNS、hosts 或 TUN；节点改名、hosts 私有 DNS 改写、链式代理和自定义节点依然受 Nodex 沙箱限制。请勿在同一订阅同时启用两个脚本。
