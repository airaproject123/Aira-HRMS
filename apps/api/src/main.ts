import "reflect-metadata";
import { config as loadDotenv } from "dotenv";
import { resolve } from "node:path";
// Load the monorepo-root .env for local dev (in Docker, env_file provides these).
loadDotenv({ path: resolve(process.cwd(), "../../.env") });
loadDotenv(); // also pick up a local .env if present (no-op override)

import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, NestFastifyApplication } from "@nestjs/platform-fastify";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { Logger } from "@nestjs/common";
import rateLimit from "@fastify/rate-limit";
import { AppModule } from "./app.module";
import { AllExceptionsFilter } from "./common/filters/all-exceptions.filter";
import { TransformInterceptor } from "./common/interceptors/transform.interceptor";
import { loadEnv } from "./config/env";

const IS_WORKER = process.argv.includes("--worker");

async function bootstrap() {
  const env = loadEnv();
  const logger = new Logger("Bootstrap");

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ trustProxy: true }),
    { bufferLogs: true },
  );

  app.setGlobalPrefix("api/v1");
  app.enableCors({ origin: env.WEB_ORIGIN, credentials: true });

  await app.register(rateLimit, {
    global: true,
    max: 300,
    timeWindow: "1 minute",
  });

  // Validation is handled per-route via ZodValidationPipe (shared @airaos/types schemas).
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  const swagger = new DocumentBuilder()
    .setTitle("AIRAOS HRMS API")
    .setDescription("Frontend-agnostic REST contract (React + future Flutter).")
    .setVersion("1.0")
    .addBearerAuth()
    .build();
  SwaggerModule.setup("api/docs", app, SwaggerModule.createDocument(app, swagger));

  if (IS_WORKER) {
    logger.log("Starting in WORKER mode (BullMQ processors active)");
  }

  await app.listen(env.API_PORT, "0.0.0.0");
  logger.log(`API listening on :${env.API_PORT} (${IS_WORKER ? "worker" : "web"})`);
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("Fatal bootstrap error:", err);
  process.exit(1);
});
