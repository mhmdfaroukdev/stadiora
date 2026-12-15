@echo off
cd /d "%~dp0"
"runtime\node.exe" server\start.mjs --open 
if errorlevel 1 pause
