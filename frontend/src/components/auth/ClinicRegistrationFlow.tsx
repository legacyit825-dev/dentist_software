"use client"

import { Suspense, useState, type FormEvent } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Building2, CheckCircle2, Info, Shield } from "lucide-react"

import { AuthShell } from "@/components/auth/AuthShell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MOCK_SUBSCRIPTION_PLANS } from "@/data/mockSaasData"
import type { SubscriptionPlanId } from "@/types/saas"

function isValidPlanId(value: string | null): value is SubscriptionPlanId {
  return value === "starter" || value === "professional" || value === "enterprise"
}

function ClinicRegistrationFormInner() {
  const searchParams = useSearchParams()
  const planParam = searchParams.get("plan")
  const initialPlan: SubscriptionPlanId = isValidPlanId(planParam)
    ? planParam
    : "professional"

  const [clinicName, setClinicName] = useState("")
  const [clinicEmail, setClinicEmail] = useState("")
  const [clinicPhone, setClinicPhone] = useState("")
  const [clinicAddress, setClinicAddress] = useState("")
  const [ownerName, setOwnerName] = useState("")
  const [ownerEmail, setOwnerEmail] = useState("")
  const [password, setPassword] = useState("")
  const [planId, setPlanId] = useState<SubscriptionPlanId>(initialPlan)
  const [notice, setNotice] = useState("")

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice(
      "Clinic registration is not implemented in Django yet (`backend/apps/clinics/router.py` has no registration endpoint). Add `POST /v1/clinics/register/` to create the Clinic, Subscription, and CLINIC_ADMIN user."
    )
  }

  return (
    <AuthShell maxWidthClass="max-w-5xl">
      <div className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
            <Building2 className="size-3.5" />
            <span>Clinic Onboarding &amp; Registration</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#16324F] sm:text-3xl">
            Register Your Dental Clinic Workspace
          </h1>
          <p className="text-sm leading-relaxed text-[#64748B]">
            Public registration provisions a clinic and assigns{" "}
            <strong className="text-[#16324F]">clinic-admin</strong> to the owner.
          </p>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-[#087E8B]/25 bg-[#DFF5F5]/60 p-4 text-xs leading-relaxed text-[#16324F]">
          <Info className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
          <div>
            <strong>Backend Endpoint Pending (Phase 6):</strong> Django routers{" "}
            <code className="font-mono">/v1/clinics/</code> and{" "}
            <code className="font-mono">/v1/subscriptions/</code> are currently empty.
            Use Django admin / CLI to create an initial Clinic Admin user, then sign in
            at{" "}
            <Link href="/login" className="font-semibold text-[#087E8B] underline">
              /login
            </Link>
            .
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12"
          noValidate
        >
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 lg:col-span-7">
            <CardHeader className="px-6 pb-2">
              <CardTitle className="text-lg font-semibold text-[#16324F]">
                Clinic &amp; Owner Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 px-6 pt-2">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-clinic-name" className="text-[#16324F]">
                    Clinic Name *
                  </Label>
                  <Input
                    id="reg-clinic-name"
                    placeholder="Cedar Grove Dental"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-clinic-email" className="text-[#16324F]">
                    Clinic Email *
                  </Label>
                  <Input
                    id="reg-clinic-email"
                    type="email"
                    placeholder="contact@cedargrovedental.com"
                    value={clinicEmail}
                    onChange={(e) => setClinicEmail(e.target.value)}
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-clinic-phone" className="text-[#16324F]">
                    Clinic Phone Number *
                  </Label>
                  <Input
                    id="reg-clinic-phone"
                    type="tel"
                    placeholder="(555) 390-2100"
                    value={clinicPhone}
                    onChange={(e) => setClinicPhone(e.target.value)}
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-clinic-address" className="text-[#16324F]">
                    Clinic Address *
                  </Label>
                  <Input
                    id="reg-clinic-address"
                    placeholder="740 Cedar Ave, Portland, OR"
                    value={clinicAddress}
                    onChange={(e) => setClinicAddress(e.target.value)}
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-owner-name" className="text-[#16324F]">
                    Owner / Clinic Admin Full Name *
                  </Label>
                  <Input
                    id="reg-owner-name"
                    placeholder="Dr. Nora Bennett"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-owner-email" className="text-[#16324F]">
                    Owner Email *
                  </Label>
                  <Input
                    id="reg-owner-email"
                    type="email"
                    placeholder="nora.bennett@cedargrovedental.com"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-password" className="text-[#16324F]">
                  Owner Password *
                </Label>
                <Input
                  id="reg-password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                />
              </div>

              <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                <Shield className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
                <span>
                  Assigned role: <strong className="text-[#16324F]">clinic-admin</strong>.
                  Dentist and Receptionist accounts are created exclusively via staff
                  management inside the clinic workspace.
                </span>
              </div>

              {notice ? (
                <p
                  className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
                  role="status"
                >
                  {notice}
                </p>
              ) : null}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  href="/login"
                  className="text-sm font-medium text-[#64748B] hover:text-[#087E8B]"
                >
                  Already registered? Sign in
                </Link>
                <Button
                  type="submit"
                  className="h-10 rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white hover:bg-[#087E8B]/90"
                >
                  Check Backend Support
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#16324F]">
                Subscription Plans
              </h2>
              <span className="text-xs text-[#64748B]">Seeded in backend `plans`</span>
            </div>
            <div className="space-y-3">
              {MOCK_SUBSCRIPTION_PLANS.map((plan) => {
                const isSelected = planId === plan.id
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setPlanId(plan.id)}
                    className={`w-full rounded-xl border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-[#087E8B] bg-[#DFF5F5]/60"
                        : "border-[#E2E8F0] bg-white hover:border-[#087E8B]/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-semibold text-[#16324F]">
                        {plan.name}
                      </span>
                      <span className="text-sm font-semibold text-[#087E8B]">
                        ${plan.monthlyPriceUsd}/mo
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {plan.description}
                    </p>
                    <ul className="mt-2.5 space-y-1 text-xs text-[#16324F]">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-center gap-1.5">
                          <CheckCircle2 className="size-3.5 shrink-0 text-[#087E8B]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </button>
                )
              })}
            </div>
          </div>
        </form>
      </div>
    </AuthShell>
  )
}

export function ClinicRegistrationFlow() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
          Loading clinic registration...
        </div>
      }
    >
      <ClinicRegistrationFormInner />
    </Suspense>
  )
}
