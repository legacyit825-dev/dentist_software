"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react"

import {
  DEFAULT_PAGE_THEME,
  getPageThemeOption,
  isValidPageTheme,
  PAGE_THEMES,
  THEME_STORAGE_KEY,
  type PageThemeId,
  type PageThemeOption,
} from "@/config/themes"

interface ThemeContextValue {
  theme: PageThemeId
  activeTheme: PageThemeOption
  themes: PageThemeOption[]
  setTheme: (nextTheme: PageThemeId) => void
  resetTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
const themeListeners = new Set<() => void>()

function emitThemeChange() {
  themeListeners.forEach((listener) => listener())
}

function subscribeThemeStore(listener: () => void): () => void {
  themeListeners.add(listener)
  if (typeof window === "undefined") {
    return () => {
      themeListeners.delete(listener)
    }
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      emitThemeChange()
    }
  }
  window.addEventListener("storage", handleStorage)
  return () => {
    themeListeners.delete(listener)
    window.removeEventListener("storage", handleStorage)
  }
}

function getClientThemeSnapshot(): PageThemeId {
  if (typeof document !== "undefined") {
    const domTheme = document.documentElement.dataset.theme
    if (isValidPageTheme(domTheme)) {
      return domTheme
    }
  }
  if (typeof window !== "undefined") {
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
      if (isValidPageTheme(stored)) {
        return stored
      }
    } catch {
      // Ignore storage read errors in restricted contexts.
    }
  }
  return DEFAULT_PAGE_THEME
}

function getServerThemeSnapshot(): PageThemeId {
  return DEFAULT_PAGE_THEME
}

function applyThemeToDocument(themeId: PageThemeId) {
  if (typeof document === "undefined") return
  const option = getPageThemeOption(themeId)
  const root = document.documentElement
  root.dataset.theme = themeId
  root.dataset.themeMode = option.isDark ? "dark" : "light"
  root.classList.toggle("dark", option.isDark)
  root.style.colorScheme = option.isDark ? "dark" : "light"
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(
    subscribeThemeStore,
    getClientThemeSnapshot,
    getServerThemeSnapshot
  )

  useEffect(() => {
    applyThemeToDocument(theme)
  }, [theme])

  const setTheme = useCallback((nextTheme: PageThemeId) => {
    applyThemeToDocument(nextTheme)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
    } catch {
      // Ignore storage write errors in restricted contexts.
    }
    emitThemeChange()
  }, [])

  const resetTheme = useCallback(() => {
    setTheme(DEFAULT_PAGE_THEME)
  }, [setTheme])

  const activeTheme = getPageThemeOption(theme)

  return (
    <ThemeContext.Provider
      value={{
        theme,
        activeTheme,
        themes: PAGE_THEMES,
        setTheme,
        resetTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error("useTheme must be used inside ThemeProvider")
  }
  return ctx
}
