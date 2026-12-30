import { normalizeBackendRole } from "@/config/roles"
import { apiClient, ApiRequestError } from "@/lib/apiClient"
import { resolveProfilePictureUrl } from "@/lib/photoStorage"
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
  profile_picture?: File | null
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

export interface InvitationPreviewDto {
  email: string
  name: string
  clinic: {
    id: number
    slug: string
    name: string
  }
  role: {
    id: number
    slug: string
    name: string
  }
  status: string
  expires_at: string
}

export interface AcceptInvitationPayload {
  token: string
  name?: string
  password?: string
  id_token?: string
}

export interface SignupClinicPayload {
  clinic_name: string
  clinic_phone?: string
  clinic_address?: string
  name?: string
  email?: string
  password?: string
  id_token?: string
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
    profilePictureUrl: resolveProfilePictureUrl(dto.profile_picture),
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

  async loginWithGoogle(idToken: string): Promise<AuthSession> {
    const response = await apiClient.post<LoginResponseDto>("/users/auth/google", {
      id_token: idToken,
    })
    const { access, refresh, user } = response.data
    setTokens(access, refresh)
    return mapBackendUserToSession(user)
  },

  async signupClinic(payload: SignupClinicPayload): Promise<AuthSession> {
    if (payload.id_token) {
      const response = await apiClient.post<LoginResponseDto>(
        "/users/auth/google/signup",
        {
          id_token: payload.id_token,
          clinic_name: payload.clinic_name,
          name: payload.name,
          clinic_phone: payload.clinic_phone,
          clinic_address: payload.clinic_address,
        }
      )
      const { access, refresh, user } = response.data
      setTokens(access, refresh)
      return mapBackendUserToSession(user)
    }

    const response = await apiClient.post<LoginResponseDto>("/users/auth/signup", {
      email: payload.email,
      password: payload.password,
      name: payload.name,
      clinic_name: payload.clinic_name,
      clinic_phone: payload.clinic_phone,
      clinic_address: payload.clinic_address,
    })
    const { access, refresh, user } = response.data
    setTokens(access, refresh)
    return mapBackendUserToSession(user)
  },

  async previewInvitation(token: string): Promise<InvitationPreviewDto> {
    const response = await apiClient.get<InvitationPreviewDto>(
      `/users/invitations/preview?token=${encodeURIComponent(token.trim())}`
    )
    return response.data
  },

  async acceptInvitation(payload: AcceptInvitationPayload): Promise<AuthSession> {
    const response = await apiClient.post<LoginResponseDto>(
      "/users/invitations/accept",
      payload
    )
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
    if (payload.profile_picture instanceof File) {
      const formData = new FormData()
      formData.append("profile_picture", payload.profile_picture)
      if (payload.name !== undefined) formData.append("name", payload.name)
      if (payload.phone !== undefined) formData.append("phone", payload.phone)
      if (payload.specialization !== undefined) {
        formData.append("specialization", payload.specialization)
      }
      if (payload.license_number !== undefined) {
        formData.append("license_number", payload.license_number)
      }
      const response = await apiClient.patch<BackendUserDto>(
        "/users/auth/me",
        formData
      )
      return mapBackendUserToSession(response.data)
    }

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
