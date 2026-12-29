import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
import { RevalidateService } from '../common/revalidate/revalidate.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { CreateMediaDto } from './dto/create-media.dto.js';
import { UpdateMediaDto } from './dto/update-media.dto.js';
import { randomUUID } from 'crypto';

export function extractYouTubeId(url: string): string {
  if (!url) return '';
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : url.trim();
}

export function normalizeMediaCategory(category?: string): string {
  if (!category) return '';
  const lower = category.trim().toLowerCase();
  if (
    lower === 'conversations' ||
    lower === 'discussions' ||
    lower === 'discussions_and_debates' ||
    lower === 'debates' ||
    lower === 'discussions & debates'
  ) {
    return 'discussions';
  }
  return lower;
}

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly revalidateService: RevalidateService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async checkFeaturedLimit(excludeId?: string) {
    const params: any[] = [];
    let sql = `SELECT COUNT(*) FROM "media_video" WHERE "isFeatured" = true`;
    if (excludeId) {
      params.push(excludeId);
      sql += ` AND "id" != $1`;
    }
    const res = await this.prisma.query<{ count: string }>(sql, params);
    const count = parseInt(res[0]?.count || '0', 10);
    if (count >= 4) {
      throw new BadRequestException(
        'Maximum of 4 featured videos allowed on the homepage. Please un-feature an existing featured video first.'
      );
    }
  }

  async findAllPublishedPaginated(category?: string, page = 1, limit = 6, featured?: boolean) {
    const offset = (page - 1) * limit;

    let whereClause = `WHERE "isPublished" = true`;
    const params: any[] = [];

    if (featured) {
      whereClause += ` AND "isFeatured" = true`;
    }

    if (category && category !== 'ALL') {
      const normCat = normalizeMediaCategory(category);
      if (normCat === 'discussions') {
        whereClause += ` AND "category" IN ('conversations', 'discussions')`;
      } else {
        params.push(category);
        whereClause += ` AND "category" = $${params.length}`;
      }
    }

    const countSql = `SELECT COUNT(*) FROM "media_video" ${whereClause}`;
    const countRes = await this.prisma.query<{ count: string }>(countSql, params);
    const total = parseInt(countRes[0]?.count || '0', 10);

    const dataParams = [...params, limit, offset];
    const limitParamIndex = params.length + 1;
    const offsetParamIndex = params.length + 2;

    const dataSql = `
      SELECT "id", "title", "description", "category", "youtubeUrl", "youtubeId", "isPublished", "isFeatured", "createdAt", "updatedAt"
      FROM "media_video"
      ${whereClause}
      ORDER BY "createdAt" DESC
      LIMIT $${limitParamIndex} OFFSET $${offsetParamIndex}
    `;

    const data = await this.prisma.query<any>(dataSql, dataParams);
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  async findAllEditorialPaginated(page = 1, limit = 9, search?: string, category?: string) {
    const offset = (page - 1) * limit;
    const whereConditions: string[] = [];
    const params: any[] = [];

    if (category && category !== 'ALL') {
      const normCat = normalizeMediaCategory(category);
      if (normCat === 'discussions') {
        whereConditions.push(`"category" IN ('conversations', 'discussions')`);
      } else {
        params.push(category);
        whereConditions.push(`"category" = $${params.length}`);
      }
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      whereConditions.push(`("title" ILIKE $${params.length} OR "description" ILIKE $${params.length})`);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const countSql = `SELECT COUNT(*) FROM "media_video" ${whereClause}`;
    const countRes = await this.prisma.query<{ count: string }>(countSql, params);
    const total = parseInt(countRes[0]?.count || '0', 10);

    const dataParams = [...params, limit, offset];
    const limitParamIndex = params.length + 1;
    const offsetParamIndex = params.length + 2;

    const dataSql = `
      SELECT "id", "title", "description", "category", "youtubeUrl", "youtubeId", "isPublished", "isFeatured", "createdAt", "updatedAt"
      FROM "media_video"
      ${whereClause}
      ORDER BY "createdAt" DESC
      LIMIT $${limitParamIndex} OFFSET $${offsetParamIndex}
    `;

    const data = await this.prisma.query<any>(dataSql, dataParams);
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  async findOne(id: string) {
    const sql = `SELECT * FROM "media_video" WHERE "id" = $1 LIMIT 1`;
    const item = await this.prisma.queryOne<any>(sql, [id]);
    if (!item) {
      throw new NotFoundException(`Media video with ID ${id} not found`);
    }
    return item;
  }

  async create(dto: CreateMediaDto, actorId?: string) {
    const id = randomUUID();
    const ytId = extractYouTubeId(dto.youtubeUrl);
    const isPublished = dto.isPublished !== undefined ? dto.isPublished : true;
    const isFeatured = dto.isFeatured !== undefined ? dto.isFeatured : false;
    const category = normalizeMediaCategory(dto.category) || dto.category;

    if (isFeatured) {
      await this.checkFeaturedLimit();
    }

    const sql = `
      INSERT INTO "media_video" ("id", "title", "description", "category", "youtubeUrl", "youtubeId", "isPublished", "isFeatured", "createdAt", "updatedAt")
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
      RETURNING *
    `;

    const result = await this.prisma.queryOne<any>(sql, [
      id,
      dto.title,
      dto.description,
      category,
      dto.youtubeUrl,
      ytId,
      isPublished,
      isFeatured,
    ]);
    this.revalidateService.revalidate('media', '/media');

    if (result) {
      await this.notificationsService.recordEditorialAuditLog({
        userId: actorId ?? null,
        type: 'MEDIA_CREATED',
        category: 'EDITORIAL',
        message: `Created media video: "${result.title}"`,
        entityId: result.id,
        entityType: 'MEDIA',
      });
    }

    return result;
  }

  async update(id: string, dto: UpdateMediaDto, actorId?: string) {
    const existing = await this.findOne(id);
    const title = dto.title ?? existing.title;
    const description = dto.description ?? existing.description;
    const rawCategory = dto.category !== undefined ? dto.category : existing.category;
    const category = normalizeMediaCategory(rawCategory) || rawCategory;
    const youtubeUrl = dto.youtubeUrl ?? existing.youtubeUrl;
    const youtubeId = dto.youtubeUrl ? extractYouTubeId(dto.youtubeUrl) : existing.youtubeId;
    const isPublished = dto.isPublished !== undefined ? dto.isPublished : existing.isPublished;
    const isFeatured = dto.isFeatured !== undefined ? dto.isFeatured : existing.isFeatured;

    if (isFeatured && !existing.isFeatured) {
      await this.checkFeaturedLimit(id);
    }

    const sql = `
      UPDATE "media_video"
      SET "title" = $2, "description" = $3, "category" = $4, "youtubeUrl" = $5, "youtubeId" = $6, "isPublished" = $7, "isFeatured" = $8, "updatedAt" = NOW()
      WHERE "id" = $1
      RETURNING *
    `;

    const result = await this.prisma.queryOne<any>(sql, [
      id,
      title,
      description,
      category,
      youtubeUrl,
      youtubeId,
      isPublished,
      isFeatured,
    ]);
    this.revalidateService.revalidate('media', '/media');

    if (result) {
      await this.notificationsService.recordEditorialAuditLog({
        userId: actorId ?? null,
        type: 'MEDIA_UPDATED',
        category: 'EDITORIAL',
        message: `Updated media video: "${result.title}"`,
        entityId: result.id,
        entityType: 'MEDIA',
      });
    }

    return result;
  }

  async togglePublish(id: string, actorId?: string) {
    const existing = await this.findOne(id);
    const newStatus = !existing.isPublished;
    const sql = `
      UPDATE "media_video"
      SET "isPublished" = $2, "updatedAt" = NOW()
      WHERE "id" = $1
      RETURNING *
    `;
    const result = await this.prisma.queryOne<any>(sql, [id, newStatus]);
    this.revalidateService.revalidate('media', '/media');

    if (result) {
      await this.notificationsService.recordEditorialAuditLog({
        userId: actorId ?? null,
        type: 'MEDIA_TOGGLE_PUBLISH',
        category: 'EDITORIAL',
        message: `${result.isPublished ? 'Published' : 'Unpublished'} media video: "${result.title}"`,
        entityId: result.id,
        entityType: 'MEDIA',
      });
    }

    return result;
  }

  async toggleFeatured(id: string, actorId?: string) {
    const existing = await this.findOne(id);
    const newStatus = !existing.isFeatured;

    if (newStatus) {
      await this.checkFeaturedLimit(id);
    }

    const sql = `
      UPDATE "media_video"
      SET "isFeatured" = $2, "updatedAt" = NOW()
      WHERE "id" = $1
      RETURNING *
    `;
    const result = await this.prisma.queryOne<any>(sql, [id, newStatus]);
    this.revalidateService.revalidate('media', '/media');

    if (result) {
      await this.notificationsService.recordEditorialAuditLog({
        userId: actorId ?? null,
        type: 'MEDIA_TOGGLE_FEATURED',
        category: 'EDITORIAL',
        message: `${result.isFeatured ? 'Featured' : 'Unfeatured'} media video: "${result.title}"`,
        entityId: result.id,
        entityType: 'MEDIA',
      });
    }

    return result;
  }

  async remove(id: string, actorId?: string) {
    const existing = await this.findOne(id);
    const sql = `DELETE FROM "media_video" WHERE "id" = $1`;
    await this.prisma.query(sql, [id]);
    this.revalidateService.revalidate('media', '/media');

    await this.notificationsService.recordEditorialAuditLog({
      userId: actorId ?? null,
      type: 'MEDIA_DELETED',
      category: 'EDITORIAL',
      message: `Deleted media video: "${existing.title}"`,
      entityId: id,
      entityType: 'MEDIA',
    });

    return { message: 'Media video deleted successfully', id };
  }
}
