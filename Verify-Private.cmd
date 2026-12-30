@echo off
setlocal
cd /d "%~dp0"
set "UNBLAK_DB_PATH="
node Verify-Private.mjs
if errorlevel 1 (
 echo Verification failed. Keep the previous installation.
 pause
 exit /b 1
)
pause
