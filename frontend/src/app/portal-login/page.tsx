import { RoleLoginForm } from "@/components/auth/RoleLoginForm"

export default function PortalLoginPage() {
  return (
    <RoleLoginForm
      portalScope="patient"
      badgeText="Patient Portal Access"
      title="Patient Portal Sign In"
      description="View your upcoming dental appointments, treatment summaries, prescriptions, and billing statements at your clinic."
      emailPlaceholder="patient@harborview.demo"
      showForgotPassword
      showRememberMe
      showClinicOnboardingLinks={false}
      restrictedNote="Patient portal accounts can view personal care records only and cannot access clinic staff dashboards."
    />
  )
}
