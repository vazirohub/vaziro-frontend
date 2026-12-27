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

export function initials(name?: string | null): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'V';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}
