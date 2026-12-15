# Changelog

## 3.0.0
- 新增独立可选的 MyClash 风格全量脚本：按 MyClash 的规则集、地区/倍率/家宽组、默认代理枢纽、服务分流和漏网之鱼结构重建规则。
- 旧版脚本与 DNS 覆写保持不变；新增 bett-rules `.mrs` 下载路径和 `geodataMode` 内置规则回退。
- 新增 26 项 MyClash 风格回归检查；README 增加方案选择及限制说明。

## 2.2.1
- 默认代理组改名 #默认代理：Nodex 界面按组名 localeCompare 排序，# 前缀保证置顶显示（配置顺序不决定显示顺序）
- 静态配置同步：#默认代理 置顶、服务组与 MATCH 指向它；修正 MATCH 规则 YAML 引号

## 2.2.0
- 新增 defaultGroup 开关（默认开）：顶层「默认代理」选择组 + 「其他节点」组；
  服务组默认成员与 MATCH 兜底改指默认代理；结构防环（默认代理不含主选择组）
- 测试扩至 44 项；README/教程同步

## 2.1.3
- README 内嵌完整手把手教程（原安装/验证/回滚节并入教程，避免重复）；Docs/StepByStep.md 保留为独立副本

## 2.1.2
- 新增 Config/dns-override.mobile.yaml：手机专用 fake-ip 覆写（不含 dns.listen）。
  修复手机粘贴桌面 TUN 版报"当前平台 DNS 由系统 TUN/PacketFlow 管理，不支持额外 DNS 监听"
- StepByStep/Mobile/README 区分桌面 TUN 与手机文件；排错表新增该报错条目

## 2.1.1
- 修复策略组环：服务组成员不再含主组（主组并入服务组会成环，内核拒绝）
- 修复组名与节点名重名自指环：重名自动加 ·组 后缀，且幂等复用
- 测试扩至 36 项（含无环与重名断言）；本机安装后复测全绿

## 2.1.0
- 移植 MyClash 可行子集到 Nodex 脚本契约：地区组/倍率组/家宽组/服务分流组开关化/主组增强/极简分流/屏蔽代理 QUIC
- 工程化：Script/Config 双版本（全量/精简）、Docs、Icons、Test（30 项断言 + YAML 校验）、LICENSE、package.json
- README 重写：安装/开关表/验证/回滚/边界/MyClash 对照/SMHNR 说明

## 2.0.0
- 首个开源包：零占位符 DNS 覆写（系统代理 redir-host / TUN fake-ip 双模式）+ 基础分流增强脚本 + set-system-dns.ps1

## 1.0.0
- 本机落地：Flybit 订阅分流增强脚本、DNS 防泄露覆写、端口 7897、系统 DNS 指向内核、节点固定；ippure/BrowserScan 验证无泄露
