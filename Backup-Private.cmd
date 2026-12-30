@echo off
setlocal
cd /d "%~dp0Run"
set "UNBLAK_DB_PATH=%CD%\data\atelier-demo.sqlite"
for /f %%i in ('node -p "new Date().toISOString().replace(/[:.]/g,'-')"') do set "STAMP=%%i"
if not defined STAMP (
 echo Could not create backup timestamp. Check the Node.js installation.
 pause
 exit /b 1
)
node ..\Source\server\backup-db.mjs "%~dp0Backups\unblak-%STAMP%.sqlite"
if errorlevel 1 (
 echo Backup failed. Keep your original database.
 pause
 exit /b 1
)
echo Keep a protected copy of your backup separately. It may contain personal details.
pause
