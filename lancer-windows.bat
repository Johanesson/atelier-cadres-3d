@echo off
REM Lance l'Atelier de cadres 3D en local (nécessite Python : https://www.python.org)
cd /d "%~dp0"
start "" http://localhost:8000/
python -m http.server 8000
