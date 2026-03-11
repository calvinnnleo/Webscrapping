import React from "react";

/**
 * Complete weather condition config matching official BMKG weather_desc values.
 *
 * BMKG weather codes & descriptions:
 *   0  = Cerah / Clear Skies
 *   1  = Cerah Berawan / Partly Cloudy
 *   2  = Cerah Berawan / Partly Cloudy
 *   3  = Berawan / Mostly Cloudy
 *   4  = Berawan Tebal / Overcast
 *   5  = Udara Kabur / Hazy
 *  10  = Asap / Smoke
 *  45  = Kabut / Fog
 *  60  = Hujan Ringan / Light Rain
 *  61  = Hujan Sedang / Rain
 *  63  = Hujan Lebat / Heavy Rain
 *  80  = Hujan Lokal / Isolated Shower
 *  95  = Hujan Petir / Severe Thunderstorm
 *  97  = Hujan Petir / Severe Thunderstorm
 */

export const conditionConfig: Record<string, { icon: React.ReactNode; bg: string }> = {
    // ── Cerah (Clear) ──
    "Cerah": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <circle cx="32" cy="32" r="13" fill="#FFD700" opacity="0.95" />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => (
                    <line key={i}
                        x1={32 + 16 * Math.cos((deg * Math.PI) / 180)}
                        y1={32 + 16 * Math.sin((deg * Math.PI) / 180)}
                        x2={32 + 22 * Math.cos((deg * Math.PI) / 180)}
                        y2={32 + 22 * Math.sin((deg * Math.PI) / 180)}
                        stroke="#FFD700" strokeWidth="2.5" strokeLinecap="round" opacity="0.8"
                    />
                ))}
            </svg>
        ),
        bg: "rgba(58,149,66,0.08)",
    },

    // ── Cerah Berawan (Partly Cloudy) ──
    "Cerah Berawan": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <circle cx="32" cy="26" r="12" fill="#FFD700" opacity="0.9" />
                <ellipse cx="28" cy="42" rx="14" ry="8" fill="white" opacity="0.8" />
                <ellipse cx="38" cy="44" rx="10" ry="7" fill="white" opacity="0.7" />
                <circle cx="32" cy="26" r="8" fill="#FFE44D" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.08)",
    },

    // ── Berawan (Mostly Cloudy) ──
    "Berawan": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <ellipse cx="24" cy="38" rx="16" ry="10" fill="white" opacity="0.9" />
                <ellipse cx="36" cy="40" rx="14" ry="9" fill="white" opacity="0.8" />
                <ellipse cx="30" cy="34" rx="12" ry="9" fill="white" opacity="0.85" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.08)",
    },

    // ── Berawan Tebal (Overcast) ──
    "Berawan Tebal": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <ellipse cx="22" cy="32" rx="15" ry="10" fill="#B0BEC5" opacity="0.9" />
                <ellipse cx="38" cy="34" rx="16" ry="11" fill="#90A4AE" opacity="0.85" />
                <ellipse cx="30" cy="28" rx="14" ry="10" fill="#B0BEC5" opacity="0.95" />
                <ellipse cx="34" cy="40" rx="12" ry="7" fill="#90A4AE" opacity="0.7" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.06)",
    },

    // ── Udara Kabur (Hazy) ──
    "Udara Kabur": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <line x1="12" y1="24" x2="52" y2="24" stroke="#B0BEC5" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
                <line x1="16" y1="32" x2="48" y2="32" stroke="#90A4AE" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
                <line x1="14" y1="40" x2="50" y2="40" stroke="#B0BEC5" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
                <line x1="18" y1="48" x2="46" y2="48" stroke="#90A4AE" strokeWidth="3" strokeLinecap="round" opacity="0.4" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.06)",
    },

    // ── Asap (Smoke) ──
    "Asap": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <line x1="12" y1="22" x2="52" y2="22" stroke="#9E9E9E" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
                <line x1="10" y1="30" x2="54" y2="30" stroke="#BDBDBD" strokeWidth="3.5" strokeLinecap="round" opacity="0.6" />
                <line x1="14" y1="38" x2="50" y2="38" stroke="#9E9E9E" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
                <line x1="16" y1="46" x2="48" y2="46" stroke="#BDBDBD" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.06)",
    },

    // ── Kabut (Fog) ──
    "Kabut": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <line x1="10" y1="26" x2="54" y2="26" stroke="#CFD8DC" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
                <line x1="14" y1="34" x2="50" y2="34" stroke="#B0BEC5" strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
                <line x1="12" y1="42" x2="52" y2="42" stroke="#CFD8DC" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.06)",
    },

    // ── Hujan Ringan (Light Rain) ──
    "Hujan Ringan": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <ellipse cx="32" cy="30" rx="18" ry="11" fill="white" opacity="0.85" />
                <line x1="24" y1="46" x2="22" y2="54" stroke="#6ab870" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="32" y1="44" x2="30" y2="52" stroke="#6ab870" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="40" y1="46" x2="38" y2="54" stroke="#6ab870" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.08)",
    },

    // ── Hujan Sedang (Rain) ──
    "Hujan Sedang": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <ellipse cx="32" cy="26" rx="18" ry="11" fill="#B0BEC5" opacity="0.9" />
                <line x1="20" y1="42" x2="17" y2="52" stroke="#4FC3F7" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="28" y1="40" x2="25" y2="50" stroke="#4FC3F7" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="36" y1="42" x2="33" y2="52" stroke="#4FC3F7" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="44" y1="40" x2="41" y2="50" stroke="#4FC3F7" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.06)",
    },

    // ── Hujan Lebat (Heavy Rain) ──
    "Hujan Lebat": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <ellipse cx="32" cy="24" rx="19" ry="12" fill="#90A4AE" opacity="0.9" />
                <line x1="18" y1="40" x2="14" y2="52" stroke="#29B6F6" strokeWidth="3" strokeLinecap="round" />
                <line x1="26" y1="38" x2="22" y2="50" stroke="#29B6F6" strokeWidth="3" strokeLinecap="round" />
                <line x1="34" y1="40" x2="30" y2="52" stroke="#29B6F6" strokeWidth="3" strokeLinecap="round" />
                <line x1="42" y1="38" x2="38" y2="50" stroke="#29B6F6" strokeWidth="3" strokeLinecap="round" />
                <line x1="50" y1="40" x2="46" y2="52" stroke="#29B6F6" strokeWidth="3" strokeLinecap="round" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.06)",
    },

    // ── Hujan Lokal (Isolated Shower) ──
    "Hujan Lokal": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <circle cx="22" cy="22" r="9" fill="#FFD700" opacity="0.7" />
                <ellipse cx="36" cy="30" rx="16" ry="10" fill="white" opacity="0.85" />
                <line x1="30" y1="44" x2="28" y2="52" stroke="#4FC3F7" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="38" y1="42" x2="36" y2="50" stroke="#4FC3F7" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.08)",
    },

    // ── Hujan Petir / Petir (Thunderstorm) ──
    "Hujan Petir": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <ellipse cx="32" cy="24" rx="19" ry="12" fill="#78909C" opacity="0.9" />
                <polygon points="30,36 34,36 31,46 36,46 28,58 32,48 27,48" fill="#FFD600" opacity="0.95" />
                <line x1="20" y1="42" x2="18" y2="50" stroke="#4FC3F7" strokeWidth="2" strokeLinecap="round" />
                <line x1="44" y1="42" x2="42" y2="50" stroke="#4FC3F7" strokeWidth="2" strokeLinecap="round" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.06)",
    },

    // ── Petir (alias utk Hujan Petir — BMKG kadang pakai "Petir" saja) ──
    "Petir": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <ellipse cx="32" cy="24" rx="19" ry="12" fill="#78909C" opacity="0.9" />
                <polygon points="30,36 34,36 31,46 36,46 28,58 32,48 27,48" fill="#FFD600" opacity="0.95" />
                <line x1="20" y1="42" x2="18" y2="50" stroke="#4FC3F7" strokeWidth="2" strokeLinecap="round" />
                <line x1="44" y1="42" x2="42" y2="50" stroke="#4FC3F7" strokeWidth="2" strokeLinecap="round" />
            </svg>
        ),
        bg: "rgba(58,149,66,0.06)",
    },

    // ── Panas (Hot — custom, not from BMKG) ──
    "Panas": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <circle cx="32" cy="32" r="14" fill="#FF6B35" opacity="0.9" />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => (
                    <line key={i}
                        x1={32 + 17 * Math.cos((deg * Math.PI) / 180)}
                        y1={32 + 17 * Math.sin((deg * Math.PI) / 180)}
                        x2={32 + 24 * Math.cos((deg * Math.PI) / 180)}
                        y2={32 + 24 * Math.sin((deg * Math.PI) / 180)}
                        stroke="#FF8C42" strokeWidth="2.5" strokeLinecap="round" opacity="0.7"
                    />
                ))}
            </svg>
        ),
        bg: "rgba(58,149,66,0.06)",
    },

    // ── Sejuk (Cool — custom, not from BMKG) ──
    "Sejuk": {
        icon: (
            <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
                <circle cx="32" cy="32" r="10" fill="#93C5FD" opacity="0.9" />
                {[0, 60, 120, 180, 240, 300].map((deg, i) => (
                    <line key={i}
                        x1={32} y1={32}
                        x2={32 + 20 * Math.cos((deg * Math.PI) / 180)}
                        y2={32 + 20 * Math.sin((deg * Math.PI) / 180)}
                        stroke="#BFDBFE" strokeWidth="2" strokeLinecap="round"
                    />
                ))}
            </svg>
        ),
        bg: "rgba(58,149,66,0.06)",
    },
};

/**
 * Get the weather icon for a given BMKG weather_desc.
 * Falls back to "Cerah" if the description isn't in conditionConfig,
 * or returns a BMKG image URL fallback element if available.
 */
export function getWeatherConditionConfig(
    weatherDesc: string | null | undefined,
    bmkgImageUrl?: string | null
): { icon: React.ReactNode; bg: string } {
    if (weatherDesc && conditionConfig[weatherDesc]) {
        return conditionConfig[weatherDesc];
    }

    // If we have a BMKG image URL, use that as fallback
    if (bmkgImageUrl) {
        return {
            icon: (
                <img
                    src={bmkgImageUrl}
                    alt={weatherDesc || "Cuaca"}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                        // If BMKG image fails, hide it
                        (e.target as HTMLImageElement).style.display = 'none';
                    }}
                />
            ),
            bg: "rgba(58,149,66,0.06)",
        };
    }

    // Final fallback: "Cerah" icon
    return conditionConfig["Cerah"];
}
