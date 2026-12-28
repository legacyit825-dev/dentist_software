"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Mail } from "lucide-react"
import { useTranslations } from "next-intl"

import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { SaasLogo } from "@/components/marketing/SaasLogo"
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useAuth } from "@/providers/AuthProvider"

type LegalDoc = "privacy" | "terms" | null

export function SaasFooter() {
  const t = useTranslations("SaasFooter")
  const tNav = useTranslations("SaasNav")
  const tBrand = useTranslations("SaasBrand")
  const tLegal = useTranslations("SaasLegal")
  const { session, isHydrated } = useAuth()
  const pathname = usePathname()
  const [legalDoc, setLegalDoc] = useState<LegalDoc>(null)

  const anchorPrefix = pathname === "/" ? "" : "/"

  const currentYear = new Date().getFullYear()
  const isPrivacy = legalDoc === "privacy"

  return (
    <footer className="bg-[#16324F] text-white">
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
        <StaggerGroup
          useBatch={false}
          stagger={0.07}
          y={16}
          className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12"
        >
          {/* Branding */}
          <div className="space-y-4 lg:col-span-4">
            <Link href="/" aria-label={tBrand("homeAria")}>
              <SaasLogo variant="light" />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-white/75">
              {t("description")}
            </p>
          </div>

          {/* Platform Links */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              {t("productHeading")}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={`${anchorPrefix}#product`}
                  className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                >
                  {t("productOverview")}
                </a>
              </li>
              <li>
                <a
                  href={`${anchorPrefix}#features`}
                  className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                >
                  {t("features")}
                </a>
              </li>
              <li>
                <a
                  href={`${anchorPrefix}#solutions`}
                  className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                >
                  {t("solutions")}
                </a>
              </li>
              <li>
                <a
                  href={`${anchorPrefix}#pricing`}
                  className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                >
                  {t("pricing")}
                </a>
              </li>
              <li>
                <a
                  href={`${anchorPrefix}#about`}
                  className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                >
                  {t("about")}
                </a>
              </li>
            </ul>
          </div>

          {/* Access & Legal Links */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              {t("resourcesHeading")}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                {isHydrated && session ? (
                  <Link
                    href="/dashboard"
                    className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                  >
                    {tNav("openDashboard")}
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                  >
                    {t("login")}
                  </Link>
                )}
              </li>
              {!(isHydrated && session) ? (
                <li>
                  <Link
                    href="/register-clinic"
                    className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                  >
                    {t("registerClinic")}
                  </Link>
                </li>
              ) : null}
              <li>
                <Link
                  href="/user-manual"
                  className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                >
                  {t("userManual")}
                </Link>
              </li>
              <li>
                <a
                  href={`${anchorPrefix}#faq`}
                  className="text-white/75 transition-colors hover:text-[#DFF5F5]"
                >
                  FAQ
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDoc("privacy")}
                  className="text-left text-white/75 transition-colors hover:text-[#DFF5F5]"
                >
                  {t("privacyPolicy")}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDoc("terms")}
                  className="text-left text-white/75 transition-colors hover:text-[#DFF5F5]"
                >
                  {t("termsConditions")}
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              {t("contactHeading")}
            </h3>
            <p className="text-sm leading-relaxed text-white/75">
              {t("contactNote")}
            </p>
            <a
              href={`mailto:${t("contactEmail")}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#DFF5F5] hover:underline"
            >
              <Mail className="size-4" />
              <span>{t("contactEmail")}</span>
            </a>
          </div>
        </StaggerGroup>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/70 sm:flex-row">
          <p>{t("copyright", { year: currentYear })}</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <LanguageSwitcher variant="dark" />
            <button
              type="button"
              onClick={() => setLegalDoc("privacy")}
              className="transition-colors hover:text-white"
            >
              {t("privacyPolicy")}
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc("terms")}
              className="transition-colors hover:text-white"
            >
              {t("termsConditions")}
            </button>
          </div>
        </div>
      </div>

      <Dialog open={Boolean(legalDoc)} onOpenChange={(open) => !open && setLegalDoc(null)}>
        <DialogContent className="sm:max-w-lg bg-white border border-[#E2E8F0] p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-[#16324F]">
              {isPrivacy ? tLegal("privacyTitle") : tLegal("termsTitle")}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#64748B]">
              {tLegal("subtitle")}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-3 text-sm leading-relaxed text-[#64748B]">
            {isPrivacy ? (
              <>
                <p>{tLegal("privacyBody1")}</p>
                <p>{tLegal("privacyBody2")}</p>
              </>
            ) : (
              <>
                <p>{tLegal("termsBody1")}</p>
                <p>{tLegal("termsBody2")}</p>
              </>
            )}
          </div>
          <div className="mt-4 flex justify-end">
            <Button
              type="button"
              onClick={() => setLegalDoc(null)}
              className="bg-[#087E8B] px-4 text-white hover:bg-[#087E8B]/90"
            >
              {tLegal("close")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </footer>
  )
}
