import { categories } from "@/constants/categories";

interface FilterSectionProps {
  selectedCategories: string[];
  articlesPerPage: number;
  perPageOptions: number[];
  onCategoryToggle: (category: string) => void;
  onCategoryReset: () => void;
  onPerPageChange: (value: number) => void;
}

export function FilterSection({
  selectedCategories,
  articlesPerPage,
  perPageOptions,
  onCategoryToggle,
  onCategoryReset,
  onPerPageChange,
}: FilterSectionProps) {
  return (
    <div
      className="bg-gray-50 px-6 md:px-10 py-6 md:py-8 border-b-2 border-gray-200 space-y-6"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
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
