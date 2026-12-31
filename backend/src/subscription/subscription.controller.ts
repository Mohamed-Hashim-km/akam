import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  BadRequestException,
  Logger,
  Optional,
} from '@nestjs/common';
import type { Response as ExpressResponse } from 'express';
import { SubscriptionService } from './subscription.service.js';
import { PayUService } from './payu.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { PrismaService } from '../common/prisma/prisma.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

@Controller('subscription')
export class SubscriptionController {
  private readonly logger = new Logger(SubscriptionController.name);

  constructor(
    private readonly subscriptionService: SubscriptionService,
    private readonly payUService: PayUService,
    private readonly prisma: PrismaService,
    @Optional() private readonly settingsService?: SettingsService,
  ) {}

  private async ensureSubscriptionEnabled(): Promise<void> {
    if (this.settingsService && !(await this.settingsService.isSubscriptionEnabled())) {
      throw new BadRequestException(
        'Subscriptions are currently disabled. All stories and e-magazines are free to read.',
      );
    }
  }

  private async getAuthoritativePriceInr(): Promise<number> {
    if (this.settingsService) {
      return this.settingsService.getSubscriptionPriceInr();
    }
    return 1;
  }

  /** GET /api/subscription/payu/config — public PayU config (merchant key, env, url) */
  @Get('payu/config')
  getPayUConfig() {
    return this.payUService.getPublicConfig();
  }

  /** POST /api/subscription/payu/initiate — generate signed PayU hosted checkout payload */
  @Post('payu/initiate')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async initiatePayU(
    @Request() req: any,
    @Body() body: { planType?: string; amount?: number; phone?: string },
  ) {
    await this.ensureSubscriptionEnabled();
    const userId = req.user.id || req.user.sub;
    const user = await this.prisma.queryOne<{ id: string; email: string; name: string | null }>(
      `SELECT id, email, name FROM "user" WHERE id = $1`,
      [userId],
    );

    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Always enforce server-side configured subscription price (ignore client-supplied amount)
    const serverAmount = await this.getAuthoritativePriceInr();
    const payload = this.payUService.createPaymentPayload({
      userId: user.id,
      email: user.email,
      name: user.name || undefined,
      phone: body.phone,
      planType: 'SIX_MONTH',
      amount: serverAmount,
    });
    await this.subscriptionService.createPaymentOrder(payload.params.txnid, user.id, serverAmount);

    return payload;
  }

  /** POST /api/subscription/payu/bolt-payload — returns payload and hash for PayU Bolt popup */
  @Post('payu/bolt-payload')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async getBoltPayload(
    @Request() req: any,
    @Body() body: { planType?: string; amount?: number; phone?: string },
  ) {
    await this.ensureSubscriptionEnabled();
    const userId = req.user.id || req.user.sub;
    const user = await this.prisma.queryOne<{ id: string; email: string; name: string | null }>(
      `SELECT id, email, name FROM "user" WHERE id = $1`,
      [userId],
    );

    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Always enforce server-side configured subscription price (ignore client-supplied amount)
    const serverAmount = await this.getAuthoritativePriceInr();
    const payload = this.payUService.createBoltPayload({
      userId: user.id,
      email: user.email,
      name: user.name || undefined,
      phone: body.phone,
      planType: 'SIX_MONTH',
      amount: serverAmount,
    });
    await this.subscriptionService.createPaymentOrder(payload.txnid, user.id, serverAmount);

    return payload;
  }


  /**
   * POST /api/subscription/payu/callback — browser callback from PayU hosted gateway
   * Note: This is an unauthenticated endpoint as PayU redirects the client browser here via POST
   */
  @Post('payu/callback')
  @HttpCode(HttpStatus.OK)
  async payUCallback(@Req() req: any, @Res() res: ExpressResponse) {
    const body = req.body || {};
    const frontendUrl = this.payUService.getFrontendUrl();

    try {
      const verification = await this.payUService.verifyCallback(body);
      const isEventTicket =
        verification.planType === 'EVENT_TICKET' ||
        verification.txnid.startsWith('EVT_') ||
        String(body.productinfo || '').toLowerCase().includes('ticket');

      if (verification.isValid && verification.status === 'success') {
        if (isEventTicket) {
          this.logger.warn(
            `[PayU Subscription Callback] Received event ticket payment txnid=${verification.txnid}. Bypassing subscription activation.`,
          );
          return res.redirect(
            302,
            `${frontendUrl}/events/thank-you?status=success&txnid=${encodeURIComponent(verification.txnid)}`,
          );
        }

        await this.subscriptionService.activatePaidOrder(verification.txnid, Number(verification.amount));

        return res.redirect(
          302,
          `${frontendUrl}/plans/payment-status?status=success&txnid=${encodeURIComponent(verification.txnid)}&amount=${encodeURIComponent(verification.amount)}`,
        );
      } else {
        const rawErr = verification.errorMessage;
        const errorMsg =
          rawErr && rawErr !== 'No Error' ? rawErr : 'Payment was not completed or verification failed';
        if (isEventTicket) {
          return res.redirect(
            302,
            `${frontendUrl}/events/thank-you?status=failed&reason=${encodeURIComponent(errorMsg)}&txnid=${encodeURIComponent(verification.txnid || '')}`,
          );
        }
        return res.redirect(
          302,
          `${frontendUrl}/plans/payment-status?status=failed&reason=${encodeURIComponent(errorMsg)}&txnid=${encodeURIComponent(verification.txnid || '')}`,
        );
      }
    } catch (err: any) {
      return res.redirect(
        302,
        `${frontendUrl}/plans/payment-status?status=failed&reason=${encodeURIComponent(err.message || 'Payment processing error')}`,
      );
    }
  }

