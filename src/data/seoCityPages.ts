import { SEO_SERVICES, SeoService } from './seoServices';

/* City-wise SEO pages: people search "home nurse in Noida", not
   "home nurse in Delhi NCR". Each of the 8 services gets a separate
   page for Noida, Delhi, Gurugram (Gurgaon) and Ghaziabad — 32 pages —
   while the Delhi NCR hub pages stay as they are. Photo/video reuse the
   service's own media; headings, areas, local context and FAQs are
   written per city. */
export interface SeoCity {
  slug: string; name: string; alsoKnownAs?: string;
  areas: string[]; housing: string; localNote: string; travelNote: string;
}
export const SEO_CITIES: SeoCity[] = [
  { slug: 'noida', name: 'Noida',
    areas: ['Sector 18', 'Sector 26', 'Sector 50', 'Sector 62', 'Sector 76', 'Sector 78', 'Sector 93', 'Sector 104', 'Sector 119', 'Sector 128', 'Sector 137', 'Sector 150', 'Greater Noida West (Noida Extension)', 'Greater Noida — Alpha, Beta, Delta and Pari Chowk'],
    housing: 'high-rise societies, gated apartments and independent houses across its sectors',
    localNote: 'Noida families often live in large apartment societies where a professional who already serves nearby sectors can reach your home on a fixed daily schedule without long travel. Many households here have both partners working in Sector 62, Sector 63 or the expressway offices, so dependable morning and evening timings matter as much as the service itself.',
    travelNote: 'When you post your requirement, mention your sector and society name. Professionals quote more accurately when they know whether you are near the Sector 18–50 belt, the Sector 76–137 expressway side, or Greater Noida West.' },
  { slug: 'delhi', name: 'Delhi',
    areas: ['Rohini', 'Pitampura', 'Paschim Vihar', 'Rajouri Garden', 'Karol Bagh', 'Lajpat Nagar', 'Defence Colony', 'Greater Kailash', 'Vasant Kunj', 'Saket', 'Hauz Khas', 'Mayur Vihar', 'Preet Vihar', 'Dilshad Garden', 'Dwarka', 'Janakpuri'],
    housing: 'independent floors, DDA flats, colonies and apartment societies across North, South, East and West Delhi',
    localNote: 'Delhi is not one market — a family in Rohini and a family in Greater Kailash need professionals from completely different neighbourhoods. Hiring someone who already works in your part of Delhi means shorter travel, more reliable timings and easier replacement if a day is missed.',
    travelNote: 'Share your locality and nearest metro station in your requirement. Delhi professionals plan their day around metro and bus routes, so a clear landmark helps you get faster, more realistic quotations.' },
  { slug: 'gurugram', name: 'Gurugram', alsoKnownAs: 'Gurgaon',
    areas: ['DLF Phase 1–5', 'Cyber City', 'Golf Course Road', 'Golf Course Extension Road', 'Sushant Lok', 'South City', 'Sector 56', 'Sector 57', 'Sector 65', 'Sector 82', 'Palam Vihar', 'Sohna Road', 'MG Road', 'New Gurugram sectors'],
    housing: 'condominiums, gated communities and plotted colonies along Golf Course Road, Sohna Road and the newer sectors',
    localNote: 'In Gurugram (Gurgaon), most families live in condominiums and gated communities where society entry rules, lift access and fixed visiting hours shape how home services work. A professional familiar with your society or the Golf Course Road and Sohna Road corridors will settle into the routine much faster.',
    travelNote: 'Mention your society or condominium name and preferred timings when you post. Gurugram professionals often cover a cluster of nearby societies, so naming your exact location gets you quotations from people who can actually reach you daily.' },
  { slug: 'ghaziabad', name: 'Ghaziabad',
    areas: ['Indirapuram', 'Vaishali', 'Vasundhara', 'Kaushambi', 'Raj Nagar', 'Raj Nagar Extension', 'Shastri Nagar', 'Kavi Nagar', 'Crossing Republik', 'Wave City', 'NH-9 corridor', 'Sahibabad'],
    housing: 'apartment societies and independent houses across Indirapuram, Vaishali, Raj Nagar and the newer NH-9 developments',
    localNote: 'Ghaziabad families in Indirapuram, Vaishali and Raj Nagar Extension usually prefer professionals from within the city rather than someone travelling in from Delhi or Noida — shorter travel means better punctuality and a rate that reflects local costs, not a long commute.',
    travelNote: 'Add your locality — Indirapuram, Vaishali, Raj Nagar Extension, Crossing Republik or elsewhere — and your timings. Local professionals can then quote for a daily routine they can genuinely sustain.' },
];

/* One local angle per service, combined with the city context above so
   every city page reads differently, not just with the city name swapped. */
