import { RoleLoginForm } from "@/components/auth/RoleLoginForm"

export default function ClinicLoginPage() {
  return (
    <RoleLoginForm
      portalScope="clinic"
      badgeText="Clinic Team Authentication"
      title="Clinic Staff Sign In"
      description="Sign in to your dental clinic workspace. Supports Clinic Admins, Dentists, Receptionists, Dental Assistants, and Accountants."
      emailPlaceholder="admin@harborview.demo"
      showForgotPassword
      showRememberMe
      showClinicOnboardingLinks
    />
  )
}
