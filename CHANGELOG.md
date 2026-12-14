# Changelog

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
