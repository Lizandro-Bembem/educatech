@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale o Node.js 24 ou mais novo: https://nodejs.org & pause & exit /b 1)
node estatico/gerar.js
pause
