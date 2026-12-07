@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Trash Shorting - localhost:8000
echo ============================================
echo   Trash Shorting  -  http://localhost:8000
echo   Tutup jendela ini untuk menghentikan server
echo ============================================
where py >nul 2>nul && (
  start "" cmd /c "timeout /t 2 >nul & start http://localhost:8000"
  py -m http.server 8000
  goto :eof
)
where python >nul 2>nul && (
  start "" cmd /c "timeout /t 2 >nul & start http://localhost:8000"
  python -m http.server 8000
  goto :eof
)
where npx >nul 2>nul && (
  start "" cmd /c "timeout /t 4 >nul & start http://localhost:8000"
  npx --yes http-server -p 8000
  goto :eof
)
echo.
echo Python / Node.js tidak ditemukan.
echo Tidak masalah: klik dua kali index.html untuk membuka game langsung di Chrome / Edge.
pause
