import type { Metadata } from "next"
import type { ReactNode } from "react"
import { NextIntlClientProvider } from "next-intl"
import { getLocale, getMessages, getTranslations } from "next-intl/server"

import { LenisClientWrapper } from "@/components/animations/LenisClientWrapper"
import { PAGE_THEMES, THEME_STORAGE_KEY } from "@/config/themes"
import { AuthProvider } from "@/providers/AuthProvider"
import { QueryProvider } from "@/providers/QueryProvider"
import { ThemeProvider } from "@/providers/ThemeProvider"

import "./globals.css"

const VALID_THEME_IDS = PAGE_THEMES.map((item) => item.id)
const DARK_THEME_IDS = PAGE_THEMES.filter((item) => item.isDark).map(
  (item) => item.id
)

const THEME_INIT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var t=localStorage.getItem(k);var v=${JSON.stringify(VALID_THEME_IDS)};var d=${JSON.stringify(DARK_THEME_IDS)};var a=v.indexOf(t)!==-1?t:'teal';var dark=d.indexOf(a)!==-1;var r=document.documentElement;r.dataset.theme=a;r.dataset.themeMode=dark?'dark':'light';if(dark){r.classList.add('dark');r.style.colorScheme='dark';}else{r.classList.remove('dark');r.style.colorScheme='light';}}catch(e){}})();`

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

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider>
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
