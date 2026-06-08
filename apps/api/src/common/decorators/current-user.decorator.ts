import { createParamDecorator, type ExecutionContext } from "@nestjs/common";

export interface AuthUser {
  id: string;
  tenantId: string;
  email: string;
  roles?: string[];
  permissions?: string[];
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    return ctx.switchToHttp().getRequest().user as AuthUser;
  },
);

export const Tenant = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    return ctx.switchToHttp().getRequest().user?.tenantId as string;
  },
);
