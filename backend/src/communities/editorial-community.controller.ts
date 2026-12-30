import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Res,
  UseGuards,
  Request,
  NotFoundException,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { PrismaService } from '../common/prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

class UpdateReportStatusDto {
  @IsString()
  status: string; // PENDING | DISMISSED | ACTIONED
}

@ApiTags('Editorial — Community Moderation')
@Controller('editorial/community')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('EDITOR', 'ADMIN', 'MODERATOR')
@ApiBearerAuth()
export class EditorialCommunityController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  // ─── Community Members Roster ─────────────────────────────────────────────
  @Get(':slug/members')
  @ApiOperation({ summary: '[EDITOR/ADMIN/MODERATOR] List members of a community (paginated & searchable)' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  async getCommunityMembers(
    @Param('slug') slug: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search = '',
  ) {
    const community = await this.prisma.queryOne<{ id: string; slug: string; name: string }>(
      `SELECT id, slug, name FROM community WHERE slug = $1`,
      [slug],
    );
    if (!community) throw new NotFoundException(`Community '${slug}' not found`);

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;
    const cleanSearch = search.trim();

    const whereParams: any[] = [community.id];
    let searchSql = '';
    if (cleanSearch) {
      whereParams.push(`%${cleanSearch}%`);
      searchSql = `AND (COALESCE(u.name, '') ILIKE $${whereParams.length} OR u.email ILIKE $${whereParams.length})`;
    }

    const dataParams = [...whereParams, limitNum, offset];
    const [data, countRow] = await Promise.all([
      this.prisma.query(
        `SELECT
           m.id,
           m."userId",
           m."joinedAt",
           u.name,
           u.email,
           u."avatarUrl",
           u.role AS "userRole"
         FROM community_membership m
         JOIN "user" u ON u.id = m."userId"
         WHERE m."communityId" = $1 ${searchSql}
         ORDER BY m."joinedAt" DESC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      ),
      this.prisma.queryOne<{ count: string }>(
        `SELECT COUNT(*) AS count
         FROM community_membership m
         JOIN "user" u ON u.id = m."userId"
         WHERE m."communityId" = $1 ${searchSql}`,
        whereParams,
      ),
    ]);

    const total = parseInt(countRow?.count ?? '0', 10);
    return {
      community,
      data,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    };
  }

  @Get(':slug/members/export')
  @ApiOperation({ summary: '[EDITOR/ADMIN/MODERATOR] Export community members as CSV' })
  async exportCommunityMembers(
    @Param('slug') slug: string,
    @Res() res: Response,
  ) {
    const community = await this.prisma.queryOne<{ id: string; slug: string; name: string }>(
      `SELECT id, slug, name FROM community WHERE slug = $1`,
      [slug],
    );
    if (!community) throw new NotFoundException(`Community '${slug}' not found`);

    const rows = await this.prisma.query<{
      name: string | null;
      email: string;
      userRole: string;
      joinedAt: string;
    }>(
      `SELECT
         u.name,
         u.email,
         u.role AS "userRole",
         m."joinedAt"
       FROM community_membership m
       JOIN "user" u ON u.id = m."userId"
       WHERE m."communityId" = $1
       ORDER BY m."joinedAt" DESC`,
      [community.id],
    );

    const escapeCsv = (val: unknown) => {
      let s = String(val ?? '');
      if (/^[=+\-@\t\r]/.test(s)) {
        s = `'${s}`;
      }
      return `"${s.replace(/"/g, '""')}"`;
    };

    const headers = ['Name', 'Email', 'Platform Role', 'Joined At (IST)'];
    const lines = [
      headers.map(escapeCsv).join(','),
      ...rows.map((r) => [
        r.name || 'No name set',
        r.email,
        r.userRole,
        new Date(r.joinedAt).toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        }),
      ].map(escapeCsv).join(',')),
    ];

    const safeSlug = community.slug.replace(/[^a-zA-Z0-9_-]/g, '_');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}-members.csv"`);
    return res.send(lines.join('\n'));
  }

  @Delete(':slug/members/:userId')
  @ApiOperation({ summary: '[EDITOR/ADMIN/MODERATOR] Remove a member from a community' })
  async removeMember(
    @Param('slug') slug: string,
    @Param('userId') userId: string,
    @Request() req: any,
  ) {
    const community = await this.prisma.queryOne<{ id: string; name: string }>(
      `SELECT id, name FROM community WHERE slug = $1`,
      [slug],
    );
    if (!community) throw new NotFoundException(`Community '${slug}' not found`);

    const target = await this.prisma.queryOne<{ id: string; name: string | null; email: string }>(
      `DELETE FROM community_membership m
       USING "user" u
       WHERE m."communityId" = $1 AND m."userId" = $2 AND u.id = m."userId"
       RETURNING m.id, u.name, u.email`,
      [community.id, userId],
    );
    if (!target) throw new NotFoundException('Member not found in this community');

    const updated = await this.prisma.queryOne<{ memberCount: number }>(
      `UPDATE community
       SET "memberCount" = (SELECT COUNT(*)::int FROM community_membership WHERE "communityId" = $1),
           "updatedAt" = now()
       WHERE id = $1
       RETURNING "memberCount"`,
      [community.id],
    );

    await this.notificationsService.recordEditorialAuditLog({
      userId: req.user.id,
      targetUserId: userId,
      type: 'COMMUNITY_MEMBER_REMOVED',
      category: 'MODERATION',
      message: `Removed "${target.name || target.email}" from community "${community.name}"`,
      entityId: community.id,
      entityType: 'COMMUNITY',
      details: {
        communitySlug: slug,
        targetName: target.name || target.email,
        targetEmail: target.email,
      },
    });

    return { removed: true, userId, slug, memberCount: updated?.memberCount ?? 0 };
  }

  // ─── Community Posts Management ───────────────────────────────────────────
  @Get(':slug/posts')
  @ApiOperation({ summary: '[EDITOR/ADMIN/MODERATOR] List all posts in a community (paginated & filterable)' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'search', required: false })
  async getCommunityPosts(
    @Param('slug') slug: string,
    @Query('page') page = '1',
    @Query('limit') limit = '15',
    @Query('status') status = 'ALL',
    @Query('search') search = '',
  ) {
    const community = await this.prisma.queryOne<{ id: string; slug: string; name: string }>(
      `SELECT id, slug, name FROM community WHERE slug = $1`,
      [slug],
    );
    if (!community) throw new NotFoundException(`Community '${slug}' not found`);

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
    const offset = (pageNum - 1) * limitNum;

    const whereParams: any[] = [community.id];
    let filterSql = '';

    const upperStatus = (status || 'ALL').toUpperCase();
    if (['ACTIVE', 'LOCKED', 'REMOVED', 'PINNED'].includes(upperStatus)) {
      whereParams.push(upperStatus);
      filterSql += ` AND p.status = $${whereParams.length}::"PostStatus"`;
    }

    const cleanSearch = search.trim();
    if (cleanSearch) {
      whereParams.push(`%${cleanSearch}%`);
      filterSql += ` AND (p.title ILIKE $${whereParams.length} OR COALESCE(p.body, '') ILIKE $${whereParams.length} OR COALESCE(u.name, '') ILIKE $${whereParams.length} OR u.email ILIKE $${whereParams.length})`;
    }

    const dataParams = [...whereParams, limitNum, offset];
    const [data, countRow] = await Promise.all([
      this.prisma.query(
        `SELECT
           p.id,
           p.title,
           p.body,
           p.flair,
           p.status,
           p.upvotes,
           p.downvotes,
           p."commentCount",
           p."isPinned",
           p."isLocked",
           p."createdAt",
           u.id AS "authorId",
           u.name AS "authorName",
           u.email AS "authorEmail"
         FROM community_post p
         JOIN "user" u ON u.id = p."authorId"
         WHERE p."communityId" = $1 ${filterSql}
         ORDER BY p."isPinned" DESC, p."createdAt" DESC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      ),
      this.prisma.queryOne<{ count: string }>(
        `SELECT COUNT(*) AS count
         FROM community_post p
         JOIN "user" u ON u.id = p."authorId"
         WHERE p."communityId" = $1 ${filterSql}`,
        whereParams,
      ),
    ]);

    const total = parseInt(countRow?.count ?? '0', 10);
    return {
      community,
      data,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    };
  }

  // ─── Community Report Queue ───────────────────────────────────────────────
  @Get('reports')
  @ApiOperation({ summary: '[EDITOR/ADMIN/MODERATOR] Get community report queue' })
  @ApiQuery({ name: 'status', enum: ['PENDING', 'DISMISSED', 'ACTIONED', 'ALL'], required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  async getReports(
    @Query('status') status = 'PENDING',
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(100, Math.max(1, Number(limit)));
    const offset = (pageNum - 1) * limitNum;

    const normalizedStatus = (status || 'PENDING').toUpperCase();
    const allowedStatuses = ['PENDING', 'DISMISSED', 'ACTIONED'];
    const useStatusFilter = allowedStatuses.includes(normalizedStatus);
    const listParams: any[] = [limitNum, offset];
    const countParams: any[] = [];
    let whereListStatus = '';
    let whereCountStatus = '';
    if (useStatusFilter) {
      listParams.push(normalizedStatus);
      whereListStatus = `AND r.status = $${listParams.length}`;
      countParams.push(normalizedStatus);
      whereCountStatus = `AND r.status = $${countParams.length}`;
    } else if (normalizedStatus !== 'ALL') {
      listParams.push('PENDING');
      whereListStatus = `AND r.status = $${listParams.length}`;
      countParams.push('PENDING');
      whereCountStatus = `AND r.status = $${countParams.length}`;
    }

    const [data, countRow] = await Promise.all([
      this.prisma.query(`
        SELECT
          r.id, r."postId", r."commentId", r."reporterId",
          r.reason, r.details, r.status, r."createdAt", r."updatedAt",
          p.title AS "postTitle",
          c.body AS "commentBody",
          u.name AS "reporterName", u.email AS "reporterEmail"
        FROM community_report r
        LEFT JOIN community_post p ON p.id = r."postId"
        LEFT JOIN community_comment c ON c.id = r."commentId"
        JOIN "user" u ON u.id = r."reporterId"
        WHERE 1=1 ${whereListStatus}
        ORDER BY r."createdAt" DESC
        LIMIT $1 OFFSET $2
      `, listParams),
      this.prisma.queryOne<{ count: string }>(`
        SELECT COUNT(*) AS count
        FROM community_report r
        WHERE 1=1 ${whereCountStatus}
      `, countParams),
    ]);

    const total = parseInt(countRow?.count ?? '0', 10);
    return {
      data,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    };
  }

  @Patch('reports/:reportId')
  @ApiOperation({ summary: '[EDITOR/ADMIN] Update community report status' })
  async updateReportStatus(
    @Param('reportId') reportId: string,
    @Body() dto: UpdateReportStatusDto,
    @Request() req: any,
  ) {
    const existing = await this.prisma.queryOne<{ id: string }>(
      `SELECT id FROM community_report WHERE id = $1`,
      [reportId],
    );
    if (!existing) throw new NotFoundException('Report not found');

    await this.prisma.execute(
      `UPDATE community_report
       SET status = $1, "reviewedById" = $2, "reviewedAt" = now(), "updatedAt" = now()
       WHERE id = $3`,
      [dto.status, req.user.id, reportId],
    );

    await this.notificationsService.recordEditorialAuditLog({
      userId: req.user.id,
      type: 'COMMUNITY_REPORT_ACTIONED',
      category: 'MODERATION',
      message: `Community moderation report marked as "${dto.status}"`,
      entityId: reportId,
      entityType: 'COMMUNITY_REPORT',
    });

    return { reportId, status: dto.status };
  }

  // ─── Lock / Unlock Thread ─────────────────────────────────────────────────
  @Patch('posts/:postId/lock')
  @ApiOperation({ summary: '[EDITOR/ADMIN] Toggle thread lock — prevents new comments' })
  async lockPost(@Param('postId') postId: string, @Request() req: any) {
    const post = await this.prisma.queryOne<{ id: string; title: string; isLocked: boolean }>(
      `SELECT id, title, "isLocked" FROM community_post WHERE id = $1`,
      [postId],
    );
    if (!post) throw new NotFoundException('Post not found');

    const newLock = !post.isLocked;
    await this.prisma.execute(
      `UPDATE community_post
       SET "isLocked" = $1,
           "lockedAt" = $2,
           "lockedById" = $3,
           "updatedAt" = now()
       WHERE id = $4`,
      [
        newLock,
        newLock ? new Date().toISOString() : null,
        newLock ? req.user.id : null,
        postId,
      ],
    );

    await this.notificationsService.recordEditorialAuditLog({
      userId: req.user.id,
      type: 'COMMUNITY_POST_LOCKED',
      category: 'MODERATION',
      message: `${newLock ? 'Locked' : 'Unlocked'} community post thread: "${post.title || postId}"`,
      entityId: postId,
      entityType: 'COMMUNITY_POST',
    });

    return { postId, isLocked: newLock, lockedBy: newLock ? req.user.id : null };
  }

  // ─── Pin / Unpin Post ─────────────────────────────────────────────────────
  @Patch('posts/:postId/pin')
  @ApiOperation({ summary: '[EDITOR/ADMIN] Toggle post pin — pinned posts appear at feed top' })
  async pinPost(@Param('postId') postId: string, @Request() req: any) {
    const post = await this.prisma.queryOne<{ id: string; title: string; isPinned: boolean }>(
      `SELECT id, title, "isPinned" FROM community_post WHERE id = $1`,
      [postId],
    );
    if (!post) throw new NotFoundException('Post not found');

    const newPin = !post.isPinned;
    await this.prisma.execute(
      `UPDATE community_post SET "isPinned" = $1, "updatedAt" = now() WHERE id = $2`,
      [newPin, postId],
    );

    await this.notificationsService.recordEditorialAuditLog({
      userId: req?.user?.id,
      type: 'COMMUNITY_POST_PINNED',
      category: 'EDITORIAL',
      message: `${newPin ? 'Pinned' : 'Unpinned'} community post: "${post.title || postId}"`,
      entityId: postId,
      entityType: 'COMMUNITY_POST',
    });

    return { postId, isPinned: newPin };
  }

  // ─── Remove Post ──────────────────────────────────────────────────────────
  @Patch('posts/:postId/remove')
  @ApiOperation({ summary: "[EDITOR/ADMIN] Remove a post (sets status to 'REMOVED', preserves data)" })
  async removePost(@Param('postId') postId: string, @Request() req: any) {
    const post = await this.prisma.queryOne<{ id: string; title: string }>(
      `SELECT id, title FROM community_post WHERE id = $1`,
      [postId],
    );
    if (!post) throw new NotFoundException('Post not found');

    await this.prisma.execute(
      `UPDATE community_post
       SET status = 'REMOVED'::"PostStatus", "updatedAt" = now()
       WHERE id = $1`,
      [postId],
    );

    await this.notificationsService.recordEditorialAuditLog({
      userId: req?.user?.id,
      type: 'COMMUNITY_POST_REMOVED',
      category: 'MODERATION',
      message: `Removed community post: "${post.title || postId}" from feed`,
      entityId: postId,
      entityType: 'COMMUNITY_POST',
    });

    return { success: true, postId, status: 'REMOVED' };
  }

  // ─── Remove Comment (Soft Delete) ────────────────────────────────────────
  @Patch('comments/:commentId/remove')
  @ApiOperation({ summary: "[EDITOR/ADMIN] Soft-remove a comment — body redacted, replies preserved" })
  async removeComment(
    @Param('commentId') commentId: string,
    @Request() req: any,
  ) {
    const comment = await this.prisma.queryOne<{ id: string }>(
      `SELECT id FROM community_comment WHERE id = $1`,
      [commentId],
    );
    if (!comment) throw new NotFoundException('Comment not found');

    await this.prisma.execute(
      `UPDATE community_comment
       SET "isRemoved" = true,
           "removedById" = $1,
           "removedAt" = now(),
           "updatedAt" = now()
       WHERE id = $2`,
      [req.user.id, commentId],
    );

    await this.notificationsService.recordEditorialAuditLog({
      userId: req.user.id,
      type: 'COMMUNITY_COMMENT_REMOVED',
      category: 'MODERATION',
      message: `Soft-removed community comment due to moderation policy`,
      entityId: commentId,
      entityType: 'COMMUNITY_COMMENT',
    });

    return { success: true, commentId, isRemoved: true };
  }
}
