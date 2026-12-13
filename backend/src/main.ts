import "reflect-metadata";
import { Logger, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { ConfigError, loadConfig } from "./config/env.js";

async function bootstrap(): Promise<void> {
  let config;
  try {
    config = loadConfig();
  } catch (error) {
    // Configuration problems are reported without echoing any value.
    console.error(`Configuration error: ${error instanceof ConfigError ? error.message : String(error)}`);
    process.exit(1);
  }

  const { AppModule } = await import("./app.module.js");
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: false });
  app.set("trust proxy", config.trustProxy);
  app.setGlobalPrefix("api");
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          // Swagger UI ships inline styles; scripts stay 'self' only.
          "style-src": ["'self'", "'unsafe-inline'"],
          "img-src": ["'self'", "data:"],
        },
      },
    }),
  );
  app.use(cookieParser());
  if (config.corsOrigins.length > 0) app.enableCors({ origin: config.corsOrigins, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true, // unknown fields (rank, xp, role...) are an error, not silently dropped
      transform: true,
      stopAtFirstError: false,
    }),
  );
  app.enableShutdownHooks();

  if (config.apiDocs) setupApiDocs(app);

  await app.listen(config.port, config.host);
  new Logger("Bootstrap").log(
    `CodeArena API listening on http://${config.host}:${config.port}/api${config.apiDocs ? " (docs: /api/docs)" : ""}`,
  );
}

/** OpenAPI UI at /api/docs and JSON at /api/docs-json. Controlled by API_DOCS; off by default in production. */
function setupApiDocs(app: NestExpressApplication): void {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle("CodeArena API")
      .setDescription(
        "Developer Life & Virtual Companies (Phase 3). Responses are { data, meta? }; errors are { error: { code, message, details? } }. " +
          "Sessions use the httpOnly ca_session cookie; POST/PUT/PATCH/DELETE also require the header X-CodeArena-Request: 1. " +
          "All currencies and ranks are fictional and educational.",
      )
      .setVersion("0.1.0")
      .addCookieAuth("ca_session")
      .build(),
  );
  SwaggerModule.setup("api/docs", app, document, { jsonDocumentUrl: "api/docs-json" });
}

void bootstrap();
