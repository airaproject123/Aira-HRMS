import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { documents } from "@airaos/db";
import { DB, type Db } from "../../infra/database/database.module";
import { StorageService } from "../../infra/storage/storage.service";

@Injectable()
export class DocumentsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly storage: StorageService,
  ) {}

  async upload(tenantId: string, input: {
    ownerType: string; ownerId: string; name: string; mimeType?: string; body: Buffer;
  }) {
    const key = `${tenantId}/${input.ownerType}/${input.ownerId}/${Date.now()}-${input.name}`;
    await this.storage.upload(key, input.body, input.mimeType);
    const [row] = await this.db.insert(documents).values({
      tenantId,
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      name: input.name,
      storageKey: key,
      mimeType: input.mimeType ?? null,
      sizeBytes: String(input.body.byteLength),
    }).returning();
    return row;
  }

  listFor(tenantId: string, ownerType: string, ownerId: string) {
    return this.db.select().from(documents).where(and(
      eq(documents.tenantId, tenantId),
      eq(documents.ownerType, ownerType),
      eq(documents.ownerId, ownerId),
    ));
  }

  async signedUrl(tenantId: string, id: string) {
    const [doc] = await this.db.select().from(documents)
      .where(and(eq(documents.tenantId, tenantId), eq(documents.id, id))).limit(1);
    if (!doc) throw new NotFoundException("Document not found");
    return { url: await this.storage.signedUrl(doc.storageKey, 60) };
  }
}
