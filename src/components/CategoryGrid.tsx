import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Category } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

const categoryPhotos: Record<string, string> = {
  'elderly-caregiver': '/assets/categories/elderly-caregiver-polo-natural.webp',
  'physiotherapist': '/assets/categories/physiotherapist-polo-natural.webp',
  'home-nurse': '/assets/categories/home-nurse-polo-natural.webp',
  'home-cook-chef': '/assets/categories/home-cook-chef-polo-natural.webp',
  'home-tutor': '/assets/categories/home-tutor-polo-natural.webp',
  'fitness-trainer': '/assets/categories/fitness-trainer-polo-natural.webp',
  'yoga-trainer': '/assets/categories/yoga-trainer-polo-natural.webp',
  'yoga-instructor': '/assets/categories/yoga-instructor-polo-natural.webp',
  'baby-caregiver-japa-maid': '/assets/categories/baby-caregiver-japa-maid-polo-natural.webp',
  'nanny-baby-care': '/assets/categories/nanny-baby-care-polo-natural.webp',
};

// Shown if the categories API is slow or unavailable, so the section
// never renders as an empty gap. Slugs match the live categories.
const fallbackCategories = [
  { id: 'fb-elderly', slug: 'elderly-caregiver', name: 'Elderly Caregiver', description: 'Daily support, companionship and mobility help for senior parents at home.' },
  { id: 'fb-nurse', slug: 'home-nurse', name: 'Home Nurse', description: 'Injections, dressing, vitals and post-discharge nursing care at home.' },
  { id: 'fb-physio', slug: 'physiotherapist', name: 'Physiotherapist', description: 'Rehabilitation and pain-relief physiotherapy sessions at home.' },
  { id: 'fb-cook', slug: 'home-cook-chef', name: 'Home Cook / Chef', description: 'Fresh daily meals cooked in your kitchen, to your taste.' },
  { id: 'fb-tutor', slug: 'home-tutor', name: 'Home Tutor', description: 'School subjects, boards and exam preparation at home.' },
  { id: 'fb-japa', slug: 'baby-caregiver-japa-maid', name: 'Baby Caregiver / Japa Maid', description: 'Newborn and mother care in the first weeks after delivery.' },
  { id: 'fb-fitness', slug: 'fitness-trainer', name: 'Fitness Trainer', description: 'Personal training and strength sessions at home.' },
  { id: 'fb-yoga', slug: 'yoga-trainer', name: 'Yoga Trainer', description: 'Yoga, breathing and flexibility sessions at home.' },
] as Category[];

export const CategoryGrid: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProfessional = user?.roles?.includes('PROFESSIONAL');
  const isAdmin = user?.roles?.some((r) => ['ADMIN', 'SUPER_ADMIN'].includes(r));
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const handleCategoryClick = (categorySlug: string) => {
    if (isProfessional && !isAdmin) {
      navigate(`/requirements?category=${encodeURIComponent(categorySlug)}`);
    } else {
      navigate(`/professionals?category=${encodeURIComponent(categorySlug)}`);
    }
  };

  useEffect(() => {
    api.getCategories()
      .then((res) => {
        if (res.data?.success && res.data.data) {
          setCategories(res.data.data);
        }
      })
      .catch((err) => console.error('Failed to load categories', err))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <section id="categories" className="py-16 sm:py-20 bg-[#fcfbf8] border-b border-neutral-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-12 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-900 text-xs font-bold uppercase tracking-wider mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-[#108a00]" />
              <span>Browse by Service Domain</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-neutral-900 tracking-tight">
              Pre-verified home & personal care experts.
            </h2>
            <p className="mt-2 text-sm sm:text-base text-neutral-600 max-w-2xl font-normal">
              Compare transparent quotes from independent professionals across Delhi, Noida, and Gurugram, with milestone payment protection.
            </p>
          </div>

          <button
            onClick={() => navigate(isProfessional && !isAdmin ? '/requirements' : '/professionals')}
            className="text-xs sm:text-sm font-bold text-[#108a00] hover:text-[#14a800] hover:underline flex items-center gap-1.5 shrink-0 cursor-pointer self-start md:self-end"
          >
            <span>{isProfessional && !isAdmin ? 'Browse all customer requests' : 'Explore all verified professionals'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="vz-grid grid-cols-2 lg:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="vz-skeleton h-72 rounded-[20px]" />
            ))}
          </div>
        ) : (
          /* Cards Grid */
          <div className="vz-grid grid-cols-2 lg:grid-cols-4">
            {(categories.length ? categories : fallbackCategories).map((cat) => {
              const photo = categoryPhotos[cat.slug] || '/videos/hero-poster-polo-natural.webp';

              return (
                <div
                  key={cat.id}
                  onClick={() => handleCategoryClick(cat.slug)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCategoryClick(cat.slug);
                    }
                  }}
                  className="vz-card vz-card-hover group cursor-pointer"
                >
                  {/* Photo Container */}
                  <div className="relative w-full overflow-hidden bg-neutral-100">
                    <img
                      src={photo}
                      alt={`${cat.name} professional at home in Delhi NCR`}
                      loading="lazy"
                      decoding="async"
                      width={900}
                      height={675}
                      onError={(e) => { if (!e.currentTarget.src.endsWith('/videos/hero-poster-polo-natural.webp')) e.currentTarget.src = '/videos/hero-poster-polo-natural.webp'; }}
                      className="vz-card-img object-center transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                    
                    {/* Dark gradient for text legibility */}
                    <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/45 via-transparent to-transparent" />

                    {/* Top Badges */}
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-end">

                      <span className="inline-flex items-center gap-1 bg-neutral-950/70 backdrop-blur-md text-emerald-400 font-bold text-[10px] px-2 py-0.5 rounded-full">
                        <ShieldCheck className="w-3 h-3" />
                        <span>Verified</span>
                      </span>
                    </div>

                  </div>

                  {/* Card Content Footer */}
                  <div className="vz-card-body p-4 sm:p-5">
                    <div>
                      <h3 className="vz-card-title line-clamp-2 min-h-[2.5rem] transition-colors group-hover:text-[#108a00] sm:text-base">
                        {cat.name}
                      </h3>
                      <p className="vz-card-text line-clamp-2 text-xs sm:text-sm">
                        {cat.description || 'Pre-verified independent professionals ready to assist.'}
                      </p>
                    </div>

                    <div className="vz-card-foot whitespace-nowrap text-xs sm:text-sm">
                      <span>{isProfessional && !isAdmin ? 'Browse jobs' : 'Find professionals'}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
};
