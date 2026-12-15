"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { authKeys, authService } from "@/services/authService"

export function useGoogleLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (idToken: string) => authService.loginWithGoogle(idToken),
    onSuccess: async (session) => {
      queryClient.setQueryData(authKeys.me(), session)
      await queryClient.invalidateQueries({ queryKey: authKeys.me() })
      await queryClient.invalidateQueries({ queryKey: ["clinic"] })
    },
  })
}
