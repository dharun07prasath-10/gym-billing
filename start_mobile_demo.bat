@echo off
title BATTLE FITNESS — Mobile Live Demo Server
cd /d "%~dp0"

echo ========================================================
echo   BATTLE FITNESS — LIVE MOBILE & DESKTOP SERVER
echo   Location: Kilvelur, Tamil Nadu, India
echo ========================================================
echo.

set ELECTRON_RUN_AS_NODE=1
set NODE_EXE="%LOCALAPPDATA%\Programs\Antigravity IDE\Antigravity IDE.exe"

if exist %NODE_EXE% (
    %NODE_EXE% mobile_server.js
) else (
    where node >nul 2>nul
    if %ERRORLEVEL% equ 0 (
        node mobile_server.js
    ) else (
        echo Node executable not found. Opening demo.html directly...
        start "" "demo.html"
    )
)

pause

