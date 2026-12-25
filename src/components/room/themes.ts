export type PenthouseTheme = "artdeco" | "tron";

export interface ThemeConfig {
  id: PenthouseTheme;
  label: string;
  dot: string;
  accent: string;
  accentSecondary: string;
  bgBase: string;
  hudBorder: string;
  hudText: string;
  hudActiveBg: string;
  modalBg: string;
  modalHeaderBg: string;
  modalBorder: string;
  modalHeaderBorder: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  // Tron: Uprising 2.5D/3D cel-shading palette
  facetTop: string;
  facetSide: string;
  shadowSplit: string;
  rimHighlight: string;
  castShadow: string;
}

export const themeOrder: PenthouseTheme[] = ["artdeco", "tron"];

export const themes: Record<PenthouseTheme, ThemeConfig> = {
  artdeco: {
    id: "artdeco",
    label: "Art Deco",
    dot: "#f2d692",
    accent: "#f2d692",
    accentSecondary: "#5cc4ab",
    bgBase: "#070b12",
    hudBorder: "border-[#d8b36a]/40",
    hudText: "text-[#f5ebd6]",
    hudActiveBg: "bg-[#261f13]",
    modalBg: "bg-[#0c1016]",
    modalHeaderBg: "bg-[#131922]",
    modalBorder: "border-[#8a6a32]/75",
    modalHeaderBorder: "border-[#3f331e]",
    badgeBg: "bg-[#231d14]",
    badgeBorder: "border-[#6e5529]",
    badgeText: "text-[#f2d692]",
    facetTop: "#33281d",
    facetSide: "#0b0f16",
    shadowSplit: "rgba(4, 7, 12, 0.56)",
    rimHighlight: "#f7e2ab",
    castShadow: "rgba(3, 5, 10, 0.62)",
  },
  tron: {
    id: "tron",
    label: "Tron",
    dot: "#00f0ff",
    accent: "#00f0ff",
    accentSecondary: "#ff6a00",
    bgBase: "#010408",
    hudBorder: "border-[#00f0ff]/55",
    hudText: "text-[#e0fbff]",
    hudActiveBg: "bg-[#032630]",
    modalBg: "bg-[#02080f]",
    modalHeaderBg: "bg-[#04101c]",
    modalBorder: "border-[#00f0ff]/50",
    modalHeaderBorder: "border-[#00f0ff]/25",
    badgeBg: "bg-[#03212b]",
    badgeBorder: "border-[#00f0ff]/45",
    badgeText: "text-[#00f0ff]",
    facetTop: "#062130",
    facetSide: "#01060c",
    shadowSplit: "rgba(0, 10, 18, 0.64)",
    rimHighlight: "#8bf8ff",
    castShadow: "rgba(0, 3, 8, 0.72)",
  },
};
