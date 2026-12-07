import { PORTAL_ALLOWED_ROLES } from "@/config/roles"
import {
  readMockState,
  readStoredSession,
  writeMockState,
  writeStoredSession,
} from "@/services/mockStore"
import type {
  AuthSession,
  ClinicRegistrationPayload,
  ClinicRegistrationResult,
  ClinicWorkspace,
  LoginPortalScope,
  StaffInvitation,
  UserAccount,
} from "@/types/saas"

/**
 * Simulated Authentication Service.
 *
 * Future Backend API Integration:
 * - loginWithCredentials -> POST /api/auth/login
 * - getCurrentSession -> GET /api/auth/session
 * - logout -> POST /api/auth/logout
 * - selectClinic -> POST /api/auth/select-clinic
 * - registerClinic -> POST /api/auth/register-clinic
 * - requestPasswordReset -> POST /api/auth/forgot-password
 * - resetPassword -> POST /api/auth/reset-password
 * - activateStaffInvitation -> POST /api/auth/accept-invite
 */

export interface LoginResult {
  session: AuthSession
  requiresClinicSelection: boolean
}

function buildSessionForUser(
  user: UserAccount,
  preferredClinicId?: string | null,
  rememberMe = true
): AuthSession {
  const activeMemberships = user.memberships.filter((m) => m.isActive)

  if (user.platformRole === "SUPER_ADMIN") {
    return {
      userId: user.id,
      fullName: user.fullName,
      email: user.email,
      platformRole: "SUPER_ADMIN",
      memberships: [],
      activeClinicId: null,
      activeRole: "SUPER_ADMIN",
      rememberMe,
      isSimulated: true,
    }
  }

  let selectedMembership = activeMemberships.find(
    (m) => m.clinicId === preferredClinicId
  )

  if (!selectedMembership && activeMemberships.length === 1) {
    selectedMembership = activeMemberships[0]
  }

  return {
    userId: user.id,
    fullName: user.fullName,
    email: user.email,
    linkedPatientId: user.linkedPatientId,
    memberships: activeMemberships,
    activeClinicId: selectedMembership ? selectedMembership.clinicId : null,
    activeRole: selectedMembership
      ? selectedMembership.role
      : activeMemberships[0]?.role ?? "RECEPTIONIST",
    rememberMe,
    isSimulated: true,
  }
}

