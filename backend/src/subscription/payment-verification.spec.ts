import { createHash } from 'crypto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PayUService } from './payu.service.js';
import { SubscriptionController } from './subscription.controller.js';
import { SubscriptionService } from './subscription.service.js';
import { EventsService } from '../events/events.service.js';

const KEY = 'test_key';
const SALT = 'test_salt';
const env: Record<string, string> = {
  PAYU_MERCHANT_KEY: KEY,
  PAYU_SALT: SALT,
  PAYU_ENV: 'PRODUCTION',
  FRONTEND_URL: 'https://site.test',
};
const payUWith = (values: Record<string, string>) => new PayUService({ get: (k: string) => values[k] } as any);

const sign = (b: Record<string, string>) =>
  createHash('sha512')
    .update(`${SALT}|${b.status}|||||||||||${b.email}|${b.firstname}|${b.productinfo}|${b.amount}|${b.txnid}|${KEY}`)
    .digest('hex');
const callback = (over: Record<string, string> = {}) => {
  const b = {
    status: 'success',
    txnid: 'AKAM_1',
    amount: '1.00',
    productinfo: '6-Month Akam Digital Pass',
    firstname: 'Reader',
    email: 'reader@example.com',
    mihpayid: '1',
    key: KEY,
    ...over,
  };
  return { ...b, hash: sign(b) };
};

const payUReplies = (txnid: string, details: Record<string, string> | null) =>
  vi.fn().mockImplementation(async () =>
    Response.json({ status: 1, transaction_details: { [txnid]: details ?? { status: 'Not Found' } } }),
  );

beforeEach(() => {
  vi.stubGlobal('fetch', payUReplies('none', null));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('PayU callback signature', () => {
  const payu = payUWith(env);

  it('accepts a genuine signed success', () => {
    expect(payu.verifyResponseHash(callback())).toMatchObject({ isValid: true, status: 'success' });
  });

  it.each(['PRODUCTION', 'TEST'])('rejects a forged success carrying the public key (%s)', (PAYU_ENV) => {
    const forged = { ...callback(), hash: 'bad' };
    expect(payUWith({ ...env, PAYU_ENV }).verifyResponseHash(forged).isValid).toBe(false);
  });

  it('does not let unsigned unmappedstatus turn a signed failure into success', () => {
    const body = { ...callback({ status: 'failure' }), unmappedstatus: 'captured' };
    expect(payu.verifyResponseHash(body).status).not.toBe('success');
  });

  it('refuses to run without credentials', () => {
    expect(() => payUWith({}).verifyResponseHash({})).toThrow('Payments are not configured');
  });

  it('falls back to PayU when the signature does not match', async () => {
    const body = { ...callback(), hash: 'unknown-format' };
    vi.stubGlobal('fetch', payUReplies('AKAM_1', { status: 'success', amt: '1.00' }));
    expect(await payu.verifyCallback(body)).toMatchObject({ isValid: true, amount: '1.00' });
    vi.stubGlobal('fetch', payUReplies('AKAM_1', null));
    expect((await payu.verifyCallback(body)).isValid).toBe(false);
  });
});

describe('checkPaymentWithPayU', () => {
  const payu = payUWith(env);

  it('sends the documented signed request', async () => {
    const fetchMock = payUReplies('T1', { status: 'success', amt: '1.00' });
    vi.stubGlobal('fetch', fetchMock);
    expect(await payu.checkPaymentWithPayU('T1')).toEqual({ paid: true, amount: 1 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('https://info.payu.in/');
    expect(init.body.get('hash')).toBe(
      createHash('sha512').update(`${KEY}|verify_payment|T1|${SALT}`).digest('hex'),
    );
  });

  it('waits for a payment that is still settling', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ transaction_details: { T1: { status: 'pending' } } }))
      .mockResolvedValueOnce(Response.json({ transaction_details: { T1: { status: 'success', amt: '1' } } }));
    vi.stubGlobal('fetch', fetchMock);
    expect((await payu.checkPaymentWithPayU('T1', 3, 0)).paid).toBe(true);
  });

  it('reports an outage as an error, not as unpaid', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
    await expect(payu.checkPaymentWithPayU('T1', 2, 0)).rejects.toThrow('Could not confirm');
  });
});

