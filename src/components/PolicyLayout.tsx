import React from 'react';
import { Link } from 'react-router-dom';
import { Scale } from 'lucide-react';
import { PolicyOverride } from './SiteContentBlocks';
import type { PolicyKey } from '../services/siteContent';

export const POLICY_VERSION = '2026-12-28';
export const COMPANY = {
  legalName: 'Proanta Technologies Private Limited',
  cin: 'U58202UW2026PTC253366',
  address:
    'H No. 18, Gali 2, Salarpur, Sector 107, Maharishi Nagar, Noida, Uttar Pradesh 201304, India',
  email: 'support@vaziro.in',
  phone: '+91 93543 32286',
  grievanceOfficer: 'Dileep Singh',
};

const policyNav = [
  { label: 'Terms', href: '/terms' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Consent', href: '/consent' },
  { label: 'Refund & cancellation', href: '/refund-policy' },
  { label: 'Grievance', href: '/grievance' },
  { label: 'Cookie', href: '/cookie-policy' },
  { label: 'Disclaimer', href: '/disclaimer' },
];

export const PolicySection: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <section className="space-y-3">
    <h2 className="border-b border-neutral-200 pb-2 text-lg font-black text-black">{title}</h2>
    <div className="space-y-3 text-sm leading-7 text-neutral-700">{children}</div>
  </section>
);

export const PolicyList: React.FC<{ items: React.ReactNode[] }> = ({ items }) => (
  <ul className="list-disc space-y-2 pl-5">
    {items.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </ul>
);

export const GrievanceCard: React.FC = () => (
  <div className="space-y-2 rounded-2xl bg-neutral-900 p-6 text-white">
    <h2 className="text-base font-bold text-emerald-400">Grievance Officer & contact</h2>
    <p className="text-sm leading-6 text-neutral-300">
      {COMPANY.grievanceOfficer}, Grievance Officer, {COMPANY.legalName}
      <br />
      Email: <a className="font-semibold text-white underline" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
      {' · '}Phone: <a className="font-semibold text-white underline" href="tel:+919354332286">{COMPANY.phone}</a>
      <br />
      {COMPANY.address}
    </p>
    <p className="text-xs leading-5 text-neutral-400">
      We acknowledge complaints within 24 hours. Content and privacy grievances are aimed to be
      resolved within 7 days, and consumer complaints within one month, as applicable under Indian
      law. Please include your registered mobile/email and the job, order or profile reference, if any.
    </p>
  </div>
);

const policyKeyForTitle = (title: string): PolicyKey | null => {
  const t = title.toLowerCase();
  if (t.includes('terms')) return 'terms';
  if (t.includes('privacy')) return 'privacy';
  if (t.includes('consent')) return 'consent';
  if (t.includes('refund')) return 'refund';
  if (t.includes('grievance')) return 'grievance';
  if (t.includes('cookie')) return 'cookie';
  if (t.includes('disclaimer')) return 'disclaimer';
  return null;
};

export const PolicyLayout: React.FC<{
  title: string;
  subtitle: string;
  intro: React.ReactNode;
  children: React.ReactNode;
  /** Owner Control policy override key; inferred from the title when omitted. */
  policyKey?: PolicyKey;
}> = ({ title, subtitle, intro, children, policyKey }) => {
  const overrideKey = policyKey ?? policyKeyForTitle(title);
  return (
  <div className="min-h-screen bg-white">
    <section className="border-b border-neutral-800 bg-black py-12 text-white sm:py-16">
      <div className="mx-auto max-w-4xl space-y-3 px-4 text-center sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-950/80 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-400">
          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Vaziro policies</span>
        </div>
        <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">{title}</h1>
        <p className="text-sm text-neutral-300">{subtitle}</p>
        <p className="text-xs text-neutral-400">
          Last updated: 28 December 2026 · Version {POLICY_VERSION} · {COMPANY.legalName}
        </p>
        <nav aria-label="Policies" className="flex flex-wrap justify-center gap-2 pt-2">
          {policyNav.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="inline-flex min-h-9 items-center rounded-full border border-white/25 px-3 text-xs font-semibold text-white transition hover:bg-white/10"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </section>
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      {overrideKey && <PolicyOverride policy={overrideKey} />}
      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 text-sm leading-7 text-neutral-700">
        {intro}
      </div>
      {children}
      <GrievanceCard />
      <p className="text-xs leading-5 text-neutral-500">
        These policies are written to follow applicable Indian requirements, including the
        Information Technology Act, 2000 and intermediary rules, the Consumer Protection Act, 2019
        and e-commerce rules, and the Digital Personal Data Protection Act, 2023. They are not a
        government certification and do not limit any right you have under Indian law.
      </p>
    </div>
  </div>
);
};
