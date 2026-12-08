import { normalizeBackendRole } from "@/config/roles"
import { apiClient, ApiRequestError } from "@/lib/apiClient"
import type {
  BackendUserDto,
  AuthSession,
  ClinicMembership,
  ClinicWorkspace,
} from "@/types/saas"

/**
 * Django Authentication Service (`/v1/users/auth/*`).
 *
 * Treats Django (`SessionAuthentication`) as the single source of truth for
 * authentication, user role (`role.slug`), and clinic attachment (`clinic`).
 */

export interface UpdateProfilePayload {
  name?: string
  phone?: string
  specialization?: string
  license_number?: string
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
    const response = await apiClient.post<BackendUserDto>("/users/auth/login", {
      email: email.trim(),
      password,
    })
    return mapBackendUserToSession(response.data)
  },

  async getCurrentUser(): Promise<AuthSession | null> {
    try {
      const response = await apiClient.get<BackendUserDto>("/users/auth/me")
      return mapBackendUserToSession(response.data)
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        (error.status === 401 || error.status === 403)
      ) {
        return null
      }
      throw error
    }
  },

  async updateCurrentUser(
    payload: UpdateProfilePayload
  ): Promise<AuthSession> {
    const response = await apiClient.patch<BackendUserDto>(
      "/users/auth/me",
      payload
    )
    return mapBackendUserToSession(response.data)
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post("/users/auth/logout")
    } catch (error) {
      // If the session already expired on the server (401/403), treat logout as complete.
      if (
        error instanceof ApiRequestError &&
        (error.status === 401 || error.status === 403)
      ) {
        return
      }
      throw error
    }
  },
}
