@echo off
title TaxSoln Extension Builder
echo =====================================================================
echo          Building TaxSoln Production Extension (Manifest V3)
echo =====================================================================
echo.
echo [1/2] Building Frontend Production Bundle...
call npm --prefix frontend run build
if %errorlevel% neq 0 (
    echo [ERROR] Frontend build failed!
    pause
    exit /b %errorlevel%
)

echo.
echo [2/2] Syncing Assets to extension/ folder...
node scripts/sync-extension.js
if %errorlevel% neq 0 (
    echo [ERROR] Extension sync failed!
    pause
    exit /b %errorlevel%
)

echo.
echo =====================================================================
echo  Success! TaxSoln Chrome Extension is ready in:
echo  %~dp0extension
echo.
echo  To load in Chrome:
echo   1. Open chrome://extensions/
echo   2. Enable "Developer mode" (top right)
echo   3. Click "Load unpacked" and select the "extension" folder.
echo =====================================================================
echo.
pause
