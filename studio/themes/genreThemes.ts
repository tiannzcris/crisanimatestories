import { GenreId } from "../types/episode";

export interface GenreTheme {
  label: string;
  accentColor: string;
  captionColor: string;
  captionHighlight: string;
  captionBg: string;
  vignetteStrength: number;
  flicker?: boolean;
  fontFamily: string;
  defaultCameraZoom: number;
}

export const GENRE_THEMES: Record<GenreId, GenreTheme> = {
  "pinoy-drama": {
    label: "Pinoy Drama",
    accentColor: "#F59E0B",
    captionColor: "#FFFFFF",
    captionHighlight: "#FDE68A",
    captionBg: "rgba(15, 23, 42, 0.0)",
    vignetteStrength: 0.35,
    fontFamily: "'Segoe UI', 'Inter', system-ui, sans-serif",
    defaultCameraZoom: 1.05,
  },
  horror: {
    label: "Horror & Urban Legends",
    accentColor: "#EF4444",
    captionColor: "#F8FAFC",
    captionHighlight: "#FCA5A5",
    captionBg: "rgba(0, 0, 0, 0.2)",
    vignetteStrength: 0.72,
    flicker: true,
    fontFamily: "'Segoe UI', 'Trebuchet MS', system-ui, sans-serif",
    defaultCameraZoom: 1.08,
  },
  explainer: {
    label: "Deep-Dive Explainer",
    accentColor: "#22C55E",
    captionColor: "#FFFFFF",
    captionHighlight: "#BEF264",
    captionBg: "rgba(15, 23, 42, 0.35)",
    vignetteStrength: 0.25,
    fontFamily: "'Comic Sans MS', 'Trebuchet MS', 'Segoe UI', sans-serif",
    defaultCameraZoom: 1.03,
  },
  comedy: {
    label: "Kwentong Barbero",
    accentColor: "#FACC15",
    captionColor: "#FFFFFF",
    captionHighlight: "#FDE047",
    captionBg: "rgba(0, 0, 0, 0.0)",
    vignetteStrength: 0.15,
    fontFamily: "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif",
    defaultCameraZoom: 1.06,
  },
  "mystery-maps": {
    label: "Mystery & Map Trivia",
    accentColor: "#38BDF8",
    captionColor: "#F8FAFC",
    captionHighlight: "#7DD3FC",
    captionBg: "rgba(15, 23, 42, 0.45)",
    vignetteStrength: 0.4,
    fontFamily: "'Segoe UI', 'Inter', system-ui, sans-serif",
    defaultCameraZoom: 1.04,
  },
  "zack-explainers": {
    label: "Zack-Style Fast Explainer",
    accentColor: "#38BDF8",
    captionColor: "#FFFFFF",
    captionHighlight: "#FACC15",
    captionBg: "rgba(2, 6, 23, 0.0)",
    vignetteStrength: 0.3,
    fontFamily: "'Segoe UI', 'Arial Black', system-ui, sans-serif",
    defaultCameraZoom: 1.07,
  },
  "life-stories": {
    label: "English Life Stories",
    accentColor: "#F59E0B",
    captionColor: "#FFFFFF",
    captionHighlight: "#FDE68A",
    captionBg: "rgba(15, 23, 42, 0.0)",
    vignetteStrength: 0.32,
    fontFamily: "'Segoe UI', 'Inter', system-ui, sans-serif",
    defaultCameraZoom: 1.05,
  },
};
