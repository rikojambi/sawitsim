@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title PALM ESTATE Simulator - Indonesia Edition

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js belum terpasang. Pasang Node.js LTS dari https://nodejs.org/
  echo lalu jalankan file ini lagi.
  echo.
  pause
  exit /b 1
)

echo ============================================================
echo  PALM ESTATE Simulator - Indonesia Edition
echo  Menyiapkan aplikasi offline di http://localhost:4173
echo ============================================================
echo.

if not exist "node_modules" (
  echo [1/3] Menginstal dependensi...
  call npm install
  if errorlevel 1 (
    echo Instalasi gagal. Periksa koneksi internet saat instalasi pertama.
    pause
    exit /b 1
  )
) else (
  echo [1/3] Dependensi sudah ada.
)

if not exist "dist\index.html" (
  echo [2/3] Membangun aplikasi...
  call npm run build
  if errorlevel 1 (
    echo Build gagal. Lihat pesan kesalahan di atas.
    pause
    exit /b 1
  )
) else (
  echo [2/3] Build sudah ada.
)

echo [3/3] Menjalankan server lokal...
start "" http://localhost:4173/
call npm run preview -- --port 4173 --strictPort

echo.
echo Server dihentikan. Tekan tombol apa pun untuk keluar.
pause >nul
