"use client"

import { useMutation } from "@tanstack/react-query"

import {
  authService,
  type PasswordResetConfirmPayload,
} from "@/services/authService"

export function useResetPassword() {
  return useMutation({
    mutationFn: (payload: PasswordResetConfirmPayload) =>
      authService.confirmPasswordReset(payload),
  })
}
