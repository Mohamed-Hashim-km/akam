import { describe, it, expect, vi } from 'vitest';
import { SettingsController } from './settings.controller.js';

const record = {
  id: 'AKAM-STU-2026-12345',
  referenceId: 'AKAM-STU-2026-12345',
  fullName: 'Asha Student',
  institution: 'Test College',
  email: 'asha@example.com',
  idCardUrl: 'https://api.example.com/uploads/inline-images/id.jpg',
  status: 'APPROVED',
  endDate: '2027-06-30T00:00:00.000Z',
  reviewNotes: 'ok',
};

const lookup = (user: any, found: any = record) =>
  new SettingsController({
    getStudentApplicationStatus: vi.fn().mockResolvedValue(found),
  } as any).getStudentApplicationStatus('asha@example.com', user);

describe('public student status lookup', () => {
  it('returns only the status and end date to someone not signed in', async () => {
    expect(await lookup(null)).toEqual({ status: 'APPROVED', endDate: record.endDate });
  });

  it('returns only the status and end date to a different user', async () => {
    const other = { id: 'u2', email: 'other@example.com', role: 'READER' };
    expect(await lookup(other)).toEqual({ status: 'APPROVED', endDate: record.endDate });
  });

  it('returns the full application to its owner and to editors', async () => {
    expect(await lookup({ id: 'u1', email: 'ASHA@example.com', role: 'READER' })).toEqual(record);
    expect(await lookup({ id: 'e1', email: 'ed@example.com', role: 'EDITOR' })).toEqual(record);
  });

  it('returns NONE when there is no application', async () => {
    expect(await lookup(null, null)).toEqual({ status: 'NONE' });
  });
});
