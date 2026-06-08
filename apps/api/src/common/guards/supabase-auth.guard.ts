import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { SupabaseService } from "../../infra/supabase/supabase.service";
import { PUBLIC_KEY } from "../decorators/permissions.decorator";

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest();
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token) throw new UnauthorizedException("Missing bearer token");

    const { data, error } = await this.supabase.admin.auth.getUser(token);
    if (error || !data.user) throw new UnauthorizedException("Invalid token");

    const tenantId = data.user.app_metadata?.tenant_id;
    if (!tenantId) throw new UnauthorizedException("Token missing tenant_id claim");

    req.user = {
      id: data.user.id,
      tenantId,
      email: data.user.email,
    };
    req.accessToken = token;
    return true;
  }
}
