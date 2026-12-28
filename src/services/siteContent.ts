import { useEffect, useState } from 'react';
import { api } from './api';

/**
 * Owner-managed website content (CMS).
 *
 * Canonical shape stored via PUT /admin/site-content and read from the public
 * GET /site-content. Every field is optional: an empty string means "use the
 * built-in website copy", so the site never breaks if content is unset or the
 * endpoint is unavailable.
 *
 * The normaliser also accepts flat aliases (bannerText, heroHeadline, …) and
 * `{ content: {…} }` / `{ value: "…" }` wrappers, so it keeps working if the
 * backend stores the payload slightly differently.
 */

export type PolicyKey =
  | 'terms'
  | 'privacy'
  | 'consent'
  | 'refund'
  | 'grievance'
  | 'cookie'
  | 'disclaimer';

export interface CmsBlog {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  body: string;
  imageUrl: string;
  status: 'published' | 'draft';
  updatedAt?: string;
}

export interface SiteContent {
  banner: { enabled: boolean; text: string; linkLabel: string; linkUrl: string };
  home: { headline: string; subtext: string; ctaLabel: string; ctaUrl: string };
  about: { title: string; body: string };
  contact: { email: string; phone: string; whatsapp: string };
  social: { instagram: string; facebook: string; youtube: string; linkedin: string; x: string };
  policies: Record<PolicyKey, string>;
  pricing: { platformFeePercent: string; note: string };
  blogs: CmsBlog[];
}

export const emptySiteContent = (): SiteContent => ({
  banner: { enabled: false, text: '', linkLabel: '', linkUrl: '' },
  home: { headline: '', subtext: '', ctaLabel: '', ctaUrl: '' },
  about: { title: '', body: '' },
  contact: { email: '', phone: '', whatsapp: '' },
  social: { instagram: '', facebook: '', youtube: '', linkedin: '', x: '' },
  policies: { terms: '', privacy: '', consent: '', refund: '', grievance: '', cookie: '', disclaimer: '' },
  pricing: { platformFeePercent: '', note: '' },
  blogs: [],
});

const str = (v: any): string => (typeof v === 'string' ? v : v == null ? '' : String(v));
const bool = (v: any, fallback = false): boolean =>
  typeof v === 'boolean' ? v : v === 'true' ? true : v === 'false' ? false : fallback;

export const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);

const normalizeBlog = (raw: any, index: number): CmsBlog | null => {
  if (!raw || typeof raw !== 'object') return null;
  const title = str(raw.title).trim();
  const slug = slugify(str(raw.slug) || title);
  if (!title || !slug) return null;
  const statusRaw = str(raw.status).toLowerCase();
  return {
    id: str(raw.id) || `cms-${slug}-${index}`,
    slug,
    title,
    category: str(raw.category).trim() || 'Guides',
    excerpt: str(raw.excerpt || raw.description || raw.summary).trim(),
    body: str(raw.body || raw.content || raw.intro),
    imageUrl: str(raw.imageUrl || raw.coverImageUrl || raw.image || raw.featuredImage).trim(),
    status:
      statusRaw === 'draft' || raw.published === false || raw.isPublished === false
        ? 'draft'
        : 'published',
    updatedAt: str(raw.updatedAt || raw.publishedAt || raw.createdAt) || undefined,
  };
};

/** Unwrap `{ data }`, `{ content }`, `{ siteContent }`, `{ value: json }` etc. */
const unwrap = (raw: any): any => {
  let cur = raw;
  for (let i = 0; i < 4 && cur && typeof cur === 'object'; i += 1) {
    if (cur.content && typeof cur.content === 'object' && (cur.content.banner || cur.content.home || cur.content.blogs || cur.content.policies)) {
      cur = cur.content;
    } else if (cur.siteContent && typeof cur.siteContent === 'object') {
      cur = cur.siteContent;
    } else if (typeof cur.value === 'string' && cur.value.trim().startsWith('{')) {
      try { cur = JSON.parse(cur.value); } catch { break; }
    } else if (cur.data && typeof cur.data === 'object' && !cur.banner && !cur.home && !cur.blogs) {
      cur = cur.data;
    } else break;
  }
  return cur && typeof cur === 'object' ? cur : {};
};

const policyBody = (v: any): string =>
  typeof v === 'string' ? v : v && typeof v === 'object' ? str(v.body ?? v.text) : '';