  /** GET /api/subscription/me — current user's subscription status */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMySubscription(@Request() req: any) {
    const userId = req.user.id || req.user.sub;
    const userRole = (req.user?.role || '').toUpperCase();
    const subscriptionSettings = this.settingsService
      ? await this.settingsService.getSubscriptionSettings()
      : { enabled: true, priceInr: 1 };
    const subscriptionEnabled = subscriptionSettings.enabled;
    const priceInr = subscriptionSettings.priceInr;
    if (['ADMIN', 'EDITOR', 'EDITORIAL', 'CHIEF_EDITOR', 'STAFF_EDITOR'].includes(userRole)) {
      return {
        isActive: true,
        subscriptionEnabled,
        priceInr,
        endDate: null,
        planType: 'EDITORIAL_ALL_ACCESS',
        isStudent: false,
      };
    }
    const sub = await this.subscriptionService.getByUserId(userId);
    if (!sub) {
      return { isActive: false, subscriptionEnabled, priceInr, endDate: null, planType: null, isStudent: false };
    }
    const isActive = sub.status === 'ACTIVE' && new Date(sub.endDate) > new Date();
    return {
      isActive,
      subscriptionEnabled,
      priceInr,
      endDate: isActive ? sub.endDate : null,
      planType: isActive ? sub.planType : null,
      isStudent: Boolean(isActive && sub.isStudent),
    };
  }

  /** POST /api/subscription/activate — called by the checkout after payment; confirmed with PayU first */
  @Post('activate')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async activate(@Request() req: any, @Body() body: { txnId?: string }) {
    // Not gated on the subscription switch: someone who has already paid must still get access
    const userId = req.user.id || req.user.sub;
    const txnId = typeof body?.txnId === 'string' ? body.txnId.trim() : '';
    if (!txnId) {
      throw new BadRequestException('A payment transaction ID is required');
    }
    const payment = await this.payUService.checkPaymentWithPayU(txnId);
    if (!payment.paid) {
      throw new BadRequestException(`PayU has not confirmed this payment (reference ${txnId})`);
    }
    const sub = await this.subscriptionService.activatePaidOrder(txnId, payment.amount, userId);
    return {
      isActive: true,
      endDate: sub?.endDate,
      planType: 'SIX_MONTH',
      isStudent: false,
    };
  }


  /**
   * POST /api/subscription/track-read
   * Body: { storyId, readSecs, hitPaywall }
   * Logged-in users: tracks reading time per story in DB.
   * Returns { paywallHit: boolean } so frontend knows if to show paywall.
   */
  @Post('track-read')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async trackRead(
    @Request() req: any,
    @Body() body: { storyId: string; readSecs: number; hitPaywall?: boolean },
  ) {
    const userId = req.user.id || req.user.sub;
    const result = await this.subscriptionService.upsertReadSecs(
      userId,
      body.storyId,
      body.readSecs || 0,
      body.hitPaywall === true,
    );
    return result;
  }

  /**
   * GET /api/subscription/read-status/:storyId
   * Returns { readSecs, paywallHit } for the current logged-in user + story.
   */
  @Get('read-status/:storyId')
  @UseGuards(JwtAuthGuard)
  async getReadStatus(@Request() req: any, @Param('storyId') storyId: string) {
    const userId = req.user.id || req.user.sub;
    const readSecs = await this.subscriptionService.getReadSecs(userId, storyId);
    const paywallHit = await this.subscriptionService.hasHitPaywall(userId, storyId);
    return { readSecs, paywallHit };
  }

  // ── Editorial Routes (Admin & Editor) ─────────────────────────────────────

  /** GET /api/subscription/editorial/stats — KPI metrics */
  @Get('editorial/stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  async getEditorialStats() {
    return this.subscriptionService.getEditorialStats();
  }

  /** GET /api/subscription/editorial/list — paginated subscribers with filters */
  @Get('editorial/list')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  async getEditorialList(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('type') type?: string,
  ) {
    return this.subscriptionService.findAllEditorial({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      search,
      status,
      type,
    });
  }

  /** POST /api/subscription/editorial/grant — grant/extend a subscription */
  @Post('editorial/grant')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async grantSubscription(
    @Request() req: any,
    @Body()
    body: {
      email: string;
      durationMonths?: number;
      isStudent?: boolean;
      note?: string;
    },
  ) {
    if (!body.email || !body.email.trim()) {
      throw new BadRequestException('User email is required to grant a subscription');
    }
    const adminId = req.user?.id || req.user?.sub;
    try {
      const sub = await this.subscriptionService.grantSubscription(
        body.email.trim(),
        body.durationMonths || 6,
        body.isStudent === true,
        body.note,
        adminId,
      );
      return { success: true, subscription: sub };
    } catch (err: any) {
      throw new BadRequestException(err.message || 'Failed to grant subscription');
    }
  }

  /** POST /api/subscription/editorial/:id/cancel — cancel a subscription */
  @Post('editorial/:id/cancel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  async cancelSubscription(@Request() req: any, @Param('id') id: string) {
    const adminId = req.user?.id || req.user?.sub;
    await this.subscriptionService.cancelSubscription(id, adminId);
    return { success: true, message: 'Subscription cancelled successfully' };
  }
}

