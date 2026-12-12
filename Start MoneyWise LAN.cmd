@echo off
cd /d "%~dp0"
node tools\lan-preview.mjs
if errorlevel 1 pause
