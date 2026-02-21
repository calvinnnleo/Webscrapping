type ContentBlock =
  | { type: "paragraph"; content: string }
  | {
      type: "section";
      title: string;
      paragraphs?: string[];
      content?: { subtitle: string; items: string[] }[];
    };

export const ARTICLE_CONTENT: ContentBlock[] = [
  {
    type: "paragraph",
    content:
      "Pemerintah mengumumkan dimulainya pembangunan IKN tahap 3 pada Maret 2026 dengan anggaran Rp 45 triliun. Fokus utama meliputi fasilitas pendidikan, kesehatan, dan ruang hijau. Tahap sebelumnya sudah 85% selesai.",
  },
  {
    type: "section",
    title: "Rincian Proyek Tahap 3",
    content: [
      {
        subtitle: "Fasilitas Kesehatan",
        items: [
          "RSUD dengan kapasitas 500 tempat tidur",
          "10 Puskesmas tersebar di berbagai kawasan",
          "Klinik kesehatan 24 jam di setiap cluster perumahan",
        ],
      },
      {
        subtitle: "Fasilitas Pendidikan",
        items: [
          "Sekolah internasional berstandar global",
          "Universitas negeri cabang IKN",
          "Pusat pelatihan vokasi untuk tenaga kerja lokal",
        ],
      },
      {
        subtitle: "Ruang Terbuka Hijau",
        items: [
          "Taman kota seluas 50 hektar",
          "Hutan kota sebagai paru-paru IKN",
          "Waterfront park di sepanjang sungai",
        ],
      },
      {
        subtitle: "Transportasi Berkelanjutan",
        items: ["50 unit bus listrik", "20 titik SPKLU", "Jalur sepeda sepanjang 30 km"],
      },
    ],
  },
  {
    type: "section",
    title: "Target Penyelesaian",
    paragraphs: [
      "Tahap 3 ditargetkan selesai pada akhir 2027.",
      "Tingkat kesiapan IKN akan mencapai 95% dan siap dihuni penuh pada awal 2028.",
    ],
  },
  {
    type: "section",
    title: "Dampak Ekonomi Regional",
    paragraphs: [
      "Pembangunan tahap 3 diperkirakan menyerap 50.000 tenaga kerja.",
      "Pertumbuhan ekonomi Kalimantan Timur diproyeksikan meningkat hingga 7.2% pada 2026–2027.",
    ],
  },
  {
    type: "section",
    title: "Tantangan dan Solusi",
    content: [
      {
        subtitle: "Ketersediaan Tenaga Kerja",
        items: ["Pelatihan vokasi untuk tenaga kerja lokal", "Kolaborasi dengan universitas dan SMK"],
      },
      {
        subtitle: "Logistik Material",
        items: ["Pembangunan pelabuhan khusus material konstruksi", "Optimalisasi jalur distribusi regional"],
      },
      {
        subtitle: "Dampak Lingkungan",
        items: ["Standar green construction", "Penerapan zero waste policy"],
      },
    ],
  },
];

export const WEATHER_STATS = [
  { icon: "💧", label: "Kelembaban", value: "75%" },
  { icon: "🌬️", label: "Angin", value: "12 km/h" },
  { icon: "👁️", label: "Visibilitas", value: "10 km" },
];

export const COLORS = {
  primary: "#3A9542",
  dark: "#2a7030",
  deeper: "#1a5020",
  light: "#e8f5e9",
  accent: "#5cb85c",
  cream: "#f9faf7",
  ink: "#1a1f1a",
  muted: "#6b7c6b",
  border: "#d4e8d4",
  text: "#2d3a2d",
};
