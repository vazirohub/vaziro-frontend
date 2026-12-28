import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  IndianRupee,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useSiteContent } from '../services/siteContent';

const trustItems = [
  {
    icon: ShieldCheck,
    title: 'DigiLocker-verified badge',
    text: 'Shown on profiles that complete identity verification.',
  },
  {
    icon: MessageCircle,
    title: 'Chat directly',
    text: 'Talk to the professional before you decide to hire.',
  },
  {
    icon: Wallet,
    title: 'Milestone payment',
    text: 'Pay in parts as the work progresses, not all upfront.',
  },
  {
    icon: IndianRupee,
    title: '₹0 to post',
    text: 'Posting your requirement on Vaziro is free.',
  },
];

const serviceLinks = [
  { label: 'Home nurse in Delhi NCR', href: '/services/home-nurse-delhi-ncr' },
  { label: 'Elderly caregiver in Delhi NCR', href: '/services/elderly-caregiver-delhi-ncr' },
  { label: 'Physiotherapist at home in Delhi NCR', href: '/services/physiotherapist-at-home-delhi-ncr' },
  { label: 'Newborn baby care & japa maid in Delhi NCR', href: '/services/newborn-baby-care-delhi-ncr' },
  { label: 'Home cook in Delhi NCR', href: '/services/home-cook-delhi-ncr' },
  { label: 'Home tutor in Delhi NCR', href: '/services/home-tutor-delhi-ncr' },
  { label: 'Fitness trainer at home in Delhi NCR', href: '/services/fitness-trainer-at-home-delhi-ncr' },
  { label: 'Yoga instructor at home in Delhi NCR', href: '/services/yoga-instructor-at-home-delhi-ncr' },
];

// Service + city searches people actually type, linking to the city-wise
// service pages (e.g. /services/home-nurse-noida).
const popularSearches = [
  { label: 'Home nurse in Noida', href: '/services/home-nurse-noida' },
  { label: 'Home nurse in Delhi', href: '/services/home-nurse-delhi' },
  { label: 'Home nurse in Gurugram', href: '/services/home-nurse-gurugram' },
  { label: 'Home nurse in Ghaziabad', href: '/services/home-nurse-ghaziabad' },
  { label: 'Elderly caregiver in Noida', href: '/services/elderly-caregiver-noida' },
  { label: 'Elderly caregiver in Delhi', href: '/services/elderly-caregiver-delhi' },
  { label: 'Physiotherapist at home in Gurugram', href: '/services/physiotherapist-at-home-gurugram' },
  { label: 'Physiotherapist at home in Noida', href: '/services/physiotherapist-at-home-noida' },
  { label: 'Home cook in Gurugram', href: '/services/home-cook-gurugram' },
  { label: 'Home tutor in Ghaziabad', href: '/services/home-tutor-ghaziabad' },
  { label: 'Newborn baby care in Noida', href: '/services/newborn-baby-care-noida' },
  { label: 'Yoga instructor at home in Delhi', href: '/services/yoga-instructor-at-home-delhi' },
];

const familyLinks = [
  { label: 'Post a requirement — free', href: '/post-requirement' },
  { label: 'Find professionals', href: '/professionals' },
  { label: 'How Vaziro works', href: '/workflow-preview' },
  { label: 'My dashboard', href: '/dashboard' },
  { label: 'FAQs', href: '/#faq' },
];

const professionalLinks = [
  { label: 'Join as a professional', href: '/signup?role=professional' },
  { label: 'Find customer requests', href: '/requirements' },
  { label: 'Credit plans', href: '/credits' },
  { label: 'Manage your profile', href: '/profile' },
  { label: 'Sign in', href: '/login' },
];

const companyLinks = [
  { label: 'About Vaziro', href: '/about' },
  { label: 'Blog — home care guides', href: '/blog' },
  { label: 'How to hire a home nurse', href: '/blog/how-to-hire-home-nurse-delhi-ncr' },
  { label: 'Elderly caregiver hiring guide', href: '/blog/elderly-caregiver-hiring-guide' },
  { label: 'Japa maid hiring guide', href: '/blog/japa-maid-hiring-guide' },
  { label: 'Home cook hiring guide', href: '/blog/hire-home-cook-delhi-ncr-guide' },
];

const policyLinks = [
  { label: 'Terms & conditions', href: '/terms' },
  { label: 'Privacy policy', href: '/privacy' },
  { label: 'Consent policy', href: '/consent' },
  { label: 'Refund & cancellation', href: '/refund-policy' },
  { label: 'Grievance', href: '/grievance' },
  { label: 'Cookie policy', href: '/cookie-policy' },
  { label: 'Disclaimer', href: '/disclaimer' },
];

