"use client"

import { Suspense, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Building2,
  KeyRound,
  Lock,
  LogIn,
  RotateCcw,
  ShieldCheck,
} from "lucide-react"

import { AuthShell } from "@/components/auth/AuthShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  getDefaultDashboardPath,
  PORTAL_ALLOWED_ROLES,
  ROLE_METADATA,
} from "@/config/roles"
import { MOCK_USERS } from "@/data/mockSaasData"
import { useAuth } from "@/providers/AuthProvider"
import type { LoginPortalScope } from "@/types/saas"

interface RoleLoginFormProps {
  portalScope: LoginPortalScope
  badgeText: string
  title: string
  description: string
  emailPlaceholder?: string
  showForgotPassword?: boolean
  showRememberMe?: boolean
  showClinicOnboardingLinks?: boolean
  restrictedNote?: string
}

function RoleLoginInner({
  portalScope,
  badgeText,
  title,
  description,
  emailPlaceholder = "name@clinic.demo",
  showForgotPassword = true,
  showRememberMe = true,
  showClinicOnboardingLinks = false,
  restrictedNote,
}: RoleLoginFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { loginWithPortalScope, resetDemoWorkspace } = useAuth()

  const allowedRoles = PORTAL_ALLOWED_ROLES[portalScope]
  const eligibleDemoUsers = MOCK_USERS.filter((user) => {
    if (portalScope === "platform") return user.platformRole === "SUPER_ADMIN"
    return user.memberships.some((m) => allowedRoles.includes(m.role))
  })

  const defaultUser = eligibleDemoUsers[0]
  const [email, setEmail] = useState(defaultUser?.email ?? "")
  const [password, setPassword] = useState(defaultUser?.demoPassword ?? "")
  const [rememberMe, setRememberMe] = useState(true)
  const [errorMessage, setErrorMessage] = useState("")
  const [resetNotice, setResetNotice] = useState("")
  const [submitting, setSubmitting] = useState(false)

  function isSafeNextPath(nextPath: string | null): boolean {
    if (!nextPath) return false
    if (portalScope === "platform") return nextPath.startsWith("/platform")
    if (portalScope === "patient") return nextPath.startsWith("/portal")
    return nextPath.startsWith("/dashboard") || nextPath.startsWith("/clinic")
  }

  async function performLogin(targetEmail: string, targetPassword: string) {
    setErrorMessage("")
    setSubmitting(true)
    try {
      const { session, requiresClinicSelection } = await loginWithPortalScope(
        targetEmail,
        targetPassword,
        portalScope,
        rememberMe
      )

      if (requiresClinicSelection) {
        router.push("/select-clinic")
        return
      }

      const nextParam = searchParams.get("next")
      if (isSafeNextPath(nextParam) && nextParam) {
        router.push(nextParam)
        return
      }

      router.push(getDefaultDashboardPath(session.activeRole))
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to sign in with those credentials."
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setErrorMessage("Please enter both your email address and password.")
      return
    }
    void performLogin(email, password)
  }

  function handleDemoSignIn(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail)
    setPassword(demoPassword)
    setErrorMessage("")
    void performLogin(demoEmail, demoPassword)
  }

  function handleResetDemo() {
    resetDemoWorkspace()
    setResetNotice("Demo accounts and clinic datasets restored to initial defaults.")
    setErrorMessage("")
  }

  return (
    <AuthShell maxWidthClass="max-w-6xl">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Reusable Login Card */}
        <div className="lg:col-span-5">
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 shadow-xs">
            <CardHeader className="px-6 pb-2">
              <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
                {portalScope === "platform" ? (
                  <Lock className="size-3.5" />
                ) : (
                  <ShieldCheck className="size-3.5" />
                )}
                <span>{badgeText}</span>
              </div>
              <CardTitle className="text-2xl font-semibold text-[#16324F]">
                {title}
              </CardTitle>
              <p className="text-sm leading-relaxed text-[#64748B]">
                {description}
              </p>
            </CardHeader>

            <CardContent className="px-6 pt-3">
              {restrictedNote ? (
                <div className="mb-4 rounded-lg border border-[#087E8B]/25 bg-[#DFF5F5]/65 p-3 text-xs leading-relaxed text-[#16324F]">
                  {restrictedNote}
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor={`${portalScope}-email`} className="text-[#16324F]">
                    Email Address
                  </Label>
                  <Input
                    id={`${portalScope}-email`}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={emailPlaceholder}
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor={`${portalScope}-password`}
                      className="text-[#16324F]"
                    >
                      Password
                    </Label>
                    {showForgotPassword ? (
                      <Link
                        href="/forgot-password"
                        className="text-xs font-medium text-[#087E8B] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    ) : null}
                  </div>
                  <Input
                    id={`${portalScope}-password`}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter demo password"
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                    required
                  />
                </div>

                {showRememberMe ? (
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={`${portalScope}-remember`}
                      className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#64748B]"
                    >
                      <input
                        id={`${portalScope}-remember`}
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="size-4 rounded border-[#E2E8F0] accent-[#087E8B]"
                      />
                      <span>Remember me on this browser</span>
                    </label>
                  </div>
                ) : null}

                {errorMessage ? (
                  <p
                    className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
                    role="alert"
                  >
                    {errorMessage}
                  </p>
                ) : null}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-10 w-full rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
                >
                  <LogIn className="size-4" />
                  <span>{submitting ? "Signing in..." : "Sign In"}</span>
                </Button>
              </form>

              {showClinicOnboardingLinks ? (
                <div className="mt-6 space-y-2.5 border-t border-[#E2E8F0] pt-5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">New dental clinic?</span>
                    <Link
                      href="/register-clinic"
                      className="font-medium text-[#087E8B] hover:underline"
                    >
                      Register Clinic
                    </Link>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Have a staff invitation?</span>
                    <Link
                      href="/activate-account"
                      className="font-medium text-[#087E8B] hover:underline"
                    >
                      Activate Account
                    </Link>
                  </div>
                </div>
              ) : null}

              {/* Portal Switch Links */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B]">
                <span>Other entry points:</span>
                <div className="flex flex-wrap items-center gap-3">
                  {portalScope !== "clinic" ? (
                    <Link
                      href="/clinic-login"
                      className="font-medium text-[#087E8B] hover:underline"
                    >
                      Clinic Staff Login
                    </Link>
                  ) : null}
                  {portalScope !== "platform" ? (
                    <Link
                      href="/platform-login"
                      className="font-medium text-[#087E8B] hover:underline"
                    >
                      Platform Admin
                    </Link>
                  ) : null}
                  {portalScope !== "patient" ? (
                    <Link
                      href="/portal-login"
                      className="font-medium text-[#087E8B] hover:underline"
                    >
                      Patient Portal
                    </Link>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[11px] leading-relaxed text-[#64748B]">
                Mock authentication notice: client-side role checks are for UI
                demonstration only. Real server-side authentication and authorization
                are required in production.
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Scoped Demo Accounts */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#16324F]">
                Authorized Demo Accounts ({eligibleDemoUsers.length})
              </h2>
              <p className="text-sm text-[#64748B]">
                Only roles permitted for this login screen can enter. Trying any other
                role will be rejected.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleResetDemo}
              className="h-9 border-[#E2E8F0] bg-white text-xs font-medium text-[#16324F] hover:bg-[#DFF5F5]/60"
            >
              <RotateCcw className="size-3.5 text-[#087E8B]" />
              <span>Reset Demo Data</span>
            </Button>
          </div>

          {resetNotice ? (
            <p className="rounded-lg border border-[#087E8B]/25 bg-[#DFF5F5] px-3.5 py-2 text-xs font-medium text-[#16324F]">
              {resetNotice}
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {eligibleDemoUsers.map((user) => {
              const primaryRole =
                user.platformRole ?? user.memberships[0]?.role ?? "RECEPTIONIST"
              const meta = ROLE_METADATA[primaryRole]
              const clinicCount = user.memberships.length

              return (
                <Card
                  key={user.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white py-4 ring-0 transition-colors hover:border-[#087E8B]/40"
                >
                  <CardContent className="space-y-2.5 px-5">
                    <div className="flex items-start justify-between gap-2">
                      <Badge>{meta.role}</Badge>
                      {clinicCount > 1 ? (
                        <Badge variant="outline" className="gap-1">
                          <Building2 className="size-3 text-[#087E8B]" />
                          <span>{clinicCount} Clinics</span>
                        </Badge>
                      ) : null}
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-[#16324F]">
                        {user.fullName}
                      </p>
                      <p className="text-xs text-[#64748B]">{meta.label}</p>
                    </div>

                    <p className="text-xs leading-relaxed text-[#64748B]">
                      {meta.description}
                    </p>

                    <div className="rounded-md bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] text-[#64748B]">
                      <div className="truncate font-medium text-[#16324F]">
                        {user.email}
                      </div>
                      <div className="flex items-center gap-1 pt-0.5">
                        <KeyRound className="size-3 text-[#087E8B]" />
                        <span>Password: {user.demoPassword}</span>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      disabled={submitting}
                      onClick={() => handleDemoSignIn(user.email, user.demoPassword)}
                      className="h-9 w-full border-[#E2E8F0] bg-white text-xs font-medium text-[#087E8B] hover:border-[#087E8B] hover:bg-[#DFF5F5]"
                    >
                      Sign in as {meta.shortLabel}
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </div>
    </AuthShell>
  )
}

export function RoleLoginForm(props: RoleLoginFormProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
          Loading sign-in portal...
        </div>
      }
    >
      <RoleLoginInner {...props} />
    </Suspense>
  )
}