export const authService = {
  async loginWithPortalScope(
    email: string,
    password: string,
    portalScope: LoginPortalScope,
    rememberMe = true
  ): Promise<LoginResult> {
    const state = readMockState()
    const normalizedEmail = email.trim().toLowerCase()
    const user = state.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail
    )

    if (!user || user.demoPassword !== password) {
      throw new Error("Invalid demo email or password.")
    }

    if (!user.isActive) {
      throw new Error("This account is currently deactivated. Contact your administrator.")
    }

    const activeMemberships = user.memberships.filter((m) => m.isActive)
    const userPrimaryRole =
      user.platformRole ?? activeMemberships[0]?.role ?? "RECEPTIONIST"

    const allowedRoles = PORTAL_ALLOWED_ROLES[portalScope]
    const hasAllowedMembership =
      portalScope === "platform"
        ? user.platformRole === "SUPER_ADMIN"
        : activeMemberships.some((m) => allowedRoles.includes(m.role))

    if (!hasAllowedMembership) {
      if (portalScope === "platform") {
        throw new Error(
          `Access denied: ${userPrimaryRole} accounts cannot sign in via Platform Admin Login.`
        )
      }
      if (portalScope === "patient") {
        throw new Error(
          `Access denied: ${userPrimaryRole} accounts must use the Platform or Clinic Staff login portal.`
        )
      }
      throw new Error(
        user.platformRole === "SUPER_ADMIN"
          ? "SUPER_ADMIN accounts must sign in at /platform-login."
          : "Patient accounts must sign in at /portal-login."
      )
    }

    if (user.platformRole !== "SUPER_ADMIN" && activeMemberships.length === 0) {
      throw new Error("No active clinic workspace membership found for this account.")
    }

    const session = buildSessionForUser(user, undefined, rememberMe)
    writeStoredSession(session, rememberMe)

    const requiresClinicSelection =
      session.platformRole !== "SUPER_ADMIN" &&
      activeMemberships.length > 1 &&
      !session.activeClinicId

    return { session, requiresClinicSelection }
  },

  async loginWithCredentials(email: string, password: string): Promise<LoginResult> {
    const state = readMockState()
    const normalizedEmail = email.trim().toLowerCase()
    const user = state.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail
    )

    if (!user || user.demoPassword !== password) {
      throw new Error("Invalid demo email or password.")
    }

    const scope: LoginPortalScope =
      user.platformRole === "SUPER_ADMIN"
        ? "platform"
        : user.memberships.some((m) => m.role === "PATIENT")
          ? "patient"
          : "clinic"

    return this.loginWithPortalScope(email, password, scope, true)
  },

  getSessionSync(): AuthSession | null {
    const stored = readStoredSession()
    if (!stored) return null

    const state = readMockState()
    const freshUser = state.users.find((u) => u.id === stored.userId)
    if (!freshUser || !freshUser.isActive) {
      writeStoredSession(null)
      return null
    }

    return buildSessionForUser(freshUser, stored.activeClinicId, stored.rememberMe ?? true)
  },

  async getCurrentSession(): Promise<AuthSession | null> {
    return this.getSessionSync()
  },

  async logout(): Promise<void> {
    writeStoredSession(null)
  },

  async selectClinic(clinicId: string): Promise<AuthSession> {
    const current = this.getSessionSync()
    if (!current) {
      throw new Error("No active session found.")
    }

    const state = readMockState()
    const user = state.users.find((u) => u.id === current.userId)
    if (!user || !user.isActive) {
      throw new Error("User account not active.")
    }

    const membership = user.memberships.find(
      (m) => m.clinicId === clinicId && m.isActive
    )
    if (!membership) {
      throw new Error("Access denied: you do not belong to the selected clinic.")
    }

    const updated = buildSessionForUser(user, clinicId, current.rememberMe)
    writeStoredSession(updated, current.rememberMe)
    return updated
  },

  async registerClinic(
    payload: ClinicRegistrationPayload
  ): Promise<ClinicRegistrationResult> {
    const state = readMockState()
    const normalizedEmail = payload.email.trim().toLowerCase()

    const duplicate = state.users.some(
      (u) => u.email.toLowerCase() === normalizedEmail
    )
    if (duplicate) {
      throw new Error("An account with this email address already exists in the demo.")
    }

    const clinicId = `clinic-${Date.now()}`
    const slug =
      payload.clinicName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || clinicId

    const newClinic: ClinicWorkspace = {
      id: clinicId,
      name: payload.clinicName.trim(),
      slug,
      city: payload.address.split(",").slice(-2).join(",").trim() || "Registered Clinic",
      address: payload.address.trim(),
      phone: payload.phone.trim(),
      email: normalizedEmail,
      planId: payload.planId,
      status: "ACTIVE",
      createdAt: new Date().toISOString().slice(0, 10),
    }

    // Security rule: public clinic registration ALWAYS assigns CLINIC_ADMIN (never SUPER_ADMIN).
    const adminUserId = `user-${Date.now()}`
    const newAdminUser: UserAccount = {
      id: adminUserId,
      fullName: payload.ownerName.trim(),
      email: normalizedEmail,
      demoPassword: payload.password,
      memberships: [
        {
          clinicId,
          role: "CLINIC_ADMIN",
          isActive: true,
          title: "Clinic Owner & Admin",
        },
      ],
      isActive: true,
    }

    const newStaffMember = {
      id: `staff-${Date.now()}`,
      clinicId,
      fullName: payload.ownerName.trim(),
      email: normalizedEmail,
      phone: payload.phone.trim(),
      role: "CLINIC_ADMIN" as const,
      title: "Clinic Owner & Admin",
      isActive: true,
      joinedAt: newClinic.createdAt,
    }

    writeMockState({
      ...state,
      clinics: [newClinic, ...state.clinics],
      users: [...state.users, newAdminUser],
      staff: [...state.staff, newStaffMember],
    })

    const session = buildSessionForUser(newAdminUser, clinicId)
    writeStoredSession(session)

    return {
      clinic: newClinic,
      adminUser: newAdminUser,
      session,
    }
  },

  async requestPasswordReset(email: string): Promise<{ resetToken: string }> {
    const state = readMockState()
    const normalizedEmail = email.trim().toLowerCase()
    const user = state.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail
    )

    if (!user) {
      throw new Error("No demo account found matching that email address.")
    }

    const resetToken = `RESET-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
    writeMockState({
      ...state,
      passwordResetTokens: {
        ...state.passwordResetTokens,
        [resetToken]: user.id,
      },
    })

    return { resetToken }
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const state = readMockState()
    const userId = state.passwordResetTokens[token.trim()]
    if (!userId) {
      throw new Error("Invalid or expired simulated reset token.")
    }

    const updatedTokens = { ...state.passwordResetTokens }
    delete updatedTokens[token.trim()]

    writeMockState({
      ...state,
      users: state.users.map((u) =>
        u.id === userId ? { ...u, demoPassword: newPassword } : u
      ),
      passwordResetTokens: updatedTokens,
    })
  },

  async listPendingInvitations(): Promise<StaffInvitation[]> {
    const state = readMockState()
    return state.invitations.filter((inv) => inv.status === "PENDING")
  },

  async getInvitationByToken(token: string): Promise<StaffInvitation | null> {
    const state = readMockState()
    return (
      state.invitations.find(
        (inv) => inv.token.toLowerCase() === token.trim().toLowerCase()
      ) ?? null
    )
  },

  async activateStaffInvitation(input: {
    token: string
    fullName: string
    password: string
    phone: string
  }): Promise<AuthSession> {
    const state = readMockState()
    const invitation = state.invitations.find(
      (inv) =>
        inv.token.toLowerCase() === input.token.trim().toLowerCase() &&
        inv.status === "PENDING"
    )

    if (!invitation) {
      throw new Error("Invitation token not found or already activated.")
    }

    const existingUser = state.users.find(
      (u) => u.email.toLowerCase() === invitation.email.toLowerCase()
    )

    let activatedUser: UserAccount
    let updatedUsers: UserAccount[]

    if (existingUser) {
      const hasMembership = existingUser.memberships.some(
        (m) => m.clinicId === invitation.clinicId
      )
      activatedUser = {
        ...existingUser,
        fullName: input.fullName.trim() || existingUser.fullName,
        demoPassword: input.password,
        isActive: true,
        memberships: hasMembership
          ? existingUser.memberships.map((m) =>
              m.clinicId === invitation.clinicId
                ? { ...m, role: invitation.role, isActive: true, title: invitation.title }
                : m
            )
          : [
              ...existingUser.memberships,
              {
                clinicId: invitation.clinicId,
                role: invitation.role,
                isActive: true,
                title: invitation.title,
              },
            ],
      }
      updatedUsers = state.users.map((u) =>
        u.id === existingUser.id ? activatedUser : u
      )
    } else {
      activatedUser = {
        id: `user-${Date.now()}`,
        fullName: input.fullName.trim() || invitation.fullName,
        email: invitation.email,
        demoPassword: input.password,
        memberships: [
          {
            clinicId: invitation.clinicId,
            role: invitation.role,
            isActive: true,
            title: invitation.title,
          },
        ],
        isActive: true,
      }
      updatedUsers = [...state.users, activatedUser]
    }

    const existingStaff = state.staff.find(
      (s) =>
        s.clinicId === invitation.clinicId &&
        s.email.toLowerCase() === invitation.email.toLowerCase()
    )

    const updatedStaff = existingStaff
      ? state.staff.map((s) =>
          s.id === existingStaff.id
            ? {
                ...s,
                fullName: activatedUser.fullName,
                phone: input.phone.trim() || s.phone,
                role: invitation.role,
                title: invitation.title,
                isActive: true,
              }
            : s
        )
      : [
          ...state.staff,
          {
            id: `staff-${Date.now()}`,
            clinicId: invitation.clinicId,
            fullName: activatedUser.fullName,
            email: invitation.email,
            phone: input.phone.trim() || "(555) 000-0199",
            role: invitation.role,
            title: invitation.title,
            isActive: true,
            joinedAt: new Date().toISOString().slice(0, 10),
          },
        ]

    writeMockState({
      ...state,
      users: updatedUsers,
      staff: updatedStaff,
      invitations: state.invitations.map((inv) =>
        inv.id === invitation.id ? { ...inv, status: "ACCEPTED" } : inv
      ),
    })

    const session = buildSessionForUser(activatedUser, invitation.clinicId)
    writeStoredSession(session)
    return session
  },
}
