import * as path from 'path';

/** Upload folders that must never be served directly. They are only streamed by endpoints that check access. */
export const PRIVATE_UPLOAD_FOLDERS = ['pdfs', 'student-ids'];

export const PUBLIC_UPLOAD_FOLDERS = ['avatars', 'covers', 'inline-images', 'books', 'reviews'];

/**
 * Turns the part of a URL after /uploads into a clean relative path, for example "covers/a.jpg".
 * Decodes and normalizes first, so "/%70dfs/a.pdf", "//pdfs/a.pdf" and "/covers/../pdfs/a.pdf"
 * are all recognised as pdfs/a.pdf. Returns null if the path is malformed or leaves the folder.
 */
export function normalizeUploadPath(urlPath: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const relative = path.posix.normalize(decoded.replace(/\\/g, '/').replace(/^\/+/, ''));
  if (relative === '..' || relative.startsWith('../')) return null;
  return relative;
}

export function isPrivateUpload(relativePath: string): boolean {
  return PRIVATE_UPLOAD_FOLDERS.includes(relativePath.split('/')[0].toLowerCase());
}

export function isPublicUpload(relativePath: string): boolean {
  return PUBLIC_UPLOAD_FOLDERS.includes(relativePath.split('/')[0]);
}

/** Express middleware for /uploads: refuses private folders and malformed paths. */
export function blockPrivateUploads(req: { path: string }, res: any, next: () => void) {
  const relative = normalizeUploadPath(req.path);
  if (relative === null) {
    return res.status(400).json({ statusCode: 400, message: 'Invalid file path.' });
  }
  if (isPrivateUpload(relative)) {
    return res.status(403).json({
      statusCode: 403,
      message: 'Direct access to this file is forbidden.',
    });
  }
  next();
}

/** Added to links of images that are only on this server, so they are not pointed at the public bucket. */
export const ON_SERVER_MARKER = '?stored=server';

/**
 * JSON replacer for API responses: old image links that point at this server are sent out with
 * their public bucket address. The database keeps the old link. Private files are never changed.
 */
export function publicImageLinks(
  storage: { enabled: boolean; publicUrl(key: string): string },
  backendUrl: string,
): ((key: string, value: unknown) => unknown) | undefined {
  if (!storage.enabled) return undefined;
  const base = `${backendUrl.replace(/\/+$/, '')}/uploads/`;
  const link = new RegExp(
    `${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}((?:${PUBLIC_UPLOAD_FOLDERS.join('|')})/[\\w.%-]+)(?![\\w.%/?-])`,
    'g',
  );
  return (_key, value) =>
    typeof value === 'string' && value.includes(base)
      ? value.replace(link, (_match, key: string) => storage.publicUrl(decodeKey(key)))
      : value;
}

function decodeKey(key: string): string {
  return normalizeUploadPath(key) ?? key;
}

/**
 * Express middleware for /uploads, placed after the static files: sends old image links
 * to the public bucket once the file is no longer on this server.
 */
export function redirectToPublicStorage(storage: { enabled: boolean; publicUrl(key: string): string }) {
  return (req: { path: string; method: string }, res: any, next: () => void) => {
    const relative = normalizeUploadPath(req.path);
    if (!storage.enabled || !relative || !isPublicUpload(relative) || !['GET', 'HEAD'].includes(req.method)) {
      return next();
    }
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.redirect(302, storage.publicUrl(relative));
  };
}
