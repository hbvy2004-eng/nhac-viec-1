@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Dua trang nhac viec len Netlify
if exist "cai-dat.mjs" goto ok
echo Hay GIAI NEN tep zip truoc (chuot phai, Extract All), roi bam dup lai tep nay.
pause
exit /b 1
:ok
set "NODE=%~dp0node-v22.24.0-win-x64\node.exe"
if exist "%NODE%" goto run
echo Dang chuan bi, vui long cho vai phut...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tai-node.ps1"
if exist "%NODE%" goto run
echo Chua tai duoc phan chuan bi. Hay kiem tra mang Internet roi thu lai.
pause
exit /b 1
:run
"%NODE%" "%~dp0cai-dat.mjs"
pause
