import React from 'react';
import { ShieldCheck, MessageCircle, Wallet, Sparkles } from 'lucide-react';

const TRUST_POINTS = [
  {
    title: 'Verified professionals',
    text: 'Check DigiLocker verification, skills, experience and service area on every professional profile before you hire.',
    image: '/assets/categories/elderly-caregiver-polo-natural.webp',
    alt: 'Caregiver supporting an elderly man at home',
    icon: ShieldCheck,
  },
  {
    title: 'Chat before you decide',
    text: 'Post your requirement free, compare quotes, and talk directly with professionals about timing and work.',
    image: '/assets/categories/home-nurse-polo-natural.webp',
    alt: 'Home nurse checking blood pressure at home',
    icon: MessageCircle,
  },
  {
    title: 'Milestone-protected payment',
    text: 'Agree the work in milestones and release payment step by step, with no placement commission from Vaziro.',
    image: '/assets/categories/physiotherapist-polo-natural.webp',
    alt: 'Physiotherapist helping a patient with leg exercise at home',
    icon: Wallet,
  },
];

export const HomeTestimonials: React.FC = () => (
  <section className="py-16 sm:py-20 bg-white border-b border-neutral-200/90">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-14">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-900 text-xs font-bold uppercase tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5 text-[#108a00]" />
          <span>How Vaziro keeps hiring safe</span>
        </div>
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-900 tracking-tight">
          Trusted help for your home, without agency stress.
        </h2>
        <p className="mt-3 text-sm sm:text-base text-neutral-600 leading-relaxed">
          Real profiles, clear quotes and protected milestones — so your family can decide with confidence.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {TRUST_POINTS.map((point) => (
          <article key={point.title} className="bg-[#fcfbf8] hover:bg-white rounded-2xl border border-neutral-200/80 hover:border-emerald-300 overflow-hidden transition-all duration-200 hover:shadow-xl">
            <img src={point.image} alt={point.alt} loading="lazy" decoding="async" width={900} height={675} className="h-44 w-full object-cover" />
            <div className="p-6 sm:p-7">
              <point.icon className="w-6 h-6 text-[#108a00] mb-3" aria-hidden="true" />
              <h3 className="font-extrabold text-neutral-900">{point.title}</h3>
              <p className="mt-2 text-sm text-neutral-600 leading-relaxed">{point.text}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);
