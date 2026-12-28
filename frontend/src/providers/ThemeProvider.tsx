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
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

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

function readCookieTheme(): PageThemeId | null {
  if (typeof document === "undefined") return null
  const prefix = `${THEME_STORAGE_KEY}=`
  const parts = document.cookie.split(";")
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.startsWith(prefix)) {
      const value = decodeURIComponent(trimmed.slice(prefix.length))
      if (isValidPageTheme(value)) return value
    }
  }
  return null
}

function writeThemePersistence(themeId: PageThemeId) {
  if (typeof document !== "undefined") {
    document.cookie = `${THEME_STORAGE_KEY}=${encodeURIComponent(themeId)}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeId)
    } catch {
      // Ignore storage write errors in restricted contexts.
    }
  }
}

function getClientThemeSnapshot(): PageThemeId {
  const cookieTheme = readCookieTheme()
  if (cookieTheme) return cookieTheme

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

  if (typeof document !== "undefined") {
    const domTheme = document.documentElement.dataset.theme
    if (isValidPageTheme(domTheme)) {
      return domTheme
    }
  }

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

export function ThemeProvider({
  children,
  initialTheme = DEFAULT_PAGE_THEME,
}: {
  children: ReactNode
  initialTheme?: PageThemeId
}) {
  const getServerThemeSnapshot = useCallback(
    () => initialTheme,
    [initialTheme]
  )

  const theme = useSyncExternalStore(
    subscribeThemeStore,
    getClientThemeSnapshot,
    getServerThemeSnapshot
  )

  useEffect(() => {
    applyThemeToDocument(theme)
    if (!readCookieTheme() && theme !== DEFAULT_PAGE_THEME) {
      writeThemePersistence(theme)
    }
  }, [theme])

  const setTheme = useCallback((nextTheme: PageThemeId) => {
    applyThemeToDocument(nextTheme)
    writeThemePersistence(nextTheme)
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
