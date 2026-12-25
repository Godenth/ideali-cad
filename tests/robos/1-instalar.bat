@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta o Node.js. Instale em nodejs.org e rode de novo. & pause & exit /b 1)
call npm install || (pause & exit /b 1)
call npx playwright install chromium || (pause & exit /b 1)
node rede.js testes
pause
