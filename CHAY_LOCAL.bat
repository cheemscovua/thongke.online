@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Chua cai Node.js 22.16+ . Hay cai Node.js va thu lai.
  pause
  exit /b 1
)
call npm i
if errorlevel 1 (pause & exit /b 1)
call npm start
pause
