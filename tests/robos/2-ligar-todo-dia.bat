@echo off
schtasks /create /f /tn "Robos da Rede Ideali" /sc daily /st 10:20 /tr "\"%~dp0rodar-dia.bat\""
echo Os robos vao rodar todo dia as 10h20, com o computador ligado.
pause
