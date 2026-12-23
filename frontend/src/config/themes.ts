export type PageThemeId =
  | "teal"
  | "ocean"
  | "sage"
  | "indigo"
  | "amber"
  | "rose"
  | "plum"
  | "midnight"
  | "obsidian"
  | "evergreen"
  | "nordic"
  | "ember"
  | "crimson"
  | "amethyst"

export interface PageThemeOption {
  id: PageThemeId
  isDark: boolean
  preview: {
    primary: string
    secondary: string
    tertiary: string
    background: string
    card: string
    border: string
    neutral: string
  }
}

export const DEFAULT_PAGE_THEME: PageThemeId = "teal"
export const THEME_STORAGE_KEY = "dentora_page_theme"

export const PAGE_THEMES: PageThemeOption[] = [
  {
    id: "teal",
    isDark: false,
    preview: {
      primary: "#087E8B",
      secondary: "#16324F",
      tertiary: "#DFF5F5",
      background: "#F8FAFC",
      card: "#FFFFFF",
      border: "#E2E8F0",
      neutral: "#64748B",
    },
  },
  {
    id: "ocean",
    isDark: false,
    preview: {
      primary: "#0284C7",
      secondary: "#0F172A",
      tertiary: "#E0F2FE",
      background: "#F8FAFC",
      card: "#FFFFFF",
      border: "#DCE6F2",
      neutral: "#475569",
    },
  },
  {
    id: "sage",
    isDark: false,
    preview: {
      primary: "#0D7A5F",
      secondary: "#14332B",
      tertiary: "#DDF3EC",
      background: "#F7FAF8",
      card: "#FFFFFF",
      border: "#D7E7DF",
      neutral: "#526A61",
    },
  },
  {
    id: "indigo",
    isDark: false,
    preview: {
      primary: "#4338CA",
      secondary: "#1E1B4B",
      tertiary: "#E0E7FF",
      background: "#F8F9FC",
      card: "#FFFFFF",
      border: "#DFE3F0",
      neutral: "#5B647A",
    },
  },
  {
    id: "amber",
    isDark: false,
    preview: {
      primary: "#B45309",
      secondary: "#292524",
      tertiary: "#FEF3C7",
      background: "#FCFBF8",
      card: "#FFFFFF",
      border: "#EDE4D3",
      neutral: "#78716C",
    },
  },
  {
    id: "rose",
    isDark: false,
    preview: {
      primary: "#BE123C",
      secondary: "#2D1722",
      tertiary: "#FFE4E6",
      background: "#FDF9FA",
      card: "#FFFFFF",
      border: "#F1DCE2",
      neutral: "#6D5560",
    },
  },
  {
    id: "plum",
    isDark: false,
    preview: {
      primary: "#7E22CE",
      secondary: "#2E1065",
      tertiary: "#F3E8FF",
      background: "#FAF9FC",
      card: "#FFFFFF",
      border: "#E6DDF2",
      neutral: "#645A75",
    },
  },
  {
    id: "midnight",
    isDark: true,
    preview: {
      primary: "#0D9488",
      secondary: "#F1F5F9",
      tertiary: "#13363B",
      background: "#0B131E",
      card: "#111C2D",
      border: "#1E324A",
      neutral: "#94A3B8",
    },
  },
  {
    id: "obsidian",
    isDark: true,
    preview: {
      primary: "#0284C7",
      secondary: "#F1F5F9",
      tertiary: "#122B3F",
      background: "#0C0F14",
      card: "#141922",
      border: "#232B38",
      neutral: "#94A3B8",
    },
  },
  {
    id: "evergreen",
    isDark: true,
    preview: {
      primary: "#059669",
      secondary: "#ECFDF5",
      tertiary: "#113328",
      background: "#0A1411",
      card: "#10201B",
      border: "#1E3A30",
      neutral: "#94B3A8",
    },
  },
  {
    id: "nordic",
    isDark: true,
    preview: {
      primary: "#4F46E5",
      secondary: "#EEF2FF",
      tertiary: "#1E2347",
      background: "#0E1020",
      card: "#161A31",
      border: "#272D52",
      neutral: "#9BA3C7",
    },
  },
  {
    id: "ember",
    isDark: true,
    preview: {
      primary: "#D97706",
      secondary: "#FAF5F0",
      tertiary: "#3A2710",
      background: "#13100E",
      card: "#1C1714",
      border: "#342B24",
      neutral: "#B3A69A",
    },
  },
  {
    id: "crimson",
    isDark: true,
    preview: {
      primary: "#E11D48",
      secondary: "#FDF2F4",
      tertiary: "#3F1522",
      background: "#140D11",
      card: "#1E1319",
      border: "#38212C",
      neutral: "#B89CA7",
    },
  },
  {
    id: "amethyst",
    isDark: true,
    preview: {
      primary: "#9333EA",
      secondary: "#F5F3FF",
      tertiary: "#2E1A47",
      background: "#110D18",
      card: "#1A1426",
      border: "#312647",
      neutral: "#AA9EC2",
    },
  },
]

export function isValidPageTheme(value: unknown): value is PageThemeId {
  return (
    typeof value === "string" &&
    PAGE_THEMES.some((item) => item.id === value)
  )
}

export function getPageThemeOption(id: PageThemeId): PageThemeOption {
  return (
    PAGE_THEMES.find((item) => item.id === id) ?? PAGE_THEMES[0]
  )
}
