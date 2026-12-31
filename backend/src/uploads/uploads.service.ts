import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import type { Request, Response } from 'express';
import { R2StorageService } from './r2-storage.service.js';
import { isPrivateUpload, normalizeUploadPath, ON_SERVER_MARKER } from './upload-paths.js';

type StorageBucket = 'avatars' | 'covers' | 'inline-images' | 'books' | 'reviews';

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);
  private readonly uploadDir: string;

  constructor(
    private configService: ConfigService,
    private readonly storage: R2StorageService,
  ) {
    this.uploadDir = path.resolve(process.cwd(), 'uploads');
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  /** The storage key ("covers/a.jpg") behind one of our file links, or null for any other link. */
  private keyFromUrl(fileUrl: string): string | null {
    const withoutQuery = fileUrl.split(/[?#]/)[0];
    const publicPrefix = this.storage.enabled ? `${this.storage.publicBaseUrl}/` : null;
    let rest: string;
    if (publicPrefix && withoutQuery.startsWith(publicPrefix)) {
      rest = withoutQuery.slice(publicPrefix.length);
    } else {
      const index = withoutQuery.indexOf('/uploads/');
      if (index === -1) return null;
      rest = withoutQuery.slice(index + '/uploads/'.length);
    }
    const key = normalizeUploadPath(rest);
    return key && key.includes('/') && !key.endsWith('/') ? key : null;
  }

  private localPathFor(key: string): string | null {
    const fullPath = path.resolve(this.uploadDir, key);
    return fullPath.startsWith(this.uploadDir + path.sep) ? fullPath : null;
  }

  /**
   * Saves to R2 when it is configured, otherwise to disk. Returns the link to store.
   * If R2 fails, the file is kept on disk so the upload still works. The copy job picks it up later.
   */
  private async save(key: string, file: Express.Multer.File): Promise<string> {
    let inR2 = false;
    if (this.storage.enabled) {
      try {
        await this.storage.put(key, file.buffer, file.mimetype);
        inR2 = true;
      } catch (err) {
        this.logger.error(`R2 upload failed, so ${key} was saved on this server instead`, err);
      }
    }
    if (inR2 && !isPrivateUpload(key)) return this.storage.publicUrl(key);
    if (!inR2) {
      const fullPath = this.localPathFor(key)!;
      await fs.promises.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.promises.writeFile(fullPath, file.buffer);
    }
    // Private files keep an /uploads link, which is refused when opened directly
    const backendUrl = this.configService.get<string>('BACKEND_URL') ?? 'http://localhost:3000';
    const marker = this.storage.enabled && !isPrivateUpload(key) ? ON_SERVER_MARKER : '';
    return `${backendUrl}/uploads/${key}${marker}`;
  }

  /**
   * Deletes a file behind a link. Links can come from user content, so private files
   * are only deleted when the caller says that is intended.
   */
  deleteFileByUrl(fileUrl: string | null | undefined, options: { allowPrivate?: boolean } = {}): void {
    if (!fileUrl || typeof fileUrl !== 'string') return;

    const key = this.keyFromUrl(fileUrl);
    if (!key) return;
    if (isPrivateUpload(key) && !options.allowPrivate) {
      this.logger.warn(`Refused to delete private file ${key} from a public link`);
      return;
    }

    try {
      const fullPath = this.localPathFor(key);
      if (fullPath && fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        this.logger.log(`Deleted upload from disk: ${key}`);
      }
    } catch (err) {
      this.logger.error(`Failed to delete upload from disk: ${key}`, err);
    }

    if (this.storage.enabled) {
      this.storage
        .delete(key)
        .catch((err) => this.logger.error(`Failed to delete upload from R2: ${key}`, err));
    }
  }

  /**
   * Deletes the old file after a link was changed. Does nothing if both links lead to the same file,
   * because one file can be linked both on this server and in the public bucket.
   */
  deleteReplacedFile(
    oldUrl: string | null | undefined,
    newUrl: string | null | undefined,
    options: { allowPrivate?: boolean } = {},
  ): void {
    if (!oldUrl || oldUrl === newUrl) return;
    if (newUrl && this.isSameFile(oldUrl, newUrl)) return;
    this.deleteFileByUrl(oldUrl, options);
  }

  private isSameFile(a: string, b: string): boolean {
    const key = this.keyFromUrl(a);
    return key !== null && key === this.keyFromUrl(b);
  }

  /** Whether the text links to this file, with either its old or its new address. */
  contentUsesFile(content: string | null | undefined, fileUrl: string): boolean {
    if (!content) return false;
    const key = this.keyFromUrl(fileUrl);
    return content.includes(fileUrl) || (key !== null && content.includes(`/${key}`));
  }

  deleteFilesFromContent(content: string | null | undefined): void {
    if (!content || typeof content !== 'string') return;

    const links = content.match(/https?:\/\/[^\s)"'<>]+|\/uploads\/[^\s)"'<>]+/g) ?? [];
    for (const link of new Set(links)) {
      this.deleteFileByUrl(link);
    }
  }

  /**
   * Streams a private file to the response, from R2 and otherwise from the copy on this server.
   * The caller must have checked access. Returns false, with nothing sent, if the file is not ours.
   */
  async streamPrivateFile(fileUrl: string, req: Request, res: Response): Promise<boolean> {
    const key = this.keyFromUrl(fileUrl);
    if (!key || !isPrivateUpload(key)) return false;

    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const fullPath = this.localPathFor(key);
    const onDisk = !!fullPath && fs.existsSync(fullPath);

    if (this.storage.enabled) {
      try {
        if (await this.streamFromStorage(key, req, res)) return true;
      } catch (err) {
        // Nothing has been sent yet, so the copy on this server can still be used
        if (!onDisk) throw err;
        this.logger.error(`Could not read ${key} from R2, so the copy on this server was used`, err);
      }
    }
    if (!onDisk) return false;

    await new Promise<void>((resolve, reject) => {
      // sendFile handles ranges and content type
      res.sendFile(key, { root: this.uploadDir, cacheControl: false }, (err: any) => {
        if (!err || res.headersSent) return resolve();
        if (err.status !== 416) return reject(err);
        res.status(416).end();
        resolve();
      });
    });
    return true;
  }

  /** Returns false, with nothing sent, if R2 does not have the file. */
  private async streamFromStorage(key: string, req: Request, res: Response): Promise<boolean> {
    const range = /^bytes=(\d+-\d*|-\d+)$/.test(req.headers.range ?? '') ? req.headers.range : undefined;
    let file;
    try {
      file = await this.storage.get(key, range);
    } catch (err: any) {
      if (err?.$metadata?.httpStatusCode === 416) {
        res.status(416).end();
        return true;
      }
      throw err;
    }
    if (!file) return false;

    res.status(file.contentRange ? 206 : 200);
    res.setHeader('Accept-Ranges', 'bytes');
    if (file.contentType) res.setHeader('Content-Type', file.contentType);
    if (file.contentLength !== undefined) res.setHeader('Content-Length', file.contentLength);
    if (file.contentRange) res.setHeader('Content-Range', file.contentRange);
    file.body.on('error', (err) => {
      this.logger.error(`Lost connection to R2 while sending ${key}`, err);
      res.destroy(err);
    });
    res.on('close', () => file.body.destroy());
    file.body.pipe(res);
    return true;
  }

  private static readonly MIME_TO_EXT: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/avif': '.avif',
    'image/heic': '.heic',
    'image/heif': '.heif',
    'image/bmp': '.bmp',
    'image/tiff': '.tiff',
  };

  private validateFile(file: Express.Multer.File): void {
    if (!file) throw new BadRequestException('No file provided');
    if (!UploadsService.MIME_TO_EXT[file.mimetype]) {
      throw new BadRequestException(
        'File type not allowed. Use JPEG, PNG, WebP, GIF, AVIF, HEIC, BMP, or TIFF.',
      );
    }
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new BadRequestException('File too large. Maximum size is 10MB.');
    }
  }

  private validatePdfFile(file: Express.Multer.File): void {
    if (!file) throw new BadRequestException('No file provided');
    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Only PDF files are allowed.');
    }
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
      throw new BadRequestException('PDF too large. Maximum size is 100MB.');
    }
  }

  async uploadPdf(
    file: Express.Multer.File,
    prefix: string,
  ): Promise<string> {
    this.validatePdfFile(file);

    const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '_');
    try {
      return await this.save(`pdfs/${cleanPrefix}_${Date.now()}.pdf`, file);
    } catch (error) {
      this.logger.error('Failed to save PDF:', error);
      throw new BadRequestException('PDF upload failed');
    }
  }

  async uploadFile(
    file: Express.Multer.File,
    bucket: StorageBucket,
    prefix: string,
  ): Promise<string> {
    this.validateFile(file);

    const ext = UploadsService.MIME_TO_EXT[file.mimetype] || '.jpg';
    const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '_');
    try {
      return await this.save(`${bucket}/${cleanPrefix}_${Date.now()}${ext}`, file);
    } catch (error) {
      this.logger.error('Failed to save file:', error);
      throw new BadRequestException('File upload failed');
    }
  }

  /** Student ID cards are private and get an unguessable name. */
  async uploadStudentId(file: Express.Multer.File): Promise<string> {
    this.validateFile(file);

    try {
      return await this.save(`student-ids/${randomUUID()}${UploadsService.MIME_TO_EXT[file.mimetype]}`, file);
    } catch (error) {
      this.logger.error('Failed to save student ID card:', error);
      throw new BadRequestException('File upload failed');
    }
  }
}
