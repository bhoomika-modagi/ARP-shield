@echo off
title ARP-SHIELD Swagger UI
echo ===================================================
echo           OPENING ARP-SHIELD SWAGGER UI
echo ===================================================
echo.
echo Opening Swagger UI at http://localhost:8080/swagger-ui/index.html ...
start http://localhost:8080/swagger-ui/index.html
echo.
echo Swagger UI is opening in your default browser.
timeout /t 3 >nul
