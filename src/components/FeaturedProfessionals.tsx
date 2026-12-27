import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Star, MapPin, ArrowRight, Briefcase, CheckCircle2, Sparkles, Lock } from 'lucide-react';
import { api } from '../services/api';
import { PublicProfessionalProfile } from '../types';
import { dedupeProfessionals, initials, quoteLink } from '../utils/professionals';

export const FeaturedProfessionals: React.FC<{ category?: string; serviceName?: string }> = ({ category, serviceName }) => {
  const [pros, setPros] = useState<PublicProfessionalProfile[]>([]);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);
  const [brokenAvatars, setBrokenAvatars] = useState<Record<string, boolean>>({});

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
              <Sparkles className="w-3.5 h-3.5 text-[#108a00]" />
              <span>Independent Verified Network</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-900 tracking-tight">
              {serviceName ? `${serviceName} professionals in Delhi NCR.` : 'Featured professionals in Delhi NCR.'}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-neutral-600 max-w-2xl font-normal">
              Review transparent profiles and hire with 100% Escrow milestone security.
            </p>
          </div>
          <Link to={category ? `/professionals?category=${category}` : "/professionals"} className="text-xs sm:text-sm font-bold text-[#108a00] hover:text-[#14a800] hover:underline flex items-center gap-1.5 shrink-0 self-start md:self-end">
            <span>Browse all {total} professionals</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {pros.map((pro) => {
            const profileHref = `/professionals/${pro.slug || pro.id}`;
            const showAvatar = pro.avatarUrl && !brokenAvatars[pro.id];
            return (
              <div key={pro.id} className="bg-[#fcfbf8] hover:bg-white rounded-2xl border border-neutral-200/80 hover:border-emerald-300 p-5 sm:p-6 transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="relative shrink-0">
                        {showAvatar ? (
                          <img src={pro.avatarUrl} alt={pro.name} loading="lazy"
                            onError={() => setBrokenAvatars((s) => ({ ...s, [pro.id]: true }))}
                            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-white shadow-xs" />
                        ) : (
                          <div aria-hidden="true" className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-emerald-100 text-emerald-800 font-black text-lg flex items-center justify-center border-2 border-white shadow-xs">
                            {initials(pro.name)}
                          </div>
                        )}
                        {pro.isVerified && (
                          <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#108a00] text-white flex items-center justify-center shadow-xs" title="DigiLocker Verified ID">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-extrabold text-base sm:text-lg text-neutral-900 truncate">
                          <Link to={profileHref} className="hover:text-emerald-700">{pro.name}</Link>
                        </h3>
                        <div className="text-xs font-semibold text-neutral-700 mt-0.5">{pro.title}</div>
                        {pro.serviceAreas?.length > 0 && (
                          <div className="flex items-center gap-1 text-[11px] text-neutral-500 mt-1">
                            <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                            <span className="truncate">{pro.serviceAreas.slice(0, 2).join(', ')}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    {pro.hourlyRate > 0 && (
                      <div className="text-right shrink-0">
                        <div className="text-sm sm:text-base font-black text-neutral-900">₹{pro.hourlyRate.toLocaleString('en-IN')}/hr</div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-neutral-200/60 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                    {pro.reviewsCount > 0 ? (
                      <div className="flex items-center gap-1 font-bold text-neutral-900">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{pro.rating > 0 ? pro.rating.toFixed(1) : '—'}</span>
                        <span className="text-[11px] text-neutral-400 font-normal">({pro.reviewsCount} reviews)</span>
                      </div>
                    ) : (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">New on Vaziro</span>
                    )}
                    {pro.completedJobsCount > 0 && (
                      <div className="flex items-center gap-1 text-neutral-600 font-semibold text-[11px]">
                        <Briefcase className="w-3.5 h-3.5 text-neutral-400" />
                        <span>{pro.completedJobsCount} contracts done</span>
                      </div>
                    )}
                    {pro.yearsOfExperience > 0 && (
                      <span className="text-neutral-600 font-semibold text-[11px]">{pro.yearsOfExperience}+ yrs exp</span>
                    )}
                    {pro.isVerified && (
                      <div className="flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#108a00]" />
                        <span>DigiLocker Verified</span>
                      </div>
                    )}
                  </div>

                  {pro.bio && <p className="mt-3 text-xs text-neutral-600 leading-relaxed line-clamp-2">{pro.bio}</p>}
                  {pro.skills?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pro.skills.slice(0, 5).map((skill) => (
                        <span key={skill} className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white border border-neutral-200/80 text-neutral-700">{skill}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-3.5 border-t border-neutral-200/60 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1 text-[11px] text-neutral-400 font-medium">
                    <Lock className="w-3 h-3 text-neutral-400 shrink-0" />
                    <span>Contact unlocked upon hire</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link to={quoteLink(pro)} className="px-3.5 py-1.5 rounded-full border border-neutral-300 hover:bg-neutral-100 text-neutral-800 text-xs font-semibold transition">Request Quote</Link>
                    <Link to={profileHref} className="px-4 py-1.5 rounded-full bg-[#108a00] hover:bg-[#14a800] text-white text-xs font-bold transition shadow-xs">View Profile</Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200/90 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#108a00] flex items-center justify-center shrink-0 shadow-2xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-sm text-emerald-950">100% Escrow Milestone Guarantee</div>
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
