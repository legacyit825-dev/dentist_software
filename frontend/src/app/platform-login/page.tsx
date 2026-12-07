import { RoleLoginForm } from "@/components/auth/RoleLoginForm"

export default function PlatformLoginPage() {
  return (
    <RoleLoginForm
      portalScope="platform"
      badgeText="Restricted Platform Access"
      title="Platform Admin Sign In"
      description="Private sign-in entry point for SaaS Platform Super Administrators. Public registration is disabled here."
      emailPlaceholder="superadmin@dentalops.demo"
      showForgotPassword={false}
      showRememberMe
      showClinicOnboardingLinks={false}
      restrictedNote="Restricted access: only SUPER_ADMIN accounts can authenticate through this portal. Clinic staff and patient accounts are rejected."
    />
  )
}
