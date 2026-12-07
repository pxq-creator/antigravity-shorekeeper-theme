@echo off
chcp 65001 >nul
title Antigravity x 黑海岸 · 守岸人 v4.2 一键安装
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
pause
