"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import {
  authKeys,
  authService,
  type AcceptInvitationPayload,
} from "@/services/authService"

export function useAcceptInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: AcceptInvitationPayload) =>
      authService.acceptInvitation(payload),
    onSuccess: async (session) => {
      queryClient.setQueryData(authKeys.me(), session)
      await queryClient.invalidateQueries({ queryKey: authKeys.me() })
      await queryClient.invalidateQueries({ queryKey: ["clinic"] })
    },
  })
}
