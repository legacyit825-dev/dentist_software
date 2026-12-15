"use client"

import { Suspense, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { Building2, Eye, EyeOff, UserCheck } from "lucide-react"
import { useTranslations } from "next-intl"

import { AuthShell } from "@/components/auth/AuthShell"
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton"
import { PublicRouteGuard } from "@/components/auth/PublicRouteGuard"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAcceptInvitation } from "@/hooks/auth"
import { ApiRequestError } from "@/lib/apiClient"
import { authService } from "@/services/authService"

function ActivateAccountInner() {
  const t = useTranslations("ActivateAccountPage")
  const tAuth = useTranslations("AuthCommon")
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialToken = searchParams.get("token") ?? ""

  const [tokenInput, setTokenInput] = useState(initialToken)
  const [name, setName] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [validationError, setValidationError] = useState("")

  const acceptMutation = useAcceptInvitation()

  const trimmedToken = tokenInput.trim()
  const previewQuery = useQuery({
    queryKey: ["invitation-preview", trimmedToken],
    queryFn: () => authService.previewInvitation(trimmedToken),
    enabled: trimmedToken.length >= 12,
    retry: false,
  })

  const apiError =
    acceptMutation.error instanceof ApiRequestError
      ? acceptMutation.error
      : acceptMutation.error instanceof Error
        ? new ApiRequestError(acceptMutation.error.message, 0)
        : null

  const errorMessage = validationError || apiError?.message || ""

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (acceptMutation.isPending) return
    if (!trimmedToken) {
      setValidationError(t("errTokenRequired"))
      return
    }
    if (password.length < 8) {
      setValidationError(t("errPasswordMin"))
      return
    }
    setValidationError("")
    try {
      await acceptMutation.mutateAsync({
        token: trimmedToken,
        name: name.trim() || previewQuery.data?.name || undefined,
        password,
      })
      router.push("/dashboard")
    } catch {
      // Surfaced via errorMessage below.
    }
  }

  async function handleGoogleCredential(idToken: string) {
    if (acceptMutation.isPending) return
    if (!trimmedToken) {
      setValidationError(t("errTokenFirst"))
      return
    }
    setValidationError("")
    try {
      await acceptMutation.mutateAsync({
        token: trimmedToken,
        name: name.trim() || previewQuery.data?.name || undefined,
        id_token: idToken,
      })
      router.push("/dashboard")
    } catch {
      // Surfaced via errorMessage below.
    }
  }

  return (
    <PublicRouteGuard>
      <AuthShell maxWidthClass="max-w-3xl">
        <Card className="mx-auto max-w-xl rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 shadow-xs">
          <CardHeader className="px-6 pb-2">
            <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
              <UserCheck className="size-3.5" />
              <span>{t("badge")}</span>
            </div>
            <CardTitle className="text-xl font-semibold text-[#16324F]">
              {t("title")}
            </CardTitle>
            <p className="text-sm text-[#64748B]">
              {t("description")}
            </p>
          </CardHeader>

          <CardContent className="space-y-5 px-6 pt-3">
            <div className="space-y-1.5">
              <Label htmlFor="act-token" className="text-[#16324F]">
                {t("tokenLabel")}
              </Label>
              <Input
                id="act-token"
                value={tokenInput}
                onChange={(e) => {
                  setTokenInput(e.target.value)
                  if (validationError) setValidationError("")
                }}
                placeholder={t("tokenPlaceholder")}
                className="h-10 border-[#E2E8F0] bg-white font-mono text-sm text-[#16324F]"
              />
            </div>

            {previewQuery.data ? (
              <div className="rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5]/60 p-3.5 text-xs text-[#16324F]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Building2 className="size-3.5 text-[#087E8B]" />
                    {previewQuery.data.clinic.name}
                  </span>
                  <Badge>{previewQuery.data.role.name}</Badge>
                </div>
                <p className="mt-1 font-mono text-[#087E8B]">
                  {previewQuery.data.email}
                </p>
              </div>
            ) : previewQuery.isError && trimmedToken.length >= 12 ? (
              <p className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#64748B]">
                {previewQuery.error instanceof Error
                  ? previewQuery.error.message
                  : t("errInvalidToken")}
              </p>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="act-name" className="text-[#16324F]">
                {t("fullNameLabel")}
              </Label>
              <Input
                id="act-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={previewQuery.data?.name || t("fullNamePlaceholder")}
                className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
              />
            </div>

            {/* Option A: Google OAuth Acceptance */}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#16324F]">
                {t("googleTitle")}
              </p>
              <GoogleSignInButton
                onCredential={(idToken) => void handleGoogleCredential(idToken)}
                onError={(msg) => setValidationError(msg)}
                disabled={acceptMutation.isPending || !trimmedToken}
                loadingLabel={
                  acceptMutation.isPending ? t("googleActivating") : undefined
                }
                text="signup_with"
                context="signup"
              />
            </div>

            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-[#E2E8F0]" />
              <span className="bg-white px-3 text-xs font-medium text-[#64748B]">
                {t("orSetPassword")}
              </span>
            </div>

            {/* Option B: Password Activation */}
            <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="act-password" className="text-[#16324F]">
                  {t("choosePasswordLabel")}
                </Label>
                <div className="relative">
                  <Input
                    id="act-password"
                    type={showPassword ? "text" : "password"}
                    placeholder={t("minCharsPlaceholder")}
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
                      showPassword ? tAuth("hidePassword") : tAuth("showPassword")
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

              {errorMessage ? (
                <p
                  className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
                  role="alert"
                >
                  {errorMessage}
                </p>
              ) : null}

              <div className="flex items-center justify-between pt-2">
                <Link
                  href="/login"
                  className="text-sm font-medium text-[#64748B] hover:text-[#087E8B]"
                >
                  {tAuth("backToSignIn")}
                </Link>
                <Button
                  type="submit"
                  disabled={acceptMutation.isPending}
                  className="h-10 rounded-lg bg-[#087E8B] px-5 text-sm font-medium text-white hover:bg-[#087E8B]/90"
                >
                  {acceptMutation.isPending ? t("activating") : t("activateButton")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </AuthShell>
    </PublicRouteGuard>
  )
}

export default function ActivateAccountPage() {
  const t = useTranslations("ActivateAccountPage")

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
          {t("loadingActivation")}
        </div>
      }
    >
      <ActivateAccountInner />
    </Suspense>
  )
}
