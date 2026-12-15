"use client"

import { SaasLogo } from "@/components/marketing/SaasLogo"

interface ClinicLogoProps {
  variant?: "default" | "light"
  className?: string
}

export function ClinicLogo({ variant = "default", className }: ClinicLogoProps) {
  return <SaasLogo variant={variant} className={className} />
}
