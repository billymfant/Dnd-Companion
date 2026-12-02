@echo off
rem Starts Spirit of the Realm on this computer and opens it in your browser.
rem Keep this window open while you play; close it to stop the app.
cd /d "%~dp0"
if not exist node_modules (
  echo Installing the app for the first time. This takes a minute...
  call npm.cmd install || goto :failed
)
call npm.cmd run dev -- --open
goto :eof
:failed
echo.
echo Could not install. Check that Node.js is installed, then try again.
pause
