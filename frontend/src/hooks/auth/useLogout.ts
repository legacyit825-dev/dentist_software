"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { authKeys, authService } from "@/services/authService"

export function useLogout() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      queryClient.setQueryData(authKeys.me(), null)
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== authKeys.all[0],
      })
    },
  })
}
