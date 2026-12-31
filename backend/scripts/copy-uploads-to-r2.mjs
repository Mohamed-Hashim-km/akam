// Copies the files in uploads/ to Cloudflare R2. Safe to run more than once.
//
//   node --env-file=.env scripts/copy-uploads-to-r2.mjs check   (default, changes nothing)
//   node --env-file=.env scripts/copy-uploads-to-r2.mjs copy
//
// Nothing is deleted. Student ID cards that were saved in the public inline-images folder are
// moved to the private student-ids folder on this server, and their applications are updated.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import pg from 'pg';

const PUBLIC_FOLDERS = ['avatars', 'covers', 'inline-images', 'books', 'reviews'];
const PRIVATE_FOLDERS = ['pdfs', 'student-ids'];
const CONTENT_TYPES = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
  '.gif': 'image/gif', '.avif': 'image/avif', '.heic': 'image/heic', '.heif': 'image/heif',
  '.bmp': 'image/bmp', '.tiff': 'image/tiff', '.pdf': 'application/pdf',
};

const mode = process.argv[2] ?? 'check';
if (!['check', 'copy'].includes(mode)) throw new Error('Use "check" or "copy"');
const copying = mode === 'copy';

const env = (name) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

const uploads = path.resolve('uploads');
const s3 = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT || `https://${env('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`,
  forcePathStyle: true,
  credentials: { accessKeyId: env('R2_ACCESS_KEY_ID'), secretAccessKey: env('R2_SECRET_ACCESS_KEY') },
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
});
const buckets = { public: env('R2_PUBLIC_BUCKET'), private: env('R2_PRIVATE_BUCKET') };
const db = new pg.Client({ connectionString: env('DATABASE_URL') });

const isPrivate = (key) => PRIVATE_FOLDERS.includes(key.split('/')[0]);
const bucketFor = (key) => (isPrivate(key) ? buckets.private : buckets.public);
const problems = [];

async function sizeInR2(key) {
  try {
    return (await s3.send(new HeadObjectCommand({ Bucket: bucketFor(key), Key: key }))).ContentLength;
  } catch (err) {
    if (err?.$metadata?.httpStatusCode === 404) return null;
    throw err;
  }
}

/** Uploads one file and confirms its size. Returns false if it was already there. */
async function copyFile(key, file) {
  const body = await fs.promises.readFile(file);
  if ((await sizeInR2(key)) === body.length) return false;
  if (!copying) return true;
  await s3.send(
    new PutObjectCommand({
      Bucket: bucketFor(key),
      Key: key,
      Body: body,
      ContentType: CONTENT_TYPES[path.extname(key).toLowerCase()],
      CacheControl: isPrivate(key) ? 'private, no-store' : 'public, max-age=2592000',
    }),
  );
  if ((await sizeInR2(key)) !== body.length) throw new Error('size does not match after upload');
  return true;
}

/** An application's link is typed in by the applicant, so never hide a file that something else uses. */
async function isUsedElsewhere(fileName) {
  const { rows } = await db.query(`
    SELECT c.table_name, c.column_name
    FROM information_schema.columns c
    JOIN information_schema.tables t USING (table_schema, table_name)
    WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
      AND c.data_type IN ('text', 'character varying', 'json', 'jsonb', 'ARRAY')`);
  for (const { table_name, column_name } of rows) {
    const table = pg.escapeIdentifier(table_name);
    const column = pg.escapeIdentifier(column_name);
    const skip = table_name === 'site_setting' ? `AND key <> 'student_applications'` : '';
    const found = await db.query(
      `SELECT 1 FROM ${table} WHERE position($1 in ${column}::text) > 0 ${skip} LIMIT 1`,
      [fileName],
    );
    if (found.rowCount) return true;
  }
  return false;
}

async function protectStudentIds() {
  const pattern = /\/uploads\/inline-images\/([\w.-]+)$/;
  const read = async (lock = '') =>
    (await db.query(`SELECT value FROM site_setting WHERE key = 'student_applications' ${lock}`)).rows[0]?.value ?? [];

  const applications = await read();
  const fileNames = new Set(applications.map((a) => a.idCardUrl?.match(pattern)?.[1]).filter(Boolean));
  let done = 0;
  const heldBack = new Set();

  for (const fileName of fileNames) {
    const oldFile = path.join(uploads, 'inline-images', fileName);
    if (!fs.existsSync(oldFile)) {
      problems.push(`student ID card ${fileName} is not on this server`);
      continue;
    }
    if (await isUsedElsewhere(fileName)) {
      problems.push(`student ID card ${fileName} is also used by other content, so it was left alone`);
      continue;
    }
    heldBack.add(`inline-images/${fileName}`);
    if (!copying) {
      done++;
      continue;
    }

    const newKey = `student-ids/${randomUUID()}${path.extname(fileName).toLowerCase()}`;
    const newFile = path.join(uploads, newKey);
    await copyFile(newKey, oldFile);
    await fs.promises.mkdir(path.dirname(newFile), { recursive: true });

    await db.query('BEGIN');
    try {
      const latest = await read('FOR UPDATE');
      for (const application of latest) {
        if (application.idCardUrl?.match(pattern)?.[1] === fileName) {
          application.idCardUrl = application.idCardUrl.replace(`inline-images/${fileName}`, newKey);
        }
      }
      await db.query(
        `UPDATE site_setting SET value = $1::jsonb, "updatedAt" = now() WHERE key = 'student_applications'`,
        [JSON.stringify(latest)],
      );
      await fs.promises.rename(oldFile, newFile);
      await db.query('COMMIT');
    } catch (err) {
      await db.query('ROLLBACK');
      if (!fs.existsSync(oldFile) && fs.existsSync(newFile)) await fs.promises.rename(newFile, oldFile);
      throw err;
    }
    done++;
  }
  console.log(`Student ID cards ${copying ? 'made private' : 'to make private'}: ${done}`);
  return heldBack;
}

async function copyUploads(heldBack) {
  const files = [];
  for (const entry of await fs.promises.readdir(uploads, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || entry.name.startsWith('.')) continue;
    const key = path.relative(uploads, path.join(entry.parentPath, entry.name)).split(path.sep).join('/');
    if (heldBack.has(key)) continue;
    const known = [...PUBLIC_FOLDERS, ...PRIVATE_FOLDERS].includes(key.split('/')[0]);
    if (known && CONTENT_TYPES[path.extname(key).toLowerCase()]) files.push(key);
    else problems.push(`${key} is not a known upload type, so it was not copied`);
  }

  const counts = {};
  const total = files.length;
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let key = files.pop(); key; key = files.pop()) {
        const count = (counts[key.split('/')[0]] ??= { copied: 0, alreadyThere: 0 });
        try {
          if (await copyFile(key, path.join(uploads, key))) count.copied++;
          else count.alreadyThere++;
        } catch (err) {
          problems.push(`${key} failed: ${err.message}`);
          process.exitCode = 1;
        }
      }
    }),
  );
  console.log(`Files found: ${total}. ${copying ? 'Copied' : 'To copy'} and already in R2, by folder:`);
  console.table(counts);
}

await db.connect();
try {
  console.log(copying ? 'Copying uploads to R2' : 'Check only, nothing will be changed');
  await copyUploads(await protectStudentIds());
} finally {
  await db.end();
}
for (const problem of problems) console.log(`Note: ${problem}`);
