"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { UserCheck } from "lucide-react"

import { AuthShell } from "@/components/auth/AuthShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/providers/AuthProvider"
import { readMockState } from "@/services/mockStore"

export default function ActivateAccountPage() {
  const router = useRouter()
  const { isHydrated, activateInvitation } = useAuth()

  const pendingInvites = isHydrated
    ? readMockState().invitations.filter((inv) => inv.status === "PENDING")
    : []

  const [token, setToken] = useState("INV-HV-ORTHO-2026")
  const [fullName, setFullName] = useState("Dr. Sophia Rodriguez")
  const [phone, setPhone] = useState("(555) 234-8919")
  const [password, setPassword] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const matchedInvite = isHydrated
    ? readMockState().invitations.find(
        (inv) => inv.token.toLowerCase() === token.trim().toLowerCase()
      ) ?? null
    : null

  const matchedClinic = matchedInvite
    ? readMockState().clinics.find((c) => c.id === matchedInvite.clinicId) ?? null
    : null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token.trim() || !fullName.trim() || password.length < 8) {
      setErrorMessage(
        "Please enter a valid invitation token, your full name, and a password (min 8 chars)."
      )
      return
    }

    setErrorMessage("")
    setSubmitting(true)
    try {
      await activateInvitation({
        token,
        fullName,
        phone,
        password,
      })
      router.push("/dashboard")
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not activate staff invitation."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell maxWidthClass="max-w-4xl">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 shadow-xs lg:col-span-7">
          <CardHeader className="px-6 pb-2">
            <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
              <UserCheck className="size-3.5" />
              <span>Staff Invitation Activation</span>
            </div>
            <CardTitle className="text-xl font-semibold text-[#16324F]">
              Activate Your Clinic Staff Account
            </CardTitle>
            <p className="text-sm text-[#64748B]">
              Staff accounts are created exclusively via Clinic Admin invitations. Enter
              your invitation token and set a password to join your clinic workspace.
            </p>
          </CardHeader>

          <CardContent className="px-6 pt-3">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="act-token" className="text-[#16324F]">
                  Invitation Token *
                </Label>
                <Input
                  id="act-token"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="h-10 border-[#E2E8F0] bg-white font-mono text-sm text-[#16324F]"
                  required
                />
              </div>

              {matchedInvite ? (
                <div className="rounded-lg border border-[#087E8B]/25 bg-[#DFF5F5]/70 p-3 text-xs text-[#16324F]">
                  <p className="font-semibold">
                    Invited to {matchedClinic?.name ?? matchedInvite.clinicId}
                  </p>
                  <p className="mt-1">
                    Assigned Role: <Badge>{matchedInvite.role}</Badge> ({matchedInvite.email})
                  </p>
                </div>
              ) : null}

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
                    required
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

              <div className="flex items-center justify-between pt-2">
                <Link
                  href="/clinic-login"
                  className="text-sm font-medium text-[#64748B] hover:text-[#087E8B]"
                >
                  Back to Sign In
                </Link>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-10 rounded-lg bg-[#087E8B] px-5 text-sm font-medium text-white hover:bg-[#087E8B]/90"
                >
                  {submitting ? "Activating..." : "Activate & Enter Workspace"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Pending Demo Invitations */}
        <div className="space-y-3 lg:col-span-5">
          <h2 className="text-base font-semibold text-[#16324F]">
            Pending Demo Invitations
          </h2>
          <p className="text-xs leading-relaxed text-[#64748B]">
            Click any pending invitation below to load its simulated token, or create
            new invitations from the Clinic Admin Staff Management screen.
          </p>

          {pendingInvites.length === 0 ? (
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-5 ring-0">
              <CardContent className="px-5 text-sm text-[#64748B]">
                All simulated invitations have been activated. Invite a new staff member
                as Clinic Admin to test another activation.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {pendingInvites.map((inv) => (
                <Card
                  key={inv.id}
                  className="rounded-xl border border-[#E2E8F0] bg-white py-4 ring-0"
                >
                  <CardContent className="space-y-2 px-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#087E8B]">
                        {inv.token}
                      </span>
                      <Badge>{inv.role}</Badge>
                    </div>
                    <p className="text-sm font-medium text-[#16324F]">
                      {inv.fullName}
                    </p>
                    <p className="text-xs text-[#64748B]">{inv.email}</p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setToken(inv.token)
                        setFullName(inv.fullName)
                        setErrorMessage("")
                      }}
                      className="h-8 w-full border-[#E2E8F0] text-xs font-medium text-[#16324F] hover:border-[#087E8B] hover:bg-[#DFF5F5]/60"
                    >
                      Use This Invitation
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </AuthShell>
  )
}
