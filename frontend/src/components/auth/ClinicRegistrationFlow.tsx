"use client"

import { Suspense, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Shield,
} from "lucide-react"
import { useTranslations } from "next-intl"

import { SuccessCheckmark } from "@/components/animations/SuccessCheckmark"
import { AuthShell } from "@/components/auth/AuthShell"
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton"
import { PublicRouteGuard } from "@/components/auth/PublicRouteGuard"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MOCK_SUBSCRIPTION_PLANS } from "@/data/mockSaasData"
import { useRegisterClinic } from "@/hooks/auth"
import { ApiRequestError } from "@/lib/apiClient"
import type { SubscriptionPlanId } from "@/types/saas"

function isValidPlanId(value: string | null): value is SubscriptionPlanId {
  return value === "starter" || value === "professional" || value === "enterprise"
}

function ClinicRegistrationFormInner() {
  const t = useTranslations("RegisterPage")
  const tAuth = useTranslations("AuthCommon")
  const tShell = useTranslations("DashboardShell")
  const router = useRouter()
  const searchParams = useSearchParams()
  const planParam = searchParams.get("plan")
  const initialPlan: SubscriptionPlanId = isValidPlanId(planParam)
    ? planParam
    : "starter"

  const registerMutation = useRegisterClinic()
  const clinicNameInputRef = useRef<HTMLInputElement>(null)

  const [clinicName, setClinicName] = useState("")
  const [clinicPhone, setClinicPhone] = useState("")
  const [clinicAddress, setClinicAddress] = useState("")
  const [ownerName, setOwnerName] = useState("")
  const [ownerEmail, setOwnerEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [planId, setPlanId] = useState<SubscriptionPlanId>(initialPlan)
  const [pendingGoogleToken, setPendingGoogleToken] = useState<string | null>(
    null
  )
  const [validationError, setValidationError] = useState("")

  const apiError =
    registerMutation.error instanceof ApiRequestError
      ? registerMutation.error
      : registerMutation.error instanceof Error
        ? new ApiRequestError(registerMutation.error.message, 0)
        : null

  const errorMessage = validationError || apiError?.message || ""

  async function submitWithGoogleToken(idToken: string) {
    if (registerMutation.isPending) return
    if (!clinicName.trim()) {
      setPendingGoogleToken(idToken)
      setValidationError("")
      clinicNameInputRef.current?.focus()
      return
    }

    setValidationError("")
    try {
      await registerMutation.mutateAsync({
        clinic_name: clinicName.trim(),
        clinic_phone: clinicPhone.trim() || undefined,
        clinic_address: clinicAddress.trim() || undefined,
        name: ownerName.trim() || undefined,
        id_token: idToken,
      })
      router.push("/dashboard/onboarding")
    } catch {
      // Surfaced via errorMessage alert below.
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (registerMutation.isPending) return

    if (!clinicName.trim()) {
      setValidationError(t("errClinicNameRequired"))
      clinicNameInputRef.current?.focus()
      return
    }

    if (pendingGoogleToken) {
      await submitWithGoogleToken(pendingGoogleToken)
      return
    }

    const trimmedEmail = ownerEmail.trim()
    if (!ownerName.trim()) {
      setValidationError(t("errOwnerNameRequired"))
      return
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setValidationError(t("errInvalidEmail"))
      return
    }
    if (password.length < 8) {
      setValidationError(t("errPasswordMin"))
      return
    }

    setValidationError("")
    try {
      await registerMutation.mutateAsync({
        clinic_name: clinicName.trim(),
        clinic_phone: clinicPhone.trim() || undefined,
        clinic_address: clinicAddress.trim() || undefined,
        name: ownerName.trim(),
        email: trimmedEmail,
        password,
      })
      router.push("/dashboard/onboarding")
    } catch {
      // Surfaced via errorMessage alert below.
    }
  }

  return (
    <PublicRouteGuard>
      <AuthShell maxWidthClass="max-w-5xl">
        <div className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
              <Building2 className="size-3.5" />
              <span>{t("badge")}</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#16324F] sm:text-3xl">
              {t("title")}
            </h1>
            <p className="text-sm leading-relaxed text-[#64748B]">
              {t("subtitlePrefix")}{" "}
              <strong className="text-[#16324F]">{tShell("roles.CLINIC_ADMIN")}</strong>{" "}
              {t("subtitleSuffix")}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-8 lg:grid-cols-12"
            noValidate
          >
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 lg:col-span-7">
              <CardHeader className="px-6 pb-2">
                <CardTitle className="text-lg font-semibold text-[#16324F]">
                  {t("cardTitle")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 px-6 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-clinic-name" className="text-[#16324F]">
                    {t("clinicNameLabel")}
                  </Label>
                  <Input
                    ref={clinicNameInputRef}
                    id="reg-clinic-name"
                    placeholder={t("clinicNamePlaceholder")}
                    value={clinicName}
                    onChange={(e) => {
                      setClinicName(e.target.value)
                      if (validationError) setValidationError("")
                    }}
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-clinic-phone" className="text-[#16324F]">
                      {t("clinicPhoneLabel")}
                    </Label>
                    <Input
                      id="reg-clinic-phone"
                      type="tel"
                      placeholder={t("clinicPhonePlaceholder")}
                      value={clinicPhone}
                      onChange={(e) => setClinicPhone(e.target.value)}
                      className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-clinic-address" className="text-[#16324F]">
                      {t("clinicAddressLabel")}
                    </Label>
                    <Input
                      id="reg-clinic-address"
                      placeholder={t("clinicAddressPlaceholder")}
                      value={clinicAddress}
                      onChange={(e) => setClinicAddress(e.target.value)}
                      className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                    />
                  </div>
                </div>

                {/* Google OAuth Clinic Registration */}
                <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
                  <p className="text-xs font-semibold text-[#16324F]">
                    {t("registerWithGoogle")}
                  </p>
                  {pendingGoogleToken ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#087E8B]/30 bg-[#DFF5F5] px-3.5 py-2.5 text-xs text-[#16324F]">
                      <div className="flex items-center gap-2 font-medium">
                        <SuccessCheckmark />
                        <span>{t("googleVerified")}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingGoogleToken(null)
                          setValidationError("")
                        }}
                        className="font-semibold text-[#087E8B] hover:underline"
                      >
                        {t("usePasswordInstead")}
                      </button>
                    </div>
                  ) : (
                    <GoogleSignInButton
                      onCredential={(token) => void submitWithGoogleToken(token)}
                      onError={(msg) => setValidationError(msg)}
                      disabled={registerMutation.isPending}
                      loadingLabel={
                        registerMutation.isPending
                          ? t("googleCreating")
                          : undefined
                      }
                      text="signup_with"
                      context="signup"
                    />
                  )}
                </div>

                {!pendingGoogleToken ? (
                  <>
                    <div className="relative flex items-center justify-center">
                      <div className="w-full border-t border-[#E2E8F0]" />
                      <span className="bg-white px-3 text-xs font-medium text-[#64748B]">
                        {t("orEmailPassword")}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="reg-owner-name" className="text-[#16324F]">
                          {t("ownerNameLabel")}
                        </Label>
                        <Input
                          id="reg-owner-name"
                          placeholder={t("ownerNamePlaceholder")}
                          value={ownerName}
                          onChange={(e) => {
                            setOwnerName(e.target.value)
                            if (validationError) setValidationError("")
                          }}
                          className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="reg-owner-email" className="text-[#16324F]">
                          {t("ownerEmailLabel")}
                        </Label>
                        <Input
                          id="reg-owner-email"
                          type="email"
                          placeholder={t("ownerEmailPlaceholder")}
                          value={ownerEmail}
                          onChange={(e) => {
                            setOwnerEmail(e.target.value)
                            if (validationError) setValidationError("")
                          }}
                          className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="reg-password" className="text-[#16324F]">
                        {t("passwordLabel")}
                      </Label>
                      <div className="relative">
                        <Input
                          id="reg-password"
                          type={showPassword ? "text" : "password"}
                          placeholder={t("passwordPlaceholder")}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value)
                            if (validationError) setValidationError("")
                          }}
                          className="h-10 border-[#E2E8F0] bg-white pr-10 text-[#16324F]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword
                              ? tAuth("hidePassword")
                              : tAuth("showPassword")
                          }
                          className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] hover:text-[#087E8B]"
                        >
                          {showPassword ? (
                            <EyeOff className="size-4" />
                          ) : (
                            <Eye className="size-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </>
                ) : null}

                <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                  <Shield className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
                  <span>
                    {t("roleNoticePrefix")}{" "}
                    <strong className="text-[#16324F]">{tShell("roles.CLINIC_ADMIN")}</strong>.{" "}
                    {t("roleNoticeSuffix")}
                  </span>
                </div>

                {errorMessage ? (
                  <p
                    className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
                    role="alert"
                  >
                    {errorMessage}
                  </p>
                ) : null}

                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <Link
                    href="/login"
                    className="text-sm font-medium text-[#64748B] hover:text-[#087E8B]"
                  >
                    {t("alreadyRegistered")}
                  </Link>
                  <Button
                    type="submit"
                    disabled={registerMutation.isPending}
                    className="h-10 rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white hover:bg-[#087E8B]/90"
                  >
                    {registerMutation.isPending
                      ? t("submitting")
                      : pendingGoogleToken
                        ? t("submitGoogle")
                        : t("submitDefault")}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#16324F]">
                  {t("plansHeading")}
                </h2>
                <span className="text-xs text-[#64748B]">
                  {t("plansTrialBadge")}
                </span>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs text-[#64748B]">
                <Info className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
                <span>
                  {t("trialNoticePrefix")}{" "}
                  <strong className="text-[#16324F]">
                    {t("trialNoticeHighlight")}
                  </strong>{" "}
                  {t("trialNoticeSuffix")}
                </span>
              </div>

              <div className="space-y-3">
                {MOCK_SUBSCRIPTION_PLANS.map((plan) => {
                  const isSelected = planId === plan.id
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setPlanId(plan.id)}
                      className={`w-full rounded-xl border p-4 text-left transition-colors ${
                        isSelected
                          ? "border-[#087E8B] bg-[#DFF5F5]/60"
                          : "border-[#E2E8F0] bg-white hover:border-[#087E8B]/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base font-semibold text-[#16324F]">
                          {plan.name}
                        </span>
                        <span className="text-sm font-semibold text-[#087E8B]">
                          ${plan.monthlyPriceUsd}
                          {t("perMonth")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                        {plan.description}
                      </p>
                      <ul className="mt-2.5 space-y-1 text-xs text-[#16324F]">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-center gap-1.5">
                            <CheckCircle2 className="size-3.5 shrink-0 text-[#087E8B]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  )
                })}
              </div>
            </div>
          </form>
        </div>
      </AuthShell>
    </PublicRouteGuard>
  )
}

export function ClinicRegistrationFlow() {
  const t = useTranslations("RegisterPage")

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
          {t("loadingRegistration")}
        </div>
      }
    >
      <ClinicRegistrationFormInner />
    </Suspense>
  )
}
