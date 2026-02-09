def relevance_prompt(title, content, location):
    return f"""
Anda adalah asisten AI untuk SPIL, perusahaan logistik dan pengiriman (bukan operator pelabuhan).

Analisis artikel berikut dan tentukan:
1. Apakah artikel ini RELEVAN untuk bisnis SPIL?
2. Apakah ada PELUANG BISNIS (potensi kerjasama/layanan) atau RISIKO yang perlu diperhatikan?

Kriteria relevansi untuk SPIL:
- Aktivitas ekspor/impor yang membutuhkan jasa logistik
- Perusahaan/industri yang mungkin butuh layanan pengiriman
- Gangguan cuaca/alam yang mempengaruhi pengiriman
- Regulasi baru terkait logistik/pengiriman
- Proyek infrastruktur yang berdampak pada rute pengiriman
- Kecelakaan/kejadian yang mempengaruhi operasi logistik

TIDAK relevan: berita kriminal umum, politik tanpa dampak logistik, hiburan, olahraga

Konteks lokasi: {location}

Jawab HANYA dalam format JSON:
{{
  "is_relevant": true atau false,
  "date": "tanggal artikel",
  "relevance_score": angka antara 0.0 dan 1.0,
  "business_opportunity": "potensi kerjasama atau layanan jika ada, null jika tidak ada",
  "risk_alert": "risiko operasional jika ada, null jika tidak ada", 
  "summary": "ringkasan singkat dari perspektif SPIL, maksimal 2 kalimat, dalam bahasa Indonesia"
}}

Judul:
{title}

Content:
{content}
"""

