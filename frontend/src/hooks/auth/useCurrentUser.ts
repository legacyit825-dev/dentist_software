"use client"

import { useQuery } from "@tanstack/react-query"

import { authKeys, authService } from "@/services/authService"

export function useCurrentUser() {
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: () => authService.getCurrentUser(),
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: true,
  })
}
