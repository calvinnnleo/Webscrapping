@echo off
setlocal enabledelayedexpansion

echo ============================================================
echo        SPIL INTELLIGENCE - HANDOVER PREPARATION
echo ============================================================
echo.
echo Script ini akan menyiapkan semua data agar teman Anda 
echo mendapatkan Dashboard yang SAMA PERSIS dengan milik Anda.
echo.

:: 1. Export Database
echo [1/3] Mengekspor Database (1300+ Artikel)...
set DB_CONTAINER=spil_postgres
set DB_NAME=webscrap
set OUTPUT_DB=database\99_final_data_dump.sql

docker exec %DB_CONTAINER% pg_dump -U postgres %DB_NAME% > %OUTPUT_DB%
if %ERRORLEVEL% EQU 0 (
    echo    - BERHASIL: Data artikel tersimpan di %OUTPUT_DB%
) else (
    echo    - ERROR: Database gagal diekspor. Pastikan Docker sedang menyala!
    pause
    exit /b
)

:: 2. Export Logs
echo [2/3] Mengumpulkan History Log...
docker logs spil_backend > HANDOVER_BACKEND_LOGS.txt 2>&1
docker logs spil_frontend > HANDOVER_FRONTEND_LOGS.txt 2>&1
echo    - BERHASIL: Log sistem disimpan di file .txt

:: 3. Check .env
echo [3/3] Memeriksa Konfigurasi (.env)...
if exist backend\.env (
    echo    - BERHASIL: File .env ditemukan. Jangan lupa ikut sertakan file ini!
) else (
    echo    - WARNING: File backend\.env tidak ditemukan. AI mungkin tidak jalan di laptop teman.
)

echo.
echo ============================================================
echo SELESAI! Langkah Terakhir:
echo 1. Zip seluruh folder 'scraper_spil' ini.
echo 2. Pastikan file '.env' dan folder 'database' Ikut masuk ke Zip.
echo 3. Kirim Zip tersebut ke teman Anda.
echo ============================================================
echo.
pause
