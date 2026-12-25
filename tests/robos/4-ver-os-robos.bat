@echo off
cd /d "%~dp0"
node ver.js
if errorlevel 1 pause
