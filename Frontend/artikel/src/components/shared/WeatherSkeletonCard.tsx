/**
 * WeatherSkeletonCard — reusable loading placeholder for weather cards.
 * Used by both WeatherWidget and WeatherDashboard to avoid duplicated JSX.
 */
export function WeatherSkeletonCard() {
    return (
        <div className="p-6 border-2 border-black animate-pulse">
            <div className="flex items-center justify-between mb-4">
                <div className="space-y-2">
                    <div className="w-32 h-5 bg-gray-200 rounded" />
                    <div className="w-20 h-3 bg-gray-100 rounded" />
                </div>
                <div className="w-12 h-12 bg-gray-200 rounded" />
            </div>
            <div className="space-y-3">
                <div className="w-24 h-8 bg-gray-200 rounded" />
                <div className="w-40 h-4 bg-gray-100 rounded" />
                <div className="flex gap-3 pt-3 border-t border-gray-200">
                    <div className="w-20 h-5 bg-gray-100 rounded" />
                    <div className="w-20 h-5 bg-gray-100 rounded" />
                </div>
            </div>
        </div>
    );
}

/**
 * WeatherErrorCard — reusable error state for a weather card.
 */
export function WeatherErrorCard({ cityName }: { cityName: string }) {
    return (
        <div className="p-6 border-2 border-black">
            <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl">⚠️</span>
                <div>
                    <h3 className="text-xl font-bold uppercase">{cityName}</h3>
                    <p className="text-sm text-gray-500">Data cuaca tidak tersedia</p>
                </div>
            </div>
            <p className="text-xs text-gray-400">Gagal memuat data cuaca</p>
        </div>
    );
}
