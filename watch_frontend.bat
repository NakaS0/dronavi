@echo off
setlocal

cd /d "%~dp0"

if exist "C:\Program Files\nodejs\node.exe" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
)

if not exist node_modules (
    echo node_modules not found. Run "npm install" first.
    exit /b 1
)

call npm run watch

endlocal
