import { SetMetadata } from "@nestjs/common";

export const PERMISSIONS_KEY = "permissions";
export const ROLES_KEY = "roles";
export const PUBLIC_KEY = "isPublic";

/** @Permissions('leave.approve') — RbacGuard resolves the user's set and authorizes. */
export const Permissions = (...keys: string[]) => SetMetadata(PERMISSIONS_KEY, keys);
export const Roles = (...keys: string[]) => SetMetadata(ROLES_KEY, keys);
export const Public = () => SetMetadata(PUBLIC_KEY, true);
