@echo off
REM Starts the API (port 5000) and the React dev server (port 5173) in two windows
start "Backend API" /D "%~dp0backend" cmd /k npm run dev
start "Frontend" /D "%~dp0frontend" cmd /k npm run dev
echo Backend: http://localhost:5000/api/health
echo Frontend: http://localhost:5173
