# 🚀 Panduan Setup Lengkap (Dari Nol Sampai Jalan)

Panduan ini dibuat khusus agar siapa saja (tim atau developer lain) bisa melakukan clone repository ini dan menjalankannya di komputer lokal (Windows/Mac/Linux) dari awal hingga tampil di browser, termasuk integrasi scraping manual dan _LLM token management_.

---

## 📋 1. Persiapan Awal (Prerequisites)
Pastikan komputer Anda sudah terinstal software berikut:
1. **Git** (Untuk clone repository)
2. **Python 3.10+** (Untuk Backend FastAPI & Scraper)
3. **Node.js v18+ & npm** (Untuk Frontend React/Vite)
4. **Docker Desktop** (Sangat Wajib! Digunakan untuk menjalankan Database PostgreSQL)

---

## 📥 2. Clone Repository
Buka terminal/Command Prompt, lalu jalankan perintah berikut:

```bash
# Clone repository
git clone https://github.com/kruzzzzz/scraper_spil.git
cd scraper_spil

# Pindah ke branch calvin (Branch utama pengembangan saat ini)
git checkout calvin
```

---

## 🐳 3. Menjalankan Database (Docker)
Kita menggunakan Docker untuk menyalakan database PostgreSQL beserta skema tabel awal.
Pastikan aplikasi **Docker Desktop sudah terbuka dan berstatus "Engine Running" (hijau)**.

```bash
# Jalankan database di background
docker-compose up db -d
```
_Tunggu beberapa detik hingga container `spil_postgres` berstatus sehat (Running/Healthy)._

---

## ⚙️ 4. Setup Backend & Konfigurasi API (.env)

Buka terminal baru, masuk ke folder `backend`.

```bash
cd backend

# Buat virtual environment python
python -m venv .venv

# Aktifkan virtual env (Pilih salah satu sesuai OS Anda)
# Untuk Windows:
.venv\Scripts\activate
# Untuk Mac/Linux:
source .venv/bin/activate

# Install semua dependency backend
pip install -r requirements.txt
```

### Konfigurasi `.env`
Di dalam folder `backend`, terdapat file bernama `.env.example`. 
1. Copy file tersebut dan ubah namanya menjadi **`.env`**.
2. Buka file `.env` di text editor (VSCode), edit bagian `GROQ_API_KEY`:

```env
# URL Database Lokal (otomatis tersambung ke Docker)
DATABASE_URL=postgresql://postgres:12345@localhost:5432/webscrap

# Masukkan API Key Groq Anda di sini (Daftar di console.groq.com)
GROQ_API_KEY=gsk_api_key_anda_disini

# Kuota LLM (Otomatis Reset)
LLM_TOKEN_LIMIT=8000
LLM_CYCLE_DAYS=2
```

### Jalankan Server Backend
```bash
# Pastikan Anda masih di dalam folder backend dan .venv sudah aktif
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
_Biarkan terminal ini terbuka!_

---

## 🎨 5. Setup Frontend (React)

Buka terminal baru lagi, masuk ke folder `Frontend/artikel`.

```bash
cd Frontend/artikel

# Install semua package frontend
npm install

# Jalankan server frontend
npm run dev
```

Sekarang Anda bisa membuka browser dan mengakses:
👉 **[http://localhost:5173/](http://localhost:5173/)**

---

## 🕷️ 6. Menjalankan Scrapper Manual (Opsional, untuk mengisi data)

Saat pertama kali dijalankan, Dashboard Analytics Anda akan kosong karena belum ada artikel yang di-scrape. 
Untuk menjalankan scraper secara manual:

Buka terminal baru, aktifkan kembali virtual environment python (seperti langkah 4), lalu kembali ke _root_ project `scraper_spil`:

```bash
# (Hanya jika belum aktif)
backend\.venv\Scripts\activate

# Jalankan scraper secara manual (Single Run)
python -m scraper.run
```

**Apa yang terjadi saat scraper berjalan?**
1. Sistem akan mengambil berita terbaru dari cabang-cabang (Balikpapan, Makassar, Medan).
2. Artikel akan disimpan ke Database Docker.
3. Model Groq akan meringkas artikel secara bertahap (memantau kuota 8.000 token).
4. **Buka http://localhost:5173/analytics** ➔ Anda akan melihat angka "Total Artikel" bertambah secara *Live*, lengkap dengan sisa kuota Token Groq Anda!

---

## 🛑 7. Cara Mematikan Sistem
Jika sudah selesai, Anda bisa mematikan semuanya:
1. Tekan `Ctrl + C` di terminal Frontend.
2. Tekan `Ctrl + C` di terminal Backend.
3. Matikan database Docker menggunakan perintah (di root folder):
```bash
docker-compose down
```
