# 手机端 Nodex 使用说明

## 结论
适用。移动端与 Windows 同属一个 React Native 代码基 + 同一 mihomo 内核，
配置模型（订阅自定义覆写 / 脚本覆写 / 布尔开关）一致；入口名称以移动端实际界面为准。

## 与桌面的差异
- **DNS 覆写文件不同**：手机用 \`dns-override.mobile.yaml\`（无 \`dns.listen\`）。
  手机平台 DNS 由系统 TUN/PacketFlow 统一管理，覆写含 listen 会报
  "当前平台 DNS 由系统 TUN/PacketFlow 管理，不支持额外 DNS 监听"。桌面 TUN 才用 tun-fakeip 版。
- 移动连接即 **VPN 接管**（Android VpnService / iOS NetworkExtension，系统级 TUN）：
  全部流量与 DNS 归内核，**无需也不应改系统 DNS**（移动系统也不开放这种改法）。
- 因此移动端用 **fake-ip 版覆写**：`Config/dns-override.mobile.yaml`。
- 首次连接按系统弹窗允许 VPN；iOS 需在 设置→通用→VPN 与设备管理 信任描述文件（如提示）。

## 安装步骤
1. 订阅 → 编辑/更多 → 自定义覆写：粘贴 fake-ip 版 YAML，校验保存。
2. 规则 → 脚本覆写：粘贴 `Script/nodexScript.js`（或 Lite），校验保存并启用。
3. 连接 VPN；用检测站验证（同桌面）。

## 注意
- 移动端省电策略可能杀后台 → 漏接管瞬间；把 Nodex 加入电池优化白名单/自启白名单。
- iOS 的"无线局域网助理"/私有地址不影响 DNS 闭环（VPN 接管优先）。
- 若移动端版本暂缺脚本入口：仅用 fake-ip 覆写 + 静态 Config（`Config/nodexConfig.yaml` 的 dns 段换 fake-ip 段）亦可达到防泄露，分流增强退化为静态规则。