const cities = ['Delhi', 'Noida', 'Gurugram', 'Ghaziabad', 'Greater Noida'];

const linkClass =
  'inline-flex min-h-9 items-center text-sm leading-5 text-[#c0d0c2] underline-offset-4 transition hover:text-white hover:underline hover:decoration-[#c9f27d] focus-visible:outline-white';
const headingClass = 'text-xs font-bold uppercase tracking-[0.16em] text-[#c9f27d]';

const LinkColumn: React.FC<{
  title: string;
  links: { label: string; href: string }[];
  className?: string;
  listClassName?: string;
}> = ({ title, links, className = '', listClassName = '' }) => (
  <section className={className}>
    <h3 className={headingClass}>{title}</h3>
    <ul className={`mt-3 space-y-0.5 ${listClassName}`}>
      {links.map((link) => (
        <li key={link.label}>
          <Link to={link.href} className={linkClass}>
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

export const Footer: React.FC = () => {
  const { contact, social } = useSiteContent();
  const contactEmail = contact.email.trim() || 'support@vaziro.in';
  const contactPhone = contact.phone.trim();
  const whatsapp = contact.whatsapp.replace(/[^0-9]/g, '');
  const socialLinks = [
    { label: 'Instagram', href: social.instagram.trim() },
    { label: 'Facebook', href: social.facebook.trim() },
    { label: 'YouTube', href: social.youtube.trim() },
    { label: 'LinkedIn', href: social.linkedin.trim() },
    { label: 'X', href: social.x.trim() },
  ].filter((l) => l.href);
  return (
  <footer className="relative overflow-hidden bg-gradient-to-b from-[#1a4536] via-[#183e33] to-[#0f2a20] pb-[calc(6.5rem+env(safe-area-inset-bottom))] text-[#dce5da] lg:pb-0">
    {/* Accent line + soft glows */}
    <div aria-hidden="true" className="h-1 bg-gradient-to-r from-[#c9f27d] via-[#7fb069] to-[#183e33]" />
    <div aria-hidden="true" className="pointer-events-none absolute -top-32 right-[-10%] h-72 w-72 rounded-full bg-[#c9f27d]/10 blur-3xl" />
    <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-[-8%] h-64 w-64 rounded-full bg-[#7fb069]/10 blur-3xl" />

    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* CTA band */}
      <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.04] px-5 py-8 shadow-[0_20px_50px_rgba(0,0,0,0.25)] sm:px-8 sm:py-10 lg:mt-14 lg:px-10">
        <div className="grid items-center gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c9f27d]">Vaziro · Delhi NCR</p>
            <h2 className="mt-3 font-[Georgia,serif] text-3xl font-semibold leading-tight text-white sm:text-4xl">
              Trusted care at home, without the running around.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#c0d0c2] sm:text-base sm:leading-7">
              Tell us what your family needs — a home nurse, caregiver, cook, tutor or therapist —
              and connect directly with local professionals near you.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:min-w-[320px] lg:flex-col xl:flex-row">
            <Link
              to="/post-requirement"
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#c9f27d] px-6 text-sm font-bold text-[#203c32] shadow-[0_10px_30px_rgba(201,242,125,0.25)] transition hover:bg-[#d7f8a0] focus-visible:outline-white"
            >
              Post a request — free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/professionals"
              className="inline-flex min-h-12 flex-1 items-center justify-center whitespace-nowrap rounded-full border border-white/25 px-6 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-white"
            >
              Find professionals
            </Link>
          </div>
        </div>

        {/* Trust row */}
        <ul className="mt-8 grid grid-cols-1 gap-4 border-t border-white/10 pt-7 min-[480px]:grid-cols-2 lg:grid-cols-4">
          {trustItems.map((item) => (
            <li key={item.title} className="flex gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#c9f27d]/15">
                <item.icon className="h-5 w-5 text-[#c9f27d]" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-white">{item.title}</span>
                <span className="mt-0.5 block text-xs leading-5 text-[#b4c5b6]">{item.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Main link grid */}
      <nav
        aria-label="Footer navigation"
        className="grid grid-cols-2 items-start gap-x-6 gap-y-10 py-11 sm:gap-x-8 md:grid-cols-4 lg:grid-cols-12 lg:gap-x-10 lg:py-14"
      >
        {/* Brand */}
        <section className="col-span-2 md:col-span-4 lg:col-span-3">
          <Link to="/" aria-label="Vaziro — home" className="inline-flex rounded-sm focus-visible:outline-white">
            <img src="/logo-white-v3.png" alt="Vaziro" loading="lazy" decoding="async" className="h-12 w-auto object-contain bg-transparent" />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-[#c0d0c2]">
            Vaziro helps families in Delhi NCR hire local home-care and personal-service
            professionals — and helps professionals find genuine work near home.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={`mailto:${contactEmail}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-[#c9f27d]/60 hover:bg-white/5 focus-visible:outline-white"
            >
              <Mail className="h-4 w-4 text-[#c9f27d]" aria-hidden="true" /> {contactEmail}
            </a>
            {contactPhone && (
              <a
                href={`tel:${contactPhone.replace(/[^+0-9]/g, '')}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-[#c9f27d]/60 hover:bg-white/5 focus-visible:outline-white"
              >
                <Phone className="h-4 w-4 text-[#c9f27d]" aria-hidden="true" /> {contactPhone}
              </a>
            )}
            {whatsapp && (
              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-[#c9f27d]/60 hover:bg-white/5 focus-visible:outline-white"
              >
                <MessageCircle className="h-4 w-4 text-[#c9f27d]" aria-hidden="true" /> WhatsApp
              </a>
            )}
          </div>
          {socialLinks.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Vaziro on social media">
              <Share2 className="h-4 w-4 text-[#c9f27d]" aria-hidden="true" />
              {socialLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-8 items-center rounded-full border border-white/15 px-3 text-xs font-semibold text-[#dce5da] transition hover:border-[#c9f27d]/60 hover:text-white focus-visible:outline-white"
                >
                  {link.label}
                </a>
              ))}
            </div>
          )}
          <div className="mt-6">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#b4c5b6]">
              <MapPin className="h-3.5 w-3.5 text-[#c9f27d]" aria-hidden="true" /> Serving
            </p>
            <ul className="mt-2.5 flex flex-wrap gap-2" aria-label="Cities Vaziro serves">
              {cities.map((city) => (
                <li key={city}>
                  <Link
                    to={`/professionals?city=${encodeURIComponent(city)}`}
                    aria-label={`Professionals in ${city}`}
                    className="inline-flex min-h-8 items-center rounded-full border border-white/15 px-3 text-xs font-medium text-[#dce5da] transition hover:border-[#c9f27d]/60 hover:text-white focus-visible:outline-white"
                  >
                    {city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <LinkColumn
          title="Services"
          links={serviceLinks}
          className="col-span-2 md:col-span-2 lg:col-span-3"
          listClassName="grid grid-cols-1 min-[480px]:grid-cols-2 min-[480px]:gap-x-6 lg:grid-cols-1"
        />
        <LinkColumn title="For families" links={familyLinks} className="md:col-span-1 lg:col-span-2" />
        <LinkColumn title="For professionals" links={professionalLinks} className="md:col-span-1 lg:col-span-2" />
        <LinkColumn
          title="Company & guides"
          links={companyLinks}
          className="col-span-2 md:col-span-4 lg:col-span-2"
          listClassName="grid grid-cols-1 min-[480px]:grid-cols-2 min-[480px]:gap-x-6 lg:grid-cols-1"
        />
      </nav>

      {/* Popular service + city searches */}
      <div className="border-t border-white/10 py-7">
        <h3 className={headingClass}>Popular in your city</h3>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
          {popularSearches.map((search) => (
            <li key={search.label}>
              <Link to={search.href} className={linkClass}>
                {search.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Bottom bar */}
      {/* Right padding on lg keeps policy links clear of the fixed Ask Isha button */}
      <div className="flex flex-col gap-4 border-t border-white/10 py-6 text-xs leading-5 text-[#b4c5b6] lg:flex-row lg:items-center lg:justify-between lg:pr-40 2xl:pr-0">
        <p>
          © {new Date().getFullYear()} Proanta Technologies Private Limited. All rights reserved.
          <span className="mt-0.5 block sm:mt-0 sm:inline"> Vaziro is a brand of Proanta Technologies Private Limited (CIN U58202UW2026PTC253366), H No. 18, Gali 2, Salarpur, Sector 107, Maharishi Nagar, Noida, UP 201304. Grievance Officer: Dileep Singh · support@vaziro.in · +91 93543 32286.</span>
        </p>
        <nav aria-label="Policies">
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {policyLinks.map((link) => (
              <li key={link.label}>
                <Link
                  to={link.href}
                  className="inline-flex min-h-8 items-center font-medium text-[#c0d0c2] underline-offset-4 transition hover:text-white hover:underline hover:decoration-[#c9f27d] focus-visible:outline-white"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  </footer>
  );
};

export default Footer;
