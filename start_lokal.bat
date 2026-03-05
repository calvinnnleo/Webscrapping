@echo off
echo ==============================================
echo Menjalankan Backend dan Frontend secara Lokal
echo ==============================================

echo Membuka terminal untuk Backend (FastAPI)...
start "Backend - FastAPI" cmd /k "cd backend && ..\..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

echo Membuka terminal untuk Frontend (React)...
start "Frontend - React" cmd /k "cd Frontend\artikel && npm run dev"

echo Selesai! Dua jendela terminal baru akan terbuka.
