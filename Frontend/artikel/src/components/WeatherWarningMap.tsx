import React, { useEffect, useState } from "react";
import {
    MapContainer,
    TileLayer,
    Polygon,
    Marker,
    useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import type { WeatherWarningPolygonsResponse } from "@/services/articleService";
import { fetchWeatherAlertsPolygons } from "@/services/articleService";
import { AlertTriangle, Clock, MapPin, ChevronUp } from "lucide-react";

// Fix basic marker icon issue in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Custom Warning Icon
const warningIconHtml = `
  <div style="background-color: transparent; display: flex; justify-content: center; align-items: center; width: 100%; height: 100%;">
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#EA580C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="fill: #ffedd5;">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/>
      <path d="M12 9v4"/>
      <path d="M12 17h.01"/>
    </svg>
  </div>
`;

const warningIcon = L.divIcon({
    html: warningIconHtml,
    className: "warning-custom-icon",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
});

// Helper component to format BMKG alerts with bolded locations
const formatDescription = (text: string) => {
    if (!text) return "";
    let html = text;

    // 1. Highlight patterns like "Kabupaten Bogor: Cibinong, Gunung Putri"
    // This looks for Prefix + Name + ":" + List of Names
    const regex1 = /(Kabupaten|Kab\.|Kota|Provinsi)\s+([A-Z][a-zA-Z\-']*(?:\s+[A-Z][a-zA-Z\-']*)*)\s*:\s*((?:[A-Z][a-zA-Z\-']*(?:\s+[A-Z][a-zA-Z\-']*)*)(?:(?:,\s*|\s+dan\s+)[A-Z][a-zA-Z\-']*(?:\s+[A-Z][a-zA-Z\-']*)*)*)/g;
    html = html.replace(regex1, '<strong class="font-extrabold text-[#1a1f1a]">$1 $2</strong>: <strong class="font-bold text-[#1a1f1a]">$3</strong>');

    // 2. Highlight simple location mentions like "wilayah Jawa Barat" or "di Cicurug, Cidahu"
    const regex2 = /(wilayah|Provinsi|Kabupaten|Kab\.|Kota|Kecamatan|Kec\.|Desa|Kelurahan|di)\s+((?:[A-Z][a-zA-Z\-']*(?:\s+[A-Z][a-zA-Z\-']*)*)(?:(?:,\s*|\s+dan\s+)[A-Z][a-zA-Z\-']*(?:\s+[A-Z][a-zA-Z\-']*)*)*)/g;
    html = html.replace(regex2, '$1 <strong class="font-extrabold text-[#1a1f1a]">$2</strong>');

    return html;
};

// Helper component to pan the map
function MapPanner({ center, zoom }: { center: [number, number] | null; zoom?: number }) {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.flyTo(center, zoom || map.getZoom(), { animate: true, duration: 1.5 });
        }
    }, [center, zoom, map]);
    return null;
}

interface SelectedWarning {
    headline: string;
    description: string;
    event: string;
    effective: string;
    expires: string;
    center: [number, number];
}

