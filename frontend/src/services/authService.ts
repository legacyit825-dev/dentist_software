import { normalizeBackendRole } from "@/config/roles"
import { apiClient, ApiRequestError } from "@/lib/apiClient"
import {
  clearTokens,
  getRefreshToken,
  hasStoredAuthTokens,
  setTokens,
} from "@/lib/tokenStorage"
import type {
  AuthSession,
  BackendUserDto,
  ClinicMembership,
  ClinicWorkspace,
  LoginResponseDto,
} from "@/types/saas"

/**
 * Centralized Authentication API & Query Keys for Django `/v1/users/auth/*`.
 *
 * Uses SimpleJWT Bearer tokens (`access` + rotating `refresh`) returned by
 * `POST /v1/users/auth/login/` and refreshed via `POST /v1/users/auth/token/refresh/`.
 */

export const authKeys = {
  all: ["auth"] as const,
  me: () => [...authKeys.all, "me"] as const,
}

export interface UpdateProfilePayload {
  name?: string
  phone?: string
  specialization?: string
  license_number?: string
}

export interface ChangePasswordPayload {
  current_password: string
  new_password: string
}

export interface PasswordResetConfirmPayload {
  uid: string
  token: string
  new_password: string
}

export function mapBackendUserToSession(dto: BackendUserDto): AuthSession {
  const activeRole = normalizeBackendRole(dto.role?.slug)
  const activeClinicId = dto.clinic ? String(dto.clinic.id) : null

  const clinic: ClinicWorkspace | null = dto.clinic
    ? {
        id: String(dto.clinic.id),
        name: dto.clinic.name,
        slug: dto.clinic.slug,
        city: "",
        address: "",
        phone: "",
        email: "",
        planId: "professional",
        status: "ACTIVE",
        createdAt: "",
        onboardingCompleted: true,
        allowReceptionistBilling: true,
        workingHours: "",
        timezone: "UTC",
      }
    : null

  const memberships: ClinicMembership[] =
    dto.clinic && activeRole
      ? [
          {
            id: `django-${dto.id}-${dto.clinic.id}`,
            userId: String(dto.id),
            clinicId: String(dto.clinic.id),
            role: activeRole,
            isActive: dto.is_active,
            title: dto.role?.name ?? activeRole,
            joinedAt: "",
          },
        ]
      : []

  return {
    userId: String(dto.id),
    fullName: dto.name || dto.email,
    email: dto.email,
    slug: dto.slug,
    phone: dto.phone ?? "",
    specialization: dto.specialization ?? "",
    licenseNumber: dto.license_number ?? "",
    isActive: dto.is_active,
    isStaff: dto.is_staff,
    isSuperuser: Boolean(dto.is_superuser),
    permissions: Array.isArray(dto.permissions) ? dto.permissions : [],
    provider: "credentials",
    memberships,
    activeClinicId,
    activeRole,
    backendRole: dto.role,
    clinic,
  }
}

export const authService = {
  async loginWithCredentials(
    email: string,
    password: string
  ): Promise<AuthSession> {
    const response = await apiClient.post<LoginResponseDto>("/users/auth/login", {
      email: email.trim(),
      password,
    })
    const { access, refresh, user } = response.data
    setTokens(access, refresh)
    return mapBackendUserToSession(user)
  },

  async getCurrentUser(): Promise<AuthSession | null> {
    if (!hasStoredAuthTokens()) {
      return null
    }
    try {
      const response = await apiClient.get<BackendUserDto>("/users/auth/me")
      return mapBackendUserToSession(response.data)
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        (error.status === 401 || error.status === 403)
      ) {
        clearTokens()
        return null
      }
      throw error
    }
  },

  async updateCurrentUser(payload: UpdateProfilePayload): Promise<AuthSession> {
    const response = await apiClient.patch<BackendUserDto>(
      "/users/auth/me",
      payload
    )
    return mapBackendUserToSession(response.data)
  },

  async changePassword(payload: ChangePasswordPayload): Promise<void> {
    await apiClient.post("/users/auth/change-password", payload)
  },

  async requestPasswordReset(email: string): Promise<{ detail: string }> {
    const response = await apiClient.post<{ detail: string }>(
      "/users/auth/password-reset",
      { email: email.trim() }
    )
    return response.data
  },

  async confirmPasswordReset(payload: PasswordResetConfirmPayload): Promise<void> {
    await apiClient.post("/users/auth/password-reset/confirm", payload)
  },

  async logout(): Promise<void> {
    const refresh = getRefreshToken()
    try {
      await apiClient.post("/users/auth/logout", refresh ? { refresh } : {})
    } catch (error) {
      if (
        !(
          error instanceof ApiRequestError &&
          (error.status === 400 || error.status === 401 || error.status === 403)
        )
      ) {
        throw error
      }
    } finally {
      clearTokens()
    }
  },
}
