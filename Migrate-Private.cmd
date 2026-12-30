@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="" (
 echo Drag the previous Museum 13 SQLite file onto this script in a new upgrade folder before first start.
 pause
 exit /b 1
)
node Migrate-Private.mjs "%~f1"
if errorlevel 1 echo Nothing was replaced. Keep the original files. Read MIGRATION.md before retrying.
pause
