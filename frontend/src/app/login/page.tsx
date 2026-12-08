"use client"

import { Suspense, useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Globe, Info, LogIn, ShieldCheck } from "lucide-react"

import { AuthShell } from "@/components/auth/AuthShell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/providers/AuthProvider"

function LoginPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const {
    session,
    isHydrated,
    authError,
    loginWithCredentials,
  } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const nextParam = searchParams.get("next")
  const destination =
    nextParam && nextParam.startsWith("/dashboard") ? nextParam : "/dashboard"

  useEffect(() => {
    if (!isHydrated) return
    if (session?.activeRole && session?.activeClinicId) {
      router.replace(destination)
    }
  }, [isHydrated, session, destination, router])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setErrorMessage("Please enter your email address and password.")
      return
    }

    setErrorMessage("")
    setSubmitting(true)
    try {
      await loginWithCredentials(email, password)
      router.push(destination)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Invalid email or password."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell maxWidthClass="max-w-5xl">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Centralized Django Session Login */}
        <div className="lg:col-span-6">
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
                Authenticate against the Django backend session API. Your clinic and
                role (<strong className="text-[#16324F]">Clinic Admin</strong>,{" "}
                <strong className="text-[#16324F]">Dentist</strong>, or{" "}
                <strong className="text-[#16324F]">Receptionist</strong>) are assigned
                by the backend.
              </p>
            </CardHeader>

            <CardContent className="space-y-5 px-6 pt-3">
              {authError ? (
                <div
                  className="rounded-lg border border-[#16324F]/20 bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#16324F]"
                  role="status"
                >
                  Backend session check notice: {authError}
                </div>
              ) : null}

              {/* Google OAuth Pending Backend Support */}
              <div className="space-y-1.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled
                  className="h-10 w-full cursor-not-allowed rounded-lg border-[#E2E8F0] bg-[#F8FAFC] text-sm font-medium text-[#64748B]"
                >
                  <Globe className="size-4 text-[#64748B]" />
                  <span>Continue with Google (Backend Pending)</span>
                </Button>
                <p className="text-[11px] leading-relaxed text-[#64748B]">
                  Google OAuth is not configured on Django yet (no OAuth endpoint in{" "}
                  <code className="font-mono text-[#16324F]">apps/users/</code>). Use
                  email and password authentication below.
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
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doctor@clinic.com"
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                    required
                  />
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
                  <Input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                    required
                  />
                </div>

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

              <div className="space-y-2.5 border-t border-[#E2E8F0] pt-5 text-sm">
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
            </CardContent>
          </Card>
        </div>

        {/* Right: Django Session Architecture Overview */}
        <div className="space-y-4 lg:col-span-6">
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#16324F]">
                <Info className="size-4 text-[#087E8B]" />
                <span>Backend Authentication &amp; Session Handling</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-6 text-xs leading-relaxed text-[#64748B]">
              <p>
                <strong className="text-[#16324F]">1. Source of Truth:</strong> Sign-in
                posts directly to{" "}
                <code className="font-mono text-[#087E8B]">
                  POST /v1/users/auth/login/
                </code>{" "}
                via Next.js proxy{" "}
                <code className="font-mono text-[#16324F]">/api/backend/</code> and
                resolves user role and clinic attachment from{" "}
                <code className="font-mono text-[#087E8B]">
                  GET /v1/users/auth/me/
                </code>
                .
              </p>
              <p>
                <strong className="text-[#16324F]">2. HttpOnly Session Cookie:</strong>{" "}
                Django <code className="font-mono">SessionAuthentication</code> stores
                the <code className="font-mono">sessionid</code> cookie as HTTP-only—never
                written to browser <code className="font-mono">localStorage</code> or
                client JavaScript state.
              </p>
              <p>
                <strong className="text-[#16324F]">3. CSRF Protection:</strong>{" "}
                Mutating requests such as{" "}
                <code className="font-mono">POST /v1/users/auth/logout/</code> and{" "}
                <code className="font-mono">PATCH /v1/users/auth/me/</code>{" "}
                automatically read the <code className="font-mono">csrftoken</code>{" "}
                cookie and attach <code className="font-mono">X-CSRFToken</code> via
                the Axios request interceptor.
              </p>
              <p>
                <strong className="text-[#16324F]">4. Supported Clinic Roles:</strong>{" "}
                <code className="font-mono text-[#16324F]">clinic-admin</code>,{" "}
                <code className="font-mono text-[#16324F]">dentist</code>, and{" "}
                <code className="font-mono text-[#16324F]">receptionist</code>. No
                role selector is ever exposed at login.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </AuthShell>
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
