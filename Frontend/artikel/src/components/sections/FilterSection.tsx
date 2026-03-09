import { useState, useRef } from "react";
import { cabangList } from "@/constants/cabang";
import { categories } from "@/constants/categories";

// Search Icon
const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

// Icon X component
const XIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

interface FilterSectionProps {
  selectedCabang: string;
  selectedCategories: string[];
  selectedSummaryStatus: string;
  articlesPerPage: number;
  perPageOptions: number[];
  onCabangChange: (cabang: string) => void;
  onCategoryToggle: (category: string) => void;
  onCategoryReset: () => void;
  onSummaryStatusChange: (status: string) => void;
  onPerPageChange: (value: number) => void;
}

export function FilterSection({
  selectedCabang,
  selectedCategories,
  selectedSummaryStatus,
  articlesPerPage,
  perPageOptions,
  onCabangChange,
  onCategoryToggle,
  onCategoryReset,
  onSummaryStatusChange,
  onPerPageChange,
}: FilterSectionProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [cabangSearchQuery, setCabangSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredCabangList = cabangList.filter((cabang) =>
    cabang.toLowerCase().includes(cabangSearchQuery.toLowerCase())
  );

  const handleCabangChange = (cabang: string) => {
    onCabangChange(cabang);
    setIsDropdownOpen(false);
    setCabangSearchQuery("");
  };

  return (
    <div 
      className="bg-gray-50 px-6 md:px-10 py-6 md:py-8 border-b-2 border-gray-200 space-y-6"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      {/* FILTER CABANG - RADIO BUTTON dengan SEARCH & ICON X */}
      <div>
        <h3 className="font-bold text-lg mb-3 text-gray-900">Filter Cabang:</h3>

        <div className="relative" ref={dropdownRef}>
          <div
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className={`w-full px-4 py-3 border-2 rounded-lg bg-white cursor-pointer flex justify-between items-center transition-all ${
              isDropdownOpen
                ? "border-black rounded-b-none"
                : "border-gray-300 hover:border-gray-500"
            }`}
          >
            <span className="text-gray-700 font-medium">{selectedCabang}</span>
            <span
              className={`transform transition-transform text-gray-500 ${
                isDropdownOpen ? "rotate-180" : ""
              }`}
            >
              ▼
            </span>
          </div>

          {isDropdownOpen && (
            <div className="absolute z-50 w-full bg-white border-2 border-t-0 border-black rounded-b-lg shadow-xl max-h-96 overflow-y-auto">
              {/* Search Box dengan Icon X */}
              <div className="sticky top-0 bg-white p-3 border-b-2 border-gray-200 z-10">
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <SearchIcon />
                  </div>
                  <input
                    type="text"
                    placeholder="Cari cabang..."
                    value={cabangSearchQuery}
                    onChange={(e) => setCabangSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-10 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-black"
                    onClick={(e) => e.stopPropagation()}
                  />
                  {cabangSearchQuery && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setCabangSearchQuery("");
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black transition-colors"
                      aria-label="Clear search"
                    >
                      <XIcon />
                    </button>
                  )}
                </div>
              </div>

              {/* Semua Cabang Option */}
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  handleCabangChange("Semua Cabang");
                }}
                className="flex items-center gap-2 px-3 py-3 bg-gray-50 hover:bg-gray-100 cursor-pointer border-b border-gray-200 sticky top-[65px] z-10"
              >
                <input
                  type="radio"
                  name="cabang"
                  checked={selectedCabang === "Semua Cabang"}
                  onChange={() => handleCabangChange("Semua Cabang")}
                  className="w-4 h-4 cursor-pointer"
                  onClick={(e) => e.stopPropagation()}
                />
                <span className="font-semibold text-sm">Semua Cabang</span>
              </div>

              {/* Options List */}
              <div>
                {filteredCabangList.length > 0 ? (
                  filteredCabangList.map((cabang) => (
                    <div
                      key={cabang}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCabangChange(cabang);
                      }}
                      className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <input
                        type="radio"
                        name="cabang"
                        checked={selectedCabang === cabang}
                        onChange={() => handleCabangChange(cabang)}
                        className="w-4 h-4 cursor-pointer"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <label className="cursor-pointer flex-1 text-sm font-medium">
                        {cabang}
                      </label>
                    </div>
                  ))
                ) : (
                  <div className="px-3 py-4 text-center text-gray-500 text-sm">
                    Tidak ada cabang yang sesuai
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Selected Badge */}
        {selectedCabang !== "Semua Cabang" && (
          <div className="flex flex-wrap gap-2 mt-3">
            <div className="flex items-center gap-2 bg-green-600 text-white px-3 py-1.5 rounded-full text-sm">
              <span>{selectedCabang}</span>
              <button
                onClick={() => handleCabangChange("Semua Cabang")}
                className="hover:opacity-70 font-bold text-lg leading-none"
                aria-label={`Remove ${selectedCabang}`}
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="h-px bg-gray-300" />

      {/* FILTER KATEGORI */}
      <div>
        <h3 className="font-bold text-lg mb-3 text-gray-900">Filter Kategori:</h3>
        <div className="flex flex-wrap gap-3">
          {categories.map((category) => (
            <label
              key={category}
              className="flex items-center gap-2 cursor-pointer hover:bg-white px-3 py-2 rounded-lg transition-all border-2 border-gray-300 hover:border-gray-500 bg-white"
            >
              <input
                type="checkbox"
                className="w-4 h-4 cursor-pointer accent-[#3A9542]"
                checked={selectedCategories.includes(category)}
                onChange={() => onCategoryToggle(category)}
              />
              <span className="font-medium text-sm text-gray-900">{category}</span>
            </label>
          ))}
        </div>

        {selectedCategories.length > 0 && (
          <button
            onClick={onCategoryReset}
            className="mt-4 px-4 py-2 text-sm font-medium border-2 border-gray-400 bg-white rounded-lg hover:bg-gray-100 transition-all text-gray-900"
          >
            Reset Filter Kategori
          </button>
        )}
      </div>

      <div className="h-px bg-gray-300" />

      {/* FILTER STATUS AI */}
      <div>
        <h3 className="font-bold text-lg mb-3 text-gray-900">Status Ringkasan AI:</h3>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => onSummaryStatusChange('all')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 text-sm font-bold transition-all ${
              selectedSummaryStatus === 'all'
                ? 'border-gray-900 bg-gray-900 text-white'
                : 'border-gray-300 bg-white text-gray-700 hover:border-gray-500'
            }`}
          >
            Semua
          </button>
          <button
            onClick={() => onSummaryStatusChange('done')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 text-sm font-bold transition-all ${
              selectedSummaryStatus === 'done'
                ? 'border-green-600 bg-green-50 text-green-700'
                : 'border-gray-300 bg-white text-gray-700 hover:border-green-400'
            }`}
          >
            <span className="text-base">🤖</span> Sudah Dirangkum
          </button>
          <button
            onClick={() => onSummaryStatusChange('pending')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 text-sm font-bold transition-all ${
              selectedSummaryStatus === 'pending'
                ? 'border-orange-500 bg-orange-50 text-orange-700'
                : 'border-gray-300 bg-white text-gray-700 hover:border-orange-400'
            }`}
          >
            <span className="text-base">⏳</span> Belum Dirangkum
          </button>
        </div>
      </div>

      <div className="h-px bg-gray-300" />

      {/* Preferensi Jumlah Artikel Per Halaman */}
      <div>
        <h3 className="font-bold text-lg mb-3 text-gray-900">Artikel Per Halaman:</h3>
        <select
          value={articlesPerPage}
          onChange={(e) => onPerPageChange(Number(e.target.value))}
          className="px-4 py-3 bg-white border-2 border-gray-300 rounded-lg text-gray-900 font-medium focus:outline-none focus:border-black cursor-pointer hover:border-gray-500 transition-all"
        >
          {perPageOptions.map(option => (
            <option key={option} value={option}>
              {option} artikel
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
