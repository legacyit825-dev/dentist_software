export const SUPPORTED_LOCALES = ["es", "en"] as const

export type AppLocale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: AppLocale = "en"

export const LOCALE_COOKIE_NAME = "NEXT_LOCALE"

export function isSupportedLocale(value: string | undefined): value is AppLocale {
  return value === "es" || value === "en"
}
