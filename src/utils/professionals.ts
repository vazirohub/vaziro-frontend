import { PublicProfessionalProfile, Requirement } from '../types';

const norm = (v?: string | null) => (v || '').trim().toLowerCase().replace(/\s+/g, ' ');

/** Infer a category slug from a professional's title when the API has no category. */
export function inferCategorySlug(title?: string | null, categorySlug?: string | null, categoryName?: string | null): string {
  if (categorySlug) return categorySlug;
  const t = `${norm(title)} ${norm(categoryName)}`;
  if (/physio|rehab/.test(t)) return 'physiotherapist';
  if (/nurse|nursing|gnm|critical care/.test(t)) return 'home-nurse';
  if (/elder|geriatric|caregiver|companion|attendant/.test(t)) return 'elderly-caregiver';
  if (/cook|chef|kitchen/.test(t)) return 'home-cook-chef';
  if (/tutor|teacher|maths|math|science|english|academic/.test(t)) return 'home-tutor';
  if (/yoga/.test(t)) return 'yoga-instructor';
  if (/fitness|trainer|gym|workout/.test(t)) return 'fitness-trainer';
  if (/nanny|baby|japa|newborn/.test(t)) return 'nanny-baby-care';
  return '';
}

export function quoteLink(pro: Pick<PublicProfessionalProfile, 'id' | 'title' | 'category'>): string {
  const slug = inferCategorySlug(pro.title, pro.category?.slug, pro.category?.name);
  const params = new URLSearchParams({ prefProfessional: pro.id });
  if (slug) params.set('category', slug);
  return `/post-requirement?${params.toString()}`;
}

/** Dedupe by id, then by name+title (seed data contains near-duplicates). */
export function dedupeProfessionals(list: PublicProfessionalProfile[]): PublicProfessionalProfile[] {
  const seen = new Set<string>();
  return (list || []).filter((p) => {
    if (!p) return false;
    const keys = [p.id ? `id:${p.id}` : '', `nt:${norm(p.name)}|${norm(p.title)}`].filter(Boolean);
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
}

export function dedupeRequirements(list: Requirement[]): Requirement[] {
  const seen = new Set<string>();
  return (list || []).filter((r) => {
    if (!r) return false;
    const customer = r.customerId || r.customerTrust?.firstName || '';
    const keys = [r.id ? `id:${r.id}` : '', `tdc:${norm(r.title)}|${norm(r.description)}|${norm(customer)}`].filter(Boolean);
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
}

/** Real names, tidily capitalised for display (data itself is unchanged). */
export function formatPersonName(name?: string | null): string {
  return (name || '').trim().replace(/\s+/g, ' ').split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w)).join(' ');
}

export function initials(name?: string | null): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'V';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}

/** Featured only counts while it has not expired. */
export function isFeaturedActive(
  pro?: { isFeatured?: boolean | null; featuredUntil?: string | null } | null
): boolean {
  if (!pro?.isFeatured) return false;
  if (!pro.featuredUntil) return true;
  const until = new Date(pro.featuredUntil).getTime();
  return Number.isNaN(until) || until > Date.now();
}

const featuredOrderValue = (pro: PublicProfessionalProfile): number => {
  const order = Number(pro.featuredOrder);
  return pro.featuredOrder != null && Number.isFinite(order) ? order : Number.MAX_SAFE_INTEGER;
};

/**
 * Featured professionals first (lowest featuredOrder first), everyone else
 * keeps the order the API returned (e.g. highest rating).
 */
export function sortFeaturedFirst<T extends PublicProfessionalProfile>(list: T[]): T[] {
  return [...(list || [])]
    .map((pro, index) => ({ pro, index }))
    .sort((a, b) => {
      const af = isFeaturedActive(a.pro);
      const bf = isFeaturedActive(b.pro);
      if (af !== bf) return af ? -1 : 1;
      if (af && bf) {
        const byOrder = featuredOrderValue(a.pro) - featuredOrderValue(b.pro);
        if (byOrder !== 0) return byOrder;
      }
      return a.index - b.index;
    })
    .map(({ pro }) => pro);
}

// Featured pricing is loaded from the API only; there is no purchasable
// fallback plan list in the frontend.

/** Friendly label for where a featured listing came from. */
export function featuredSourceLabel(source?: string | null): string {
  const value = String(source || '').trim().toUpperCase();
  if (!value) return '';
  if (/OWNER|ADMIN|MANUAL|FREE/.test(value)) return 'Set by owner';
  if (/CREDIT|PAID|PURCHASE|BOUGHT|SELF/.test(value)) return 'Bought with credits';
  return value.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

export function formatFeaturedUntil(value?: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
