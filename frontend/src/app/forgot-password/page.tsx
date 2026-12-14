"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Info, KeyRound, Mail } from "lucide-react"

import { AuthShell } from "@/components/auth/AuthShell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [notice, setNotice] = useState("")

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(
      "Password recovery is not exposed as a REST endpoint in Django yet. Implement `POST /v1/users/auth/password-reset/` and `POST /v1/users/auth/password-reset/confirm/` in `backend/apps/users/` or reset credentials via Django admin."
    )
  }

  return (
    <AuthShell maxWidthClass="max-w-lg">
      <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 shadow-xs">
        <CardHeader className="px-6 pb-2">
          <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
            <KeyRound className="size-3.5" />
            <span>Password Recovery</span>
          </div>
          <CardTitle className="text-xl font-semibold text-[#16324F]">
            Reset Your Clinic Password
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4 px-6 pt-2">
          <div className="flex items-start gap-2.5 rounded-lg border border-[#087E8B]/25 bg-[#DFF5F5]/60 p-3 text-xs leading-relaxed text-[#16324F]">
            <Info className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
            <span>
              Only <code className="font-mono">login/</code>,{" "}
              <code className="font-mono">logout/</code>, and{" "}
              <code className="font-mono">me/</code> exist in{" "}
              <code className="font-mono">apps/users/urls.py</code> right now.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="fp-email" className="text-[#16324F]">
                Registered Work Email
              </Label>
              <Input
                id="fp-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@clinic.com"
                className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
              />
            </div>

            {notice ? (
              <p
                className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
                role="status"
              >
                {notice}
              </p>
            ) : null}

            <Button
              type="submit"
              className="h-10 w-full rounded-lg bg-[#087E8B] text-sm font-medium text-white hover:bg-[#087E8B]/90"
            >
              <Mail className="size-4" />
              <span>Request Reset Instructions</span>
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
  )
}
