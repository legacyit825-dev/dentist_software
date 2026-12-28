"use client"

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ArrowRight,
  Building2,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { cn } from "cn"

import { Magnetic } from "@/components/animations/Magnetic"
import { SaasLogo } from "@/components/marketing/SaasLogo"
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher"
import { Badge } from "@/components/ui/badge"
import { MOTION_CONFIG, scaledDuration } from "@/config/motion"
import { ROLE_METADATA } from "@/config/roles"
import { MARKETING_NAV_LINKS } from "@/data/marketingData"
import { gsap, useGSAP } from "@/lib/gsap"
import { useAuth } from "@/providers/AuthProvider"

function getUserInitials(name: string, email: string): string {
  const source = name.trim() || email.trim()
  const parts = source.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function SaasNavbar() {
  const pathname = usePathname()
  const router = useRouter()
  const tNav = useTranslations("SaasNav")
  const tBrand = useTranslations("SaasBrand")
  const { session, activeClinic, isHydrated, logout } = useAuth()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const mobileDrawerRef = useRef<HTMLDivElement>(null)
  const profileDropdownRef = useRef<HTMLDivElement>(null)
  const profileMenuPanelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 10)
    }
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  // Calm slide-in on mount (keeps opacity at 1 so navigation is never hidden)
  useGSAP(
    () => {
      const header = headerRef.current
      if (!header) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        gsap.fromTo(
          header,
          { y: -10, opacity: 1 },
          {
            y: 0,
            opacity: 1,
            duration: scaledDuration(0.42),
            ease: MOTION_CONFIG.eases.out,
            clearProps: "opacity,transform",
          }
        )
      })
    },
    { scope: headerRef }
  )

  // Mobile drawer GSAP stagger timeline
  useGSAP(
    () => {
      const drawer = mobileDrawerRef.current
      if (!drawer || !mobileMenuOpen) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        const items = drawer.querySelectorAll("[data-mobile-nav-item]")
        const tl = gsap.timeline()
        tl.fromTo(
          drawer,
          { opacity: 0, y: -8 },
          {
            opacity: 1,
            y: 0,
            duration: scaledDuration(0.28),
            ease: MOTION_CONFIG.eases.out,
            clearProps: "transform",
          }
        )
        if (items.length > 0) {
          tl.fromTo(
            items,
            { opacity: 0, x: -8 },
            {
              opacity: 1,
              x: 0,
              duration: scaledDuration(0.24),
              stagger: 0.04,
              ease: MOTION_CONFIG.eases.out,
              clearProps: "transform",
            },
            "-=0.14"
          )
        }
      })
    },
    { scope: headerRef, dependencies: [mobileMenuOpen] }
  )

  // Desktop profile menu entrance
  useGSAP(
    () => {
      const menu = profileMenuPanelRef.current
      if (!menu || !profileMenuOpen) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        gsap.fromTo(
          menu,
          { opacity: 0, y: -6, scale: 0.98 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: scaledDuration(0.22),
            ease: MOTION_CONFIG.eases.out,
            clearProps: "transform",
          }
        )
      })
    },
    { scope: headerRef, dependencies: [profileMenuOpen] }
  )

  useEffect(() => {
    if (!profileMenuOpen) return
    function handleOutsideClick(event: MouseEvent) {
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false)
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", handleOutsideClick)
    document.addEventListener("keydown", handleEscape)
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [profileMenuOpen])

  function handleLogoClick(event: ReactMouseEvent<HTMLAnchorElement>) {
    setMobileMenuOpen(false)
    setProfileMenuOpen(false)

    if (pathname !== "/") return

    event.preventDefault()
    if (window.location.hash) {
      window.history.replaceState(null, "", "/")
    }

    const reduced = window.matchMedia(MOTION_CONFIG.media.reducedMotion).matches
    if (reduced) {
      window.scrollTo({ top: 0, behavior: "auto" })
      return
    }
    if (window.__lenis) {
      window.__lenis.scrollTo(0, { duration: 0.9 })
      return
    }
    gsap.to(window, {
      scrollTo: { y: 0 },
      duration: 0.85,
      ease: MOTION_CONFIG.eases.out,
    })
  }

  function handleAnchorClick(
    event: ReactMouseEvent<HTMLAnchorElement>,
    href: string
  ) {
    if (!href.startsWith("#")) return
    if (pathname !== "/") return
    const target = document.querySelector(href)
    if (!target) return
    event.preventDefault()
    setMobileMenuOpen(false)

    const reduced = window.matchMedia(MOTION_CONFIG.media.reducedMotion).matches
    if (reduced) {
      target.scrollIntoView({ behavior: "auto" })
      return
    }
    if (window.__lenis) {
      window.__lenis.scrollTo(target as HTMLElement, { offset: -72, duration: 1.0 })
      return
    }
    gsap.to(window, {
      scrollTo: { y: target, offsetY: 72 },
      duration: 0.85,
      ease: MOTION_CONFIG.eases.out,
    })
  }

  async function handleLogout() {
    setProfileMenuOpen(false)
    setMobileMenuOpen(false)
    await logout()
    router.refresh()
  }

  const roleLabel = session?.activeRole
    ? ROLE_METADATA[session.activeRole].shortLabel
    : session?.backendRole?.name ?? "Clinic Member"
  const initials = session ? getUserInitials(session.fullName, session.email) : ""

  return (
    <header
      ref={headerRef}
      className={cn(
        "sticky top-0 z-40 w-full border-b border-[#E2E8F0] transition-[background-color,box-shadow,border-color] duration-300",
        scrolled
          ? "bg-white/90 shadow-sm backdrop-blur-md"
          : "bg-white shadow-none"
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 transition-[height] duration-300 sm:px-6 lg:px-8",
          scrolled ? "h-16" : "h-18"
        )}
      >
        <Link
          href="/"
          onClick={handleLogoClick}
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
          {MARKETING_NAV_LINKS.map((item) => {
            const isHash = item.href.startsWith("#")
            const resolvedHref = isHash
              ? pathname === "/"
                ? item.href
                : `/${item.href}`
              : item.href
            const isActive = !isHash && pathname === item.href

            if (!isHash || pathname !== "/") {
              return (
                <Link
                  key={item.id}
                  href={resolvedHref}
                  className={cn(
                    "group relative rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors hover:text-[#087E8B]",
                    isActive ? "text-[#087E8B]" : "text-[#16324F]"
                  )}
                >
                  <span>{tNav(item.key)}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute inset-x-3.5 bottom-1.5 h-[2px] origin-left rounded-full bg-[#087E8B] transition-transform duration-300 ease-out motion-reduce:transition-none",
                      isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    )}
                  />
                </Link>
              )
            }

            return (
              <a
                key={item.id}
                href={resolvedHref}
                onClick={(e) => handleAnchorClick(e, item.href)}
                className="group relative rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap text-[#16324F] transition-colors hover:text-[#087E8B]"
              >
                <span>{tNav(item.key)}</span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3.5 bottom-1.5 h-[2px] origin-left scale-x-0 rounded-full bg-[#087E8B] transition-transform duration-300 ease-out group-hover:scale-x-100 motion-reduce:transition-none"
                />
              </a>
            )
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <LanguageSwitcher />

          {!isHydrated ? (
            <div
              className="h-10 w-44 animate-pulse rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]"
              aria-hidden="true"
            />
          ) : session ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#087E8B] px-4 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#087E8B]/90"
              >
                <LayoutDashboard className="size-4" />
                <span>{tNav("openDashboard")}</span>
              </Link>

              <div className="relative" ref={profileDropdownRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label={tNav("profileMenuAria")}
                  className="inline-flex h-10 items-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-left transition-colors hover:border-[#087E8B]/40 hover:bg-[#F8FAFC]"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#DFF5F5] text-xs font-semibold text-[#087E8B]">
                    {initials}
                  </span>
                  <span className="hidden max-w-[140px] leading-tight xl:block">
                    <span className="block truncate text-xs font-semibold text-[#16324F]">
                      {session.fullName}
                    </span>
                    <span className="block truncate text-[11px] text-[#64748B]">
                      {roleLabel}
                    </span>
                  </span>
                  <ChevronDown className="size-4 text-[#64748B]" />
                </button>

                {profileMenuOpen ? (
                  <div
                    ref={profileMenuPanelRef}
                    role="menu"
                    className="absolute right-0 mt-2 w-72 rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-lg"
                  >
                    <div className="rounded-lg bg-[#F8FAFC] p-3">
                      <p className="text-[11px] font-medium text-[#64748B]">
                        {tNav("signedInAs")}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-semibold text-[#16324F]">
                        {session.fullName}
                      </p>
                      <p className="truncate text-xs text-[#64748B]">
                        {session.email}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge>{roleLabel}</Badge>
                        {activeClinic ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#16324F]">
                            <Building2 className="size-3 text-[#087E8B]" />
                            {activeClinic.name}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-2 space-y-1">
                      <Link
                        href="/dashboard"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#16324F] transition-colors hover:bg-[#DFF5F5]/60 hover:text-[#087E8B]"
                      >
                        <LayoutDashboard className="size-4 text-[#087E8B]" />
                        <span>{tNav("openDashboard")}</span>
                      </Link>
                      <Link
                        href="/dashboard/account"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#16324F] transition-colors hover:bg-[#DFF5F5]/60 hover:text-[#087E8B]"
                      >
                        <User className="size-4 text-[#087E8B]" />
                        <span>Account &amp; Password</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleLogout()}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#16324F] transition-colors hover:bg-[#F8FAFC] hover:text-[#087E8B]"
                      >
                        <LogOut className="size-4 text-[#64748B]" />
                        <span>{tNav("signOut")}</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-4 text-sm font-medium whitespace-nowrap text-[#16324F] transition-colors hover:border-[#087E8B]/40 hover:bg-[#DFF5F5]/60 hover:text-[#087E8B]"
              >
                {tNav("login")}
              </Link>
              <Magnetic>
                <Link
                  href="/register-clinic"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#087E8B] px-4 text-sm font-medium whitespace-nowrap text-white transition-all duration-200 hover:bg-[#087E8B]/90 active:scale-[0.98]"
                >
                  <span>{tNav("getStarted")}</span>
                  <ArrowRight className="size-4" />
                </Link>
              </Magnetic>
            </>
          )}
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
          ref={mobileDrawerRef}
          className="border-t border-[#E2E8F0] bg-white px-4 py-4 lg:hidden"
        >
          <nav className="flex flex-col gap-1" aria-label={tNav("ariaMobile")}>
            {MARKETING_NAV_LINKS.map((item) => {
              const isHash = item.href.startsWith("#")
              const resolvedHref = isHash
                ? pathname === "/"
                  ? item.href
                  : `/${item.href}`
                : item.href
              const isActive = !isHash && pathname === item.href

              if (!isHash || pathname !== "/") {
                return (
                  <Link
                    key={item.id}
                    href={resolvedHref}
                    data-mobile-nav-item
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors hover:bg-[#F8FAFC] hover:text-[#087E8B]",
                      isActive ? "bg-[#DFF5F5]/60 text-[#087E8B]" : "text-[#16324F]"
                    )}
                  >
                    {tNav(item.key)}
                  </Link>
                )
              }

              return (
                <a
                  key={item.id}
                  href={resolvedHref}
                  data-mobile-nav-item
                  onClick={(e) => {
                    handleAnchorClick(e, item.href)
                    setMobileMenuOpen(false)
                  }}
                  className="rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#16324F] transition-colors hover:bg-[#F8FAFC] hover:text-[#087E8B]"
                >
                  {tNav(item.key)}
                </a>
              )
            })}
          </nav>

          {!isHydrated ? (
            <div className="mt-4 h-12 animate-pulse rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]" />
          ) : session ? (
            <div className="mt-4 space-y-3 border-t border-[#E2E8F0] pt-4">
              <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#DFF5F5] text-xs font-semibold text-[#087E8B]">
                  {initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#16324F]">
                    {session.fullName}
                  </p>
                  <p className="truncate text-xs text-[#64748B]">
                    {session.email} · {roleLabel}
                  </p>
                  {activeClinic ? (
                    <p className="truncate text-[11px] font-medium text-[#087E8B]">
                      {activeClinic.name}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
                >
                  <LayoutDashboard className="size-4" />
                  <span>{tNav("openDashboard")}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white text-sm font-medium text-[#16324F] hover:bg-[#F8FAFC]"
                >
                  <LogOut className="size-4 text-[#64748B]" />
                  <span>{tNav("signOut")}</span>
                </button>
              </div>
            </div>
          ) : (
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
          )}
        </div>
      ) : null}
    </header>
  )
}
