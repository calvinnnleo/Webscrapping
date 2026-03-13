@echo off
echo ==============================================
echo Menjalankan SPIL Intelligence via Docker
echo ==============================================

echo [1/3] Menutup container lama (jika ada)...
docker-compose down

echo.
echo [2/3] Membangun dan menjalankan layanan (Backend, Frontend, DB)...
docker-compose up -d --build

echo.
echo [3/3] Membuka web browser...
timeout /t 5 /nobreak
start http://localhost:3000

echo.
echo Selesai! Web aplikasi SPIL sudah berjalan di Docker.
echo Untuk mematikan, ketik 'docker-compose down' di terminal.
pause
