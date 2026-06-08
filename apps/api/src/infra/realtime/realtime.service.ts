import { Injectable, Logger } from "@nestjs/common";
import { SupabaseService } from "../supabase/supabase.service";

/**
 * Backend → browser broadcast over Supabase Realtime channels. The browser
 * subscribes directly (RLS governs row-level subscriptions); for explicit
 * server-pushed events we broadcast on a tenant-scoped channel that the client
 * uses purely as a TanStack Query invalidation signal.
 */
@Injectable()
export class RealtimeService {
  private readonly logger = new Logger(RealtimeService.name);

  constructor(private readonly supabase: SupabaseService) {}

  async broadcast(tenantId: string, event: string, payload: Record<string, unknown>) {
    const channel = this.supabase.admin.channel(`tenant:${tenantId}`, {
      config: { broadcast: { ack: false } },
    });
    try {
      await channel.send({ type: "broadcast", event, payload });
    } catch (err) {
      this.logger.warn(`realtime broadcast failed for ${event}: ${String(err)}`);
    } finally {
      await this.supabase.admin.removeChannel(channel);
    }
  }
}
