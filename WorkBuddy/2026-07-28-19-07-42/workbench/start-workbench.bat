@echo off
REM ============================================================
REM  每日任务工作台 - 一键启动（在你的电脑上双击运行）
REM  作用：启动后端 + 建立公网 HTTPS 隧道，手机即可跨 WiFi 访问
REM ============================================================
cd /d %~dp0

REM 1) 找到 node（优先用系统 node，否则用 WorkBuddy 自带的托管版本）
where node >nul 2>nul
if %errorlevel%==0 (set NODE=node) else (set NODE=C:\Users\Jimmy\.workbuddy\binaries\node\versions\22.22.2\node.exe)

REM 2) 启动后端（若 3000 端口已占用则跳过，避免重复启动）
netstat -ano 2>nul | findstr :3000 >nul
if %errorlevel%==0 (
  echo [提示] 3000 端口已被占用，跳过启动后端（说明服务已在运行）
) else (
  echo [1/2] 正在启动工作台后端...
  start "" "%NODE%" server.js
  timeout /t 2 >nul
)

REM 3) 首次运行下载 cloudflared 隧道客户端（仅需下载一次）
if not exist cloudflared.exe (
  echo [首次] 正在下载 cloudflared 隧道客户端（约 30MB，需联网）...
  curl -sL -o cloudflared.exe https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe
)

REM 4) 建立公网隧道，稍候终端会显示 https://xxxx.trycloudflare.com
echo [2/2] 正在建立公网隧道，请把下面出现的 https 链接复制到手机浏览器打开...
echo        （链接每次启动都会变；想要固定链接见下方说明）
cloudflared tunnel --url http://localhost:3000

REM 想用固定域名？免费做法：
REM   1) 先运行一次  cloudflared login   （浏览器登录 Cloudflare 免费账号）
REM   2) 再运行      cloudflared tunnel --name workbench --url http://localhost:3000
REM   之后每次用这条命令即可得到固定的 *.trycloudflare.com / 你自己的域名 链接
pause
