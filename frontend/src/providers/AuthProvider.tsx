"use client"

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react"

import { authService, type LoginResult } from "@/services/authService"
import { readMockState, resetMockSaasData } from "@/services/mockStore"
import type {
  AuthSession,
  ClinicRegistrationPayload,
  ClinicRegistrationResult,
  ClinicWorkspace,
  LoginPortalScope,
} from "@/types/saas"

interface AuthContextValue {
  session: AuthSession | null
  isHydrated: boolean
  activeClinic: ClinicWorkspace | null
  userClinics: ClinicWorkspace[]
  login: (email: string, password: string) => Promise<LoginResult>
  loginWithPortalScope: (
    email: string,
    password: string,
    portalScope: LoginPortalScope,
    rememberMe?: boolean
  ) => Promise<LoginResult>
  logout: () => Promise<void>
  selectClinic: (clinicId: string) => Promise<AuthSession>
  registerClinic: (
    payload: ClinicRegistrationPayload
  ) => Promise<ClinicRegistrationResult>
  activateInvitation: (input: {
    token: string
    fullName: string
    password: string
    phone: string
  }) => Promise<AuthSession>
  refreshAuth: () => void
  resetDemoWorkspace: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const listeners = new Set<() => void>()
let cachedSnapshotKey = ""
let cachedSession: AuthSession | null = null

function notifyAuthChange() {
  cachedSnapshotKey = ""
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (typeof window !== "undefined") {
    const onStorage = () => notifyAuthChange()
    window.addEventListener("storage", onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener("storage", onStorage)
    }
  }
  return () => {
    listeners.delete(listener)
  }
}

function getClientSnapshot(): AuthSession | null {
  const session = authService.getSessionSync()
  const key = session ? JSON.stringify(session) : "null"
  if (key !== cachedSnapshotKey) {
    cachedSnapshotKey = key
    cachedSession = session
  }
  return cachedSession
}

function getServerSnapshot(): AuthSession | null {
  return null
}

function subscribeHydration() {
  return () => {}
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  )
  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  )

  const refreshAuth = useCallback(() => {
    notifyAuthChange()
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.loginWithCredentials(email, password)
    notifyAuthChange()
    return result
  }, [])

  const loginWithPortalScope = useCallback(
    async (
      email: string,
      password: string,
      portalScope: LoginPortalScope,
      rememberMe = true
    ) => {
      const result = await authService.loginWithPortalScope(
        email,
        password,
        portalScope,
        rememberMe
      )
      notifyAuthChange()
      return result
    },
    []
  )

  const logout = useCallback(async () => {
    await authService.logout()
    notifyAuthChange()
  }, [])

  const selectClinic = useCallback(async (clinicId: string) => {
    const updated = await authService.selectClinic(clinicId)
    notifyAuthChange()
    return updated
  }, [])

  const registerClinic = useCallback(
    async (payload: ClinicRegistrationPayload) => {
      const result = await authService.registerClinic(payload)
      notifyAuthChange()
      return result
    },
    []
  )

  const activateInvitation = useCallback(
    async (input: {
      token: string
      fullName: string
      password: string
      phone: string
    }) => {
      const nextSession = await authService.activateStaffInvitation(input)
      notifyAuthChange()
      return nextSession
    },
    []
  )

  const resetDemoWorkspace = useCallback(() => {
    resetMockSaasData()
    notifyAuthChange()
  }, [])

  let userClinics: ClinicWorkspace[] = []
  let activeClinic: ClinicWorkspace | null = null

  if (isHydrated && session) {
    const state = readMockState()
    const allowedIds = new Set(
      session.memberships.filter((m) => m.isActive).map((m) => m.clinicId)
    )
    userClinics = state.clinics.filter((c) => allowedIds.has(c.id))
    activeClinic =
      userClinics.find((c) => c.id === session.activeClinicId) ?? null
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        isHydrated,
        activeClinic,
        userClinics,
        login,
        loginWithPortalScope,
        logout,
        selectClinic,
        registerClinic,
        activateInvitation,
        refreshAuth,
        resetDemoWorkspace,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
