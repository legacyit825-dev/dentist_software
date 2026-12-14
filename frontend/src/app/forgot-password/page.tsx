"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { KeyRound, Mail } from "lucide-react"

import { Reveal } from "@/components/animations/Reveal"
import { SuccessCheckmark } from "@/components/animations/SuccessCheckmark"
import { AuthShell } from "@/components/auth/AuthShell"
import { PublicRouteGuard } from "@/components/auth/PublicRouteGuard"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useForgotPassword } from "@/hooks/auth"

export default function ForgotPasswordPage() {
  const forgotMutation = useForgotPassword()
  const [email, setEmail] = useState("")
  const [validationError, setValidationError] = useState("")
  const [successDetail, setSuccessDetail] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (forgotMutation.isPending) return

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setValidationError("Please enter a valid registered email address.")
      return
    }

    setValidationError("")
    setSuccessDetail("")
    try {
      const response = await forgotMutation.mutateAsync(trimmedEmail)
      setSuccessDetail(
        response.detail ||
          "If that email is registered, a password reset link has been sent."
      )
    } catch {
      // Handled via forgotMutation.error banner below.
    }
  }

  const errorMessage =
    validationError ||
    (forgotMutation.error instanceof Error ? forgotMutation.error.message : "")

  return (
    <PublicRouteGuard>
      <AuthShell maxWidthClass="max-w-lg">
        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 shadow-xs">
          <CardHeader className="px-6 pb-2">
            <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
              <KeyRound className="size-3.5" />
              <span>Password Recovery</span>
            </div>
            <CardTitle className="text-xl font-semibold text-[#16324F]">
              Forgot Your Password?
            </CardTitle>
            <p className="text-sm leading-relaxed text-[#64748B]">
              Enter your clinic account email address to receive a password reset link.
            </p>
          </CardHeader>

          <CardContent className="space-y-4 px-6 pt-2">
            {successDetail ? (
              <Reveal
                immediate
                distance={8}
                duration={0.35}
                className="flex items-start gap-2.5 rounded-lg border border-[#087E8B]/30 bg-[#DFF5F5] p-3.5 text-xs leading-relaxed text-[#16324F]"
              >
                <SuccessCheckmark className="mt-0.5" />
                <span role="status">{successDetail}</span>
              </Reveal>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="fp-email" className="text-[#16324F]">
                  Registered Work Email
                </Label>
                <Input
                  id="fp-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (validationError) setValidationError("")
                  }}
                  placeholder="user@clinic.com"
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
                disabled={forgotMutation.isPending}
                className="h-10 w-full rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
              >
                <Mail className="size-4" />
                <span>
                  {forgotMutation.isPending
                    ? "Sending Reset Link..."
                    : "Send Reset Link"}
                </span>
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
          </CardContent>
        </Card>
      </AuthShell>
    </PublicRouteGuard>
  )
}
