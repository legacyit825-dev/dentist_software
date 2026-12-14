"use client"

import { Suspense, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Building2,
  Eye,
  EyeOff,
  Globe,
  Info,
  KeyRound,
  LogIn,
  ShieldCheck,
  Terminal,
} from "lucide-react"

import { StaggerGroup } from "@/components/animations/StaggerGroup"
import { AuthShell } from "@/components/auth/AuthShell"
import { PublicRouteGuard } from "@/components/auth/PublicRouteGuard"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MOTION_CONFIG } from "@/config/motion"
import {
  SEEDED_DEMO_ACCOUNTS,
  SEEDED_DEMO_COMMAND,
  SEEDED_DEMO_PASSWORD,
  SEEDED_PLATFORM_ACCOUNT_EMAIL,
  type SeededDemoAccount,
} from "@/config/seededDemoAccounts"
import { useLogin } from "@/hooks/auth"
import { ApiRequestError } from "@/lib/apiClient"
import { gsap, useGSAP } from "@/lib/gsap"
import { useAuth } from "@/providers/AuthProvider"

function LoginPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { authError } = useAuth()
  const loginMutation = useLogin()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [validationError, setValidationError] = useState("")
  const [activeSeedId, setActiveSeedId] = useState<string | null>(null)
  const formCardRef = useRef<HTMLDivElement>(null)
  const errorRef = useRef<HTMLParagraphElement>(null)

  const nextParam = searchParams.get("next")
  const destination =
    nextParam && nextParam.startsWith("/dashboard") ? nextParam : "/dashboard"

  const resetBanner =
    searchParams.get("reset") === "success"
      ? "Your password has been reset. Sign in with your new password."
      : searchParams.get("message") === "password-changed"
        ? "Password updated successfully. Please sign in again with your new password."
        : ""

  const apiError =
    loginMutation.error instanceof ApiRequestError
      ? loginMutation.error
      : loginMutation.error instanceof Error
        ? new ApiRequestError(loginMutation.error.message, 0)
        : null

  const emailFieldError = apiError?.fieldErrors?.email?.[0]
  const passwordFieldError = apiError?.fieldErrors?.password?.[0]
  const topErrorMessage = validationError || apiError?.message || ""

  useGSAP(
    () => {
      if (!topErrorMessage || !errorRef.current) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_CONFIG.media.motionAllowed, () => {
        gsap.fromTo(
          errorRef.current,
          { x: -6, opacity: 0.6 },
          { x: 0, opacity: 1, duration: 0.3, ease: "power2.out" }
        )
      })
    },
    { scope: formCardRef, dependencies: [topErrorMessage] }
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loginMutation.isPending) return

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setValidationError("Please enter both your email address and password.")
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setValidationError("Please enter a valid email address.")
      return
    }

    setValidationError("")
    try {
      await loginMutation.mutateAsync({ email: trimmedEmail, password })
      router.push(destination)
    } catch {
      // Displayed via loginMutation.error banner below.
    }
  }

  function handleFillSeeded(account: SeededDemoAccount) {
    setEmail(account.email)
    setPassword(account.password)
    setValidationError("")
  }

  async function handleQuickSeedSignIn(account: SeededDemoAccount) {
    if (loginMutation.isPending) return
    setEmail(account.email)
    setPassword(account.password)
    setValidationError("")
    setActiveSeedId(account.id)
    try {
      await loginMutation.mutateAsync({
        email: account.email,
        password: account.password,
      })
      router.push(destination)
    } catch {
      // Error surfaces cleanly in topErrorMessage alert banner.
    } finally {
      setActiveSeedId(null)
    }
  }

  return (
    <PublicRouteGuard>
      <AuthShell maxWidthClass="max-w-5xl">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Centralized JWT Login Form */}
          <div ref={formCardRef} className="lg:col-span-6">
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 shadow-xs">
              <CardHeader className="px-6 pb-2">
                <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
                  <ShieldCheck className="size-3.5" />
                  <span>Clinic Workspace Sign In</span>
                </div>
                <CardTitle className="text-2xl font-semibold text-[#16324F]">
                  Sign In to Your Clinic
                </CardTitle>
                <p className="text-sm leading-relaxed text-[#64748B]">
                  Sign in with your clinic email and password. Your role (
                  <strong className="text-[#16324F]">Clinic Admin</strong>,{" "}
                  <strong className="text-[#16324F]">Dentist</strong>, or{" "}
                  <strong className="text-[#16324F]">Receptionist</strong>) and
                  permissions are retrieved from the backend.
                </p>
              </CardHeader>

              <CardContent className="space-y-5 px-6 pt-3">
                {resetBanner ? (
                  <div
                    className="rounded-lg border border-[#087E8B]/30 bg-[#DFF5F5] px-3.5 py-2.5 text-xs font-medium text-[#16324F]"
                    role="status"
                  >
                    {resetBanner}
                  </div>
                ) : null}

                {authError ? (
                  <div
                    className="rounded-lg border border-[#16324F]/20 bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#16324F]"
                    role="status"
                  >
                    Backend session check notice: {authError}
                  </div>
                ) : null}

                {/* Google OAuth Not Implemented in Backend */}
                <div className="space-y-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    disabled
                    className="h-10 w-full cursor-not-allowed rounded-lg border-[#E2E8F0] bg-[#F8FAFC] text-sm font-medium text-[#64748B]"
                  >
                    <Globe className="size-4 text-[#64748B]" />
                    <span>Continue with Google (Backend Unavailable)</span>
                  </Button>
                  <p className="text-[11px] leading-relaxed text-[#64748B]">
                    Google OAuth is not implemented on the Django backend. Sign in
                    using your registered clinic credentials below.
                  </p>
                </div>

                <div className="relative flex items-center justify-center">
                  <div className="w-full border-t border-[#E2E8F0]" />
                  <span className="bg-white px-3 text-xs font-medium text-[#64748B]">
                    sign in with email
                  </span>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email" className="text-[#16324F]">
                      Email Address
                    </Label>
                    <Input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (validationError) setValidationError("")
                      }}
                      placeholder="doctor@clinic.com"
                      aria-invalid={Boolean(emailFieldError)}
                      className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                      required
                    />
                    {emailFieldError ? (
                      <p className="text-xs text-[#16324F]">{emailFieldError}</p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="login-password" className="text-[#16324F]">
                        Password
                      </Label>
                      <Link
                        href="/forgot-password"
                        className="text-xs font-medium text-[#087E8B] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          if (validationError) setValidationError("")
                        }}
                        placeholder="Enter your password"
                        aria-invalid={Boolean(passwordFieldError)}
                        className="h-10 border-[#E2E8F0] bg-white pr-10 text-[#16324F]"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] transition-colors hover:text-[#087E8B] focus-visible:text-[#087E8B] focus-visible:outline-none"
                      >
                        {showPassword ? (
                          <EyeOff className="size-4" />
                        ) : (
                          <Eye className="size-4" />
                        )}
                      </button>
                    </div>
                    {passwordFieldError ? (
                      <p className="text-xs text-[#16324F]">{passwordFieldError}</p>
                    ) : null}
                  </div>

                  {topErrorMessage ? (
                    <p
                      ref={errorRef}
                      className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
                      role="alert"
                    >
                      {topErrorMessage}
                    </p>
                  ) : null}

                  <Button
                    type="submit"
                    disabled={loginMutation.isPending}
                    className="h-10 w-full rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
                  >
                    <LogIn className="size-4" />
                    <span>
                      {loginMutation.isPending ? "Signing in..." : "Sign In"}
                    </span>
                  </Button>
                </form>

                <div className="space-y-2.5 border-t border-[#E2E8F0] pt-5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">New dental clinic?</span>
                    <Link
                      href="/register-clinic"
                      className="font-medium text-[#087E8B] hover:underline"
                    >
                      Onboarding Info
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right: Seeded Backend Demo Accounts & JWT Summary */}
          <StaggerGroup
            immediate
            delay={0.08}
            stagger={0.08}
            className="space-y-4 lg:col-span-6"
          >
            <Card className="rounded-xl border border-[#087E8B]/30 bg-white py-6 ring-0 shadow-xs">
              <CardHeader className="px-6 pb-2">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                    <KeyRound className="size-4 text-[#087E8B]" />
                    <span>Seeded Backend Demo Accounts</span>
                  </CardTitle>
                  <Badge variant="secondary">seed_demo</Badge>
                </div>
                <p className="text-xs leading-relaxed text-[#64748B]">
                  Created in Django via{" "}
                  <code className="rounded bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[#087E8B]">
                    {SEEDED_DEMO_COMMAND}
                  </code>
                  . Clicking Sign In authenticates with real JWT tokens for{" "}
                  <strong className="text-[#16324F]">Demo Dental Clinic</strong>{" "}
                  (password:{" "}
                  <code className="font-mono text-[#16324F]">
                    {SEEDED_DEMO_PASSWORD}
                  </code>
                  ).
                </p>
              </CardHeader>
              <CardContent className="space-y-2.5 px-6 pt-2">
                {SEEDED_DEMO_ACCOUNTS.map((account) => {
                  const isSigningInThis =
                    loginMutation.isPending && activeSeedId === account.id
                  return (
                    <div
                      key={account.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 transition-colors hover:border-[#087E8B]/40 hover:bg-white sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#16324F]">
                            {account.name}
                          </span>
                          <Badge>{account.roleLabel}</Badge>
                        </div>
                        <p className="truncate font-mono text-xs text-[#087E8B]">
                          {account.email}
                        </p>
                        <p className="flex items-center gap-1 text-[11px] text-[#64748B]">
                          <Building2 className="size-3 shrink-0" />
                          <span>
                            {account.clinicName}
                            {account.specialization
                              ? ` · ${account.specialization}`
                              : ""}
                          </span>
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={loginMutation.isPending}
                          onClick={() => handleFillSeeded(account)}
                          className="border-[#E2E8F0] bg-white text-xs text-[#16324F] hover:border-[#087E8B]/40 hover:bg-[#DFF5F5]/50"
                        >
                          Fill
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={loginMutation.isPending}
                          onClick={() => void handleQuickSeedSignIn(account)}
                          className="bg-[#087E8B] px-3 text-xs text-white hover:bg-[#087E8B]/90"
                        >
                          <LogIn className="size-3.5" />
                          <span>
                            {isSigningInThis ? "Signing in..." : "Sign In"}
                          </span>
                        </Button>
                      </div>
                    </div>
                  )
                })}

                <div className="flex items-start gap-2 rounded-lg border border-[#E2E8F0] bg-white p-3 text-[11px] leading-relaxed text-[#64748B]">
                  <Terminal className="mt-0.5 size-3.5 shrink-0 text-[#087E8B]" />
                  <div>
                    Ensure Django is running (
                    <code className="font-mono text-[#16324F]">
                      python manage.py runserver
                    </code>
                    ) after running{" "}
                    <code className="font-mono text-[#16324F]">
                      python manage.py migrate &amp;&amp; {SEEDED_DEMO_COMMAND}
                    </code>
                    . Note:{" "}
                    <code className="font-mono">
                      {SEEDED_PLATFORM_ACCOUNT_EMAIL}
                    </code>{" "}
                    is restricted to{" "}
                    <code className="font-mono">/v1/platform/auth/login/</code>{" "}
                    and cannot sign in here.
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardHeader className="px-6 pb-2">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                  <Info className="size-4 text-[#087E8B]" />
                  <span>JWT Authentication Flow</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 px-6 text-xs leading-relaxed text-[#64748B]">
                <p>
                  <strong className="text-[#16324F]">1. Token Acquisition:</strong>{" "}
                  Credentials post to{" "}
                  <code className="font-mono text-[#087E8B]">
                    POST /v1/users/auth/login/
                  </code>{" "}
                  and return short-lived SimpleJWT{" "}
                  <code className="font-mono">access</code> + rotating{" "}
                  <code className="font-mono">refresh</code> tokens alongside user,
                  clinic, role, and permission claims.
                </p>
                <p>
                  <strong className="text-[#16324F]">2. Automatic Refresh:</strong>{" "}
                  Expired access tokens trigger a single-flight call to{" "}
                  <code className="font-mono text-[#087E8B]">
                    POST /v1/users/auth/token/refresh/
                  </code>{" "}
                  without duplicate concurrent refreshes.
                </p>
                <p>
                  <strong className="text-[#16324F]">3. Password Recovery:</strong>{" "}
                  Reset links use{" "}
                  <code className="font-mono text-[#087E8B]">
                    /reset-password?uid=...&amp;token=...
                  </code>{" "}
                  backed by{" "}
                  <code className="font-mono">/v1/users/auth/password-reset/confirm/</code>.
                </p>
                <p>
                  <strong className="text-[#16324F]">4. Session Revocation:</strong>{" "}
                  Signing out posts the refresh token to{" "}
                  <code className="font-mono text-[#087E8B]">
                    POST /v1/users/auth/logout/
                  </code>{" "}
                  for server-side blacklisting and clears TanStack Query cache.
                </p>
              </CardContent>
            </Card>
          </StaggerGroup>
        </div>
      </AuthShell>
    </PublicRouteGuard>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
          Loading login portal...
        </div>
      }
    >
      <LoginPageInner />
    </Suspense>
  )
}
