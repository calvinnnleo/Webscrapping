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
  loading?: boolean;
  usingMock?: boolean;
  itemsPerPage?: number;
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
  loading = false,
  usingMock = false,
  itemsPerPage = 6,
  onPageChange,
  onResetFilter,
}: ArticleResultsProps) {
  // Build ellipsis-aware page list
  const getPageNumbers = (): (number | "...")[] => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages: (number | "...")[] = [1];
    if (currentPage > 3) pages.push("...");

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) pages.push(i);

    if (currentPage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
    return pages;
  };

  // ── Loading skeleton ────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-10">
        {Array.from({ length: itemsPerPage }).map((_, i) => (
          <div key={i} className="h-64 border rounded-2xl bg-white animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div>
      {/* Result info bar */}
      <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
        <p className="text-sm md:text-lg font-semibold text-gray-700">
          Menampilkan {paginatedArticles.length} dari {totalItems} artikel
          {searchQuery && ` | Pencarian: "${searchQuery}"`}
          {selectedCabang !== "Semua Cabang" && ` | Cabang: ${selectedCabang}`}
          {selectedCategories.length > 0 &&
            ` | Kategori: ${selectedCategories.join(", ")}`}
        </p>
        {usingMock && (
          <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
            Data contoh
          </span>
        )}
      </div>

      {/* Article grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 mb-8">
        {paginatedArticles.length > 0 ? (
          paginatedArticles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))
        ) : (
          <div className="col-span-full text-center py-16 md:py-20">
            <p className="text-lg md:text-xl font-semibold text-gray-500 mb-2">
              Tidak ada artikel yang sesuai dengan pencarian dan filter
            </p>
            <button
              onClick={onResetFilter}
              className="mt-4 px-6 py-3 bg-black text-white font-semibold rounded-lg hover:bg-gray-800 transition-all"
            >
              Reset Semua Filter
            </button>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t-2 border-gray-200">
          <div className="text-sm text-gray-600 font-medium">
            Halaman {currentPage} dari {totalPages} ({totalItems} total artikel)
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 md:px-4 py-2 border-2 border-gray-300 rounded-lg text-xs md:text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition-all"
              aria-label="Previous page"
            >
              <span className="hidden sm:inline">Prev</span>
              <span className="sm:hidden">‹</span>
            </button>

            <div className="flex items-center gap-1 md:gap-2">
              {getPageNumbers().map((page, index) => (
                <React.Fragment key={index}>
                  {page === "..." ? (
                    <span className="px-2 md:px-3 py-2 text-gray-400 text-xs md:text-sm">
                      ...
                    </span>
                  ) : (
                    <button
                      onClick={() => onPageChange(page)}
                      className={`px-3 md:px-4 py-2 border-2 rounded-lg text-xs md:text-sm font-medium transition-all ${page === currentPage
                          ? "bg-black text-white border-black"
                          : "border-gray-300 hover:bg-gray-100"
                        }`}
                    >
                      {page}
                    </button>
                  )}
                </React.Fragment>
              ))}
            </div>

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
