@echo off
title ARP-SHIELD Launcher
color 0A

echo ===================================================
echo             STARTING ARP-SHIELD PROJECT
echo ===================================================
echo.

:: Check if Docker is actually running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker Desktop is NOT running!
    echo.
    echo Please open Docker Desktop from your Start menu.
    echo Wait until the whale icon in the bottom right corner is steady,
    echo and then double-click this start.bat file again.
    echo.
    pause
    exit /b
)

echo [1/2] Docker is running. Starting all containers in the background...
docker compose up -d

echo.
echo [2/2] Waiting 10 seconds for the app to fully load...
timeout /t 10 /nobreak >nul

echo Opening your web browser...
start http://localhost:3000

echo.
echo ===================================================
echo SUCCESS! ARP-SHIELD is now running.
echo.
echo Frontend UI : http://localhost:3000
echo Swagger UI  : http://localhost:8080/swagger-ui/index.html
echo.
echo You can close this black window now.
echo To stop the project later, run stop.bat
echo ===================================================
pause