/**
 * Backend ships generic defaults for hero/about/contact. Those are NOT owner
 * edits, so treat them as empty — otherwise deploying the CMS would replace
 * the current home hero copy before the owner changes anything.
 */
const BACKEND_DEFAULTS = new Set([
  'Hire verified professionals near you',
  'Post your requirement, compare quotes from verified professionals, and pay securely only when the work is done.',
  'Post a Requirement',
]);
const notDefault = (v: string): string => (BACKEND_DEFAULTS.has(v.trim()) ? '' : v);

export const normalizeSiteContent = (rawInput: any): SiteContent => {
  const raw = unwrap(rawInput);
  const banner = raw.banner && typeof raw.banner === 'object' ? raw.banner : {};
  const home = raw.home && typeof raw.home === 'object' ? raw.home : raw.hero && typeof raw.hero === 'object' ? raw.hero : {};
  const about = raw.about && typeof raw.about === 'object' ? raw.about : {};
  const contact = raw.contact && typeof raw.contact === 'object' ? raw.contact : {};
  const social = raw.social && typeof raw.social === 'object' ? raw.social : raw.socialLinks && typeof raw.socialLinks === 'object' ? raw.socialLinks : {};
  const policies = raw.policies && typeof raw.policies === 'object' ? raw.policies : {};
  const pricing = raw.pricing && typeof raw.pricing === 'object' ? raw.pricing : {};
  const blogsRaw = Array.isArray(raw.blogs) ? raw.blogs : Array.isArray(raw.cmsBlogs) ? raw.cmsBlogs : [];

  return {
    banner: {
      enabled: bool(banner.enabled ?? raw.bannerEnabled, Boolean(str(banner.text || raw.bannerText).trim())),
      text: str(banner.text ?? raw.bannerText),
      linkLabel: str(banner.linkLabel ?? banner.linkText ?? banner.ctaLabel ?? raw.bannerLinkLabel),
      linkUrl: str(banner.linkUrl ?? banner.url ?? banner.href ?? raw.bannerLinkUrl ?? raw.bannerUrl),
    },
    home: {
      headline: notDefault(str(home.headline ?? home.heroTitle ?? home.title ?? raw.heroHeadline ?? raw.homeHeadline)),
      subtext: notDefault(str(home.subtext ?? home.heroSubtitle ?? home.subtitle ?? home.description ?? raw.heroSubtext ?? raw.homeSubtext)),
      ctaLabel: notDefault(str(home.ctaLabel ?? home.heroCtaText ?? home.ctaText ?? raw.heroCtaLabel ?? raw.homeCtaLabel)),
      ctaUrl: str(home.ctaUrl ?? home.heroCtaUrl ?? home.ctaLink ?? raw.heroCtaUrl ?? raw.homeCtaUrl),
    },
    about: {
      title: str(about.title ?? raw.aboutTitle),
      body: str(about.body ?? about.text ?? raw.aboutBody ?? raw.aboutText),
    },
    contact: {
      email: str(contact.email ?? raw.contactEmail),
      phone: str(contact.phone ?? raw.contactPhone),
      whatsapp: str(contact.whatsapp ?? contact.whatsApp ?? raw.contactWhatsapp ?? raw.whatsapp),
    },
    social: {
      instagram: str(social.instagram ?? raw.instagramUrl),
      facebook: str(social.facebook ?? raw.facebookUrl),
      youtube: str(social.youtube ?? raw.youtubeUrl),
      linkedin: str(social.linkedin ?? raw.linkedinUrl),
      x: str(social.x ?? social.twitter ?? raw.xUrl ?? raw.twitterUrl),
    },
    policies: {
      terms: policyBody(policies.terms ?? policies.termsOfService ?? raw.policyTerms),
      privacy: policyBody(policies.privacy ?? policies.privacyPolicy ?? raw.policyPrivacy),
      consent: policyBody(policies.consent ?? policies.consentPolicy ?? raw.policyConsent),
      refund: policyBody(policies.refund ?? policies.refundPolicy ?? raw.policyRefund),
      grievance: policyBody(policies.grievance ?? policies.grievancePolicy ?? raw.policyGrievance),
      cookie: policyBody(policies.cookie ?? policies.cookiePolicy ?? raw.policyCookie),
      disclaimer: policyBody(policies.disclaimer ?? raw.policyDisclaimer),
    },
    pricing: {
      platformFeePercent: str(
        pricing.platformFeePercent ??
          pricing.platformFee ??
          raw.fees?.platformFeePercentage ??
          raw.platformFeePercent ??
          raw.platformFee
      ),
      note: str(pricing.note ?? raw.pricingNote),
    },
    blogs: blogsRaw.map(normalizeBlog).filter(Boolean) as CmsBlog[],
  };
};

