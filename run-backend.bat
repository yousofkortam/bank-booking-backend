@echo off
rem ==========================================================================
rem  Bank Booking Backend - one-click launcher for Windows
rem
rem  Just double-click this file. It will:
rem    1. Install Node.js if it is missing
rem    2. Download the latest backend from GitHub (or use the folder it is in)
rem    3. Install the packages
rem    4. Allow phones on the same Wi-Fi to connect, then start the server
rem ==========================================================================
setlocal EnableExtensions
chcp 65001 >nul
title Bank Backend - KEEP THIS WINDOW OPEN

rem ------------------------- SETTINGS -------------------------
set "GITHUB_REPO=yousofkortam/bank-booking-backend"
set "BRANCH=main"
set "PORT=3000"
rem ------------------------------------------------------------

set "APP_DIR=%USERPROFILE%\bank-booking-backend"

echo.
echo  ==============================================
echo     Bank Booking Backend - Windows launcher
echo  ==============================================
echo.

rem ======================= 1. Node.js =======================
if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>&1
if %errorlevel%==0 goto node_ok

echo  [1/4] Node.js is not installed. Installing it now...
echo        Click YES if Windows asks for permission.
winget --version >nul 2>&1
if not %errorlevel%==0 goto node_manual
winget install -e --id OpenJS.NodeJS.LTS --silent --accept-source-agreements --accept-package-agreements
set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>&1
if not %errorlevel%==0 goto node_manual

:node_ok
for /f "tokens=1 delims=v." %%m in ('node -v') do set "NODE_MAJOR=%%m"
if %NODE_MAJOR% LSS 18 goto node_old
for /f %%v in ('node -v') do echo  [1/4] Node.js %%v is ready.

rem ======================= 2. Get the code =======================
rem If this file is inside the project folder, use that folder directly.
if exist "%~dp0package.json" set "APP_DIR=%~dp0"
if exist "%~dp0package.json" goto code_ok

echo  [2/4] Downloading the latest backend from GitHub...
set "ZIP_FILE=%TEMP%\bank-backend.zip"
set "EXTRACT_DIR=%TEMP%\bank-backend-extract"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; [Net.ServicePointManager]::SecurityProtocol='Tls12'; Invoke-WebRequest -UseBasicParsing 'https://github.com/%GITHUB_REPO%/archive/refs/heads/%BRANCH%.zip' -OutFile '%ZIP_FILE%'; if (Test-Path '%EXTRACT_DIR%') { Remove-Item -Recurse -Force '%EXTRACT_DIR%' }; Expand-Archive -Force '%ZIP_FILE%' '%EXTRACT_DIR%'"
if not %errorlevel%==0 goto download_failed

rem The ZIP contains one folder, e.g. bank-booking-backend-main: copy its content to APP_DIR.
rem Existing bookings in the data folder are kept.
for /d %%d in ("%EXTRACT_DIR%\*") do set "SOURCE_DIR=%%d"
robocopy "%SOURCE_DIR%" "%APP_DIR%" /E /NFL /NDL /NJH /NJS /NP >nul
if %errorlevel% GEQ 8 goto download_failed
echo        Saved in %APP_DIR%

:code_ok
cd /d "%APP_DIR%"

rem ======================= 3. Packages =======================
echo  [3/4] Installing packages, the first time takes a minute...
call npm install --omit=dev --no-audit --no-fund --loglevel=error
if %errorlevel%==0 goto packages_ok
if exist "node_modules" goto packages_ok
goto npm_failed

:packages_ok

rem ======================= 4. Start =======================
netstat -ano | findstr /R /C:":%PORT% .*LISTENING" >nul
if %errorlevel%==0 goto port_busy

rem Open port in Windows Firewall so the phone can reach this PC (asked only once).
netsh advfirewall firewall show rule name="BankBackend%PORT%" >nul 2>&1
if %errorlevel%==0 goto firewall_ok
echo  [4/4] Allowing phones to connect. Click YES if Windows asks for permission.
powershell -NoProfile -Command "Start-Process netsh -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList 'advfirewall firewall add rule name=BankBackend%PORT% dir=in action=allow protocol=TCP localport=%PORT%'" >nul 2>&1
:firewall_ok

echo  [4/4] Starting the server...
node src\server.js

echo.
echo  The server has stopped.
pause
exit /b 0


rem ======================= Errors =======================
:node_manual
echo.
echo  [X] Could not install Node.js automatically.
echo      1. The Node.js website will open now. Download the LTS version and install it
echo         by clicking Next until Finish.
echo      2. Then double-click this file again.
start "" "https://nodejs.org/en/download"
pause
exit /b 1

:node_old
echo.
echo  [X] Your Node.js version is too old. Version 18 or newer is needed.
echo      Install the LTS version from the website that opens now, then run this file again.
start "" "https://nodejs.org/en/download"
pause
exit /b 1

:download_failed
if exist "%APP_DIR%\package.json" echo  [!] Could not download the update. Using the copy already on this PC.
if exist "%APP_DIR%\package.json" goto code_ok
echo.
echo  [X] Could not download the backend.
echo      - Check your internet connection.
echo      - Make sure https://github.com/%GITHUB_REPO% exists and is public.
pause
exit /b 1

:npm_failed
echo.
echo  [X] Installing packages failed. Check your internet connection and try again.
pause
exit /b 1

:port_busy
echo.
echo  [X] Port %PORT% is already in use.
echo      The backend is probably already running in another window. Close it and try again.
pause
exit /b 1
