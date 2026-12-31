import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, it, expect, vi } from 'vitest';
import { UploadsService } from './uploads.service.js';
import { redirectToPublicStorage } from './upload-paths.js';

const setup = () => {
  const storage = {
    enabled: true,
    publicBaseUrl: 'https://media.example.com',
    publicUrl: (key: string) => `https://media.example.com/${key}`,
    put: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(undefined),
    get: vi.fn().mockResolvedValue(null),
  };
  const config = { get: () => 'https://api.example.com' };
  return { storage, uploads: new UploadsService(config as any, storage as any) };
};
const image = { mimetype: 'image/png', size: 3, buffer: Buffer.from('png') } as any;
const pdf = { mimetype: 'application/pdf', size: 3, buffer: Buffer.from('pdf') } as any;

describe('UploadsService with R2', () => {
  it('returns a public address for images', async () => {
    const { uploads } = setup();
    expect(await uploads.uploadFile(image, 'covers', 'a')).toMatch(/^https:\/\/media\.example\.com\/covers\/a_\d+\.png$/);
  });

  it('never returns a public address for PDFs and student ID cards', async () => {
    const { uploads } = setup();
    expect(await uploads.uploadPdf(pdf, 'edition')).toMatch(/^https:\/\/api\.example\.com\/uploads\/pdfs\//);
    expect(await uploads.uploadStudentId(image)).toMatch(
      /^https:\/\/api\.example\.com\/uploads\/student-ids\/[0-9a-f-]{36}\.png$/,
    );
  });

  it('keeps the file on this server if R2 fails', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uploads-'));
    const cwd = vi.spyOn(process, 'cwd').mockReturnValue(dir);
    try {
      const { uploads, storage } = setup();
      storage.put.mockRejectedValue(new Error('R2 is down'));
      const url = await uploads.uploadFile(image, 'covers', 'a');
      expect(url).toMatch(/^https:\/\/api\.example\.com\/uploads\/covers\/a_\d+\.png$/);
      expect(fs.readFileSync(path.join(dir, new URL(url).pathname), 'utf8')).toBe('png');
    } finally {
      cwd.mockRestore();
      fs.rmSync(dir, { recursive: true });
    }
  });

  it('deletes files behind both new and old links', () => {
    const { uploads, storage } = setup();
    uploads.deleteFilesFromContent(
      '![](https://media.example.com/inline-images/new.png) ![](https://api.example.com/uploads/inline-images/old.png) https://other.com/x.png',
    );
    expect(storage.delete.mock.calls.map((c) => c[0])).toEqual(['inline-images/new.png', 'inline-images/old.png']);
  });

  it('does not delete private files through links in user content', () => {
    const { uploads, storage } = setup();
    uploads.deleteFilesFromContent('https://api.example.com/uploads/pdfs/a.pdf /uploads/%70dfs/a.pdf');
    uploads.deleteFileByUrl('https://api.example.com/uploads/covers/../student-ids/a.png');
    expect(storage.delete).not.toHaveBeenCalled();

    uploads.deleteFileByUrl('https://api.example.com/uploads/pdfs/a.pdf', { allowPrivate: true });
    expect(storage.delete).toHaveBeenCalledWith('pdfs/a.pdf');
  });
});

describe('redirectToPublicStorage', () => {
  const request = (path: string) => {
    const res = { setHeader: vi.fn(), redirect: vi.fn() };
    const next = vi.fn();
    redirectToPublicStorage(setup().storage)({ path, method: 'GET' }, res, next);
    return res.redirect.mock.calls[0]?.[1] ?? 'next';
  };

  it('redirects public folders only', () => {
    expect(request('/covers/a.jpg')).toBe('https://media.example.com/covers/a.jpg');
    expect(request('/pdfs/a.pdf')).toBe('next');
    expect(request('/unknown/a.jpg')).toBe('next');
  });
});
