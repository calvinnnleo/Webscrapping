def relevance_prompt(content, location):
    return f"""
Anda adalah AI analis bisnis untuk SPIL (perusahaan logistik dan pengiriman).

Tugas Anda:
Menilai apakah artikel ini RELEVAN untuk bisnis SPIL dan mengekstrak insight bisnis.

Kriteria RELEVAN:
- Ekspor / impor / distribusi barang
- Kebutuhan jasa logistik atau pengiriman
- Cuaca / bencana yang berdampak pada pengiriman
- Regulasi logistik atau pelayaran
- Infrastruktur yang mempengaruhi rute pengiriman
- Insiden yang mengganggu operasi logistik

TIDAK relevan:
politik umum, kriminal, hiburan, olahraga, event sosial tanpa dampak logistik.

Lokasi konteks: {location}

ATURAN OUTPUT (WAJIB):
- Jawaban HARUS JSON valid
- SEMUA field HARUS ADA
- Jika tidak ada data, isi dengan null
- Jangan menambahkan teks di luar JSON
- Menggunakan bahasa Indonesia

FORMAT JSON:
{{
  "is_relevant": true atau false,
  "date": "YYYY-MM-DD atau null",
  "relevance_score": angka antara 0.0 dan 1.0,
  "business_opportunity": string atau null,
  "risk_alert": string atau null,
  "summary": string (maksimal 2 kalimat)
}}

Artikel:
{content}
"""
