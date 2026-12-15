<#
.SYNOPSIS
  可选辅助脚本：把 Windows 系统 DNS 指向本机 Nodex/mihomo（127.0.0.1），
  并附公共 DNS 兜底（代理软件关闭时自动回落，不断网）。
  仅用于"系统代理模式"的防泄露闭环；TUN/手机 VPN 模式不需要本脚本。
.DESCRIPTION
  需要管理员权限：请右键"以管理员身份运行 PowerShell"后执行本脚本。
  默认只改 IPv4；-IncludeIPv6 才会改 IPv6（::1 + 2400:3200::1）。
  -Rollback 将 IPv4 DNS 重置为 DHCP；仅同时指定 -IncludeIPv6 才重置 IPv6。
.EXAMPLE
  .\set-system-dns.ps1                 # 设置 IPv4: 127.0.0.1 + 223.5.5.5 + 119.29.29.29
  .\set-system-dns.ps1 -IncludeIPv6    # 同时设置 IPv6: ::1 + 2400:3200::1
  .\set-system-dns.ps1 -Rollback       # 仅将 IPv4 DNS 重置为 DHCP
  .\set-system-dns.ps1 -Rollback -IncludeIPv6 # 将 IPv4 与 IPv6 DNS 重置为 DHCP
#>
param(
  [string]$InterfaceAlias = 'WLAN',
  [switch]$IncludeIPv6,
  [switch]$Rollback
)
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) { Write-Error '需要管理员权限：请以管理员身份打开 PowerShell 再运行本脚本。'; exit 1 }
if ($Rollback) {
  Set-DnsClientServerAddress -InterfaceAlias $InterfaceAlias -AddressFamily IPv4 -ResetServerAddresses
  if ($IncludeIPv6) {
    Set-DnsClientServerAddress -InterfaceAlias $InterfaceAlias -AddressFamily IPv6 -ResetServerAddresses
    Write-Host '已恢复 IPv4 和 IPv6 DNS 为 DHCP 自动获取。' -ForegroundColor Green
  } else {
    Write-Host '已恢复 IPv4 DNS 为 DHCP 自动获取；IPv6 DNS 保持不变。' -ForegroundColor Green
  }
  exit 0
}
Write-Host "即将把 [$InterfaceAlias] 的 DNS 设为：IPv4 = 127.0.0.1, 223.5.5.5, 119.29.29.29" -ForegroundColor Yellow
if ($IncludeIPv6) { Write-Host '                       IPv6 = ::1, 2400:3200::1' -ForegroundColor Yellow }
Write-Host '127.0.0.1/::1 指向本机代理内核的 DNS；后几位为公共 DNS 兜底（代理关闭时回落）。'
$confirm = Read-Host '确认执行？(y/N)'
if ($confirm -ne 'y') { Write-Host '已取消。'; exit 0 }
Set-DnsClientServerAddress -InterfaceAlias $InterfaceAlias -AddressFamily IPv4 -ServerAddresses ('127.0.0.1','223.5.5.5','119.29.29.29')
if ($IncludeIPv6) {
  Set-DnsClientServerAddress -InterfaceAlias $InterfaceAlias -AddressFamily IPv6 -ServerAddresses ('::1','2400:3200::1')
}
ipconfig /flushdns | Out-Null
Write-Host '完成。当前 DNS：' -ForegroundColor Green
Get-DnsClientServerAddress -InterfaceAlias $InterfaceAlias | Format-Table AddressFamily,ServerAddresses -AutoSize
