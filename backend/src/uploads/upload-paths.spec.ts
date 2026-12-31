import { describe, it, expect, vi } from 'vitest';
import { blockPrivateUploads } from './upload-paths.js';

const request = (path: string) => {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
  const next = vi.fn();
  blockPrivateUploads({ path }, res, next);
  return { status: res.status.mock.calls[0]?.[0], allowed: next.mock.calls.length === 1 };
};

describe('blockPrivateUploads', () => {
  it.each([
    '/pdfs/a.pdf',
    '/PDFS/a.pdf',
    '/%70dfs/a.pdf',
    '//pdfs/a.pdf',
    '/%2Fpdfs/a.pdf',
    '/covers/../pdfs/a.pdf',
    '/covers/%2e%2e/pdfs/a.pdf',
    '/covers%5C..%5Cpdfs/a.pdf',
  ])('blocks %s', (path) => {
    expect(request(path)).toEqual({ status: 403, allowed: false });
  });

  it.each(['/%zz', '/../secret', '/a%00b'])('rejects malformed path %s', (path) => {
    expect(request(path)).toEqual({ status: 400, allowed: false });
  });

  it.each(['/covers/a.jpg', '/inline-images/my%20photo.png'])('allows %s', (path) => {
    expect(request(path).allowed).toBe(true);
  });
});
