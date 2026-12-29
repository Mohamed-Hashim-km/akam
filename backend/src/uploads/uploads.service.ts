import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

type StorageBucket = 'avatars' | 'covers' | 'inline-images' | 'pdfs' | 'books' | 'reviews';

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);
  private readonly uploadDir: string;

  constructor(private configService: ConfigService) {
    this.uploadDir = path.resolve(process.cwd(), 'uploads');
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  deleteFileByUrl(fileUrl: string | null | undefined): void {
    if (!fileUrl || typeof fileUrl !== 'string') return;

    try {
      const uploadIdx = fileUrl.indexOf('/uploads/');
      if (uploadIdx === -1) return;

      const relativePath = fileUrl.substring(uploadIdx + '/uploads/'.length);
      if (!relativePath) return;

      const fullPath = path.resolve(this.uploadDir, relativePath);

      // Security check: prevent path traversal (including sibling directory prefix bypass)
      if (!fullPath.startsWith(this.uploadDir + path.sep)) {
        this.logger.warn(`Path traversal attempt blocked for ${fileUrl}`);
        return;
      }

      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        this.logger.log(`🗑️ Deleted local upload file from disk: ${fullPath}`);
      }
    } catch (err) {
      this.logger.error(`Failed to delete upload file for URL: ${fileUrl}`, err);
    }
  }

  deleteFilesFromContent(content: string | null | undefined): void {
    if (!content || typeof content !== 'string') return;

    try {
      const regex = /\/uploads\/[^\s\)"']+/g;
      const matches = content.match(regex);
      if (matches && matches.length > 0) {
        const uniqueUrls = Array.from(new Set(matches));
        for (const url of uniqueUrls) {
          this.deleteFileByUrl(url);
        }
      }
    } catch (err) {
      this.logger.error('Failed to clean up inline files from content', err);
    }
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
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      throw new BadRequestException('PDF too large. Maximum size is 50MB.');
    }
  }

  async uploadPdf(
    file: Express.Multer.File,
    prefix: string,
  ): Promise<string> {
    this.validatePdfFile(file);

    const ext = '.pdf';
    const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${cleanPrefix}_${Date.now()}${ext}`;

    const targetFolder = path.join(this.uploadDir, 'pdfs');
    if (!fs.existsSync(targetFolder)) {
      fs.mkdirSync(targetFolder, { recursive: true });
    }

    const filePath = path.join(targetFolder, fileName);

    try {
      await fs.promises.writeFile(filePath, file.buffer);
      this.logger.log(`PDF saved locally to ${filePath}`);

      const backendUrl = this.configService.get<string>('BACKEND_URL') ?? 'http://localhost:3000';
      return `${backendUrl}/uploads/pdfs/${fileName}`;
    } catch (error) {
      this.logger.error('Failed to save PDF locally:', error);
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
    const fileName = `${cleanPrefix}_${Date.now()}${ext}`;

    const targetFolder = path.join(this.uploadDir, bucket);
    if (!fs.existsSync(targetFolder)) {
      fs.mkdirSync(targetFolder, { recursive: true });
    }

    const filePath = path.join(targetFolder, fileName);

    try {
      await fs.promises.writeFile(filePath, file.buffer);
      this.logger.log(`File saved locally to ${filePath}`);

      const backendUrl = this.configService.get<string>('BACKEND_URL') ?? 'http://localhost:3000';
      return `${backendUrl}/uploads/${bucket}/${fileName}`;
    } catch (error) {
      this.logger.error('Failed to save file locally:', error);
      throw new BadRequestException('File upload failed');
    }
  }
}
