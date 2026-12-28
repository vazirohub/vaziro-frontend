import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Star, MapPin, Briefcase, BadgeCheck, Lock, Clock3, Languages, Sparkles } from 'lucide-react';
import { PublicProfessionalProfile } from '../types';
import { initials, quoteLink, inferCategorySlug, isFeaturedActive } from '../utils/professionals';

const CATEGORY_LABELS: Record<string, string> = {
  'home-nurse': 'Home Nurse',
  physiotherapist: 'Physiotherapist',
  'elderly-caregiver': 'Elderly Caregiver',
  'home-cook-chef': 'Home Cook',
  'home-tutor': 'Home Tutor',
  'yoga-instructor': 'Yoga Instructor',
  'fitness-trainer': 'Fitness Trainer',
  'nanny-baby-care': 'Nanny & Baby Care',
};

const AVAILABILITY: Record<string, { label: string; dot: string; text: string }> = {
  AVAILABLE: { label: 'Available', dot: 'bg-emerald-500', text: 'text-emerald-700' },
  BUSY: { label: 'Busy', dot: 'bg-amber-500', text: 'text-amber-700' },
  NOT_AVAILABLE: { label: 'Not available', dot: 'bg-neutral-300', text: 'text-neutral-500' },
};

/**
 * One premium professional card used on the homepage, service landing
 * pages and Find Pros. Equal height in a grid row: the footer CTA row
 * is pinned to the bottom with mt-auto. Only real data is shown —
 * no rating without reviews, no availability dot unless the API says so.
 */
