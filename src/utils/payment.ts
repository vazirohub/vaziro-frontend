import { useEffect, useState } from 'react';
import { fetchSiteContent } from '../services/siteContent';

/**
 * Shared payment-safety helpers.
 *
 * Rules enforced here for every Razorpay flow (job deposit, credit plan,
 * requirement boost):
 *  - A server response with `success: false` is never treated as success,
 *    even when it arrives with HTTP 200.
 *  - The order returned by the server is validated (key, order id, integer
 *    paise amount, INR currency, amount matches what the user agreed to)
 *    before checkout opens. The client never invents an amount.
 *  - A pending-payment record survives reloads so a paid-but-unverified
 *    payment blocks a second payment until the server state is rechecked.
 *  - Verification is retried once on a network failure only; the backend
 *    verify endpoints are idempotent for the same payment id.
 */

export type PaymentKind = 'job' | 'credits' | 'boost';

export interface PendingPayment {
  kind: PaymentKind;
  /** jobId / planId / requirementId the payment belongs to. */
  entityId: string;
  orderId: string;
  keyId: string;
  amountInr: number;
  /** Set once Razorpay reported success but server verification is unconfirmed. */
  paymentId?: string;
  stage: 'order_created' | 'paid_unverified';
  createdAt: number;
}

const PENDING_KEY = 'vaziro_pending_payment_v1';
/** Orders older than this are not resumed; a fresh order is created instead. */
const PENDING_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export const loadPendingPayment = (kind: PaymentKind, entityId: string): PendingPayment | null => {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingPayment;
    if (
      !parsed ||
      parsed.kind !== kind ||
      parsed.entityId !== entityId ||
      !parsed.orderId ||
      Date.now() - Number(parsed.createdAt || 0) > PENDING_MAX_AGE_MS
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const savePendingPayment = (pending: PendingPayment): void => {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch {
    /* storage unavailable: in-memory guards still apply for this session */
  }
};

export const clearPendingPayment = (kind?: PaymentKind, entityId?: string): void => {
  try {
    if (kind && entityId) {
      const current = loadPendingPayment(kind, entityId);
      if (!current) {
        // Only clear when it is the record for this flow; another flow's
        // pending record must not be wiped by an unrelated success.
        const raw = localStorage.getItem(PENDING_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.kind !== kind || parsed?.entityId !== entityId) return;
        }
      }
    }
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
};

export const newIdempotencyKey = (kind: PaymentKind | 'refund', entityId: string): string => {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  return `${kind}-${entityId}-${rand}`;
};

/** Throw with the server's message when an API envelope reports failure. */
export const assertApiSuccess = <T,>(res: { data?: any } | null | undefined, fallback: string): T => {
  const body = res?.data;
  if (!body || body.success === false) {
    const message = body?.error?.message || body?.message || fallback;
    const err: any = new Error(message);
    err.code = body?.error?.code;
    err.response = res;
    throw err;
  }
  return body.data as T;
};

export interface ValidatedOrder {
  orderId: string;
  keyId: string;
  amountPaise: number;
  amountInr: number;
  currency: string;
  raw: any;
}

/**
 * Validate a create-order response before opening checkout.
 * `expectedAmountInr` is what the user saw and agreed to (agreed price,
 * plan price, boost price); any mismatch stops the payment.
 */
export const validateOrder = (data: any, expectedAmountInr: number): ValidatedOrder => {
  if (!data || typeof data !== 'object') {
    throw new Error('The payment order could not be created. Please try again.');
  }
  const orderId = String(data.orderId || data.razorpayOrderId || '');
  const keyId = String(data.keyId || '');
  const amountPaise = Number(data.amount);
  const currency = String(data.currency || 'INR').toUpperCase();
  const amountInr = Number(data.amountInr ?? amountPaise / 100);

  if (!orderId) throw new Error('The payment order is missing its order reference. No payment was taken.');
  if (!keyId) throw new Error('Online payment is not configured right now. No payment was taken.');
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw new Error('The payment amount from the server is invalid. No payment was taken.');
  }
  if (currency !== 'INR') {
    throw new Error(`This payment must be in INR, but the server returned ${currency}. No payment was taken.`);
  }
  if (!Number.isFinite(expectedAmountInr) || expectedAmountInr <= 0) {
    throw new Error('The amount to pay is not set. Please refresh and try again.');
  }
  if (Math.abs(amountPaise - Math.round(expectedAmountInr * 100)) > 1) {
    throw new Error(
      `The server amount (₹${(amountPaise / 100).toLocaleString('en-IN')}) does not match the amount shown ` +
        `(₹${expectedAmountInr.toLocaleString('en-IN')}). Payment stopped — please refresh and try again.`
    );
  }
  if (Number.isFinite(amountInr) && Math.abs(amountInr * 100 - amountPaise) > 1) {
    throw new Error('The payment amount from the server is inconsistent. No payment was taken.');
  }
  return { orderId, keyId, amountPaise, amountInr: amountPaise / 100, currency, raw: data };
};

/**
 * Verify with one retry on a pure network failure (no server response).
 * A server rejection (invalid signature, amount mismatch…) is never retried.
 */
export const verifyWithNetworkRetry = async <T,>(verify: () => Promise<T>): Promise<T> => {
  try {
    return await verify();
  } catch (err: any) {
    const isNetworkFailure = !err?.response && (err?.code === 'ECONNABORTED' || err?.request || /network|timeout/i.test(err?.message || ''));
    if (!isNetworkFailure) throw err;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return verify();
  }
};

export const serverErrorMessage = (err: any, fallback: string): string =>
  err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || fallback;

/** Statuses that mean money is captured/held for a job. */
export const CAPTURED_PAYMENT_STATUSES = ['CAPTURED', 'SECURED', 'PAID', 'COMPLETED', 'AUTHORIZED'];

export const jobPaymentSecured = (job: any): boolean => {
  if (!job) return false;
  if (['PAYMENT_SECURED', 'READY_FOR_RELEASE', 'RELEASED'].includes(String(job.paymentStatus || ''))) return true;
  if (job.paymentProtection && ['HELD', 'RELEASED'].includes(String(job.paymentProtection.status || ''))) return true;
  return Array.isArray(job.payments) && job.payments.some((p: any) => CAPTURED_PAYMENT_STATUSES.includes(String(p?.status || '')));
};

/**
 * Single fee source: the job's own recorded protection fee when present,
 * otherwise the live platform fee percentage from the public site-content
 * API (the same setting the backend charges from). Returns null when the
 * fee is unknown — callers must not invent a percentage.
 */
export const feeFromJob = (job: any): { percent: number; amount: number; net: number } | null => {
  const protection = job?.paymentProtection;
  const agreed = Number(job?.agreedPrice);
  if (protection && Number.isFinite(Number(protection.platformFeeAmount)) && agreed > 0) {
    const amount = Math.round(Number(protection.platformFeeAmount));
    return { percent: Math.round((amount / agreed) * 10000) / 100, amount, net: agreed - amount };
  }
  return null;
};

let feeCache: number | null | undefined;
let feeInflight: Promise<number | null> | null = null;

export const fetchPlatformFeePercent = (): Promise<number | null> => {
  if (feeCache !== undefined) return Promise.resolve(feeCache);
  if (!feeInflight) {
    feeInflight = fetchSiteContent()
      .then((content) => {
        const raw = String(content?.pricing?.platformFeePercent ?? '').trim();
        const pct = raw === '' ? NaN : Number(raw);
        feeCache = Number.isFinite(pct) && pct >= 0 && pct <= 50 ? pct : null;
        return feeCache;
      })
      .catch(() => {
        feeCache = null;
        return null;
      })
      .finally(() => {
        feeInflight = null;
      });
  }
  return feeInflight;
};

/** Live platform fee % from the API, or null while loading / unavailable. */
export const usePlatformFeePercent = (): number | null => {
  const [pct, setPct] = useState<number | null>(feeCache ?? null);
  useEffect(() => {
    let alive = true;
    fetchPlatformFeePercent().then((value) => {
      if (alive) setPct(value);
    });
    return () => {
      alive = false;
    };
  }, []);
  return pct;
};

export const feeBreakdown = (
  amountInr: number,
  percent: number | null
): { percent: number; amount: number; net: number } | null => {
  if (percent == null || !Number.isFinite(amountInr) || amountInr <= 0) return null;
  const amount = Math.round((amountInr * percent) / 100);
  return { percent, amount, net: amountInr - amount };
};

export const formatFeePercent = (percent: number): string =>
  Number.isInteger(percent) ? String(percent) : String(Math.round(percent * 100) / 100);

export const formatInr = (value: unknown): string => {
  const n = Number(value);
  return Number.isFinite(n) ? `₹${n.toLocaleString('en-IN')}` : '—';
};
