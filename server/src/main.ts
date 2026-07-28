import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { json, urlencoded, type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import {
  requestIdMiddleware,
  type RequestWithId,
} from './common/middleware/request-id.middleware';
import { pathnameOnly } from './common/utils/request-id';

async function bootstrap() {
  // Prefer Asia/Shanghai unless explicitly overridden
  process.env.TZ = process.env.TZ || 'Asia/Shanghai';

  const app = await NestFactory.create(AppModule, {
    // Use custom body parsers with size limits below
    bodyParser: false,
  });
  const configService = app.get(ConfigService);
  const nodeEnv = configService.get<string>('nodeEnv') || 'development';
  const isProd = nodeEnv === 'production';

  // Reverse proxy: false | hop count (e.g. 1 for single Nginx). Affects req.ip for login throttle.
  const trustProxy = configService.get<boolean | number>('trustProxy') ?? false;
  app.getHttpAdapter().getInstance().set('trust proxy', trustProxy);

  // Request tracing + redacted access log (before other middleware)
  app.use(requestIdMiddleware);

  // Basic HTTP security headers; HSTS only in production
  app.use(
    helmet({
      hsts: isProd
        ? {
            maxAge: 15552000,
            includeSubDomains: true,
          }
        : false,
      // Keep existing cross-origin Admin/Miniapp CORS usable
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Hide Express fingerprint
  app.getHttpAdapter().getInstance().disable('x-powered-by');

  const jsonBodyLimit = configService.get<string>('jsonBodyLimit') || '1mb';
  const urlencodedBodyLimit =
    configService.get<string>('urlencodedBodyLimit') || '1mb';

  app.use(json({ limit: jsonBodyLimit }));
  app.use(
    urlencoded({
      extended: true,
      limit: urlencodedBodyLimit,
    }),
  );

  // body-parser PayloadTooLargeError -> HTTP 413
  app.use(
    (
      err: { type?: string; status?: number; statusCode?: number; message?: string },
      req: Request,
      res: Response,
      next: NextFunction,
    ) => {
      if (
        err?.type === 'entity.too.large' ||
        err?.status === 413 ||
        err?.statusCode === 413
      ) {
        const requestId =
          (req as RequestWithId).requestId ||
          (typeof res.getHeader('x-request-id') === 'string'
            ? String(res.getHeader('x-request-id'))
            : undefined);
        if (requestId && !res.getHeader('x-request-id')) {
          res.setHeader('x-request-id', requestId);
        }
        res.status(413).json({
          statusCode: 413,
          message: 'Request entity too large',
          timestamp: new Date().toISOString(),
          path: pathnameOnly(req.originalUrl || req.url),
          ...(requestId ? { requestId } : {}),
        });
        return;
      }
      next(err);
    },
  );

  app.setGlobalPrefix('api');

  const corsOriginRaw =
    configService.get<string>('corsOrigin') || 'http://localhost:5173';
  if (isProd && corsOriginRaw.trim() === '*') {
    throw new Error(
      'Fatal: CORS_ORIGIN must not be * in production. Set explicit Admin origin(s).',
    );
  }
  const corsOrigin = corsOriginRaw.includes(',')
    ? corsOriginRaw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : corsOriginRaw;

  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      validationError: {
        target: false,
        value: false,
      },
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  app.enableShutdownHooks();

  const port = configService.get<number>('port') || 3000;
  await app.listen(port);
  // Do not log DATABASE_URL, JWT_SECRET, or tokens
  console.log(`88bi8 CRM Server listening on port ${port} (${nodeEnv})`);
}

void bootstrap();
