import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import pg from 'pg';
import type { QueryResultRow } from 'pg';
import { numberedSlug, storySlug } from '../../stories/story-slug.js';

const { Pool } = pg;

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  readonly pool: pg.Pool;

  constructor(private configService: ConfigService) {
    this.pool = new Pool({
      connectionString: this.configService.get<string>('DATABASE_URL'),
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    this.pool.on('error', (err) => {
      this.logger.error('Unexpected pool error', err);
    });
  }

  async onModuleInit() {
    try {
      const client = await this.pool.connect();
      await client.query('SELECT 1');
      await client.query('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "phone" TEXT;');
      await client.query('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "privacyPolicyAccepted" BOOLEAN NOT NULL DEFAULT false;');
      await client.query('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "isFeatured" BOOLEAN NOT NULL DEFAULT false;');
      await client.query('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "sortOrder" INT NOT NULL DEFAULT 0;');
      await client.query('ALTER TABLE "event" ADD COLUMN IF NOT EXISTS "images" TEXT[] DEFAULT ARRAY[]::TEXT[];');
      await client.query('ALTER TABLE "event" ADD COLUMN IF NOT EXISTS "videoUrl" TEXT;');
      await client.query('ALTER TABLE "event" ADD COLUMN IF NOT EXISTS "isPaid" BOOLEAN NOT NULL DEFAULT false;');
      await client.query('ALTER TABLE "event" ADD COLUMN IF NOT EXISTS "price" NUMERIC NOT NULL DEFAULT 0;');
      await client.query('ALTER TABLE story ADD COLUMN IF NOT EXISTS description TEXT;');
      await client.query('ALTER TABLE story ADD COLUMN IF NOT EXISTS category TEXT DEFAULT \'Fiction\';');
      await client.query('ALTER TABLE story ALTER COLUMN category DROP NOT NULL;');
      await client.query('ALTER TABLE story ADD COLUMN IF NOT EXISTS "isFeatured" BOOLEAN DEFAULT false;');
      await client.query('ALTER TABLE story ADD COLUMN IF NOT EXISTS "commentsEnabled" BOOLEAN NOT NULL DEFAULT true;');
      await client.query('ALTER TABLE story ADD COLUMN IF NOT EXISTS "legacySlug" TEXT;');
      await client.query('CREATE UNIQUE INDEX IF NOT EXISTS story_legacy_slug_key ON story("legacySlug");');
      await this.backfillBrokenStorySlugs(client);
      await client.query(`ALTER TYPE "EventType" ADD VALUE IF NOT EXISTS 'EXHIBITION';`);
      await client.query(`ALTER TYPE "EventType" ADD VALUE IF NOT EXISTS 'FILM_SCREENING';`);
      await client.query(`ALTER TYPE "EventType" ADD VALUE IF NOT EXISTS 'OTHER';`);
      await client.query(`ALTER TYPE "StoryStatus" ADD VALUE IF NOT EXISTS 'APPROVED_EMAGAZINE';`);
      await client.query(`ALTER TYPE "StoryStatus" ADD VALUE IF NOT EXISTS 'PUBLISHED_EMAGAZINE';`);
      await client.query(`ALTER TYPE "StoryStatus" ADD VALUE IF NOT EXISTS 'UNPUBLISHED';`);
      await client.query(`ALTER TYPE "StoryStatus" ADD VALUE IF NOT EXISTS 'DISPUTED';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'STORY_APPROVED_EMAGAZINE';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'STORY_PUBLISHED_EMAGAZINE';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'CONTENT_REPORTED';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'REPORT_RESOLVED';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'REPORT_DISMISSED';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'CONTENT_REMOVED';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'STUDENT_APPLICATION_SUBMITTED';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'STUDENT_APPLICATION_APPROVED';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'STUDENT_APPLICATION_REJECTED';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'SUBSCRIPTION_GRANTED';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'SUBSCRIPTION_CANCELLED';`);
      await client.query(`ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'CONTENT_DISPUTED';`);
      await client.query(`ALTER TABLE story_report ADD COLUMN IF NOT EXISTS "authorResponse" TEXT;`);
      await client.query(`ALTER TABLE story_report ADD COLUMN IF NOT EXISTS "authorRespondedAt" TIMESTAMP WITH TIME ZONE;`);
      await client.query(`ALTER TABLE story_report ADD COLUMN IF NOT EXISTS "disputeExpiresAt" TIMESTAMP WITH TIME ZONE;`);
      await client.query(`ALTER TABLE story_report ADD COLUMN IF NOT EXISTS "disputedAt" TIMESTAMP WITH TIME ZONE;`);
      await client.query(`ALTER TABLE story_report ADD COLUMN IF NOT EXISTS "editorialNote" TEXT;`);
      await client.query(`ALTER TABLE otp_code ADD COLUMN IF NOT EXISTS attempts INT NOT NULL DEFAULT 0;`);
      await client.query(`CREATE TABLE IF NOT EXISTS site_setting (key TEXT PRIMARY KEY, value JSONB, "updatedAt" TIMESTAMP DEFAULT now());`);
      // Subscription table
      await client.query(`
        CREATE TABLE IF NOT EXISTS subscription (
          id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
          "userId"    TEXT NOT NULL UNIQUE REFERENCES "user"(id) ON DELETE CASCADE,
          "planType"  TEXT NOT NULL DEFAULT 'SIX_MONTH',
          status      TEXT NOT NULL DEFAULT 'ACTIVE',
          "startDate" TIMESTAMP NOT NULL DEFAULT now(),
          "endDate"   TIMESTAMP NOT NULL,
          "isStudent" BOOLEAN NOT NULL DEFAULT false,
          "txnId"     TEXT,
          "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
          "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
        );
      `);
      await client.query(`CREATE INDEX IF NOT EXISTS idx_subscription_user ON subscription("userId");`);
      await client.query(`CREATE INDEX IF NOT EXISTS idx_subscription_status ON subscription(status);`);
      // One row per subscription checkout: ties a PayU txn to its user, price and single use
      await client.query(`
        CREATE TABLE IF NOT EXISTS payment_order (
          "txnId"       TEXT PRIMARY KEY,
          "userId"      TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
          amount        NUMERIC NOT NULL,
          status        TEXT NOT NULL DEFAULT 'PENDING',
          "createdAt"   TIMESTAMP NOT NULL DEFAULT now(),
          "completedAt" TIMESTAMP
        );
      `);
      // Story free-read tracking table (per logged-in user per story)
      await client.query(`
        CREATE TABLE IF NOT EXISTS story_free_read (
          id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
          "userId"     TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
          "storyId"    TEXT NOT NULL,
          "readSecs"   INTEGER NOT NULL DEFAULT 0,
          "paywallHit" BOOLEAN NOT NULL DEFAULT false,
          "updatedAt"  TIMESTAMP NOT NULL DEFAULT now(),
          UNIQUE("userId", "storyId")
        );
      `);
      await client.query(`CREATE INDEX IF NOT EXISTS idx_free_read_user_story ON story_free_read("userId", "storyId");`);

      // Audit Log table for all editorial and administrative actions
      await client.query(`
        CREATE TABLE IF NOT EXISTS audit_log (
          id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
          "userId"        TEXT REFERENCES "user"(id) ON DELETE SET NULL,
          "targetUserId"  TEXT REFERENCES "user"(id) ON DELETE SET NULL,
          type            TEXT NOT NULL,
          category        TEXT NOT NULL DEFAULT 'EDITORIAL',
          message         TEXT NOT NULL,
          read            BOOLEAN NOT NULL DEFAULT false,
          "relatedStoryId" TEXT REFERENCES story(id) ON DELETE SET NULL,
          "entityId"      TEXT,
          "entityType"    TEXT,
          details         JSONB,
          "createdAt"     TIMESTAMP NOT NULL DEFAULT now()
        );
      `);
      await client.query(`CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log("createdAt" DESC);`);
      await client.query(`CREATE INDEX IF NOT EXISTS idx_audit_log_type ON audit_log(type);`);
      await client.query(`CREATE INDEX IF NOT EXISTS idx_audit_log_category ON audit_log(category);`);
      await client.query(`CREATE INDEX IF NOT EXISTS idx_audit_log_user ON audit_log("userId");`);
      await client.query(`CREATE INDEX IF NOT EXISTS idx_audit_log_target_user ON audit_log("targetUserId");`);

      // Safe idempotent sync from notification into audit_log so no historical activity is lost
      await client.query(`
        INSERT INTO audit_log (id, "userId", "targetUserId", type, category, message, read, "relatedStoryId", "createdAt")
        SELECT 
          n.id,
          n."userId",
          n."userId",
          n.type::text,
          CASE
            WHEN n.type::text IN ('STORY_SUBMITTED', 'STORY_APPROVED', 'STORY_REJECTED', 'STORY_APPROVED_EMAGAZINE', 'STORY_PUBLISHED_EMAGAZINE') THEN 'SUBMISSIONS'
            WHEN n.type::text IN ('CONTENT_REPORTED', 'REPORT_RESOLVED', 'REPORT_DISMISSED', 'CONTENT_REMOVED', 'CONTENT_DISPUTED') THEN 'MODERATION'
            WHEN n.type::text IN ('STUDENT_APPLICATION_SUBMITTED', 'STUDENT_APPLICATION_APPROVED', 'STUDENT_APPLICATION_REJECTED') THEN 'STUDENT_PASS'
            WHEN n.type::text IN ('SUBSCRIPTION_GRANTED', 'SUBSCRIPTION_CANCELLED') THEN 'SUBSCRIPTIONS'
            ELSE 'EDITORIAL'
          END,
          n.message,
          n.read,
          n."relatedStoryId",
          n."createdAt"
        FROM notification n
        WHERE NOT (
          n.type::text = 'STORY_SUBMITTED'
          AND EXISTS (
            SELECT 1 FROM audit_log a
            WHERE a.type = 'STORY_SUBMITTED'
              AND a."relatedStoryId" = n."relatedStoryId"
              AND a."createdAt" BETWEEN n."createdAt" - interval '1 minute' AND n."createdAt" + interval '1 minute'
          )
        )
        ON CONFLICT (id) DO NOTHING;
      `);

      await client.query(`UPDATE notification SET message = REPLACE(message, 'AKAM E-Magazine', 'AKAM Magazine') WHERE message LIKE '%AKAM E-Magazine%';`);
      await client.query(`UPDATE audit_log SET message = REPLACE(message, 'AKAM E-Magazine', 'AKAM Magazine') WHERE message LIKE '%AKAM E-Magazine%';`);
      client.release();
      this.logger.log('✅ Database connection established and schema verified');
    } catch (error) {
      this.logger.error('❌ Failed to connect to database', error);
    }
  }

  // One-time idempotent startup migration: renames broken legacy slugs (e.g. /-13, empty)
  // to readable Manglish slugs while preserving old URLs in story."legacySlug".
  private async backfillBrokenStorySlugs(client: pg.PoolClient): Promise<void> {
    try {
      const check = await client.query(
        `SELECT 1 FROM story WHERE slug = '' OR slug ~ '^-\\d*$' OR slug LIKE '-%' LIMIT 1`,
      );
      if (check.rowCount === 0) return;

      await client.query('BEGIN');
      try {
        // Prevent concurrent PM2 instances from racing on boot
        await client.query('SELECT pg_advisory_xact_lock(72910421)');

        const { rows } = await client.query<{ id: string; title: string; slug: string }>(
          `SELECT id, title, slug
           FROM story
           WHERE slug = '' OR slug ~ '^-\\d*$' OR slug LIKE '-%'
           ORDER BY "createdAt" ASC`,
        );
        if (rows.length === 0) {
          await client.query('COMMIT');
          return;
        }

        const usedRes = await client.query<{ s: string }>(
          `SELECT slug AS s FROM story
           UNION
           SELECT "legacySlug" AS s FROM story WHERE "legacySlug" IS NOT NULL`,
        );
        const used = new Set(usedRes.rows.map((r) => r.s));

        for (const row of rows) {
          const base = storySlug(row.title);
          let num = 1;
          let candidate = numberedSlug(base, num);
          while (used.has(candidate)) {
            num++;
            candidate = numberedSlug(base, num);
          }
          used.add(candidate);
          await client.query(
            `UPDATE story
             SET "legacySlug" = COALESCE("legacySlug", slug),
                 slug = $1,
                 "updatedAt" = now()
             WHERE id = $2`,
            [candidate, row.id],
          );
        }

        await client.query('COMMIT');
        this.logger.log(`Auto-migrated ${rows.length} legacy story slug(s) to Manglish URLs (old slugs saved in legacySlug).`);
      } catch (innerErr) {
        await client.query('ROLLBACK');
        throw innerErr;
      }
    } catch (err: any) {
      this.logger.warn(`Skipping automatic legacy slug backfill: ${err.message}`);
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
    this.logger.log('Database pool closed');
  }

  /**
   * Execute a query with parameters. Returns all rows.
   */
  async query<T extends QueryResultRow = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<T[]> {
    const result = await this.pool.query<T>(text, params);
    return result.rows;
  }

  /**
   * Execute a query and return the first row or null.
   */
  async queryOne<T extends QueryResultRow = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<T | null> {
    const result = await this.pool.query<T>(text, params);
    return result.rows[0] ?? null;
  }

  /**
   * Execute a command (INSERT/UPDATE/DELETE) and return affected row count.
   */
  async execute(text: string, params?: unknown[]): Promise<number> {
    const result = await this.pool.query(text, params);
    return result.rowCount ?? 0;
  }
}
