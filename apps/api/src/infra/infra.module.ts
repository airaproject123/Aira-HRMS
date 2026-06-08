import { Global, Module } from "@nestjs/common";
import { DatabaseModule } from "./database/database.module";
import { SupabaseModule } from "./supabase/supabase.module";
import { QueueModule } from "./queue/queue.module";
import { RealtimeService } from "./realtime/realtime.service";
import { StorageService } from "./storage/storage.service";
import { EmailModule } from "./email/email.module";

@Global()
@Module({
  imports: [DatabaseModule, SupabaseModule, QueueModule, EmailModule],
  providers: [RealtimeService, StorageService],
  exports: [DatabaseModule, SupabaseModule, QueueModule, RealtimeService, StorageService, EmailModule],
})
export class InfraModule {}
