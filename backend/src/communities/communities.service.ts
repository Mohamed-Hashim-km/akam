import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { CreateCommunityDto } from './dto/create-community.dto.js';
import { UpdateCommunityDto } from './dto/update-community.dto.js';

export interface CommunityRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  bannerUrl: string | null;
  iconUrl: string | null;
  color: string | null;
  isActive: boolean;
  memberCount: number;
  postCount: number;
  removedPostCount?: number;
  lastPostAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class CommunitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findAll(includeInactive = false): Promise<CommunityRow[]> {
    const whereSql = includeInactive ? '' : 'WHERE c."isActive" = true';
    return this.prisma.query<CommunityRow>(
      `SELECT c.id, c.slug, c.name, c.description, c."bannerUrl", c."iconUrl", c.color,
              c."isActive", c."createdAt", c."updatedAt",
              (SELECT COUNT(*)::int FROM community_membership m WHERE m."communityId" = c.id) as "memberCount",
              (SELECT COUNT(*)::int FROM community_post p WHERE p."communityId" = c.id AND p.status != 'REMOVED'::"PostStatus") as "postCount",
              (SELECT COUNT(*)::int FROM community_post p WHERE p."communityId" = c.id AND p.status = 'REMOVED'::"PostStatus") as "removedPostCount",
              (SELECT MAX(p."createdAt") FROM community_post p WHERE p."communityId" = c.id AND p.status != 'REMOVED'::"PostStatus") as "lastPostAt"
       FROM community c
       ${whereSql}
       ORDER BY c.name ASC`,
    );
  }

  async delete(slug: string, actorId?: string): Promise<{ success: boolean }> {
    const community = await this.prisma.queryOne<{ id: string; name: string }>(
      `SELECT id, name FROM community WHERE slug = $1`,
      [slug],
    );
    if (!community) throw new NotFoundException(`Community '${slug}' not found`);

    await this.prisma.execute(`DELETE FROM community WHERE id = $1`, [community.id]);

    await this.notificationsService.recordEditorialAuditLog({
      userId: actorId ?? null,
      type: 'COMMUNITY_DELETED',
      category: 'EDITORIAL',
      message: `Deleted community: "${community.name || slug}"`,
      entityId: community.id,
      entityType: 'COMMUNITY',
    });

    return { success: true };
  }

  async findBySlug(slug: string, userId?: string): Promise<CommunityRow & { isMember: boolean }> {
    const community = await this.prisma.queryOne<CommunityRow>(
      `SELECT c.id, c.slug, c.name, c.description, c."bannerUrl", c."iconUrl", c.color,
              c."isActive", c."createdAt", c."updatedAt",
              (SELECT COUNT(*)::int FROM community_membership m WHERE m."communityId" = c.id) as "memberCount",
              (SELECT COUNT(*)::int FROM community_post p WHERE p."communityId" = c.id AND p.status != 'REMOVED'::"PostStatus") as "postCount",
              (SELECT COUNT(*)::int FROM community_post p WHERE p."communityId" = c.id AND p.status = 'REMOVED'::"PostStatus") as "removedPostCount",
              (SELECT MAX(p."createdAt") FROM community_post p WHERE p."communityId" = c.id AND p.status != 'REMOVED'::"PostStatus") as "lastPostAt"
       FROM community c WHERE c.slug = $1`,
      [slug],
    );

    if (!community) throw new NotFoundException(`Community '${slug}' not found`);

    let isMember = false;
    if (userId) {
      const membership = await this.prisma.queryOne<{ id: string }>(
        `SELECT id FROM community_membership WHERE "userId" = $1 AND "communityId" = $2`,
        [userId, community.id],
      );
      isMember = !!membership;
    }

    return { ...community, isMember };
  }

  async joinCommunity(userId: string, slug: string): Promise<{ joined: boolean; memberCount: number }> {
    const community = await this.prisma.queryOne<{ id: string }>(
      `SELECT id FROM community WHERE slug = $1 AND "isActive" = true`,
      [slug],
    );
    if (!community) throw new NotFoundException(`Community '${slug}' not found`);

    await this.prisma.execute(
      `INSERT INTO community_membership (id, "userId", "communityId", role, "joinedAt")
       VALUES (gen_random_uuid()::text, $1, $2, 'MEMBER', now())
       ON CONFLICT ("userId", "communityId") DO NOTHING`,
      [userId, community.id],
    );

    const updated = await this.prisma.queryOne<{ memberCount: number }>(
      `UPDATE community
       SET "memberCount" = (SELECT COUNT(*)::int FROM community_membership WHERE "communityId" = $1),
           "updatedAt" = now()
       WHERE id = $1
       RETURNING "memberCount"`,
      [community.id],
    );

    return { joined: true, memberCount: updated?.memberCount ?? 0 };
  }

  async leaveCommunity(userId: string, slug: string): Promise<{ left: boolean; memberCount: number }> {
    const community = await this.prisma.queryOne<{ id: string }>(
      `SELECT id FROM community WHERE slug = $1`,
      [slug],
    );
    if (!community) throw new NotFoundException(`Community '${slug}' not found`);

    await this.prisma.execute(
      `DELETE FROM community_membership WHERE "userId" = $1 AND "communityId" = $2`,
      [userId, community.id],
    );

    const updated = await this.prisma.queryOne<{ memberCount: number }>(
      `UPDATE community
       SET "memberCount" = (SELECT COUNT(*)::int FROM community_membership WHERE "communityId" = $1),
           "updatedAt" = now()
       WHERE id = $1
       RETURNING "memberCount"`,
      [community.id],
    );

    return { left: true, memberCount: updated?.memberCount ?? 0 };
  }

  async create(dto: CreateCommunityDto, actorId?: string): Promise<CommunityRow> {
    const existing = await this.prisma.queryOne<{ id: string }>(
      `SELECT id FROM community WHERE slug = $1`,
      [dto.slug],
    );
    if (existing) throw new ConflictException(`Community slug '${dto.slug}' already exists`);

    const community = await this.prisma.queryOne<CommunityRow>(
      `INSERT INTO community (id, slug, name, description, "bannerUrl", "iconUrl", color, "isActive", "createdAt", "updatedAt")
       VALUES (gen_random_uuid()::text, $1, $2, $3, $4, $5, $6, $7, now(), now())
       RETURNING *`,
      [
        dto.slug,
        dto.name,
        dto.description ?? null,
        dto.bannerUrl ?? null,
        dto.iconUrl ?? null,
        dto.color ?? null,
        dto.isActive ?? true,
      ],
    );

    if (community) {
      await this.notificationsService.recordEditorialAuditLog({
        userId: actorId ?? null,
        type: 'COMMUNITY_CREATED',
        category: 'EDITORIAL',
        message: `Created community: "${community.name}" (/communities/${community.slug})`,
        entityId: community.id,
        entityType: 'COMMUNITY',
      });
    }

    return community!;
  }

  async update(slug: string, dto: UpdateCommunityDto, actorId?: string): Promise<CommunityRow> {
    const community = await this.prisma.queryOne<{ id: string }>(
      `SELECT id FROM community WHERE slug = $1`,
      [slug],
    );
    if (!community) throw new NotFoundException(`Community '${slug}' not found`);

    const updates: string[] = ['"updatedAt" = now()'];
    const params: unknown[] = [];

    if (dto.slug && dto.slug !== slug) {
      const existing = await this.prisma.queryOne<{ id: string }>(
        `SELECT id FROM community WHERE slug = $1`,
        [dto.slug],
      );
      if (existing) throw new ConflictException(`Community slug '${dto.slug}' already exists`);
      params.push(dto.slug);
      updates.push(`slug = $${params.length}`);
    }

    const fields: Array<[keyof UpdateCommunityDto, string]> = [
      ['name', 'name'],
      ['description', 'description'],
      ['bannerUrl', '"bannerUrl"'],
      ['iconUrl', '"iconUrl"'],
      ['color', 'color'],
      ['isActive', '"isActive"'],
    ];

    for (const [key, col] of fields) {
      if (dto[key] !== undefined) {
        params.push(dto[key]);
        updates.push(`${col} = $${params.length}`);
      }
    }

    params.push(community.id);

    const updated = (await this.prisma.queryOne<CommunityRow>(
      `UPDATE community SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`,
      params,
    ))!;

    if (updated) {
      await this.notificationsService.recordEditorialAuditLog({
        userId: actorId ?? null,
        type: 'COMMUNITY_UPDATED',
        category: 'EDITORIAL',
        message: `Updated community: "${updated.name}"`,
        entityId: updated.id,
        entityType: 'COMMUNITY',
      });
    }

    return updated;
  }
}
