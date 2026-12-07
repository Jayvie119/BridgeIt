/** Kamino-inspired dark design tokens (design.md §2). */
import { Platform, type TextStyle } from "react-native";

export const colors = {
  bgCanvas: "#0B0E14",
  bgSidebar: "#0E121A",
  bgSurface: "#131823",
  bgSurfaceElevated: "#19202E",
  bgSubtle: "#0F131C",
  bgKeycap: "#1E2636",

  borderSubtle: "#1F2737",
  borderStrong: "#2E3A4F",
  borderRow: "#1E2636",
  borderAccent: "rgba(96, 165, 250, 0.28)",

  inkPrimary: "#F8FAFC",
  inkBody: "#E2E8F0",
  inkSoft: "#CBD5E1",
  inkSecondary: "#94A3B8",
  inkMuted: "#64748B",
  inkGutter: "#475569",
  inkInverted: "#0B0E14",

  brandBlue: "#2563EB",
  brandBlueMid: "#3B82F6",
  brandBlueLight: "#60A5FA",

  ctaPrimaryBg: "#FFFFFF",
  ctaPrimaryText: "#0B0E14",
  ctaSecondaryBg: "rgba(255, 255, 255, 0.06)",
  ctaSecondaryBorder: "rgba(255, 255, 255, 0.12)",
  ctaSecondaryText: "#F8FAFC",
  badgeOnGradient: "rgba(255, 255, 255, 0.10)",
  scrim: "rgba(5, 7, 11, 0.72)",

  safe: "#22C55E",
  safeText: "#4ADE80",
  safeBg: "rgba(21, 128, 61, 0.16)",
  safeBorder: "rgba(34, 197, 94, 0.35)",

  trap: "#EF4444",
  trapText: "#F87171",
  trapBg: "rgba(185, 28, 28, 0.18)",
  trapBorder: "rgba(239, 68, 68, 0.38)",

  warn: "#F59E0B",
  warnText: "#FBBF24",
  warnBg: "rgba(180, 83, 9, 0.18)",
  warnBorder: "rgba(245, 158, 11, 0.38)",
  queueChipBg: "rgba(245, 158, 11, 0.16)",

  chainA1: "#6366F1",
  chainA1Text: "#818CF8",
  chainA1Bg: "rgba(99, 102, 241, 0.14)",
  chainA1Border: "rgba(99, 102, 241, 0.35)",

  chainA2: "#38BDF8",
  chainA2Bg: "rgba(56, 189, 248, 0.14)",
  chainA2Border: "rgba(56, 189, 248, 0.35)",

  frameActiveBg: "#1D4ED8",
  frameActiveBorder: "#60A5FA",
  frameActiveText: "#FFFFFF",

  frameSuspendedBg: "rgba(217, 119, 6, 0.22)",
  frameSuspendedBorder: "#F59E0B",
  frameSuspendedText: "#FCD34D",

  frameBottomBg: "#1E2533",
  frameBottomBorder: "#334155",
  frameBottomText: "#94A3B8",
} as const;

/** Hero card gradients: start, middle, end. */
export const gradients = {
  safe: ["#141C2B", "#172A54", "#1E40AF"],
  violation: ["#131823", "#3F1219", "#991B1B"],
  parseError: ["#131823", "#3B260E", "#B45309"],
} as const;

export const heroBorders = {
  safe: "rgba(96, 165, 250, 0.25)",
  violation: "rgba(248, 113, 113, 0.3)",
  parseError: "rgba(251, 191, 36, 0.3)",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

export const radii = { sm: 6, md: 8, lg: 12, xl: 16, pill: 999 } as const;

export const layout = {
  wideBreakpoint: 768,
  railWidth: 76,
  utilityBarHeight: 56,
  mobileHeaderHeight: 52,
  tabBarHeight: 64,
  contentMaxWidth: 1120,
  touchTarget: 44,
} as const;

export const monoFont: string = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
});

export const tabular: TextStyle = { fontVariant: ["tabular-nums"] };

export const typography = {
  displayHero: { fontSize: 26, lineHeight: 32, fontWeight: "700", letterSpacing: -0.4 },
  metricLarge: { fontSize: 22, lineHeight: 28, fontWeight: "700", letterSpacing: -0.3, fontVariant: ["tabular-nums"] },
  headingSection: { fontSize: 16, lineHeight: 22, fontWeight: "600", letterSpacing: -0.2 },
  cardTitle: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
  bodyDefault: { fontSize: 13, lineHeight: 19, fontWeight: "400" },
  labelMicro: { fontSize: 11, lineHeight: 14, fontWeight: "600", letterSpacing: 0.6, textTransform: "uppercase" },
  codeTrace: { fontFamily: monoFont, fontSize: 13, lineHeight: 20, fontWeight: "500", fontVariant: ["tabular-nums"] },
  codeTabular: { fontFamily: monoFont, fontSize: 12, lineHeight: 16, fontWeight: "700", letterSpacing: 0.2, fontVariant: ["tabular-nums"] },
} satisfies Record<string, TextStyle>;

export const card = {
  backgroundColor: colors.bgSurface,
  borderWidth: 1,
  borderColor: colors.borderSubtle,
  borderRadius: radii.xl,
  padding: spacing.lg,
} as const;