export const ProfessionalCard: React.FC<{
  pro: PublicProfessionalProfile;
  variant?: 'featured' | 'browse';
}> = ({ pro, variant = 'featured' }) => {
  const [avatarBroken, setAvatarBroken] = useState(false);
  const profileHref = `/professionals/${pro.slug || pro.id}`;
  const showAvatar = Boolean(pro.avatarUrl) && !avatarBroken;
  const categoryLabel =
    pro.category?.name || CATEGORY_LABELS[inferCategorySlug(pro.title, pro.category?.slug, pro.category?.name)] || '';
  const availability = AVAILABILITY[pro.availabilityStatus];
  const areas = (pro.serviceAreas || []).filter(Boolean);
  const skills = (pro.skills || []).filter(Boolean);
  const hired = variant === 'browse' && pro.isHiredByCurrentUser && (pro.phone || pro.email);

  return (
    <article className="vz-card vz-card-hover group h-full bg-white">
      {/* Accent strip */}
      <div aria-hidden="true" className={`h-1 w-full shrink-0 ${isFeaturedActive(pro) ? 'bg-amber-400' : 'bg-[#0b7a43]'}`} />

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {/* Header: photo, name, category, price */}
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            {showAvatar ? (
              <img
                src={pro.avatarUrl}
                alt={pro.name}
                loading="lazy"
                decoding="async"
                onError={() => setAvatarBroken(true)}
                className="h-[72px] w-[72px] rounded-2xl object-cover ring-2 ring-emerald-100 sm:h-20 sm:w-20"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-[72px] w-[72px] items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-500 text-2xl font-black tracking-wide text-white ring-2 ring-emerald-100 sm:h-20 sm:w-20"
              >
                {initials(pro.name)}
              </div>
            )}
            {pro.isVerified && (
              <span
                className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#0b7a43] text-white ring-2 ring-white"
                title="DigiLocker Verified ID"
              >
                <BadgeCheck className="h-4 w-4" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <h3 className="min-w-0 text-base font-extrabold leading-snug text-neutral-900 sm:text-lg">
                <Link to={profileHref} className="line-clamp-1 hover:text-emerald-700">
                  {pro.name}
                </Link>
              </h3>
              <div className="shrink-0 text-right">
                {pro.hourlyRate > 0 ? (
                  <>
                    <div className="text-base font-black leading-none text-neutral-900 sm:text-lg">
                      ₹{pro.hourlyRate.toLocaleString('en-IN')}
                    </div>
                    <div className="mt-1 text-[11px] font-semibold text-neutral-400">per hour</div>
                  </>
                ) : (
                  <div className="text-xs font-bold leading-tight text-neutral-500">Rate on<br />request</div>
                )}
              </div>
            </div>

            <p className="mt-0.5 line-clamp-1 text-[13px] font-semibold text-neutral-600">{pro.title}</p>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {isFeaturedActive(pro) && (
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-900 ring-1 ring-inset ring-amber-300"
                  title="Featured listing — this professional may be promoted. Featured is not a verification or a top-rating claim."
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Featured
                </span>
              )}
              {categoryLabel && (
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 ring-1 ring-inset ring-emerald-200">
                  {categoryLabel}
                </span>
              )}
              {pro.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0b7a43]" />
                  DigiLocker Verified
                </span>
              )}
              {availability && (
                <span className={`inline-flex items-center gap-1.5 rounded-full bg-neutral-50 px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ring-neutral-200 ${availability.text}`}>
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${availability.dot}`} />
                  {availability.label}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Meta row: area, experience, rating, jobs */}
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl bg-[#f7faf5] px-4 py-3 text-xs ring-1 ring-inset ring-emerald-100/80 sm:grid-cols-4">
          <div className="min-w-0">
            <dt className="flex items-center gap-1 font-semibold text-neutral-400">
              <MapPin className="h-3.5 w-3.5 shrink-0" /> Area
            </dt>
            <dd className="mt-0.5 truncate font-bold text-neutral-800" title={areas.join(', ')}>
              {areas.length ? areas.slice(0, 2).join(', ') : 'Delhi NCR'}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 font-semibold text-neutral-400">
              <Clock3 className="h-3.5 w-3.5 shrink-0" /> Experience
            </dt>
            <dd className="mt-0.5 font-bold text-neutral-800">
              {pro.yearsOfExperience > 0 ? `${pro.yearsOfExperience}+ years` : '—'}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 font-semibold text-neutral-400">
              <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" /> Rating
            </dt>
            <dd className="mt-0.5 font-bold text-neutral-800">
              {pro.reviewsCount > 0 ? (
                <>
                  {pro.rating > 0 ? pro.rating.toFixed(1) : '—'}{' '}
                  <span className="font-semibold text-neutral-400">
                    ({pro.reviewsCount} {pro.reviewsCount === 1 ? 'review' : 'reviews'})
                  </span>
                </>
              ) : (
                <span className="whitespace-nowrap text-[11px] text-emerald-700 sm:text-xs">New on Vaziro</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 font-semibold text-neutral-400">
              <Briefcase className="h-3.5 w-3.5 shrink-0" /> Jobs done
            </dt>
            <dd className="mt-0.5 font-bold text-neutral-800">
              {pro.completedJobsCount > 0 ? pro.completedJobsCount : '—'}
            </dd>
          </div>
        </dl>

        {pro.bio && <p className="mt-3.5 line-clamp-2 text-[13px] leading-relaxed text-neutral-600">{pro.bio}</p>}

        {(skills.length > 0 || pro.languages) && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {skills.slice(0, 4).map((skill) => (
              <span key={skill} className="rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700">
                {skill}
              </span>
            ))}
            {skills.length > 4 && (
              <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-bold text-neutral-500">
                +{skills.length - 4} more
              </span>
            )}
            {pro.languages && (
              <span className="inline-flex items-center gap-1 px-1 py-1 text-[11px] font-semibold text-neutral-500">
                <Languages className="h-3.5 w-3.5" /> {pro.languages}
              </span>
            )}
          </div>
        )}

        {variant === 'browse' &&
          (hired ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs">
              <div className="font-semibold text-emerald-900">
                <span className="block font-bold">Contact unlocked — you hired this professional</span>
                <span className="mt-0.5 block text-emerald-800">
                  {[pro.phone, pro.email].filter(Boolean).join(' · ')}
                </span>
              </div>
              {pro.phone && (
                <a href={`tel:${pro.phone}`} className="rounded-full bg-emerald-700 px-4 py-2 font-bold text-white hover:bg-emerald-800">
                  Call now
                </a>
              )}
            </div>
          ) : (
            <p className="mt-4 flex items-center gap-2 rounded-2xl border border-neutral-200/90 bg-neutral-50 px-3.5 py-2.5 text-[11px] font-medium text-neutral-500">
              <Lock className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
              <span>
                <strong className="text-neutral-700">Phone &amp; email protected</strong> — unlocks once you hire.
              </span>
            </p>
          ))}

        {/* Footer CTA — pinned to bottom for equal-height rows */}
        <div className="mt-auto pt-5">
          <div className="flex gap-2.5 border-t border-neutral-100 pt-4">
            <Link
              to={profileHref}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border-2 border-[#0b7a43] px-4 text-[13px] font-bold text-[#0b7a43] transition hover:bg-emerald-50"
            >
              View profile
            </Link>
            <Link
              to={quoteLink(pro)}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-[#0b7a43] px-4 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#09663a]"
            >
              Ask for a price
            </Link>
          </div>
          <p className="mt-2.5 text-center text-[11px] font-medium text-neutral-400">
            Free to post · Compare prices first
          </p>
        </div>
      </div>
    </article>
  );
};
