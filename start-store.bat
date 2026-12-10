@echo off
cd /d "%~dp0"
echo Starting SNAG WORLDWIDE on http://localhost:3000 ...
echo Press Ctrl+C to stop the server.
echo.
call npm.cmd run dev
pause
