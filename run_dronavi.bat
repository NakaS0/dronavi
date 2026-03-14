@echo off
setlocal

cd /d "%~dp0"
set "PYTHON_EXE=C:\Users\PC_User\AppData\Local\Programs\Python\Python310\python.exe"

if exist "C:\Program Files\nodejs\node.exe" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
)

if not exist "%PYTHON_EXE%" (
    echo Python executable was not found: %PYTHON_EXE%
    exit /b 1
)

echo Starting Django development server...
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://127.0.0.1:8000/"
"%PYTHON_EXE%" manage.py runserver 127.0.0.1:8000

endlocal
