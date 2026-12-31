import { describe, it, expect, vi } from 'vitest';
import { UsersService } from './users.service.js';
import { EngagementService } from '../engagement/engagement.service.js';

const setup = () => {
  const sql: string[] = [];
  const prisma = {
    query: vi.fn(async (text: string) => (sql.push(text), [])),
    queryOne: vi.fn(async (text: string) => (sql.push(text), { id: 'x', count: '0' })),
  };
  return {
    sql,
    users: new UsersService(prisma as any, {} as any, {} as any, {} as any),
    engagement: new EngagementService(prisma as any, {} as any),
  };
};

// These endpoints need no sign-in, so they must never read private user details
describe('public endpoints do not expose private user details', () => {
  it.each<[string, (s: ReturnType<typeof setup>) => Promise<unknown>]>([
    ['public authors', (s) => s.users.findPublicAuthors()],
    ['featured authors', (s) => s.users.findFeaturedAuthors()],
    ['recent comments', (s) => s.engagement.getRecentComments()],
    ['story comments', (s) => s.engagement.getComments('story')],
    ['a new comment', (s) => s.engagement.createComment('user', 'story', 'text')],
  ])('%s', async (_name, call) => {
    const s = setup();
    await call(s);
    expect(s.sql.length).toBeGreaterThan(0);
    expect(s.sql.join('\n')).not.toMatch(/email|phone/i);
  });

  it('keeps emails in the editorial comments list', async () => {
    const s = setup();
    await s.engagement.getCommentsEditorial();
    expect(s.sql.join('\n')).toMatch(/u\.email AS "userEmail"/);
  });
});
