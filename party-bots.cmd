@echo off
rem Party games playtest: 49 bots join a room from its join link and play automatically.
rem Double-click, paste the join link (for example .../dao-dung-sai/join/S1A2B3C), press Enter.
rem Full log is printed here and saved to logs\party-bots-<game>-<room>-<time>.log
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Party games - 49 bot

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Chua cai Node.js. Cai Node 22 tro len roi chay lai.
  pause
  exit /b 1
)
if not exist "node_modules\socket.io-client" (
  echo Dang cai thu vien lan dau ^(npm install^)...
  call npm install
)

echo ==============================================
echo   Party games - chay 49 bot tu dong join va choi
echo ==============================================
echo.
set "LINK="
set /p "LINK=Nhap link join: "
if "%LINK%"=="" (
  echo [LOI] Chua nhap link.
  pause
  exit /b 1
)
echo.
set "NODE_OPTIONS=--disable-warning=MODULE_TYPELESS_PACKAGE_JSON"
node scripts\party-bots.mjs "%LINK%" --count 49 %*
echo.
echo Bot da dung. Log nam trong thu muc logs\
pause
