import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

export interface PayUInitiateParams {
  userId: string;
  email: string;
  name?: string;
  phone?: string;
  planType?: string;
  productInfo?: string;
  amount?: number;
}

export interface PayUInitiateResponse {
  actionUrl: string;
  params: {
    key: string;
    txnid: string;
    amount: string;
    productinfo: string;
    firstname: string;
    email: string;
    phone: string;
    surl: string;
    furl: string;
    hash: string;
    udf1: string;
    udf2: string;
    udf3: string;
    udf4: string;
    udf5: string;
    service_provider?: string;
  };
}

export interface PayUVerificationResult {
  isValid: boolean;
  status: string;
  txnid: string;
  userId: string;
  planType: string;
  amount: string;
  errorMessage?: string;
  mihpayid?: string;
  bankRefNum?: string;
}

export interface PayUPaymentCheck {
  paid: boolean;
  amount: number;
}

@Injectable()
export class PayUService {
  private readonly logger = new Logger(PayUService.name);

  constructor(private readonly configService: ConfigService) {}

  private getRequiredCredential(name: 'PAYU_MERCHANT_KEY' | 'PAYU_SALT'): string {
    const value = this.configService.get<string>(name);
    if (!value) {
      this.logger.error(`${name} is not configured`);
      throw new ServiceUnavailableException('Payments are not configured');
    }
    return value;
  }

  getMerchantKey(): string {
    return this.getRequiredCredential('PAYU_MERCHANT_KEY');
  }

  getSalt(): string {
    return this.getRequiredCredential('PAYU_SALT');
  }

  getPaymentUrl(): string {
    return this.configService.get<string>('PAYU_PAYMENT_URL') || 'https://test.payu.in/_payment';
  }

  getBackendUrl(): string {
    return this.configService.get<string>('BACKEND_URL') || 'http://localhost:3000';
  }

  getFrontendUrl(): string {
    return this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3002';
  }

  getEnvironment(): string {
    return this.configService.get<string>('PAYU_ENV') || 'TEST';
  }

  /** Server-to-server endpoint used to confirm a transaction directly with PayU */
  private getVerifyUrl(): string {
    return this.getEnvironment() === 'PRODUCTION'
      ? 'https://info.payu.in/merchant/postservice.php?form=2'
      : 'https://test.payu.in/merchant/postservice.php?form=2';
  }

