/**
 * branches.ts — Single source of truth for branch/city mappings.
 * Import these constants instead of re-defining them in services or components.
 */

/** Map backend branch_id → display name */
export const BRANCH_DISPLAY: Record<string, string> = {
    balikpapan: "Balikpapan",
    makassar: "Makassar",
    medan: "Medan",
};

/** Map display city name → backend branch_id */
export const CITY_TO_BRANCH_ID: Record<string, string> = {
    Balikpapan: "balikpapan",
    Makassar: "makassar",
    Medan: "medan",
};

/** Map city name → BMKG weather area code */
export const CITY_CODES: Record<string, string> = {
    Balikpapan: "6472010009",
    Makassar: "7371010001",
    Medan: "1275011001",
};

/** Ordered list of branch display names used in dropdowns */
export const cabangList: string[] = Object.keys(CITY_TO_BRANCH_ID);

/**
 * Convert a backend branch_id to a human-readable display name.
 * Falls back to the raw id if not found.
 */
export function displayBranch(id: string | null | undefined): string {
    if (!id) return "N/A";
    return BRANCH_DISPLAY[id] ?? id;
}
