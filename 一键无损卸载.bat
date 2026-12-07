@echo off
chcp 65001 >nul
title Antigravity x 黑海岸 · 守岸人 一键无损卸载
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0uninstall.ps1"
pause
