import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { WeatherForecastEntry } from '@/services/articleService';
import { fetchWeatherForecast, fetchBranchSummary, fetchArticles } from '@/services/articleService';
import type { BranchSummaryData } from '@/services/articleService';
import type { Article } from '@/types/Article';
import { conditionConfig } from '@/utils/weatherIcons';
import { AIBox } from '@/pages/ArticleDetail/components';
import { useArticleScroll } from '@/pages/ArticleDetail/hooks';
import { RelatedArticles } from '@/pages/ArticleDetail/SectionComponents';

// ── Wind direction abbreviation → Indonesian ──
const WIND_DIR_ID: Record<string, string> = {
    N: 'Utara', S: 'Selatan', E: 'Timur', W: 'Barat',
    NE: 'Timur Laut', NW: 'Barat Laut', SE: 'Tenggara', SW: 'Barat Daya',
    NNE: 'Utara Timur Laut', ENE: 'Timur Timur Laut', ESE: 'Timur Tenggara', SSE: 'Selatan Tenggara',
    SSW: 'Selatan Barat Daya', WSW: 'Barat Barat Daya', WNW: 'Barat Barat Laut', NNW: 'Utara Barat Laut',
    VARIABLE: 'Berubah-ubah',
};
const translateWind = (dir: string | null | undefined) => {
    if (!dir) return '-';
    return WIND_DIR_ID[dir.toUpperCase()] ?? dir;
};

// Utility to format date for tabs
const formatDateTab = (dateStr: string | null) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
};

// Utility to format time for cards
const formatTimeCard = (timeStr: string | null) => {
    if (!timeStr) return '';
    const date = new Date(timeStr);
    return `${date.getHours().toString().padStart(2, '0')}.00`;
};

