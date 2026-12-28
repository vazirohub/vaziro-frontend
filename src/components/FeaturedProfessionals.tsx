import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';
import { ProfessionalCard } from './ProfessionalCard';
import { api } from '../services/api';
import { PublicProfessionalProfile } from '../types';
import { dedupeProfessionals } from '../utils/professionals';

export const FeaturedProfessionals: React.FC<{ category?: string; serviceName?: string }> = ({ category, serviceName }) => {
  const [pros, setPros] = useState<PublicProfessionalProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    api.getProfessionals({ limit: 30, sortBy: 'rating', ...(category ? { category } : {}) })
      .then((res) => {
        if (!alive) return;
        const list = dedupeProfessionals(res.data?.data?.professionals || []);
        setPros(list.slice(0, 4));
        // Real total from the API, adjusted only for duplicates we removed from this page.
        const apiTotal = res.data?.data?.total ?? list.length;
        const removed = (res.data?.data?.professionals?.length || 0) - list.length;
        setTotal(Math.max(list.length, apiTotal - removed));
      })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [category]);

  if (failed || pros.length === 0) return null;

  return (
    <section className="py-16 sm:py-20 bg-white border-b border-neutral-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-12 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-900 text-xs font-bold uppercase tracking-wider mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-[#0b7a43]" />
              <span>Independent Verified Network</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-900 tracking-tight">
              {serviceName ? `${serviceName} professionals in Delhi NCR.` : 'Featured professionals in Delhi NCR.'}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-neutral-600 max-w-2xl font-normal">
              Review transparent profiles and hire with escrow milestone security.
            </p>
          </div>
          <Link to={category ? `/professionals?category=${category}` : "/professionals"} className="text-xs sm:text-sm font-bold text-[#0b7a43] hover:text-[#09663a] hover:underline flex items-center gap-1.5 shrink-0 self-start md:self-end">
            <span>Browse all {total} professionals</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="vz-grid grid-cols-1 lg:grid-cols-2">
          {pros.map((pro) => (
            <ProfessionalCard key={pro.id} pro={pro} variant="featured" />
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-[20px] border border-emerald-200/90 bg-emerald-50 p-5 sm:flex-row sm:p-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0b7a43] flex items-center justify-center shrink-0 shadow-2xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-sm text-emerald-950">Milestone payment protection</div>
              <div className="text-xs text-emerald-800">You only release payment once you inspect and approve the completed service.</div>
            </div>
          </div>
          <Link to="/post-requirement" className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-neutral-900 hover:bg-black text-white text-xs font-bold shrink-0 text-center transition">
            Post a requirement for free &rarr;
          </Link>
        </div>
      </div>
    </section>
  );
};
