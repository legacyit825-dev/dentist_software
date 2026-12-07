"use server"

import { cookies } from "next/headers"

import { isSupportedLocale, LOCALE_COOKIE_NAME, type AppLocale } from "./config"

export async function setLocaleAction(locale: AppLocale) {
  if (!isSupportedLocale(locale)) return

  const cookieStore = await cookies()
  cookieStore.set(LOCALE_COOKIE_NAME, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  })
}
