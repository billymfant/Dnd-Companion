@echo off
rem Packs the pictures, PDFs and map pages that are not on GitHub into one file to upload to your drive.
cd /d "%~dp0"
node scripts\materials.mjs pack
pause
