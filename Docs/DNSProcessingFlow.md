# DNS 与防泄露处理流程

## 泄露的三个来源
1. **代理内解析**：走代理的请求由节点远端解析——本来不漏。
2. **客户端本地解析**：浏览器 prefetch / 内置解析器 / 直连判定会自行发 DNS。系统代理管不到 → 发给系统 DNS → 路由器 → 运营商。**这是检测页红字的主因。**
3. **解析路径污染**：国外域名若用国内 DNS 解析，可能拿到污染/错误 IP，进而误判分流。

## 本包闭环（系统代理模式）
```
浏览器/应用本地 DNS ──> 系统 DNS = 127.0.0.1 / ::1（Nodex 内核, [::]:53）
        │
        ├─ geosite:cn ──────> doh.pub / dns.alidns.com（国内加密 DoH，直连）
        ├─ geosite:private ─> 同上兜底（可改路由器 IP）
        ├─ 其余（国外）────> dns.google / cloudflare-dns（加密 DoH）
        │                     └─ respect-rules / #组名 使该连接走代理隧道
        └─ 节点域名 ────────> 国内 DoH（proxy-server-nameserver，防死循环）
走代理的连接 ──> 内核按规则分流；redir-host 保留 IP→域名映射供规则匹配
```
- **redir-host 而非 fake-ip**：系统代理下不走代理的软件若拿到假 IP 会直接断网；redir-host 返回真实 IP 兼顾两者。
- **ipv6: false**：不返回 AAAA，浏览器回落 IPv4，避免 IPv6 直连绕过代理。
- 兜底：系统 DNS 附带 223.5.5.5 / 119.29.29.29（及可选 2400:3200::1），内核关闭时自动回落，不断网。

## TUN / 手机 VPN 模式
- fake-ip：代理域名返回 198.18.x.x，真实域名交给节点远端解析，本机零真实查询。
- `dns-hijack: any:53` 接管全部 DNS 包；**无需改系统 DNS**。
- fake-ip-filter 放行联网检测 / STUN / NTP / 游戏等需真实 IP 的域名。

## Windows 特有：智能多宿主名称解析（SMHNR）
Windows 会并行向**所有网卡**的 DNS 发查询。TUN 模式下若物理网卡仍留运营商 DNS，即使 TUN DNS 安全也会漏。
对策任选：① 物理网卡 DNS 也指向 127.0.0.1/::1（本包系统代理模式已如此，顺带免疫）；② `tun.strict-route: true`；
③ 注册表 `HKLM\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient\EnableMultihomedNameResolution=0`（管理员）。

## 机场私有 DNS / hosts 映射（内鬼组）
部分机场用私有 DNS 或 hosts 回环解析节点域名。本包默认 `proxy-server-nameserver` 用国内公共 DoH；
若你的机场节点域名解析异常（解析到垃圾线路/无法解析）：
1. 抓出订阅里节点 server 域名与机场私有 DNS 地址；
2. 在自定义覆写中加 `hosts:` 映射或 `nameserver-policy:` 指定私有 DNS（加 #DIRECT 或相应组）；
3. 参考 MyClash 的 Docs/DNSProcessingFlow.md（其脚本自动化了此流程，但契约不适用于 Nodex）。

## 验证与回滚
- 验证：ippure.com/DNS-Leak-Detect、browserscan.net/zh/dns-leak（DNS 出口应全境外）；
  `nslookup google.com` 应答服务器应为 127.0.0.1/::1；Nodex 首页"DNS 查询"看解析路径。
- 回滚：清空自定义覆写 / 关脚本；`set-system-dns.ps1 -Rollback`；TUN 直接关开关。
