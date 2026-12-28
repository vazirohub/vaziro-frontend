import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Briefcase,
  Coins,
} from 'lucide-react';

export const PaymentSuccessPage: React.FC = () => {
  const [searchParams] = useSearchParams();

  const paymentId = searchParams.get('paymentId') || searchParams.get('razorpay_payment_id');
  const orderId = searchParams.get('orderId') || searchParams.get('razorpay_order_id');
  const amount = searchParams.get('amount');
  const jobId = searchParams.get('jobId');
  const planName = searchParams.get('planName');
  const type = searchParams.get('type') || (jobId ? 'job' : planName ? 'credits' : 'service');

  if (!paymentId && !orderId) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">No payment reference found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This page opens after checkout. If you just paid, check your booking or dashboard for the updated status.
        </p>
        <Link to="/dashboard" className="mt-6 rounded-full bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700">
          Go to my dashboard
        </Link>
      </div>
    );
  }

  const currentDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="min-h-[85vh] bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Success Card */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
          {/* Header Banner */}
          <div className="bg-emerald-600 px-6 py-10 sm:p-12 text-center text-white relative">
            <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm ring-8 ring-white/10">
              <CheckCircle2 className="w-10 h-10 text-white" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-700/60 text-emerald-100 text-xs font-bold tracking-wide uppercase mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              <span>Payment reference received</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Payment submitted
            </h1>
            <p className="mt-2 text-sm text-emerald-100 max-w-md mx-auto">
              Please check your booking or dashboard to confirm the final payment status.
            </p>
          </div>

          {/* Payment Summary Body */}
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div>
                <p className="text-xs text-slate-500 font-medium">Amount shown at checkout</p>
                <p className="text-3xl font-black text-slate-900 mt-0.5">{amount ? `₹${amount}` : '—'}</p>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                  SUBMITTED
                </span>
                <p className="text-[11px] text-slate-400 mt-1">{currentDate}</p>
              </div>
            </div>

            {/* Transaction Ledger Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 text-xs">
              <div className="flex justify-between py-3 px-4 bg-white">
                <span className="text-slate-500 font-medium">Payment reference</span>
                <span className="font-mono font-bold text-slate-900 select-all">{paymentId || '—'}</span>
              </div>
              <div className="flex justify-between py-3 px-4 bg-white">
                <span className="text-slate-500 font-medium">Order reference</span>
                <span className="font-mono font-bold text-slate-900 select-all">{orderId || '—'}</span>
              </div>
              <div className="flex justify-between py-3 px-4 bg-white">
                <span className="text-slate-500 font-medium">Payment Purpose</span>
                <span className="font-bold text-slate-900 capitalize">
                  {type === 'job'
                    ? 'Booking payment held by Vaziro'
                    : type === 'credits'
                    ? `Professional credits (${planName || 'Plan'})`
                    : 'Vaziro service payment'}
                </span>
              </div>
              <div className="flex justify-between py-3 px-4 bg-white">
                <span className="text-slate-500 font-medium">Paid through</span>
                <span className="font-bold text-slate-900">Razorpay (UPI, cards or net banking)</span>
              </div>
              <div className="flex justify-between py-3 px-4 bg-white">
                <span className="text-slate-500 font-medium">Next step</span>
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Check booking status
                </span>
              </div>
            </div>

            {/* Escrow Notice if Job */}
            {type === 'job' && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Check dashboard for confirmed status</p>
                  <p className="mt-0.5 text-emerald-800">
                    Once confirmed, Vaziro holds this payment safely. The professional is paid after you confirm the work is done and release the payment.
                  </p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              {jobId ? (
                <Link
                  to={`/jobs/${jobId}`}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3.5 px-5 rounded-xl shadow-md transition flex items-center justify-center gap-2"
                >
                  <Briefcase className="w-4 h-4" />
                  <span>Open my booking</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : type === 'credits' ? (
                <Link
                  to="/credits"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3.5 px-5 rounded-xl shadow-md transition flex items-center justify-center gap-2"
                >
                  <Coins className="w-4 h-4" />
                  <span>View my credits</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link
                  to="/dashboard"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3.5 px-5 rounded-xl shadow-md transition flex items-center justify-center gap-2"
                >
                  <span>Go to my dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}

              <Link
                to="/dashboard"
                className="bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs py-3.5 px-5 rounded-xl border border-slate-200 shadow-sm transition text-center"
              >
                My dashboard
              </Link>
            </div>
          </div>
        </div>

        {/* Footer Support Info */}
        <p className="text-center text-xs text-slate-400 mt-6">
          Need help with this payment? Contact Vaziro support at{' '}
          <a href="mailto:support@vaziro.in" className="text-slate-600 underline font-medium">
            support@vaziro.in
          </a>
        </p>
      </div>
    </div>
  );
};
