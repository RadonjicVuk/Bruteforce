@echo off
cd /d "%~dp0"
start "" http://localhost:5173
node --env-file-if-exists=.env tools\serve.mjs
