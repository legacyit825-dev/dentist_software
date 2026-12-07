"use client"

import Link from "next/link"
import { Mail, MapPin, Phone } from "lucide-react"

import { ClinicLogo } from "@/components/shared/ClinicLogo"
import type { LegalDocType } from "@/components/shared/LegalDialog"
import { CLINIC_INFO, DENTAL_SERVICES, NAV_ITEMS } from "@/data/clinicData"
import { useClinicModal } from "@/providers/ClinicModalProvider"

interface FooterProps {
  onOpenLegal?: (docType: Exclude<LegalDocType, null>) => void
}

export function Footer({ onOpenLegal }: FooterProps) {
  const { openLegal } = useClinicModal()
  const handleOpenLegal = onOpenLegal ?? openLegal
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-[#16324F] text-white">
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Branding & description */}
          <div className="space-y-4 lg:col-span-4">
            <Link href="/#home" aria-label={`${CLINIC_INFO.name} Home`}>
              <ClinicLogo variant="light" />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-white/75">
              Providing reliable preventive, restorative, cosmetic, and orthodontic
              dental care in a calm, modern clinical setting.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Harborview Dental Clinic on Facebook"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white/85 transition-colors hover:border-[#087E8B] hover:bg-[#087E8B] hover:text-white"
              >
                Facebook
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Harborview Dental Clinic on Instagram"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white/85 transition-colors hover:border-[#087E8B] hover:bg-[#087E8B] hover:text-white"
              >
                Instagram
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Harborview Dental Clinic on LinkedIn"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-white/85 transition-colors hover:border-[#087E8B] hover:bg-[#087E8B] hover:text-white"
              >
                LinkedIn
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.href}
                    className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Services */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase">
              Dental Services
            </h3>
            <ul className="space-y-2.5 text-sm">
              {DENTAL_SERVICES.map((service) => (
                <li key={service.id}>
                  <a
                    href="#services"
                    className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                  >
                    {service.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact Details */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase">
              Contact Details
            </h3>
            <ul className="space-y-3 text-sm text-white/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-[#DFF5F5]" />
                <span>
                  {CLINIC_INFO.addressLine1}
                  <br />
                  {CLINIC_INFO.addressLine2}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="size-4 shrink-0 text-[#DFF5F5]" />
                <a
                  href={`tel:${CLINIC_INFO.phone.replace(/[^+\d]/g, "")}`}
                  className="transition-colors hover:text-[#DFF5F5]"
                >
                  {CLINIC_INFO.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="size-4 shrink-0 text-[#DFF5F5]" />
                <a
                  href={`mailto:${CLINIC_INFO.email}`}
                  className="break-all transition-colors hover:text-[#DFF5F5]"
                >
                  {CLINIC_INFO.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/70 sm:flex-row">
          <p>
            &copy; {currentYear} {CLINIC_INFO.name}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleOpenLegal("privacy")}
              className="transition-colors hover:text-white"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => handleOpenLegal("terms")}
              className="transition-colors hover:text-white"
            >
              Terms &amp; Conditions
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
