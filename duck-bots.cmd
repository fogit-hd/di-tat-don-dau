@echo off
rem Duck Race playtest: 49 bots join a room from its join link and play automatically.
rem Double-click, paste the join link (or room code), press Enter. Ctrl+C stops the bots.
rem Full log is printed here and saved to logs\duck-bots-<room>-<time>.log
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Duck Race - 49 bot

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
echo   Duck Race - chay 49 bot tu dong join va choi
echo ==============================================
echo.
set "LINK="
set /p "LINK=Nhap link join (hoac ma phong): "
if "%LINK%"=="" (
  echo [LOI] Chua nhap link.
  pause
  exit /b 1
)
echo.
set "NODE_OPTIONS=--disable-warning=MODULE_TYPELESS_PACKAGE_JSON"
node scripts\duck-bots.mjs "%LINK%" --count 49 %*
echo.
echo Bot da dung. Log nam trong thu muc logs\
pause
