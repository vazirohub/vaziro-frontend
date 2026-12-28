import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import {
  DetailedCreditWallet,
  ProfessionalPlan,
  CreditBatch,
  CreditLedgerItem,
  ProfessionalTransaction,
  FeaturedStatus,
} from '../types';
import { featuredSourceLabel, formatFeaturedUntil, isFeaturedActive } from '../utils/professionals';
import { useAuth } from '../context/AuthContext';
import {
  Coins,
  Check,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
  CreditCard,
  RefreshCw,
  Clock,
  Info,
  Layers,
  History,
  RotateCcw,
  ExternalLink,
  Wallet,
} from 'lucide-react';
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

/** Normalise the featured-status response, whatever nesting the API uses. */
const normalizeFeaturedStatus = (raw: any): FeaturedStatus | null => {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw.featured && typeof raw.featured === 'object' ? { ...raw, ...raw.featured } : raw;
  const plansRaw = src.plans || src.pricing || src.options;
  const plans = Array.isArray(plansRaw)
    ? plansRaw
        .map((plan: any) => ({
          days: Number(plan.days ?? plan.durationDays),
          credits: Number(plan.credits ?? plan.costCredits ?? plan.cost ?? plan.priceCredits),
        }))
        .filter((plan: any) => Number.isInteger(plan.days) && plan.days > 0 && Number.isInteger(plan.credits) && plan.credits > 0)
    : undefined;
  const orderRaw = src.featuredOrder ?? src.order ?? null;
  return {
    visibility: src.visibility ?? null,
    isFeatured: Boolean(src.isFeatured ?? src.featured ?? src.active),
    featuredUntil: src.featuredUntil ?? src.featuredExpiresAt ?? src.expiresAt ?? null,
    featuredOrder: orderRaw == null || orderRaw === '' ? null : Number(orderRaw),
    featuredSource: src.featuredSource ?? src.source ?? null,
    balance: src.balance ?? src.creditBalance ?? null,
    plans: plans && plans.length ? plans : undefined,
  };
};

