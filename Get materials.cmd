@echo off
rem Puts the pictures, PDFs and map pages back into the project on this computer.
rem First download spirit-materials.zip from your drive into the Downloads folder.
cd /d "%~dp0"
node scripts\materials.mjs unpack
pause
