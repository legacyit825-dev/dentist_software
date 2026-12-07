"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { CheckCircle2, KeyRound, Mail } from "lucide-react"

import { AuthShell } from "@/components/auth/AuthShell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authService } from "@/services/authService"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("admin@harborview.demo")
  const [generatedToken, setGeneratedToken] = useState("")
  const [tokenInput, setTokenInput] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [step, setStep] = useState<"request" | "reset" | "done">("request")
  const [errorMessage, setErrorMessage] = useState("")

  async function handleRequestReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage("")
    try {
      const { resetToken } = await authService.requestPasswordReset(email)
      setGeneratedToken(resetToken)
      setTokenInput(resetToken)
      setStep("reset")
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to initiate password reset."
      )
    }
  }

  async function handleCompleteReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (newPassword.length < 8) {
      setErrorMessage("Please enter a new password of at least 8 characters.")
      return
    }
    setErrorMessage("")
    try {
      await authService.resetPassword(tokenInput, newPassword)
      setStep("done")
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to reset password."
      )
    }
  }

  return (
    <AuthShell maxWidthClass="max-w-lg">
      <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 shadow-xs">
        <CardHeader className="px-6 pb-2">
          <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
            <KeyRound className="size-3.5" />
            <span>Simulated Password Recovery</span>
          </div>
          <CardTitle className="text-xl font-semibold text-[#16324F]">
            {step === "request"
              ? "Forgot Your Password?"
              : step === "reset"
                ? "Set a New Password"
                : "Password Updated"}
          </CardTitle>
          <p className="text-sm text-[#64748B]">
            {step === "request"
              ? "Enter a demo account email to generate a simulated reset token."
              : step === "reset"
                ? "Verify the simulated token below and choose a new password."
                : "Your demo password has been updated for this browser session."}
          </p>
        </CardHeader>

        <CardContent className="px-6 pt-3">
          {step === "request" ? (
            <form onSubmit={handleRequestReset} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="fp-email" className="text-[#16324F]">
                  Account Email
                </Label>
                <Input
                  id="fp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@harborview.demo"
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
                className="h-10 w-full rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
              >
                <Mail className="size-4" />
                <span>Send Simulated Reset Link</span>
              </Button>
            </form>
          ) : null}

          {step === "reset" ? (
            <form onSubmit={handleCompleteReset} className="space-y-4" noValidate>
              <div className="rounded-lg border border-[#087E8B]/25 bg-[#DFF5F5] p-3 text-xs text-[#16324F]">
                Simulated email delivery token:{" "}
                <strong className="font-mono">{generatedToken}</strong>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fp-token" className="text-[#16324F]">
                  Reset Token
                </Label>
                <Input
                  id="fp-token"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  className="h-10 border-[#E2E8F0] bg-white font-mono text-sm text-[#16324F]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fp-new-pass" className="text-[#16324F]">
                  New Password
                </Label>
                <Input
                  id="fp-new-pass"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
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
                className="h-10 w-full rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
              >
                Update Password
              </Button>
            </form>
          ) : null}

          {step === "done" ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5] p-4 text-sm text-[#16324F]">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#087E8B]" />
                <span>
                  Password reset succeeded for <strong>{email}</strong>. You can now
                  sign in with your updated password.
                </span>
              </div>
              <Link
                href="/login"
                className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
              >
                Return to Sign In
              </Link>
            </div>
          ) : null}

          <div className="mt-5 border-t border-[#E2E8F0] pt-4 text-center">
            <Link
              href="/login"
              className="text-xs font-medium text-[#64748B] hover:text-[#087E8B]"
            >
              Back to Sign In
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  )
}
