import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import type { Readable } from 'stream';
import { isPrivateUpload } from './upload-paths.js';

export interface StoredFile {
  body: Readable;
  contentType?: string;
  contentLength?: number;
  contentRange?: string;
}

const REQUIRED_SETTINGS = [
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_PUBLIC_BUCKET',
  'R2_PRIVATE_BUCKET',
  'R2_PUBLIC_BASE_URL',
];

/**
 * Cloudflare R2 storage. A file's key is its path under /uploads, for example "covers/a.jpg".
 * Private folders go to the private bucket, everything else to the public one.
 * Without the R2 settings (local development) it stays off and files are kept on disk.
 */
@Injectable()
export class R2StorageService {
  private readonly logger = new Logger(R2StorageService.name);
  private readonly client: S3Client | null = null;
  private readonly publicBucket: string = '';
  private readonly privateBucket: string = '';
  readonly publicBaseUrl: string = '';

  constructor(configService: ConfigService) {
    const get = (name: string) => configService.get<string>(name)?.trim() ?? '';
    const missing = REQUIRED_SETTINGS.filter((name) => !get(name));
    if (missing.length > 0) {
      if (missing.length < REQUIRED_SETTINGS.length) {
        this.logger.error(`R2 is off because these settings are missing: ${missing.join(', ')}`);
      }
      return;
    }

    this.publicBucket = get('R2_PUBLIC_BUCKET');
    this.privateBucket = get('R2_PRIVATE_BUCKET');
    this.publicBaseUrl = get('R2_PUBLIC_BASE_URL').replace(/\/+$/, '');
    this.client = new S3Client({
      region: 'auto',
      // R2_ENDPOINT is only for testing against a local S3 server
      endpoint: get('R2_ENDPOINT') || `https://${get('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: {
        accessKeyId: get('R2_ACCESS_KEY_ID'),
        secretAccessKey: get('R2_SECRET_ACCESS_KEY'),
      },
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }

  get enabled(): boolean {
    return this.client !== null;
  }

  private bucketFor(key: string): string {
    return isPrivateUpload(key) ? this.privateBucket : this.publicBucket;
  }

  publicUrl(key: string): string {
    return `${this.publicBaseUrl}/${key.split('/').map(encodeURIComponent).join('/')}`;
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.client!.send(
      new PutObjectCommand({
        Bucket: this.bucketFor(key),
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: isPrivateUpload(key) ? 'private, no-store' : 'public, max-age=2592000',
      }),
    );
  }

  /** Returns null if the file does not exist. */
  async get(key: string, range?: string): Promise<StoredFile | null> {
    try {
      const result = await this.client!.send(
        new GetObjectCommand({ Bucket: this.bucketFor(key), Key: key, Range: range }),
      );
      return {
        body: result.Body as Readable,
        contentType: result.ContentType,
        contentLength: result.ContentLength,
        contentRange: result.ContentRange,
      };
    } catch (err: any) {
      if (err?.name === 'NoSuchKey' || err?.$metadata?.httpStatusCode === 404) return null;
      throw err;
    }
  }

  async delete(key: string): Promise<void> {
    await this.client!.send(new DeleteObjectCommand({ Bucket: this.bucketFor(key), Key: key }));
  }
}
