"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { clearTokens } from "@/lib/tokenStorage"
import {
  authKeys,
  authService,
  type ChangePasswordPayload,
} from "@/services/authService"

export function useChangePassword() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) =>
      authService.changePassword(payload),
    onSuccess: () => {
      // Backend blacklists outstanding refresh tokens on password change.
      clearTokens()
      queryClient.setQueryData(authKeys.me(), null)
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== authKeys.all[0],
      })
    },
  })
}
