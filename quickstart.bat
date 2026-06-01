@echo off
REM ContainerGuard Quick Start - Windows Batch
REM This script helps set up and run the ContainerGuard backend

setlocal enabledelayedexpansion

echo.
echo ==========================================
echo   ContainerGuard - Quick Start (Windows)
echo ==========================================
echo.

REM Check Node version
echo Checking Node.js...
node --version
if errorlevel 1 (
    echo Error: Node.js is not installed!
    exit /b 1
)

REM Check npm
echo Checking npm...
npm --version

REM Check Trivy
echo Checking Trivy installation...
where trivy >nul 2>nul
if !errorlevel! equ 0 (
    trivy version
) else (
    echo Warning: Trivy is not installed!
    echo Install from: https://github.com/aquasecurity/trivy
)

echo.
echo ==========================================
echo   Installation Steps
echo ==========================================
echo.

REM Install dependencies if needed
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    echo Dependencies installed
) else (
    echo Dependencies already installed
)

REM Check/create .env
if not exist ".env" (
    echo Creating .env from template...
    copy .env.example .env
    echo Note: Please edit .env with your configuration
) else (
    echo .env already exists
)

echo.
echo ==========================================
echo   Configuration Checklist
echo ==========================================
echo.
echo Before starting, ensure:
echo   [ ] MongoDB is running
echo   [ ] .env file is configured
echo   [ ] Trivy is installed
echo   [ ] Port 5000 is available
echo.

echo ==========================================
echo   Starting Server
echo ==========================================
echo.
echo To start the server:
echo.
echo   Development (with auto-reload):
echo     npm run dev
echo.
echo   Production:
echo     npm start
echo.
echo Server will run at: http://localhost:5000
echo.

echo ==========================================
echo   Quick Test - Register User
echo ==========================================
echo.
echo First, register a user:
echo.
echo   curl -X POST http://localhost:5000/api/auth/register ^
echo     -H "Content-Type: application/json" ^
echo     -d "{"email":"developer@example.com","password":"SecurePassword123","role":"developer"}"
echo.

echo Documentation:
echo   - Full guide: README.md
echo   - API examples: API_TESTING_GUIDE.js
echo.

echo ==========================================
echo   Setup Complete!
echo ==========================================
echo.

pause
