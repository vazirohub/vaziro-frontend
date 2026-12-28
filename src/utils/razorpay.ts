export interface RazorpayPaymentSuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayOptions {
  keyId: string;
  orderId: string;
  amount: number; // in paise, integer
  currency?: string;
  name?: string;
  description?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
}

export type RazorpayErrorKind = 'dismissed' | 'failed' | 'invalid' | 'sdk';

export interface RazorpayFailure {
  code?: string;
  description?: string;
  reason?: string;
  paymentId?: string;
}

/**
 * Honest checkout outcome:
 *  - `dismissed`: user closed checkout without a failed attempt.
 *  - `failed`: Razorpay reported a failed attempt (and the user then closed
 *    checkout, or never completed). Money may still be debited by the bank
 *    for a failed attempt, so callers must not claim "nothing was charged".
 *  - `invalid` / `sdk`: checkout never opened; nothing was charged.
 */
export class RazorpayCheckoutError extends Error {
  kind: RazorpayErrorKind;
  failure?: RazorpayFailure;
  constructor(kind: RazorpayErrorKind, message: string, failure?: RazorpayFailure) {
    super(message);
    this.name = 'RazorpayCheckoutError';
    this.kind = kind;
    this.failure = failure;
  }
}

let scriptPromise: Promise<boolean> | null = null;

/** Ensures the Razorpay Checkout script is loaded (single shared load). */
export const loadRazorpayScript = (): Promise<boolean> => {
  if ((window as any).Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(Boolean((window as any).Razorpay));
    script.onerror = () => {
      script.remove();
      scriptPromise = null; // allow a later retry
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return scriptPromise;
};

let checkoutOpen = false;

/**
 * Opens Razorpay Checkout. Only one checkout may be open at a time, the
 * success response is validated against the order, and a `payment.failed`
 * event is remembered: if the user then closes checkout, the rejection is
 * `failed` (with Razorpay's reason), not a plain cancellation.
 */
export const openRazorpayCheckout = async (
  options: RazorpayOptions
): Promise<RazorpayPaymentSuccessResponse> => {
  if (!options.keyId || !options.orderId) {
    throw new RazorpayCheckoutError('invalid', 'Payment is not configured for this order. No payment was taken.');
  }
  if (!Number.isInteger(options.amount) || options.amount <= 0) {
    throw new RazorpayCheckoutError('invalid', 'The payment amount is invalid. No payment was taken.');
  }
  if ((options.currency || 'INR').toUpperCase() !== 'INR') {
    throw new RazorpayCheckoutError('invalid', 'This payment must be in INR. No payment was taken.');
  }
  if (checkoutOpen) {
    throw new RazorpayCheckoutError('invalid', 'A payment window is already open. Please finish or close it first.');
  }

  const isLoaded = await loadRazorpayScript();
  if (!isLoaded) {
    throw new RazorpayCheckoutError('sdk', 'Could not load the Razorpay payment window. Please check your connection and try again. No payment was taken.');
  }
  if (checkoutOpen) {
    throw new RazorpayCheckoutError('invalid', 'A payment window is already open. Please finish or close it first.');
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let lastFailure: RazorpayFailure | undefined;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      checkoutOpen = false;
      fn();
    };

    const razorpayOptions = {
      key: options.keyId,
      amount: options.amount,
      currency: 'INR',
      name: options.name || 'Vaziro™',
      description: options.description || 'Secure Service Payment',
      image: '/logo-icon-v3.png',
      order_id: options.orderId,
      prefill: {
        name: options.prefill?.name || '',
        email: options.prefill?.email || '',
        contact: options.prefill?.contact || '',
      },
      notes: options.notes || {},
      theme: { color: '#059669' },
      handler: function (response: RazorpayPaymentSuccessResponse) {
        if (
          !response?.razorpay_payment_id ||
          !response?.razorpay_signature ||
          response.razorpay_order_id !== options.orderId
        ) {
          finish(() =>
            reject(
              new RazorpayCheckoutError(
                'failed',
                'Razorpay returned an incomplete payment response. Please do not pay again — check the status after a few minutes or contact support.',
                { paymentId: response?.razorpay_payment_id }
              )
            )
          );
          return;
        }
        finish(() => resolve(response));
      },
      modal: {
        ondismiss: function () {
          if (lastFailure) {
            finish(() =>
              reject(
                new RazorpayCheckoutError(
                  'failed',
                  lastFailure?.description ||
                    'The payment attempt failed. If money was debited, your bank usually reverses it automatically.',
                  lastFailure
                )
              )
            );
          } else {
            finish(() =>
              reject(new RazorpayCheckoutError('dismissed', 'Payment window closed before payment was completed.'))
            );
          }
        },
      },
    };

    try {
      const rzp = new (window as any).Razorpay(razorpayOptions);
      rzp.on('payment.failed', function (response: any) {
        // Razorpay keeps checkout open so the user can retry with another
        // method; remember the failure instead of rejecting immediately.
        const error = response?.error || {};
        lastFailure = {
          code: error.code,
          description: error.description,
          reason: error.reason,
          paymentId: error.metadata?.payment_id,
        };
      });
      checkoutOpen = true;
      rzp.open();
    } catch (err: any) {
      checkoutOpen = false;
      reject(new RazorpayCheckoutError('sdk', err?.message || 'Could not open the payment window. No payment was taken.'));
    }
  });
};
