// Per-route SEO meta injected server-side so crawlers and link previews
// see the right title/description/canonical for every page (SPA shell).
const ROUTE_META = {
 "/": null,
 "/professionals": {
  "title": "Verified Home Care Professionals in Delhi NCR | Vaziro",
  "description": "Browse independent home nurses, elderly caregivers, physiotherapists, home cooks and home tutors in Delhi, Noida and Gurugram. Compare profiles and quotes free on Vaziro."
 },
 "/requirements": {
  "title": "Home Care Jobs & Customer Requirements in Delhi NCR | Vaziro",
  "description": "Independent professionals: find home care, nursing, physiotherapy, cooking and tutoring requirements from families across Delhi NCR on Vaziro."
 },
 "/post-requirement": {
  "title": "Post a Home Care Requirement Free in Delhi NCR | Vaziro",
  "description": "Post your home nurse, caregiver, physiotherapist, cook or tutor requirement free and compare quotations from independent professionals in Delhi NCR."
 },
 "/about": {
  "title": "About Vaziro | Verified Home Care Marketplace in Delhi NCR",
  "description": "Vaziro by Proanta Technologies connects Delhi NCR families directly with independent home care professionals — no placement commission."
 },
 "/workflow-preview": {
  "title": "How Vaziro Works | Hire Home Care Professionals in Delhi NCR",
  "description": "Post a requirement free, compare quotations, chat directly and hire independent home care professionals across Delhi NCR on Vaziro."
 },
 "/terms": {
  "title": "Terms & Conditions | Vaziro",
  "description": "Terms and conditions for using Vaziro, the home care professionals marketplace in Delhi NCR."
 },
 "/privacy": {
  "title": "Privacy Policy | Vaziro",
  "description": "How Vaziro collects, uses and protects your personal data."
 },
 "/refund-policy": {
  "title": "Refund Policy | Vaziro",
  "description": "Refund policy for payments made through Vaziro."
 },
 "/disclaimer": {
  "title": "Disclaimer | Vaziro",
  "description": "Important disclaimer for home care services booked through Vaziro."
 },
 "/consent": {
  "title": "Consent Policy | Vaziro",
  "description": "How Vaziro asks for unticked, purpose-wise consent and how to withdraw it."
 },
 "/grievance": {
  "title": "Grievance Policy | Vaziro",
  "description": "How to raise a complaint about a Vaziro job, payment, profile, content or privacy issue."
 },
 "/cookie-policy": {
  "title": "Cookie Policy | Vaziro",
  "description": "Cookies and essential local storage used by vaziro.in."
 },
 "/services/home-nurse-delhi-ncr": {
  "title": "Home Nurse in Delhi NCR | Hire Verified Nurses at Home — Vaziro",
  "description": "Hire a home nurse in Delhi, Noida or Gurugram for injections, dressing, vitals and post-hospital care. Compare independent nurse profiles and quotes free on Vaziro.",
  "image": "https://vaziro.in/assets/categories/home-nurse-polo.webp"
 },
 "/services/physiotherapist-at-home-delhi-ncr": {
  "title": "Physiotherapist at Home in Delhi NCR | Home Physio — Vaziro",
  "description": "Book a physiotherapist at home in Delhi, Noida or Gurugram for back pain, stroke rehab, post-surgery recovery and elderly mobility. Compare physio profiles free on Vaziro.",
  "image": "https://vaziro.in/assets/categories/physiotherapist-polo.webp"
 },
 "/services/elderly-caregiver-delhi-ncr": {
  "title": "Elderly Caregiver in Delhi NCR | Senior Care at Home — Vaziro",
  "description": "Hire an elderly caregiver in Delhi, Noida or Gurugram for companionship, daily assistance, dementia care and post-hospital senior care at home. Compare profiles free on Vaziro.",
  "image": "https://vaziro.in/assets/categories/elderly-caregiver-polo.webp"
 },
 "/services/home-cook-delhi-ncr": {
  "title": "Home Cook in Delhi NCR | Hire a Cook at Home — Vaziro",
  "description": "Hire a home cook in Delhi, Noida or Gurugram for daily meals, North Indian, South Indian and diet-specific cooking. Compare independent cook profiles and quotes free on Vaziro.",
  "image": "https://vaziro.in/assets/categories/home-cook-chef-polo.webp"
 },
 "/services/home-tutor-delhi-ncr": {
  "title": "Home Tutor in Delhi NCR | Tuition at Home for All Classes — Vaziro",
  "description": "Hire a home tutor in Delhi, Noida or Gurugram for school subjects, boards, spoken English and competitive exams. Compare independent tutor profiles and fees free on Vaziro.",
  "image": "https://vaziro.in/assets/categories/home-tutor-polo.webp"
 },
 "/services/newborn-baby-care-delhi-ncr": {
  "title": "Newborn Baby Care & Japa Maid in Delhi NCR — Vaziro",
  "description": "Hire newborn baby care help and experienced japa maids in Delhi, Noida or Gurugram for mother and baby care after delivery. Compare independent profiles free on Vaziro.",
  "image": "https://vaziro.in/assets/categories/baby-caregiver-japa-maid-polo.webp"
 },
 "/services/fitness-trainer-at-home-delhi-ncr": {
  "title": "Personal Fitness Trainer at Home in Delhi NCR — Vaziro",
  "description": "Hire a personal fitness trainer at home in Delhi, Noida or Gurugram for weight loss, strength training and senior fitness. Compare independent trainer profiles free on Vaziro.",
  "image": "https://vaziro.in/assets/categories/fitness-trainer-polo.webp"
 },
 "/services/yoga-instructor-at-home-delhi-ncr": {
  "title": "Yoga Instructor at Home in Delhi NCR | Home Yoga Classes — Vaziro",
  "description": "Hire a yoga instructor at home in Delhi, Noida or Gurugram for beginner yoga, therapeutic yoga, prenatal yoga and senior yoga. Compare independent instructors free on Vaziro.",
  "image": "https://vaziro.in/assets/categories/yoga-instructor-polo.webp"
 }
};
// City-wise service pages (8 services x Noida/Delhi/Gurugram/Ghaziabad = 32),
// generated from the Delhi NCR hub entries above so meta, prerender and
// sitemap stay in sync with src/data/seoCityPages.ts.
const SEO_CITIES_META = [
  { slug: 'noida', name: 'Noida', label: 'Noida', areas: 'Sector 18, Sector 26, Sector 50, Sector 62, Sector 76, Sector 78' },
  { slug: 'delhi', name: 'Delhi', label: 'Delhi', areas: 'Rohini, Pitampura, Paschim Vihar, Rajouri Garden, Karol Bagh, Lajpat Nagar' },
  { slug: 'gurugram', name: 'Gurugram', label: 'Gurugram (Gurgaon)', areas: 'DLF Phase 1–5, Cyber City, Golf Course Road, Golf Course Extension Road, Sushant Lok, South City' },
  { slug: 'ghaziabad', name: 'Ghaziabad', label: 'Ghaziabad', areas: 'Indirapuram, Vaishali, Vasundhara, Kaushambi, Raj Nagar, Raj Nagar Extension' },
];
for (const [route, meta] of Object.entries(ROUTE_META)) {
  if (!route.startsWith('/services/') || !route.endsWith('-delhi-ncr') || !meta) continue;
  const base = route.replace(/-delhi-ncr$/, '');
  const SERVICE_NAMES = { 'home-nurse': 'Home Nurse', 'physiotherapist-at-home': 'Physiotherapist at Home', 'elderly-caregiver': 'Elderly Caregiver', 'home-cook': 'Home Cook', 'home-tutor': 'Home Tutor', 'newborn-baby-care': 'Newborn Baby Care', 'fitness-trainer-at-home': 'Fitness Trainer at Home', 'yoga-instructor-at-home': 'Yoga Instructor at Home' };
  const serviceName = SERVICE_NAMES[base.replace('/services/', '')] || meta.title.split(' in Delhi NCR')[0];
  for (const city of SEO_CITIES_META) {
    ROUTE_META[`${base}-${city.slug}`] = {
      title: `${serviceName} in ${city.label} | Hire at Home — Vaziro`,
      description: `Hire a ${serviceName.toLowerCase()} in ${city.name} — ${city.areas} and nearby areas. Compare independent profiles, check verification badges and get quotations free on Vaziro, with no placement commission.`,
      image: meta.image,
    };
  }
}
// Blog routes from the same data the SPA renders (meta + sitemap + prerender).
try {
  const blogs = require('./src/data/blogs.json');
  ROUTE_META['/blog'] = { title: 'Home Care Blog | Guides for Delhi NCR Families — Vaziro',
    description: 'Practical guides on hiring home nurses, caregivers, physiotherapists, cooks, tutors, japa maids, fitness trainers and yoga instructors in Delhi NCR.',
    image: blogs[0] ? 'https://vaziro.in/assets/blog/' + blogs[0].slug + '-polo.webp' : undefined };
  for (const b of blogs) ROUTE_META['/blog/' + b.slug] = {
    title: b.title + ' | Vaziro', description: b.description,
    image: 'https://vaziro.in/assets/blog/' + b.slug + '-polo.webp', imageAlt: b.imageAlt, imageWidth: 1200, imageHeight: 675 };
} catch (e) { /* blog data optional at build time */ }
const esc = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function applyMeta(html, meta, canonical) {
  if (!meta) return html;
  const img = meta.image || 'https://vaziro.in/logo.png';
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`)
    .replace(/(<meta name="title" content=")[^"]*(")/, `$1${esc(meta.title)}$2`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(meta.description)}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${esc(canonical)}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${esc(canonical)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(meta.title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(meta.description)}$2`)
    .replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${esc(img)}$2`)
    .replace(/(<meta name="twitter:url" content=")[^"]*(")/, `$1${esc(canonical)}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(meta.title)}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(meta.description)}$2`)
    .replace(/(<meta name="twitter:image" content=")[^"]*(")/, `$1${esc(img)}$2`)
    .replace(/(<meta property="og:image:width" content=")[^"]*(")/, `$1${meta.imageWidth || 1280}$2`)
    .replace(/(<meta property="og:image:height" content=")[^"]*(")/, `$1${meta.imageHeight || 720}$2`)
    .replace(/(<meta property="og:image:alt" content=")[^"]*(")/, `$1${esc(meta.imageAlt || meta.title)}$2`);
}
module.exports = { ROUTE_META, applyMeta, esc };