export const WeatherWarningMap: React.FC<{ selectedCabang?: string }> = ({ selectedCabang }) => {
    const [data, setData] = useState<WeatherWarningPolygonsResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selected, setSelected] = useState<SelectedWarning | null>(null);
    const [expanded, setExpanded] = useState(false);
    const [mapCenter, setMapCenter] = useState<[number, number] | null>(null);
    const [mapZoom, setMapZoom] = useState<number>(5);

    // Default center to Indonesia
    const defaultCenter: [number, number] = [-2.5489, 118.0149];
    const defaultZoom = 5;

    // Branches coordinates
    const CITY_COORDS: Record<string, { center: [number, number]; zoom: number }> = {
        "balikpapan": { center: [-1.2653, 116.8312], zoom: 9 },
        "makassar": { center: [-5.1476, 119.4327], zoom: 9 },
        "medan": { center: [3.5951, 98.6722], zoom: 9 },
    };

    const isInitialRender = React.useRef(true);

    // Update map view when selectedCabang changes
    useEffect(() => {
        if (isInitialRender.current) {
            isInitialRender.current = false;
            return;
        }

        if (selectedCabang && selectedCabang !== "Semua Cabang") {
            const city = selectedCabang.toLowerCase();
            if (CITY_COORDS[city]) {
                setMapCenter(CITY_COORDS[city].center);
                setMapZoom(CITY_COORDS[city].zoom);
                setSelected(null); // Clear selected warning when changing cities
            }
        } else if (selectedCabang === "Semua Cabang") {
            setMapCenter(defaultCenter);
            setMapZoom(defaultZoom);
            setSelected(null);
        }
    }, [selectedCabang]);

    // Helper to calculate centroid of a polygon
    const getPolygonCentroid = (coords: [number, number][]) => {
        if (!coords || coords.length === 0) return defaultCenter;
        let sumLat = 0, sumLon = 0;
        coords.forEach((c) => { sumLat += c[0]; sumLon += c[1]; });
        return [sumLat / coords.length, sumLon / coords.length] as [number, number];
    };

    useEffect(() => {
        async function loadData() {
            setLoading(true);
            try {
                const response = await fetchWeatherAlertsPolygons();
                if (response) {
                    setData(response);
                    // Auto-select the first warning on load
                    if (response.warnings.length > 0) {
                        const firstWarning = response.warnings[0];
                        const firstPolygon = firstWarning.polygons?.[0];
                        const center = firstPolygon && firstPolygon.length > 0
                            ? (() => {
                                let sLat = 0, sLon = 0;
                                firstPolygon.forEach((c) => { sLat += c[0]; sLon += c[1]; });
                                return [sLat / firstPolygon.length, sLon / firstPolygon.length] as [number, number];
                            })()
                            : [-2.5489, 118.0149] as [number, number];
                        setSelected({
                            headline: firstWarning.headline,
                            description: firstWarning.description || firstWarning.event,
                            event: firstWarning.event,
                            effective: firstWarning.effective,
                            expires: firstWarning.expires,
                            center,
                        });

                        // IF we are currently in "Semua Cabang" mode, pan to the first warning.
                        if (!selectedCabang || selectedCabang === "Semua Cabang") {
                            setMapCenter(center);
                            setMapZoom(6);
                        }
                    }
                } else {
                    setError("Failed to fetch warning polygons.");
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : "An error occurred");
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, []);

    if (loading) {
        return (
            <div className="w-[calc(100%-2rem)] mx-auto my-6 h-[400px] bg-[#f9faf7] rounded-2xl flex items-center justify-center border-2 border-[#d4e8d4] animate-pulse">
                <div className="flex flex-col items-center gap-4 text-[#6b7c6b]">
                    <AlertTriangle className="w-8 h-8 text-[#3A9542] animate-bounce" />
                    <p className="text-sm font-semibold rounded-lg bg-[#3A9542]/10 text-[#3A9542] px-4 py-2 border border-[#3A9542]/20" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                        Memuat Peta Peringatan...
                    </p>
                </div>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="w-[calc(100%-2rem)] mx-auto my-6 bg-red-50 border-2 border-red-200 text-red-600 p-4 rounded-2xl flex items-center gap-3">
                <AlertTriangle className="w-5 h-5" />
                <p className="text-sm font-semibold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Gagal memuat peta peringatan dini cuaca.</p>
            </div>
        );
    }

    const handleMarkerClick = (warning: any, center: [number, number]) => {
        setSelected({
            headline: warning.headline,
            description: warning.description || warning.event,
            event: warning.event,
            effective: warning.effective,
            expires: warning.expires,
            center,
        });
        setMapCenter(center);
        setMapZoom(9);
        setExpanded(false);
    };

    return (
        <div className="w-[calc(100%-2rem)] mx-auto my-6 bg-white rounded-2xl border-2 border-[#d4e8d4] overflow-hidden shadow-sm relative group">
            {/* Header Section */}
            <div className="flex items-center justify-between px-6 py-4 bg-[#f9faf7] border-b border-[#d4e8d4]">
                <div className="flex items-center gap-4">
                    <div className="bg-[#3A9542]/10 p-2.5 rounded-xl border border-[#3A9542]/20 shadow-sm">
                        <AlertTriangle className="w-5 h-5 text-[#3A9542]" />
                    </div>
                    <div>
                        <h2 className="font-bold text-[#1a1f1a] text-lg flex items-center gap-2 min-h-0 tracking-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                            Peta Peringatan Dini Cuaca
                            {data.warnings.length > 0 && (
                                <span className="text-[10px] bg-[#3A9542] text-white px-2.5 py-1 rounded-md font-bold uppercase tracking-wider ml-1 shadow-sm">
                                    {data.warnings.length} Aktif
                                </span>
                            )}
                        </h2>
                        <p className="text-xs text-[#6b7c6b] mt-0.5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                            Sumber data: BMKG (Badan Meteorologi, Klimatologi, dan Geofisika)
                        </p>
                    </div>
                </div>
            </div>

            {/* Map + Panel */}
            <div className="w-full h-[550px] sm:h-[600px] md:h-[650px] relative z-0">
                <MapContainer
                    center={defaultCenter}
                    zoom={defaultZoom}
                    scrollWheelZoom={false}
                    className="w-full h-full"
                    style={{ background: "#f9faf7" }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.bmkg.go.id">BMKG</a> | <a href="https://github.com/cyclosm/cyclosm-cartocss-style/releases" title="CyclOSM - Open Bicycle render">CyclOSM</a>'
                        url="https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png"
                    />
                    <MapPanner center={mapCenter} zoom={mapZoom} />

                    {data.warnings.map((warning, wIndex) => {
                        return warning.polygons.map((polygonCoords, pIndex) => {
                            if (polygonCoords.length === 0) return null;
                            const center = getPolygonCentroid(polygonCoords);
                            return (
                                <React.Fragment key={`${wIndex}-${pIndex}`}>
                                    <Polygon
                                        positions={polygonCoords}
                                        pathOptions={{
                                            color: "#EA580C",
                                            fillColor: "#F97316",
                                            fillOpacity: 0.35,
                                            weight: 2,
                                            dashArray: "5, 5"
                                        }}
                                    />
                                    <Marker
                                        position={center}
                                        icon={warningIcon}
                                        eventHandlers={{
                                            click: () => handleMarkerClick(warning, center),
                                        }}
                                    />
                                </React.Fragment>
                            );
                        });
                    })}
                </MapContainer>

                {/* ═══ Info Panel ═══
                     Desktop (md+): fixed top-right corner of map
                     Mobile (<md): fixed bottom-center of map, compact
                */}
                {selected && (
                    <div
                        className={`
                            absolute z-[1000] bg-white rounded-xl shadow-2xl border border-[#d4e8d4] transition-all duration-300 ease-in-out overflow-hidden
                            bottom-3 left-3 right-3
                            md:bottom-auto md:top-3 md:left-auto md:right-3 md:w-[320px]
                        `}
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    >
                        {/* Panel Header — always visible */}
                        <div
                            className="flex items-center justify-between px-3 py-2.5 bg-[#f9faf7] border-b border-[#d4e8d4] cursor-pointer select-none"
                            onClick={() => setExpanded(!expanded)}
                        >
                            <span className="bg-[#3A9542]/10 border border-[#3A9542]/20 text-[#3A9542] text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
                                Peringatan Dini Cuaca
                            </span>
                            <div className="flex items-center gap-1">
                                <ChevronUp className={`w-4 h-4 text-[#6b7c6b] transition-transform duration-200 ${expanded ? '' : 'rotate-180'}`} />
                            </div>
                        </div>

                        {/* Headline + Times — always visible (collapsed view) */}
                        <div className="px-3 py-2.5">
                            {/* Headline */}
                            <div className="flex items-start gap-2 mb-2">
                                <MapPin className="w-4 h-4 text-[#6b7c6b] shrink-0 mt-0.5" />
                                <h3 className="font-extrabold text-[#1a1f1a] text-xs sm:text-sm leading-tight tracking-tight line-clamp-2">
                                    {selected.headline}
                                </h3>
                            </div>

                            {/* Times — compact row */}
                            <div className="flex flex-col gap-1.5 bg-[#f9faf7] rounded-lg p-2.5 border border-[#d4e8d4]">
                                <div className="flex items-center gap-2 text-[11px]">
                                    <Clock className="w-3.5 h-3.5 text-[#ea4335] shrink-0" />
                                    <span className="font-semibold text-[#6b7c6b]">Mulai:</span>
                                    <span className="text-[#1a1f1a] font-bold">{new Date(selected.effective).toLocaleString('id-ID')}</span>
                                </div>
                                <div className="flex items-center gap-2 text-[11px]">
                                    <Clock className="w-3.5 h-3.5 text-[#3A9542] shrink-0" />
                                    <span className="font-semibold text-[#6b7c6b]">Berakhir:</span>
                                    <span className="text-[#1a1f1a] font-bold">{new Date(selected.expires).toLocaleString('id-ID')}</span>
                                </div>
                            </div>
                        </div>

                        {/* Description — only when expanded */}
                        {expanded && (
                            <div className="px-3 pb-3">
                                <div className="h-px bg-[#d4e8d4] w-full mb-2.5"></div>
                                <div className="flex gap-2 max-h-[180px] overflow-y-auto pr-1">
                                    <AlertTriangle className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                                    <p 
                                        className="text-[#2d3a2d] text-xs leading-relaxed font-medium"
                                        dangerouslySetInnerHTML={{ __html: formatDescription(selected.description) }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                .warning-custom-icon { cursor: pointer !important; }
            `}} />
        </div>
    );
};
