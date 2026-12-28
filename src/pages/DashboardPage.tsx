import React, { useState, useEffect } from 'react';
import { UserAvatar } from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  Requirement,
  Job,
  DetailedCreditWallet,
  Quotation,
} from '../types';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  Briefcase,
  Coins,
  PlusCircle,
  ChevronRight,
  User as UserIcon,
  Search,
  CreditCard,
  History,
  ArrowUpRight,
  ArrowRight,
  FileText,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { ProfileVerificationCard } from '../components/ProfileVerificationCard';
import { ProfileStrengthCard } from '../components/ProfileStrengthCard';
import { TrustScoreCard } from '../components/TrustScoreCard';
import { MarketplaceWorkflow } from '../components/MarketplaceWorkflow';
import { ProfileStrengthResult, TrustScoreResult } from '../types';

export const DashboardPage: React.FC = () => {
  const { user, openAuthModal } = useAuth();
  const [searchParams] = useSearchParams();

  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [quotationError, setQuotationError] = useState<string | null>(null);
  const [wallet, setWallet] = useState<DetailedCreditWallet | null>(null);
  const [strength, setStrength] = useState<ProfileStrengthResult | null>(null);
  const [trust, setTrust] = useState<TrustScoreResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verificationSuccess, setVerificationSuccess] = useState(false);

  const isProfessional = user?.roles?.includes('PROFESSIONAL');
  // /requirements/my is customer-only on the API; professionals get a 403 there.
  const canViewPostedRequests = Boolean(
    user?.roles?.some((role) => ['CUSTOMER', 'ADMIN', 'SUPER_ADMIN'].includes(role))
  );
  const showJobsView = Boolean(isProfessional && searchParams.get('tab') === 'jobs');
  const showRequestsView = Boolean(!isProfessional && searchParams.get('tab') === 'requests');

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setDashboardError(null);
      const promises: Promise<any>[] = [
        canViewPostedRequests
          ? api.getMyRequirements().catch(() => {
              setDashboardError('Your posted requests could not be loaded. Retry to check again.');
              return null;
            })
          : Promise.resolve(null),
        api.getMyJobs().catch(() => {
          setDashboardError('Some dashboard information could not be loaded. Retry to check again.');
          return null;
        }),
      ];

      if (isProfessional) {
        promises.push(api.getCreditWallet().catch(() => null));
        promises.push(api.getProfileStrength().catch(() => null));
        promises.push(api.getTrustScore().catch(() => null));
        promises.push(
          api.getMyQuotations().then((res) => {
            setQuotationError(null);
            return res;
          }).catch(() => {
            setQuotationError('Your proposals could not be loaded.');
            return null;
          })
        );
      } else {
        setQuotations([]);
        setQuotationError(null);
      }

      const results = await Promise.all(promises);
      const reqRes = results[0];
      const jobRes = results[1];
      const walletRes = isProfessional ? results[2] : null;
      const strengthRes = isProfessional ? results[3] : null;
      const trustRes = isProfessional ? results[4] : null;
      const quotationsRes = isProfessional ? results[5] : null;

      if (Array.isArray(reqRes?.data?.data)) setRequirements(reqRes.data.data); else if (Array.isArray(reqRes?.data?.data?.requirements)) setRequirements(reqRes.data.data.requirements);
      if (Array.isArray(jobRes?.data?.data)) setJobs(jobRes.data.data);
      if (walletRes?.data?.data) setWallet(walletRes.data.data);
      if (strengthRes?.data?.data) setStrength(strengthRes.data.data);
      if (trustRes?.data?.data) setTrust(trustRes.data.data);
      if (Array.isArray(quotationsRes?.data?.data)) setQuotations(quotationsRes.data.data);
    } catch (err) {
      setDashboardError('Your dashboard data could not be loaded. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const handleDigiLockerVerify = async () => {
    try {
      setVerifying(true);
      const res = await api.initiateApiSetuVerification();
      if (res.data?.data?.authUrl) {
        // Redirect to official MeriPehchaan / DigiLocker consent portal
        window.location.href = res.data.data.authUrl;
        return;
      }

      // Fallback
      const fallbackRes = await api.verifyDigiLocker();
      if (fallbackRes.data?.success) {
        setVerificationSuccess(true);
        setTimeout(() => {
          window.location.reload();
        }, 1200);
      }
    } catch (err: any) {
      alert('Verification could not be initiated: ' + (err.response?.data?.error?.message || err.message));
    } finally {
      setVerifying(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-24 p-8 bg-white rounded-3xl border border-gray-200 text-center shadow-lg">
        <h2 className="text-2xl font-black text-gray-900 mb-2">Authentication Required</h2>
        <p className="text-sm text-gray-600 mb-6">Please log in with your Indian mobile number to access your dashboard.</p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => openAuthModal('CUSTOMER', undefined, 'LOGIN')}
            className="bg-black hover:bg-neutral-800 text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-md transition cursor-pointer"
          >
            Sign In
          </button>
          <button
            onClick={() => openAuthModal('CUSTOMER', undefined, 'SIGNUP')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-md transition cursor-pointer"
          >
            Sign Up Free
          </button>
        </div>
      </div>
    );
  }

  const balance = wallet?.balance ?? user.professionalProfile?.creditWallet?.balance ?? 0;
  const creditValueInr = wallet?.creditValueInr ?? balance * 10;
  const pendingRefund = wallet?.creditsPendingRefund ?? 0;
  const refunded = wallet?.creditsRefunded ?? 0;
  const used = wallet?.creditsUsed ?? 0;
  const recentQuotations = [...quotations]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);
  const visibleJobs = showJobsView ? jobs : jobs.slice(0, 2);
  const visibleRequirements = showRequestsView ? requirements : requirements.slice(0, 2);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {dashboardError && <div role="alert" className="mb-5 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between"><span>{dashboardError}</span><button type="button" onClick={loadDashboardData} disabled={loading} className="min-h-11 self-start font-semibold underline disabled:opacity-50 sm:self-auto">{loading ? 'Retrying...' : 'Retry'}</button></div>}
      {isProfessional && !showJobsView ? (
        <section className="relative isolate mb-6 overflow-hidden rounded-[2rem] bg-[#10241e] px-5 py-6 text-white shadow-xl sm:px-8 sm:py-8 lg:px-10">
          <div className="pointer-events-none absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-1/3 -z-10 h-48 w-48 rounded-full bg-lime-300/10 blur-3xl" />
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)] lg:items-end">
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-200">
                  <Briefcase className="h-3.5 w-3.5" /> Professional workspace
                </span>
                {(user.professionalProfile?.isVerified || verificationSuccess) && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-300/10 px-3 py-1.5 text-xs font-semibold text-emerald-100">
                    <ShieldCheck className="h-3.5 w-3.5" /> Identity verified
                  </span>
                )}
              </div>
              <h1 className="max-w-2xl text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                Welcome back, {user.firstName}.
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50/75 sm:text-base">
                Keep your profile sharp, find the right customer requests, and stay on top of every proposal and active job.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link to="/requirements" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-300 px-5 text-sm font-extrabold text-[#10241e] transition hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#10241e]">
                  Find customer requests <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/profile" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 text-sm font-bold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                  <UserIcon className="h-4 w-4" /> Improve your profile
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
              <Link to="/requirements" className="group rounded-2xl border border-white/10 bg-white/[0.07] p-4 transition hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200">
                <span className="text-xs font-semibold text-emerald-100/70">Proposals sent</span>
                <span className="mt-2 block text-3xl font-black tracking-tight">{loading ? '...' : quotations.length}</span>
                <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-emerald-200">Review opportunities <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
              </Link>
              <Link to="/dashboard?tab=jobs" className="group rounded-2xl border border-white/10 bg-white/[0.07] p-4 transition hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200">
                <span className="text-xs font-semibold text-emerald-100/70">Service contracts</span>
                <span className="mt-2 block text-3xl font-black tracking-tight">{loading ? '...' : jobs.length}</span>
                <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-emerald-200">Track your work <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
              </Link>
              <Link to="/credits" className="col-span-2 flex items-center justify-between rounded-2xl border border-emerald-200/20 bg-emerald-300/10 p-4 transition hover:bg-emerald-300/15 sm:col-span-1 lg:col-span-2">
                <span>
                  <span className="block text-xs font-semibold text-emerald-100/70">Available credits</span>
                  <span className="mt-1 block text-2xl font-black">{loading ? '...' : wallet?.balance ?? user.professionalProfile?.creditWallet?.balance ?? '—'}</span>
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-300 text-[#10241e]"><Coins className="h-5 w-5" /></span>
              </Link>
            </div>
          </div>
        </section>
      ) : showJobsView ? (
        <section className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#dce6df] bg-[#f1f4e9] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#718044]">Professional workspace</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#29382e] sm:text-3xl">Your jobs</h1>
            <p className="mt-1 text-sm text-[#68716b]">Follow active service contracts and open the tracker for the next step.</p>
          </div>
          <Link to="/requirements" className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-md bg-[#203c32] px-4 text-sm font-semibold text-white transition hover:bg-[#2d5144] sm:self-auto">
            Find more work <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      ) : showRequestsView ? (
        <section className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#dce6df] bg-[#f1f4e9] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#718044]">Customer workspace</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#29382e] sm:text-3xl">My requests</h1>
            <p className="mt-1 text-sm text-[#68716b]">See your posted services, incoming proposals, and each request’s current status.</p>
          </div>
          <Link to="/post-requirement" className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-md bg-[#203c32] px-4 text-sm font-semibold text-white transition hover:bg-[#2d5144] sm:self-auto">
            Post another request <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      ) : (
        <div className="mb-6 flex flex-col items-start justify-between gap-5 rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-7">
          <div className="flex items-center gap-3.5">
            <UserAvatar user={user} className="h-13 w-13 text-2xl" />
            <div>
              <h1 className="text-xl font-black leading-tight text-gray-900 sm:text-2xl">Welcome, {user.firstName} {user.lastName}!</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                <span>{user.phone || user.email}</span>
                <span aria-hidden="true">•</span>
                <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">Customer</span>
              </div>
            </div>
          </div>
          <div className="flex w-full items-center gap-2.5 sm:w-auto">
            <Link to="/profile" className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-neutral-100 px-4 text-xs font-bold text-neutral-800 transition hover:bg-neutral-200 sm:flex-none">
              <UserIcon className="h-4 w-4 text-black" /> Profile
            </Link>
            <Link to="/post-requirement" className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-md transition hover:bg-emerald-700 sm:flex-none">
              <PlusCircle className="h-4 w-4" /> Post Requirement
            </Link>
          </div>
        </div>
      )}

      {/* Professional: Profile Verification Card */}
      {isProfessional && !showJobsView && (
        <ProfileVerificationCard className="mb-6" />
      )}

      {!showJobsView && !showRequestsView && (
        <nav aria-label="Quick actions" className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(isProfessional
            ? [
                { to: '/profile', label: 'Complete profile', hint: 'Save and Next steps' },
                { to: '/requirements', label: 'Find work', hint: 'Customer requests' },
                { to: '/dashboard?tab=jobs', label: 'My jobs', hint: 'Active contracts' },
                { to: '/credits', label: 'Credits', hint: 'Wallet & refunds' },
              ]
            : [
                { to: '/post-requirement', label: 'Post request', hint: 'Free to post' },
                { to: '/professionals', label: 'Find professionals', hint: 'Verified pros' },
                { to: '/dashboard?tab=requests', label: 'My requests', hint: 'Proposals & status' },
                { to: '/profile', label: 'My profile', hint: 'Details & security' },
              ]
          ).map((a) => (
            <Link key={a.to + a.label} to={a.to} className="group rounded-2xl border border-[#e7e8df] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
              <span className="flex items-center justify-between text-sm font-extrabold text-[#183e33]">{a.label}<ArrowRight className="h-4 w-4 text-emerald-700 transition group-hover:translate-x-0.5" /></span>
              <span className="mt-1 block text-xs text-neutral-500">{a.hint}</span>
            </Link>
          ))}
        </nav>
      )}

      {!showJobsView && !showRequestsView && <MarketplaceWorkflow
        isProfessional={Boolean(isProfessional)}
        isVerified={Boolean(user.professionalProfile?.isVerified || verificationSuccess)}
        requirements={requirements}
        quotations={quotations}
        jobs={jobs}
        loading={loading}
        quotationError={quotationError}
        onRefresh={loadDashboardData}
      />}

      {/* Professional: Profile Strength & Trust Score */}
      {isProfessional && !showJobsView && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Profile Strength</span>
              <Link to="/profile" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1">
                <span>Edit Profile</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <ProfileStrengthCard
              strength={strength}
              compact={true}
              onSelectSection={() => {
                window.location.href = '/profile';
              }}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Trust Score & Identity</span>
              <Link
                to={`/professionals/${user.professionalProfile?.slug || user.professionalProfile?.id || user.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
              >
                <span>Preview Public View</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <TrustScoreCard
              trust={trust}
              compact={true}
            />
          </div>
        </div>
      )}

      {/* Professional: Prominent Wallet Card */}
      {isProfessional && !showJobsView && (
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl mb-8 border border-emerald-800/30">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-2">
                <Coins className="w-4 h-4" />
                <span>Vaziro Professional Wallet</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {wallet?.visibilityTier || 'STANDARD'} Visibility
                </span>
              </div>

              <div className="flex items-baseline gap-3">
                <div className="text-3xl sm:text-4xl font-black text-white">
                  {balance} <span className="text-base font-normal text-emerald-300">Credits</span>
                </div>
                <div className="text-sm font-semibold text-emerald-200">
                  ≈ ₹{creditValueInr.toLocaleString('en-IN')} Value (₹10/cr)
                </div>
              </div>

              <p className="text-xs text-slate-300 mt-2 max-w-xl leading-relaxed">
                100% refund guarantee: When customer chooses another pro or the lead expires, spent application credits automatically return to your wallet.
              </p>

              {/* Wallet Sub-metrics */}
              <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-700/60 max-w-lg">
                <div className="bg-white/5 rounded-xl p-2.5 border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Pending Refund</span>
                  <span className="text-sm font-black text-amber-300">{pendingRefund} cr</span>
                </div>
                <div className="bg-white/5 rounded-xl p-2.5 border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Refunded</span>
                  <span className="text-sm font-black text-emerald-400">+{refunded} cr</span>
                </div>
                <div className="bg-white/5 rounded-xl p-2.5 border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Credits Used</span>
                  <span className="text-sm font-black text-slate-200">{used} cr</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
              <Link
                to="/credits"
                className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider transition shadow-md flex items-center justify-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                Buy Professional Plan
              </Link>

              <Link
                to="/credits"
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-wider transition border border-white/10 flex items-center justify-center gap-2"
              >
                <History className="w-4 h-4" />
                Transaction History
              </Link>

              <Link
                to="/requirements"
                className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold uppercase tracking-wider transition border border-slate-700 flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                Find New Leads
              </Link>
            </div>
          </div>
        </div>
      )}

      {isProfessional && !showJobsView && (
        <section className="mb-10" aria-labelledby="proposal-activity-title">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Opportunity activity</p>
              <h2 id="proposal-activity-title" className="mt-1 text-xl font-extrabold tracking-tight text-neutral-950">Your recent proposals</h2>
              <p className="mt-1 text-sm text-neutral-600">Check the status of your offers and revisit the request details.</p>
            </div>
            <Link to="/requirements" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-bold text-emerald-800 transition hover:text-emerald-950 sm:self-auto">
              Find another lead <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600" role="status">Loading your proposals...</div>
          ) : quotationError ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between" role="alert">
              <span>{quotationError} Refresh the dashboard to retry.</span>
              <button type="button" onClick={loadDashboardData} className="min-h-11 self-start rounded-lg px-3 font-bold underline sm:self-auto">Retry</button>
            </div>
          ) : recentQuotations.length === 0 ? (
            <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-neutral-300 bg-white p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div>
                <h3 className="font-bold text-neutral-900">No proposals yet</h3>
                <p className="mt-1 text-sm text-neutral-600">Browse open requests and send a proposal when you find a good fit.</p>
              </div>
              <Link to="/requirements" className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-neutral-950 px-4 text-sm font-bold text-white transition hover:bg-emerald-800 sm:self-auto">
                Browse requests <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {recentQuotations.map((quotation) => (
                <article key={quotation.id} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-neutral-500">Request {quotation.requirementId.slice(-6).toUpperCase()}</p>
                      <p className="mt-1 text-xl font-extrabold text-neutral-950">₹{quotation.proposedPrice.toLocaleString('en-IN')}</p>
                    </div>
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${['ACCEPTED', 'HIRED', 'SHORTLISTED'].includes(quotation.status) ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : quotation.status === 'REJECTED' ? 'border-neutral-200 bg-neutral-100 text-neutral-600' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
                      {quotation.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-neutral-100 pt-3">
                    <span className="text-xs text-neutral-500">{quotation.estimatedTimeline} · {new Date(quotation.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                    <Link to={`/requirements/${quotation.requirementId}`} className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-emerald-800 hover:text-emerald-950">
                      View request <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Active My Jobs (Jobs) */}
      {!showRequestsView && <div className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{showJobsView ? `My Jobs (${jobs.length})` : `My Jobs${jobs.length ? ` (${jobs.length})` : ''}`}</h2>
            <p className="text-xs text-gray-500">{showJobsView ? 'All your active service contracts. Open one to review progress and manage the service.' : 'A quick look at your latest work. Open My Jobs to see every contract.'}</p>
          </div>
          {!showJobsView && isProfessional && jobs.length > 0 && <Link to="/dashboard?tab=jobs" className="inline-flex min-h-10 shrink-0 items-center gap-1 self-start text-sm font-semibold text-emerald-800 hover:text-emerald-950 sm:self-auto">View all jobs <ArrowRight className="h-4 w-4" /></Link>}
        </div>

        {jobs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dce6df] bg-white p-8 text-center">
              <h3 className="text-base font-semibold text-[#344137]">{showJobsView ? 'No jobs yet' : 'No active jobs right now'}</h3>
              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#737c73]">{showJobsView ? 'When a customer hires you, the service contract and tracker will appear here.' : 'Accepted service contracts will appear here so you can follow work progress.'}</p>
              {isProfessional && showJobsView && <Link to="/requirements" className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#203c32] px-4 text-sm font-semibold text-white hover:bg-[#2d5144]">Browse customer requests <ArrowRight className="h-4 w-4" /></Link>}
            </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleJobs.map((job) => (
              <div key={job.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between hover:border-gray-300 transition">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Work: {(job.workStatus || job.status).replace(/_/g, ' ')}
                    </span>
                    <span className="font-extrabold text-sm text-gray-900">₹{job.agreedPrice.toLocaleString('en-IN')}</span>
                  </div>
                  <h3 className="font-bold text-gray-900 text-sm mb-1">{job.requirement?.title}</h3>
                  <p className="text-xs text-gray-500 line-clamp-1">{job.requirement?.category?.name} • {job.requirement?.city?.name}</p>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-[11px] text-gray-400">
                    Partner: {isProfessional ? job.customer?.user?.firstName : job.professional?.user?.firstName}
                  </span>
                  <Link
                    to={`/jobs/${job.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                  >
                    Open Tracker <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>}

      {/* Posted Requirements List (Customer View) */}
      {!isProfessional && (
        <div className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">{showRequestsView ? `My Requests (${requirements.length})` : `My Requests${requirements.length ? ` (${requirements.length})` : ''}`}</h2>
              <p className="text-xs text-gray-500">Open a request to review its proposals and next steps.</p>
            </div>
            <div className="flex items-center gap-3">
              {!showRequestsView && requirements.length > 0 && <Link to="/dashboard?tab=requests" className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-emerald-800 hover:underline">All requests <ArrowRight className="h-4 w-4" /></Link>}
              <Link to="/post-requirement" className="inline-flex min-h-10 items-center gap-1 text-xs font-bold text-emerald-700 hover:underline">
                <PlusCircle className="w-3.5 h-3.5" /> Post Another
              </Link>
            </div>
          </div>

          {loading ? (
            <div role="status" className="rounded-2xl border border-[#e7e8df] bg-white p-6 text-sm text-neutral-600">Loading your requests...</div>
          ) : dashboardError ? (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">Your requests could not be loaded. Use Retry above to try again.</div>
          ) : requirements.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dce6df] bg-white p-8 text-center">
              <FileText className="mx-auto h-8 w-8 text-[#718044]" />
              <h3 className="mt-3 text-base font-semibold text-[#344137]">No requests posted yet</h3>
              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#737c73]">Create a request to start receiving proposals from professionals.</p>
              <Link to="/post-requirement" className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#203c32] px-4 text-sm font-semibold text-white hover:bg-[#2d5144]">Post a request <ArrowRight className="h-4 w-4" /></Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleRequirements.map((req) => (
                <div key={req.id} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between hover:border-gray-300 transition">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {req.status}
                      </span>
                      <span className="font-extrabold text-sm text-gray-900">₹{req.budgetMin.toLocaleString('en-IN')}</span>
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm mb-1">{req.title}</h3>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <CategoryIcon icon={req.category?.icon} className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{req.category?.name} • {req.subcategory?.name}</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700">
                      {req._count?.quotations || 0} Quotes Received
                    </span>
                    <Link
                      to={`/requirements/${req.id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                    >
                      Compare Quotes <ChevronRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
