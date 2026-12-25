@echo off
cd /d "%~dp0"
if not exist relatorios mkdir relatorios
node dia.js > relatorios\ultimo.txt 2>&1