// Generate smooth SVG path using Catmull-Rom to Bezier conversion
const generateSmoothPath = (points: { x: number; y: number }[]): string => {
    if (points.length < 2) return '';
    if (points.length === 2) return `M ${points[0].x},${points[0].y} L ${points[1].x},${points[1].y}`;

    let path = `M ${points[0].x},${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[Math.max(0, i - 1)];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[Math.min(points.length - 1, i + 2)];

        const tension = 0.3;
        const cp1x = p1.x + (p2.x - p0.x) * tension;
        const cp1y = p1.y + (p2.y - p0.y) * tension;
        const cp2x = p2.x - (p3.x - p1.x) * tension;
        const cp2y = p2.y - (p3.y - p1.y) * tension;

        path += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
    }
    return path;
};

// ── Forecast Graph Component ──
const ForecastGraph: React.FC<{ forecasts: WeatherForecastEntry[] }> = ({ forecasts }) => {
    if (forecasts.length === 0) return null;

    const POINT_GAP = 130;   // px between each data point
    const PAD_X = 50;        // horizontal padding
    const GRAPH_H = 70;      // height of the curve area
    const TOP_PAD = 40;      // space above for temperature labels
    const BOTTOM_START = TOP_PAD + GRAPH_H + 16; // where icons begin

    const totalW = PAD_X * 2 + (forecasts.length - 1) * POINT_GAP;
    const svgH = BOTTOM_START + 140; // total SVG height (extra for weather desc)

    const temps = forecasts.map(f => f.temperature || 0);
    const minT = Math.min(...temps) - 1;
    const maxT = Math.max(...temps) + 1;
    const rangeT = maxT - minT || 1;

    const points = forecasts.map((_, i) => ({
        x: PAD_X + i * POINT_GAP,
        y: TOP_PAD + GRAPH_H - ((temps[i] - minT) / rangeT) * GRAPH_H,
    }));

    const curvePath = generateSmoothPath(points);

    // Gradient fill path
    const fillPath = curvePath
        + ` L ${points[points.length - 1].x},${TOP_PAD + GRAPH_H + 10}`
        + ` L ${points[0].x},${TOP_PAD + GRAPH_H + 10} Z`;

    return (
        <div className="overflow-x-auto scrollbar-hide rounded-2xl border border-[#c8dec9] shadow-lg" style={{ background: 'linear-gradient(180deg, #f7fbf7 0%, #eef6ee 100%)' }}>
            <svg
                width={totalW}
                height={svgH}
                viewBox={`0 0 ${totalW} ${svgH}`}
                className="min-w-full"
                style={{ minWidth: totalW }}
            >
                <defs>
                    <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3A9542" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#3A9542" stopOpacity="0.02" />
                    </linearGradient>
                </defs>

                {/* Gradient fill under curve */}
                <path d={fillPath} fill="url(#tempGrad)" />

                {/* Smooth temperature line */}
                <path
                    d={curvePath}
                    fill="none"
                    stroke="#3A9542"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />

                {/* Data points, labels and info */}
                {forecasts.map((fc, i) => {
                    const pt = points[i];
                    const temp = Math.round(fc.temperature || 0);
                    const hConfig = conditionConfig[fc.weather_desc || 'Cerah'] ?? conditionConfig['Cerah'];
                    const timeLabel = formatTimeCard(fc.local_datetime);

                    return (
                        <g key={i}>
                            {/* Vertical dashed guide */}
                            <line
                                x1={pt.x} y1={pt.y + 6}
                                x2={pt.x} y2={BOTTOM_START - 4}
                                stroke="#c8dec9" strokeWidth="1" strokeDasharray="3,3"
                            />

                            {/* Dot on curve */}
                            <circle cx={pt.x} cy={pt.y} r="5" fill="#fff" stroke="#3A9542" strokeWidth="2.5" />

                            {/* Temperature label above */}
                            <text
                                x={pt.x} y={pt.y - 14}
                                textAnchor="middle"
                                className="font-black"
                                style={{ fontSize: '16px', fontFamily: 'Montserrat, sans-serif', fontWeight: 900, fill: '#1e5023' }}
                            >
                                {temp}°
                            </text>

                            {/* Weather icon with solid backdrop */}
                            <foreignObject x={pt.x - 24} y={BOTTOM_START - 4} width="48" height="48">
                                <div style={{ width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', background: '#147219ff', border: '1.5px solid #b8d4ba', boxShadow: '0 1px 3px rgba(30,80,35,0.1)' }}>
                                    <div style={{ width: 32, height: 32 }}>{hConfig.icon}</div>
                                </div>
                            </foreignObject>

                            {/* Wind speed */}
                            <text
                                x={pt.x} y={BOTTOM_START + 58}
                                textAnchor="middle"
                                style={{ fontSize: '11px', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fill: '#3A9542' }}
                            >
                                💨 {fc.wind_speed ?? '-'}
                            </text>
                            <text
                                x={pt.x} y={BOTTOM_START + 72}
                                textAnchor="middle"
                                style={{ fontSize: '9px', fontFamily: 'Montserrat, sans-serif', fontWeight: 600, fill: '#6b9e6e' }}
                            >
                                km/h
                            </text>

                            {/* Humidity */}
                            <text
                                x={pt.x} y={BOTTOM_START + 88}
                                textAnchor="middle"
                                style={{ fontSize: '11px', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fill: '#3A9542' }}
                            >
                                💧 {fc.humidity ?? '-'}%
                            </text>

                            {/* Time label */}
                            <text
                                x={pt.x} y={BOTTOM_START + 108}
                                textAnchor="middle"
                                style={{ fontSize: '12px', fontFamily: 'Montserrat, sans-serif', fontWeight: 800, fill: '#1e5023' }}
                            >
                                {timeLabel}
                            </text>

                            {/* Weather description */}
                            <text
                                x={pt.x} y={BOTTOM_START + 124}
                                textAnchor="middle"
                                style={{ fontSize: '10px', fontFamily: 'Montserrat, sans-serif', fontWeight: 600, fill: '#6b9e6e' }}
                            >
                                {fc.weather_desc || '-'}
                            </text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
};

// Utility to group forecast by date
const groupForecastByDate = (forecasts: WeatherForecastEntry[]) => {
    const grouped: Record<string, WeatherForecastEntry[]> = {};
    forecasts.forEach(fc => {
        if (!fc.local_datetime) return;
        const dateKey = fc.local_datetime.split(' ')[0];
        if (!grouped[dateKey]) grouped[dateKey] = [];
        grouped[dateKey].push(fc);
    });
    return grouped;
};

export const BranchDetail: React.FC = () => {
    const { cabang } = useParams<{ cabang: string }>();
    const navigate = useNavigate();
    const [forecasts, setForecasts] = useState<WeatherForecastEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedDateFilter, setSelectedDateFilter] = useState<string>('');
    const [time, setTime] = useState(new Date());

    const [branchSummary, setBranchSummary] = useState<BranchSummaryData | null>(null);

    const [relatedArticles, setRelatedArticles] = useState<Article[]>([]);
    const [articlesLoaded, setArticlesLoaded] = useState(false);

    const { isScrolled } = useArticleScroll();

    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const loadForecast = async () => {
            if (!cabang) return;
            setLoading(true);
            try {
                const data = await fetchWeatherForecast(cabang.toLowerCase());
                if (data && data.length > 0) {
                    setForecasts(data);
                    const grouped = groupForecastByDate(data);
                    const dates = Object.keys(grouped).sort();
                    if (dates.length > 0) setSelectedDateFilter(dates[0]);
                } else {
                    setError('Tidak dapat memuat prakiraan cuaca.');
                }
            } catch (err) {
                console.error(err);
                setError('Terjadi kesalahan saat mengambil data cuaca.');
            } finally {
                setLoading(false);
            }
        };
        loadForecast();
    }, [cabang]);

    // Fetch branch AI summary
    useEffect(() => {
        if (!cabang) return;
        fetchBranchSummary(cabang.toLowerCase())
            .then((data) => setBranchSummary(data))
            .catch(() => setBranchSummary(null));

        // Fetch Related Articles
        setArticlesLoaded(false);
        fetchArticles({ branchId: cabang, pageSize: 3 })
            .then(res => {
                setRelatedArticles(res.articles);
                setArticlesLoaded(true);
            })
            .catch(err => {
                console.error("Failed fetching related articles", err);
                setArticlesLoaded(true);
            });
    }, [cabang]);


    const groupedForecasts = useMemo(() => groupForecastByDate(forecasts), [forecasts]);
    const availableDates = Object.keys(groupedForecasts).sort();
    const currentForecasts = groupedForecasts[selectedDateFilter] || [];
    // Pick the forecast slot whose local_datetime is closest to NOW
    // but has already started (i.e. the 3-hour window we are currently inside).
    const currentWeather = useMemo(() => {
        if (forecasts.length === 0) return null;
        const now = new Date();
        let best: WeatherForecastEntry = forecasts[0];
        let bestDiff = Infinity;
        for (const fc of forecasts) {
            if (!fc.local_datetime) continue;
            // BMKG local_datetime format: "YYYY-MM-DD HH:mm:ss"
            const fcTime = new Date(fc.local_datetime.replace(' ', 'T'));
            const diff = now.getTime() - fcTime.getTime();
            // Only consider slots that have already started (diff >= 0)
            // Pick the one that started most recently
            if (diff >= 0 && diff < bestDiff) {
                bestDiff = diff;
                best = fc;
            }
        }
        return best;
    }, [forecasts]);

    if (loading) {
        return (
            <div className="container mx-auto px-4 py-6 max-w-7xl animate-pulse font-sans" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                <div className="h-48 bg-gray-200 rounded-2xl mb-6"></div>
                <div className="h-10 bg-gray-200 rounded-lg w-1/3 mb-6"></div>
                <div className="flex gap-3 overflow-x-hidden">
                    {[1, 2, 3, 4, 5, 6].map(k => <div key={k} className="w-44 h-64 bg-gray-200 rounded-2xl shrink-0"></div>)}
                </div>
            </div>
        );
    }

    if (error || !currentWeather) {
        return (
            <div className="container mx-auto px-4 py-6 max-w-7xl text-center">
                <p className="text-red-500 font-medium">{error || 'Data tidak tersedia'}</p>
                <button onClick={() => navigate('/')} className="mt-4 px-4 py-2 bg-[#3A9542] text-white rounded-lg">
                    Kembali ke Home
                </button>
            </div>
        );
    }

    const cityName = cabang ? cabang.charAt(0).toUpperCase() + cabang.slice(1) : '';
    const mainConfig = conditionConfig[currentWeather.weather_desc || 'Cerah'] ?? conditionConfig['Cerah'];
    const timeStr = time.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const dateStr = time.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

    return (
        <div className="min-h-screen bg-[#f9faf7]" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
                @keyframes pulse-ring {
                    0%   { transform: scale(1); opacity: 0.5; }
                    100% { transform: scale(1.6); opacity: 0; }
                }
                .scrollbar-hide::-webkit-scrollbar { display: none; }
                .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
                #main-navbar { transition: transform 0.3s ease, opacity 0.3s ease; }
                .sticky-nav { transition: box-shadow 0.3s ease, border-color 0.3s ease; }
                .sticky-nav.scrolled { box-shadow: 0 4px 24px rgba(58, 149, 66, 0.15); border-bottom: 1px solid #d4e8d4; }
            `}</style>

            {/* Back Navigation Bar */}
            <nav
                className={`sticky-nav sticky top-0 z-50 bg-[#f9faf7] ${isScrolled ? "scrolled" : ""}`}
            >
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center gap-6">
                    <button
                        onClick={() => navigate('/')}
                        className="border border-[#3A9542] text-[#3A9542] font-bold text-xs tracking-widest uppercase px-5 py-2 bg-transparent transition-all duration-300 hover:bg-[#3A9542] hover:text-white"
                    >
                        Back
                    </button>
                    <div className="flex items-center gap-2 text-sm font-medium text-[#6b7c6b]">
                        <a href="/" className="text-[#3A9542] hover:text-[#3A9542] transition">
                            Home
                        </a>
                        <span className="text-[#c8d8c8]">/</span>
                        <span className="text-[#1a1f1a]">{cityName}</span>
                    </div>
                </div>
            </nav>

            <div className="max-w-7xl mx-auto px-4 py-6">
                {/* ═══ Top Banner — COMPACT version ═══ */}
                <div
                className="rounded-2xl p-4 md:p-6 mb-8 relative overflow-hidden shadow-xl border border-[rgba(58,149,66,0.3)]"
                style={{ background: "linear-gradient(135deg, #0d2e10 0%, #163d19 40%, #1e5023 70%, #2d7534 100%)" }}
            >
                {/* BG decorations */}
                <div className="absolute inset-0 pointer-events-none" style={{
                    backgroundImage: `linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)`,
                    backgroundSize: "40px 40px",
                }} />
                <div className="absolute pointer-events-none" style={{
                    top: "-60px", right: "8%", width: "220px", height: "220px", borderRadius: "50%",
                    background: "radial-gradient(circle, rgba(106,184,112,0.2) 0%, transparent 70%)",
                }} />

                <div className="relative z-10 flex flex-col w-full text-white">
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between mb-4 pb-3 border-b border-[rgba(255,255,255,0.1)]">
                        <div className="flex items-center gap-2">
                            <div className="relative w-2 h-2 flex-shrink-0">
                                <div className="absolute inset-0 rounded-full" style={{ background: "#6ab870", animation: "pulse-ring 1.5s ease-out infinite" }} />
                                <div className="w-2 h-2 rounded-full bg-[#a3d4a7]" />
                            </div>
                            <span className="font-bold uppercase text-[#a3d4a7] tracking-[2px] text-[0.65rem] md:text-xs">Cuaca Real-Time</span>
                            <span className="px-1.5 py-0.5 rounded font-bold text-[0.6rem] bg-[rgba(255,255,255,0.2)] text-[#f0faf1] tracking-widest hidden md:inline-block">LIVE</span>
                        </div>
                        <div className="text-right">
                            <div className="text-[0.6rem] md:text-[0.7rem] text-[rgba(163,212,167,0.8)] font-medium">{dateStr}</div>
                            <div className="font-black text-[#f0faf1] tabular-nums text-xs md:text-sm">{timeStr}</div>
                        </div>
                    </div>

                    {/* Main Info */}
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-8">
                        <div className="w-20 h-20 sm:w-28 sm:h-28 md:w-32 md:h-32 flex-shrink-0 drop-shadow-[0_8px_16px_rgba(0,0,0,0.3)]">
                            {mainConfig.icon}
                        </div>

                        <div className="flex flex-col text-center sm:text-left flex-1">
                            <div className="flex items-center justify-center sm:justify-start gap-1.5 mb-1 text-[#a3d4a7]">
                                <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                                </svg>
                                <span className="font-bold tracking-[3px] uppercase text-sm md:text-base">{cityName}</span>
                            </div>

                            <div className="flex items-baseline justify-center sm:justify-start gap-3 mb-4">
                                <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-white leading-none">
                                    {Math.round(currentWeather.temperature || 0)}°
                                </h1>
                                <p className="text-base sm:text-lg md:text-xl font-bold text-[#a3d4a7] tracking-wider">
                                    {currentWeather.weather_desc}
                                </p>
                            </div>

                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 bg-[rgba(0,0,0,0.15)] p-3 rounded-xl backdrop-blur-sm border border-[rgba(255,255,255,0.05)] w-full">
                                <div className="flex flex-col items-center p-2 rounded-lg bg-[rgba(255,255,255,0.03)] text-center">
                                    <div className="text-[0.6rem] uppercase tracking-widest text-[#a3d4a7] font-bold mb-0.5">💧 Lembap</div>
                                    <div className="font-black text-base text-white">{currentWeather.humidity}%</div>
                                </div>
                                <div className="flex flex-col items-center p-2 rounded-lg bg-[rgba(255,255,255,0.03)] text-center">
                                    <div className="text-[0.6rem] uppercase tracking-widest text-[#a3d4a7] font-bold mb-0.5">💨 Angin</div>
                                    <div className="font-black text-base text-white">{currentWeather.wind_speed} <span className="text-[0.55rem] font-bold">km/h</span></div>
                                </div>
                                <div className="flex flex-col items-center p-2 rounded-lg bg-[rgba(255,255,255,0.03)] text-center">
                                    <div className="text-[0.6rem] uppercase tracking-widest text-[#a3d4a7] font-bold mb-0.5">🧭 Arah Angin</div>
                                    <div className="font-black text-base text-white">{translateWind(currentWeather.wind_direction)}</div>
                                </div>
                                {currentWeather.visibility && (
                                    <div className="flex flex-col items-center p-2 rounded-lg bg-[rgba(255,255,255,0.03)] text-center">
                                        <div className="text-[0.6rem] uppercase tracking-widest text-[#a3d4a7] font-bold mb-0.5">👁️ Jarak Pandang</div>
                                        <div className="font-black text-base text-white">{currentWeather.visibility}</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ═══ Date Tabs ═══ */}
            <div className="mb-5 mx-1">
                <div className="flex items-center gap-2 mb-4">
                    <h2 className="text-xl md:text-2xl font-black text-[#1e5023] tracking-wide">
                        PRAKIRAAN CUACA CABANG SELAMA 3 HARI
                    </h2>
                    <div className="h-5 w-1 bg-[#3A9542] rounded-full ml-1" />
                </div>

                <div className="flex gap-2 overflow-x-auto pt-2 pb-4 px-3 -mx-2 scrollbar-hide">
                    {availableDates.map(dateKey => {
                        const isSelected = selectedDateFilter === dateKey;
                        return (
                            <button
                                key={dateKey}
                                onClick={() => setSelectedDateFilter(dateKey)}
                                className={`px-5 py-2 rounded-full font-bold text-sm transition-all whitespace-nowrap border-2
                                    ${isSelected
                                        ? 'bg-[#1e5023] border-[#1e5023] text-white shadow-lg shadow-[#1e5023]/30 scale-105'
                                        : 'bg-white border-gray-200 text-gray-500 hover:border-[#6ab870] hover:text-[#3A9542]'
                                    }`}
                            >
                                {formatDateTab(dateKey) || dateKey}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ═══ Temperature Line Graph ═══ */}
            <div className="mx-1">
                <ForecastGraph forecasts={currentForecasts} />
            </div>

            {/* ═══ AI Branch Summary ═══ */}
            <div className="mt-10 mx-1">
                <div className="flex items-center gap-2 mb-6">
                    <h2 className="text-xl md:text-2xl font-black text-[#1e5023] tracking-wide">
                        RINGKASAN AI CABANG {cityName.toUpperCase()}
                    </h2>
                    <div className="h-5 w-1 bg-[#3A9542] rounded-full ml-1" />
                </div>

                {branchSummary ? (
                    <div>
                        <div className="flex flex-wrap gap-3 mb-4 text-sm text-gray-500 font-medium">
                            {branchSummary.period_start && branchSummary.period_end && (
                                <span>📅 Periode: {new Date(branchSummary.period_start).toLocaleDateString('id-ID')} — {new Date(branchSummary.period_end).toLocaleDateString('id-ID')}</span>
                            )}
                            {branchSummary.article_count > 0 && (
                                <span>📰 {branchSummary.article_count} artikel dianalisis</span>
                            )}
                        </div>
                        <AIBox
                            summary=""
                            summary_json={branchSummary.summary_json}
                            summarizedAt={branchSummary.summarized_at ?? undefined}
                        />
                    </div>
                ) : (
                    <AIBox
                        summary="Ringkasan AI belum tersedia untuk cabang ini. Ringkasan mingguan akan muncul setelah proses summarization berjalan."
                    />
                )}
            </div>

            {/* ═══ Related Articles ═══ */}
            <div className="mt-16">
                {articlesLoaded ? (
                    <RelatedArticles articles={relatedArticles} cabang={cityName} />
                ) : (
                    <div className="flex justify-center py-10">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1e5023]"></div>
                    </div>
                )}
            </div>
          </div>
        </div>
    );
};
