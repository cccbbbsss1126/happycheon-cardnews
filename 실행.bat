@echo off
cd /d "%~dp0"
start "" http://localhost:8790
python -m http.server 8790 --bind 127.0.0.1
pause
