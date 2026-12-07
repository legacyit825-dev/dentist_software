"use client"

import Link from "next/link"
import { ArrowRight, Building2, Lock, Stethoscope, User } from "lucide-react"

import { AuthShell } from "@/components/auth/AuthShell"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function LoginGatewayPage() {
  const portals = [
    {
      href: "/clinic-login",
      badge: "Clinic Workspaces",
      title: "Clinic Staff Login",
      description:
        "For Clinic Admins, Dentists, Receptionists, Dental Assistants, and Accountants.",
      roles: "5 Clinic Roles · Multi-Clinic Switcher",
      icon: Stethoscope,
      cta: "Open Clinic Login",
      primary: true,
    },
    {
      href: "/portal-login",
      badge: "Patient Care",
      title: "Patient Portal Login",
      description:
        "For patients checking personal appointments, prescriptions, and clinic invoices.",
      roles: "PATIENT Role Only",
      icon: User,
      cta: "Open Patient Portal Login",
      primary: false,
    },
    {
      href: "/platform-login",
      badge: "Restricted",
      title: "Platform Admin Login",
      description:
        "Restricted portal for SaaS Platform Super Administrators managing clinic subscriptions.",
      roles: "SUPER_ADMIN Role Only",
      icon: Lock,
      cta: "Open Platform Login",
      primary: false,
    },
  ]

  return (
    <AuthShell maxWidthClass="max-w-5xl">
      <div className="space-y-8">
        <div className="mx-auto max-w-2xl space-y-2 text-center">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-md bg-[#DFF5F5] px-2.5 py-1 text-xs font-medium text-[#087E8B]">
            <Building2 className="size-3.5" />
            <span>Role-Based Authentication Entry Points</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#16324F] sm:text-3xl">
            Choose Your Sign-In Portal
          </h1>
          <p className="text-sm leading-relaxed text-[#64748B]">
            Each user group signs in through a dedicated entry point enforcing
            role-scoped workspace access.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {portals.map((portal) => {
            const Icon = portal.icon
            return (
              <Card
                key={portal.href}
                className={`flex flex-col justify-between rounded-xl border bg-white py-6 ring-0 ${
                  portal.primary
                    ? "border-[#087E8B] shadow-xs"
                    : "border-[#E2E8F0]"
                }`}
              >
                <CardHeader className="px-6 pb-2">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-[#DFF5F5] text-[#087E8B]">
                      <Icon className="size-5" />
                    </span>
                    <Badge variant={portal.primary ? "default" : "outline"}>
                      {portal.badge}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg font-semibold text-[#16324F]">
                    {portal.title}
                  </CardTitle>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between space-y-5 px-6 pt-1">
                  <div className="space-y-2">
                    <p className="text-sm leading-relaxed text-[#64748B]">
                      {portal.description}
                    </p>
                    <p className="text-xs font-medium text-[#16324F]">
                      {portal.roles}
                    </p>
                  </div>

                  <Link
                    href={portal.href}
                    className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors ${
                      portal.primary
                        ? "bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                        : "border border-[#E2E8F0] bg-white text-[#16324F] hover:border-[#087E8B] hover:bg-[#DFF5F5]/60 hover:text-[#087E8B]"
                    }`}
                  >
                    <span>{portal.cta}</span>
                    <ArrowRight className="size-4" />
                  </Link>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </AuthShell>
  )
}
