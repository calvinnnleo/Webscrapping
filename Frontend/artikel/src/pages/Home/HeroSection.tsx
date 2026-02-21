<<<<<<< HEAD
import type { Article } from "@/types/Article";
=======
import { Article } from "@/types/Article";
>>>>>>> origin/calvin
import { TopArticleCard } from "@/components/articles/TopArticleCard";

interface HeroSectionProps {
  topArticles: Article[];
  onScrollClick: () => void;
}

const HeroSection = ({ topArticles, onScrollClick }: HeroSectionProps) => (
  <section className="hero-section relative overflow-hidden py-20 lg:py-24">
    <div className="text-center mb-14 relative z-10">
      <div className="inline-flex items-center gap-2 bg-[#3A9542] text-white text-xs font-bold tracking-widest uppercase px-4 py-1 rounded mb-5">
        <span>Berita Relevan</span>
      </div>

      <h1 className="font-playfair text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-black leading-none tracking-tighter text-[#1a1f1a] relative">
        TOP 5
      </h1>

      <p className="text-lg text-[#6b7c6b] max-w-md mx-auto mt-4 leading-relaxed font-normal">
        Artikel terpilih dan paling banyak dibaca minggu ini
      </p>

<<<<<<< HEAD

=======
>>>>>>> origin/calvin
      <button
        onClick={onScrollClick}
        className="inline-flex items-center gap-2.5 border-2 border-[#3A9542] text-[#3A9542] font-bold text-xs tracking-widest uppercase px-6 py-2.5 bg-transparent cursor-pointer transition-all duration-300 hover:bg-[#3A9542] hover:text-white hover:shadow-lg hover:-translate-y-0.5 mt-9"
      >
        Lihat Semua Artikel
        <span>↓</span>
      </button>
    </div>

    <div className="marquee-container relative w-full">
      <div className="marquee-fade-left absolute top-0 bottom-0 left-0 w-24 sm:w-36 z-10 pointer-events-none" />
      <div className="marquee-fade-right absolute top-0 bottom-0 right-0 w-24 sm:w-36 z-10 pointer-events-none" />

      <div className="flex w-max animate-marquee gap-6 px-4">
        {topArticles.map((article, index) => (
          <div key={`original-${article.id}`} className="w-[380px] flex-shrink-0">
            <TopArticleCard number={index + 1} article={article} />
          </div>
        ))}
        {topArticles.map((article, index) => (
          <div key={`duplicate-${article.id}`} className="w-[380px] flex-shrink-0">
            <TopArticleCard number={index + 1} article={article} />
          </div>
        ))}
      </div>
    </div>
  </section>
);

export { HeroSection };
