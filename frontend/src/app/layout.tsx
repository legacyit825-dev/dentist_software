import type { Metadata } from "next"
import type { ReactNode } from "react"
import { cookies } from "next/headers"
import { NextIntlClientProvider } from "next-intl"
import { getLocale, getMessages, getTranslations } from "next-intl/server"

import { LenisClientWrapper } from "@/components/animations/LenisClientWrapper"
import {
  DEFAULT_PAGE_THEME,
  getPageThemeOption,
  isValidPageTheme,
  THEME_STORAGE_KEY,
} from "@/config/themes"
import { AuthProvider } from "@/providers/AuthProvider"
import { QueryProvider } from "@/providers/QueryProvider"
import { ThemeProvider } from "@/providers/ThemeProvider"

import "./globals.css"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata")
  return {
    title: {
      default: t("titleDefault"),
      template: t("titleTemplate"),
    },
    description: t("layoutDescription"),
    openGraph: {
      title: t("titleDefault"),
      description: t("layoutDescription"),
      type: "website",
    },
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const locale = await getLocale()
  const messages = await getMessages()
  const cookieStore = await cookies()
  const cookieTheme = cookieStore.get(THEME_STORAGE_KEY)?.value
  const initialTheme = isValidPageTheme(cookieTheme)
    ? cookieTheme
    : DEFAULT_PAGE_THEME
  const initialOption = getPageThemeOption(initialTheme)

  return (
    <html
      lang={locale}
      data-theme={initialTheme}
      data-theme-mode={initialOption.isDark ? "dark" : "light"}
      className={initialOption.isDark ? "dark" : undefined}
      style={{ colorScheme: initialOption.isDark ? "dark" : "light" }}
      suppressHydrationWarning
    >
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider initialTheme={initialTheme}>
            <QueryProvider>
              <AuthProvider>
                <LenisClientWrapper>{children}</LenisClientWrapper>
              </AuthProvider>
            </QueryProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
