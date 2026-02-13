import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { mockArticles } from "@/constants/mockArticles";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";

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
  const [isScrolled, setIsScrolled] = useState(false);

  const article = mockArticles.find((a) => a.slug === slug);

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  // Track scroll position
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!article) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-bold mb-4">Artikel tidak ditemukan</h1>
        <button
          onClick={() => navigate("/")}
          className="px-6 py-3 bg-black text-white font-semibold hover:bg-gray-800 transition-all"
        >
          ← Kembali
        </button>
      </div>
    );
  }

  const handleBackToArticles = () => {
    navigate("/", { state: { scrollToSection: "articles" } });
  };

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
    <div className="min-h-screen bg-white">
      {/* Sticky Navigation - Border muncul saat scroll */}
      <nav className={`sticky top-0 z-50 bg-white transition-all duration-300 ${
        isScrolled ? "border-b-2 border-black shadow-md" : ""
      }`}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-6">
          <button
            onClick={handleBackToArticles}
            className="flex items-center gap-2 px-6 py-2.5 bg-black text-white font-bold hover:bg-gray-800 transition-all duration-200 text-sm uppercase tracking-wider"
          >
            ← BACK
          </button>
          <div className="text-sm text-gray-600 flex items-center gap-2 font-medium">
            <a href="/" className="hover:text-black transition">Home</a>
            <span className="text-gray-400">/</span>
            <span className="text-black">Artikel</span>
          </div>
        </div>
      </nav>

      {/* Article Container */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        
        {/* Meta Bar */}
        <div className="flex flex-wrap items-center gap-4 pb-6 border-b-4 border-black mb-10">
          <div className="flex flex-wrap gap-3">
            {article.category.map((cat, index) => (
              <span 
                key={index}
                className="inline-block px-4 py-1.5 bg-black text-white text-xs font-bold uppercase tracking-widest"
              >
                {cat}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-6 text-gray-600 text-sm font-medium ml-auto">
            <span className="flex items-center gap-2">
              <span className="text-base">📅</span>
              {new Date(article.publishedAt).toLocaleDateString("id-ID")}
            </span>
            <span className="flex items-center gap-2">
              <span className="text-base">⏱️</span>
              8 min Read
            </span>
            <span className="flex items-center gap-2">
              <span className="text-base">👁️</span>
              2.4K views
            </span>
          </div>
        </div>

        {/* Article Title */}
        <h1 className="text-5xl md:text-6xl font-black mb-6 leading-[1.1] tracking-tight text-black">
          {article.title}
        </h1>

        {/* Article Subtitle */}
        <p className="text-xl md:text-2xl text-gray-600 mb-12 leading-relaxed font-medium">
          {article.summary}
        </p>

        {/* Info Grid */}
        <div className="bg-gray-50 border-2 border-black p-8 md:p-10 mb-12 grid md:grid-cols-3 gap-8">
          <div className="border-l-4 border-black pl-6">
            <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Cabang</p>
            <p className="text-xl font-bold text-black">{article.cabang}</p>
          </div>
          <div className="border-l-4 border-black pl-6">
            <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Sumber</p>
            <p className="text-xl font-bold text-black">Prokal - {article.cabang}</p>
          </div>
          <div className="border-l-4 border-black pl-6">
            <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Tanggal Publish</p>
            <p className="text-xl font-bold text-black">
              {new Date(article.publishedAt).toLocaleDateString("id-ID", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
        </div>

        {/* AI Summary Box */}
        <div className="bg-black text-white p-10 mb-12 border-l-8 border-gray-400 relative">
          <div className="flex items-center gap-4 mb-6">
            <span className="text-4xl">🤖</span>
            <h2 className="text-3xl font-black uppercase tracking-tight">Ringkasan AI</h2>
          </div>
          <p className="text-lg leading-relaxed mb-6 text-gray-200">
            {article.summary}
          </p>
          <div className="flex justify-between text-sm border-t border-gray-700 pt-6 text-gray-400 font-medium">
            <span>Model: gemini-pro</span>
            <span>Diringkas: {new Date().toLocaleDateString("id-ID")}</span>
          </div>
        </div>

        {/* Article Content */}
        <div className="bg-white border-2 border-black p-10 md:p-12 mb-16 prose prose-lg max-w-none">
          {fullContent.map((block, index) => {
            if (block.type === "paragraph") {
              return (
                <p key={index} className="text-lg leading-relaxed text-gray-800 mb-8 font-normal">
                  {block.content}
                </p>
              );
            }

            if (block.type === "section") {
              return (
                <div key={index} className="mt-16 pt-10 border-t-4 border-black">
                  <h2 className="text-4xl font-black mb-8 text-black uppercase tracking-tight relative pl-8">
                    <span className="absolute left-0 top-0 w-2 h-12 bg-black"></span>
                    {block.title}
                  </h2>

                  {block.paragraphs &&
                    block.paragraphs.map((p, i) => (
                      <p key={i} className="text-lg leading-relaxed text-gray-800 mb-6 font-normal">
                        {p}
                      </p>
                    ))}

                  {block.content &&
                    block.content.map((sub, i) => (
                      <div key={i} className="mb-8 pl-8 border-l-4 border-gray-300">
                        <h3 className="text-2xl font-bold mb-4 text-black uppercase tracking-tight">
                          {sub.subtitle}
                        </h3>
                        <ul className="space-y-3 mb-8">
                          {sub.items.map((item, j) => (
                            <li key={j} className="text-gray-800 flex items-start gap-4 text-base">
                              <span className="text-black font-black mt-1 text-xl">■</span>
                              <span className="leading-relaxed">{item}</span>
                            </li>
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

        {/* Related Section Header */}
        <div className="text-center mb-12 mt-20">
          <h2 className="text-4xl font-black mb-3 text-black uppercase tracking-tight">Informasi Terkait</h2>
          <div className="w-24 h-1 bg-black mx-auto mb-4"></div>
          <p className="text-xl text-gray-600 font-medium">
            Cuaca terkini dan artikel lainnya dari {article.cabang}
          </p>
        </div>

        {/* Weather Section - Monochrome */}
        <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white p-10 border-2 border-gray-700 mb-16 shadow-2xl">
          <h3 className="text-2xl font-black mb-8 flex items-center gap-4 uppercase tracking-tight">
            <span className="text-4xl">🌤️</span>
            <span>Prakiraan Cuaca - {article.cabang}</span>
          </h3>
          <div className="bg-white/10 backdrop-blur-sm border-2 border-white/20 p-8 grid md:grid-cols-3 gap-8 items-center">
            <div className="text-7xl text-center">⛅</div>
            <div className="md:col-span-1">
              <div className="text-6xl font-black">31°C</div>
              <div className="text-2xl mt-2 font-bold">Cerah Berawan</div>
              <div className="text-sm text-gray-400 mt-3 font-medium uppercase tracking-wider">{article.cabang}</div>
            </div>
            <div>
              <div className="bg-white/15 border border-white/30 p-6 flex items-center gap-4">
                <span className="text-5xl">💧</span>
                <div>
                  <div className="text-sm text-gray-300 font-bold uppercase tracking-wider">Kelembaban</div>
                  <div className="text-3xl font-black">75%</div>
                </div>
              </div>
              <div className="text-xs text-gray-400 mt-3 text-center font-medium uppercase tracking-wider">
                📊 Data dari BMKG
              </div>
            </div>
          </div>
        </div>

        {/* Related Articles */}
        <div className="mb-16">
          <h3 className="text-3xl font-black mb-8 flex items-center gap-3 text-black uppercase tracking-tight">
            <span>Artikel Terkait dari {article.cabang}</span>
          </h3>

          {relatedArticles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {relatedArticles.map((relatedArticle) => (
                <ArticleCard
                  key={relatedArticle.id}
                  article={relatedArticle}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border-4 border-dashed border-gray-300 bg-gray-50">
              <p className="text-gray-600 text-xl font-bold uppercase tracking-wide">
                Belum ada artikel lain dari {article.cabang}
              </p>
            </div>
          )}
        </div>

        {/* Bottom Back Button */}
        <div className="text-center mt-20 pt-12 border-t-4 border-black">
          <button
            onClick={handleBackToArticles}
            className="inline-flex items-center gap-4 px-10 py-4 bg-black text-white font-black hover:bg-gray-800 transition-all duration-200 shadow-lg text-lg uppercase tracking-widest"
          >
            ← BACK TO ARTICLES
          </button>
        </div>
      </div>

      {/* Scroll to Top Button */}
      <ScrollToTopButton />
    </div>
  );
}
