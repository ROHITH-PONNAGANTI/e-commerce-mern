@echo off
REM Installs dependencies and creates .env files (Windows)
setlocal
echo === Installing backend dependencies ===
pushd "%~dp0backend"
if not exist .env copy .env.example .env >nul
call npm install
if errorlevel 1 goto :fail
popd
echo === Installing frontend dependencies ===
pushd "%~dp0frontend"
if not exist .env copy .env.example .env >nul
call npm install
if errorlevel 1 goto :fail
popd
echo.
echo Setup complete. Next: make sure MongoDB is running, then run "npm run seed" inside the backend folder, then start.bat
pause
exit /b 0
:fail
echo.
echo Setup failed. See the messages above.
pause
exit /b 1
