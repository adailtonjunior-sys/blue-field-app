@echo off
title BLUE Field App
cd /d "%~dp0"
echo.
echo  Iniciando o BLUE Field App...
echo.
start "" http://localhost:8000
python serve.py 8000 0.0.0.0
pause
