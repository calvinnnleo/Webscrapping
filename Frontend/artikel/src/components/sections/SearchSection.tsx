<<<<<<< HEAD
import React, { forwardRef } from "react";

=======
>>>>>>> origin/calvin
// Search Icon
const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

interface SearchSectionProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

<<<<<<< HEAD
// Menggunakan forwardRef agar ref dari Home.tsx bisa nyambung ke div komponen ini
export const SearchSection = forwardRef<HTMLDivElement, SearchSectionProps>(
  ({ searchQuery, onSearchChange }, ref) => {
    return (
      <div 
        ref={ref} // <--- Ref-nya nempel di sini
        className="bg-white px-6 md:px-10 py-5 md:py-7 border-b border-[#d4e8d4] scroll-mt-24" 
        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
      >
        <div className="relative group">
          {/* Search Icon (Bakal jadi hijau kalau inputnya lagi di-klik) */}
          <div className="absolute left-4 md:left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#3A9542] transition-colors duration-300">
            <SearchIcon />
          </div>
          
          {/* CSS injeksi paksa untuk placeholder karena menghindari global config */}
          <style>{`
            .search-input-jakarta::placeholder {
              font-family: 'Plus Jakarta Sans', sans-serif;
              color: #9ca3af;
            }
          `}</style>

          <input
            type="text"
            placeholder="Cari artikel berdasarkan judul, kategori, atau cabang..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            className="search-input-jakarta w-full pl-12 md:pl-14 pr-4 md:pr-6 py-3.5 bg-gray-50 border-2 border-gray-200 rounded-xl text-sm md:text-base focus:outline-none focus:bg-white focus:border-[#3A9542] focus:ring-4 focus:ring-[#3A9542]/10 transition-all duration-300"
          />
        </div>
        
        {/* State ketika ada teks yang dicari (dipercantik) */}
        {searchQuery && (
          <div className="mt-4 flex items-center justify-between bg-gray-50 px-4 py-2.5 rounded-lg border border-gray-200 transition-all">
            <p className="text-xs md:text-sm text-gray-600">
              Menampilkan hasil untuk: <span className="font-bold text-gray-900">"{searchQuery}"</span>
            </p>
            <button
              onClick={() => onSearchChange("")}
              className="text-xs font-bold text-red-500 hover:text-red-700 uppercase tracking-wider flex items-center gap-1 transition-colors"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Hapus
            </button>
          </div>
        )}
      </div>
    );
  }
);

// Nama display untuk memudahkan debugging di React DevTools
SearchSection.displayName = "SearchSection";
=======
export function SearchSection({ searchQuery, onSearchChange }: SearchSectionProps) {
  return (
    <div className="bg-white px-6 md:px-10 py-5 md:py-7 border-b-2 border-gray-200">
      <div className="relative">
        {/* Search Icon */}
        <div className="absolute left-4 md:left-5 top-1/2 -translate-y-1/2 text-gray-400">
          <SearchIcon />
        </div>
        <input
          type="text"
          placeholder="Cari artikel berdasarkan judul, kategori, atau cabang..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-12 md:pl-14 pr-4 md:pr-6 py-3 md:py-4 bg-gray-50 border-2 border-gray-200 rounded-xl text-sm md:text-base focus:outline-none focus:bg-white focus:border-black transition-all"
        />
      </div>
      
      {searchQuery && (
        <div className="mt-3 flex items-center gap-2">
          <p className="text-xs md:text-sm text-gray-600">
            Mencari: <span className="font-semibold">"{searchQuery}"</span>
          </p>
          <button
            onClick={() => onSearchChange("")}
            className="text-xs md:text-sm text-gray-700 hover:underline font-medium"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
>>>>>>> origin/calvin
