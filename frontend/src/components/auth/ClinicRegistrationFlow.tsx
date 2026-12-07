"use client"

import { Suspense, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowRight, Building2, CheckCircle2, Shield } from "lucide-react"

import { AuthShell } from "@/components/auth/AuthShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MOCK_SUBSCRIPTION_PLANS } from "@/data/mockSaasData"
import { useAuth } from "@/providers/AuthProvider"
import type { ClinicRegistrationResult, SubscriptionPlanId } from "@/types/saas"

function isValidPlanId(value: string | null): value is SubscriptionPlanId {
  return value === "starter" || value === "professional" || value === "enterprise"
}

function ClinicRegistrationFormInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { registerClinic } = useAuth()

  const planParam = searchParams.get("plan")
  const initialPlan: SubscriptionPlanId = isValidPlanId(planParam)
    ? planParam
    : "professional"

  const [clinicName, setClinicName] = useState("")
  const [ownerName, setOwnerName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [address, setAddress] = useState("")
  const [password, setPassword] = useState("")
  const [planId, setPlanId] = useState<SubscriptionPlanId>(initialPlan)
  const [errorMessage, setErrorMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [createdResult, setCreatedResult] =
    useState<ClinicRegistrationResult | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (
      !clinicName.trim() ||
      !ownerName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !address.trim() ||
      password.length < 8
    ) {
      setErrorMessage(
        "Please complete all clinic and owner fields (password minimum 8 characters)."
      )
      return
    }

    setErrorMessage("")
    setSubmitting(true)
    try {
      const result = await registerClinic({
        clinicName,
        ownerName,
        email,
        phone,
        address,
        password,
        planId,
      })
      setCreatedResult(result)
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not complete clinic registration."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell maxWidthClass="max-w-5xl">
      {createdResult ? (
        <Card className="mx-auto max-w-2xl rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 shadow-xs">
          <CardHeader className="px-6 pb-2">
            <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-[#DFF5F5] text-[#087E8B]">
              <CheckCircle2 className="size-6" />
            </div>
            <CardTitle className="text-2xl font-semibold text-[#16324F]">
              Clinic Workspace Created
            </CardTitle>
            <p className="text-sm text-[#64748B]">
              Your dental clinic tenant workspace and Clinic Admin account have been
              initialized in the frontend demo store.
            </p>
          </CardHeader>

          <CardContent className="space-y-5 px-6 pt-3">
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-[#64748B] uppercase">
                  Clinic Name
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#16324F]">
                  {createdResult.clinic.name}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#64748B] uppercase">
                  Clinic ID (Tenant Scope)
                </p>
                <p className="mt-0.5 font-mono text-xs font-semibold text-[#087E8B]">
                  {createdResult.clinic.id}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#64748B] uppercase">
                  Owner &amp; Role
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#16324F]">
                  {createdResult.adminUser.fullName}{" "}
                  <Badge className="ml-1">CLINIC_ADMIN</Badge>
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#64748B] uppercase">
                  Subscription Plan
                </p>
                <p className="mt-0.5 text-sm font-medium capitalize text-[#16324F]">
                  {createdResult.clinic.planId}
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-end gap-3 sm:flex-row">
              <Link
                href="/clinic-login"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#16324F] hover:bg-[#F8FAFC]"
              >
                Back to Staff Sign In
              </Link>
              <Button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="h-10 rounded-lg bg-[#087E8B] px-5 text-sm font-medium text-white hover:bg-[#087E8B]/90"
              >
                <span>Open Clinic Dashboard</span>
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
              <Building2 className="size-3.5" />
              <span>Multi-Tenant Clinic Onboarding</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#16324F] sm:text-3xl">
              Register Your Dental Clinic Workspace
            </h1>
            <p className="text-sm leading-relaxed text-[#64748B]">
              Create an isolated workspace for your clinic. Public registration
              automatically provisions your owner account as{" "}
              <strong className="text-[#16324F]">CLINIC_ADMIN</strong> and never permits
              platform-level role selection.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-8 lg:grid-cols-12"
            noValidate
          >
            <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0 lg:col-span-7">
              <CardHeader className="px-6 pb-2">
                <CardTitle className="text-lg font-semibold text-[#16324F]">
                  Clinic &amp; Administrator Details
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
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-owner-name" className="text-[#16324F]">
                      Owner Full Name *
                    </Label>
                    <Input
                      id="reg-owner-name"
                      placeholder="Dr. Nora Bennett"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-email" className="text-[#16324F]">
                      Admin Email *
                    </Label>
                    <Input
                      id="reg-email"
                      type="email"
                      placeholder="owner@cedargrovedental.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-phone" className="text-[#16324F]">
                      Clinic Phone *
                    </Label>
                    <Input
                      id="reg-phone"
                      type="tel"
                      placeholder="(555) 390-2100"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-address" className="text-[#16324F]">
                    Clinic Street Address *
                  </Label>
                  <Input
                    id="reg-address"
                    placeholder="740 Cedar Ave, Suite 120, Portland, OR"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reg-password" className="text-[#16324F]">
                    Account Password *
                  </Label>
                  <Input
                    id="reg-password"
                    type="password"
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10 border-[#E2E8F0] bg-white text-[#16324F]"
                    required
                  />
                </div>

                <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                  <Shield className="mt-0.5 size-4 shrink-0 text-[#087E8B]" />
                  <span>
                    Assigned role: <strong className="text-[#16324F]">CLINIC_ADMIN</strong>.
                    Additional dentists and staff can be invited from your clinic
                    dashboard after registration.
                  </span>
                </div>

                {errorMessage ? (
                  <p
                    className="rounded-md border border-[#087E8B]/30 bg-[#DFF5F5] px-3 py-2 text-xs font-medium text-[#16324F]"
                    role="alert"
                  >
                    {errorMessage}
                  </p>
                ) : null}

                <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <Link
                    href="/clinic-login"
                    className="text-sm font-medium text-[#64748B] hover:text-[#087E8B]"
                  >
                    Already registered? Sign in
                  </Link>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-10 rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white hover:bg-[#087E8B]/90"
                  >
                    {submitting ? "Creating Workspace..." : "Create Clinic Workspace"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Subscription Plan Selection */}
            <div className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#16324F]">
                  Select Subscription Plan
                </h2>
                <span className="text-xs text-[#64748B]">Placeholder Pricing</span>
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
      )}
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
