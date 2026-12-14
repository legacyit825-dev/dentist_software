"use client"

import { Suspense, useEffect, type ReactNode } from "react"
import { useRouter, useSearchParams } from "next/navigation"

import { useAuth } from "@/providers/AuthProvider"

interface PublicRouteGuardProps {
  children: ReactNode
}

function getSafeRedirectPath(nextParam: string | null): string {
  if (
    nextParam &&
    nextParam.startsWith("/dashboard") &&
    !nextParam.startsWith("//")
  ) {
    return nextParam
  }
  return "/dashboard"
}

function PublicRouteGuardInner({ children }: PublicRouteGuardProps) {
  const { session, isHydrated } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

  const isAuthenticatedWorkspaceUser = Boolean(
    session?.activeRole && session?.activeClinicId
  )
  const target = getSafeRedirectPath(searchParams.get("next"))

  useEffect(() => {
    if (!isHydrated) return
    if (isAuthenticatedWorkspaceUser) {
      router.replace(target)
    }
  }, [isHydrated, isAuthenticatedWorkspaceUser, target, router])

  if (!isHydrated || isAuthenticatedWorkspaceUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div
            className="size-8 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#087E8B]"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-[#64748B]">
            Checking session status...
          </p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

export function PublicRouteGuard({ children }: PublicRouteGuardProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
          Loading...
        </div>
      }
    >
      <PublicRouteGuardInner>{children}</PublicRouteGuardInner>
    </Suspense>
  )
}
