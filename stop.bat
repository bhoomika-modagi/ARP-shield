@echo off
title ARP-SHIELD Stopper
color 0C

echo ===================================================
echo             STOPPING ARP-SHIELD PROJECT
echo ===================================================
echo.

docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not running. Containers may already be stopped.
    pause
    exit /b
)

echo Stopping all ARP-SHIELD containers...
docker compose down

echo.
echo ===================================================
echo SUCCESS! All ARP-SHIELD containers have been stopped.
echo ===================================================
pause
