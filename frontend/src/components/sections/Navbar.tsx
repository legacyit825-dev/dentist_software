"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Calendar, Menu, Phone, X } from "lucide-react"
import { cn } from "cn"

import { ClinicLogo } from "@/components/shared/ClinicLogo"
import { Button } from "@/components/ui/button"
import { CLINIC_INFO, NAV_ITEMS } from "@/data/clinicData"
import { useClinicModal } from "@/providers/ClinicModalProvider"

interface NavbarProps {
  onBookAppointment?: () => void
}

export function Navbar({ onBookAppointment }: NavbarProps) {
  const { openAppointment } = useClinicModal()
  const handleBookClick = onBookAppointment ?? (() => openAppointment())
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState("home")
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 12)
    }
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    )
    if (sections.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id)
          }
        }
      },
      {
        rootMargin: "-30% 0px -55% 0px",
        threshold: 0.05,
      }
    )

    for (const section of sections) {
      observer.observe(section)
    }

    return () => observer.disconnect()
  }, [])

  function handleNavClick() {
    setMobileMenuOpen(false)
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b border-[#E2E8F0] bg-white transition-shadow duration-200",
        scrolled ? "shadow-sm" : "shadow-none"
      )}
    >
      <div className="mx-auto flex h-18 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/#home"
          className="rounded-md focus-visible:outline-2 focus-visible:outline-[#087E8B]"
          aria-label={`${CLINIC_INFO.name} Home`}
        >
          <ClinicLogo />
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id
            return (
              <a
                key={item.id}
                href={item.href}
                className={cn(
                  "rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-[#DFF5F5] text-[#087E8B]"
                    : "text-[#16324F] hover:bg-[#F8FAFC] hover:text-[#087E8B]"
                )}
              >
                {item.label}
              </a>
            )
          })}
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          <a
            href={`tel:${CLINIC_INFO.phone.replace(/[^+\d]/g, "")}`}
            className="hidden items-center gap-1.5 text-sm font-medium text-[#64748B] transition-colors hover:text-[#087E8B] lg:inline-flex"
          >
            <Phone className="size-4 text-[#087E8B]" />
            <span>{CLINIC_INFO.phone}</span>
          </a>
          <Button
            type="button"
            onClick={handleBookClick}
            className="h-10 rounded-lg bg-[#087E8B] px-4 text-sm font-medium text-white hover:bg-[#087E8B]/90"
          >
            <Calendar className="size-4" />
            <span>Book an Appointment</span>
          </Button>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#16324F] transition-colors hover:bg-[#F8FAFC] md:hidden"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen ? (
        <div
          id="mobile-navigation"
          className="border-t border-[#E2E8F0] bg-white px-4 py-4 md:hidden"
        >
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={handleNavClick}
                  className={cn(
                    "rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-[#DFF5F5] text-[#087E8B]"
                      : "text-[#16324F] hover:bg-[#F8FAFC] hover:text-[#087E8B]"
                  )}
                >
                  {item.label}
                </a>
              )
            })}
          </nav>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E2E8F0] pt-4">
            <a
              href={`tel:${CLINIC_INFO.phone.replace(/[^+\d]/g, "")}`}
              className="inline-flex items-center gap-2 px-1 text-sm font-medium text-[#64748B]"
            >
              <Phone className="size-4 text-[#087E8B]" />
              <span>{CLINIC_INFO.phone}</span>
            </a>
            <Button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false)
                handleBookClick()
              }}
              className="h-10 w-full rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
            >
              <Calendar className="size-4" />
              <span>Book an Appointment</span>
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  )
}
