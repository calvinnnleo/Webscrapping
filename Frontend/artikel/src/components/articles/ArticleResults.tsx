import React from "react";
import { ArticleCard } from "./ArticleCard";
import type { Article } from "@/types/Article";

interface ArticleResultsProps {
  paginatedArticles: Article[];
  totalItems: number;
  searchQuery: string;
  selectedCabang: string;
  selectedCategories: string[];
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onResetFilter: () => void;
}

export function ArticleResults({
  paginatedArticles,
  totalItems,
  searchQuery,
  selectedCabang,
  selectedCategories,
  currentPage,
  totalPages,
  onPageChange,
  onResetFilter,
}: ArticleResultsProps) {
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const showPages = 5;

    if (totalPages <= showPages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);

      if (currentPage > 3) {
        pages.push("...");
      }

      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (currentPage < totalPages - 2) {
        pages.push("...");
      }

      pages.push(totalPages);
    }

    return pages;
  };

  return (
    <div className="bg-white px-6 md:px-10 py-6 md:py-8">
      {/* INFO HASIL FILTER */}
      <div className="mb-6">
<<<<<<< HEAD
        <p className="text-sm md:text-lg font-semibold text-black tracking-tight " style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
=======
        <p className="text-sm md:text-lg font-semibold text-gray-700">
>>>>>>> origin/calvin
          Menampilkan {paginatedArticles.length} dari {totalItems} artikel
          {searchQuery && ` | Pencarian: "${searchQuery}"`}
          {selectedCabang !== "Semua Cabang" && ` | Cabang: ${selectedCabang}`}
          {selectedCategories.length > 0 &&
<<<<<<< HEAD
            ` | Kategori: ${ selectedCategories.join(", ")}`}
=======
            ` | Kategori: ${selectedCategories.join(", ")}`}
>>>>>>> origin/calvin
        </p>
      </div>

      {/* GRID ARTIKEL */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 mb-8">
        {paginatedArticles.length > 0 ? (
          paginatedArticles.map((article) => (
            <div key={article.id}>
              <ArticleCard article={article} />
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-16 md:py-20">
            <p className="text-lg md:text-xl font-semibold text-gray-500 mb-2">
              Tidak ada artikel yang sesuai dengan pencarian dan filter
            </p>
            <button
              onClick={onResetFilter}
              className="mt-4 px-4 py-2 border-2 border-gray-300 rounded-lg hover:bg-gray-100 transition-all font-medium text-sm md:text-base"
            >
              Reset Semua Filter
            </button>
          </div>
        )}
      </div>

      {/* RESPONSIVE PAGINATION */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t-2 border-gray-200">
          {/* Page Info */}
          <div className="text-sm text-gray-600 font-medium">
            Halaman {currentPage} dari {totalPages} ({totalItems} total artikel)
          </div>

          {/* Pagination Controls */}
          <div className="flex items-center gap-2">
            {/* Previous Button */}
            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 md:px-4 py-2 border-2 border-gray-300 rounded-lg text-xs md:text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition-all"
              aria-label="Previous page"
            >
              <span className="hidden sm:inline">Prev</span>
              <span className="sm:hidden">‹</span>
            </button>

            {/* Page Numbers */}
            <div className="flex items-center gap-1 md:gap-2">
              {getPageNumbers().map((page, index) => (
                <React.Fragment key={index}>
                  {page === "..." ? (
                    <span className="px-2 md:px-3 py-2 text-gray-400 text-xs md:text-sm">
                      ...
                    </span>
                  ) : (
                    <button
                      onClick={() => onPageChange(page as number)}
                      className={`px-3 md:px-4 py-2 border-2 rounded-lg text-xs md:text-sm font-medium transition-all ${
                        page === currentPage
                          ? "bg-[#3A9542] text-white border-[#3A9542]"
                          : "border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {page}
                    </button>
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Next Button */}
            <button
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-3 md:px-4 py-2 border-2 border-gray-300 rounded-lg text-xs md:text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition-all"
              aria-label="Next page"
            >
              <span className="hidden sm:inline">Next</span>
              <span className="sm:hidden">›</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
