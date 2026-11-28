@echo off
title BookEZ AI Copilot & Executive Dashboard Suite
echo =====================================================================
echo       BookEZ AI Copilot & Executive Dashboard Suite
echo =====================================================================
echo.
echo [1/3] Launching BookEZ MCP Server (Port 4001)...
start "BookEZ MCP Server" cmd /k "cd /d %~dp0mcp-server && npm start"

timeout /t 2 /nobreak > nul

echo [2/3] Launching BookEZ AI Backend API (Port 5000)...
start "BookEZ AI Backend" cmd /k "cd /d %~dp0backend && node server.js"

timeout /t 2 /nobreak > nul

echo [3/3] Launching BookEZ Executive Extension & Frontend (Port 5173)...
start "BookEZ Extension" cmd /k "cd /d %~dp0extension && npm run dev"

echo.
echo =====================================================================
echo  All services launched successfully!
echo   - Web Dashboard: http://localhost:5173
echo   - AI Backend API: http://localhost:5000
echo   - MCP Server:     http://127.0.0.1:4001/mcp
echo =====================================================================
echo.
pause

