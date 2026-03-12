export type ContentBlock =
  | { type: "paragraph"; content: string }
  | {
    type: "section";
    title: string;
    paragraphs?: string[];
    content?: { subtitle: string; items: string[] }[];
  };



export const WEATHER_STATS = [
  { icon: "💧", label: "Kelembaban", value: "75%" },
  { icon: "🌬️", label: "Angin", value: "12 km/h" },
  { icon: "👁️", label: "Visibilitas", value: "10 km" },
];

export const COLORS = {
  primary: "#3A9542",
  dark: "#2a7030",
  deeper: "#1a5020",
  light: "#e8f5e9",
  accent: "#5cb85c",
  cream: "#f9faf7",
  ink: "#1a1f1a",
  muted: "#6b7c6b",
  border: "#d4e8d4",
  text: "#2d3a2d",
};
