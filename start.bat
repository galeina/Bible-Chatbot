@echo off
title Bible Chatbot v5.0
color 0A
echo.
echo  =============================================
echo   Bible Chatbot v5.0 - Smart Bible RAG AI
echo  =============================================
echo.
echo  Developed by:
echo    - Naydelin Tatontos (Ketua)
echo    - Feily Tangkulung
echo    - Tessalonika Hontong
echo    - Valen Sumual
echo.
echo  Starting server...
echo.

cd /d "%~dp0"

:: Check .env exists
if not exist ".env" (
  echo  [WARNING] .env file not found!
  echo  Copy .env.example to .env and fill in your GEMINI_API_KEY
  echo.
  pause
  exit
)

:: Start the server
node backend/server.js

echo.
echo  Server stopped. Press any key to exit.
pause > nul
