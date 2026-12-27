import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BadgeCheck, CheckCircle2, ClipboardList, Lock, MessagesSquare, Route, ShieldCheck, UserRoundCheck } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { Hero } from '../components/Hero';
import { TrustBadges } from '../components/TrustBadges';
import { CategoryGrid } from '../components/CategoryGrid';
import { FeaturedProfessionals } from '../components/FeaturedProfessionals';
import { WhyChooseVaziro } from '../components/WhyChooseVaziro';
import { HomeTestimonials } from '../components/HomeTestimonials';
import { SEO_SERVICES, seoServiceByPath } from '../data/seoServices';
import { SEO_CONTENT } from '../data/seoContent';
import { seoCityPageByPath, cityPagesForService, cityPagesForCity } from '../data/seoCityPages';
import { NotFoundPage } from './NotFoundPage';

const CITIES = ['Delhi', 'Noida', 'Gurugram', 'Ghaziabad', 'Greater Noida'];

/* SEO landing pages mirror the homepage: same hero card, trust badges,
   category photo cards, real professionals, why-choose, how-it-works,
   trust section, FAQ and final CTA — keyword H1/intro/FAQ/schema kept. */
export const ServiceLandingPage: React.FC = () => {
  const { servicePath } = useParams();
  const cityPage = servicePath ? seoCityPageByPath(servicePath) : undefined;
  const s = cityPage ? cityPage.service : (servicePath ? seoServiceByPath(servicePath) : undefined);
  if (!s) return <NotFoundPage />;
  const c = SEO_CONTENT[s.category];
  const place = cityPage ? cityPage.city.name : 'Delhi NCR';
  const pagePath = cityPage ? cityPage.path : s.path;
  const url = `https://vaziro.in/services/${pagePath}`;
  const pageTitle = cityPage ? cityPage.title : s.title;
  const pageDesc = cityPage ? cityPage.description : s.description;
  const pageFaqs = cityPage ? cityPage.faqs : (c?.faqs ?? s.faqs);
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Service', '@id': `${url}#service`, name: cityPage ? `${s.name} in ${place}` : s.name, serviceType: s.name, url, description: pageDesc,
        provider: { '@type': 'Organization', name: 'Vaziro', url: 'https://vaziro.in/' },
        areaServed: cityPage ? [{ '@type': 'City', name: place }] : CITIES.map((c) => ({ '@type': 'City', name: c })) },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://vaziro.in/' },
        { '@type': 'ListItem', position: 2, name: 'Professionals', item: 'https://vaziro.in/professionals' },
        ...(cityPage ? [{ '@type': 'ListItem', position: 3, name: `${s.name} in Delhi NCR`, item: `https://vaziro.in/services/${s.path}` },
        { '@type': 'ListItem', position: 4, name: `${s.name} in ${place}`, item: url }]
        : [{ '@type': 'ListItem', position: 3, name: s.name, item: url }]) ] },
      { '@type': 'FAQPage', mainEntity: pageFaqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    ],
  };
  return (
    <div className="bg-[#fcfbf8] text-[#1e2824]">
      <SEOHead title={pageTitle} description={pageDesc}
        keywords={cityPage ? `${cityPage.keyword}, ${s.name.toLowerCase()} near me in ${place}, hire ${s.name.toLowerCase()} in ${place}${cityPage.city.alsoKnownAs ? `, ${s.name.toLowerCase()} in ${cityPage.city.alsoKnownAs}` : ''}, ${s.keyword}, Vaziro` : `${s.keyword}, ${s.name.toLowerCase()} near me, hire ${s.name.toLowerCase()} Delhi, ${s.name.toLowerCase()} Noida, ${s.name.toLowerCase()} Gurugram, ${s.name.toLowerCase()} Ghaziabad, Vaziro`}
        canonical={url} ogImage={`https://vaziro.in${s.image}`} schema={schema} />
      <Hero service={{ h1: cityPage ? cityPage.h1 : s.h1, intro: cityPage ? cityPage.intro : s.intro, image: s.image, imageAlt: cityPage ? cityPage.imageAlt : s.imageAlt, category: s.category, name: s.name, video: `/videos/services/${s.category}-polo.mp4` }} />
      <TrustBadges />
      {c && (
      <section className="border-b border-[#dce6df] bg-white py-14 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.5fr_1fr] lg:px-8">
          <article>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#10241e] sm:text-3xl">Hiring a {s.name.toLowerCase()} in {place} — what to know</h2>
            {(cityPage ? cityPage.overview : c.overview).map((para) => <p key={para.slice(0,40)} className="mt-4 text-sm leading-7 text-[#42564c] sm:text-base">{para}</p>)}
            <h3 className="mt-8 text-lg font-extrabold text-[#10241e]">Areas served in {place}</h3>
            <p className="mt-2 text-sm leading-7 text-[#42564c] sm:text-base">{cityPage ? cityPage.areasText : c.areas}</p>
          </article>
          <aside className="vz-card h-fit bg-[#f7faf3] p-6">
            <h3 className="text-lg font-extrabold text-[#10241e]">Who usually hires a {s.name.toLowerCase()}?</h3>
            <ul className="mt-4 space-y-3">
              {c.whoNeeds.map((w) => <li key={w} className="flex gap-2.5 text-sm leading-relaxed text-[#37473f]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#108a00]" />{w}</li>)}
            </ul>
          </aside>
        </div>
      </section>)}
      <section className="border-b border-[#dce6df] bg-[#fcfbf8] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/90 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-900">
            <BadgeCheck className="h-3.5 w-3.5 text-[#108a00]" /> {cityPage ? cityPage.keyword : s.keyword}
          </span>
          <h2 className="mt-3.5 text-2xl font-extrabold leading-tight tracking-tight text-[#10241e] sm:text-3xl lg:text-4xl">
            What a {s.name.toLowerCase()} on Vaziro can help with
          </h2>
          <ul className="vz-grid mt-8 sm:grid-cols-2">
            {(c?.includesDetailed ?? s.includes.map((i) => ({ title: i, desc: '' }))).map((i) => (
              <li key={i.title} className="vz-card vz-card-hover flex-row gap-3 bg-[#fffefa] p-5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#108a00]" />
                <span><span className="block text-sm font-bold text-[#10241e] sm:text-base">{i.title}</span>{i.desc && <span className="mt-1 block text-sm leading-relaxed text-[#52665d]">{i.desc}</span>}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to={`/post-requirement?category=${s.category}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#108a00] px-7 text-sm font-bold text-white shadow-lg transition hover:bg-[#14a800]">
              Post your requirement free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to={`/professionals?category=${s.category}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#cad9ce] bg-white px-7 text-sm font-bold text-[#29463a] transition hover:border-emerald-700 hover:text-emerald-900">
              Browse {s.name.toLowerCase()} profiles
            </Link>
          </div>
        </div>
      </section>
      <CategoryGrid />
      <FeaturedProfessionals category={s.category} serviceName={s.name} />
      <WhyChooseVaziro />
      <section className="relative overflow-hidden border-b border-[#dce6df] bg-[#f0f5f0] py-16 sm:py-20">
        <div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full border-[42px] border-emerald-900/[0.035]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/90 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-900">
            <Route className="h-3.5 w-3.5 text-[#108a00]" /> How hiring works
          </span>
          <h2 className="mt-3.5 text-2xl font-extrabold leading-tight tracking-tight text-[#10241e] sm:text-3xl lg:text-4xl">
            Hire a {s.name.toLowerCase()} in three simple steps.
          </h2>
          <div className="vz-grid relative mt-10 grid-cols-1 md:grid-cols-3">
            {[
              { title: '1. Post free', body: `Describe your ${s.name.toLowerCase()} need, your locality in ${place} and timings. Posting a requirement on Vaziro is free.`, action: 'Post a request for free', href: `/post-requirement?category=${s.category}`, icon: ClipboardList },
              { title: '2. Compare verified quotations', body: 'Independent professionals respond with profiles and quotations. Chat directly and check DigiLocker verification badges.', action: `Browse ${s.name.toLowerCase()} profiles`, href: `/professionals?category=${s.category}`, icon: MessagesSquare },
              { title: '3. Hire directly', body: 'Agree the rate and schedule with the professional. Vaziro charges no placement commission.', action: 'See how it works', href: '/workflow-preview', icon: UserRoundCheck },
            ].map((step, index) => {
              const Icon = step.icon;
              return (
                <article key={step.title} className="vz-card vz-card-hover relative justify-between bg-[#fffefa] p-6">
                  <div>
                    <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-xl bg-[#e9efdd] text-[#668044]">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                      <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#d5edaf] text-[10px] font-black text-[#344e2d]">{String(index + 1).padStart(2, '0')}</span>
                    </div>
                    <h3 className="mt-5 text-base font-bold tracking-tight text-[#303b32] sm:text-lg">{step.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#737c73] sm:text-sm">{step.body}</p>
                  </div>
                  <Link to={step.href} className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#506e40] transition hover:text-[#355e3e]">
                    {step.action} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      <HomeTestimonials />
      {c && (
      <section className="border-b border-[#dce6df] bg-[#f7faf3] py-14 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <article className="vz-card p-6 sm:p-8">
            <h2 className="text-xl font-extrabold text-[#10241e] sm:text-2xl">What affects the price of a {s.name.toLowerCase()}?</h2>
            <p className="mt-3 text-sm leading-7 text-[#52665d]">Every professional on Vaziro sets their own rate and there is no placement commission, so compare quotations for your exact requirement. These factors usually decide the final quote:</p>
            <ul className="mt-4 space-y-3">{c.priceFactors.map((f) => <li key={f} className="flex gap-2.5 text-sm leading-relaxed text-[#37473f]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#108a00]" />{f}</li>)}</ul>
          </article>
          <article className="vz-card p-6 sm:p-8">
            <h2 className="text-xl font-extrabold text-[#10241e] sm:text-2xl">Safety and verification before you hire</h2>
            <p className="mt-3 text-sm leading-7 text-[#52665d]">Vaziro profiles show the verification badges each professional has completed, including DigiLocker identity verification where available. Before confirming anyone at home:</p>
            <ul className="mt-4 space-y-3">{c.safety.map((f) => <li key={f} className="flex gap-2.5 text-sm leading-relaxed text-[#37473f]"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#108a00]" />{f}</li>)}</ul>
          </article>
        </div>
      </section>)}
      <section className="border-b border-[#dce6df] bg-[#fcfbf8] py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#10241e] sm:text-3xl">{s.name} in {place} — common questions</h2>
          <div className="mt-8 space-y-3">
            {pageFaqs.map((f) => (
              <details key={f.q} className="rounded-[20px] border border-[#e3e8dd] bg-[#fffefa] p-5 shadow-sm open:border-[#c5d5a8]">
                <summary className="cursor-pointer list-none font-bold text-[#10241e]">{f.q}</summary>
                <p className="mt-2 text-sm leading-relaxed text-[#52665d]">{f.a}</p>
              </details>
            ))}
          </div>
          <h2 className="mt-14 text-2xl font-extrabold tracking-tight text-[#10241e] sm:text-3xl">{s.name} in your city</h2>
          <ul className="vz-grid mt-6 grid-cols-2 lg:grid-cols-4">
            {cityPagesForService(s).map((x) => (
              <li key={x.path}>
                <Link to={`/services/${x.path}`} className={`vz-card vz-card-hover group ${cityPage && x.path === cityPage.path ? 'ring-2 ring-[#108a00]' : ''}`}>
                  <img src={s.image} alt={x.imageAlt} width={600} height={400} loading="lazy" decoding="async" className="vz-card-img transition duration-500 group-hover:scale-105" />
                  <span className="vz-card-body justify-center p-4 text-sm font-bold text-[#10241e]">{s.name} in {x.city.name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="mt-14 text-2xl font-extrabold tracking-tight text-[#10241e] sm:text-3xl">More home services in {place}</h2>
          <ul className="vz-grid mt-6 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {(cityPage
              ? cityPagesForCity(cityPage.city).filter((x) => x.service.path !== s.path).map((x) => ({ path: x.path, image: x.service.image, imageAlt: x.imageAlt, label: `${x.service.name} in ${place}` }))
              : SEO_SERVICES.filter((x) => x.path !== s.path).map((x) => ({ path: x.path, image: x.image, imageAlt: x.imageAlt, label: `${x.keyword.replace(' in Delhi NCR', '')} in Delhi NCR` }))
            ).map((x) => (
              <li key={x.path}>
                <Link to={`/services/${x.path}`} className="vz-card vz-card-hover group">
                  <img src={x.image} alt={x.imageAlt} width={600} height={400} loading="lazy" decoding="async" className="vz-card-img transition duration-500 group-hover:scale-105" />
                  <span className="vz-card-body justify-center p-4 text-sm font-bold text-[#10241e]">{x.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="relative overflow-hidden bg-gradient-to-br from-[#123128] to-[#183e33] px-4 py-14 text-white sm:px-6 sm:py-20">
        <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#c9f27d]">
            <BadgeCheck className="h-4 w-4" /> Ready to get started?
          </span>
          <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Find your {s.name.toLowerCase()} in {place}.<br />
            <span className="text-[#c9f27d]">Free to post, no commission.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#c0d0c2] sm:text-base">
            {cityPage ? `Connect with independent, identity-checked professionals serving ${place} today.` : 'Connect with independent, identity-checked professionals across Delhi, Noida, Gurugram and Ghaziabad today.'}
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
            <Link to={`/post-requirement?category=${s.category}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#108a00] px-7 text-sm font-bold text-white shadow-lg transition hover:bg-[#14a800]">
              Post a Requirement (Free) <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to={`/professionals?category=${s.category}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-7 text-sm font-bold text-white transition hover:bg-white/20">
              <UserRoundCheck className="h-4 w-4" /> Browse {s.name} Profiles
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-neutral-300">
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#c9f27d]" /> DigiLocker Identity Verified</span>
            <span className="flex items-center gap-1.5"><Lock className="h-4 w-4 text-[#c9f27d]" /> Escrow Milestone Holding</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#c9f27d]" /> Zero Placement Commission</span>
          </div>
        </div>
      </section>
    </div>
  );
};
