"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import {
  authKeys,
  authService,
  type SignupClinicPayload,
} from "@/services/authService"

export function useRegisterClinic() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: SignupClinicPayload) =>
      authService.signupClinic(payload),
    onSuccess: async (session) => {
      queryClient.setQueryData(authKeys.me(), session)
      await queryClient.invalidateQueries({ queryKey: authKeys.me() })
      await queryClient.invalidateQueries({ queryKey: ["clinic"] })
    },
  })
}
