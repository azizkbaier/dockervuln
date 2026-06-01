@echo off
REM Install Trivy on Windows
REM This script downloads and installs Trivy to a location in PATH

setlocal enabledelayedexpansion

echo.
echo ============================================
echo   Trivy Installation for Windows
echo ============================================
echo.

REM Check if Trivy already exists
where trivy >nul 2>nul
if !errorlevel! equ 0 (
    echo Trivy is already installed!
    trivy version
    exit /b 0
)

REM Create installation directory
set INSTALL_DIR=%USERPROFILE%\AppData\Local\Trivy
if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"

echo Installing to: %INSTALL_DIR%
echo.

REM Download Trivy
echo Downloading Trivy...
set URL=https://github.com/aquasecurity/trivy/releases/download/v0.48.3/trivy_0.48.3_windows-64bit.zip
set ZIP_FILE=%TEMP%\trivy.zip

powershell -Command "& {[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri '%URL%' -OutFile '%ZIP_FILE%'}"

if not exist "%ZIP_FILE%" (
    echo.
    echo ERROR: Failed to download Trivy
    echo Please download manually from:
    echo %URL%
    exit /b 1
)

echo Download complete.
echo.

REM Extract ZIP
echo Extracting...
powershell -Command "Expand-Archive -Path '%ZIP_FILE%' -DestinationPath '%INSTALL_DIR%' -Force"

REM Verify extraction
if not exist "%INSTALL_DIR%\trivy.exe" (
    echo ERROR: Extraction failed
    exit /b 1
)

REM Add to PATH
echo.
echo Adding to PATH...
setx PATH "%INSTALL_DIR%;!PATH!"

echo.
echo ============================================
echo   Installation Complete!
echo ============================================
echo.
echo Trivy installed to: %INSTALL_DIR%
echo.
echo IMPORTANT: Restart PowerShell or CMD for changes to take effect.
echo.
echo Then verify with:
echo   trivy version
echo.
pause