/**
 * Payload for PUT /admin/site-content. Sends the backend's canonical field
 * names (heroTitle, linkText, fees.platformFeePercentage, policy objects…)
 * alongside this app's aliases; the backend schema passes unknown keys
 * through, and fees.platformFeePercentage is synced to the setting payment
 * code actually charges.
 */
export const siteContentPayload = (content: SiteContent) => {
  const fee = Number(content.pricing.platformFeePercent);
  // Backend only accepts http(s)/site-relative links; fix owner shorthand
  // ("post-requirement", "instagram.com/x") instead of failing the save.
  const internal = (v: string) => {
    const t = v.trim();
    return !t || t.startsWith('/') || t.startsWith('#') || /^https?:\/\//i.test(t) ? t : `/${t}`;
  };
  const external = (v: string) => {
    const t = v.trim();
    return !t || /^https?:\/\//i.test(t) || t.startsWith('/') ? t : `https://${t}`;
  };
  content = {
    ...content,
    banner: { ...content.banner, linkUrl: internal(content.banner.linkUrl) },
    home: { ...content.home, ctaUrl: internal(content.home.ctaUrl) },
    social: {
      instagram: external(content.social.instagram),
      facebook: external(content.social.facebook),
      youtube: external(content.social.youtube),
      linkedin: external(content.social.linkedin),
      x: external(content.social.x),
    },
    blogs: content.blogs.map((b) => ({ ...b, imageUrl: external(b.imageUrl) })),
  };
  const doc = {
    ...content,
    banner: { ...content.banner, linkText: content.banner.linkLabel },
    home: {
      ...content.home,
      heroTitle: content.home.headline,
      heroSubtitle: content.home.subtext,
      heroCtaText: content.home.ctaLabel,
      heroCtaUrl: content.home.ctaUrl,
    },
    social: { ...content.social, twitter: content.social.x },
    policies: {
      ...content.policies,
      termsOfService: { title: 'Terms of Service', body: content.policies.terms },
      privacyPolicy: { title: 'Privacy Policy', body: content.policies.privacy },
      refundPolicy: { title: 'Refund Policy', body: content.policies.refund },
      cookiePolicy: { title: 'Cookie Policy', body: content.policies.cookie },
      consentPolicy: { title: 'Consent Policy', body: content.policies.consent },
      grievancePolicy: { title: 'Grievance Policy', body: content.policies.grievance },
    },
    blogs: content.blogs.map((b) => ({ ...b, coverImageUrl: b.imageUrl })),
    ...(content.pricing.platformFeePercent.trim() !== '' && Number.isFinite(fee)
      ? { fees: { platformFeePercentage: fee } }
      : {}),
  };
  return { ...doc, content: doc };
};

// ---- Shared public fetch (one request per page load, cached) ----
let cache: SiteContent | null = null;
let inflight: Promise<SiteContent> | null = null;
const listeners = new Set<(c: SiteContent) => void>();

export const fetchSiteContent = (force = false): Promise<SiteContent> => {
  if (cache && !force) return Promise.resolve(cache);
  if (inflight && !force) return inflight;
  inflight = api
    .getSiteContent()
    .then((res: any) => normalizeSiteContent(res?.data?.data ?? res?.data))
    .catch(() => emptySiteContent())
    .then((content) => {
      cache = content;
      listeners.forEach((fn) => fn(content));
      return content;
    })
    .finally(() => { inflight = null; });
  return inflight;
};

/** Public CMS content; returns empty content until loaded / if unavailable. */
export const useSiteContent = (): SiteContent => {
  const [content, setContent] = useState<SiteContent>(cache ?? emptySiteContent());
  useEffect(() => {
    let alive = true;
    const onChange = (c: SiteContent) => { if (alive) setContent(c); };
    listeners.add(onChange);
    fetchSiteContent().then(onChange);
    return () => { alive = false; listeners.delete(onChange); };
  }, []);
  return content;
};

/** Split owner-written plain text into paragraphs (blank line = new paragraph). */
export const textParagraphs = (text: string): string[] =>
  text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
