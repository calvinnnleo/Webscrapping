# Panduan Handover SPIL Intelligence 🚀

Halo! Folder ini berisi sistem Dashboard Berita Intelligent untuk SPIL. Semua sudah dikonfigurasi menggunakan **Docker** agar langsung jalan tanpa perlu instal Python/NodeJS di laptop Anda.

## Cara Menjalankan (Untuk Teman)

1. **Pastikan Docker Desktop sudah menyala** di laptop Anda.
2. Buka folder ini di Terminal / Command Prompt.
3. Jalankan file:
   ```bash
   .\start_docker_auto.bat
   ```
4. Tunggu beberapa menit (Docker akan mem-build sistem pertama kali).
5. Web Dashboard akan **Otomatis Terbuka** di browser: `http://localhost:3000`

---

## Apa saja yang ada di dalam?

*   **Frontend**: Tampilan dashboard (React + Vite).
*   **Backend**: Otak sistem (FastAPI + Scraper + AI).
*   **Database**: PostgreSQL (Berisi 1300+ berita hasil kerja sebelumnya).
*   **Log History**: Lihat file `HANDOVER_BACKEND_LOGS.txt` untuk melihat riwayat aktivitas sistem.

## Catatan Penting
*   **API KEY**: Pastikan file `backend/.env` sudah berisi API Key Gemini/Groq yang valid agar fitur AI Summary bisa berjalan.
*   **Data Awal**: Sistem diprogram untuk otomatis membaca file `database/99_final_data_dump.sql` saat pertama kali dijalankan, sehingga data Anda akan langsung sinkron dengan pemilik sebelumnya.

Selamat menggunakan!
