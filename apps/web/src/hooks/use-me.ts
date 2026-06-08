import { useQuery } from "@tanstack/react-query";
import type { Me } from "@airaos/types";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/app/auth-context";

/** Current user + roles + permissions. Cached; gates RBAC in the UI. */
export function useMe() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["me"],
    queryFn: () => apiClient.get<Me>("/me"),
    enabled: !!session,
  });
}

export function usePermissions(): Set<string> {
  const { data } = useMe();
  return new Set(data?.permissions ?? []);
}
