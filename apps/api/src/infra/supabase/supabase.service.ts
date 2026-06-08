import { Inject, Injectable } from "@nestjs/common";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ENV } from "../../config/config.module";
import type { Env } from "../../config/env";

/**
 * Two clients:
 *  - `admin`  → service role key. API container ONLY. Used to verify user JWTs
 *               and for privileged operations (createUser, etc).
 *  - `forUser(token)` → a request-scoped client carrying the user's JWT, so any
 *               call it makes is subject to RLS (Storage signed URLs, etc).
 */
@Injectable()
export class SupabaseService {
  readonly admin: SupabaseClient;

  constructor(@Inject(ENV) private readonly env: Env) {
    this.admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  forUser(accessToken: string): SupabaseClient {
    return createClient(this.env.SUPABASE_URL, this.env.SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
}