describe('subscription activation', () => {
  const setup = (settings = { enabled: true, priceInr: 99 }) => {
    const subs = { activatePaidOrder: vi.fn().mockResolvedValue({ endDate: 'later' }), createPaymentOrder: vi.fn() };
    const prisma = { queryOne: vi.fn().mockResolvedValue({ id: 'u1', email: 'reader@example.com', name: 'R' }) };
    const payu = payUWith(env);
    const settingsService = {
      isSubscriptionEnabled: async () => settings.enabled,
      getSubscriptionPriceInr: async () => settings.priceInr,
    };
    const controller = new SubscriptionController(subs as any, payu, prisma as any, settingsService as any);
    return { subs, payu, controller };
  };
  const req = { user: { id: 'u1' } };

  it('has no routes that skip payment', () => {
    const { controller } = setup();
    expect((controller as any).processSeamless).toBeUndefined();
    expect((controller as any).verifySimulation).toBeUndefined();
  });

  it('refuses a missing or made-up transaction ID', async () => {
    const { controller, subs, payu } = setup();
    vi.spyOn(payu, 'checkPaymentWithPayU').mockResolvedValue({ paid: false, amount: 0 });
    await expect(controller.activate(req, {})).rejects.toThrow('required');
    await expect(controller.activate(req, { txnId: 'FAKE' })).rejects.toThrow('not confirmed');
    expect(subs.activatePaidOrder).not.toHaveBeenCalled();
  });

  it('activates a confirmed payment for the logged-in user', async () => {
    const { controller, subs } = setup();
    vi.stubGlobal('fetch', payUReplies('AKAM_1', { status: 'success', amt: '1.00' }));
    expect(await controller.activate(req, { txnId: 'AKAM_1' })).toMatchObject({ isActive: true });
    expect(subs.activatePaidOrder).toHaveBeenCalledWith('AKAM_1', 1, 'u1');
  });

  it('uses the editorial price and ignores one sent by the browser', async () => {
    const { controller, subs } = setup();
    const payload = await controller.getBoltPayload(req, { amount: 0.01 });
    expect(payload.amount).toBe('99.00');
    expect(subs.createPaymentOrder).toHaveBeenCalledWith(payload.txnid, 'u1', 99);
  });

  it('blocks new checkouts when subscriptions are off, but still honours a completed payment', async () => {
    const { controller, subs } = setup({ enabled: false, priceInr: 99 });
    await expect(controller.getBoltPayload(req, {})).rejects.toThrow('disabled');
    vi.stubGlobal('fetch', payUReplies('AKAM_1', { status: 'success', amt: '99.00' }));
    expect(await controller.activate(req, { txnId: 'AKAM_1' })).toMatchObject({ isActive: true });
    expect(subs.activatePaidOrder).toHaveBeenCalledWith('AKAM_1', 99, 'u1');
  });

  it('activates from a genuine callback and not from a forged one', async () => {
    const { controller, subs } = setup();
    const res = { redirect: vi.fn() };
    await controller.payUCallback({ body: { ...callback(), hash: 'bad' } }, res as any);
    expect(subs.activatePaidOrder).not.toHaveBeenCalled();
    expect(res.redirect.mock.calls[0][1]).toContain('status=failed');
    await controller.payUCallback({ body: callback() }, res as any);
    expect(subs.activatePaidOrder).toHaveBeenCalledWith('AKAM_1', 1);
  });

  it('rejects unknown orders, other users and underpayment', async () => {
    const queryOne = vi.fn().mockResolvedValue(null);
    const service = new SubscriptionService({ queryOne } as any, {} as any, {} as any, {} as any);
    await expect(service.activatePaidOrder('T', 1, 'u1')).rejects.toThrow('No matching');
    queryOne.mockResolvedValue({ userId: 'someone-else', amount: '1' });
    await expect(service.activatePaidOrder('T', 1, 'u1')).rejects.toThrow('No matching');
    queryOne.mockResolvedValue({ userId: 'u1', amount: '1' });
    await expect(service.activatePaidOrder('T', 0.5, 'u1')).rejects.toThrow('amount paid');
    await expect(service.activatePaidOrder('T', NaN, 'u1')).rejects.toThrow('amount paid');
  });
});

describe('event tickets', () => {
  const order = { id: 'r1', eventId: 'e1', amount: 200, paymentStatus: 'PENDING', email: 'a@b.c' };
  const setup = (event: object, existing: object | null = order) => {
    const service: any = Object.create(EventsService.prototype);
    service.logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };
    service.pendingEventRegistrations = new Map();
    service.prisma = { queryOne: vi.fn().mockResolvedValue(existing), execute: vi.fn() };
    service.payUService = { checkPaymentWithPayU: vi.fn().mockResolvedValue({ paid: true, amount: 200 }) };
    service.findOne = vi.fn().mockResolvedValue({ id: 'e1', title: 'Event', ...event });
    service.sendEventRegistrationEmail = vi.fn().mockResolvedValue(undefined);
    return service;
  };
  const dto: any = { name: 'A', email: 'a@b.c', paymentStatus: 'COMPLETED', isPaid: true };
  const paid = { isPaid: true, price: 200 };

  it('refuses a paid event without a confirmed payment', async () => {
    const service = setup(paid);
    await expect(service.registerFromPublicForm('e1', dto)).rejects.toThrow('complete the payment');
    service.payUService.checkPaymentWithPayU.mockResolvedValue({ paid: false, amount: 0 });
    await expect(service.registerFromPublicForm('e1', { ...dto, txnId: 'FAKE' })).rejects.toThrow('not confirmed');
    expect(service.prisma.execute).not.toHaveBeenCalled();
  });

  it('issues the ticket for a confirmed payment', async () => {
    const service = setup(paid);
    expect(await service.registerFromPublicForm('e1', { ...dto, txnId: 'EVT_1' })).toMatchObject({ success: true });
    expect(service.prisma.execute).toHaveBeenCalledOnce();
  });

  it('refuses another event, underpayment, or a subscription payment', async () => {
    await expect(setup(paid).confirmPaidEventRegistration('EVT_1', 200, 'e2')).rejects.toThrow('different event');
    await expect(setup(paid).confirmPaidEventRegistration('EVT_1', 1)).rejects.toThrow('ticket price');
    await expect(setup(paid, null).confirmPaidEventRegistration('AKAM_1', 1)).rejects.toThrow('No event registration');
  });

  it('still registers free events, ignoring payment fields from the browser', async () => {
    const service = setup({ isPaid: false, price: 0 });
    expect(await service.registerFromPublicForm('e1', { ...dto, txnId: 'EVT_1' })).toMatchObject({ success: true });
    expect(service.prisma.queryOne).toHaveBeenCalledOnce();
    expect(service.prisma.queryOne.mock.calls[0][1].slice(7)).toEqual([false, 0, 'FREE', null]);
  });
});
