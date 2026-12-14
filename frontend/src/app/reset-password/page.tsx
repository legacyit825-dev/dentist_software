"use client"

import { Suspense, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, EyeOff, KeyRound } from "lucide-react"

import { Reveal } from "@/components/animations/Reveal"
import { SuccessCheckmark } from "@/components/animations/SuccessCheckmark"
import { AuthShell } from "@/components/auth/AuthShell"
import { PublicRouteGuard } from "@/components/auth/PublicRouteGuard"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useResetPassword } from "@/hooks/auth"
import { ApiRequestError } from "@/lib/apiClient"

function ResetPasswordInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const resetMutation = useResetPassword()

  const uid = searchParams.get("uid") ?? ""
  const token = searchParams.get("token") ?? ""

  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [validationError, setValidationError] = useState("")
  const [completed, setCompleted] = useState(false)

  const linkIncomplete = !uid.trim() || !token.trim()

  const apiError =
    resetMutation.error instanceof ApiRequestError
      ? resetMutation.error
      : resetMutation.error instanceof Error
        ? new ApiRequestError(resetMutation.error.message, 0)
        : null

  const newPasswordFieldError = apiError?.fieldErrors?.new_password?.[0]
  const errorMessage = validationError || apiError?.message || ""

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (resetMutation.isPending) return

    if (linkIncomplete) {
      setValidationError(
        "Reset link is missing uid or token parameters. Request a new password reset email."
      )
      return
    }
    if (newPassword.length < 8) {
      setValidationError("Password must be at least 8 characters long.")
      return
    }
    if (newPassword !== confirmPassword) {
      setValidationError("Passwords do not match.")
      return
    }

    setValidationError("")
    try {
      await resetMutation.mutateAsync({
        uid,
        token,
        new_password: newPassword,
      })
      setCompleted(true)
      router.push("/login?reset=success")
    } catch {
      // Handled via resetMutation.error banner below.
    }
  }

  return (
    <PublicRouteGuard>
      <AuthShell maxWidthClass="max-w-lg">
        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 shadow-xs">
          <CardHeader className="px-6 pb-2">
            <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
              <KeyRound className="size-3.5" />
              <span>Set New Password</span>
            </div>
            <CardTitle className="text-xl font-semibold text-[#16324F]">
              Reset Clinic Password
            </CardTitle>
            <p className="text-sm leading-relaxed text-[#64748B]">
              Choose a new password for your clinic account.
            </p>
          </CardHeader>

          <CardContent className="space-y-4 px-6 pt-2">
            {linkIncomplete ? (
              <div className="space-y-4">
                <p
                  className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2.5 text-xs font-medium text-[#16324F]"
                  role="alert"
                >
                  This password reset URL is missing required <code className="font-mono">uid</code>{" "}
                  or <code className="font-mono">token</code> query parameters.
                </p>
                <div className="flex items-center justify-between text-xs">
                  <Link
                    href="/forgot-password"
                    className="font-medium text-[#087E8B] hover:underline"
                  >
                    Request a new reset link
                  </Link>
                  <Link
                    href="/login"
                    className="font-medium text-[#64748B] hover:text-[#087E8B]"
                  >
                    Back to Sign In
                  </Link>
                </div>
              </div>
            ) : completed ? (
              <Reveal
                immediate
                distance={8}
                duration={0.35}
                className="flex items-start gap-2.5 rounded-lg border border-[#087E8B]/30 bg-[#DFF5F5] p-3.5 text-xs text-[#16324F]"
              >
                <SuccessCheckmark className="mt-0.5" />
                <span>Password updated successfully. Redirecting to login...</span>
              </Reveal>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="rp-new-pass" className="text-[#16324F]">
                    New Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="rp-new-pass"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value)
                        if (validationError) setValidationError("")
                      }}
                      placeholder="Minimum 8 characters"
                      aria-invalid={Boolean(newPasswordFieldError)}
                      className="h-10 border-[#E2E8F0] bg-white pr-10 text-[#16324F]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] hover:text-[#087E8B]"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  {newPasswordFieldError ? (
                    <p className="text-xs text-[#16324F]">{newPasswordFieldError}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rp-confirm-pass" className="text-[#16324F]">
                    Confirm New Password
                  </Label>
                  <Input
                    id="rp-confirm-pass"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value)
                      if (validationError) setValidationError("")
                    }}
                    placeholder="Re-enter new password"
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
                  disabled={resetMutation.isPending}
                  className="h-10 w-full rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
                >
                  {resetMutation.isPending
                    ? "Updating Password..."
                    : "Confirm Password Reset"}
                </Button>

                <div className="text-center">
                  <Link
                    href="/login"
                    className="text-xs font-medium text-[#64748B] hover:text-[#087E8B]"
                  >
                    Back to Sign In
                  </Link>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </AuthShell>
    </PublicRouteGuard>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
          Loading password reset...
        </div>
      }
    >
      <ResetPasswordInner />
    </Suspense>
  )
}
