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

export function SearchSection({ searchQuery, onSearchChange }: SearchSectionProps) {
  return (
    <div 
      className="bg-white px-6 md:px-10 py-5 md:py-7 border-b-2 border-gray-200" 
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <div className="relative">
        {/* Search Icon */}
        <div className="absolute left-4 md:left-5 top-1/2 -translate-y-1/2 text-gray-400">
          <SearchIcon />
        </div>
        
        {/* CSS injeksi paksa untuk placeholder karena menghindari global config */}
        <style>{`
          .search-input-jakarta::placeholder {
            font-family: 'Plus Jakarta Sans', sans-serif;
          }
        `}</style>

        <input
          type="text"
          placeholder="Cari artikel berdasarkan judul, kategori, atau cabang..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          className="search-input-jakarta w-full pl-12 md:pl-14 pr-4 md:pr-6 py-3 md:py-4 bg-gray-50 border-2 border-gray-200 rounded-xl text-sm md:text-base focus:outline-none focus:bg-white focus:border-black transition-all"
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
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}