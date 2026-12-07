"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, Menu, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "cn"

import { SaasLogo } from "@/components/marketing/SaasLogo"
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher"
import { MARKETING_NAV_LINKS } from "@/data/marketingData"

export function SaasNavbar() {
  const tNav = useTranslations("SaasNav")
  const tBrand = useTranslations("SaasBrand")

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 10)
    }
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b border-[#E2E8F0] bg-white transition-shadow duration-200",
        scrolled ? "shadow-sm" : "shadow-none"
      )}
    >
      <div className="mx-auto flex h-18 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="rounded-md focus-visible:outline-2 focus-visible:outline-[#087E8B]"
          aria-label={tBrand("homeAria")}
        >
          <SaasLogo />
        </Link>

        {/* Desktop navigation */}
        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label={tNav("ariaPrimary")}
        >
          {MARKETING_NAV_LINKS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className="rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap text-[#16324F] transition-colors hover:bg-[#F8FAFC] hover:text-[#087E8B]"
            >
              {tNav(item.key)}
            </a>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <LanguageSwitcher />
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-4 text-sm font-medium whitespace-nowrap text-[#16324F] transition-colors hover:border-[#087E8B]/40 hover:bg-[#DFF5F5]/60 hover:text-[#087E8B]"
          >
            {tNav("login")}
          </Link>
          <Link
            href="/register-clinic"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#087E8B] px-4 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#087E8B]/90"
          >
            <span>{tNav("getStarted")}</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="saas-mobile-nav"
            aria-label={mobileMenuOpen ? tNav("closeMenu") : tNav("openMenu")}
            className="inline-flex size-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#16324F] transition-colors hover:bg-[#F8FAFC]"
          >
            {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          id="saas-mobile-nav"
          className="border-t border-[#E2E8F0] bg-white px-4 py-4 lg:hidden"
        >
          <nav className="flex flex-col gap-1" aria-label={tNav("ariaMobile")}>
            {MARKETING_NAV_LINKS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#16324F] transition-colors hover:bg-[#F8FAFC] hover:text-[#087E8B]"
              >
                {tNav(item.key)}
              </a>
            ))}
          </nav>

          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#E2E8F0] pt-4">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-sm font-medium text-[#16324F] hover:bg-[#F8FAFC]"
            >
              {tNav("login")}
            </Link>
            <Link
              href="/register-clinic"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
            >
              {tNav("getStarted")}
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  )
}
