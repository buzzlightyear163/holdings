@echo off
setlocal
cd /d "%~dp0"
title Holdings
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js saknas. Installera det fran https://nodejs.org och dubbelklicka sedan pa start.bat igen.
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo Installerar paket - forsta gangen tar det en minut...
  call npm install
  if errorlevel 1 (
    echo Installationen misslyckades.
    pause
    exit /b 1
  )
)
echo Startar sajten pa http://localhost:5173 ...
call npm run dev
pause
