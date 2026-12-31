import { Injectable, NotFoundException, BadRequestException, Optional, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { SubscriptionService } from '../subscription/subscription.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { RevalidateService } from '../common/revalidate/revalidate.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { CreateEditionDto } from './dto/create-edition.dto.js';
import { UpdateEditionDto } from './dto/update-edition.dto.js';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import type { Request, Response } from 'express';

interface SeedManifestItem {
  sourceFile?: string;
  title: string;
  slug: string;
  pdfFile: string;
  coverFile: string;
  pageCount?: number;
  originalSizeBytes?: number;
  compressedSizeBytes?: number;
  isSpread?: boolean;
  sortOrder?: number;
}

interface SeedManifest {
  items: SeedManifestItem[];
  skipped?: Array<{ sourceFile: string; reason: string }>;
}

@Injectable()
export class EditionsService {
  private readonly logger = new Logger(EditionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadsService: UploadsService,
    private readonly revalidateService: RevalidateService,
    private readonly notificationsService: NotificationsService,
    @Optional() private readonly subscriptionService?: SubscriptionService,
    @Optional() private readonly settingsService?: SettingsService,
  ) {}

  async checkUserHasSubscription(userId?: string, userRole?: string): Promise<boolean> {
    if (this.settingsService && !(await this.settingsService.isSubscriptionEnabled())) {
      return true;
    }
    const roleUpper = (userRole || '').toUpperCase();
    if (['ADMIN', 'EDITOR', 'EDITORIAL', 'CHIEF_EDITOR', 'STAFF_EDITOR'].includes(roleUpper)) {
      return true;
    }
    if (!userId || !this.subscriptionService) {
      return false;
    }
    try {
      const sub = await this.subscriptionService.getByUserId(userId);
      return Boolean(sub && sub.status === 'ACTIVE' && new Date(sub.endDate) > new Date());
    } catch {
      return false;
    }
  }

  async getRealPdfUrl(id: string): Promise<string | null> {
    const sql = `SELECT "pdfUrl" FROM "edition" WHERE "id" = $1 LIMIT 1`;
    const row = await this.prisma.queryOne<{ pdfUrl: string | null }>(sql, [id]);
    return row?.pdfUrl || null;
  }

  /** Public: only published editions, ordered by sortOrder ASC, createdAt DESC */
  async findAllPublished(userId?: string, userRole?: string) {
    const hasAccess = await this.checkUserHasSubscription(userId, userRole);
    const sql = `
      SELECT "id", "title", "pdfUrl", "coverImage", "isPublished", "sortOrder", "createdAt", "updatedAt"
      FROM "edition"
      WHERE "isPublished" = true
      ORDER BY "sortOrder" ASC, "createdAt" DESC
    `;
    const rows = await this.prisma.query<any>(sql);
    return rows.map((r) => ({
      ...r,
      pdfUrl: hasAccess && r.pdfUrl ? `/api/editions/${r.id}/read-pdf` : null,
      hasAccess,
    }));
  }

  /** Public paginated: published editions with page & limit */
  async findAllPublishedPaginated(page = 1, limit = 3, userId?: string, userRole?: string) {
    const hasAccess = await this.checkUserHasSubscription(userId, userRole);
    const offset = (page - 1) * limit;
    const countSql = `SELECT COUNT(*) FROM "edition" WHERE "isPublished" = true`;
    const countRes = await this.prisma.query<{ count: string }>(countSql);
    const total = parseInt(countRes[0]?.count || '0', 10);

    const dataSql = `
      SELECT "id", "title", "pdfUrl", "coverImage", "isPublished", "sortOrder", "createdAt", "updatedAt"
      FROM "edition"
      WHERE "isPublished" = true
      ORDER BY "sortOrder" ASC, "createdAt" DESC
      LIMIT $1 OFFSET $2
    `;

    const data = await this.prisma.query<any>(dataSql, [limit, offset]);
    const totalPages = Math.ceil(total / limit) || 1;
    const hasMore = page < totalPages;

    const mappedData = data.map((item: any) => ({
      ...item,
      pdfUrl: hasAccess && item.pdfUrl ? `/api/editions/${item.id}/read-pdf` : null,
      hasAccess,
    }));

    return { data: mappedData, meta: { total, page, limit, totalPages, hasMore, hasAccess } };
  }

  /** Editorial: all editions with pagination and search */
  async findAllEditorial(page = 1, limit = 10, search?: string) {
    const offset = (page - 1) * limit;
    const whereConditions: string[] = [];
    const params: any[] = [];

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      whereConditions.push(`"title" ILIKE $${params.length}`);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const countSql = `SELECT COUNT(*) FROM "edition" ${whereClause}`;
    const countRes = await this.prisma.query<{ count: string }>(countSql, params);
    const total = parseInt(countRes[0]?.count || '0', 10);

    const dataParams = [...params, limit, offset];
    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;

    const dataSql = `
      SELECT "id", "title", "pdfUrl", "coverImage", "isPublished", "sortOrder", "createdAt", "updatedAt"
      FROM "edition"
      ${whereClause}
      ORDER BY "sortOrder" ASC, "createdAt" DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `;

    const data = await this.prisma.query<any>(dataSql, dataParams);
    const totalPages = Math.ceil(total / limit) || 1;

    return { data, meta: { total, page, limit, totalPages } };
  }

  async findOne(id: string, userId?: string, userRole?: string, bypassAccess = false) {
    const sql = `SELECT * FROM "edition" WHERE "id" = $1 LIMIT 1`;
    const item = await this.prisma.queryOne<any>(sql, [id]);
    if (!item) throw new NotFoundException(`Edition with ID ${id} not found`);

    if (bypassAccess) {
      return item;
    }

    const hasAccess = await this.checkUserHasSubscription(userId, userRole);
    return {
      ...item,
      pdfUrl: hasAccess && item.pdfUrl ? `/api/editions/${item.id}/read-pdf` : null,
      hasAccess,
    };
  }

  async streamPdf(fileUrl: string, req: Request, res: Response) {
    // Common security and anti-download headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Disposition', 'inline; filename="edition-reader.pdf"');
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // 1. Our own file, on this server or in the private R2 bucket
    const fileName = fileUrl.split(/[?#]/)[0].split('/').pop();
    for (const link of [fileUrl, `/uploads/pdfs/${fileName}`]) {
      if (await this.uploadsService.streamPrivateFile(link, req, res)) return;
    }

    // 2. If it is hosted elsewhere, proxy stream it
    if (/^https?:\/\//.test(fileUrl) && !fileUrl.includes('/uploads/')) {
      try {
        const upstreamHeaders: Record<string, string> = {};
        if (req.headers.range) {
          upstreamHeaders['Range'] = req.headers.range as string;
        }

        const upstreamRes = await fetch(fileUrl, {
          headers: upstreamHeaders,
        });

        if (!upstreamRes.ok && upstreamRes.status !== 206) {
          throw new NotFoundException('Could not retrieve edition PDF from remote storage');
        }

        res.status(upstreamRes.status);
        const ct = upstreamRes.headers.get('content-type');
        if (ct) res.setHeader('Content-Type', ct);
        const cl = upstreamRes.headers.get('content-length');
        if (cl) res.setHeader('Content-Length', cl);
        const cr = upstreamRes.headers.get('content-range');
        if (cr) res.setHeader('Content-Range', cr);

        if (upstreamRes.body) {
          const stream = Readable.fromWeb(upstreamRes.body as any);
          return stream.pipe(res);
        } else {
          return res.end();
        }
      } catch (err) {
        this.logger.error(`Error streaming remote PDF ${fileUrl}:`, err);
        if (!res.headersSent) {
          return res.status(502).json({ statusCode: 502, message: 'Failed to fetch edition PDF.' });
        }
        return res.end();
      }
    }

    throw new NotFoundException('Edition PDF file not found on disk or remote storage');
  }

  async create(dto: CreateEditionDto, actorId?: string) {
    const id = randomUUID();
    const isPublished = dto.isPublished !== undefined ? dto.isPublished : true;
    const sortOrder = dto.sortOrder !== undefined ? dto.sortOrder : 0;

    const sql = `
      INSERT INTO "edition" ("id", "title", "pdfUrl", "coverImage", "isPublished", "sortOrder", "createdAt", "updatedAt")
      VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
      RETURNING *
    `;
    const result = await this.prisma.queryOne<any>(sql, [
      id,
      dto.title,
      dto.pdfUrl,
      dto.coverImage ?? null,
      isPublished,
      sortOrder,
    ]);
    this.revalidateService.revalidate('editions', '/emagazine');

    if (result) {
      await this.notificationsService.recordEditorialAuditLog({
        userId: actorId ?? null,
        type: 'EDITION_CREATED',
        category: 'APPROVALS',
        message: `Created magazine issue: "${result.title}"`,
        entityId: result.id,
        entityType: 'EDITION',
      });
    }

    return result;
  }

  async update(id: string, dto: UpdateEditionDto, actorId?: string) {
    const existing = await this.findOne(id, undefined, undefined, true);
    const title = dto.title ?? existing.title;
    const pdfUrl = dto.pdfUrl ?? existing.pdfUrl;
    const coverImage = dto.coverImage !== undefined ? dto.coverImage : existing.coverImage;
    const isPublished = dto.isPublished !== undefined ? dto.isPublished : existing.isPublished;
    const sortOrder = dto.sortOrder !== undefined ? dto.sortOrder : existing.sortOrder;

    if (dto.pdfUrl !== undefined) {
      this.uploadsService.deleteReplacedFile(existing.pdfUrl, dto.pdfUrl, { allowPrivate: true });
    }

    if (dto.coverImage !== undefined) {
      this.uploadsService.deleteReplacedFile(existing.coverImage, dto.coverImage);
    }

    const sql = `
      UPDATE "edition"
      SET "title" = $2, "pdfUrl" = $3, "coverImage" = $4, "isPublished" = $5, "sortOrder" = $6, "updatedAt" = NOW()
      WHERE "id" = $1
      RETURNING *
    `;
    const result = await this.prisma.queryOne<any>(sql, [id, title, pdfUrl, coverImage, isPublished, sortOrder]);
    this.revalidateService.revalidate('editions', '/emagazine');

    if (result) {
      await this.notificationsService.recordEditorialAuditLog({
        userId: actorId ?? null,
        type: 'EDITION_UPDATED',
        category: 'EDITORIAL',
        message: `Updated magazine issue: "${result.title}"`,
        entityId: result.id,
        entityType: 'EDITION',
      });
    }

    return result;
  }

  async togglePublish(id: string, actorId?: string) {
    const existing = await this.findOne(id, undefined, undefined, true);
    const sql = `
      UPDATE "edition"
      SET "isPublished" = $2, "updatedAt" = NOW()
      WHERE "id" = $1
      RETURNING *
    `;
    const result = await this.prisma.queryOne<any>(sql, [id, !existing.isPublished]);
    this.revalidateService.revalidate('editions', '/emagazine');

    if (result) {
      await this.notificationsService.recordEditorialAuditLog({
        userId: actorId ?? null,
        type: 'EDITION_TOGGLE_PUBLISH',
        category: 'APPROVALS',
        message: `${result.isPublished ? 'Published' : 'Unpublished'} magazine issue: "${result.title}"`,
        entityId: result.id,
        entityType: 'EDITION',
      });
    }

    return result;
  }

  async remove(id: string, actorId?: string) {
    const existing = await this.findOne(id, undefined, undefined, true);
    if (existing.pdfUrl) {
      this.uploadsService.deleteFileByUrl(existing.pdfUrl, { allowPrivate: true });
    }
    if (existing.coverImage) {
      this.uploadsService.deleteFileByUrl(existing.coverImage);
    }
    await this.prisma.execute(`DELETE FROM "edition" WHERE "id" = $1`, [id]);
    this.revalidateService.revalidate('editions', '/emagazine');

    await this.notificationsService.recordEditorialAuditLog({
      userId: actorId ?? null,
      type: 'EDITION_DELETED',
      category: 'EDITORIAL',
      message: `Deleted magazine issue: "${existing.title}"`,
      entityId: id,
      entityType: 'EDITION',
    });

    return { message: 'Edition deleted successfully', id };
  }

  private resolveSeedDir(): string | null {
    const explicit = process.env.EDITIONS_SEED_DIR?.trim();
    const candidates = explicit
      ? [explicit]
      : [
          path.resolve(process.cwd(), '../prepared-editions'),
          path.resolve(process.cwd(), 'prepared-editions'),
        ];

    for (const dir of candidates) {
      const manifestPath = path.join(dir, 'manifest.json');
      if (fs.existsSync(manifestPath)) {
        return dir;
      }
    }
    return null;
  }

  private safePathInside(root: string, relativePath: string): string | null {
    const resolvedRoot = path.resolve(root);
    const resolvedTarget = path.resolve(resolvedRoot, relativePath);
    return resolvedTarget.startsWith(resolvedRoot + path.sep) ? resolvedTarget : null;
  }

  private async loadSeedManifest(): Promise<{ seedDir: string; manifest: SeedManifest } | null> {
    const seedDir = this.resolveSeedDir();
    if (!seedDir) return null;
    const raw = await fs.promises.readFile(path.join(seedDir, 'manifest.json'), 'utf-8');
    const parsed = JSON.parse(raw) as SeedManifest;
    if (!parsed || !Array.isArray(parsed.items)) {
      throw new BadRequestException('Invalid prepared-editions/manifest.json format.');
    }
    return { seedDir, manifest: parsed };
  }

  async getSeedStatus() {
    const loaded = await this.loadSeedManifest();
    if (!loaded) {
      return {
        available: false,
        message: 'No prepared-editions/manifest.json found on the server.',
        total: 0,
        seeded: 0,
        pending: 0,
        skipped: [],
        items: [],
      };
    }

    const existingRows = await this.prisma.query<{ title: string }>(`SELECT "title" FROM "edition"`);
    const existingTitles = new Set(existingRows.map((r) => (r.title || '').trim().toLowerCase()));

    const items = loaded.manifest.items.map((item) => ({
      slug: item.slug,
      title: item.title,
      pageCount: item.pageCount ?? null,
      compressedSizeBytes: item.compressedSizeBytes ?? null,
      sortOrder: item.sortOrder ?? 100,
      alreadySeeded: existingTitles.has(item.title.trim().toLowerCase()),
    }));

    const seeded = items.filter((i) => i.alreadySeeded).length;
    return {
      available: true,
      total: items.length,
      seeded,
      pending: items.length - seeded,
      skipped: loaded.manifest.skipped ?? [],
      items,
    };
  }

  async seedEditionItem(slug: string, actorId?: string) {
    const loaded = await this.loadSeedManifest();
    if (!loaded) {
      throw new NotFoundException('No prepared-editions/manifest.json found on the server.');
    }

    const item = loaded.manifest.items.find((entry) => entry.slug === slug);
    if (!item) {
      throw new NotFoundException(`Seed edition "${slug}" not found in manifest.`);
    }

    const existing = await this.prisma.queryOne<{ id: string; title: string }>(
      `SELECT "id", "title" FROM "edition" WHERE LOWER(TRIM("title")) = LOWER(TRIM($1)) LIMIT 1`,
      [item.title],
    );
    if (existing) {
      return { status: 'skipped', slug: item.slug, title: item.title, reason: 'Already exists' };
    }

    const pdfPath = this.safePathInside(loaded.seedDir, item.pdfFile);
    const coverPath = this.safePathInside(loaded.seedDir, item.coverFile);
    if (!pdfPath || !coverPath || !fs.existsSync(pdfPath) || !fs.existsSync(coverPath)) {
      throw new NotFoundException(`Seed assets missing for "${item.title}".`);
    }

    const [pdfBuffer, coverBuffer] = await Promise.all([
      fs.promises.readFile(pdfPath),
      fs.promises.readFile(coverPath),
    ]);

    const coverExt = path.extname(coverPath).toLowerCase();
    const coverMime =
      coverExt === '.png' ? 'image/png' : coverExt === '.webp' ? 'image/webp' : 'image/jpeg';

    const pdfMulter = {
      fieldname: 'file',
      originalname: path.basename(pdfPath),
      encoding: '7bit',
      mimetype: 'application/pdf',
      buffer: pdfBuffer,
      size: pdfBuffer.length,
    } as Express.Multer.File;

    const coverMulter = {
      fieldname: 'file',
      originalname: path.basename(coverPath),
      encoding: '7bit',
      mimetype: coverMime,
      buffer: coverBuffer,
      size: coverBuffer.length,
    } as Express.Multer.File;

    let uploadedCoverUrl: string | null = null;
    let uploadedPdfUrl: string | null = null;
    try {
      uploadedCoverUrl = await this.uploadsService.uploadFile(coverMulter, 'covers', item.slug);
      uploadedPdfUrl = await this.uploadsService.uploadPdf(pdfMulter, item.slug);

      const id = randomUUID();
      const sortOrder = item.sortOrder ?? 100;
      const result = await this.prisma.queryOne<any>(
        `
        INSERT INTO "edition" ("id", "title", "pdfUrl", "coverImage", "isPublished", "sortOrder", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
        RETURNING *
        `,
        [id, item.title, uploadedPdfUrl, uploadedCoverUrl, true, sortOrder],
      );

      if (result) {
        await this.notificationsService.recordEditorialAuditLog({
          userId: actorId ?? null,
          type: 'EDITION_CREATED',
          category: 'APPROVALS',
          message: `Seeded magazine issue: "${result.title}"`,
          entityId: result.id,
          entityType: 'EDITION',
        });
      }

      return { status: 'created', slug: item.slug, title: item.title, edition: result };
    } catch (err) {
      if (uploadedPdfUrl) {
        this.uploadsService.deleteFileByUrl(uploadedPdfUrl, { allowPrivate: true });
      }
      if (uploadedCoverUrl) {
        this.uploadsService.deleteFileByUrl(uploadedCoverUrl);
      }
      throw err;
    }
  }
}
