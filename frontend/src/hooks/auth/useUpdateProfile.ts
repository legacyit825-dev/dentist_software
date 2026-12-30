"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import {
  authKeys,
  authService,
  type UpdateProfilePayload,
} from "@/services/authService"

export function useUpdateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) =>
      authService.updateCurrentUser(payload),
    onSuccess: async (session) => {
      queryClient.setQueryData(authKeys.me(), session)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: authKeys.me() }),
        queryClient.invalidateQueries({
          predicate: (query) =>
            query.queryKey[0] === "clinic" && query.queryKey[2] === "staff",
        }),
      ])
    },
  })
}
