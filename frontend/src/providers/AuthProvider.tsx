"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  type ReactNode,
} from "react"
import { useQueryClient } from "@tanstack/react-query"

import {
  useCurrentUser,
  useLogin,
  useLogout,
  useUpdateProfile,
} from "@/hooks/auth"
import { subscribeUnauthorized } from "@/lib/apiClient"
import { clearTokens } from "@/lib/tokenStorage"
import { authKeys, type UpdateProfilePayload } from "@/services/authService"
import type { AuthSession, ClinicWorkspace } from "@/types/saas"

export const AUTH_ME_QUERY_KEY = authKeys.me()

interface AuthContextValue {
  session: AuthSession | null
  isHydrated: boolean
  isLoading: boolean
  authError: string | null
  activeClinic: ClinicWorkspace | null
  userClinics: ClinicWorkspace[]
  loginWithCredentials: (
    email: string,
    password: string
  ) => Promise<AuthSession>
  updateProfile: (payload: UpdateProfilePayload) => Promise<AuthSession>
  logout: () => Promise<void>
  selectClinic: (clinicId: string) => Promise<void>
  refreshSession: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const meQuery = useCurrentUser()
  const loginMutation = useLogin()
  const profileMutation = useUpdateProfile()
  const logoutMutation = useLogout()

  useEffect(() => {
    return subscribeUnauthorized(() => {
      clearTokens()
      queryClient.setQueryData(authKeys.me(), null)
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== authKeys.all[0],
      })
    })
  }, [queryClient])

  const loginWithCredentials = useCallback(
    async (email: string, password: string) => {
      return loginMutation.mutateAsync({ email, password })
    },
    [loginMutation]
  )

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload) => {
      return profileMutation.mutateAsync(payload)
    },
    [profileMutation]
  )

  const logout = useCallback(async () => {
    await logoutMutation.mutateAsync()
  }, [logoutMutation])

  const selectClinic = useCallback(
    async (clinicId: string) => {
      const current = queryClient.getQueryData<AuthSession | null>(authKeys.me())
      if (!current || current.activeClinicId !== clinicId) {
        throw new Error(
          "Multi-clinic switching is not supported by the backend: each user is linked to one clinic (`user.clinic`)."
        )
      }
    },
    [queryClient]
  )

  const refreshSession = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: authKeys.me() })
  }, [queryClient])

  const session = meQuery.data ?? null
  const activeClinic = session?.clinic ?? null
  const userClinics = activeClinic ? [activeClinic] : []

  return (
    <AuthContext.Provider
      value={{
        session,
        isHydrated: !meQuery.isPending,
        isLoading: meQuery.isPending || meQuery.isFetching,
        authError:
          meQuery.error instanceof Error ? meQuery.error.message : null,
        activeClinic,
        userClinics,
        loginWithCredentials,
        updateProfile,
        logout,
        selectClinic,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return ctx
}
