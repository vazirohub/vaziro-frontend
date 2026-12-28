import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Job } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  Phone,
  MessageSquare,
  AlertTriangle,
  FileText,
  Star,
  X,
  CreditCard,
  Sparkles,
  Truck,
  Wrench,
  Check,
  AlertCircle,
  Lock,
  Info,
} from 'lucide-react';
import { openRazorpayCheckout, RazorpayCheckoutError } from '../utils/razorpay';
import {
  assertApiSuccess,
  clearPendingPayment,
  feeBreakdown,
  feeFromJob,
  formatFeePercent,
  jobPaymentSecured,
  loadPendingPayment,
  newIdempotencyKey,
  savePendingPayment,
  serverErrorMessage,
  usePlatformFeePercent,
  validateOrder,
  verifyWithNetworkRetry,
  type PendingPayment,
} from '../utils/payment';

// Operational Work Stages (strictly professional-controlled)
const WORK_STAGES = [
  { key: 'PREPARING', label: 'Preparing', desc: 'Gathering tools & materials', icon: Wrench },
  { key: 'ON_THE_WAY', label: 'On The Way', desc: 'En route to customer location', icon: Truck },
  { key: 'WORK_STARTED', label: 'Work Started', desc: 'Service execution underway', icon: Clock },
  { key: 'WORK_COMPLETED', label: 'Work Completed', desc: 'Service finished by pro', icon: CheckCircle2 },
];

// Financial Escrow Stages (strictly customer-controlled)
const PAYMENT_STAGES = [
  { key: 'PAYMENT_PENDING', label: 'Payment pending', desc: 'Customer deposit awaited' },
  { key: 'PAYMENT_SECURED', label: 'Held by Vaziro', desc: 'Released after customer confirms' },
  { key: 'READY_FOR_RELEASE', label: 'Ready to pay', desc: 'Customer inspected & approved' },
  { key: 'RELEASED', label: 'Payment released', desc: 'Paid to the professional' },
];

