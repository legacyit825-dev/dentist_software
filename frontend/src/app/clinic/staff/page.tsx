"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { MailPlus, Pencil, Power } from "lucide-react"

import { ProtectedRouteGuard } from "@/components/auth/ProtectedRouteGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CLINIC_ASSIGNABLE_ROLES, ROLE_METADATA } from "@/config/roles"
import { useAuth } from "@/providers/AuthProvider"
import { clinicApiService } from "@/services/clinicApiService"
import type { ClinicStaffRole, StaffMember } from "@/types/saas"

export default function ClinicStaffManagementPage() {
  const { session, activeClinic } = useAuth()
  const queryClient = useQueryClient()
  const clinicId = activeClinic?.id ?? ""

  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteName, setInviteName] = useState("")
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState<ClinicStaffRole>("DENTIST")
  const [inviteTitle, setInviteTitle] = useState("")

  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null)
  const [editName, setEditName] = useState("")
  const [editPhone, setEditPhone] = useState("")
  const [editRole, setEditRole] = useState<ClinicStaffRole>("DENTIST")
  const [editTitle, setEditTitle] = useState("")

  const [feedback, setFeedback] = useState("")
  const [errorMessage, setErrorMessage] = useState("")

  const { data: staffMembers = [] } = useQuery({
    queryKey: ["clinic", clinicId, "staff"],
    queryFn: () => clinicApiService.getStaffMembers(session, clinicId),
    enabled: Boolean(session && clinicId && session.activeRole === "CLINIC_ADMIN"),
  })

  const { data: invitations = [] } = useQuery({
    queryKey: ["clinic", clinicId, "invitations"],
    queryFn: () => clinicApiService.getStaffInvitations(session, clinicId),
    enabled: Boolean(session && clinicId && session.activeRole === "CLINIC_ADMIN"),
  })

  function openEditDialog(member: StaffMember) {
    setEditingStaff(member)
    setEditName(member.fullName)
    setEditPhone(member.phone)
    setEditRole(member.role)
    setEditTitle(member.title)
    setErrorMessage("")
  }

  async function handleInviteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!clinicId || !inviteName.trim() || !inviteEmail.trim()) return

    setErrorMessage("")
    const inv = await clinicApiService.inviteStaffMember(session, clinicId, {
      fullName: inviteName,
      email: inviteEmail,
      role: inviteRole,
      title: inviteTitle || ROLE_METADATA[inviteRole].label,
    })

    setInviteName("")
    setInviteEmail("")
    setInviteTitle("")
    setInviteOpen(false)
    setFeedback(
      `Invitation created for ${inv.email} with simulated token ${inv.token}.`
    )
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "invitations"],
    })
  }

  async function handleEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!clinicId || !editingStaff) return

    setErrorMessage("")
    await clinicApiService.updateStaffMember(session, clinicId, editingStaff.id, {
      fullName: editName,
      phone: editPhone,
      role: editRole,
      title: editTitle,
    })

    setEditingStaff(null)
    setFeedback(`Updated staff details and role for ${editName}.`)
    await queryClient.invalidateQueries({
      queryKey: ["clinic", clinicId, "staff"],
    })
  }

  async function handleToggleActive(member: StaffMember) {
    if (!clinicId) return
    setErrorMessage("")
    try {
      const updated = await clinicApiService.toggleStaffStatus(
        session,
        clinicId,
        member.id
      )
      setFeedback(
        `${updated.fullName} account is now ${
          updated.isActive ? "Active" : "Deactivated"
        }.`
      )
      await queryClient.invalidateQueries({
        queryKey: ["clinic", clinicId, "staff"],
      })
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not update staff status."
      )
    }
  }

  return (
    <ProtectedRouteGuard
      allowedRoles={["CLINIC_ADMIN"]}
      requiredPermission="clinic:manage_staff"
      requireClinicSelection
    >
      <DashboardShell
        title="Staff Management"
        subtitle={`CLINIC_ADMIN access only · Manage team, roles, and invitations for ${
          activeClinic?.name ?? "Clinic"
        }`}
        actions={
          <Button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="h-9 bg-[#087E8B] px-4 text-xs font-medium text-white hover:bg-[#087E8B]/90"
          >
            <MailPlus className="size-4" />
            <span>Invite Staff</span>
          </Button>
        }
      >
        <div className="space-y-6">
          {feedback ? (
            <p className="rounded-lg border border-[#087E8B]/25 bg-[#DFF5F5] px-4 py-2.5 text-xs font-medium text-[#16324F]">
              {feedback}
            </p>
          ) : null}

          {errorMessage ? (
            <p
              className="rounded-lg border border-[#087E8B]/30 bg-[#DFF5F5] px-4 py-2.5 text-xs font-medium text-[#16324F]"
              role="alert"
            >
              {errorMessage}
            </p>
          ) : null}

          {/* Active & Deactivated Staff Table */}
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="px-6 pb-3">
              <CardTitle className="text-base font-semibold text-[#16324F]">
                Clinic Staff Accounts ({staffMembers.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto px-6">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                    <th className="py-3 pr-4">Staff Member</th>
                    <th className="py-3 pr-4">Contact</th>
                    <th className="py-3 pr-4">Role</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {staffMembers.map((member) => (
                    <tr key={member.id}>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-[#16324F]">
                          {member.fullName}
                        </p>
                        <p className="text-xs text-[#64748B]">{member.title}</p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#64748B]">
                        <p>{member.email}</p>
                        <p>{member.phone}</p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge>{member.role}</Badge>
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant={member.isActive ? "default" : "muted"}>
                          {member.isActive ? "ACTIVE" : "DEACTIVATED"}
                        </Badge>
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => openEditDialog(member)}
                            className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#16324F]"
                          >
                            <Pencil className="size-3.5 text-[#087E8B]" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => void handleToggleActive(member)}
                            className="h-8 border-[#E2E8F0] px-2.5 text-xs text-[#16324F]"
                          >
                            <Power className="size-3.5 text-[#087E8B]" />
                            <span>{member.isActive ? "Deactivate" : "Activate"}</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Staff Invitations Table */}
          <Card className="rounded-xl border border-[#E2E8F0] bg-white py-6 ring-0">
            <CardHeader className="flex flex-row items-center justify-between px-6 pb-3">
              <CardTitle className="text-base font-semibold text-[#16324F]">
                Staff Invitations ({invitations.length})
              </CardTitle>
              <Link
                href="/activate-account"
                className="text-xs font-medium text-[#087E8B] hover:underline"
              >
                Open Activation Screen
              </Link>
            </CardHeader>
            <CardContent className="overflow-x-auto px-6">
              <table className="w-full min-w-[660px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B] uppercase">
                    <th className="py-2.5 pr-4">Invitee</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Token</th>
                    <th className="py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {invitations.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-[#16324F]">{inv.fullName}</p>
                        <p className="text-xs text-[#64748B]">{inv.email}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="outline">{inv.role}</Badge>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-[#087E8B]">
                        {inv.token}
                      </td>
                      <td className="py-3 text-right">
                        <Badge
                          variant={inv.status === "ACCEPTED" ? "default" : "outline"}
                        >
                          {inv.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>

        {/* Invite Staff Dialog */}
        <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
          <DialogContent className="sm:max-w-md bg-white border border-[#E2E8F0] p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                Invite Clinic Staff Member
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                Staff join {activeClinic?.name} exclusively via invitation token.
                SUPER_ADMIN cannot be assigned here.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleInviteSubmit} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="inv-name">Full Name *</Label>
                <Input
                  id="inv-name"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Jordan Taylor"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-email">Work Email *</Label>
                <Input
                  id="inv-email"
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="jordan@clinic.demo"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="inv-role">Assign Role</Label>
                  <select
                    id="inv-role"
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as ClinicStaffRole)
                    }
                    className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                  >
                    {CLINIC_ASSIGNABLE_ROLES.map((roleOption) => (
                      <option key={roleOption} value={roleOption}>
                        {roleOption}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="inv-title">Job Title</Label>
                  <Input
                    id="inv-title"
                    value={inviteTitle}
                    onChange={(e) => setInviteTitle(e.target.value)}
                    placeholder="Associate Dentist"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setInviteOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  Send Simulated Invite
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit Staff Dialog */}
        <Dialog
          open={Boolean(editingStaff)}
          onOpenChange={(open) => !open && setEditingStaff(null)}
        >
          <DialogContent className="sm:max-w-md bg-white border border-[#E2E8F0] p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-[#16324F]">
                Edit Staff Member
              </DialogTitle>
              <DialogDescription className="text-xs text-[#64748B]">
                Update contact info, title, or clinic role assignment.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEditSubmit} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-name">Full Name</Label>
                <Input
                  id="edit-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-phone">Phone Number</Label>
                <Input
                  id="edit-phone"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-role">Clinic Role</Label>
                  <select
                    id="edit-role"
                    value={editRole}
                    onChange={(e) =>
                      setEditRole(e.target.value as ClinicStaffRole)
                    }
                    className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#16324F]"
                  >
                    {CLINIC_ASSIGNABLE_ROLES.map((roleOption) => (
                      <option key={roleOption} value={roleOption}>
                        {roleOption}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-title">Job Title</Label>
                  <Input
                    id="edit-title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingStaff(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-[#087E8B] text-white hover:bg-[#087E8B]/90"
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </DashboardShell>
    </ProtectedRouteGuard>
  )
}
