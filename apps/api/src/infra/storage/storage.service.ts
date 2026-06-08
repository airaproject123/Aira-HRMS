import { Injectable } from "@nestjs/common";
import { SupabaseService } from "../supabase/supabase.service";

const PRIVATE_BUCKET = "hrms-private";

/**
 * Private buckets only. Files are served via short-lived signed URLs.
 */
@Injectable()
export class StorageService {
  constructor(private readonly supabase: SupabaseService) {}

  async upload(key: string, body: Buffer, contentType?: string) {
    const { error } = await this.supabase.admin.storage
      .from(PRIVATE_BUCKET)
      .upload(key, body, { contentType, upsert: true });
    if (error) throw error;
    return key;
  }

  async signedUrl(key: string, expiresInSeconds = 60): Promise<string> {
    const { data, error } = await this.supabase.admin.storage
      .from(PRIVATE_BUCKET)
      .createSignedUrl(key, expiresInSeconds);
    if (error) throw error;
    return data.signedUrl;
  }
}
