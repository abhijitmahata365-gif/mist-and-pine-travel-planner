@echo off
cd /d "%~dp0"
echo Starting Mist & Pine Travel Planner Server...
python -c "import flask" >nul 2>&1
if errorlevel 1 (
    echo Installing required Flask package...
    pip install -r requirements.txt
)
python server.py
if errorlevel 1 (
    echo.
    echo Server exited with an error. Press any key to close...
    pause >nul
)
