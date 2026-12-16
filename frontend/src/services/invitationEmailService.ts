import { getAccessToken } from "@/lib/tokenStorage"

export interface GmailSmtpStatusDto {
  configured: boolean
  host: string
  senderEmail: string | null
}

export interface SendInvitationEmailPayload {
  email: string
  name?: string
  roleName: string
  token: string
  expiresAt?: string
  locale?: string
}

export interface SendInvitationEmailResult {
  sent: boolean
  configured: boolean
  reason?: string
  messageId?: string
  recipient?: string
  error?: string
}

export const invitationEmailService = {
  async getSmtpStatus(): Promise<GmailSmtpStatusDto> {
    const token = getAccessToken()
    const res = await fetch("/api/invitations/send-email", {
      method: "GET",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
    })
    if (!res.ok) {
      return { configured: false, host: "smtp.gmail.com", senderEmail: null }
    }
    return (await res.json()) as GmailSmtpStatusDto
  },

  async sendViaGmail(
    payload: SendInvitationEmailPayload
  ): Promise<SendInvitationEmailResult> {
    const token = getAccessToken()
    const res = await fetch("/api/invitations/send-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    })

    const data = (await res.json()) as SendInvitationEmailResult
    if (!res.ok) {
      return {
        sent: false,
        configured: data.configured ?? true,
        error: data.error || "Gmail SMTP delivery failed.",
      }
    }
    return data
  },
}