const SERVICE_ANGLE: Record<string, string> = {
  'home-nurse': 'For nursing care, continuity matters: the same nurse who knows the patient’s medicines, dressing schedule and doctor’s instructions should ideally visit every day. That is far easier when the nurse lives in the same city and can also reach you for an unscheduled visit if the patient’s condition changes.',
  'physiotherapist': 'Physiotherapy works through regular sessions over weeks, so a physiotherapist based nearby — who can keep a steady schedule and adjust session timings around the patient’s energy and pain levels — usually gets better results than occasional long-distance visits.',
  'elderly-caregiver': 'For elderly parents, a familiar face and a fixed routine bring comfort. A caregiver from the same city can build that routine, accompany your parent for walks and doctor visits nearby, and stay reachable for the family on short notice.',
  'home-cook-chef': 'A home cook’s value is in showing up at the same time every day with fresh, familiar food. A cook who already works in nearby homes understands local tastes, grocery options and society kitchen routines, and can keep meal timings dependable.',
  'home-tutor': 'Children learn better with a tutor who comes consistently, understands the school’s pace and can add extra sessions before exams. A tutor from your own city can align with the school calendar and reach your home without long travel eating into study time.',
  'baby-caregiver-japa-maid': 'Newborn care runs on the baby’s clock, not office hours. A japa maid or baby caregiver based in your city can start early, stay flexible around feeding and sleep routines, and support the new mother through the first demanding weeks.',
  'fitness-trainer': 'Fitness results come from showing up several times a week. A trainer who lives nearby can keep early-morning or evening slots consistent, use your society gym or home space well, and adjust the plan as your strength improves.',
  'yoga-instructor': 'Yoga is a daily habit, and a local instructor makes that habit stick — regular morning sessions at home, gentle corrections in person, and a practice adapted to your age, health conditions and family members joining in.',
};

export interface SeoCityPage {
  path: string; service: SeoService; city: SeoCity;
  title: string; description: string; h1: string; intro: string;
  keyword: string; imageAlt: string; overview: string[]; areasText: string;
  faqs: { q: string; a: string }[];
}

const baseOf = (s: SeoService) => s.path.replace(/-delhi-ncr$/, '');
const cityLabel = (c: SeoCity) => (c.alsoKnownAs ? `${c.name} (${c.alsoKnownAs})` : c.name);

function buildPage(service: SeoService, city: SeoCity): SeoCityPage {
  const name = service.name;
  const lower = name.toLowerCase();
  const keyword = `${lower} in ${city.name}`;
  const areasShort = city.areas.slice(0, 6).join(', ');
  return {
    path: `${baseOf(service)}-${city.slug}`,
    service, city, keyword,
    title: `${name} in ${cityLabel(city)} | Hire at Home — Vaziro`,
    description: `Hire a ${lower} in ${city.name} — ${areasShort} and nearby areas. Compare independent ${lower} profiles, check verification badges and get quotations free on Vaziro, with no placement commission.`,
    h1: `${name} in ${cityLabel(city)}, at your home`,
    intro: `Looking for a ${lower} in ${city.name}? Vaziro connects ${city.name} families directly with independent professionals serving ${areasShort} and surrounding localities. Post your requirement free, compare profiles and quotations, chat directly and hire — with no placement commission.`,
    imageAlt: `${name} helping a family at home in ${city.name}`,
    overview: [
      `${city.localNote} That is exactly why Vaziro keeps ${city.name} separate: when you search for a ${lower} in ${city.name}, you should see professionals who actually serve ${city.name} — its ${city.housing} — not a generic list for the whole region.`,
      SERVICE_ANGLE[service.category] || '',
      `On Vaziro you post your ${lower} requirement for ${city.name} free of charge, independent professionals respond with their profiles and quotations, and you chat with them directly before hiring. Profiles show the verification badges each professional has completed, including DigiLocker identity verification where available. There is no placement commission, so the rate you agree is the rate the professional receives.`,
    ].filter(Boolean),
    areasText: `${name} enquiries on Vaziro cover ${city.name} localities including ${city.areas.join(', ')}. Availability depends on the professional’s existing schedule and your exact locality, so share your area and timings when you post. ${city.travelNote}`,
    faqs: [
      { q: `How do I hire a ${lower} in ${city.name} through Vaziro?`,
        a: `Post your requirement free with your ${city.name} locality and timings, compare profiles and quotations from independent professionals serving ${city.name}, chat directly, check the verification badge on the profile, and hire the person who fits your home and budget. Vaziro charges no placement commission.` },
      { q: `Which areas of ${city.name} can I hire a ${lower} in?`,
        a: `You can enquire across ${city.name}, including ${areasShort} and nearby localities. Availability varies by area and schedule, so mention your exact locality in your requirement for accurate quotations.` },
      { q: `What does a ${lower} cost in ${city.name}?`,
        a: `Rates in ${city.name} depend on the work involved, hours, experience and whether you need daily, part-time or live-in support. Each professional on Vaziro sets their own rate, so compare quotations for your exact requirement before hiring — there is no placement commission added.` },
      { q: `Are ${lower} profiles for ${city.name} identity checked?`,
        a: `Profiles show the verification badges each professional has completed, including DigiLocker identity verification where available. Always check the badge on the individual profile and speak with the professional before confirming anyone at home.` },
      ...service.faqs.slice(2),
    ],
  };
}

export const SEO_CITY_PAGES: SeoCityPage[] =
  SEO_SERVICES.flatMap((s) => SEO_CITIES.map((c) => buildPage(s, c)));

export const seoCityPageByPath = (p: string) => SEO_CITY_PAGES.find((x) => x.path === p);
export const cityPagesForService = (s: SeoService) => SEO_CITY_PAGES.filter((x) => x.service.path === s.path);
export const cityPagesForCity = (c: SeoCity) => SEO_CITY_PAGES.filter((x) => x.city.slug === c.slug);
