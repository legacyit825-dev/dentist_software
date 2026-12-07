import Link from "next/link"

import { ClinicLogo } from "@/components/shared/ClinicLogo"

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4">
      <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-8 text-center shadow-xs">
        <div className="mb-6 flex justify-center">
          <ClinicLogo />
        </div>
        <p className="text-xs font-semibold tracking-widest text-[#087E8B] uppercase">
          404 Error
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[#16324F]">
          Page Not Found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
          The page you requested could not be found. Return to the clinic homepage to
          explore our services or request an appointment.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[#087E8B] px-6 text-sm font-medium text-white transition-colors hover:bg-[#087E8B]/90"
          >
            Back to Homepage
          </Link>
        </div>
      </div>
    </div>
  )
}
