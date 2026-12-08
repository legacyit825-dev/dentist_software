"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  type ReactNode,
} from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { subscribeUnauthorized } from "@/lib/apiClient"
import {
  authService,
  type UpdateProfilePayload,
} from "@/services/authService"
import type { AuthSession, ClinicWorkspace } from "@/types/saas"

export const AUTH_ME_QUERY_KEY = ["auth", "me"] as const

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

  const meQuery = useQuery({
    queryKey: AUTH_ME_QUERY_KEY,
    queryFn: () => authService.getCurrentUser(),
    retry: false,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true,
  })

  useEffect(() => {
    return subscribeUnauthorized(() => {
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, null)
      void queryClient.invalidateQueries({ queryKey: AUTH_ME_QUERY_KEY })
    })
  }, [queryClient])

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authService.loginWithCredentials(email, password),
    onSuccess: (nextSession) => {
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, nextSession)
      void queryClient.invalidateQueries({ queryKey: ["clinic"] })
    },
  })

  const profileMutation = useMutation({
    mutationFn: (payload: UpdateProfilePayload) =>
      authService.updateCurrentUser(payload),
    onSuccess: (nextSession) => {
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, nextSession)
    },
  })

  const logoutMutation = useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, null)
      queryClient.removeQueries({
        predicate: (q) => q.queryKey[0] !== "auth",
      })
    },
  })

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

  const selectClinic = useCallback(async (clinicId: string) => {
    const current = queryClient.getQueryData<AuthSession | null>(AUTH_ME_QUERY_KEY)
    if (!current || current.activeClinicId !== clinicId) {
      throw new Error(
        "Multi-clinic switching is not yet supported by Django: each user currently belongs to a single clinic (`user.clinic`)."
      )
    }
  }, [queryClient])

  const refreshSession = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: AUTH_ME_QUERY_KEY })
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
