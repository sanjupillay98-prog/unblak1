@echo off
setlocal
set "UNBLAK_COLLECTION=1"
set "UNBLAK_INVITE=1"
set "UNBLAK_DROP=1"
cd /d "%~dp0Run"
node -e "if(+process.versions.node.split('.')[0]<24) process.exit(1)"
if errorlevel 1 (
 echo Install Node.js 24 or later and open this file again.
 pause
 exit /b 1
)
set "UNBLAK_DB_PATH=%CD%\data\atelier-demo.sqlite"
set "UNBLAK_PRIVATE_DEMO=1"
set "PORT=3030"
set "LOCAL_ADMIN_PASSWORD="
echo UNBLAK   /   LAUNCH FINAL V2   /   PRIVATE PREVIEW
echo Test stock and fictional records only. No payments or deliveries.
echo Website http://127.0.0.1:3030/
echo Visitor code: Admin - Museum - Visitor access
echo Admin   http://127.0.0.1:3030/admin
echo Keep this window open. After setup use your personal password.
node -e "const s=require('node:net').createServer();s.on('error',()=>process.exit(1));s.listen(3030,'127.0.0.1',()=>s.close())"
if errorlevel 1 (
 echo Port 3030 is busy. Close the previous UNBLAK server before starting this copy.
 pause
 exit /b 1
)
start "" /b powershell.exe -NoProfile -Command "for($i=0;$i -lt 40;$i++){Start-Sleep -Milliseconds 500; try{if((Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:3030/api/catalogue).StatusCode -eq 200){Start-Process 'http://127.0.0.1:3030/';break}}catch{}}"
node launch.mjs
pause
