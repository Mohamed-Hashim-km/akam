import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { NotFoundException } from '@nestjs/common';
import { EditionsService } from './editions.service.js';

describe('EditionsService seeding', () => {
  let tmpDir: string;
  let originalEnv: string | undefined;

  const prisma = {
    query: vi.fn(),
    queryOne: vi.fn(),
    execute: vi.fn(),
  };
  const uploadsService = {
    uploadFile: vi.fn(),
    uploadPdf: vi.fn(),
    deleteFileByUrl: vi.fn(),
  };
  const revalidateService = {
    revalidate: vi.fn(),
  };
  const notificationsService = {
    recordEditorialAuditLog: vi.fn(),
  };

  let service: EditionsService;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'akam-seed-test-'));
    fs.mkdirSync(path.join(tmpDir, 'pdfs'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'covers'), { recursive: true });
    originalEnv = process.env.EDITIONS_SEED_DIR;
    process.env.EDITIONS_SEED_DIR = tmpDir;

    vi.clearAllMocks();
    service = new EditionsService(
      prisma as any,
      uploadsService as any,
      revalidateService as any,
      notificationsService as any,
    );
  });

  afterEach(() => {
    if (originalEnv === undefined) delete process.env.EDITIONS_SEED_DIR;
    else process.env.EDITIONS_SEED_DIR = originalEnv;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('reports unavailable when manifest.json is missing', async () => {
    const status = await service.getSeedStatus();
    expect(status.available).toBe(false);
    expect(status.total).toBe(0);
    expect(status.pending).toBe(0);
  });

  it('computes seeded vs pending counts case-insensitively', async () => {
    fs.writeFileSync(
      path.join(tmpDir, 'manifest.json'),
      JSON.stringify({
        items: [
          { slug: 'a-1', title: 'Akam April 2018 Cover', pdfFile: 'pdfs/a-1.pdf', coverFile: 'covers/a-1.jpg', sortOrder: 100 },
          { slug: 'b-2', title: 'Akam May 2018 Cover', pdfFile: 'pdfs/b-2.pdf', coverFile: 'covers/b-2.jpg', sortOrder: 110 },
        ],
        skipped: [{ sourceFile: 'Akam June 2017-Cover.pdf', reason: 'blank' }],
      }),
    );
    prisma.query.mockResolvedValue([{ title: '  akam april 2018 cover  ' }]);

    const status = await service.getSeedStatus();
    expect(status.available).toBe(true);
    expect(status.total).toBe(2);
    expect(status.seeded).toBe(1);
    expect(status.pending).toBe(1);
    expect(status.items[0].alreadySeeded).toBe(true);
    expect(status.items[1].alreadySeeded).toBe(false);
  });

  it('skips creating an edition that already exists', async () => {
    fs.writeFileSync(
      path.join(tmpDir, 'manifest.json'),
      JSON.stringify({
        items: [{ slug: 'a-1', title: 'Akam April 2018 Cover', pdfFile: 'pdfs/a-1.pdf', coverFile: 'covers/a-1.jpg' }],
      }),
    );
    prisma.queryOne.mockResolvedValue({ id: 'existing-id', title: 'Akam April 2018 Cover' });

    const res = await service.seedEditionItem('a-1', 'actor-1');
    expect(res.status).toBe('skipped');
    expect(uploadsService.uploadFile).not.toHaveBeenCalled();
    expect(uploadsService.uploadPdf).not.toHaveBeenCalled();
  });

  it('rejects manifest paths escaping seed directory', async () => {
    fs.writeFileSync(
      path.join(tmpDir, 'manifest.json'),
      JSON.stringify({
        items: [{ slug: 'evil', title: 'Evil', pdfFile: '../secret.pdf', coverFile: 'covers/a.jpg' }],
      }),
    );
    prisma.queryOne.mockResolvedValue(null);

    await expect(service.seedEditionItem('evil', 'actor-1')).rejects.toThrow(NotFoundException);
  });

  it('uploads cover and pdf and inserts as published', async () => {
    fs.writeFileSync(path.join(tmpDir, 'pdfs', 'jan-2017.pdf'), Buffer.from('%PDF-1.4'));
    fs.writeFileSync(path.join(tmpDir, 'covers', 'jan-2017.jpg'), Buffer.from('jpgdata'));
    fs.writeFileSync(
      path.join(tmpDir, 'manifest.json'),
      JSON.stringify({
        items: [
          {
            slug: 'jan-2017',
            title: 'Akam January 2017 Cover',
            pdfFile: 'pdfs/jan-2017.pdf',
            coverFile: 'covers/jan-2017.jpg',
            sortOrder: 120,
          },
        ],
      }),
    );
    prisma.queryOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'new-id', title: 'Akam January 2017 Cover', isPublished: true, sortOrder: 120 });
    uploadsService.uploadFile.mockResolvedValue('https://media.example/covers/jan-2017.jpg');
    uploadsService.uploadPdf.mockResolvedValue('https://api.example/uploads/pdfs/jan-2017.pdf');

    const res = await service.seedEditionItem('jan-2017', 'actor-1');
    expect(res.status).toBe('created');
    expect(uploadsService.uploadFile).toHaveBeenCalledWith(
      expect.objectContaining({ mimetype: 'image/jpeg' }),
      'covers',
      'jan-2017',
    );
    expect(uploadsService.uploadPdf).toHaveBeenCalledWith(
      expect.objectContaining({ mimetype: 'application/pdf' }),
      'jan-2017',
    );
    const insertArgs = prisma.queryOne.mock.calls[1][1];
    expect(insertArgs[4]).toBe(true); // isPublished
    expect(insertArgs[5]).toBe(120); // sortOrder
    expect(notificationsService.recordEditorialAuditLog).toHaveBeenCalledTimes(1);
  });

  it('cleans up uploaded files when database insert fails', async () => {
    fs.writeFileSync(path.join(tmpDir, 'pdfs', 'fail.pdf'), Buffer.from('%PDF-1.4'));
    fs.writeFileSync(path.join(tmpDir, 'covers', 'fail.jpg'), Buffer.from('jpgdata'));
    fs.writeFileSync(
      path.join(tmpDir, 'manifest.json'),
      JSON.stringify({
        items: [{ slug: 'fail', title: 'Fail Edition', pdfFile: 'pdfs/fail.pdf', coverFile: 'covers/fail.jpg' }],
      }),
    );
    prisma.queryOne.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('DB down'));
    uploadsService.uploadFile.mockResolvedValue('https://media.example/covers/fail.jpg');
    uploadsService.uploadPdf.mockResolvedValue('https://api.example/uploads/pdfs/fail.pdf');

    await expect(service.seedEditionItem('fail', 'actor-1')).rejects.toThrow('DB down');
    expect(uploadsService.deleteFileByUrl).toHaveBeenCalledWith('https://api.example/uploads/pdfs/fail.pdf', {
      allowPrivate: true,
    });
    expect(uploadsService.deleteFileByUrl).toHaveBeenCalledWith('https://media.example/covers/fail.jpg');
  });
});
