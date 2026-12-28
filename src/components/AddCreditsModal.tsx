import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Coins,
  Check,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { api } from '../services/api';
import { ProfessionalPlan } from '../types';
import { useAuth } from '../context/AuthContext';
import { openRazorpayCheckout, RazorpayCheckoutError } from '../utils/razorpay';
import {
  assertApiSuccess,
  clearPendingPayment,
  loadPendingPayment,
  newIdempotencyKey,
  savePendingPayment,
  serverErrorMessage,
  validateOrder,
  verifyWithNetworkRetry,
} from '../utils/payment';

interface AddCreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newBalance?: number) => void | Promise<void>;
  creditsNeeded?: number;
  currentBalance?: number;
}

export const AddCreditsModal: React.FC<AddCreditsModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  creditsNeeded,
  currentBalance,
}) => {
  const { user } = useAuth();
  const [plans, setPlans] = useState<ProfessionalPlan[]>([]);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [pendingPlanId, setPendingPlanId] = useState<string | null>(null);
  const purchasingRef = useRef(false);
  const [loading, setLoading] = useState(false);
  const [purchasingPlanId, setPurchasingPlanId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadPlans = () => {
    setLoading(true);
    setPlansError(null);
    api
      .getCreditPlans()
      .then((res) => {
        const data = assertApiSuccess<ProfessionalPlan[]>(res, 'Credit plans could not be loaded.');
        const purchasable = (Array.isArray(data) ? data : []).filter(
          (plan) => plan.isActive !== false && Number(plan.price) > 0 && Number(plan.totalCredits) > 0
        );
        setPlans(purchasable);
        if (purchasable.length === 0) setPlansError('No credit plans are available right now. Please try again later.');
      })
      .catch((err: any) => {
        // Never show invented/fallback plans as purchasable.
        setPlans([]);
        setPlansError(serverErrorMessage(err, 'Credit plans could not be loaded. Please try again.'));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setSuccessMessage(null);
      loadPlans();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePurchase = async (plan: ProfessionalPlan) => {
    if (purchasingRef.current) return;
    const existingPending = loadPendingPayment('credits', plan.id);
    if (existingPending?.stage === 'paid_unverified') {
      setPendingPlanId(plan.id);
      setErrorMessage(
        `A previous payment for ${plan.name} is still being confirmed (reference ${existingPending.paymentId || existingPending.orderId}). Please do not pay again — check your credits in a few minutes or contact support.`
      );
      return;
    }
    purchasingRef.current = true;
    let paidResponse: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string } | null = null;
    try {
      setPurchasingPlanId(plan.id);
      setErrorMessage(null);
      setSuccessMessage(null);

      let order: ReturnType<typeof validateOrder>;
      let userInfo: any = null;
      if (existingPending && Math.abs(existingPending.amountInr - plan.price) <= 0.01) {
        order = validateOrder(
          { orderId: existingPending.orderId, keyId: existingPending.keyId, amount: Math.round(existingPending.amountInr * 100), amountInr: existingPending.amountInr, currency: 'INR' },
          plan.price
        );
      } else {
        const orderRes = await api.createCreditOrder(plan.id, newIdempotencyKey('credits', plan.id));
        const orderData = assertApiSuccess<any>(orderRes, 'Failed to initiate credit payment order.');
        order = validateOrder(orderData, plan.price);
        userInfo = orderData.user;
        savePendingPayment({
          kind: 'credits', entityId: plan.id, orderId: order.orderId, keyId: order.keyId,
          amountInr: order.amountInr, stage: 'order_created', createdAt: Date.now(),
        });
      }

      paidResponse = await openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.orderId,
        amount: order.amountPaise,
        currency: order.currency,
        name: 'Vaziro™ Credits',
        description: `${plan.name} — ${plan.totalCredits} Credits`,
        prefill: {
          name: userInfo?.name || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Professional',
          email: userInfo?.email || user?.email || '',
          contact: userInfo?.phone || user?.phone || '',
        },
      });

      savePendingPayment({
        kind: 'credits', entityId: plan.id, orderId: paidResponse.razorpay_order_id, keyId: order.keyId,
        amountInr: order.amountInr, paymentId: paidResponse.razorpay_payment_id,
        stage: 'paid_unverified', createdAt: Date.now(),
      });
      setPendingPlanId(plan.id);

      const verifyRes = await verifyWithNetworkRetry(() =>
        api.verifyCreditPayment({
          orderId: paidResponse!.razorpay_order_id,
          paymentId: paidResponse!.razorpay_payment_id,
          signature: paidResponse!.razorpay_signature,
          planId: plan.id,
        })
      );
      assertApiSuccess(verifyRes, 'Payment verification could not be completed.');

      clearPendingPayment('credits', plan.id);
      setPendingPlanId(null);
      setSuccessMessage(`Payment successful! Added ${plan.totalCredits} credits to your wallet.`);
      await onSuccess();
      setTimeout(() => onClose(), 1200);
    } catch (err: any) {
      if (paidResponse) {
        setErrorMessage(
          `Payment received by Razorpay (reference ${paidResponse.razorpay_payment_id}), but confirmation is pending. Please do not pay again — check your credits in a few minutes or contact support.`
        );
      } else if (err instanceof RazorpayCheckoutError && err.kind === 'dismissed') {
        setErrorMessage('Payment window closed before payment was completed. No payment was taken.');
      } else if (err instanceof RazorpayCheckoutError && err.kind === 'failed') {
        setErrorMessage(`${err.message} If money was debited for this failed attempt, your bank usually reverses it automatically within 5–7 business days.`);
      } else {
        setErrorMessage(serverErrorMessage(err, 'Failed to complete credit purchase. Please try again.'));
      }
    } finally {
      purchasingRef.current = false;
      setPurchasingPlanId(null);
    }
  };

  const closeGuarded = () => {
    if (purchasingRef.current) return;
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="relative bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-neutral-200 animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={closeGuarded}
          disabled={purchasingPlanId !== null}
          className="absolute top-5 right-5 disabled:opacity-50 text-neutral-400 hover:text-black p-2 rounded-full hover:bg-neutral-100 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-black tracking-tight">
              Top Up Credit Wallet
            </h2>
            <p className="text-xs text-neutral-500">
              Add credits to submit your proposal. Your application draft is preserved.
            </p>
          </div>
        </div>

        {/* Shortage Warning Banner */}
        {creditsNeeded !== undefined && currentBalance !== undefined && (
          <div className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="text-amber-900 font-semibold">
                You need <strong className="text-amber-950 font-black">{creditsNeeded} credits</strong> to apply for this job, but your current balance is <strong className="text-amber-950 font-black">{currentBalance} credits</strong>.
              </span>
            </div>
            <span className="text-[11px] font-black uppercase text-amber-700 shrink-0 bg-amber-100 px-2 py-0.5 rounded-full">
              Short by {Math.max(0, creditsNeeded - currentBalance)} cr
            </span>
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {loading ? (
          <div className="my-8 flex items-center justify-center gap-2 text-sm font-semibold text-neutral-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading credit plans…
          </div>
        ) : plansError ? (
          <div className="my-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-center">
            <p className="text-sm font-semibold text-red-800">{plansError}</p>
            <button type="button" onClick={loadPlans} className="mt-3 rounded-xl bg-black px-4 py-2 text-xs font-bold text-white cursor-pointer">
              Try again
            </button>
          </div>
        ) : null}

        {/* Plans Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 my-4">
          {plans.map((plan) => {
            const isPurchasing = purchasingPlanId === plan.id;
            return (
              <div
                key={plan.id}
                className={`relative rounded-2xl p-4 border-2 flex flex-col justify-between transition-all ${
                  plan.isPopular
                    ? 'border-emerald-600 bg-emerald-50/30 shadow-md ring-2 ring-emerald-600/10'
                    : 'border-neutral-200 hover:border-neutral-400 bg-white'
                }`}
              >
                {plan.isPopular && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-xs">
                    Most Popular
                  </span>
                )}

                <div>
                  <h3 className="font-black text-black text-sm">{plan.name}</h3>
                  <div className="mt-1 mb-2">
                    <span className="text-2xl font-black text-black">
                      ₹{plan.price.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="p-2 bg-neutral-100 rounded-xl text-center mb-3">
                    <span className="text-base font-black text-emerald-700 block">
                      {plan.totalCredits} Credits
                    </span>
                    {plan.bonusCredits > 0 && (
                      <span className="text-[10px] text-neutral-500 font-semibold block">
                        Includes {plan.bonusCredits} Bonus
                      </span>
                    )}
                  </div>

                  <ul className="space-y-1 text-[11px] text-neutral-600 mb-4">
                    <li className="flex items-center gap-1">
                      <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span>90-Day Validity</span>
                    </li>
                    <li className="flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span>Credits restored if not hired</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handlePurchase(plan)}
                  disabled={purchasingPlanId !== null}
                  className={`w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition shadow-sm cursor-pointer flex items-center justify-center gap-1.5 ${
                    plan.isPopular
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-black hover:bg-neutral-800 text-white'
                  } disabled:opacity-50`}
                >
                  {isPurchasing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <span>{pendingPlanId === plan.id ? 'Confirmation pending' : `Add ${plan.totalCredits} Credits`}</span>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-neutral-100 text-[11px] text-neutral-500">
          <span>Credits are deducted only after you confirm submitting your quote.</span>
          <button
            type="button"
            onClick={closeGuarded}
            disabled={purchasingPlanId !== null}
            className="font-bold text-neutral-700 hover:text-black cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
