import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, it, expect, vi } from 'vitest';
import { UploadsService } from './uploads.service.js';
import { publicImageLinks, redirectToPublicStorage } from './upload-paths.js';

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
      expect(url).toMatch(/^https:\/\/api\.example\.com\/uploads\/covers\/a_\d+\.png\?stored=server$/);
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

  it('keeps a file when only its address changed', () => {
    const { uploads, storage } = setup();
    const old = 'https://api.example.com/uploads/avatars/a.png';
    uploads.deleteReplacedFile(old, 'https://media.example.com/avatars/a.png');
    uploads.deleteReplacedFile('https://media.example.com/avatars/a.png', old);
    uploads.deleteReplacedFile(old, old);
    uploads.deleteReplacedFile(null, old);
    expect(storage.delete).not.toHaveBeenCalled();

    uploads.deleteReplacedFile(old, 'https://media.example.com/avatars/b.png');
    uploads.deleteReplacedFile('https://media.example.com/covers/c.png', '');
    expect(storage.delete.mock.calls.map((c) => c[0])).toEqual(['avatars/a.png', 'covers/c.png']);
  });

  it('finds a file in content by either address', () => {
    const { uploads } = setup();
    const content = '![](https://media.example.com/covers/a.png)';
    expect(uploads.contentUsesFile(content, 'https://api.example.com/uploads/covers/a.png')).toBe(true);
    expect(uploads.contentUsesFile(content, 'https://api.example.com/uploads/covers/b.png')).toBe(false);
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

describe('publicImageLinks', () => {
  const send = (value: unknown, enabled = true) =>
    JSON.parse(JSON.stringify(value, publicImageLinks({ ...setup().storage, enabled }, 'https://api.example.com/')));
  const old = 'https://api.example.com/uploads/';

  it('points old image links at the public bucket, also inside story text', () => {
    expect(send({ a: `${old}avatars/a_1.jpg`, list: [{ html: `<img src="${old}inline-images/b.png"> ![](${old}covers/c.png)` }] })).toEqual({
      a: 'https://media.example.com/avatars/a_1.jpg',
      list: [{ html: '<img src="https://media.example.com/inline-images/b.png"> ![](https://media.example.com/covers/c.png)' }],
    });
  });

  it.each([
    `${old}pdfs/a.pdf`,
    `${old}student-ids/a.png`,
    `${old}covers/../pdfs/a.pdf`,
    `${old}covers/a.png?stored=server`,
    'https://other.com/uploads/covers/a.png',
    'https://media.example.com/covers/a.png',
  ])('leaves %s alone', (link) => {
    expect(send({ link })).toEqual({ link });
  });

  it('changes nothing without R2', () => {
    expect(send({ a: `${old}covers/a.png` }, false)).toEqual({ a: `${old}covers/a.png` });
  });
});

describe('reading private files', () => {
  const read = async (get: () => Promise<unknown>, onServer: boolean) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uploads-'));
    const cwd = vi.spyOn(process, 'cwd').mockReturnValue(dir);
    try {
      if (onServer) {
        fs.mkdirSync(path.join(dir, 'uploads/pdfs'), { recursive: true });
        fs.writeFileSync(path.join(dir, 'uploads/pdfs/a.pdf'), 'old');
      }
      const { uploads, storage } = setup();
      storage.get.mockImplementation(get);
      const res = {
        setHeader: vi.fn(),
        status: vi.fn().mockReturnThis(),
        on: vi.fn(),
        end: vi.fn(),
        sendFile: vi.fn((_key, _options, done) => done()),
      };
      const sent = await uploads.streamPrivateFile('/uploads/pdfs/a.pdf', { headers: {} } as any, res as any);
      return { sent, fromServer: res.sendFile.mock.calls.length === 1, storage };
    } finally {
      cwd.mockRestore();
      fs.rmSync(dir, { recursive: true });
    }
  };
  const stored = async () => ({ body: { on: vi.fn(), pipe: vi.fn(), destroy: vi.fn() } });

  it('uses R2 even when the file is still on this server', async () => {
    const result = await read(stored, true);
    expect(result).toMatchObject({ sent: true, fromServer: false });
    expect(result.storage.get).toHaveBeenCalledWith('pdfs/a.pdf', undefined);
  });

  it('falls back to the server if R2 does not have the file or fails', async () => {
    expect(await read(async () => null, true)).toMatchObject({ sent: true, fromServer: true });
    expect(await read(async () => Promise.reject(new Error('R2 is down')), true)).toMatchObject({
      sent: true,
      fromServer: true,
    });
  });

  it('reports a missing file, and an R2 failure with no copy', async () => {
    expect(await read(async () => null, false)).toMatchObject({ sent: false, fromServer: false });
    await expect(read(async () => Promise.reject(new Error('R2 is down')), false)).rejects.toThrow('R2 is down');
  });
});
