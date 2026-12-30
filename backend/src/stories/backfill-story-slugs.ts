import 'dotenv/config';
import { Pool } from 'pg';
import { numberedSlug, storySlug } from './story-slug.js';

const apply = process.argv.includes('--apply');

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }

  const pool = new Pool({ connectionString });
  const client = await pool.connect();
  try {
    await client.query('ALTER TABLE story ADD COLUMN IF NOT EXISTS "legacySlug" TEXT;');
    await client.query('CREATE UNIQUE INDEX IF NOT EXISTS story_legacy_slug_key ON story("legacySlug");');

    const { rows } = await client.query<{
      id: string;
      title: string;
      slug: string;
      legacySlug: string | null;
    }>(
      `SELECT id, title, slug, "legacySlug"
       FROM story
       WHERE slug = '' OR slug ~ '^-\\d*$' OR slug LIKE '-%'
       ORDER BY "createdAt" ASC`,
    );

    if (rows.length === 0) {
      console.log('No broken slugs (e.g. /-13) found.');
      return;
    }

    const usedRes = await client.query<{ s: string }>(
      `SELECT slug AS s FROM story
       UNION
       SELECT "legacySlug" AS s FROM story WHERE "legacySlug" IS NOT NULL`,
    );
    const used = new Set(usedRes.rows.map((r) => r.s));

    const updates: Array<{ id: string; title: string; oldSlug: string; newSlug: string }> = [];
    for (const row of rows) {
      const base = storySlug(row.title);
      let num = 1;
      let candidate = numberedSlug(base, num);
      while (used.has(candidate)) {
        num++;
        candidate = numberedSlug(base, num);
      }
      used.add(candidate);
      updates.push({ id: row.id, title: row.title, oldSlug: row.slug, newSlug: candidate });
    }

    console.log(`${apply ? 'Applying' : 'Dry run — previewing'} ${updates.length} slug update(s):`);
    for (const u of updates) {
      console.log(`  "${u.title}": ${u.oldSlug || '(empty)'} -> ${u.newSlug}`);
    }

    if (!apply) {
      console.log('\nRe-run with --apply to write these changes (old slugs are preserved in story."legacySlug").');
      return;
    }

    await client.query('BEGIN');
    try {
      for (const u of updates) {
        await client.query(
          `UPDATE story
           SET "legacySlug" = COALESCE("legacySlug", slug),
               slug = $1,
               "updatedAt" = now()
           WHERE id = $2`,
          [u.newSlug, u.id],
        );
      }
      await client.query('COMMIT');
      console.log(`\nUpdated ${updates.length} story slug(s). Old links still resolve via "legacySlug".`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
