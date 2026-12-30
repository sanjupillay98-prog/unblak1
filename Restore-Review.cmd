@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="" (
 echo Drag a trusted Business Manager .sqlite snapshot onto this file.
 pause
 exit /b 1
)
node Restore-Review.mjs "%~f1"
pause
