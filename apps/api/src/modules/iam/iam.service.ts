import { Inject, Injectable } from "@nestjs/common";
import { and, eq, inArray } from "drizzle-orm";
import { users, userRoles, roles, rolePermissions, permissions } from "@airaos/db";
import { DB, type Db } from "../../infra/database/database.module";
import type { Me } from "@airaos/types";

@Injectable()
export class IamService {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Resolve a user's role keys + flattened permission keys (used by RbacGuard). */
  async resolveAccess(tenantId: string, userId: string): Promise<{ roles: string[]; permissions: string[] }> {
    const assigned = await this.db
      .select({ roleId: userRoles.roleId, key: roles.key })
      .from(userRoles)
      .innerJoin(roles, eq(roles.id, userRoles.roleId))
      .where(and(eq(userRoles.tenantId, tenantId), eq(userRoles.userId, userId)));

    const roleKeys = assigned.map((r) => r.key);
    const roleIds = assigned.map((r) => r.roleId);
    if (roleIds.length === 0) return { roles: [], permissions: [] };

    const perms = await this.db
      .select({ key: permissions.key })
      .from(rolePermissions)
      .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
      .where(inArray(rolePermissions.roleId, roleIds));

    return {
      roles: roleKeys,
      permissions: Array.from(new Set(perms.map((p) => p.key))),
    };
  }

  /** Current user + roles + permissions for GET /me. */
  async me(tenantId: string, userId: string): Promise<Me> {
    const [u] = await this.db.select().from(users)
      .where(and(eq(users.tenantId, tenantId), eq(users.id, userId))).limit(1);
    if (!u) {
      // mirror row may not exist yet for a freshly created auth user
      throw new Error("User profile not found");
    }
    const access = await this.resolveAccess(tenantId, userId);
    const roleRows = await this.db
      .select({ key: roles.key, name: roles.name })
      .from(userRoles)
      .innerJoin(roles, eq(roles.id, userRoles.roleId))
      .where(and(eq(userRoles.tenantId, tenantId), eq(userRoles.userId, userId)));

    return {
      id: u.id,
      tenantId: u.tenantId,
      email: u.email,
      fullName: u.fullName,
      avatarUrl: u.avatarUrl ?? undefined,
      roles: roleRows,
      permissions: access.permissions,
    };
  }
}
