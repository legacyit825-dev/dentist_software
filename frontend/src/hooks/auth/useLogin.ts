"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { authKeys, authService } from "@/services/authService"

export interface LoginInput {
  email: string
  password: string
}

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ email, password }: LoginInput) =>
      authService.loginWithCredentials(email, password),
    onSuccess: async (session) => {
      queryClient.setQueryData(authKeys.me(), session)
      await queryClient.invalidateQueries({ queryKey: authKeys.me() })
      await queryClient.invalidateQueries({ queryKey: ["clinic"] })
    },
  })
}
