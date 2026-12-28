import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Edit2,
  Eye,
  EyeOff,
  FileText,
  Globe,
  History,
  IndianRupee,
  Loader2,
  MapPin,
  MessageSquareText,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../../services/api';
import { assertApiSuccess, serverErrorMessage } from '../../utils/payment';
import { AdminFeaturedProfessional } from '../../types';
import { featuredSourceLabel, formatFeaturedUntil, initials, isFeaturedActive } from '../../utils/professionals';
import {
  CmsBlog,
  PolicyKey,
  SiteContent,
  emptySiteContent,
  fetchSiteContent,
  normalizeSiteContent,
  siteContentPayload,
  slugify,
} from '../../services/siteContent';

/**
 * Owner Control — one simple place for the owner to change/update everything:
 * website content, blogs, policies, pricing & fees, quotes, refunds, cities
 * and the audit log. Existing admin tabs keep working as before; this tab
 * only adds owner-level controls on top of the same APIs.
 */

type Section = 'content' | 'blogs' | 'policies' | 'pricing' | 'featured' | 'quotes' | 'refunds' | 'cities' | 'audit';

const SECTIONS: { id: Section; label: string; icon: React.FC<any>; hint: string }[] = [
  { id: 'content', label: 'Website Content', icon: Globe, hint: 'Banner, home page, about, contact & social links' },
  { id: 'blogs', label: 'Blogs', icon: BookOpen, hint: 'Add, edit, publish or remove blog posts' },
  { id: 'policies', label: 'Policies', icon: FileText, hint: 'Extra owner text shown on policy pages' },
  { id: 'pricing', label: 'Pricing & Fees', icon: IndianRupee, hint: 'Platform fee, credit plans & boost prices' },
  { id: 'featured', label: 'Featured Listing', icon: Sparkles, hint: 'Choose which professionals show first on the home page and Find Professionals' },
  { id: 'quotes', label: 'Quotes', icon: MessageSquareText, hint: 'All professional quotations' },
  { id: 'refunds', label: 'Refunds', icon: RotateCcw, hint: 'Refund requests and their status' },
  { id: 'cities', label: 'Cities', icon: MapPin, hint: 'Add or edit service cities' },
  { id: 'audit', label: 'Audit Log', icon: History, hint: 'Who changed what, and when' },
];

const POLICY_LABELS: Record<PolicyKey, string> = {
  terms: 'Terms & Conditions',
  privacy: 'Privacy Policy',
  consent: 'Consent Policy',
  refund: 'Refund & Cancellation',
  grievance: 'Grievance',
  cookie: 'Cookie Policy',
  disclaimer: 'Disclaimer',
};

const inputCls =
  'w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm font-medium text-neutral-900 placeholder:font-normal placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b7a43]';
const labelCls = 'mb-1 block text-xs font-bold text-neutral-700';
const primaryBtn =
  'inline-flex items-center gap-1.5 rounded-xl bg-[#0b7a43] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#09663a] disabled:opacity-50 cursor-pointer';
const ghostBtn =
  'inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 px-3.5 py-2.5 text-xs font-bold text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-50 cursor-pointer';

const Card: React.FC<{ title: string; hint?: string; children: React.ReactNode; action?: React.ReactNode }> = ({
  title,
  hint,
  children,
  action,
}) => (
  <section className="rounded-3xl border border-neutral-200/90 bg-white p-5 shadow-2xs sm:p-6">
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h4 className="text-sm font-extrabold text-neutral-900">{title}</h4>
        {hint && <p className="mt-0.5 text-xs text-neutral-500">{hint}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

const Field: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  hint?: string;
}> = ({ label, value, onChange, placeholder, type = 'text', hint }) => (
  <div>
    <label className={labelCls}>{label}</label>
    <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls} />
    {hint && <p className="mt-1 text-[11px] text-neutral-400">{hint}</p>}
  </div>
);

const TextArea: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  hint?: string;
}> = ({ label, value, onChange, placeholder, rows = 4, hint }) => (
  <div>
    <label className={labelCls}>{label}</label>
    <textarea value={value} placeholder={placeholder} rows={rows} onChange={(e) => onChange(e.target.value)} className={`${inputCls} leading-6`} />
    {hint && <p className="mt-1 text-[11px] text-neutral-400">{hint}</p>}
  </div>
);

