# DNS 与防泄露处理流程

## 泄露的三个来源
1. **代理内解析**：代理协议收到域名目标时通常可由代理端解析；若应用先在本地解析，仍会产生本地 DNS 查询。
2. **客户端本地解析**：浏览器 prefetch / 内置解析器 / 直连判定会自行发 DNS。系统代理管不到 → 发给系统 DNS → 路由器 → 运营商。**这是检测页红字的主因。**
3. **解析路径污染**：国外域名若用国内 DNS 解析，可能拿到污染/错误 IP，进而误判分流。

## 系统代理模式（需要 Windows DNS 指向 Nodex）
```
浏览器/应用本地 DNS ──> Windows IPv4 DNS = 127.0.0.1（Nodex 内核, 127.0.0.1:53）
        │
        ├─ geosite:cn ──────> doh.pub / dns.alidns.com（国内加密 DoH，直连）
        ├─ geosite:private ─> 同上兜底（可改路由器 IP）
        ├─ 其余（国外）────> dns.google / cloudflare-dns（加密 DoH）
        │                     └─ respect-rules 使该连接遵循分流规则
        └─ 节点域名 ────────> 国内 DoH（proxy-server-nameserver，防死循环）
走代理的连接 ──> 内核按规则分流；redir-host 保留 IP→域名映射供规则匹配
```
- **redir-host 而非 fake-ip**：系统代理下不走代理的软件若拿到假 IP 会直接断网；redir-host 返回真实 IP 兼顾两者。
- `ipv6: false`：只表示 DNS 不返回 AAAA；它不会阻止 Windows 或应用通过 IPv6 向其他 DNS 服务器查询。
- 系统 DNS 的公共备用地址是可用性取舍：Nodex DNS 无响应时可能绕过本机解析器。此模式不符合“完全不改 Windows”的目标，也不能保护忽略系统 DNS 的应用。
- 系统代理覆写只监听 `127.0.0.1:53`，避免把本机解析器绑定到所有网卡。

## TUN / 手机 VPN 模式（桌面无需手动改 Windows DNS）
- fake-ip：内核向应用返回 198.18.x.x 假地址；应用的 DNS 请求由内核处理，上游 DoH 查询应按 `respect-rules` 的分流路径发送。它不代表 DNS 上游看不到查询域名，也不代表查询一定由代理节点解析。
- Windows Nodex TUN 需启用 DNS 劫持与 `strict-route`，才能拦截发往其他网卡的 53 端口 DNS；必须确认 Nodex 实际配置生效，单凭启用虚拟网卡不能保证。
- fake-ip-filter 放行联网检测 / STUN / NTP / 游戏等需真实 IP 的域名。
- Android/iOS 的 VPN 模式由客户端 VPN 接管流量，不需要手动改系统 DNS；仍需通过泄露检测验证具体客户端和网络环境。
- 多网卡、第三方 DoH 或不经过 TUN 的流量仍需实测；若检测到运营商 DNS，单靠当前 Nodex 覆写不能宣称绝对无泄露。

## Windows 特有：智能多宿主名称解析（SMHNR）
Windows 多网卡解析策略可能使 DNS 查询从其他接口发出。Mihomo 的 Windows TUN `strict-route` 用于添加阻止此类 DNS 泄露的防火墙规则；需要 Nodex 将此能力实际启用。若 Nodex 未暴露/启用该设置，或实测仍漏，不能保证只在 Nodex 内完成防护。本项目不会自动改注册表或网卡 DNS。

## 机场私有 DNS / hosts 映射（内鬼组）
部分机场用私有 DNS 或 hosts 回环解析节点域名。本包默认 `proxy-server-nameserver` 用国内公共 DoH；
若你的机场节点域名解析异常（解析到垃圾线路/无法解析）：
1. 抓出订阅里节点 server 域名与机场私有 DNS 地址；
2. 在自定义覆写中加 `hosts:` 映射或 `nameserver-policy:` 指定私有 DNS（加 #DIRECT 或相应组）；
3. 参考 MyClash 的 Docs/DNSProcessingFlow.md（其脚本自动化了此流程，但契约不适用于 Nodex）。

## 验证与回滚
- 验证：ippure.com/DNS-Leak-Detect、browserscan.net/zh/dns-leak；确认结果没有运营商 DNS，并分别测试国内外域名。TUN 下 `nslookup` 结果可能是 fake-ip；系统代理模式才检查本机 DNS 地址。
- 回滚：清空自定义覆写 / 关脚本；若曾运行 Windows DNS 辅助脚本，`-Rollback` 默认只重置 IPv4，使用 `-IncludeIPv6 -Rollback` 才会重置 IPv6；TUN 直接关开关。
