"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Info, UserCheck } from "lucide-react"

import { AuthShell } from "@/components/auth/AuthShell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function ActivateAccountPage() {
  const [token, setToken] = useState("")
  const [fullName, setFullName] = useState("")
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [notice, setNotice] = useState("")

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(
      "Staff invitation activation endpoint is not implemented in Django yet (`apps/users/router.py` has no invitation endpoints). Add `POST /v1/users/invitations/activate/` to activate invited Dentist or Receptionist accounts."
    )
  }

  return (
    <AuthShell maxWidthClass="max-w-3xl">
      <Card className="mx-auto max-w-xl rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 shadow-xs">
        <CardHeader className="px-6 pb-2">
          <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
            <UserCheck className="size-3.5" />
            <span>Staff Invitation Activation</span>
          </div>
          <CardTitle className="text-xl font-semibold text-[#16324F]">
            Activate Your Clinic Staff Account
          </CardTitle>
          <p className="text-sm text-[#64748B]">
            Staff accounts join via Clinic Admin invitations assigning{" "}
            <strong className="text-[#16324F]">dentist</strong> or{" "}
            <strong className="text-[#16324F]">receptionist</strong>.
          </p>
        </CardHeader>

        <CardContent className="space-y-4 px-6 pt-3">
          <div className="flex items-start gap-2.5 rounded-lg border border-[#087E8B]/25 bg-[#DFF5F5]/60 p-3 text-xs text-[#16324F]">
            <Info className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
            <span>
              <strong>Backend Endpoint Pending (Phase 6):</strong> Invitation token
              verification is awaiting implementation in{" "}
              <code className="font-mono">backend/apps/users/</code>.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="act-token" className="text-[#16324F]">
                Invitation Token *
              </Label>
              <Input
                id="act-token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste invitation token"
                className="h-10 border-[#E2E8F0] bg-white font-mono text-sm text-[#16324F]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="act-name" className="text-[#16324F]">
                  Full Name *
                </Label>
                <Input
                  id="act-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="act-phone" className="text-[#16324F]">
                  Phone Number
                </Label>
                <Input
                  id="act-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="act-password" className="text-[#16324F]">
                Choose Password *
              </Label>
              <Input
                id="act-password"
                type="password"
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

            <div className="flex items-center justify-between pt-2">
              <Link
                href="/login"
                className="text-sm font-medium text-[#64748B] hover:text-[#087E8B]"
              >
                Back to Sign In
              </Link>
              <Button
                type="submit"
                className="h-10 rounded-lg bg-[#087E8B] px-5 text-sm font-medium text-white hover:bg-[#087E8B]/90"
              >
                Activate Account
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AuthShell>
  )
}
