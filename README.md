# Nodex Config Pack · 分流增强 & DNS 防泄露配置包

> 🎬 **操作演示视频（YouTube）**：[《Nodex 规则分流和防DNS泄露 操作教程合集 Windows+安卓》](https://youtu.be/zyNd6iO16BI)
> 视频完整演示了在 Windows 与 Android 平台上为 Nodex 配置规则分流与 DNS 防泄露的实际操作过程，
> 可与下文「手把手安装与使用教程」对照观看，跟着视频一步步上手。

基于 [Mihomo](https://github.com/MetaCubeX/mihomo) 内核的 **Nodex 原生覆写脚本与配置**：
国内直连 / 国外代理精准分流、AI 与流媒体强制代理、广告拦截、地区/倍率/家宽自动分组、
DNS 保护分两种模式：**TUN/VPN 模式可只在 Nodex 内配置**；系统代理模式需要把 Windows DNS 指向 Nodex，且保护范围较窄。订阅更新后依然生效。

> 适用客户端：**Nodex（Windows / Android / iOS）**。其他 mihomo 系客户端（Clash Verge、FlClash、Mihomo Party、Bettbox 等）
> 请参考 [MyClash](https://github.com/AIsouler/MyClash)（契约不同，脚本不可互换）；本包 `dns:` 段思路可移植。

> 🟢 **第一次用？直接往下读「手把手安装与使用教程」**（Windows 双模式 / Android / iOS / 验证 / 排错，全程约 10 分钟；独立副本见 [Docs/StepByStep.md](Docs/StepByStep.md)）。

## 特色功能
- 🛡️ **DNS 防护**：首选 Nodex TUN/VPN + fake-ip + DNS 劫持；Windows 桌面还需确认 TUN 的 `strict-route` 实际生效。系统代理版需额外设置 Windows DNS，不能覆盖不走系统 DNS 的应用
- 🎯 **默认代理组**：仿 MyClash 的顶层「#默认代理」选择组（# 前缀使 Nodex 按名排序时置顶）（地区/倍率/其他/测速组为成员），服务组默认指向它
- 🧩 **服务分流组开关化**：AI / YouTube / Google / Telegram / Netflix / Disney+ / Spotify / TikTok / Twitter / GitHub / Steam / FCM 等 23 组按需启用
- 🌏 **地区节点自动分组**：港/日/新/台/韩/美 按节点名识别生成 url-test 组（澳大利亚防误判）
- 🪙 **倍率 / 家宽组**：低倍率、高倍率、家宽（住宅/原生）自动归类
- 🧹 **主组增强 / 极简分流 / 屏蔽代理 QUIC / 广告拦截** 等布尔开关
- 🪶 **零占位符**：不写死策略组名与机场信息，任何订阅开箱即用
- 📱 **移动端同包适用**（VPN 接管，无需改系统 DNS）
- ✅ **自动化测试**：旧版 44 项 + MyClash 风格 26 项断言 + YAML 校验

## 目录结构
```
Script/   nodexScript.js（全量） nodexScriptLite.js（精简）
          nodexScriptMyClash.js（MyClash 风格全量，独立可选）
Config/   nodexConfig.yaml / nodexConfigLite.yaml（静态覆写）
          dns-override.system-proxy.yaml（桌面系统代理）
          dns-override.tun-fakeip.yaml（桌面 TUN） / dns-override.mobile.yaml（手机，无 listen）
Docs/     StepByStep.md（手把手教程独立副本）  DNSProcessingFlow.md
          NodexContract.md  Mobile.md  FAQ.md
Test/     run-tests.js（node）  validate_yaml.py（python+pyyaml）
Icons/    14 个服务组 SVG 图标（可选，group.icon 引用）
set-system-dns.ps1   可选：系统 DNS 指向内核（含兜底/回滚）
```

## 版本选择
- **全量版**：23 个服务组 + 韩国家宽等全开关，适合精细分流
- **精简版**：12 个核心服务组、无韩国/家宽，配置更简洁
两者引擎相同，仅目录与默认值差异。

### MyClash 风格全量脚本（独立方案）

如果你更喜欢 MyClash 的「规则集 + 默认代理枢纽 + 服务分流组 + 漏网之鱼」结构，可单独导入
[`Script/nodexScriptMyClash.js`](Script/nodexScriptMyClash.js)。它会整体重建订阅的策略组、规则集和规则，旧版
`nodexScript.js` / `nodexScriptLite.js` 保留原样；同一份订阅不要同时启用两个脚本。

这份脚本默认启用 MyClash 风格的全量服务规则集，并从 bett-rules 下载 `.mrs` 文件。若客户端或网络无法下载，
可在脚本选项中打开 `geodataMode`，改用 mihomo 内置 GEOSITE/GEOIP 规则；少数服务专用 IP 规则没有可靠的
内置别名，回退模式会省略这些 IP 规则，由域名规则和 CN IP 兜底继续分流。

导入时，在 Nodex 的「规则 → 脚本覆写」新增脚本，粘贴此文件完整内容，点「校验」再「保存」。首次使用先不要
改选项：默认已开地区自动组、倍率/家宽分类和 22 个服务规则组，韩国组默认关闭；`#默认代理` 是所有流量的主要
选择入口。想切换规则数据回退时，在脚本选项里新增布尔项 `geodataMode=true`。更多可调开关见脚本顶部 `DEFAULTS`，
在 Nodex 设置中新增相同名称的布尔项即可覆盖默认值。

它仅改写 `proxy-groups`、`rule-providers`、`rules`，不会改动代理节点、DNS、hosts、系统网络或 TUN。部署前请先
备份订阅配置，并按 [Docs/NodexContract.md](Docs/NodexContract.md) 了解 Nodex 沙箱边界。规则集方案改编自
[AIsouler/MyClash](https://github.com/AIsouler/MyClash)，规则数据来自
[appshubcc/bett-rules](https://github.com/appshubcc/bett-rules)；致谢和许可见 [NOTICE.md](NOTICE.md)。

## 手把手安装与使用教程

> 面向第一次接触代理配置的用户。全程约 10 分钟。按顺序做，不要跳步。
> 不想改 Windows DNS：桌面选 **模式 B（TUN）**，手机用 VPN 模式。模式 A（系统代理）只适合接受额外 Windows DNS 设置的用户。

### 0. 准备（3 分钟）

1. **装 Nodex 客户端**：到 Nodex 官网/发布页下载对应平台安装包（Windows / Android / iOS）。
   本包只依赖 Nodex 的"自定义覆写"和"脚本覆写"两个入口，其他 mihomo 客户端请看 README 的适配说明。
2. **拿到订阅链接**：你的机场后台"一键订阅/复制订阅链接"。没有订阅就没有节点，本包不负责提供节点。
3. **认识三个东西**（一句话版）：
   - 订阅 = 节点列表 + 机场自带分流规则；
   - 自定义覆写 = 给配置打补丁（本包用它做 **DNS 防泄露**）；
   - 脚本覆写 = 一段 JS，在订阅规则前插入我们的分流增强（地区/倍率/服务组）。
   两者都**独立于订阅保存**，订阅更新后继续生效。
4. **复制代码的地方**：打开仓库对应文件页 → 右上角复制按钮（或 Raw 后全选复制）。
   国内若 Raw 打不开，就用文件页的复制按钮；或克隆仓库后本地打开。
   - DNS 覆写（模式 A / 系统代理，需设置 Windows DNS）：`Config/dns-override.system-proxy.yaml`
   - DNS 覆写（模式 B / 桌面 TUN，无需手动改 Windows DNS）：`Config/dns-override.tun-fakeip.yaml`
   - DNS 覆写（**手机 Android / iOS**）：`Config/dns-override.mobile.yaml`（不含 listen，手机平台禁止额外 DNS 监听）
   - 分流脚本：`Script/nodexScript.js`（精简版 `nodexScriptLite.js`）

### 1. Windows · 模式 A：系统代理（不开 TUN，需 Windows DNS 设置）

系统代理只代理应用的 HTTP/SOCKS 流量，不会自动接管系统 DNS。若不改 Windows DNS，请跳到**模式 B**；不开 TUN、又不把系统 DNS 指向本机 Nodex，无法保证浏览器预解析和其他本地 DNS 查询都经过 Nodex。

#### 1.1 导入订阅
1. 打开 Nodex → 左侧 **「订阅」**。
2. 顶部输入框粘贴订阅链接 → 点右侧 **「导入订阅」**。
3. 出现订阅卡片（名字/流量/到期）即成功。点卡片上的刷新图标可更新。

#### 1.2 粘贴 DNS 防泄露覆写
1. 订阅卡片右上角 **「⋯」（更多操作）** → **「自定义覆写」**。
2. 打开的是代码编辑器。先 **全选（Ctrl+A）→ 删除** 里面原有内容（若有）。
3. 粘贴 `Config/dns-override.system-proxy.yaml` 的**全部内容**。
4. 点右上角 **「校验」** → 应提示 **"内核校验通过"**。若报错：检查是否漏粘/多粘字符，重来。
5. 点 **「保存」**。自动返回订阅页即成功。

#### 1.3 粘贴分流增强脚本
1. 左侧 **「规则」** → 页面上方 **「脚本覆写」**。
2. 点 **「新增脚本」** → 名称填 `分流增强`（任意）→ **「创建并编辑」**。
3. 编辑器里全选删除默认模板 → 粘贴 `Script/nodexScript.js` 全部内容。
4. **「校验」** → 应提示 **"JavaScript 语法检查通过"** → **「保存」**。
5. 回到脚本列表，把该脚本右侧的 **开关打开**（变蓝）。
   > 保存时若报 "loop is detected"：说明你粘的是旧版脚本，请用仓库最新 v2.1.1+ 文件。

#### 1.4 把系统 DNS 指向 Nodex（系统代理模式必需）
此步骤会改 Windows IPv4 DNS。若你不想改 Windows 设置，请不要走模式 A，改用模式 B。公共 DNS 兜底提升 Nodex 关闭时的可用性，但 DNS 查询可能绕过 Nodex；严格隐私模式不要配置直连公共 DNS 作为备用。

**方法一：设置界面（无需命令行）**
- Win11：设置 → 网络和 Internet → **WLAN**（有线则"以太网"）→ 点已连接的网络名 → 找到 **「DNS 服务器分配」** → **「编辑」** → 选 **「手动」** → 打开 **IPv4** 开关 →
  首选 DNS 填 `127.0.0.1`，备用 DNS 填 `223.5.5.5` → **「保存」**。
  不要为了本教程更改 Windows IPv6 设置；如果系统或其他网卡仍配置 IPv6 DNS，系统代理模式不能保证这些查询都经过 Nodex。
- Win10：设置 → 网络和 Internet → 状态 → **更改适配器选项** → 右键你的网卡 → 属性 → 双击 **Internet 协议版本 4 (TCP/IPv4)** → 选"使用下面的 DNS 服务器地址" → 首选 `127.0.0.1`、备用 `223.5.5.5` → 确定。

**方法二： PowerShell（管理员）**
开始菜单搜 PowerShell → 右键"以管理员身份运行" → 粘贴：
```powershell
Set-DnsClientServerAddress -InterfaceAlias WLAN -AddressFamily IPv4 -ServerAddresses ('127.0.0.1','223.5.5.5','119.29.29.29')
ipconfig /flushdns
```
（有线网卡把 `WLAN` 换成 `以太网`；或用仓库 `set-system-dns.ps1`。）

#### 1.5 开启系统代理并刷新
1. Nodex **「首页」**：确认中间大圆按钮是"已运行"（没运行就点一下开启）。
2. 打开 **「系统代理」** 开关（变蓝）。**「虚拟网卡」保持关闭**。
3. 管理员或普通 PowerShell 执行 `ipconfig /flushdns`。
4. **完全退出浏览器再重开**（不是只关标签页；Edge/Chrome 有内置 DNS 缓存）。

#### 1.6 验证（必做）
1. 浏览器开 `ippure.com/DNS-Leak-Detect` 或 `browserscan.net/zh/dns-leak`，等跑完：
   - ✅ **DNS 服务器列全是境外**（Google/Cloudflare 等），**没有任何 Chinanet/电信/联通条目**；
   - 页面顶部 My IP 显示国内或代理 IP **都正常**（该站直连或走代理的区别），只看 DNS 列。
2. PowerShell：`nslookup google.com` → "Server/Address" 应为 `127.0.0.1`。
3. Nodex 首页下方 **「DNS 查询」** 标签：国外域名的"解析 DNS"应为 dns.google / cloudflare-dns；节点域名为 doh.pub / alidns。
4. 体感：百度/B站秒开（直连）；Google/YouTube/ChatGPT 能开（走代理）。
全过 = 安装完成。🎉

### 2. Windows · 模式 B：TUN 虚拟网卡（推荐：无需手动改 Windows DNS）

适合：不想手动改 Windows DNS，并希望由 Nodex 接管普通应用流量和 DNS。TUN 首次启用可能需要管理员确认。
1. 第 1.1–1.3 步相同，但 **1.2 改粘 `Config/dns-override.tun-fakeip.yaml`**。
2. **不需要** 1.4 改系统 DNS；保持 Windows IPv4/IPv6 DNS 原样。Windows 下要拦截发往其他网卡的 DNS（53 端口），Mihomo TUN 必须启用 `strict-route` 与 DNS 劫持。先在 Nodex 的 TUN 设置/有效配置中确认这两项确实生效；若 Nodex 没有提供或启用这些设置，仅打开「虚拟网卡」不能保证无 DNS 泄露。
3. 首页打开 **「虚拟网卡」** 开关 → 弹 UAC 管理员确认 → 点 **「是」**。
4. 打开 DNS 泄露检测页，确认 DNS 服务器列表没有你的运营商 DNS；重复测试几次，并测试国内外网站。`nslookup` 显示的服务器地址或 fake-ip 只能辅助排错，不能单独证明没有泄露。
5. 若检测仍出现运营商 DNS，确认 Nodex 的 TUN DNS 劫持与 `strict-route` 已生效，再检查其他活动网卡及应用自定义 DoH。若 Nodex 无法启用这些内核设置，或实测仍泄露，仅靠 Nodex 当前设置就无法满足“只改 Nodex 且无泄露”。

### 3. Android 手把手

1. 安装 Nodex Android 版（官网/发布页 APK；允许"安装未知来源"按系统提示走）。
2. 打开 App → 订阅页 → 粘贴订阅链接导入（或扫码）。
3. 订阅卡片 ⋯ → **自定义覆写** → 粘贴 `Config/dns-override.mobile.yaml` → 校验 → 保存。
   （手机连接即 VPN 接管，**用手机专用 fake-ip 版**；不要改系统 DNS——安卓也不让改。
   ⚠️ 误粘桌面 TUN 版会报"当前平台 DNS 由系统 TUN/PacketFlow 管理，不支持额外 DNS 监听"：
   删掉其中 `listen: 127.0.0.1:1053` 一行，或改粘手机版即可。）
4. 规则 → 脚本覆写 → 新增脚本 → 粘贴 `Script/nodexScript.js` → 校验 → 保存 → 打开开关。
5. 回首页点 **连接** → 系统弹"允许 VPN 连接"→ **允许/确定**。
6. 把 Nodex 加入 **电池优化白名单 / 自启白名单**（设置→应用→Nodex→电池→不限制；各家 ROM 名称略有差异），防止后台被杀导致瞬间漏接管。
7. 验证：浏览器开泄露检测站，标准同 1.6。
> 入口名称若与桌面略有差异，认"覆写 / 脚本"字样即可（同一代码基）。

### 4. iOS 手把手

1. 按官网指引安装 Nodex iOS 版（TestFlight 或 App Store，以官方发布为准）。
2. 订阅页导入订阅链接。
3. 订阅 ⋯ → 自定义覆写 → 粘贴 `Config/dns-override.mobile.yaml` → 校验 → 保存。
4. 脚本覆写 → 新增 → 粘贴 `Script/nodexScript.js` → 校验 → 保存 → 启用。
5. 首页连接 → 系统弹"添加 VPN 配置"→ 允许（输入锁屏密码/Face ID）。
   若提示描述文件：设置 → 通用 → **VPN 与设备管理** → 信任对应描述文件。
6. 验证同 1.6。iOS 无需任何 DNS 手动设置（VPN 接管优先）。

### 5. 日常使用

- **换节点/换地区**：首页"策略组"卡片或「节点」页：主组（如 Flybit/手动选择）选节点；
  服务组（AI/YouTube…）默认走地区自动组，也可单独指定地区或节点。
- **开关功能**：规则 → 脚本覆写 → 该脚本的 ⚙ 设置 → 添加开关（布尔），常用：
  `blockAds=false` 关广告拦截；`minimalMode=true` 极简国内外分流；`blockQuic=true` 屏蔽代理 QUIC；
  `Microsoft=true`/`Apple=true` 让微软/苹果服务走代理（默认关，避免误伤更新下载）；其余见 README 开关表。
- **订阅更新**：直接更新，覆写与脚本自动继续生效。
- **默认代理组**：顶层「#默认代理」选择组（# 前缀使 Nodex 按名排序时置顶）（成员=地区组+倍率组+家宽+其他节点+订阅测速/故障转移组），
  各服务组默认指向它，兜底 MATCH 也指向它；开关 `defaultGroup`（默认开，关则回退旧结构）。
- **看出口**：首页左上 IP/地区；或浏览器搜"IP"。
- **改完脚本若主组固定节点漂移**：回节点页重新点选一次你想固定的节点（成员列表变化会重置选择）。

### 6. 回滚 / 卸载

1. 脚本覆写列表：关闭开关或删除脚本。
2. 自定义覆写：清空内容保存。
3. 只有此前走模式 A 并手动改过 Windows IPv4 DNS 时，才还原该项：设置里改回"自动(DHCP)"，或管理员 PowerShell：
   ```powershell
   Set-DnsClientServerAddress -InterfaceAlias WLAN -AddressFamily IPv4 -ResetServerAddresses
   ipconfig /flushdns
   ```
   （或 `set-system-dns.ps1 -Rollback`。默认只重置 IPv4；需显式加 `-IncludeIPv6 -Rollback` 才重置 IPv6。回滚会重置为 DHCP，不会恢复此前自定义的静态地址。）
4. TUN：首页关"虚拟网卡"。手机：断开 VPN 即可。
完成后即回到订阅原始状态。

### 7. 排错速查

| 症状 | 原因 | 处理 |
| --- | --- | --- |
| 检测页仍有国内 DNS | 浏览器缓存/没重启 | 完全退出浏览器重开 + flushdns |
| 同上 | 系统 DNS 没改成功 | 设置里确认首选=127.0.0.1；nslookup 看 Server |
| 同上（TUN 模式） | 多网卡解析可能绕过 TUN | 先在 Nodex 开严格路由；若仍泄露，仅 Nodex 设置可能不足 |
| 同上 | 浏览器"安全 DNS"自定义到国内 DoH | 浏览器设置里关掉或改为自动 |
| 保存脚本报 loop | 旧版脚本/自行改出环 | 用仓库最新脚本；服务组成员不要含主组 |
| 保存报组名冲突类错误 | 节点名与组名重名 | 最新脚本已自动加 ·组 后缀 |
| 手机报"不支持额外 DNS 监听" | 粘了桌面 TUN 版（含 listen） | 改粘 dns-override.mobile.yaml，或删掉 listen 一行 |
| 国内网站变慢 | 误开 Microsoft/Apple 等服务组 | 关掉对应开关 |
| ChatGPT 报地区错误 | 节点 IP 被限制（与配置无关） | 主组换港/新/日节点 |
| 端口冲突/别的代理抢代理 | 多客户端共存 | 改 Nodex 混合端口（设置→常规），退出另一家系统代理 |
| UAC 点了否 | 授权被取消 | 重新触发开关/命令，点"是" |
| Raw 链接打不开 | 国内网络干扰 | 用 GitHub 文件页复制按钮，或克隆仓库 |
| 手机后台断流 | 省电杀后台 | 电池/自启白名单 |

### 8. 名词一句话

- **fake-ip**：内核向应用返回假 IP；DNS 请求由内核处理，上游查询按 DNS 规则发送。它不代表查询一定交给代理节点解析（TUN/VPN 用）。
- **redir-host**：返回真实 IP 但记住 IP→域名映射（系统代理用，兼顾不走代理的软件）。
- **DoH**：加密的 DNS（https://…/dns-query），防窃听防污染。
- **TUN/VPN**：虚拟网卡接管全部流量与 DNS。
- **SMHNR**：Windows 并行向所有网卡 DNS 发查询的特性，TUN 模式漏点之一。

## 脚本开关（options，布尔；脚本设置里添加同名开关）
| 开关 | 默认 | 作用 |
| --- | --- | --- |
| blockAds | true | 广告拦截 |
| defaultGroup | true | 顶层「#默认代理」选择组（# 前缀使 Nodex 按名排序时置顶）；服务组与 MATCH 兜底指向它 |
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

## 开发与自测
- `npm test`：44 项契约断言（含无环/重名/幂等）
- `npm run validate:yaml`：校验全部 YAML（需 python+pyyaml）
- 用户侧验证见教程 §1.6 / §2.4，回滚见教程 §6。

## 已知边界
- 系统代理模式管不到不走代理或硬编码外部 DNS 的程序；全接管请 TUN/VPN
- WebRTC/STUN 的 IP 暴露非 DNS 问题，按需浏览器关闭
- 节点改名/全局过滤/自定义节点/链式/私有 DNS 自动化受 Nodex 沙箱限制不可行（[Docs/NodexContract.md](Docs/NodexContract.md)）
- Windows 多网卡 DNS 查询：见 [Docs/DNSProcessingFlow.md](Docs/DNSProcessingFlow.md)；TUN 必须确认 Nodex 已启用 DNS 劫持和 `strict-route`，否则不承诺仅 Nodex 配置即可无泄露

## 与 MyClash 的关系
同类互补项目（MIT，1.4k★）：强项为机场私有 DNS/hosts 处理、节点规范化、Bettbox GUI；契约为整份配置重建，
**不适用 Nodex**。本包为 Nodex 原生契约；无 Windows DNS 改动的桌面方案使用 TUN/VPN，系统代理 DNS 模式仍需单独设置。对照表见 Docs/NodexContract.md。
本包吸收其 SMHNR/严格路由经验与部分服务目录思路，致谢。

## 致谢与许可
geo 数据：MetaCubeX / v2fly 社区；内核：MetaCubeX mihomo；对照项目：AIsouler/MyClash。
代码与配置：MIT（见 LICENSE）。图标为原创简笔 SVG。
免责声明：仅供网络调试与隐私保护学习，遵守当地法律法规。
