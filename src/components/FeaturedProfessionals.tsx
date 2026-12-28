import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';
import { ProfessionalCard } from './ProfessionalCard';
import { api } from '../services/api';
import { PublicProfessionalProfile } from '../types';
import { dedupeProfessionals, isFeaturedActive, sortFeaturedFirst } from '../utils/professionals';

/**
 * Homepage / service-page professional showcase.
 *
 * Featured professionals (owner-set or bought with credits) come first.
 * When nobody is featured, top professionals are shown instead and the
 * section is NOT labelled "Featured" — the heading and copy say so plainly.
 * Featured is a promoted placement, never a verification or top-rating claim.
 */
export const FeaturedProfessionals: React.FC<{ category?: string; serviceName?: string }> = ({ category, serviceName }) => {
  const [pros, setPros] = useState<PublicProfessionalProfile[]>([]);
  const [hasFeatured, setHasFeatured] = useState(false);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const categoryParam = category ? { category } : {};

    const load = async () => {
      // 1) Featured first.
      try {
        const res = await api.getProfessionals({ limit: 30, featured: true, ...categoryParam });
        if (!alive) return;
        const featured = sortFeaturedFirst(
          dedupeProfessionals(res.data?.data?.professionals || []).filter((pro) => isFeaturedActive(pro))
        );
        if (featured.length > 0) {
          setPros(featured.slice(0, 4));
          setHasFeatured(true);
          // Browse-all count needs the real total; the featured query only counts featured.
          try {
            const all = await api.getProfessionals({ limit: 1, ...categoryParam });
            if (!alive) return;
            setTotal(Math.max(featured.length, all.data?.data?.total ?? featured.length));
          } catch {
            if (alive) setTotal(featured.length);
          }
          return;
        }
      } catch {
        // Featured endpoint/param not available yet — fall through to top professionals.
      }

      // 2) Fallback: top professionals, labelled honestly (not "Featured").
      try {
        const res = await api.getProfessionals({ limit: 30, sortBy: 'rating', ...categoryParam });
        if (!alive) return;
        const list = dedupeProfessionals(res.data?.data?.professionals || []);
        setPros(sortFeaturedFirst(list).slice(0, 4));
        setHasFeatured(list.some((pro) => isFeaturedActive(pro)));
        const apiTotal = res.data?.data?.total ?? list.length;
        const removed = (res.data?.data?.professionals?.length || 0) - list.length;
        setTotal(Math.max(list.length, apiTotal - removed));
      } catch {
        if (alive) setFailed(true);
      }
    };

    load();
    return () => { alive = false; };
  }, [category]);

  if (failed || pros.length === 0) return null;

  const heading = hasFeatured
    ? serviceName
      ? `Featured ${serviceName} professionals in Delhi NCR.`
      : 'Featured professionals in Delhi NCR.'
    : serviceName
      ? `${serviceName} professionals in Delhi NCR.`
      : 'Professionals in Delhi NCR.';

  return (
    <section className="py-16 sm:py-20 bg-white border-b border-neutral-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-12 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-900 text-xs font-bold uppercase tracking-wider mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-[#0b7a43]" />
              <span>{hasFeatured ? 'Featured listing' : 'Professionals near you'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-900 tracking-tight">
              {heading}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-neutral-600 max-w-2xl font-normal">
              {hasFeatured
                ? 'Featured professionals may be promoted by Vaziro or with credits. Featured does not mean verified or top-rated — please check each profile, rating and reviews.'
                : 'Review transparent profiles and hire with milestone payment protection.'}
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

        {hasFeatured && (
          <p className="mt-4 text-xs text-neutral-500">
            Cards marked <span className="font-bold text-amber-800">Featured</span> are promoted listings. All other
            professionals are listed by rating and reviews.
          </p>
        )}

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
