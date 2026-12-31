import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import * as path from 'path';
import { AppModule } from './app.module.js';
import { blockPrivateUploads, publicImageLinks, redirectToPublicStorage } from './uploads/upload-paths.js';
import { R2StorageService } from './uploads/r2-storage.service.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.disable('x-powered-by');
  app.use((_req: any, res: any, next: any) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '0');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(cookieParser());

  // Serve local static uploaded files — with CORS headers so frontend can fetch PDFs/images
  const uploadsPath = path.join(process.cwd(), 'uploads');
  const configuredOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
    : [];

  const allowedOrigins = Array.from(
    new Set([
      'https://akamdigital.in',
      'https://www.akamdigital.in',
      'https://akamdigital.vercel.app',
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002',
      process.env.FRONTEND_URL,
      ...configuredOrigins,
    ]),
  ).filter(Boolean) as string[];

  const isOriginAllowed = (origin?: string) => {
    if (!origin) return true;
    const cleanOrigin = origin.replace(/\/+$/, '');
    if (allowedOrigins.some((o) => cleanOrigin === o.replace(/\/+$/, ''))) return true;
    try {
      const hostname = new URL(cleanOrigin).hostname.toLowerCase();
      if (hostname === 'akamdigital.in' || hostname.endsWith('.akamdigital.in')) return true;
      if (hostname === 'akam.digital' || hostname.endsWith('.akam.digital')) return true;
      if (hostname === 'payu.in' || hostname.endsWith('.payu.in')) return true;
    } catch {
      return false;
    }
    return false;
  };

  // Private uploads (PDFs, student ID cards) may only be streamed by endpoints that check access, e.g. /api/editions/:id/read-pdf
  app.use('/uploads', blockPrivateUploads);

  app.useStaticAssets(uploadsPath, {
    prefix: '/uploads/',
    setHeaders: (res: any, _filePath: string) => {
      const req = (res as any).req;
      const origin = req?.headers?.origin as string | undefined;
      if (origin && isOriginAllowed(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
      }
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Range');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      // Allow range requests for PDFs (needed by pdf.js)
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  });

  const storage = app.get(R2StorageService);
  app.use('/uploads', redirectToPublicStorage(storage));

  // Old image links in API responses load from the public bucket
  app.set('json replacer', publicImageLinks(storage, process.env.BACKEND_URL ?? 'http://localhost:3000'));

  // Global prefix
  app.setGlobalPrefix('api');

  // CORS — strictly allow configured domains, Akam subdomains, and PayU
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Range'],
    credentials: true,
  });


  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger API docs (disabled in production)
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('AKAM Digital API')
      .setDescription('Storytelling platform API — Authentication, Stories, Editorial Workflow, Notifications')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`🚀 AKAM Digital Backend running on: http://localhost:${port}`);
  console.log(`📂 Serving static uploads at: http://localhost:${port}/uploads/`);
  if (process.env.NODE_ENV !== 'production') {
    console.log(`📚 Swagger docs: http://localhost:${port}/api/docs`);
  }
}

await bootstrap();
