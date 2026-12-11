@echo off
setlocal
title Ponleu E-Invitation Platform
cd /d "%~dp0"

set "PKG_MGR="

where bun >nul 2>nul
if not errorlevel 1 set "PKG_MGR=bun"
if defined PKG_MGR goto :found_pkg

where npm >nul 2>nul
if not errorlevel 1 set "PKG_MGR=npm"
if defined PKG_MGR goto :found_pkg

if exist "%ProgramFiles%\nodejs\npm.cmd" (
    set "PATH=%ProgramFiles%\nodejs;%PATH%"
    set "PKG_MGR=npm"
    goto :found_pkg
)

if exist "%USERPROFILE%\.bun\bin\bun.exe" (
    set "PATH=%USERPROFILE%\.bun\bin;%PATH%"
    set "PKG_MGR=bun"
    goto :found_pkg
)

echo [ERROR] Node.js ^(npm^) or Bun is not installed or not in PATH.
echo Please install Node.js from https://nodejs.org/ and try again.
pause
exit /b 1

:found_pkg
if not exist "node_modules" (
    echo Installing dependencies using %PKG_MGR%...
    call %PKG_MGR% install
    if errorlevel 1 (
        echo.
        echo [ERROR] Failed to install dependencies.
        pause
        exit /b 1
    )
)

echo.
echo Starting Ponleu E-Invitation Platform on http://localhost:3000 ...
echo Press Ctrl+C to stop the server.
echo.

call %PKG_MGR% run dev
if errorlevel 1 (
    echo.
    echo [ERROR] Server exited with an error.
    pause
)
