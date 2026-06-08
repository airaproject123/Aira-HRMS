import type { ReactNode } from "react";
import { usePermissions } from "@/hooks/use-me";

/** Hides/blocks UI by permission key. */
export function RequirePermission({
  permission,
  children,
  fallback = null,
}: {
  permission: string;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const perms = usePermissions();
  if (!perms.has(permission)) return <>{fallback}</>;
  return <>{children}</>;
}