const EmptyState: React.FC<{ text: string; error?: string | null; onRetry?: () => void }> = ({ text, error, onRetry }) => (
  <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-5 py-8 text-center">
    <p className="text-sm font-semibold text-neutral-600">{error ? 'Could not load this yet.' : text}</p>
    {error && <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-neutral-500">{error}</p>}
    {error && onRetry && (
      <button type="button" onClick={onRetry} className={`${ghostBtn} mt-4`}>
        <RefreshCw className="h-3.5 w-3.5" /> Try again
      </button>
    )}
  </div>
);

const StatusBadge: React.FC<{ status?: string }> = ({ status }) => {
  const s = (status || 'PENDING').toUpperCase();
  const tone = /APPROV|ACCEPT|COMPLET|PROCESS|PUBLISH|ACTIVE|SHORTLIST|SUCCESS|PAID/.test(s)
    ? 'bg-emerald-100 text-emerald-800'
    : /REJECT|FAIL|CANCEL|WITHDRAW|EXPIRE|DISMISS/.test(s)
      ? 'bg-red-100 text-red-800'
      : /DRAFT|INACTIVE/.test(s)
        ? 'bg-neutral-200 text-neutral-700'
        : 'bg-amber-100 text-amber-900';
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-black tracking-wide ${tone}`}>{s.replace(/_/g, ' ')}</span>;
};

/** Pull an array out of the many shapes list endpoints can return. */
const extractList = (res: any, keys: string[]): any[] => {
  const data = res?.data?.data ?? res?.data;
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    for (const key of [...keys, 'items', 'results', 'rows', 'list']) {
      if (Array.isArray(data[key])) return data[key];
    }
  }
  return [];
};

const errMessage = (err: any, fallback: string): string =>
  err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || fallback;

const fmtDate = (value: any): string => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
};

const personName = (p: any): string => {
  if (!p) return '';
  if (typeof p === 'string') return p;
  return (
    p.name ||
    [p.firstName, p.lastName].filter(Boolean).join(' ') ||
    p.businessName ||
    p.email ||
    p.phone ||
    ''
  );
};

/** Normalise the featured-professionals list, whatever nesting the API uses. */
const normalizeFeaturedPro = (raw: any): AdminFeaturedProfessional | null => {
  if (!raw || typeof raw !== 'object') return null;
  const pro = raw.professional || raw.professionalProfile || raw.profile || raw;
  const user = pro.user || raw.user || {};
  const id = String(pro.id || raw.professionalProfileId || raw.professionalId || raw.id || '');
  if (!id) return null;
  const featuredUntil =
    pro.featuredUntil ?? raw.featuredUntil ?? pro.featuredExpiresAt ?? raw.featuredExpiresAt ?? null;
  const orderRaw = pro.featuredOrder ?? raw.featuredOrder ?? pro.order ?? raw.order ?? null;
  const orderNum = orderRaw == null || orderRaw === '' ? null : Number(orderRaw);
  return {
    id,
    name:
      pro.name ||
      raw.name ||
      [user.firstName, user.lastName].filter(Boolean).join(' ') ||
      [pro.firstName, pro.lastName].filter(Boolean).join(' ') ||
      'Professional',
    title: pro.title || raw.title || '',
    categoryName: pro.category?.name || raw.category?.name || pro.categoryName || raw.categoryName || '',
    avatarUrl: pro.avatarUrl || user.avatarUrl || raw.avatarUrl || null,
    serviceAreas: Array.isArray(pro.serviceAreas) ? pro.serviceAreas.filter(Boolean) : [],
    isVerified: Boolean(pro.isVerified ?? raw.isVerified),
    isFeatured: Boolean(pro.isFeatured ?? raw.isFeatured ?? pro.featured ?? raw.featured),
    featuredUntil: featuredUntil ? String(featuredUntil) : null,
    featuredOrder: orderNum != null && Number.isFinite(orderNum) ? orderNum : null,
    featuredSource: pro.featuredSource ?? raw.featuredSource ?? pro.source ?? raw.source ?? null,
  };
};

interface FeaturedDraft {
  featured: boolean;
  /** 0 = keep current expiry (only offered when already featured). */
  days: number;
  order: string;
}

const draftForPro = (pro: AdminFeaturedProfessional): FeaturedDraft => ({
  featured: pro.isFeatured,
  days: isFeaturedActive(pro) ? 0 : 7,
  order: pro.featuredOrder != null ? String(pro.featuredOrder) : '',
});

interface ListState {
  items: any[];
  loading: boolean;
  error: string | null;
  total: number;
  page: number;
  pages: number;
}
const emptyList: ListState = { items: [], loading: true, error: null, total: 0, page: 1, pages: 1 };

export interface OwnerControlProps {
  plans: any[];
  boostPackages: any[];
  settings: any[];
  states: any[];
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error', message: string) => void;
  onNavigate: (tab: string) => void;
}

export const OwnerControl: React.FC<OwnerControlProps> = ({
  plans,
  boostPackages,
  settings,
  states,
  onRefresh,
  notify,
  onNavigate,
}) => {
  const [section, setSection] = useState<Section>('content');
  const [content, setContent] = useState<SiteContent>(emptySiteContent());
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [contentLoading, setContentLoading] = useState(true);
  const [contentError, setContentError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [quotes, setQuotes] = useState<ListState>(emptyList);
  const [refunds, setRefunds] = useState<ListState>(emptyList);
  const [audit, setAudit] = useState<ListState>(emptyList);
  const [quoteSearch, setQuoteSearch] = useState('');
  const [refundSearch, setRefundSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [statusDrafts, setStatusDrafts] = useState<Record<string, string>>({});
  const [providerRefundIds, setProviderRefundIds] = useState<Record<string, string>>({});
  const [featuredPlans, setFeaturedPlans] = useState<{ days: number; credits: number }[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [policyKey, setPolicyKey] = useState<PolicyKey>('terms');
  const [blogForm, setBlogForm] = useState<CmsBlog | null>(null);
  const [deleteBlogId, setDeleteBlogId] = useState<string | null>(null);
  const [planEdits, setPlanEdits] = useState<Record<string, { price: string; baseCredits: string; bonusCredits: string }>>({});
  const [boostEdits, setBoostEdits] = useState<Record<string, { price: string; days: string }>>({});
  const [settingEdits, setSettingEdits] = useState<Record<string, string>>({});
  const [featuredPros, setFeaturedPros] = useState<AdminFeaturedProfessional[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(false);
  const [featuredLoaded, setFeaturedLoaded] = useState(false);
  const [featuredError, setFeaturedError] = useState<string | null>(null);
  const [featuredSearch, setFeaturedSearch] = useState('');
  const [featuredDrafts, setFeaturedDrafts] = useState<Record<string, FeaturedDraft>>({});
  const [cityForm, setCityForm] = useState({ name: '', slug: '', stateId: '', isActive: true });
  const [cityEdit, setCityEdit] = useState<{ id: string; name: string; slug: string; stateId: string; isActive: boolean } | null>(null);
  const [deleteCityId, setDeleteCityId] = useState<string | null>(null);

  const dirty = useMemo(
    () => savedSnapshot !== '' && JSON.stringify(content) !== savedSnapshot,
    [content, savedSnapshot]
  );

  const loadContent = useCallback(async () => {
    setContentLoading(true);
    setContentError(null);
    try {
      const res = await api.getAdminSiteContent();
      const loaded = normalizeSiteContent(res?.data?.data ?? res?.data);
      setContent(loaded);
      setSavedSnapshot(JSON.stringify(loaded));
    } catch (err: any) {
      // Fall back to the public copy so the owner still sees what is live.
      try {
        const pub = await fetchSiteContent(true);
        setContent(pub);
        setSavedSnapshot(JSON.stringify(pub));
        setContentError('Admin content could not be loaded; showing the live public copy. Saving will retry the admin endpoint.');
      } catch {
        setContentError(errMessage(err, 'Could not load website content.'));
      }
    } finally {
      setContentLoading(false);
    }
  }, []);

  const loadList = useCallback(
    async (kind: 'quotes' | 'refunds' | 'audit', page = 1) => {
      const setState = kind === 'quotes' ? setQuotes : kind === 'refunds' ? setRefunds : setAudit;
      setState((state) => ({ ...state, loading: true, error: null }));
      try {
        const params = { page, limit: 50 };
        const res =
          kind === 'quotes'
            ? await api.getAdminQuotes(params)
            : kind === 'refunds'
              ? await api.getAdminRefunds(params)
              : await api.getAdminAuditLogs(params);
        assertApiSuccess(res, `Could not load ${kind}.`);
        const items = extractList(res, kind === 'audit' ? ['auditLogs', 'logs', 'audit'] : [kind]);
        const pagination: any = res?.data?.pagination || {};
        setState({
          items,
          loading: false,
          error: null,
          total: Number(pagination.total ?? items.length),
          page: Number(pagination.page ?? page),
          pages: Math.max(1, Number(pagination.pages ?? pagination.totalPages ?? 1)),
        });
      } catch (err: any) {
        setState((state) => ({
          ...state,
          items: [],
          loading: false,
          error: serverErrorMessage(err, `Could not load ${kind}.`),
        }));
      }
    },
    []
  );

  useEffect(() => {
    loadContent();
    loadList('quotes');
    loadList('refunds');
    loadList('audit');
  }, [loadContent, loadList]);

  const persistContent = async (next: SiteContent, successMessage: string): Promise<boolean> => {
    setSaving(true);
    try {
      assertApiSuccess(await api.updateAdminSiteContent(siteContentPayload(next)), 'Could not save. Please try again.');
      setContent(next);
      setSavedSnapshot(JSON.stringify(next));
      setContentError(null);
      await fetchSiteContent(true); // refresh the public copy used sitewide
      notify('success', successMessage);
      return true;
    } catch (err: any) {
      notify('error', errMessage(err, 'Could not save. Please try again.'));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveContent = () => {
    const rawFee = content.pricing.platformFeePercent.trim();
    if (rawFee !== '') {
      const fee = Number(rawFee);
      if (!Number.isFinite(fee) || fee < 0 || fee > 50) {
        notify('error', 'Platform fee must be a number between 0 and 50 (%).');
        return;
      }
    }
    void persistContent(content, 'Website content saved and live.');
  };

  const patch = <K extends keyof SiteContent>(key: K, value: Partial<SiteContent[K]>) =>
    setContent((c) => ({ ...c, [key]: { ...(c[key] as any), ...value } }));

  const saveBar = (label = 'Save changes') => (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {dirty && <span className="text-xs font-semibold text-amber-700">Unsaved changes</span>}
      <button type="button" onClick={saveContent} disabled={saving || contentLoading} className={primaryBtn}>
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
        {saving ? 'Saving…' : label}
      </button>
    </div>
  );

  // ---------- Blogs ----------
  const startNewBlog = () =>
    setBlogForm({
      id: `cms-${Date.now()}`,
      slug: '',
      title: '',
      category: 'Guides',
      excerpt: '',
      body: '',
      imageUrl: '',
      status: 'draft',
    });

  const saveBlog = async (status: 'published' | 'draft') => {
    if (!blogForm) return;
    const slug = slugify(blogForm.slug || blogForm.title);
    if (!blogForm.title.trim() || !slug) {
      notify('error', 'Blog title is required.');
      return;
    }
    if (content.blogs.some((b) => b.slug === slug && b.id !== blogForm.id)) {
      notify('error', `A blog with slug "${slug}" already exists. Change the slug.`);
      return;
    }
    const blog: CmsBlog = { ...blogForm, slug, status, updatedAt: new Date().toISOString() };
    const exists = content.blogs.some((b) => b.id === blog.id);
    const next: SiteContent = {
      ...content,
      blogs: exists ? content.blogs.map((b) => (b.id === blog.id ? blog : b)) : [blog, ...content.blogs],
    };
    if (await persistContent(next, status === 'published' ? 'Blog published.' : 'Blog saved as draft.')) {
      setBlogForm(null);
    }
  };

  const removeBlog = async (id: string) => {
    const next = { ...content, blogs: content.blogs.filter((b) => b.id !== id) };
    if (await persistContent(next, 'Blog deleted.')) setDeleteBlogId(null);
  };

  const toggleBlogStatus = async (blog: CmsBlog) => {
    const next = {
      ...content,
      blogs: content.blogs.map((b) =>
        b.id === blog.id ? { ...b, status: b.status === 'published' ? ('draft' as const) : ('published' as const) } : b
      ),
    };
    await persistContent(next, blog.status === 'published' ? 'Blog moved to draft (hidden).' : 'Blog published.');
  };

  // ---------- Pricing ----------
  const feeSettings = useMemo(
    () => settings.filter((s) => /fee|commission/i.test(String(s.key || ''))),
    [settings]
  );

  const saveSetting = async (key: string) => {
    const value = settingEdits[key] ?? '';
    if (/fee|commission/i.test(key)) {
      const fee = Number(value);
      if (!Number.isFinite(fee) || fee < 0 || fee > 50) {
        notify('error', 'Platform fee must be a number between 0 and 50 (%).');
        return;
      }
      if (!window.confirm(`Change ${key} to ${fee}%? This controls the fee deducted on future payment releases.`)) return;
    }
    setBusyId(`setting-${key}`);
    try {
      assertApiSuccess(await api.updateAdminSetting(key, value), 'Could not save setting.');
      notify('success', `Setting "${key}" updated.`);
      await onRefresh();
    } catch (err: any) {
      notify('error', errMessage(err, 'Could not save setting.'));
    } finally {
      setBusyId(null);
    }
  };

  const savePlan = async (plan: any) => {
    const edit = planEdits[plan.id];
    if (!edit) return;
    const price = Number(edit.price);
    const baseCredits = Number(edit.baseCredits);
    const bonusCredits = Number(edit.bonusCredits);
    if (!Number.isFinite(price) || price <= 0) {
      notify('error', `Plan "${plan.name}": price must be more than ₹0.`);
      return;
    }
    if (!Number.isInteger(baseCredits) || baseCredits <= 0 || !Number.isInteger(bonusCredits) || bonusCredits < 0) {
      notify('error', `Plan "${plan.name}": base credits must be above 0 and bonus credits cannot be negative.`);
      return;
    }
    setBusyId(`plan-${plan.id}`);
    try {
      assertApiSuccess(
        await api.updateAdminPlan(plan.id, {
          name: plan.name,
          slug: plan.slug,
          price,
          baseCredits,
          bonusCredits,
          totalCredits: baseCredits + bonusCredits,
          visibilityTier: plan.visibilityTier,
          description: plan.description ?? null,
          isPopular: Boolean(plan.isPopular),
          isActive: plan.isActive !== false,
          displayOrder: Number(plan.displayOrder ?? 0),
        }),
        'Could not update plan.'
      );
      notify('success', `Plan "${plan.name}" updated.`);
      await onRefresh();
    } catch (err: any) {
      notify('error', serverErrorMessage(err, 'Could not update plan.'));
    } finally {
      setBusyId(null);
    }
  };

  const saveBoost = async (pkg: any) => {
    const edit = boostEdits[pkg.id];
    if (!edit) return;
    const price = Number(edit.price);
    const durationDays = Number(edit.days);
    if (!Number.isFinite(price) || price <= 0) {
      notify('error', `Boost "${pkg.name}": price must be more than ₹0.`);
      return;
    }
    if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365) {
      notify('error', `Boost "${pkg.name}": duration must be 1–365 whole days.`);
      return;
    }
    setBusyId(`boost-${pkg.id}`);
    try {
      assertApiSuccess(
        await api.updateAdminBoostPackage(pkg.id, {
          name: pkg.name,
          slug: pkg.slug,
          price,
          durationDays,
          priority: Number(pkg.priority ?? 0),
          description: pkg.description ?? null,
          isActive: pkg.isActive !== false,
          displayOrder: Number(pkg.displayOrder ?? 0),
        }),
        'Could not update boost package.'
      );
      notify('success', `Boost package "${pkg.name}" updated.`);
      await onRefresh();
    } catch (err: any) {
      notify('error', serverErrorMessage(err, 'Could not update boost package.'));
    } finally {
      setBusyId(null);
    }
  };

  // ---------- Quotes / refunds status ----------
  const updateStatus = async (kind: 'quotes' | 'refunds', item: any) => {
    const status = statusDrafts[`${kind}-${item.id}`] || item.status;
    if (!status || status === item.status) return;
    let providerRefundId: string | undefined;
    if (kind === 'refunds') {
      providerRefundId = (providerRefundIds[item.id] ?? item.providerRefundId ?? '').trim() || undefined;
      if (status === 'PROCESSED' && !providerRefundId) {
        notify('error', 'Enter the Razorpay refund id before marking this refund PROCESSED. Vaziro verifies it with Razorpay for this payment and amount.');
        return;
      }
      const amount = Number(item.amount ?? 0).toLocaleString('en-IN');
      const confirmText =
        status === 'PROCESSED'
          ? `Mark this ₹${amount} refund PROCESSED with provider refund id ${providerRefundId}?\n\nVaziro verifies this refund id with Razorpay (same payment, same amount, processed) before marking it. This does not send new money.`
          : `Change this ₹${amount} refund record to ${status}? This updates the record only and does not send money. To send a refund, use Payments → Refund via Razorpay.`;
      if (!window.confirm(confirmText)) return;
    }
    setBusyId(`${kind}-${item.id}`);
    try {
      const res =
        kind === 'quotes'
          ? await api.updateAdminQuoteStatus(item.id, status)
          : await api.updateAdminRefundStatus(item.id, status, undefined, providerRefundId);
      assertApiSuccess(res, 'Could not update status.');
      notify(
        'success',
        res.data?.message ||
          `${kind === 'quotes' ? 'Quote' : 'Refund'} status updated to ${status}.`
      );
      await loadList(kind, kind === 'refunds' ? refunds.page : quotes.page);
    } catch (err: any) {
      notify('error', serverErrorMessage(err, 'Could not update status.'));
    } finally {
      setBusyId(null);
    }
  };

  const reconcileRefund = async (item: any) => {
    setBusyId(`reconcile-${item.id}`);
    try {
      const res = await api.reconcileAdminRefund(item.id);
      assertApiSuccess(res, 'Could not reconcile refund with Razorpay.');
      notify('success', res.data?.message || 'Refund reconciled with Razorpay.');
      await loadList('refunds', refunds.page);
    } catch (err: any) {
      notify('error', serverErrorMessage(err, 'Could not reconcile refund with Razorpay.'));
    } finally {
      setBusyId(null);
    }
  };

  // ---------- Featured Listing ----------
  const loadFeatured = useCallback(async () => {
    setFeaturedLoading(true);
    setFeaturedError(null);
    try {
      const res = await api.getAdminFeaturedProfessionals();
      assertApiSuccess(res, 'Could not load professionals for Featured Listing.');
      const plansRaw = res?.data?.data?.plans;
      if (Array.isArray(plansRaw)) {
        setFeaturedPlans(
          plansRaw
            .map((plan: any) => ({ days: Number(plan.days), credits: Number(plan.credits) }))
            .filter((plan: any) => Number.isInteger(plan.days) && plan.days > 0 && Number.isInteger(plan.credits) && plan.credits > 0)
        );
      }
      const list = extractList(res, ['professionals', 'featuredProfessionals', 'featured'])
        .map(normalizeFeaturedPro)
        .filter(Boolean) as AdminFeaturedProfessional[];
      // Featured first (by order), then the rest by name — easy to scan.
      list.sort((a, b) => {
        const af = isFeaturedActive(a);
        const bf = isFeaturedActive(b);
        if (af !== bf) return af ? -1 : 1;
        if (af && bf) return (a.featuredOrder ?? Number.MAX_SAFE_INTEGER) - (b.featuredOrder ?? Number.MAX_SAFE_INTEGER);
        return a.name.localeCompare(b.name);
      });
      setFeaturedPros(list);
      setFeaturedDrafts(Object.fromEntries(list.map((pro) => [pro.id, draftForPro(pro)])));
      setFeaturedLoaded(true);
    } catch (err: any) {
      setFeaturedError(errMessage(err, 'Could not load professionals for Featured Listing.'));
    } finally {
      setFeaturedLoading(false);
    }
  }, []);

  useEffect(() => {
    if (section === 'featured' && !featuredLoaded && !featuredLoading) loadFeatured();
  }, [section, featuredLoaded, featuredLoading, loadFeatured]);

  const saveFeatured = async (pro: AdminFeaturedProfessional) => {
    const draft = featuredDrafts[pro.id] || draftForPro(pro);
    const orderValue = draft.order.trim() === '' ? undefined : Number(draft.order);
    if (orderValue !== undefined && (!Number.isFinite(orderValue) || orderValue < 0)) {
      notify('error', 'Order must be 0 or more. Lower number shows first.');
      return;
    }
    setBusyId(`featured-${pro.id}`);
    try {
      assertApiSuccess(await api.updateAdminFeaturedProfessional(pro.id, {
        featured: draft.featured,
        // days 0 = keep the current expiry, so omit it instead of resetting the period.
        ...(draft.featured && draft.days > 0 ? { days: draft.days } : {}),
        ...(orderValue !== undefined ? { order: orderValue } : {}),
      }), 'Could not save featured listing. Please try again.');
      notify(
        'success',
        draft.featured
          ? `${pro.name} is now featured${draft.days > 0 ? ` for ${draft.days} days` : ''}.`
          : `${pro.name} is no longer featured.`
      );
      await loadFeatured();
    } catch (err: any) {
      notify('error', errMessage(err, 'Could not save featured listing. Please try again.'));
    } finally {
      setBusyId(null);
    }
  };

  // ---------- Cities ----------
  const allCities = useMemo(
    () =>
      states.flatMap((st: any) =>
        (st.cities || []).map((ct: any) => ({ ...ct, stateId: ct.stateId || st.id, stateName: st.name }))
      ),
    [states]
  );

  const addCity = async () => {
    if (!cityForm.name.trim()) {
      notify('error', 'City name is required.');
      return;
    }
    setBusyId('city-add');
    try {
      await api.createAdminCity({
        name: cityForm.name.trim(),
        slug: slugify(cityForm.slug || cityForm.name),
        stateId: cityForm.stateId || states[0]?.id,
        isActive: cityForm.isActive,
      });
      notify('success', `City "${cityForm.name.trim()}" added.`);
      setCityForm({ name: '', slug: '', stateId: '', isActive: true });
      await onRefresh();
    } catch (err: any) {
      notify('error', errMessage(err, 'Could not add city.'));
    } finally {
      setBusyId(null);
    }
  };

  const saveCity = async () => {
    if (!cityEdit) return;
    setBusyId(`city-${cityEdit.id}`);
    try {
      await api.updateAdminCity(cityEdit.id, {
        name: cityEdit.name.trim(),
        slug: slugify(cityEdit.slug || cityEdit.name),
        stateId: cityEdit.stateId,
        isActive: cityEdit.isActive,
      });
      notify('success', 'City updated.');
      setCityEdit(null);
      await onRefresh();
    } catch (err: any) {
      notify('error', errMessage(err, 'Could not update city.'));
    } finally {
      setBusyId(null);
    }
  };

  const removeCity = async (id: string) => {
    setBusyId(`city-del-${id}`);
    try {
      await api.deleteAdminCity(id);
      notify('success', 'City deleted.');
      setDeleteCityId(null);
      await onRefresh();
    } catch (err: any) {
      notify('error', errMessage(err, 'Could not delete city.'));
    } finally {
      setBusyId(null);
    }
  };

  const matches = (item: any, q: string) =>
    !q.trim() || JSON.stringify(item).toLowerCase().includes(q.trim().toLowerCase());

  const searchBox = (value: string, setValue: (v: string) => void, placeholder: string) => (
    <div className="relative w-full sm:max-w-xs">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} className={`${inputCls} pl-9`} />
    </div>
  );

  const statusEditor = (kind: 'quotes' | 'refunds', item: any, options: string[]) => {
    const key = `${kind}-${item.id}`;
    const current = statusDrafts[key] ?? item.status ?? options[0];
    const allOptions = options.includes(current) ? options : [current, ...options];
    return (
      <div className="flex items-center gap-2">
        <select
          value={current}
          onChange={(e) => setStatusDrafts((d) => ({ ...d, [key]: e.target.value }))}
          className="rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-xs font-bold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#0b7a43]"
          aria-label="Change status"
        >
          {allOptions.map((o) => (
            <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>
          ))}
        </select>
        <button
          type="button"
          disabled={busyId === key || current === item.status}
          onClick={() => updateStatus(kind, item)}
          className={primaryBtn}
        >
          {busyId === key ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          Update
        </button>
      </div>
    );
  };

  return (
    <div className="animate-in fade-in space-y-5 duration-200">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-neutral-900">Owner Control</h3>
          <p className="text-xs text-neutral-500">
            Change anything on the website from here. Empty fields keep the current website text.
          </p>
        </div>
        {dirty && section !== 'blogs' && saveBar()}
      </div>

      {/* Section picker: wraps on mobile, no sideways hunting */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-neutral-200/90 bg-white p-1.5 shadow-2xs" role="tablist" aria-label="Owner control sections">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={section === id}
            onClick={() => setSection(id)}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
              section === id ? 'bg-[#0b7a43] text-white shadow-xs' : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
            {id === 'blogs' && content.blogs.length > 0 && (
              <span className={`rounded-full px-1.5 text-[10px] font-extrabold ${section === id ? 'bg-white/25 text-white' : 'bg-neutral-200 text-neutral-800'}`}>
                {content.blogs.length}
              </span>
            )}
            {id === 'featured' && featuredPros.filter((pro) => isFeaturedActive(pro)).length > 0 && (
              <span className={`rounded-full px-1.5 text-[10px] font-extrabold ${section === id ? 'bg-white/25 text-white' : 'bg-amber-200 text-amber-900'}`}>
                {featuredPros.filter((pro) => isFeaturedActive(pro)).length}
              </span>
            )}
            {id === 'quotes' && quotes.items.length > 0 && (
              <span className={`rounded-full px-1.5 text-[10px] font-extrabold ${section === id ? 'bg-white/25 text-white' : 'bg-neutral-200 text-neutral-800'}`}>
                {quotes.items.length}
              </span>
            )}
            {id === 'refunds' && refunds.items.length > 0 && (
              <span className={`rounded-full px-1.5 text-[10px] font-extrabold ${section === id ? 'bg-white/25 text-white' : 'bg-neutral-200 text-neutral-800'}`}>
                {refunds.items.length}
              </span>
            )}
          </button>
        ))}
      </div>

      <p className="-mt-2 text-xs text-neutral-500">
        {SECTIONS.find((s) => s.id === section)?.hint}
        {section === 'refunds' && ' Status here is bookkeeping only — process the actual refund in Razorpay, then mark it Processed.'}
        {section === 'quotes' && ' Changing status records it only; hiring still happens through the normal hire flow.'}
      </p>

      {contentLoading && (section === 'content' || section === 'blogs' || section === 'policies' || section === 'pricing') && (
        <div className="flex items-center gap-2 rounded-2xl border border-neutral-200 bg-white px-5 py-6 text-sm font-semibold text-neutral-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#0b7a43]" /> Loading owner content…
        </div>
      )}
      {contentError && !contentLoading && (section === 'content' || section === 'blogs' || section === 'policies') && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-xs font-semibold leading-5 text-amber-900">
          {contentError}
        </div>
      )}

      {/* ================= WEBSITE CONTENT ================= */}
      {section === 'content' && !contentLoading && (
        <div className="space-y-5">
          <Card title="Top banner" hint="Thin announcement bar shown on every page. Turn it off to hide.">
            <div className="space-y-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-neutral-800">
                <input
                  type="checkbox"
                  checked={content.banner.enabled}
                  onChange={(e) => patch('banner', { enabled: e.target.checked })}
                  className="h-4 w-4 accent-[#0b7a43]"
                />
                Show banner on website
              </label>
              <Field label="Banner text" value={content.banner.text} onChange={(v) => patch('banner', { text: v })} placeholder="e.g. Now serving Greater Noida — post your requirement free" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Link text (optional)" value={content.banner.linkLabel} onChange={(v) => patch('banner', { linkLabel: v })} placeholder="e.g. Post free" />
                <Field label="Link address (optional)" value={content.banner.linkUrl} onChange={(v) => patch('banner', { linkUrl: v })} placeholder="/post-requirement" />
              </div>
              {content.banner.enabled && content.banner.text.trim() && (
                <div className="rounded-xl bg-[#183e33] px-4 py-2.5 text-center text-xs font-semibold text-white">
                  Preview: {content.banner.text}
                  {content.banner.linkLabel && <span className="ml-2 font-bold text-[#c9f27d] underline">{content.banner.linkLabel}</span>}
                </div>
              )}
            </div>
          </Card>

          <Card title="Home page hero" hint="Leave empty to keep the current headline, text and button.">
            <div className="space-y-4">
              <Field label="Headline" value={content.home.headline} onChange={(v) => patch('home', { headline: v })} placeholder="Find the right help. Feel good about it." />
              <TextArea label="Subtext" rows={3} value={content.home.subtext} onChange={(v) => patch('home', { subtext: v })} placeholder="Short line under the headline" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Button text" value={content.home.ctaLabel} onChange={(v) => patch('home', { ctaLabel: v })} placeholder="Get started" />
                <Field label="Button link" value={content.home.ctaUrl} onChange={(v) => patch('home', { ctaUrl: v })} placeholder="/post-requirement" />
              </div>
            </div>
          </Card>

          <Card title="About Vaziro" hint="Shown at the top of the About page when filled.">
            <div className="space-y-4">
              <Field label="About title" value={content.about.title} onChange={(v) => patch('about', { title: v })} placeholder="About Vaziro" />
              <TextArea label="About text" rows={5} value={content.about.body} onChange={(v) => patch('about', { body: v })} placeholder="Write about Vaziro. Blank line = new paragraph." />
            </div>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Contact details" hint="Shown in the footer when filled.">
              <div className="space-y-4">
                <Field label="Email" type="email" value={content.contact.email} onChange={(v) => patch('contact', { email: v })} placeholder="support@vaziro.in" />
                <Field label="Phone" value={content.contact.phone} onChange={(v) => patch('contact', { phone: v })} placeholder="+91 …" />
                <Field label="WhatsApp number" value={content.contact.whatsapp} onChange={(v) => patch('contact', { whatsapp: v })} placeholder="+91 …" hint="Footer WhatsApp button appears when this is filled." />
              </div>
            </Card>
            <Card title="Social links" hint="Full profile links, shown in the footer when filled.">
              <div className="space-y-4">
                <Field label="Instagram" value={content.social.instagram} onChange={(v) => patch('social', { instagram: v })} placeholder="https://instagram.com/…" />
                <Field label="Facebook" value={content.social.facebook} onChange={(v) => patch('social', { facebook: v })} placeholder="https://facebook.com/…" />
                <Field label="YouTube" value={content.social.youtube} onChange={(v) => patch('social', { youtube: v })} placeholder="https://youtube.com/@…" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="LinkedIn" value={content.social.linkedin} onChange={(v) => patch('social', { linkedin: v })} placeholder="https://linkedin.com/…" />
                  <Field label="X (Twitter)" value={content.social.x} onChange={(v) => patch('social', { x: v })} placeholder="https://x.com/…" />
                </div>
              </div>
            </Card>
          </div>

          {saveBar('Save website content')}
        </div>
      )}

      {/* ================= BLOGS ================= */}
      {section === 'blogs' && !contentLoading && (
        <div className="space-y-5">
          {blogForm ? (
            <Card title={content.blogs.some((b) => b.id === blogForm.id) ? 'Edit blog' : 'New blog'} hint="Published blogs appear on the Blog page with the built-in guides.">
              <div className="space-y-4">
                <Field label="Title" value={blogForm.title} onChange={(v) => setBlogForm({ ...blogForm, title: v, slug: blogForm.slug || slugify(v) })} placeholder="Blog title" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Slug (page address)" value={blogForm.slug} onChange={(v) => setBlogForm({ ...blogForm, slug: slugify(v) })} placeholder="my-blog-post" hint={blogForm.slug ? `vaziro.in/blog/${blogForm.slug}` : undefined} />
                  <Field label="Category" value={blogForm.category} onChange={(v) => setBlogForm({ ...blogForm, category: v })} placeholder="Guides" />
                </div>
                <TextArea label="Short summary (excerpt)" rows={2} value={blogForm.excerpt} onChange={(v) => setBlogForm({ ...blogForm, excerpt: v })} placeholder="One or two lines shown on the blog list" />
                <Field label="Image link (optional)" value={blogForm.imageUrl} onChange={(v) => setBlogForm({ ...blogForm, imageUrl: v })} placeholder="https://… or /assets/…" />
                {blogForm.imageUrl.trim() && (
                  <img src={blogForm.imageUrl} alt="" className="h-36 w-full rounded-2xl object-cover" />
                )}
                <TextArea label="Blog body" rows={10} value={blogForm.body} onChange={(v) => setBlogForm({ ...blogForm, body: v })} placeholder={'Write the full blog here.\n\nBlank line = new paragraph.\nStart a line with ## for a heading.'} />
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => setBlogForm(null)} className={ghostBtn}>Cancel</button>
                  <button type="button" disabled={saving} onClick={() => saveBlog('draft')} className={ghostBtn}>
                    <EyeOff className="h-3.5 w-3.5" /> Save draft
                  </button>
                  <button type="button" disabled={saving} onClick={() => saveBlog('published')} className={primaryBtn}>
                    {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
                    Publish blog
                  </button>
                </div>
              </div>
            </Card>
          ) : (
            <>
              <div className="flex justify-end">
                <button type="button" onClick={startNewBlog} className={primaryBtn}>
                  <Plus className="h-4 w-4" /> Add blog
                </button>
              </div>
              {content.blogs.length === 0 ? (
                <EmptyState text="No owner blogs yet. The built-in guides are live on the Blog page. Add a blog to publish your own post." />
              ) : (
                <div className="space-y-3">
                  {content.blogs.map((blog) => (
                    <div key={blog.id} className="flex flex-col gap-3 rounded-3xl border border-neutral-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center">
                      {blog.imageUrl && <img src={blog.imageUrl} alt="" className="h-16 w-24 shrink-0 rounded-xl object-cover" />}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-extrabold text-neutral-900">{blog.title}</h4>
                          <StatusBadge status={blog.status} />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-neutral-500">
                          {blog.category} · /blog/{blog.slug}
                          {blog.updatedAt ? ` · ${fmtDate(blog.updatedAt)}` : ''}
                        </p>
                        {blog.excerpt && <p className="mt-1 line-clamp-2 text-xs leading-5 text-neutral-600">{blog.excerpt}</p>}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button type="button" onClick={() => setBlogForm({ ...blog })} className={ghostBtn}>
                          <Edit2 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button type="button" disabled={saving} onClick={() => toggleBlogStatus(blog)} className={ghostBtn}>
                          {blog.status === 'published' ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {blog.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        {deleteBlogId === blog.id ? (
                          <>
                            <button type="button" disabled={saving} onClick={() => removeBlog(blog.id)} className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-50">
                              Confirm delete
                            </button>
                            <button type="button" onClick={() => setDeleteBlogId(null)} className={ghostBtn}>Keep</button>
                          </>
                        ) : (
                          <button type="button" onClick={() => setDeleteBlogId(blog.id)} className={`${ghostBtn} text-red-700 hover:bg-red-50`}>
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ================= POLICIES ================= */}
      {section === 'policies' && !contentLoading && (
        <div className="space-y-5">
          <Card
            title="Policy page text"
            hint="Your text is shown at the top of that policy page as an owner update. The full legal policy below it stays unchanged. Leave empty for no change."
          >
            <div className="mb-4 flex flex-wrap gap-1.5">
              {(Object.keys(POLICY_LABELS) as PolicyKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPolicyKey(key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    policyKey === key ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                  }`}
                >
                  {POLICY_LABELS[key]}
                  {content.policies[key].trim() && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#0b7a43]" aria-label="has owner text" />}
                </button>
              ))}
            </div>
            <TextArea
              label={`${POLICY_LABELS[policyKey]} — owner text`}
              rows={8}
              value={content.policies[policyKey]}
              onChange={(v) => setContent((c) => ({ ...c, policies: { ...c.policies, [policyKey]: v } }))}
              placeholder="Write the update or full replacement notice for this policy. Blank line = new paragraph."
            />
          </Card>
          {saveBar('Save policy text')}
        </div>
      )}

      {/* ================= PRICING & FEES ================= */}
      {section === 'pricing' && (
        <div className="space-y-5">
          <Card title="Platform fee" hint="Fee taken from the professional payout when a job payment is released.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Platform fee (%)"
                type="number"
                value={content.pricing.platformFeePercent}
                onChange={(v) => patch('pricing', { platformFeePercent: v })}
                placeholder="6"
                hint="Saved with website content. If a fee setting exists below, save that too — it controls charging."
              />
              <Field
                label="Pricing note (optional)"
                value={content.pricing.note}
                onChange={(v) => patch('pricing', { note: v })}
                placeholder="e.g. No placement commission"
              />
            </div>
            {feeSettings.length > 0 && (
              <div className="mt-5 space-y-3 border-t border-neutral-100 pt-4">
                <p className="text-xs font-bold text-neutral-700">Live fee settings (control actual charging)</p>
                {feeSettings.map((item: any) => (
                  <div key={item.key} className="flex flex-wrap items-end gap-2">
                    <div className="min-w-[200px] flex-1">
                      <Field
                        label={item.key}
                        value={settingEdits[item.key] ?? String(item.value ?? '')}
                        onChange={(v) => setSettingEdits((d) => ({ ...d, [item.key]: v }))}
                      />
                    </div>
                    <button type="button" disabled={busyId === `setting-${item.key}`} onClick={() => saveSetting(item.key)} className={primaryBtn}>
                      {busyId === `setting-${item.key}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                      Save
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-5">{saveBar('Save fee & note')}</div>
          </Card>

          <Card
            title="Credit plans"
            hint="Price professionals pay for proposal credits."
            action={
              <button type="button" onClick={() => onNavigate('plans')} className={ghostBtn}>
                Open Plans & Boost tab
              </button>
            }
          >
            {plans.length === 0 ? (
              <EmptyState text="No credit plans loaded yet." />
            ) : (
              <div className="space-y-3">
                {plans.map((plan: any) => {
                  const edit = planEdits[plan.id] ?? {
                    price: String(plan.price ?? ''),
                    baseCredits: String(plan.baseCredits ?? ''),
                    bonusCredits: String(plan.bonusCredits ?? 0),
                  };
                  return (
                    <div key={plan.id} className="flex flex-wrap items-end gap-3 rounded-2xl bg-neutral-50 p-4">
                      <div className="min-w-[140px] flex-1">
                        <p className="text-sm font-extrabold text-neutral-900">{plan.name}</p>
                        <p className="text-xs text-neutral-500">
                          {plan.totalCredits ?? Number(plan.baseCredits || 0) + Number(plan.bonusCredits || 0)} credits · {plan.visibilityTier || 'STANDARD'}
                          {plan.isActive === false ? ' · INACTIVE' : ''}
                        </p>
                      </div>
                      <div className="w-32">
                        <Field label="Price (₹)" type="number" value={edit.price} onChange={(v) => setPlanEdits((d) => ({ ...d, [plan.id]: { ...edit, price: v } }))} />
                      </div>
                      <div className="w-32">
                        <Field label="Base credits" type="number" value={edit.baseCredits} onChange={(v) => setPlanEdits((d) => ({ ...d, [plan.id]: { ...edit, baseCredits: v } }))} />
                      </div>
                      <div className="w-32">
                        <Field label="Bonus credits" type="number" value={edit.bonusCredits} onChange={(v) => setPlanEdits((d) => ({ ...d, [plan.id]: { ...edit, bonusCredits: v } }))} />
                      </div>
                      <button type="button" disabled={busyId === `plan-${plan.id}` || !planEdits[plan.id]} onClick={() => savePlan(plan)} className={primaryBtn}>
                        {busyId === `plan-${plan.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                        Save
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card title="Boost packages" hint="Price to boost a customer requirement.">
            {boostPackages.length === 0 ? (
              <EmptyState text="No boost packages loaded yet." />
            ) : (
              <div className="space-y-3">
                {boostPackages.map((pkg: any) => {
                  const edit = boostEdits[pkg.id] ?? {
                    price: String(pkg.price ?? ''),
                    days: String(pkg.durationDays ?? ''),
                  };
                  return (
                    <div key={pkg.id} className="flex flex-wrap items-end gap-3 rounded-2xl bg-neutral-50 p-4">
                      <div className="min-w-[140px] flex-1">
                        <p className="text-sm font-extrabold text-neutral-900">{pkg.name}</p>
                        {pkg.description && <p className="text-xs text-neutral-500">{pkg.description}</p>}
                      </div>
                      <div className="w-32">
                        <Field label="Price (₹)" type="number" value={edit.price} onChange={(v) => setBoostEdits((d) => ({ ...d, [pkg.id]: { ...edit, price: v } }))} />
                      </div>
                      <div className="w-32">
                        <Field label="Days" type="number" value={edit.days} onChange={(v) => setBoostEdits((d) => ({ ...d, [pkg.id]: { ...edit, days: v } }))} />
                      </div>
                      <button type="button" disabled={busyId === `boost-${pkg.id}` || !boostEdits[pkg.id]} onClick={() => saveBoost(pkg)} className={primaryBtn}>
                        {busyId === `boost-${pkg.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                        Save
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}


      {/* ================= FEATURED LISTING ================= */}
      {section === 'featured' && (
        <div className="space-y-5">
          <Card
            title="Featured Listing — how it works"
            hint="Simple: turn Featured ON for a professional, pick days and order, then Save."
            action={
              <button type="button" onClick={loadFeatured} className={ghostBtn}>
                <RefreshCw className={`h-3.5 w-3.5 ${featuredLoading ? 'animate-spin' : ''}`} /> Refresh
              </button>
            }
          >
            <ul className="list-disc space-y-1.5 pl-5 text-xs leading-5 text-neutral-600">
              <li>Featured professionals show <strong className="text-neutral-900">first</strong> on the home page and on Find Professionals, with a yellow <strong className="text-amber-800">Featured</strong> badge.</li>
              <li><strong className="text-neutral-900">Order:</strong> lower number shows first (1, then 2, then 3…).</li>
              <li>
                Professionals can also buy Featured themselves with credits from their Credits page
                {featuredPlans.length > 0
                  ? `: ${featuredPlans.map((plan) => `${plan.days} days = ${plan.credits} credits`).join(', ')}.`
                  : '.'}{' '}
                Owner-set featured is free.
              </li>
              <li>Featured is a promoted listing only. It does <strong className="text-neutral-900">not</strong> mean the professional is verified or top-rated, and customers see that note.</li>
              <li>When the expiry date passes, the badge and first position stop automatically.</li>
            </ul>
            <p className="mt-3 text-xs font-bold text-neutral-800">
              {featuredPros.filter((pro) => isFeaturedActive(pro)).length} featured now · {featuredPros.length} professionals total
            </p>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {searchBox(featuredSearch, setFeaturedSearch, 'Search professionals…')}
          </div>

          {featuredLoading && !featuredLoaded ? (
            <EmptyState text="Loading professionals…" />
          ) : featuredError ? (
            <EmptyState text="" error={featuredError} onRetry={loadFeatured} />
          ) : featuredPros.filter((pro) => matches(pro, featuredSearch)).length === 0 ? (
            <EmptyState text={featuredPros.length === 0 ? 'No professionals yet. They will appear here once they join Vaziro.' : 'No professional matches this search.'} />
          ) : (
            <div className="space-y-3">
              {featuredPros
                .filter((pro) => matches(pro, featuredSearch))
                .map((pro) => {
                  const draft = featuredDrafts[pro.id] || draftForPro(pro);
                  const active = isFeaturedActive(pro);
                  const expired = pro.isFeatured && !active;
                  const original = draftForPro(pro);
                  const changed =
                    draft.featured !== original.featured ||
                    (draft.featured && draft.days !== original.days) ||
                    draft.order !== original.order;
                  const source = featuredSourceLabel(pro.featuredSource);
                  return (
                    <div key={pro.id} className={`rounded-3xl border bg-white p-5 shadow-2xs ${active ? 'border-amber-300' : 'border-neutral-200/90'}`}>
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                        <div className="flex min-w-0 flex-1 items-start gap-3.5">
                          {pro.avatarUrl ? (
                            <img src={pro.avatarUrl} alt="" className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-2 ring-emerald-100" />
                          ) : (
                            <div aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-500 text-lg font-black text-white ring-2 ring-emerald-100">
                              {initials(pro.name)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-sm font-extrabold text-neutral-900">{pro.name}</h4>
                              {active ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-900 ring-1 ring-inset ring-amber-300">
                                  <Sparkles className="h-3 w-3" /> Featured
                                </span>
                              ) : expired ? (
                                <span className="inline-flex rounded-full bg-neutral-200 px-2.5 py-0.5 text-[10px] font-black text-neutral-700">Featured expired</span>
                              ) : (
                                <span className="inline-flex rounded-full bg-neutral-100 px-2.5 py-0.5 text-[10px] font-black text-neutral-500">Not featured</span>
                              )}
                              {pro.isVerified && <span className="text-[10px] font-bold text-emerald-700">DigiLocker Verified</span>}
                            </div>
                            <p className="mt-0.5 truncate text-xs text-neutral-500">
                              {[pro.title, pro.categoryName, pro.serviceAreas.slice(0, 2).join(', ')].filter(Boolean).join(' · ') || 'Professional'}
                            </p>
                            <p className="mt-1 text-xs font-semibold text-neutral-600">
                              {active
                                ? `Featured until ${formatFeaturedUntil(pro.featuredUntil) || '—'}${source ? ` · ${source}` : ''}${pro.featuredOrder != null ? ` · Order ${pro.featuredOrder}` : ''}`
                                : expired
                                  ? `Was featured until ${formatFeaturedUntil(pro.featuredUntil)}${source ? ` · ${source}` : ''}`
                                  : 'Not featured yet'}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-end gap-3">
                          <label className="flex cursor-pointer items-center gap-2 pb-2.5 text-sm font-bold text-neutral-800">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={draft.featured}
                              aria-label={`Featured for ${pro.name}`}
                              onClick={() =>
                                setFeaturedDrafts((d) => ({
                                  ...d,
                                  [pro.id]: { ...draft, featured: !draft.featured, days: !draft.featured && draft.days === 0 && !active ? 7 : draft.days },
                                }))
                              }
                              className={`relative h-7 w-12 shrink-0 rounded-full transition cursor-pointer ${draft.featured ? 'bg-amber-400' : 'bg-neutral-300'}`}
                            >
                              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${draft.featured ? 'left-6' : 'left-1'}`} />
                            </button>
                            Featured
                          </label>

                          <div className="w-36">
                            <label className={labelCls}>Days</label>
                            <select
                              value={draft.days}
                              disabled={!draft.featured}
                              onChange={(e) => setFeaturedDrafts((d) => ({ ...d, [pro.id]: { ...draft, days: Number(e.target.value) } }))}
                              className={`${inputCls} disabled:opacity-40`}
                              aria-label={`Featured days for ${pro.name}`}
                            >
                              {active && <option value={0}>Keep expiry</option>}
                              <option value={7}>7 days</option>
                              <option value={15}>15 days</option>
                              <option value={30}>30 days</option>
                            </select>
                          </div>

                          <div className="w-28">
                            <label className={labelCls}>Order</label>
                            <input
                              type="number"
                              min={0}
                              inputMode="numeric"
                              value={draft.order}
                              disabled={!draft.featured}
                              placeholder="e.g. 1"
                              onChange={(e) => setFeaturedDrafts((d) => ({ ...d, [pro.id]: { ...draft, order: e.target.value } }))}
                              className={`${inputCls} disabled:opacity-40`}
                              aria-label={`Featured order for ${pro.name}`}
                            />
                          </div>

                          <button
                            type="button"
                            disabled={busyId === `featured-${pro.id}` || !changed}
                            onClick={() => saveFeatured(pro)}
                            className={primaryBtn}
                          >
                            {busyId === `featured-${pro.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                            Save
                          </button>
                        </div>
                      </div>
                      {draft.featured && draft.days > 0 && (
                        <p className="mt-3 text-[11px] font-semibold text-amber-800">
                          Saving will feature {pro.name} for {draft.days} days from today{draft.order.trim() ? `, order ${draft.order.trim()}` : ''}.
                        </p>
                      )}
                      {!draft.featured && active && (
                        <p className="mt-3 text-[11px] font-semibold text-red-700">
                          Saving will remove Featured now, before its expiry date.
                        </p>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* ================= QUOTES ================= */}
      {section === 'quotes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {searchBox(quoteSearch, setQuoteSearch, 'Search quotes…')}
            <button type="button" onClick={() => loadList('quotes')} className={ghostBtn}>
              <RefreshCw className={`h-3.5 w-3.5 ${quotes.loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
          {quotes.loading ? (
            <EmptyState text="Loading quotes…" />
          ) : quotes.error ? (
            <EmptyState text="" error={quotes.error} onRetry={() => loadList('quotes')} />
          ) : quotes.items.filter((q) => matches(q, quoteSearch)).length === 0 ? (
            <EmptyState text="No quotes yet. Professional quotations will appear here." />
          ) : (
            quotes.items
              .filter((q) => matches(q, quoteSearch))
              .map((q: any) => (
                <div key={q.id} className="rounded-3xl border border-neutral-200/90 bg-white p-5 shadow-2xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-extrabold text-neutral-900">
                          {q.requirement?.title || q.title || q.requirementTitle || 'Quotation'}
                        </h4>
                        <StatusBadge status={q.status} />
                      </div>
                      <p className="mt-1 text-xs leading-5 text-neutral-500">
                        {personName(q.professional?.user || q.professional || q.professionalProfile?.user || q.professionalProfile) &&
                          <>Professional: <span className="font-semibold text-neutral-700">{personName(q.professional?.user || q.professional || q.professionalProfile?.user || q.professionalProfile)}</span> · </>}
                        {personName(q.customer || q.requirement?.customer?.user || q.requirement?.customer) &&
                          <>Customer: <span className="font-semibold text-neutral-700">{personName(q.customer || q.requirement?.customer?.user || q.requirement?.customer)}</span> · </>}
                        {fmtDate(q.createdAt)}
                      </p>
                      {(q.message || q.coverLetter || q.description) && (
                        <p className="mt-2 line-clamp-3 max-w-2xl text-xs leading-5 text-neutral-600">{q.message || q.coverLetter || q.description}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-black text-neutral-900">
                        ₹{Number(q.proposedPrice ?? q.amount ?? q.price ?? q.quotedAmount ?? q.budget ?? 0).toLocaleString('en-IN')}
                      </p>
                      <p className="text-[11px] text-neutral-400">{q.estimatedTimeline ? `timeline: ${q.estimatedTimeline}` : q.priceType || q.rateType || 'quoted amount'}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end border-t border-neutral-100 pt-3">
                    {statusEditor('quotes', q, ['SUBMITTED', 'VIEWED', 'SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED'])}
                  </div>
                </div>
              ))
          )}
        </div>
      )}

      {/* ================= REFUNDS ================= */}
      {section === 'refunds' && (
        <div className="space-y-4">
          <Card title="How refunds are processed" hint="Refunds are initiated from Payments; this list tracks and verifies them.">
            <ol className="list-decimal space-y-1 pl-5 text-xs leading-5 text-neutral-600">
              <li>To send money, open Payments, view the payment, and use “Refund via Razorpay”.</li>
              <li>A refund already processed outside Vaziro can be added as “record only” there; it stays PENDING here.</li>
              <li>Enter its Razorpay refund id (starts with rfnd_) below and mark PROCESSED — Vaziro verifies the id, payment and amount with Razorpay first.</li>
              <li>Use Reconcile to sync a refund’s latest status from Razorpay.</li>
            </ol>
            <p className="mt-2 text-xs font-semibold text-neutral-700">
              {refunds.total} refund record(s) · page {refunds.page} of {refunds.pages}
            </p>
          </Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {searchBox(refundSearch, setRefundSearch, 'Search loaded refunds…')}
            <button type="button" onClick={() => loadList('refunds')} className={ghostBtn}>
              <RefreshCw className={`h-3.5 w-3.5 ${refunds.loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
          {refunds.loading ? (
            <EmptyState text="Loading refunds…" />
          ) : refunds.error ? (
            <EmptyState text="" error={refunds.error} onRetry={() => loadList('refunds')} />
          ) : refunds.items.filter((r) => matches(r, refundSearch)).length === 0 ? (
            <EmptyState text="No refund requests yet." />
          ) : (
            refunds.items
              .filter((r) => matches(r, refundSearch))
              .map((r: any) => (
                <div key={r.id} className="rounded-3xl border border-neutral-200/90 bg-white p-5 shadow-2xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-extrabold text-neutral-900">
                          {personName(r.payment?.user || r.user || r.customer) || r.email || 'Refund request'}
                        </h4>
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="mt-1 text-xs leading-5 text-neutral-500">
                        {r.reason || r.description || 'No reason given'} · {fmtDate(r.createdAt)}
                        {(r.payment?.job?.requirement?.title || r.jobId) ? ` · ${r.payment?.job?.requirement?.title || `Job ${String(r.jobId).slice(0, 8)}`}` : ''}
                        {r.providerRefundId ? ` · Provider refund ${r.providerRefundId}` : r.paymentId ? ` · Payment ${String(r.paymentId).slice(0, 12)}` : ''}
                      </p>
                      {r.adminNotes && <p className="mt-1 text-xs text-neutral-500">Note: {r.adminNotes}</p>}
                    </div>
                    <p className="text-lg font-black text-neutral-900">
                      ₹{Number(r.amount ?? r.amountInr ?? r.refundAmountInr ?? 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-end justify-end gap-2 border-t border-neutral-100 pt-3">
                    <div className="min-w-[220px]">
                      <label className={labelCls} htmlFor={`provider-refund-${r.id}`}>Razorpay refund id</label>
                      <input
                        id={`provider-refund-${r.id}`}
                        value={providerRefundIds[r.id] ?? r.providerRefundId ?? ''}
                        onChange={(e) => setProviderRefundIds((d) => ({ ...d, [r.id]: e.target.value }))}
                        placeholder="rfnd_… (required for PROCESSED)"
                        className={inputCls}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={busyId === `reconcile-${r.id}`}
                      onClick={() => reconcileRefund(r)}
                      className={ghostBtn}
                    >
                      {busyId === `reconcile-${r.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                      Reconcile
                    </button>
                    {statusEditor('refunds', r, ['PENDING', 'APPROVED', 'PROCESSING', 'PROCESSED', 'REJECTED', 'FAILED', 'CANCELLED'])}
                  </div>
                </div>
              ))
          )}
        </div>
      )}

      {section === 'refunds' && refunds.pages > 1 && (
        <div className="flex items-center justify-between text-xs font-bold text-neutral-700">
          <button type="button" disabled={refunds.page <= 1 || refunds.loading} onClick={() => loadList('refunds', refunds.page - 1)} className={ghostBtn}>Previous</button>
          <span>Page {refunds.page} of {refunds.pages} · {refunds.total} refunds</span>
          <button type="button" disabled={refunds.page >= refunds.pages || refunds.loading} onClick={() => loadList('refunds', refunds.page + 1)} className={ghostBtn}>Next</button>
        </div>
      )}

      {/* ================= CITIES ================= */}
      {section === 'cities' && (
        <div className="space-y-5">
          <Card title="Add a city" hint="New cities become available for professionals and customers.">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="City name" value={cityForm.name} onChange={(v) => setCityForm({ ...cityForm, name: v, slug: cityForm.slug || slugify(v) })} placeholder="e.g. Faridabad" />
              <Field label="Slug" value={cityForm.slug} onChange={(v) => setCityForm({ ...cityForm, slug: slugify(v) })} placeholder="faridabad" />
              <div>
                <label className={labelCls}>State / region</label>
                <select
                  value={cityForm.stateId || states[0]?.id || ''}
                  onChange={(e) => setCityForm({ ...cityForm, stateId: e.target.value })}
                  className={inputCls}
                >
                  {states.map((st: any) => (
                    <option key={st.id} value={st.id}>{st.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-3 pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-neutral-800">
                  <input type="checkbox" checked={cityForm.isActive} onChange={(e) => setCityForm({ ...cityForm, isActive: e.target.checked })} className="h-4 w-4 accent-[#0b7a43]" />
                  Active
                </label>
                <button type="button" disabled={busyId === 'city-add'} onClick={addCity} className={primaryBtn}>
                  {busyId === 'city-add' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  Add city
                </button>
              </div>
            </div>
          </Card>

          <Card
            title={`Service cities (${allCities.length})`}
            hint="Edit name, slug or active status. Use Locations tab to toggle whole regions."
            action={
              <button type="button" onClick={() => onNavigate('locations')} className={ghostBtn}>
                Open Locations tab
              </button>
            }
          >
            {allCities.length === 0 ? (
              <EmptyState text="No cities loaded yet." />
            ) : (
              <div className="space-y-2.5">
                {allCities.map((city: any) =>
                  cityEdit?.id === city.id ? (
                    <div key={city.id} className="grid gap-3 rounded-2xl bg-neutral-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
                      <Field label="City name" value={cityEdit?.name ?? ''} onChange={(v) => setCityEdit((c) => (c ? { ...c, name: v } : c))} />
                      <Field label="Slug" value={cityEdit?.slug ?? ''} onChange={(v) => setCityEdit((c) => (c ? { ...c, slug: slugify(v) } : c))} />
                      <div>
                        <label className={labelCls}>State / region</label>
                        <select value={cityEdit?.stateId ?? ''} onChange={(e) => setCityEdit((c) => (c ? { ...c, stateId: e.target.value } : c))} className={inputCls}>
                          {states.map((st: any) => (
                            <option key={st.id} value={st.id}>{st.name}</option>
                          ))}
                        </select>
                      </div>
                      <label className="flex cursor-pointer items-center gap-2 pt-6 text-sm font-bold text-neutral-800">
                        <input type="checkbox" checked={Boolean(cityEdit?.isActive)} onChange={(e) => setCityEdit((c) => (c ? { ...c, isActive: e.target.checked } : c))} className="h-4 w-4 accent-[#0b7a43]" />
                        Active
                      </label>
                      <div className="flex items-end gap-2">
                        <button type="button" disabled={busyId === `city-${city.id}`} onClick={saveCity} className={primaryBtn}>
                          {busyId === `city-${city.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                          Save
                        </button>
                        <button type="button" onClick={() => setCityEdit(null)} className={ghostBtn}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div key={city.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-neutral-50 px-4 py-3">
                      <MapPin className="h-4 w-4 shrink-0 text-[#0b7a43]" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-neutral-900">{city.name}</p>
                        <p className="text-xs text-neutral-500">{city.stateName} · /{city.slug}</p>
                      </div>
                      <StatusBadge status={city.isActive ? 'ACTIVE' : 'INACTIVE'} />
                      <button
                        type="button"
                        onClick={() => setCityEdit({ id: city.id, name: city.name, slug: city.slug || slugify(city.name), stateId: city.stateId, isActive: Boolean(city.isActive) })}
                        className={ghostBtn}
                      >
                        <Edit2 className="h-3.5 w-3.5" /> Edit
                      </button>
                      {deleteCityId === city.id ? (
                        <>
                          <button type="button" disabled={busyId === `city-del-${city.id}`} onClick={() => removeCity(city.id)} className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-50">
                            Confirm delete
                          </button>
                          <button type="button" onClick={() => setDeleteCityId(null)} className={ghostBtn}>Keep</button>
                        </>
                      ) : (
                        <button type="button" onClick={() => setDeleteCityId(city.id)} className={`${ghostBtn} text-red-700 hover:bg-red-50`}>
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      )}
                    </div>
                  )
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ================= AUDIT LOG ================= */}
      {section === 'audit' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {searchBox(auditSearch, setAuditSearch, 'Search audit log…')}
            <button type="button" onClick={() => loadList('audit')} className={ghostBtn}>
              <RefreshCw className={`h-3.5 w-3.5 ${audit.loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
          {audit.loading ? (
            <EmptyState text="Loading audit log…" />
          ) : audit.error ? (
            <EmptyState text="" error={audit.error} onRetry={() => loadList('audit')} />
          ) : audit.items.filter((a) => matches(a, auditSearch)).length === 0 ? (
            <EmptyState text="No audit entries yet. Admin changes will be recorded here." />
          ) : (
            <div className="overflow-hidden rounded-3xl border border-neutral-200/90 bg-white shadow-2xs">
              {audit.items
                .filter((a) => matches(a, auditSearch))
                .map((a: any, i: number) => (
                  <div key={a.id || i} className={`flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:gap-4 ${i > 0 ? 'border-t border-neutral-100' : ''}`}>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-neutral-900">
                        {String(a.action || a.event || a.type || 'Change').replace(/_/g, ' ')}
                        {(a.entityType || a.entity || a.resource) && (
                          <span className="font-semibold text-neutral-500"> · {a.entityType || a.entity || a.resource}{a.entityId ? ` ${String(a.entityId).slice(0, 8)}` : ''}</span>
                        )}
                      </p>
                      <p className="truncate text-xs text-neutral-500">
                        {personName(a.actor || a.user || a.admin) || a.actorEmail || a.email || 'System'}
                        {(a.details || a.description || a.message || a.metadata) ? ` — ${typeof (a.details || a.description || a.message || a.metadata) === 'string' ? a.details || a.description || a.message || a.metadata : JSON.stringify(a.details || a.metadata)}` : ''}
                      </p>
                    </div>
                    <p className="shrink-0 text-xs font-semibold text-neutral-400">{fmtDate(a.createdAt || a.timestamp)}</p>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
