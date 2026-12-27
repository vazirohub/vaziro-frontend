import React from 'react';
import {
  ShieldCheck,
  Award,
  Clock,
  Sparkles,
  Lock,
  CheckCircle2,
} from 'lucide-react';

export const TrustBadges: React.FC = () => {
  const trustPillars = [
    {
      icon: Lock,
      title: 'Escrow milestone protection',
      desc: 'Your payment is safely held in escrow. Funds are only released to the professional after you approve milestone completion.',
      badge: 'Pay on approval', foot: 'Released only on your approval',
    },
    {
      icon: ShieldCheck,
      title: 'DigiLocker Verified Pros',
      desc: 'Professionals can verify identity through DigiLocker; verified profiles carry a clear badge so you can check before you hire.',
      badge: 'ID badge shown', foot: 'Check the badge before you hire',
    },
    {
      icon: Award,
      title: 'Zero Brokerage Markups',
      desc: 'Connect directly with independent professionals. Compare transparent proposals without traditional 30-50% broker commissions.',
      badge: 'Transparent Quotes', foot: 'No broker in between',
    },
    {
      icon: Clock,
      title: 'Support when you need it',
      desc: 'Ask Isha for quick guidance, or reach the Vaziro team if a milestone or booking needs help.',
      badge: 'Help & guidance', foot: 'Real help when it matters',
    },
  ];

  const liveStats = [
    { value: '₹0', label: 'To post a request and compare quotes' },
    { value: 'Direct', label: 'Chat with professionals, no broker in between' },
    { value: 'Badge', label: 'DigiLocker-verified profiles are clearly marked' },
    { value: 'Milestone', label: 'Payment released after you approve the work' },
  ];

  return (
    <section id="trust" className="py-14 sm:py-16 bg-white border-b border-neutral-200/90 relative overflow-hidden">
      {/* Subtle Background Radial */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-10 w-96 h-96 bg-emerald-50/50 rounded-full blur-3xl -z-10" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Ticker */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-900 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-[#0b7a43]" />
            <span>The Vaziro Standard</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-900 tracking-tight">
            Built on transparency, verified trust, and safe payments.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-neutral-600 leading-relaxed font-normal">
            Unlike unorganized agencies with cash advance risks, Vaziro gives Delhi NCR families full control with escrow milestones and verified background checks.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div className="vz-grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
          {trustPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="vz-card vz-card-hover group relative bg-[#fcfbf8] p-6 hover:bg-white"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#0b7a43] flex items-center justify-center border border-emerald-100 group-hover:scale-105 transition-transform">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 border border-neutral-200/60">
                      {pillar.badge}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-base text-neutral-900 mb-2">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>

                <div className="mt-auto flex items-center gap-1.5 border-t border-neutral-200/50 pt-3 text-[11px] font-bold text-[#0b7a43]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{pillar.foot}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Marketplace Stats Strip */}
        <div className="mt-12 grid grid-cols-2 gap-4 border-t border-neutral-200/80 pt-8 text-center sm:gap-6 lg:grid-cols-4">
          {liveStats.map((stat) => (
            <div key={stat.label} className="rounded-[20px] border border-[#e3e8dd] bg-[#fcfbf8] px-3 py-5">
              <div className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight">
                {stat.value}
              </div>
              <div className="text-xs text-neutral-500 font-semibold mt-1">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
