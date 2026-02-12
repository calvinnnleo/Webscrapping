import { useParams, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { mockArticles } from "@/constants/mockArticles";
import { WeatherWidget } from "@/components/WeatherWidget";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { ScrollToTopButton } from "@/components/ScrollToTopButton"; // Import komponen baru

type ContentBlock =
  | {
      type: "paragraph";
      content: string;
    }
  | {
      type: "section";
      title: string;
      paragraphs?: string[];
      content?: {
        subtitle: string;
        items: string[];
      }[];
    };

export function ArticleDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const article = mockArticles.find((a) => a.slug === slug);

  // Scroll to top saat component mount atau slug berubah
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]); // Tambahkan slug sebagai dependency

  if (!article) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-bold mb-4">Artikel tidak ditemukan</h1>
        <button
          onClick={() => navigate("/")}
          className="px-4 py-2 border rounded-lg hover:shadow-md transition-all"
        >
          ← Kembali
        </button>
      </div>
    );
  }

  // Handler untuk back ke section 2
  const handleBackToArticles = () => {
    navigate("/", { state: { scrollToSection: "articles" } });
  };

  // Ambil 3 artikel terkait dari cabang yang sama (exclude artikel saat ini)
  const relatedArticles = mockArticles
    .filter((a) => a.cabang === article.cabang && a.slug !== article.slug)
    .slice(0, 3);

  const fullContent: ContentBlock[] = [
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
          items: [
            "50 unit bus listrik",
            "20 titik SPKLU",
            "Jalur sepeda sepanjang 30 km",
          ],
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
          items: [
            "Pelatihan vokasi untuk tenaga kerja lokal",
            "Kolaborasi dengan universitas dan SMK",
          ],
        },
        {
          subtitle: "Logistik Material",
          items: [
            "Pembangunan pelabuhan khusus material konstruksi",
            "Optimalisasi jalur distribusi regional",
          ],
        },
        {
          subtitle: "Dampak Lingkungan",
          items: [
            "Standar green construction",
            "Penerapan zero waste policy",
          ],
        },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={handleBackToArticles}
          className="flex items-center gap-2 mb-8 px-4 py-2 border rounded-lg hover:shadow-md transition-all font-medium"
        >
          ← Kembali
        </button>

        {/* Info Box */}
        <div className="bg-white border rounded-xl p-6 mb-8 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <p className="text-sm font-semibold uppercase mb-1">Cabang</p>
              <p className="font-semibold text-lg">{article.cabang}</p>
            </div>

            <div>
              <p className="text-sm font-semibold uppercase mb-1">Sumber</p>
              <p className="font-semibold text-lg">Prokal - {article.cabang}</p>
            </div>

            <div>
              <p className="text-sm font-semibold uppercase mb-1">
                Tanggal Publish
              </p>
              <p className="font-semibold text-lg">
                {new Date(article.publishedAt).toLocaleDateString("id-ID", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <span className="px-4 py-2 border-2 text-sm font-bold rounded-lg uppercase">
              {article.category}
            </span>
            <span className="px-4 py-2 border-2 text-sm font-bold rounded-lg uppercase">
              {article.cabang}
            </span>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-4xl md:text-5xl font-bold mb-8 leading-tight">
          {article.title}
        </h1>

        {/* AI Summary */}
        <div className="bg-white border-2 rounded-xl p-6 mb-8 shadow-sm">
          <h2 className="text-xl font-bold mb-3">Ringkasan AI</h2>
          <p className="leading-relaxed text-lg mb-4">{article.summary}</p>
          <div className="flex justify-between text-sm border-t pt-3">
            <span>Model: gemini-pro</span>
            <span>Diringkas: {new Date().toLocaleDateString("id-ID")}</span>
          </div>
        </div>

        {/* Article Content */}
        <div className="bg-white border rounded-xl p-8 shadow-sm">
          <div className="prose prose-lg max-w-none">
            {fullContent.map((block, index) => {
              if (block.type === "paragraph") {
                return (
                  <p key={index} className="mb-4 leading-relaxed">
                    {block.content}
                  </p>
                );
              }

              if (block.type === "section") {
                return (
                  <div key={index} className="mt-10">
                    <h2 className="text-2xl font-bold mb-4 border-b pb-2">
                      {block.title}
                    </h2>

                    {block.paragraphs &&
                      block.paragraphs.map((p, i) => (
                        <p key={i} className="mb-4 leading-relaxed">
                          {p}
                        </p>
                      ))}

                    {block.content &&
                      block.content.map((sub, i) => (
                        <div key={i} className="mb-6">
                          <h3 className="text-lg font-semibold mb-2">
                            {sub.subtitle}
                          </h3>
                          <ul className="list-disc ml-6 space-y-2">
                            {sub.items.map((item, j) => (
                              <li key={j}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                  </div>
                );
              }

              return null;
            })}
          </div>
        </div>

        {/* SECTION BARU: CUACA + ARTIKEL TERKAIT */}
        <div className="mt-16 mb-12">
          {/* Header Section */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold mb-2">Informasi Terkait</h2>
            <p className="text-lg text-gray-600">
              Cuaca terkini dan artikel lainnya dari {article.cabang}
            </p>
          </div>

          {/* Weather Widget */}
          <div className="mb-8">
            <h3 className="text-xl font-bold mb-4">
              🌤️ Prakiraan Cuaca - {article.cabang}
            </h3>
            <WeatherWidget cityName={article.cabang} />
          </div>

          {/* Related Articles */}
          <div>
            <h3 className="text-xl font-bold mb-4">
              📰 Artikel Terkait dari {article.cabang}
            </h3>

            {relatedArticles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {relatedArticles.map((relatedArticle) => (
                  <ArticleCard
                    key={relatedArticle.id}
                    article={relatedArticle}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-10 border-2 border-dashed border-gray-300 rounded-lg bg-white">
                <p className="text-gray-500">
                  Belum ada artikel lain dari {article.cabang}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Back */}
        <div className="mt-12 text-center">
          <button
            onClick={handleBackToArticles}
            className="px-8 py-4 border-2 rounded-lg hover:shadow-lg transition-all font-semibold text-lg"
          >
            ← Kembali
          </button>
        </div>
      </div>

      {/* Scroll to Top Button - Floating */}
      <ScrollToTopButton />
    </div>
  );
}
