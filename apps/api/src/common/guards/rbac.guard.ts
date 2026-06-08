import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PERMISSIONS_KEY, ROLES_KEY } from "../decorators/permissions.decorator";
import { IamService } from "../../modules/iam/iam.service";

/**
 * Resolves the user's permission set from their roles (cached per request via
 * IamService) and authorizes against @Permissions / @Roles metadata.
 */
@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly iam: IamService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]) ?? [];
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]) ?? [];

    if (required.length === 0 && requiredRoles.length === 0) return true;

    const req = ctx.switchToHttp().getRequest();
    const user = req.user;
    if (!user) throw new ForbiddenException("No authenticated user");

    const { roles, permissions } = await this.iam.resolveAccess(user.tenantId, user.id);
    user.roles = roles;
    user.permissions = permissions;

    const permSet = new Set(permissions);
    const roleSet = new Set(roles);

    const okPerms = required.every((p) => permSet.has(p));
    const okRoles = requiredRoles.length === 0 || requiredRoles.some((r) => roleSet.has(r));

    if (!okPerms || !okRoles) {
      throw new ForbiddenException("Insufficient permissions");
    }
    return true;
  }
}