export const JobTrackerPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated, openAuthModal } = useAuth();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payingEscrow, setPayingEscrow] = useState(false);
  const [escrowMessage, setEscrowMessage] = useState<string | null>(null);

  // Masked Call Modal
  const [callModal, setCallModal] = useState(false);
  const [callSession, setCallSession] = useState<any>(null);
  const [callLoading, setCallLoading] = useState(false);

  // Dispute Modal
  const [disputeModal, setDisputeModal] = useState(false);
  const [disputeReason, setDisputeReason] = useState('Quality not as expected');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [submittingDispute, setSubmittingDispute] = useState(false);

  // Review Modal
  const [reviewModal, setReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Invoice Modal
  const [invoiceModal, setInvoiceModal] = useState(false);
  const [invoiceData, setInvoiceData] = useState<any>(null);

  // Payment button progression state
  const [paymentState, setPaymentState] = useState<'IDLE' | 'CREATING' | 'PROCESSING' | 'VERIFYING' | 'SUCCESS' | 'FAILED'>('IDLE');
  const [pendingPayment, setPendingPayment] = useState<PendingPayment | null>(null);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const payingRef = useRef(false);
  const fetchSeqRef = useRef(0);
  const platformFeePercent = usePlatformFeePercent();

  const fetchJob = async (silent = false): Promise<Job | null> => {
    if (!id) return null;
    const seq = ++fetchSeqRef.current;
    try {
      if (!silent) setLoading(true);
      const res = await api.getJobDetails(id);
      const data = assertApiSuccess<Job>(res, 'Failed to fetch job details');
      if (seq !== fetchSeqRef.current) return null; // a newer fetch wins
      setJob(data);
      setError(null);
      // A settled payment clears any pending-recovery record for this job.
      if (jobPaymentSecured(data)) {
        clearPendingPayment('job', data.id);
        setPendingPayment(null);
        setPaymentState((prev) => (prev === 'VERIFYING' ? 'SUCCESS' : prev));
      } else {
        setPendingPayment(loadPendingPayment('job', data.id));
      }
      return data;
    } catch (err: any) {
      if (seq === fetchSeqRef.current) {
        setError(serverErrorMessage(err, 'Failed to fetch job details'));
      }
      return null;
    } finally {
      if (!silent && seq === fetchSeqRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    fetchJob();
  }, [id]);

  const isCustomer = Boolean(user?.id && (
    user.id === (job?.customer as any)?.userId ||
    user.id === (job?.customer as any)?.user?.id ||
    user.id === (job?.customer as any)?.id
  ));

  const isHiredProfessional = Boolean(
    (job?.professional as any)?.userId === user?.id ||
    (job?.professional as any)?.user?.id === user?.id ||
    (user?.roles?.includes('PROFESSIONAL') && (job?.professional as any)?.id === (user as any)?.professionalProfile?.id)
  );

  const isAdmin = user?.roles?.some((r) => ['ADMIN', 'SUPER_ADMIN'].includes(r));

  // Payment protection status. The job row's paymentStatus is NOT updated
  // when a deposit is captured (it stays PAYMENT_PENDING), so captured
  // payment records are the source of truth — otherwise the deposit button
  // reappears after paying and invites a double payment.
  const capturedPayment = job?.payments?.find((p: any) =>
    ['CAPTURED', 'SECURED', 'PAID', 'COMPLETED', 'AUTHORIZED'].includes(String(p?.status || ''))
  );
  const currentPaymentStatus =
    job?.paymentStatus === 'RELEASED' || job?.status === 'PAYMENT_RELEASED'
      ? 'RELEASED'
      : job?.paymentStatus === 'DISPUTED' || job?.status === 'DISPUTED'
      ? 'DISPUTED'
      : job?.paymentStatus === 'READY_FOR_RELEASE'
      ? 'READY_FOR_RELEASE'
      : capturedPayment || job?.paymentStatus === 'PAYMENT_SECURED' || jobPaymentSecured(job)
      ? 'PAYMENT_SECURED'
      : job?.paymentStatus === 'REFUNDED'
      ? 'REFUNDED'
      : job?.paymentStatus === 'NOT_REQUIRED'
      ? 'NOT_REQUIRED'
      : 'PAYMENT_PENDING';

  const isPaymentSecured = ['PAYMENT_SECURED', 'READY_FOR_RELEASE', 'RELEASED'].includes(currentPaymentStatus);
  const fee = feeFromJob(job) || feeBreakdown(Number(job?.agreedPrice || 0), platformFeePercent);
  const isDisputed = currentPaymentStatus === 'DISPUTED' || job?.status === 'DISPUTED';

  // Work stage status
  const currentWorkStatus = (job?.workStatus as string) || (
    job?.status === 'SERVICE_COMPLETED' || job?.status === 'CUSTOMER_APPROVED' || job?.status === 'COMPLETED'
      ? 'WORK_COMPLETED'
      : job?.status === 'SERVICE_STARTED'
      ? 'WORK_STARTED'
      : job?.status === 'ON_THE_WAY' || job?.status === 'ARRIVED'
      ? 'ON_THE_WAY'
      : 'PREPARING'
  );

  const handleCheckPendingPayment = async () => {
    if (!job || checkingPayment) return;
    setCheckingPayment(true);
    try {
      const fresh = await fetchJob(true);
      if (fresh && jobPaymentSecured(fresh)) {
        setEscrowMessage('Payment confirmed. Your deposit is held by Vaziro.');
        setPaymentState('SUCCESS');
      } else if (fresh) {
        setEscrowMessage(
          'Payment is not confirmed yet. Please do not pay again — if money was debited, it is usually confirmed or reversed automatically. Check again in a few minutes or contact support with the payment reference.'
        );
      }
    } finally {
      setCheckingPayment(false);
    }
  };

  const handleDepositEscrow = async () => {
    if (!job || payingRef.current) return;
    // Never start a second payment while a previous one may have succeeded.
    const existingPending = loadPendingPayment('job', job.id);
    if (existingPending?.stage === 'paid_unverified') {
      setPendingPayment(existingPending);
      setPaymentState('VERIFYING');
      setEscrowMessage('A previous payment for this booking is still being confirmed. Please do not pay again — use "Check payment status" below.');
      return;
    }
    if (isPaymentSecured) return;
    if (!Number.isFinite(job.agreedPrice) || job.agreedPrice <= 0) {
      setEscrowMessage('The agreed price for this booking is not set. Please contact support before paying.');
      return;
    }
    if (job.currency && job.currency.toUpperCase() !== 'INR') {
      setEscrowMessage(`This booking is priced in ${job.currency}; online deposit is available in INR only. Please contact support.`);
      return;
    }

    payingRef.current = true;
    let checkoutOpened = false;
    let paidResponse: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string } | null = null;
    try {
      setPayingEscrow(true);
      setEscrowMessage(null);

      // Reuse an unpaid order from an earlier attempt instead of creating a
      // new order every click; the amount must still match the agreed price.
      let order: ReturnType<typeof validateOrder>;
      let customerName = '';
      let email = user?.email || '';
      let phone = user?.phone || '';
      if (existingPending && Math.abs(existingPending.amountInr - job.agreedPrice) <= 0.01) {
        order = validateOrder(
          { orderId: existingPending.orderId, keyId: existingPending.keyId, amount: Math.round(existingPending.amountInr * 100), amountInr: existingPending.amountInr, currency: 'INR' },
          job.agreedPrice
        );
      } else {
        setPaymentState('CREATING');
        const orderRes = await api.createPaymentOrder(job.id, 'RAZORPAY', newIdempotencyKey('job', job.id));
        const orderData = assertApiSuccess<any>(orderRes, 'Failed to create payment order.');
        order = validateOrder(orderData, job.agreedPrice);
        customerName = orderData.customerName || '';
        email = orderData.email || email;
        phone = orderData.phone || phone;
        const pending: PendingPayment = {
          kind: 'job',
          entityId: job.id,
          orderId: order.orderId,
          keyId: order.keyId,
          amountInr: order.amountInr,
          stage: 'order_created',
          createdAt: Date.now(),
        };
        savePendingPayment(pending);
        setPendingPayment(pending);
      }

      setPaymentState('PROCESSING');
      checkoutOpened = true;
      paidResponse = await openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.orderId,
        amount: order.amountPaise,
        currency: order.currency,
        name: 'Vaziro payment protection',
        description: `Payment protection for Booking #${job.id.substring(0, 8).toUpperCase()}`,
        prefill: { name: customerName, email, contact: phone },
      });

      // Money may now be captured: persist recovery state BEFORE verifying,
      // so a reload/crash here cannot lead to paying again.
      const paidPending: PendingPayment = {
        kind: 'job',
        entityId: job.id,
        orderId: paidResponse.razorpay_order_id,
        keyId: order.keyId,
        amountInr: order.amountInr,
        paymentId: paidResponse.razorpay_payment_id,
        stage: 'paid_unverified',
        createdAt: Date.now(),
      };
      savePendingPayment(paidPending);
      setPendingPayment(paidPending);

      setPaymentState('VERIFYING');
      const verifyRes = await verifyWithNetworkRetry(() =>
        api.verifyJobPayment({
          orderId: paidResponse!.razorpay_order_id,
          paymentId: paidResponse!.razorpay_payment_id,
          signature: paidResponse!.razorpay_signature,
          jobId: job.id,
        })
      );
      assertApiSuccess(verifyRes, 'Payment verification could not be completed.');

      clearPendingPayment('job', job.id);
      setPendingPayment(null);
      setPaymentState('SUCCESS');
      await fetchJob(true);
      navigate(
        `/payment/success?paymentId=${encodeURIComponent(paidResponse.razorpay_payment_id)}&orderId=${encodeURIComponent(paidResponse.razorpay_order_id)}&amount=${order.amountInr}&jobId=${job.id}&type=job`
      );
    } catch (err: any) {
      const alreadyPaid = err?.code === 'ALREADY_PAID' || err?.response?.data?.error?.code === 'ALREADY_PAID';
      if (alreadyPaid) {
        clearPendingPayment('job', job.id);
        setPendingPayment(null);
        await fetchJob(true);
        setPaymentState('SUCCESS');
        setEscrowMessage('This booking is already paid. No second payment was taken.');
        return;
      }
      if (paidResponse) {
        // Razorpay succeeded but server confirmation failed: block re-pay.
        setPaymentState('VERIFYING');
        setEscrowMessage(
          `Payment received by Razorpay (reference ${paidResponse.razorpay_payment_id}), but Vaziro confirmation is pending. Please do not pay again. Use "Check payment status" in a few minutes or contact support with this reference.`
        );
        return;
      }
      if (err instanceof RazorpayCheckoutError && err.kind === 'dismissed') {
        setPaymentState('IDLE');
        setEscrowMessage('Payment window closed before payment was completed. No payment was taken; you can deposit whenever you are ready.');
        return;
      }
      if (err instanceof RazorpayCheckoutError && err.kind === 'failed') {
        setPaymentState('FAILED');
        setEscrowMessage(
          `${err.message} If money was debited for this failed attempt, your bank usually reverses it automatically within 5–7 business days. Check this booking before paying again.`
        );
        await fetchJob(true);
        return;
      }
      setPaymentState('FAILED');
      setEscrowMessage(
        checkoutOpened
          ? `${serverErrorMessage(err, 'Payment could not be completed.')} Please check this booking before paying again.`
          : serverErrorMessage(err, 'Payment could not be started. No payment was taken.')
      );
    } finally {
      payingRef.current = false;
      setPayingEscrow(false);
    }
  };

  // Operational Work Status (Professional only)
  const handleUpdateWorkStatus = async (newWorkStatus: string) => {
    if (!job) return;
    try {
      setUpdating(true);
      setError(null);
      assertApiSuccess(await api.updateJobWorkStatus(job.id, newWorkStatus), 'Failed to update work status');
      await fetchJob(true);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to update work status');
    } finally {
      setUpdating(false);
    }
  };

  // Customer Completion Confirmation
  const handleConfirmCompletion = async () => {
    if (!job) return;
    try {
      setUpdating(true);
      setError(null);
      assertApiSuccess(await api.confirmJobCompletion(job.id), 'Failed to confirm completion');
      await fetchJob(true);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to confirm completion');
    } finally {
      setUpdating(false);
    }
  };

  // Customer Payment Release (Customer only)
  const handleReleasePayment = async () => {
    if (!job || updating) return;
    const breakdown = fee
      ? `Agreed price: ₹${job.agreedPrice.toLocaleString('en-IN')}\nVaziro fee (${formatFeePercent(fee.percent)}%): ₹${fee.amount.toLocaleString('en-IN')}\nProfessional receives: ₹${fee.net.toLocaleString('en-IN')}`
      : `Agreed price: ₹${job.agreedPrice.toLocaleString('en-IN')}\nVaziro's platform fee is deducted from the professional payout; the exact fee and net payout are shown on the invoice after release.`;
    if (!window.confirm(`Release payment to the professional?\n\n${breakdown}\n\nAfter release, a refund is not automatic and would need a dispute review.`)) return;
    try {
      setUpdating(true);
      setError(null);
      const res = await api.releasePayment(job.id);
      assertApiSuccess(res, 'Failed to release payment');
      await fetchJob(true);
      setReviewModal(true); // Open review dialogue upon payment release
    } catch (err: any) {
      setError(serverErrorMessage(err, 'Failed to release payment'));
      await fetchJob(true);
    } finally {
      setUpdating(false);
    }
  };

  const handleInitiateCall = async () => {
    if (!job) return;
    try {
      setCallLoading(true);
      const res = await api.initiateMaskedCall(job.id);
      const data = assertApiSuccess<any>(res, 'Could not initiate masked call bridge.');
      setCallSession(data);
      setCallModal(true);
    } catch (err: any) {
      alert('Could not initiate masked call bridge.');
    } finally {
      setCallLoading(false);
    }
  };

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    try {
      setSubmittingDispute(true);
      assertApiSuccess(await api.raiseJobDispute(job.id, disputeReason, disputeDesc), 'Failed to submit dispute');
      setDisputeModal(false);
      await fetchJob(true);
    } catch (err: any) {
      alert('Failed to submit dispute: ' + (err.response?.data?.error?.message || err.message));
    } finally {
      setSubmittingDispute(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    try {
      setSubmittingReview(true);
      assertApiSuccess(
        await api.createReview({ jobId: job.id, rating: reviewRating, comment: reviewComment }),
        'Failed to submit review'
      );
      setReviewModal(false);
      await fetchJob(true);
    } catch (err: any) {
      alert('Failed to submit review: ' + (err.response?.data?.error?.message || err.message));
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleViewInvoice = async () => {
    if (!job || invoiceLoading) return;
    try {
      setInvoiceLoading(true);
      setInvoiceError(null);
      const res = await api.getInvoice(job.id);
      const data = assertApiSuccess<any>(res, 'Invoice could not be loaded.');
      if (!data?.invoice) {
        setInvoiceError('No invoice has been issued for this booking yet. It is issued when the payment is released.');
        return;
      }
      setInvoiceData(data);
      setInvoiceModal(true);
    } catch (err: any) {
      setInvoiceError(serverErrorMessage(err, 'Invoice could not be loaded. Please try again.'));
    } finally {
      setInvoiceLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-16 px-4 text-center">
        <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent"></div>
        <p className="mt-4 text-sm text-gray-500 font-medium">Loading service execution tracker...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-24 p-8 bg-white rounded-3xl border border-neutral-200 text-center shadow-xl space-y-4">
        <ShieldCheck className="w-12 h-12 text-black mx-auto" />
        <h2 className="text-2xl font-black text-black">Sign In Required</h2>
        <p className="text-xs text-neutral-500 leading-relaxed font-medium">
          Please sign in to view this booking and its payment details.
        </p>
        <button
          onClick={() => openAuthModal()}
          className="w-full bg-black hover:bg-neutral-800 text-white py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider shadow-md transition cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="max-w-4xl mx-auto py-16 px-4 text-center">
        <h2 className="text-xl font-bold text-gray-900">Booking could not be loaded</h2>
        <p className="mt-2 text-sm text-gray-600">{error || 'This booking may not exist, or you may not have access to it.'}</p>
        <div className="mt-4 flex justify-center gap-4">
          <button type="button" onClick={() => fetchJob()} className="font-semibold text-emerald-700 hover:underline">Try again</button>
          <Link to="/dashboard" className="font-semibold text-emerald-600 hover:underline">Return to dashboard →</Link>
        </div>
      </div>
    );
  }

  const workStageIndex = WORK_STAGES.findIndex((s) => s.key === currentWorkStatus);
  const paymentStageIndex = PAYMENT_STAGES.findIndex((s) => s.key === currentPaymentStatus);

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Top Banner: Job Title & Contract Details */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Booking #{job.id.substring(0, 8).toUpperCase()}
              </span>
              {job.paymentProtectionEnabled && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  Pay through Vaziro
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              {job.requirement?.title || 'Service Requirement'}
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Category: {job.requirement?.category?.name} • Location: {job.requirement?.city?.name || 'India'}
              {(() => {
                const req = job.requirement as any;
                const pin = typeof req?.pincode === 'string' ? req.pincode : req?.pincode?.pincode || (req?.pincodeId && req.pincodeId.length === 6 && !req.pincodeId.includes('-') ? req.pincodeId : null);
                return pin ? `, ${pin}` : '';
              })()}
            </p>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 shrink-0 text-right">
            <div className="text-[11px] text-emerald-800 font-semibold uppercase tracking-wider">Agreed price</div>
            <div className="text-2xl font-extrabold text-emerald-950 mt-0.5">
              ₹{job.agreedPrice.toLocaleString('en-IN')}
            </div>
            <div className="text-xs font-bold text-emerald-700 mt-1">
              Status: {currentWorkStatus.replace(/_/g, ' ')}
            </div>
          </div>
        </div>

        {/* Communication & Invoicing Action Bar */}
        <div className="mt-6 pt-6 border-t border-gray-100 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await api.createConversation({ jobId: job.id });
                const threadId = res.data?.data?.id;
                navigate(threadId ? `/chat?thread=${encodeURIComponent(threadId)}` : '/chat');
              } catch {
                navigate('/chat');
              }
            }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-800 transition hover:bg-gray-200"
          >
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            Message professional
          </button>

          <button
            onClick={handleInitiateCall}
            disabled={callLoading}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-800 transition hover:bg-gray-200 cursor-pointer"
          >
            <Phone className="w-4 h-4 text-blue-600" />
            {callLoading ? 'Connecting...' : 'Call safely'}
          </button>

          <button
            onClick={handleViewInvoice}
            disabled={currentPaymentStatus !== 'RELEASED'}
            title={currentPaymentStatus !== 'RELEASED' ? 'Invoice is available after payment is released' : 'View invoice'}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-800 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-gray-600" />
            {invoiceLoading ? 'Loading invoice…' : 'Invoice'}
          </button>

          {!isDisputed && currentPaymentStatus !== 'RELEASED' && (
            <button
              onClick={() => setDisputeModal(true)}
              className="ml-auto inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-semibold cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Report a problem
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded text-red-700 text-sm">
          {error}
        </div>
      )}

      {invoiceError && (
        <div role="alert" className="mb-6 p-4 bg-amber-50 border border-amber-300 rounded-2xl text-amber-900 text-xs font-semibold">
          {invoiceError}
        </div>
      )}

      {escrowMessage && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2 shadow-sm">
          <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{escrowMessage}</span>
        </div>
      )}

      {/* DISPUTED BANNER */}
      {isDisputed && (
        <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-6 shadow-sm mb-8">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-red-100 border border-red-300 flex items-center justify-center text-red-800 shrink-0">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-black text-red-950">Problem reported — payment paused</span>
                <span className="text-[10px] uppercase font-bold bg-red-200 text-red-900 px-2.5 py-0.5 rounded-full">
                  Under review
                </span>
              </div>
              <p className="text-xs text-red-800 mt-1 max-w-2xl leading-relaxed">
                {isPaymentSecured ? `You reported a problem. The ₹${job.agreedPrice.toLocaleString('en-IN')} payment is paused while Vaziro reviews the chat and details from both sides.` : 'You reported a problem. No payment has been deposited for this booking yet. Vaziro will review the details from both sides.'}
              </p>
              {job.disputeReason && (
                <div className="mt-2 text-xs text-red-900 font-semibold bg-red-100/70 p-2.5 rounded-xl">
                  Problem: {job.disputeReason}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ESCROW STATUS BANNER */}
      {job.paymentProtectionEnabled && isPaymentSecured && !isDisputed && (
        <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-black text-white rounded-2xl p-6 shadow-md mb-8 border border-emerald-800/40">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0 shadow-inner">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-white">Payment held safely by Vaziro</span>
                  <span className="text-[10px] uppercase font-bold bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-500/40">
                    {currentPaymentStatus === 'RELEASED' ? 'Paid to professional' : 'Held by Vaziro'}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  {currentPaymentStatus === 'RELEASED'
                    ? 'Payment has been released and transferred to the professional.'
                    : '₹' + Number(capturedPayment?.amount ?? job.agreedPrice).toLocaleString('en-IN') + ' is held by Vaziro. It is released only after you confirm the work is done.'}
                </p>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-white/10 text-right shrink-0">
              <span className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold block">Amount held</span>
              <span className="text-xl font-black text-white">₹{Number(capturedPayment?.amount ?? job.agreedPrice).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOMER ACTION 1: DEPOSIT ESCROW (If pending) */}
      {isCustomer && job.paymentProtectionEnabled && !isPaymentSecured && !isDisputed && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 shadow-sm mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800 shrink-0 mt-0.5">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-amber-950">Next step: deposit payment</span>
                  <span className="text-[10px] uppercase font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                    Your turn
                  </span>
                </div>
                <p className="text-xs text-amber-800 mt-1 max-w-xl leading-relaxed">
                  Deposit <strong className="font-bold text-amber-950">₹{job.agreedPrice.toLocaleString('en-IN')}</strong> through Vaziro. We hold it and release it only after you confirm the work is done.
                </p>
              </div>
            </div>

            {pendingPayment?.stage === 'paid_unverified' || paymentState === 'VERIFYING' ? (
              <div className="w-full sm:w-auto shrink-0 space-y-2">
                <button
                  type="button"
                  onClick={handleCheckPendingPayment}
                  disabled={checkingPayment}
                  className="w-full bg-black hover:bg-neutral-800 text-white font-black text-xs px-6 py-3.5 rounded-xl shadow-lg transition flex items-center justify-center gap-2 border border-black cursor-pointer disabled:opacity-60"
                >
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  {checkingPayment ? 'Checking payment status…' : 'Check payment status — do not pay again'}
                </button>
                {pendingPayment?.paymentId && (
                  <p className="text-[11px] font-semibold text-amber-900">
                    Payment reference: <span className="font-mono select-all">{pendingPayment.paymentId}</span>
                  </p>
                )}
              </div>
            ) : (
              <button
                onClick={handleDepositEscrow}
                disabled={payingEscrow}
                className="w-full sm:w-auto shrink-0 bg-black hover:bg-neutral-800 active:scale-95 text-white font-black text-xs px-6 py-3.5 rounded-xl shadow-lg hover:shadow-xl transition flex items-center justify-center gap-2 border border-black cursor-pointer disabled:opacity-60"
              >
                <CreditCard className="w-4 h-4 text-emerald-400" />
                {paymentState === 'CREATING'
                  ? 'Creating secure payment...'
                  : paymentState === 'PROCESSING'
                  ? 'Processing payment...'
                  : paymentState === 'SUCCESS'
                  ? 'Payment Successful'
                  : paymentState === 'FAILED'
                  ? 'Try payment again'
                  : pendingPayment
                  ? `Resume payment of ₹${job.agreedPrice.toLocaleString('en-IN')}`
                  : `Pay ₹${job.agreedPrice.toLocaleString('en-IN')} with Razorpay`}
              </button>
            )}
          </div>
        </div>
      )}

      {/* CUSTOMER ACTION 2: WORK COMPLETION INSPECTION & CONFIRMATION */}
      {isCustomer && currentWorkStatus === 'WORK_COMPLETED' && currentPaymentStatus !== 'RELEASED' && !isDisputed && (!job.paymentProtectionEnabled || isPaymentSecured) && (
        <div className="bg-emerald-50/80 border-2 border-emerald-500 rounded-2xl p-6 sm:p-7 shadow-md mb-8 ring-4 ring-emerald-500/10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                  Your turn
                </span>
                <h3 className="text-lg font-black text-gray-900 mt-1">
                  Has the work been completed?
                </h3>
                <p className="text-xs text-gray-600 mt-1 max-w-xl leading-relaxed">
                  The professional says the work is finished. Check it first. Release payment only if you are satisfied.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch gap-2.5 w-full md:w-auto shrink-0">
              {currentPaymentStatus === 'READY_FOR_RELEASE' ? (
                <button
                  onClick={handleReleasePayment}
                  disabled={updating}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-6 py-3 rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Release ₹{job.agreedPrice.toLocaleString('en-IN')}
                </button>
              ) : (
                <>
                  <button
                    onClick={handleConfirmCompletion}
                    disabled={updating}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-6 py-3 rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Yes, work is done
                  </button>
                  <button
                    onClick={() => setDisputeModal(true)}
                    disabled={updating}
                    className="bg-white hover:bg-red-50 text-red-700 border border-red-300 font-bold text-xs px-4 py-3 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    Not done — report problem
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CUSTOMER ACTION 3: RELEASE PAYMENT BUTTON (When confirmed and ready) */}
      {isCustomer && currentPaymentStatus === 'READY_FOR_RELEASE' && currentWorkStatus !== 'WORK_COMPLETED' && !isDisputed && (
        <div className="bg-white rounded-2xl border-2 border-emerald-500 p-6 shadow-sm mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">Ready to pay</span>
            <h4 className="text-base font-extrabold text-gray-900 mt-0.5">
              Work confirmed — release payment
            </h4>
            <p className="text-xs text-gray-500 mt-1">
              Release ₹{job.agreedPrice.toLocaleString('en-IN')} to the professional. Vaziro's fee is deducted from their payout.
            </p>
          </div>
          <button
            onClick={handleReleasePayment}
            disabled={updating}
            className="w-full sm:w-auto px-7 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            Release ₹{job.agreedPrice.toLocaleString('en-IN')}
          </button>
        </div>
      )}

      {isCustomer && currentPaymentStatus === 'RELEASED' && (
        <div className="mb-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold text-gray-900">How was the service?</h3>
            <p className="text-xs text-gray-600 mt-1">Your review helps other customers choose well.</p>
          </div>
          <button type="button" onClick={() => setReviewModal(true)} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-700">Write a review</button>
        </div>
      )}

      {/* SECTION 1: WORK EXECUTION MILESTONES (Controlled by Professional) */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-gray-900">Work progress</h2>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Live status
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              The professional updates this as work progresses.
            </p>
          </div>

          <div className="text-right self-start sm:self-auto">
            <span className="text-[10px] uppercase font-bold text-gray-400 block">Current status</span>
            <span className="text-sm font-extrabold text-emerald-700">
              {currentWorkStatus.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Work Step Progression Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {WORK_STAGES.map((step, idx) => {
            const isCompleted = workStageIndex > idx || currentWorkStatus === 'WORK_COMPLETED';
            const isCurrent = currentWorkStatus === step.key;
            const Icon = step.icon;

            return (
              <div
                key={step.key}
                className={`p-4 rounded-xl border transition-all ${
                  isCurrent
                    ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/20'
                    : isCompleted
                    ? 'border-emerald-200 bg-emerald-50/30 text-emerald-900'
                    : 'border-gray-200 bg-gray-50/40 text-gray-400 opacity-70'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isCurrent
                        ? 'bg-emerald-600 text-white'
                        : isCompleted
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`text-xs font-bold ${isCurrent ? 'text-emerald-950' : 'text-gray-900'}`}>
                    {step.label}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 leading-tight">{step.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Professional Work Advancement Controls */}
        {(isHiredProfessional || isAdmin) && (
          <div className="pt-6 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs text-gray-500 font-semibold block">Professional Actions:</span>
              <p className="text-xs text-gray-600 mt-0.5">
                Keep the customer updated by clicking your active work stage.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {currentWorkStatus === 'PREPARING' && (
                <button
                  onClick={() => handleUpdateWorkStatus('ON_THE_WAY')}
                  disabled={updating}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Truck className="w-4 h-4" />
                  Mark On The Way
                </button>
              )}

              {currentWorkStatus === 'ON_THE_WAY' && (
                <button
                  onClick={() => handleUpdateWorkStatus('WORK_STARTED')}
                  disabled={updating}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Wrench className="w-4 h-4" />
                  Mark Work Started
                </button>
              )}

              {currentWorkStatus === 'WORK_STARTED' && (
                <button
                  onClick={() => handleUpdateWorkStatus('WORK_COMPLETED')}
                  disabled={updating}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Mark Work Completed
                </button>
              )}

              {currentWorkStatus === 'WORK_COMPLETED' && (
                <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-200">
                  <Check className="w-4 h-4 text-emerald-600" />
                  Work completed. Waiting for the customer to confirm and release payment.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Customer view notice: Cannot advance work status */}
        {isCustomer && !isAdmin && (
          <div className="pt-4 border-t border-gray-100 text-xs text-gray-500 flex items-center gap-2">
            <Info className="w-4 h-4 text-gray-400 shrink-0" />
            <span>Work stages are updated in real-time by your verified service professional.</span>
          </div>
        )}
      </div>

      {/* SECTION 2: PAYMENT & ESCROW FLOW (Controlled by Customer) */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-gray-900">Payment progress</h2>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Customer Authorized
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Vaziro holds the payment until you confirm the work is done, or a problem is resolved under the Refund Policy.
            </p>
          </div>

          <div className="text-right self-start sm:self-auto">
            <span className="text-[10px] uppercase font-bold text-gray-400 block">Payment State</span>
            <span className="text-sm font-extrabold text-emerald-700">
              {currentPaymentStatus.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Payment Stage Progression */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {PAYMENT_STAGES.map((pStep, idx) => {
            const isCompleted = paymentStageIndex > idx || currentPaymentStatus === 'RELEASED';
            const isCurrent = currentPaymentStatus === pStep.key;

            return (
              <div
                key={pStep.key}
                className={`p-4 rounded-xl border transition-all ${
                  isCurrent
                    ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/20'
                    : isCompleted
                    ? 'border-emerald-200 bg-emerald-50/30 text-emerald-900'
                    : 'border-gray-200 bg-gray-50/40 text-gray-400 opacity-70'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1.5">
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : isCurrent ? (
                    <Clock className="w-4 h-4 text-emerald-600 animate-pulse shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-gray-300 flex items-center justify-center text-[10px]">
                      {idx + 1}
                    </div>
                  )}
                  <span className={`text-xs font-bold ${isCurrent ? 'text-emerald-950' : 'text-gray-900'}`}>
                    {pStep.label}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 leading-tight">{pStep.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Escrow Role Separation Callout */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 flex items-start gap-3">
          <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <div>
            <strong>Payment protection:</strong>
            {isHiredProfessional ? (
              <span className="ml-1">
                Your payment of ₹{job.agreedPrice.toLocaleString('en-IN')} is held safely by Vaziro. Once the customer confirms the work is done, it is released to your bank account.
              </span>
            ) : (
              <span className="ml-1">
                Release payment only after checking the finished service. If there is a problem, report it before releasing.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Status History Audit Log Timeline */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h3 className="text-sm font-bold text-gray-900 mb-4 uppercase tracking-wider">
          Audited Status History Log
        </h3>
        {job.statusHistory && job.statusHistory.length > 0 ? (
          <div className="space-y-3">
            {job.statusHistory.map((entry) => (
              <div key={entry.id} className="flex items-start gap-3 text-xs border-l-2 border-emerald-500 pl-3 py-1">
                <div>
                  <span className="font-bold text-gray-900">{entry.newStatus}</span>
                  {entry.reason && <p className="text-gray-600 mt-0.5">{entry.reason}</p>}
                  <span className="text-[10px] text-gray-400 mt-1 block">
                    {new Date(entry.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} (IST)
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400">Work updates will appear here.</p>
        )}
      </div>

      {/* MASKED CALLING BRIDGE MODAL */}
      {callModal && callSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 text-center">
            <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Phone className="w-7 h-7 text-emerald-600 animate-pulse" />
            </div>
            <h3 className="text-lg font-extrabold text-gray-900">Connecting Virtual Masked Bridge</h3>
            <p className="text-xs text-gray-500 mt-1">
              Your personal mobile number remains 100% private.
            </p>

            <div className="my-5 p-4 bg-gray-50 rounded-xl border border-gray-200 text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Virtual Bridge Number:</span>
                <span className="font-bold text-emerald-800">{callSession.maskedVirtualNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Provider:</span>
                <span className="font-semibold text-gray-900">Exotel / Cloud PBX</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Session ID:</span>
                <span className="font-mono text-gray-600">{callSession.providerSessionId}</span>
              </div>
            </div>

            <button
              onClick={() => setCallModal(false)}
              className="w-full py-2.5 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-bold"
            >
              Close Window
            </button>
          </div>
        </div>
      )}

      {/* DISPUTE MODAL */}
      {disputeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-gray-900">Report a problem / request refund</h3>
              <button type="button" disabled={submittingDispute} onClick={() => setDisputeModal(false)} className="cursor-pointer disabled:opacity-50" aria-label="Close"><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSubmitDispute} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">What happened?</label>
                <select
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs"
                >
                  <option value="Cancel booking / request refund">Cancel booking / request refund</option>
                  <option value="Work not completed">Work not completed / Incomplete</option>
                  <option value="Quality not as expected">Service quality not as expected</option>
                  <option value="Professional did not arrive">Professional did not arrive</option>
                  <option value="Unprofessional behavior">Unprofessional conduct</option>
                  <option value="Change of plan">Change of plan</option>
                  <option value="Refund requested">Refund requested</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Details and what you want</label>
                <textarea
                  rows={4}
                  value={disputeDesc}
                  onChange={(e) => setDisputeDesc(e.target.value)}
                  placeholder="Tell us what happened and what you want: refund, partial refund, or the professional to redo the work."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submittingDispute}
                  onClick={() => setDisputeModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingDispute}
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  {submittingDispute ? 'Sending...' : 'Send to Vaziro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VERIFIED REVIEW MODAL */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200">
            <h3 className="text-base font-bold text-gray-900 mb-1">Review Your Experience</h3>
            <p className="text-xs text-gray-500 mb-4">Rate the professional to help maintain quality on Vaziro.</p>
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= reviewRating ? 'text-amber-500 fill-amber-500' : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Feedback (optional)</label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="How was the punctuality, hygiene, and work quality?"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Skip
                </button>
                <button
                  type="submit"
                  disabled={submittingReview || reviewRating === 0}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  {submittingReview ? 'Saving...' : 'Save review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GST INVOICE MODAL */}
      {invoiceModal && invoiceData?.invoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 border-b pb-3">
              <div>
                <span className="text-xs font-bold text-emerald-700 uppercase">Tax Invoice (India)</span>
                <h3 className="text-lg font-extrabold text-gray-900">
                  {invoiceData.invoice.invoiceNumber}
                </h3>
              </div>
              <button onClick={() => setInvoiceModal(false)} className="cursor-pointer"><X className="w-5 h-5 text-gray-400" /></button>
            </div>

            <div className="text-xs text-gray-600 space-y-3">
              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-3 rounded-xl">
                <div>
                  <span className="text-gray-400 font-semibold block text-[10px]">ISSUED BY</span>
                  <span className="font-bold text-gray-900">Proanta Technologies Private Limited</span>
                  <p className="text-[11px] text-gray-500">vaziro.in{invoiceData.invoice.gstinPlatform ? ` · GSTIN ${invoiceData.invoice.gstinPlatform}` : ''}</p>
                  {(invoiceData.jobSummary?.customerName || invoiceData.jobSummary?.professionalName) && (
                    <p className="text-[11px] text-gray-500">
                      {invoiceData.jobSummary.customerName ? `Customer: ${invoiceData.jobSummary.customerName}` : ''}
                      {invoiceData.jobSummary.professionalName ? ` · Professional: ${invoiceData.jobSummary.professionalName}` : ''}
                    </p>
                  )}
                </div>
                <div>
                  <span className="text-gray-400 font-semibold block text-[10px]">JOB REFERENCE</span>
                  <span className="font-bold text-gray-900">Booking #{job.id.substring(0, 8)}</span>
                  <p className="text-[11px] text-gray-500">Date: {invoiceData.invoice.invoiceDate ? new Date(invoiceData.invoice.invoiceDate).toLocaleDateString('en-IN') : '—'} · Status: {invoiceData.invoice.status || '—'}</p>
                </div>
              </div>

              <table className="w-full text-left text-xs border border-gray-200 rounded-lg overflow-hidden">
                <thead className="bg-gray-100 text-gray-700 font-bold">
                  <tr>
                    <th className="p-2.5">Item Description</th>
                    <th className="p-2.5 text-right">Taxable (₹)</th>
                    <th className="p-2.5 text-right">GST (18%)</th>
                    <th className="p-2.5 text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {invoiceData.invoice.items?.map((item: any) => (
                    <tr key={item.id} className="border-t border-gray-100">
                      <td className="p-2.5">{item.description}</td>
                      <td className="p-2.5 text-right">₹{Number(item.unitPrice ?? 0).toLocaleString('en-IN')}</td>
                      <td className="p-2.5 text-right">{item.taxRate != null ? `${item.taxRate}%` : '—'}</td>
                      <td className="p-2.5 text-right font-bold">₹{Number(item.amount ?? 0).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span>Taxable platform fee:</span>
                  <span>₹{Number(invoiceData.invoice.taxableAmount ?? 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>CGST:</span>
                  <span>₹{Number(invoiceData.invoice.cgstAmount ?? 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>SGST:</span>
                  <span>₹{Number(invoiceData.invoice.sgstAmount ?? 0).toLocaleString('en-IN')}</span>
                </div>
                {Number(invoiceData.invoice.igstAmount) > 0 && (
                  <div className="flex justify-between text-gray-500">
                    <span>IGST:</span>
                    <span>₹{Number(invoiceData.invoice.igstAmount).toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between font-extrabold text-emerald-950 pt-1 border-t border-emerald-200">
                  <span>Platform fee + GST:</span>
                  <span>₹{(Number(invoiceData.invoice.taxableAmount ?? 0) + Number(invoiceData.invoice.cgstAmount ?? 0) + Number(invoiceData.invoice.sgstAmount ?? 0) + Number(invoiceData.invoice.igstAmount ?? 0)).toLocaleString('en-IN')}</span>
                </div>
                {invoiceData.jobSummary?.finalPrice != null && (
                  <div className="flex justify-between text-gray-600">
                    <span>Job amount:</span>
                    <span>₹{Number(invoiceData.jobSummary.finalPrice).toLocaleString('en-IN')}</span>
                  </div>
                )}
                <p className="text-[11px] text-gray-500 pt-1">
                  This invoice covers Vaziro's platform fee. The professional's own service invoice, if any, is separate.
                </p>
              </div>
            </div>

            <button
              onClick={() => setInvoiceModal(false)}
              className="mt-6 w-full py-2.5 bg-gray-900 text-white rounded-lg text-xs font-bold hover:bg-black cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobTrackerPage;