export const CreditsWalletPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const plansSectionRef = useRef<HTMLDivElement>(null);

  const [wallet, setWallet] = useState<DetailedCreditWallet | null>(null);
  const [plans, setPlans] = useState<ProfessionalPlan[]>([]);
  const [batches, setBatches] = useState<CreditBatch[]>([]);
  const [ledger, setLedger] = useState<CreditLedgerItem[]>([]);
  const [transactions, setTransactions] = useState<ProfessionalTransaction[]>([]);
  const [activeTab, setActiveTab] = useState<'plans' | 'transactions' | 'batches' | 'ledger'>('plans');
  const [transactionFilter, setTransactionFilter] = useState<'ALL' | 'CREDIT' | 'PAYMENT' | 'REFUND'>('ALL');
  const [loading, setLoading] = useState(true);
  const [purchasingPlan, setPurchasingPlan] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [featuredStatus, setFeaturedStatus] = useState<FeaturedStatus | null>(null);
  const [featuredError, setFeaturedError] = useState<string | null>(null);
  const [selectedFeaturedDays, setSelectedFeaturedDays] = useState<number | null>(null);
  const [buyingFeatured, setBuyingFeatured] = useState(false);
  const [featuredMessage, setFeaturedMessage] = useState<string | null>(null);
  const [loadErrors, setLoadErrors] = useState<Record<string, string>>({});
  const [walletLoaded, setWalletLoaded] = useState(false);
  const purchasingRef = useRef(false);
  const buyingFeaturedRef = useRef(false);
  const fetchSeqRef = useRef(0);

  const isProfessional = user?.roles?.includes('PROFESSIONAL');
  const isAdmin = user?.roles?.some((r) => ['ADMIN', 'SUPER_ADMIN'].includes(r));

  const fetchData = async () => {
    if (!isAuthenticated || (!isProfessional && !isAdmin)) {
      setLoading(false);
      return;
    }
    const seq = ++fetchSeqRef.current;
    setLoading(true);
    const errors: Record<string, string> = {};
    const settle = async <T,>(key: string, promise: Promise<any>, fallback: string): Promise<T | null> => {
      try {
        const res = await promise;
        return assertApiSuccess<T>(res, fallback);
      } catch (err: any) {
        errors[key] = serverErrorMessage(err, fallback);
        return null;
      }
    };
    const [walletData, plansData, batchesData, ledgerData, txData, featuredData] = await Promise.all([
      settle<any>('wallet', api.getCreditWallet(), 'Your credit balance could not be loaded.'),
      settle<any>('plans', api.getCreditPlans(), 'Credit plans could not be loaded.'),
      settle<any>('batches', api.getCreditBatches(), 'Credit batches could not be loaded.'),
      settle<any>('ledger', api.getCreditLedger(), 'Credit ledger could not be loaded.'),
      settle<any>('transactions', api.getProfessionalTransactions(), 'Transaction history could not be loaded.'),
      isProfessional
        ? settle<any>('featured', api.getFeaturedStatus(), 'Featured status could not be loaded.')
        : Promise.resolve(null),
    ]);
    if (seq !== fetchSeqRef.current) return;
    if (walletData) {
      setWallet(walletData);
      setWalletLoaded(true);
    }
    if (Array.isArray(plansData)) {
      setPlans(plansData.filter((plan: any) => plan.isActive !== false && Number(plan.price) > 0 && Number(plan.totalCredits) > 0));
    }
    if (Array.isArray(batchesData)) setBatches(batchesData);
    if (Array.isArray(ledgerData)) setLedger(ledgerData);
    if (Array.isArray(txData?.transactions)) setTransactions(txData.transactions);
    if (featuredData) {
      setFeaturedStatus(normalizeFeaturedStatus(featuredData));
      setFeaturedError(null);
    } else if (isProfessional) {
      setFeaturedError(errors.featured || 'Featured status could not be loaded.');
    }
    setLoadErrors(errors);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id]);

  // Featured pricing comes from the API only; no purchasable fallback plans.
  const featuredPlans = featuredStatus?.plans ?? [];
  const featuredUnavailableReason = featuredError
    ? 'Featured plans could not be loaded. Please refresh before buying.'
    : featuredStatus && featuredPlans.length === 0
    ? 'Featured plans are not available right now.'
    : featuredStatus?.visibility && featuredStatus.visibility !== 'PUBLIC'
    ? 'Make your profile public before buying Featured placement.'
    : null;

  const balance = wallet?.balance ?? 0;

  const scrollToCreditPlans = () => {
    setActiveTab('plans');
    setTimeout(() => plansSectionRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  const handleBuyFeatured = async (days: number, credits: number) => {
    if (buyingFeaturedRef.current || featuredUnavailableReason) return;
    const plan = featuredPlans.find((item) => item.days === days);
    if (!plan || plan.credits !== credits) {
      setFeaturedMessage('Featured pricing has changed. Please refresh and choose again.');
      return;
    }
    if (!walletLoaded) {
      setFeaturedMessage('Your credit balance could not be loaded. Please refresh before buying.');
      return;
    }
    if (balance < credits) {
      setFeaturedMessage('You do not have enough credits for this plan. Buy credits first, then come back to Get Featured.');
      return;
    }
    buyingFeaturedRef.current = true;
    try {
      setBuyingFeatured(true);
      setFeaturedMessage(null);
      const res = await api.buyFeatured(days);
      const data = assertApiSuccess<any>(res, 'Could not buy Featured. Please try again.');
      const next = normalizeFeaturedStatus(data);
      if (next) setFeaturedStatus(next);
      setSelectedFeaturedDays(null);
      const spent = Number(data?.creditsSpent ?? credits);
      setFeaturedMessage(
        `You are now Featured${next?.featuredUntil ? ` until ${formatFeaturedUntil(next.featuredUntil)}` : ''}. ${spent} credits were used.`
      );
      await fetchData();
    } catch (err: any) {
      const serverMessage = serverErrorMessage(err, '');
      if (/insufficient|not enough|low balance/i.test(serverMessage)) {
        setFeaturedMessage('You do not have enough credits for this plan. Buy credits first, then come back to Get Featured.');
      } else {
        setFeaturedMessage(serverMessage || 'Could not buy Featured. Please try again.');
      }
      await fetchData();
    } finally {
      buyingFeaturedRef.current = false;
      setBuyingFeatured(false);
    }
  };

  const handlePurchase = async (plan: ProfessionalPlan) => {
    if (!isAuthenticated) {
      openAuthModal('PROFESSIONAL');
      return;
    }
    if (purchasingRef.current) return;
    const existingPending = loadPendingPayment('credits', plan.id);
    if (existingPending?.stage === 'paid_unverified') {
      setMessage(
        `A previous payment for ${plan.name} is still being confirmed (reference ${existingPending.paymentId || existingPending.orderId}). Please do not pay again — refresh your credits in a few minutes or contact support.`
      );
      return;
    }
    purchasingRef.current = true;
    let paidResponse: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string } | null = null;
    try {
      setPurchasingPlan(plan.id);
      setMessage(null);

      let order: ReturnType<typeof validateOrder>;
      let userInfo: any = null;
      if (existingPending && Math.abs(existingPending.amountInr - plan.price) <= 0.01) {
        order = validateOrder(
          { orderId: existingPending.orderId, keyId: existingPending.keyId, amount: Math.round(existingPending.amountInr * 100), amountInr: existingPending.amountInr, currency: 'INR' },
          plan.price
        );
      } else {
        const orderRes = await api.createCreditOrder(plan.id, newIdempotencyKey('credits', plan.id));
        const orderData = assertApiSuccess<any>(orderRes, 'Could not initiate payment order.');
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
        name: 'Vaziro™ Professional Plan',
        description: `${plan.name} Plan — ${plan.totalCredits} Credits (${plan.visibilityTier} Visibility)`,
        prefill: {
          name: userInfo?.name || `${user?.firstName} ${user?.lastName}`,
          email: userInfo?.email || user?.email,
          contact: userInfo?.phone || user?.phone,
        },
      });

      savePendingPayment({
        kind: 'credits', entityId: plan.id, orderId: paidResponse.razorpay_order_id, keyId: order.keyId,
        amountInr: order.amountInr, paymentId: paidResponse.razorpay_payment_id,
        stage: 'paid_unverified', createdAt: Date.now(),
      });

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
      navigate(
        `/payment/success?paymentId=${encodeURIComponent(paidResponse.razorpay_payment_id)}&orderId=${encodeURIComponent(paidResponse.razorpay_order_id)}&amount=${order.amountInr}&planName=${encodeURIComponent(plan.name)}&type=credits`
      );
    } catch (err: any) {
      if (paidResponse) {
        setMessage(
          `Payment received by Razorpay (reference ${paidResponse.razorpay_payment_id}), but confirmation is pending. Please do not pay again; refresh your credits after a few minutes or contact support.`
        );
      } else if (err instanceof RazorpayCheckoutError && err.kind === 'dismissed') {
        setMessage('Payment window closed before payment was completed. No payment was taken.');
      } else if (err instanceof RazorpayCheckoutError && err.kind === 'failed') {
        setMessage(`${err.message} If money was debited for this failed attempt, your bank usually reverses it automatically within 5–7 business days.`);
      } else {
        setMessage(serverErrorMessage(err, 'Failed to complete credit purchase'));
      }
    } finally {
      purchasingRef.current = false;
      setPurchasingPlan(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto py-16 px-4 text-center">
        <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent"></div>
        <p className="mt-4 text-sm text-gray-500 font-medium">Loading credits...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-24 p-8 bg-white rounded-3xl border border-neutral-200 text-center shadow-xl space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <Coins className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-black text-black">Sign In to View Wallet</h2>
        <p className="text-xs text-neutral-500 leading-relaxed font-medium">
          Please sign in to view your real-time credit balance, batch validity, and choose a Vaziro Professional Plan.
        </p>
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={() => openAuthModal('PROFESSIONAL', undefined, 'LOGIN')}
            className="flex-1 bg-black hover:bg-neutral-800 text-white py-3 rounded-2xl font-black text-xs uppercase tracking-wider shadow-md transition cursor-pointer"
          >
            Sign In
          </button>
          <button
            onClick={() => openAuthModal('PROFESSIONAL', undefined, 'SIGNUP')}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-2xl font-black text-xs uppercase tracking-wider shadow-md transition cursor-pointer"
          >
            Register as Pro
          </button>
        </div>
      </div>
    );
  }

  // Customers should NEVER see credit wallets, packs, or pricing
  if (user && !isProfessional && !isAdmin) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 bg-white rounded-3xl border border-neutral-200 text-center shadow-xl space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Customer Account
          </span>
          <h1 className="text-2xl font-black text-black tracking-tight mt-3">
            Posting a request is free
          </h1>
          <p className="text-xs text-neutral-500 mt-2 leading-relaxed font-medium">
            Credits are only for <strong>professionals</strong> who send prices. As a customer, posting a request and receiving prices is free. Optional boost or payment-protection charges apply only if you choose them.
          </p>
        </div>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/post-requirement"
            className="w-full sm:w-auto bg-black hover:bg-neutral-800 text-white px-6 py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider shadow-md transition"
          >
            Post a request — free
          </Link>
          <Link
            to="/dashboard"
            className="w-full sm:w-auto bg-neutral-100 hover:bg-neutral-200 text-neutral-800 px-6 py-3.5 rounded-2xl font-bold text-xs transition"
          >
            My requests
          </Link>
        </div>
      </div>
    );
  }

  const creditValue = wallet?.creditValueInr ?? balance * 10;
  const purchased = wallet?.purchasedCredits ?? 0;
  const bonus = wallet?.bonusCredits ?? 0;
  const expiringSoon = wallet?.creditsExpiringSoon ?? wallet?.expiringCredits90Days ?? wallet?.expiringCredits30Days ?? 0;
  const tier = wallet?.visibilityTier ?? 'STANDARD';

  const getTransactionCategory = (tx: ProfessionalTransaction): 'CREDIT' | 'PAYMENT' | 'REFUND' => {
    if (tx.category) return tx.category;
    if (tx.type.includes('REFUND')) return 'REFUND';
    if (tx.type.includes('PAYMENT') || tx.type.includes('TRANSFER')) return 'PAYMENT';
    return 'CREDIT';
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (transactionFilter === 'ALL') return true;
    const cat = getTransactionCategory(tx);
    return cat === transactionFilter;
  });

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Credits
            </h1>
            <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              {tier} Visibility
            </span>
          </div>
          <p className="text-xs sm:text-sm text-gray-500">
            1 Credit = ₹10. Application credits are restored to your wallet if the customer hires another professional or the requirement expires or is cancelled.
          </p>
        </div>
        <button
          onClick={fetchData}
          className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {message && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm font-semibold flex items-center gap-2">
          <Check className="w-5 h-5 text-emerald-600" />
          {message}
        </div>
      )}

      {Object.keys(loadErrors).length > 0 && (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          <p>Some wallet information could not be loaded. Balances or lists below may be incomplete — this is not the same as zero or empty.</p>
          <ul className="mt-1 list-disc pl-5 text-xs font-medium">
            {Object.values(loadErrors).map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
          <button type="button" onClick={fetchData} className="mt-3 rounded-lg bg-black px-3 py-1.5 text-xs font-bold text-white cursor-pointer">
            Try again
          </button>
        </div>
      )}

      {/* Quick Action Navigation Bar */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 mb-8 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-300 font-medium">Your Credits</div>
            <div className="text-sm font-bold text-white">
              {balance} Credits (₹{creditValue.toLocaleString('en-IN')} Value)
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setActiveTab('plans');
              setTimeout(() => {
                plansSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              }, 100);
            }}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5" />
            Buy Credits
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('transactions')}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold uppercase tracking-wider transition border border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            History
          </button>
        </div>
      </div>

      {/* Real-time Credit Wallet Breakdown (Core Metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {/* Metric 1: Available Credits & Value */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-5 text-white shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-emerald-100 text-xs font-bold uppercase tracking-wider mb-2">
              <span>Available Credits</span>
              <Coins className="w-5 h-5" />
            </div>
            <div className="text-3xl font-black">
              {balance} <span className="text-sm font-normal text-emerald-100">Credits</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-emerald-500/40 text-xs text-emerald-100 flex justify-between items-center">
            <span className="font-semibold">Value: ₹{creditValue.toLocaleString('en-IN')}</span>
            <span>{purchased} Base • {bonus} Bonus</span>
          </div>
        </div>

        {/* Metric 2: Expiring in 90 days */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Expiring in 90 days</span>
              <Clock className={`w-4 h-4 ${expiringSoon > 0 ? 'text-amber-500' : 'text-gray-400'}`} />
            </div>
            <div className={`text-3xl font-extrabold ${expiringSoon > 0 ? 'text-amber-600' : 'text-gray-900'}`}>
              {expiringSoon} <span className="text-xs text-gray-500 font-normal">Credits</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100 text-[11px] text-gray-500">
            {wallet?.nextExpiryDate ? (
              <span>Next expiry: {new Date(wallet.nextExpiryDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            ) : (
              <span>No credits expiring soon</span>
            )}
          </div>
        </div>

        {/* Metric 3: Visibility Status */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Visibility Status</span>
              <Sparkles className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-gray-900 capitalize">
              {tier.toLowerCase().replace(/_/g, ' ')}
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100 text-[11px] text-gray-500">
            Directory ranking & algorithm priority for new leads.
          </div>
        </div>
      </div>


      {/* Get Featured — promoted listing bought with credits */}
      {isProfessional && (
        <section className="mb-8 rounded-3xl border border-amber-300 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm sm:p-6" aria-label="Get Featured">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-gray-900">
                <Sparkles className="h-5 w-5 text-amber-500" /> Get Featured
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-gray-600 sm:text-sm">
                Show first on the home page and Find Professionals with a yellow Featured badge.
                Featured is a promoted listing — it does not change your verification, rating or reviews.
              </p>
            </div>
            <div className="shrink-0 rounded-2xl bg-white px-4 py-3 text-left ring-1 ring-amber-200 sm:text-right">
              {isFeaturedActive(featuredStatus) ? (
                <>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-900 ring-1 ring-inset ring-amber-300">
                    <Sparkles className="h-3 w-3" /> Featured
                  </span>
                  <p className="mt-1.5 text-xs font-bold text-gray-800">
                    Until {formatFeaturedUntil(featuredStatus?.featuredUntil) || '—'}
                  </p>
                  {featuredSourceLabel(featuredStatus?.featuredSource) && (
                    <p className="text-[11px] text-gray-500">{featuredSourceLabel(featuredStatus?.featuredSource)}</p>
                  )}
                </>
              ) : (
                <>
                  <p className="text-xs font-black text-gray-800">Not featured yet</p>
                  <p className="mt-0.5 text-[11px] text-gray-500">Your balance: {balance} credits</p>
                </>
              )}
            </div>
          </div>

          {featuredUnavailableReason && (
            <p className="mt-3 rounded-xl bg-amber-100/70 px-3.5 py-2.5 text-xs font-semibold text-amber-900">{featuredUnavailableReason}</p>
          )}
          {featuredMessage && (
            <p className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200">{featuredMessage}</p>
          )}

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {featuredPlans.map((plan) => {
              const selected = selectedFeaturedDays === plan.days;
              const enough = balance >= plan.credits;
              return (
                <button
                  key={plan.days}
                  type="button"
                  disabled={Boolean(featuredUnavailableReason) || buyingFeatured}
                  onClick={() => { setSelectedFeaturedDays(selected ? null : plan.days); setFeaturedMessage(null); }}
                  aria-pressed={selected}
                  className={`rounded-2xl border-2 bg-white p-4 text-left transition cursor-pointer ${
                    selected ? 'border-amber-400 ring-4 ring-amber-400/15' : 'border-gray-200 hover:border-amber-300'
                  }`}
                >
                  <span className="block text-base font-black text-gray-900">{plan.days} days</span>
                  <span className="mt-1 block text-2xl font-black text-amber-700">
                    {plan.credits} <span className="text-xs font-bold text-gray-500">credits</span>
                  </span>
                  <span className="mt-1 block text-[11px] font-semibold text-gray-500">
                    {enough ? `Balance after: ${balance - plan.credits} credits` : `Need ${plan.credits - balance} more credits`}
                  </span>
                  {plan.days === 30 && (
                    <span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-amber-900">Best value</span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedFeaturedDays != null && (() => {
            const plan = featuredPlans.find((item) => item.days === selectedFeaturedDays)!;
            const enough = balance >= plan.credits;
            return (
              <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-amber-200 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-gray-800">
                  {enough ? (
                    <>
                      Use <strong>{plan.credits} credits</strong> to be Featured for <strong>{plan.days} days</strong>?
                      <span className="block text-xs font-medium text-gray-500">
                        Credits are deducted from your balance ({balance} → {balance - plan.credits}).
                        {isFeaturedActive(featuredStatus) && featuredStatus?.featuredUntil
                          ? ` This extends your current expiry (${formatFeaturedUntil(featuredStatus.featuredUntil)}) by ${plan.days} days.`
                          : ` Featured starts today and runs for ${plan.days} days.`}
                      </span>
                    </>
                  ) : (
                    <>
                      You need <strong>{plan.credits - balance} more credits</strong> for {plan.days} days Featured.
                      <span className="block text-xs font-medium text-gray-500">Buy credits first, then choose this plan again.</span>
                    </>
                  )}
                </p>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedFeaturedDays(null)}
                    className="min-h-11 rounded-xl border border-gray-300 px-4 text-xs font-bold text-gray-800 hover:bg-gray-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  {enough ? (
                    <button
                      type="button"
                      disabled={buyingFeatured}
                      onClick={() => handleBuyFeatured(plan.days, plan.credits)}
                      className="min-h-11 rounded-xl bg-amber-500 px-5 text-xs font-black uppercase tracking-wide text-white shadow-sm transition hover:bg-amber-600 disabled:opacity-50 cursor-pointer"
                    >
                      {buyingFeatured ? 'Buying…' : `Confirm — ${plan.credits} credits`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={scrollToCreditPlans}
                      className="min-h-11 rounded-xl bg-emerald-600 px-5 text-xs font-black uppercase tracking-wide text-white shadow-sm transition hover:bg-emerald-700 cursor-pointer"
                    >
                      Buy credits
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 mb-8 pb-3 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('plans')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
            activeTab === 'plans'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          Vaziro Professional Plans
        </button>

        <button
          onClick={() => setActiveTab('transactions')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
            activeTab === 'transactions'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          <History className="w-4 h-4" />
          History ({transactions.length})
        </button>

        <button
          onClick={() => setActiveTab('batches')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
            activeTab === 'batches'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          <Layers className="w-4 h-4" />
          Credit Batches ({batches.length})
        </button>

        <button
          onClick={() => setActiveTab('ledger')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
            activeTab === 'ledger'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          <Clock className="w-4 h-4" />
          Audit Ledger
        </button>
      </div>

      {/* TAB 1: 5 VAZIRO PROFESSIONAL PLANS */}
      {activeTab === 'plans' && (
        <div ref={plansSectionRef}>
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">
              Choose Your Vaziro Professional Plan
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Select a plan that fits your business volume. 1 Credit = ₹10. Purchased credits are valid for 90 days; see the Refund Policy for unused-credit refunds.
            </p>
          </div>

          {plans.length === 0 && (
            <div className="mb-8 rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
              <p className="text-sm font-bold text-gray-800">
                {loadErrors.plans ? 'Credit plans could not be loaded.' : 'No credit plans are available right now.'}
              </p>
              <p className="mt-1 text-xs text-gray-500">Plans are shown only when loaded from Vaziro — please refresh before buying.</p>
              <button type="button" onClick={fetchData} className="mt-4 rounded-xl bg-black px-4 py-2 text-xs font-bold text-white cursor-pointer">Try again</button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
            {plans.map((plan) => {
              const isPopular = plan.isPopular || plan.slug === 'popular' || plan.price === 500;
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-5 flex flex-col justify-between transition relative ${
                    isPopular
                      ? 'bg-white border-2 border-emerald-600 shadow-xl ring-4 ring-emerald-500/10 scale-[1.02]'
                      : 'bg-white border border-gray-200 shadow-sm hover:border-gray-300'
                  }`}
                >
                  {isPopular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider py-0.5 px-2.5 rounded-full shadow-sm">
                      POPULAR
                    </div>
                  )}

                  <div>
                    <h3 className="font-black text-gray-900 text-base">{plan.name}</h3>
                    <div className="my-3">
                      <span className="text-3xl font-black text-gray-900">
                        ₹{plan.price.toLocaleString('en-IN')}
                      </span>
                    </div>

                    {/* Credit Breakdown Badge */}
                    <div className="p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl text-center mb-3">
                      <span className="text-xl font-black text-emerald-950 block">{plan.totalCredits}</span>
                      <span className="text-[10px] text-emerald-800 font-semibold block">
                        {plan.baseCredits} Base + {plan.bonusCredits} Bonus Credits
                      </span>
                    </div>

                    {/* Visibility Tier */}
                    <div className="mb-4 text-center">
                      <span className="inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-gray-100 text-gray-700">
                        {plan.visibilityTier} Visibility
                      </span>
                    </div>

                    <ul className="space-y-1.5 text-xs text-gray-600 mb-5">
                      <li className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Quote on verified jobs</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Chat & masked calls</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>90-Day Validity</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Credits restored if not hired</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    onClick={() => handlePurchase(plan)}
                    disabled={purchasingPlan !== null}
                    className={`w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition shadow-sm cursor-pointer ${
                      isPopular
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-gray-900 hover:bg-black text-white'
                    }`}
                  >
                    {purchasingPlan === plan.id ? 'Processing...' : `Get ${plan.name}`}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-2xl p-4 text-xs text-emerald-900 flex items-start gap-3">
            <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p>
              <strong>Application credits:</strong> When you submit a quotation, credits are deducted. If the customer hires another professional, or if the requirement expires or is cancelled without hiring you, those application credits are restored to your wallet (credit restore, not a cash refund). Cash refunds for unused purchased credits follow the Refund Policy.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: TRANSACTION HISTORY */}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-gray-900">Complete Financial & Credit History</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Transparent records of all plan purchases, application credit debits, automated refunds, and escrow payments.
              </p>
            </div>

            {/* Sub-Filters */}
            <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl self-start sm:self-auto overflow-x-auto">
              {(['ALL', 'CREDIT', 'PAYMENT', 'REFUND'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setTransactionFilter(filter)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    transactionFilter === filter
                      ? 'bg-white text-gray-900 shadow-xs'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {filter === 'ALL'
                    ? 'All'
                    : filter === 'CREDIT'
                    ? 'Credits'
                    : filter === 'PAYMENT'
                    ? 'Payments'
                    : 'Refunds'}
                </button>
              ))}
            </div>
          </div>

          {filteredTransactions.length > 0 ? (
            <div className="space-y-3">
              {filteredTransactions.map((tx) => {
                const isCredit = tx.direction === 'CREDIT';
                const cat = getTransactionCategory(tx);
                const title = tx.displayType || tx.title || tx.type.replace(/_/g, ' ');
                const desc = tx.description || tx.reason || '';
                const reqTitle = tx.requirement?.title || tx.metadata?.requirementTitle;
                const reqId = tx.requirement?.id || tx.metadata?.requirementId;
                const amountFormatted = tx.amount;

                return (
                  <div
                    key={tx.id}
                    className="p-4 rounded-xl border border-gray-100 hover:border-gray-200 hover:bg-slate-50/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          cat === 'REFUND'
                            ? 'bg-blue-50 text-blue-600 border border-blue-200'
                            : isCredit
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                            : 'bg-gray-100 text-gray-700 border border-gray-200'
                        }`}
                      >
                        {cat === 'REFUND' ? (
                          <RotateCcw className="w-4 h-4" />
                        ) : isCredit ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-gray-900 text-xs sm:text-sm">
                            {title}
                          </span>
                          <span
                            className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              cat === 'REFUND'
                                ? 'bg-blue-100 text-blue-800'
                                : isCredit
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {cat}
                          </span>
                        </div>

                        {desc && (
                          <p className="text-xs text-gray-600 mt-1 leading-relaxed">{desc}</p>
                        )}

                        {reqTitle && (
                          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-700">
                            <span className="text-gray-400">Requirement:</span>
                            {reqId ? (
                              <Link
                                to={`/requirements/${reqId}`}
                                className="font-semibold hover:underline inline-flex items-center gap-1"
                              >
                                {reqTitle}
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            ) : (
                              <span className="font-medium">{reqTitle}</span>
                            )}
                          </div>
                        )}

                        <div className="mt-1 text-[11px] text-gray-400 flex items-center gap-2">
                          <span>
                            {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {tx.balanceAfter !== undefined && tx.balanceAfter !== null && (
                            <>
                              <span>•</span>
                              <span>Balance: {tx.balanceAfter} cr</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Amount & Direction Badge */}
                    <div className="sm:text-right shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 flex sm:flex-col items-center sm:items-end justify-between">
                      <span
                        className={`text-sm sm:text-base font-black px-2.5 py-1 rounded-lg ${
                          isCredit
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-gray-900 text-white'
                        }`}
                      >
                        {amountFormatted}
                      </span>
                      {tx.status && (
                        <span className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mt-1">
                          {tx.status.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-400">
              <History className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p className="text-sm font-semibold text-gray-700">{loadErrors.transactions ? 'Transaction history could not be loaded' : 'No transactions match this filter'}</p>
              <p className="text-xs text-gray-400 mt-1">
                Your credits debited for applications and subsequent refunds will appear here.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CREDIT BATCHES */}
      {activeTab === 'batches' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900">Active Credit Batches</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                FIFO consumption tracking. Each batch maintains an independent 90-day validity clock.
              </p>
            </div>
            <span className="text-xs text-gray-400">{batches.length} Batches</span>
          </div>

          {batches && batches.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {batches.map((batch) => {
                const totalInit = batch.initialPurchasedCredits + batch.initialBonusCredits;
                const totalRem = batch.remainingPurchasedCredits + batch.remainingBonusCredits;
                return (
                  <div key={batch.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 text-sm">
                          {batch.planPurchase?.plan?.name || 'Professional Plan Batch'}
                        </span>
                        <span
                          className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            batch.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : batch.status === 'REFUND_PENDING'
                              ? 'bg-amber-100 text-amber-800'
                              : batch.status === 'REFUNDED'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {batch.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="text-gray-500 mt-1 flex flex-wrap items-center gap-3 text-[11px]">
                        <span>Granted: {new Date(batch.grantedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        <span>•</span>
                        <span>Expires: {new Date(batch.expiresAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        {batch.refundAmountPaise > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-700 font-semibold">
                              Refund: ₹{(batch.refundAmountPaise / 100).toLocaleString('en-IN')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-right">
                      <div>
                        <span className="text-gray-400 text-[10px] uppercase font-bold block">Remaining</span>
                        <span className="font-black text-sm text-gray-900">
                          {totalRem} / {totalInit} cr
                        </span>
                        <span className="text-[10px] text-gray-400 block">
                          ({batch.remainingPurchasedCredits} base, {batch.remainingBonusCredits} bonus)
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-gray-400">
              {loadErrors.batches ? 'Credit batches could not be loaded. Please refresh.' : 'No credit batches found. Purchase a Professional Plan above to activate your first batch!'}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: AUDIT LEDGER */}
      {activeTab === 'ledger' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900">Credit Audit Ledger</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Every application debit, plan purchase, and cancellation refund is immutably recorded.
              </p>
            </div>
            <span className="text-xs text-gray-400">Audited Immutable Log</span>
          </div>

          {ledger && ledger.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {ledger.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-gray-900 block">{item.transactionType.replace(/_/g, ' ')}</span>
                    <p className="text-gray-500 mt-0.5 text-[11px]">{item.reason || 'Credit transaction recorded'}</p>
                    <span className="text-[10px] text-gray-400">
                      {new Date(item.createdAt).toLocaleDateString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div className="text-right">
                    <span
                      className={`font-extrabold text-sm ${
                        item.amount > 0 ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      {item.amount > 0 ? `+${item.amount}` : item.amount} cr
                    </span>
                    <span className="text-[11px] text-gray-400 block mt-0.5">
                      Balance: {item.balanceAfter} cr
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500 py-4 text-center">{loadErrors.ledger ? 'Credit ledger could not be loaded. Please refresh.' : 'No ledger records found yet.'}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default CreditsWalletPage;