  /**
   * Ask PayU whether a transaction was really paid. Never trust the browser for this.
   * Throws 503 when PayU cannot be reached, so an outage is not mistaken for "unpaid".
   */
  async checkPaymentWithPayU(txnid: string, attempts = 3, delayMs = 1500): Promise<PayUPaymentCheck> {
    const key = this.getMerchantKey();
    const command = 'verify_payment';
    const hash = crypto
      .createHash('sha512')
      .update(`${key}|${command}|${txnid}|${this.getSalt()}`)
      .digest('hex');

    let reachedPayU = false;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        const response = await fetch(this.getVerifyUrl(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ key, command, var1: txnid, hash }),
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = (await response.json()) as any;
        if (!data || typeof data !== 'object') throw new Error('Unexpected response');
        reachedPayU = true;

        const details = data.transaction_details?.[txnid];
        const status = String(details?.status || '').toLowerCase();
        if (status === 'success') {
          // PayU's docs are inconsistent on which field is the pre-discount amount; take the larger
          const amounts = [details.amt, details.transaction_amount].map(Number).filter(Number.isFinite);
          return { paid: true, amount: amounts.length ? Math.max(...amounts) : 0 };
        }
        if (status === 'failure') return { paid: false, amount: 0 };
        this.logger.warn(`[PayU] txnid=${txnid} not settled yet (status=${status || 'unknown'})`);
      } catch (err: any) {
        this.logger.warn(`[PayU] verify_payment attempt ${attempt} failed for txnid=${txnid}: ${err.message}`);
      }
      if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    if (!reachedPayU) {
      throw new ServiceUnavailableException(
        `Could not confirm the payment with PayU. Please contact support with reference ${txnid}`,
      );
    }
    return { paid: false, amount: 0 };
  }

  private readonly pendingTxns = new Map<
    string,
    { userId: string; planType: string; amount: string; email: string; createdAt: number }
  >();

  setPendingTxn(txnid: string, info: { userId: string; planType: string; amount: string; email: string }) {
    this.pendingTxns.set(txnid, { ...info, createdAt: Date.now() });
    const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
    for (const [id, entry] of this.pendingTxns.entries()) {
      if (entry.createdAt < twoHoursAgo) {
        this.pendingTxns.delete(id);
      }
    }
  }

  getPendingTxn(txnid: string) {
    return this.pendingTxns.get(txnid);
  }

  /**
   * Generate SHA-512 Hash and prepare PayU Hosted Checkout form fields
   */
  createPaymentPayload(data: PayUInitiateParams): PayUInitiateResponse {
    const key = this.getMerchantKey();
    const salt = this.getSalt();
    const actionUrl = this.getPaymentUrl();
    const backendUrl = this.getBackendUrl();

    // Unique transaction ID (must be alphanumeric, max 30 chars)
    const timestamp = Date.now().toString();
    const randSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const txnid = `AKAM_${timestamp.slice(-8)}_${randSuffix}`;

    const amountNum = typeof data.amount === 'number' && data.amount > 0 ? data.amount : 1;
    const formattedAmount = amountNum.toFixed(2);

    const productinfo = data.productInfo
      ? data.productInfo.substring(0, 50)
      : (data.planType === 'SIX_MONTH' ? '6-Month Akam Digital Pass' : 'Akam Digital Subscription');

    const firstname = (data.name && data.name.trim()) ? data.name.trim().split(' ')[0] : 'Reader';
    const email = data.email ? data.email.trim().toLowerCase() : 'reader@akamdigital.com';
    const phone = data.phone ? data.phone.trim() : '9999999999';

    const udf1 = data.userId;
    const udf2 = data.planType || 'SIX_MONTH';
    const udf3 = '';
    const udf4 = '';
    const udf5 = '';

    // Track pending transaction
    this.setPendingTxn(txnid, {
      userId: data.userId,
      planType: data.planType || 'SIX_MONTH',
      amount: formattedAmount,
      email,
    });

    // Callback URLs
    const surl = `${backendUrl}/api/subscription/payu/callback`;
    const furl = `${backendUrl}/api/subscription/payu/callback`;

    // SHA-512 Hash string formula:
    const hashSequence = `${key}|${txnid}|${formattedAmount}|${productinfo}|${firstname}|${email}|${udf1}|${udf2}|${udf3}|${udf4}|${udf5}||||||${salt}`;
    const hash = crypto.createHash('sha512').update(hashSequence).digest('hex').toLowerCase();

    this.logger.log(`[PayU] Generated checkout payload for txnid=${txnid}, userId=${data.userId}, amount=₹${formattedAmount}`);

    return {
      actionUrl,
      params: {
        key,
        txnid,
        amount: formattedAmount,
        productinfo,
        firstname,
        email,
        phone,
        surl,
        furl,
        hash,
        udf1,
        udf2,
        udf3,
        udf4,
        udf5,
        service_provider: 'payu_paisa',
      },
    };
  }

  /**
   * Generate SHA-512 Hash specifically formatted for PayU Bolt popup checkout
   */
  createBoltPayload(data: PayUInitiateParams) {
    const key = this.getMerchantKey();
    const salt = this.getSalt();
    const backendUrl = this.getBackendUrl();

    const timestamp = Date.now().toString();
    const randSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const isEventTicket = data.planType === 'EVENT_TICKET';
    const txnid = isEventTicket
      ? `EVT_${timestamp.slice(-8)}_${randSuffix}`
      : `AKAM_${timestamp.slice(-8)}_${randSuffix}`;

    const amountNum = typeof data.amount === 'number' && data.amount > 0 ? data.amount : 1;
    const formattedAmount = amountNum.toFixed(2);

    const productinfo = data.productInfo
      ? data.productInfo.substring(0, 50)
      : (data.planType === 'SIX_MONTH' ? '6-Month Akam Digital Pass' : 'Akam Digital Subscription');

    const firstname = (data.name && data.name.trim()) ? data.name.trim().split(' ')[0] : 'Reader';
    const email = data.email ? data.email.trim().toLowerCase() : 'reader@akamdigital.com';
    const phone = data.phone ? data.phone.trim() : '9999999999';

    // Track pending transaction
    this.setPendingTxn(txnid, {
      userId: data.userId,
      planType: data.planType || (isEventTicket ? 'EVENT_TICKET' : 'SIX_MONTH'),
      amount: formattedAmount,
      email,
    });

    const callbackPath = isEventTicket ? '/api/events/payu/callback' : '/api/subscription/payu/callback';
    const surl = `${backendUrl}${callbackPath}`;
    const furl = `${backendUrl}${callbackPath}`;

    // Exact formula for PayU Bolt modal popup:
    const hashSequence = `${key}|${txnid}|${formattedAmount}|${productinfo}|${firstname}|${email}|||||||||||${salt}`;
    const hash = crypto.createHash('sha512').update(hashSequence).digest('hex').toLowerCase();

    this.logger.log(`[PayU Bolt] Generated bolt payload for txnid=${txnid}, userId=${data.userId}, planType=${data.planType}`);

    return {
      key,
      txnid,
      amount: formattedAmount,
      productinfo,
      firstname,
      email,
      phone,
      surl,
      furl,
      hash,
      mode: 'dropout',
    };
  }

  /**
   * Verify a callback by signature, falling back to asking PayU directly when a claimed
   * success has a signature we cannot reproduce (e.g. offers or split payments).
   */
  async verifyCallback(body: Record<string, any>): Promise<PayUVerificationResult> {
    const result = this.verifyResponseHash(body);
    if (result.isValid || result.status !== 'success' || !result.txnid) return result;
    const payment = await this.checkPaymentWithPayU(result.txnid, 1);
    if (!payment.paid) return { ...result, errorMessage: 'Payment could not be verified' };
    return { ...result, isValid: true, amount: payment.amount.toFixed(2) };
  }

  /**
   * Verify PayU callback reverse hash
   */
  verifyResponseHash(body: Record<string, any>): PayUVerificationResult {
    const key = this.getMerchantKey();
    const salt = this.getSalt();

    this.logger.log(`[PayU Raw Callback Body]: ${JSON.stringify(body)}`);

    const rawStatus = String(body.status || '');
    const status = rawStatus.toLowerCase();
    const txnid = String(body.txnid || '');
    const amount = String(body.amount || '');
    const productinfo = String(body.productinfo || '');
    const firstname = String(body.firstname || '');
    const email = String(body.email || '');
    const rawUdf1 = String(body.udf1 ?? '');
    const rawUdf2 = String(body.udf2 ?? '');
    const rawUdf3 = String(body.udf3 ?? '');
    const rawUdf4 = String(body.udf4 ?? '');
    const rawUdf5 = String(body.udf5 ?? '');
    const additionalCharges = String(body.additional_charges || body.additionalCharges || '');
    const receivedHash = String(body.hash || '').toLowerCase();

    // Check candidate hash sequences with raw and normalized fields:
    const candidates: string[] = [];
    const udfVariations = [
      { u1: rawUdf1, u2: rawUdf2, u3: rawUdf3, u4: rawUdf4, u5: rawUdf5 },
      { u1: '', u2: '', u3: '', u4: '', u5: '' },
      { u1: rawUdf1, u2: 'SIX_MONTH', u3: '', u4: '', u5: '' },
    ];

    const amountNum = Number(amount);
    const amountVariations = Array.from(
      new Set([
        amount,
        !isNaN(amountNum) ? amountNum.toFixed(2) : null,
        !isNaN(amountNum) ? amountNum.toFixed(1) : null,
        !isNaN(amountNum) ? String(amountNum) : null,
      ]),
    ).filter(Boolean) as string[];

    for (const u of udfVariations) {
      for (const amt of amountVariations) {
        if (additionalCharges) {
          candidates.push(
            `${additionalCharges}|${salt}|${rawStatus}||||||${u.u5}|${u.u4}|${u.u3}|${u.u2}|${u.u1}|${email}|${firstname}|${productinfo}|${amt}|${txnid}|${key}`,
            `${additionalCharges}|${salt}|${status}||||||${u.u5}|${u.u4}|${u.u3}|${u.u2}|${u.u1}|${email}|${firstname}|${productinfo}|${amt}|${txnid}|${key}`,
          );
        }
        candidates.push(
          `${salt}|${rawStatus}||||||${u.u5}|${u.u4}|${u.u3}|${u.u2}|${u.u1}|${email}|${firstname}|${productinfo}|${amt}|${txnid}|${key}`,
          `${salt}|${status}||||||${u.u5}|${u.u4}|${u.u3}|${u.u2}|${u.u1}|${email}|${firstname}|${productinfo}|${amt}|${txnid}|${key}`,
        );
      }
    }

    let hashMatches = false;
    for (const cand of candidates) {
      const candHash = crypto.createHash('sha512').update(cand).digest('hex').toLowerCase();
      if (receivedHash && candHash === receivedHash) {
        hashMatches = true;
        break;
      }
    }

    // Only `status` is covered by the signature; unmappedstatus, mihpayid and key can be forged
    const isSuccessStatus = status === 'success';
    const isValid = hashMatches;

    this.logger.log(
      `[PayU] Reverse hash validation for txnid=${txnid}: hashMatches=${hashMatches}, isValid=${isValid}, status=${status}, mihpayid=${body.mihpayid}`,
    );

    const pending = this.getPendingTxn(txnid);
    const resolvedUserId = rawUdf1 || pending?.userId || '';
    const isEvtTxn = txnid.startsWith('EVT_') || String(productinfo || '').toLowerCase().includes('ticket');
    const resolvedPlanType = rawUdf2 || pending?.planType || (isEvtTxn ? 'EVENT_TICKET' : 'SIX_MONTH');
    const rawErrMsg = body.error_Message || body.field9 || body.unmappedstatus;

    return {
      isValid,
      status: isSuccessStatus ? 'success' : status,
      txnid,
      userId: resolvedUserId,
      planType: resolvedPlanType,
      amount,
      errorMessage: isSuccessStatus
        ? undefined
        : (rawErrMsg && rawErrMsg !== 'No Error' ? rawErrMsg : undefined) || 'Payment was not successful',
      mihpayid: body.mihpayid,
      bankRefNum: body.bank_ref_num,
    };
  }


  /**
   * Public config information for frontend
   */
  getPublicConfig() {
    return {
      key: this.getMerchantKey(),
      env: this.getEnvironment(),
      paymentUrl: this.getPaymentUrl(),
    };
  }
}
