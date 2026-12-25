@echo off
cd /d "%~dp0"
if not exist relatorios mkdir relatorios
node rede.js dia > relatorios\ultimo.txt 2>&1
