import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  ShieldCheck,
  Star,
  CheckCircle2,
  Sparkles,
  Filter,
  X,
  ChevronRight,
  UserCheck,
  Lock,
  ArrowRight,
  SlidersHorizontal,
  ChevronDown,
  Loader2,
} from 'lucide-react';
import { api } from '../services/api';
import { PublicProfessionalProfile } from '../types';
import { useAuth } from '../context/AuthContext';
import { SEOHead } from '../components/SEOHead';
import { dedupeProfessionals, sortFeaturedFirst } from '../utils/professionals';
import { ProfessionalCard } from '../components/ProfessionalCard';

const CATEGORIES = [
  { label: 'All services', slug: '' },
  { label: 'Elderly Caregiver', slug: 'elderly-caregiver' },
  { label: 'Physiotherapist', slug: 'physiotherapist' },
  { label: 'Home Nurse', slug: 'home-nurse' },
  { label: 'Home Cook / Chef', slug: 'home-cook-chef' },
  { label: 'Home Tutor', slug: 'home-tutor' },
  { label: 'Fitness Trainer', slug: 'fitness-trainer' },
  { label: 'Yoga Instructor', slug: 'yoga-instructor' },
  { label: 'Nanny & Baby Care', slug: 'nanny-baby-care' },
];

const DELHI_NCR_CITIES = ['All Delhi NCR', 'Delhi', 'Noida', 'Gurugram', 'Ghaziabad', 'Greater Noida'];

export const BrowseProfessionalsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Query state
  const queryParam = searchParams.get('q') || '';
  const categoryParam = searchParams.get('category') || '';
  const cityParam = searchParams.get('city') || 'All Delhi NCR';
  const verifiedOnlyParam = searchParams.get('verified') === 'true';
  const sortParam = searchParams.get('sort') || 'featured';
  const rateRangeParam = searchParams.get('rate') || 'any';
  const expParam = searchParams.get('exp') || 'any';

  const [searchQuery, setSearchQuery] = useState(queryParam);
  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [selectedCity, setSelectedCity] = useState(cityParam);
  const [verifiedOnly, setVerifiedOnly] = useState(verifiedOnlyParam);
  const [sortBy, setSortBy] = useState(sortParam);
  const [rateRange, setRateRange] = useState(rateRangeParam);
  const [expRange, setExpRange] = useState(expParam);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [professionals, setProfessionals] = useState<PublicProfessionalProfile[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Sync state from URL
  useEffect(() => {
    setSearchQuery(queryParam);
    setSelectedCategory(categoryParam);
    setSelectedCity(cityParam);
    setVerifiedOnly(verifiedOnlyParam);
    setSortBy(sortParam);
    setRateRange(rateRangeParam);
    setExpRange(expParam);
  }, [queryParam, categoryParam, cityParam, verifiedOnlyParam, sortParam, rateRangeParam, expParam]);

  // Fetch from API with automatic fallback
  useEffect(() => {
    let isMounted = true;
    const fetchPros = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const res = await api.getProfessionals({
          q: queryParam || undefined,
          category: categoryParam || undefined,
          city: cityParam !== 'All Delhi NCR' ? cityParam : undefined,
          verifiedOnly: verifiedOnlyParam || undefined,
          // Featured-first is applied below so it works with the rating order inside each group.
          sortBy: sortParam === 'featured' ? 'rating' : sortParam,
          limit: 100,
        });

        if (isMounted) {
          let list = dedupeProfessionals(res.data?.data?.professionals || []);
          if (rateRangeParam==='under500') list=list.filter((p:any)=>(p.hourlyRate||0)<500); else if (rateRangeParam==='500to1000') list=list.filter((p:any)=>(p.hourlyRate||0)>=500 && (p.hourlyRate||0)<=1000); else if (rateRangeParam==='above1000') list=list.filter((p:any)=>(p.hourlyRate||0)>1000);
          if (expParam !== 'any') { const min=parseInt(expParam,10)||0; list=list.filter((p:any)=>(p.yearsOfExperience||0)>=min); }
          if (sortParam === 'featured') list = sortFeaturedFirst(list);
          setProfessionals(list);
          const removed = (res.data?.data?.professionals?.length || 0) - list.length;
          setTotalCount(Math.max(list.length, (res.data?.data?.total ?? list.length) - removed));
        }
      } catch (err) {
        if (isMounted) {
          setProfessionals([]);
          setTotalCount(0);
          setLoadError(true);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchPros();

    return () => {
      isMounted = false;
    };
  }, [queryParam, categoryParam, cityParam, verifiedOnlyParam, sortParam, rateRangeParam, expParam, reloadKey]);

  // URL updating helper
  const updateFilter = (updates: Record<string, string | null>) => {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (!val || val === 'any' || val === 'All Delhi NCR') {
        newParams.delete(key);
      } else {
        newParams.set(key, val);
      }
    });
    setSearchParams(newParams);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter({ q: searchQuery.trim() || null });
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedCity('All Delhi NCR');
    setVerifiedOnly(false);
    setRateRange('any');
    setExpRange('any');
    setSortBy('featured');
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="min-h-screen bg-[#fcfbf8]">
      <SEOHead
        title={
          selectedCategory
            ? `${CATEGORIES.find((c) => c.slug === selectedCategory)?.label || 'Verified Service'} in Delhi NCR — Verified Professionals | Vaziro`
            : searchQuery
            ? `Search "${searchQuery}" — Verified Professionals | Vaziro`
            : 'Find Verified Home Care, Nurses, Physio, Tutors & Cooks — Delhi NCR | Vaziro'
        }
        description="Browse home care attendants, nurses, physiotherapists, home tutors, and cooks in Delhi, Noida, and Gurugram. Compare ratings and rates, then post a free request."
        canonical="https://vaziro.in/professionals"
        keywords="verified professionals Delhi NCR, hire caregiver, home nurse, physiotherapist, home tutor, home cook, Vaziro"
      />
      {/* ================= TOP UPWORK-STYLE HERO SEARCH HEADER ================= */}
      <section className="bg-white border-b border-neutral-200/80 pt-6 pb-5 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          
          {/* Main Search Bar & Professional/Jobs Pill Switcher */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            {/* Search Input Box */}
            <form onSubmit={handleSearchSubmit} className="flex-1 max-w-3xl">
              <div className="relative flex items-center bg-white rounded-full border border-neutral-300 hover:border-neutral-400 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-500/20 shadow-xs transition pl-4 pr-1.5 py-1.5">
                <Search className="w-5 h-5 text-neutral-400 shrink-0 mr-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search: cook, nurse, tutor…"
                  className="min-h-11 w-full text-base font-semibold text-neutral-900 placeholder:text-neutral-400 placeholder:font-normal focus:outline-none bg-transparent"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      updateFilter({ q: null });
                    }}
                    className="p-1 text-neutral-400 hover:text-neutral-600 mr-1.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="bg-[#0b7a43] hover:bg-[#09663a] text-white px-5 py-2.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                >
                  <span>Search</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>

            {/* Professional vs Jobs Tabs Toggle */}
            <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-full self-start md:self-auto shrink-0 border border-neutral-200">
              <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-white text-neutral-900 shadow-xs">
                Find a professional
              </span>
              <Link
                to={queryParam ? `/requirements?q=${encodeURIComponent(queryParam)}` : '/requirements'}
                className="px-4 py-1.5 rounded-full text-xs font-bold text-neutral-600 hover:text-neutral-900 transition"
              >
                I'm a professional
              </Link>
            </div>
          </div>

          {/* Quick Domain Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1 pb-1">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    updateFilter({ category: cat.slug || null });
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition cursor-pointer ${
                    active
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80 border border-transparent'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

        </div>
      </section>

      {/* ================= MAIN DIRECTORY CONTENT ================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Results Info & Sort Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-200">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight">
              {queryParam ? `Professionals for "${queryParam}"` : 'Professionals near you'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 font-medium mt-0.5">
              {loading ? 'Finding professionals...' : `${totalCount} professionals in Delhi NCR`}
            </p>
            <p className="text-[11px] text-neutral-400 font-medium mt-1 max-w-xl">
              Featured professionals are shown first by default. A Featured card may be promoted — it is not a
              verification or top-rating claim. Change “Sort by” to rank only by rating, jobs or price.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Mobile Filter Button */}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden flex items-center gap-2 px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-xs font-bold text-neutral-800 shadow-xs cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-emerald-700" />
              <span>Filters</span>
            </button>

            {/* Sort Selector */}
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-600">
              <span className="hidden sm:inline">Sort by:</span>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    updateFilter({ sort: e.target.value });
                  }}
                  className="bg-white border border-neutral-300 rounded-xl px-3 py-2 pr-8 text-xs font-bold text-neutral-900 focus:outline-none focus:border-emerald-600 appearance-none cursor-pointer shadow-xs"
                >
                  <option value="featured">Featured first</option>
                  <option value="rating">Highest rating</option>
                  <option value="jobs">Most jobs done</option>
                  <option value="experience">Most experience</option>
                  <option value="rate_asc">Price: low to high</option>
                  <option value="rate_desc">Price: high to low</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-neutral-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* 2-COLUMN LAYOUT: FILTERS SIDEBAR + PROFESSIONAL CARDS */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 pt-8">
          
          {/* ================= LEFT SIDEBAR FILTERS (DESKTOP) ================= */}
          <aside className="hidden lg:block space-y-6">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-900 flex items-center gap-2">
                <Filter className="w-4 h-4 text-emerald-600" />
                Filter Professionals
              </span>
              {(queryParam || selectedCategory || selectedCity !== 'All Delhi NCR' || verifiedOnly || rateRange !== 'any' || expRange !== 'any') && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            {/* Verification Status */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-neutral-900 uppercase tracking-wider block">
                Verification
              </label>
              <label className="flex items-center gap-2.5 text-xs font-semibold text-neutral-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => {
                    setVerifiedOnly(e.target.checked);
                    updateFilter({ verified: e.target.checked ? 'true' : null });
                  }}
                  className="w-4 h-4 text-emerald-600 rounded border-neutral-300 focus:ring-emerald-500 cursor-pointer"
                />
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  ID-verified only (DigiLocker)
                </span>
              </label>
            </div>

            {/* City / City */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-neutral-900 uppercase tracking-wider block">
                City
              </label>
              <select
                value={selectedCity}
                onChange={(e) => {
                  setSelectedCity(e.target.value);
                  updateFilter({ city: e.target.value });
                }}
                className="w-full bg-white border border-neutral-300 rounded-xl px-3 py-2 text-xs font-bold text-neutral-900 focus:outline-none focus:border-emerald-600 shadow-xs cursor-pointer"
              >
                {DELHI_NCR_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Hourly Rate Filter */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-neutral-900 uppercase tracking-wider block">
                Hourly Rate (₹)
              </label>
              <div className="space-y-2 text-xs font-medium text-neutral-700">
                {[
                  { id: 'any', label: 'Any rate' },
                  { id: 'under500', label: 'Under ₹500 / hr' },
                  { id: '500to1000', label: '₹500 - ₹1,000 / hr' },
                  { id: 'above1000', label: 'Above ₹1,000 / hr' },
                ].map((r) => (
                  <label key={r.id} className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="radio"
                      name="rate"
                      value={r.id}
                      checked={rateRange === r.id}
                      onChange={() => {
                        setRateRange(r.id);
                        updateFilter({ rate: r.id });
                      }}
                      className="w-3.5 h-3.5 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span>{r.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Experience Level */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-neutral-900 uppercase tracking-wider block">
                Experience Level
              </label>
              <div className="space-y-2 text-xs font-medium text-neutral-700">
                {[
                  { id: 'any', label: 'Any experience' },
                  { id: '3plus', label: '3+ Years' },
                  { id: '5plus', label: '5+ Years' },
                  { id: '10plus', label: '10+ Years' },
                ].map((exp) => (
                  <label key={exp.id} className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="radio"
                      name="exp"
                      value={exp.id}
                      checked={expRange === exp.id}
                      onChange={() => {
                        setExpRange(exp.id);
                        updateFilter({ exp: exp.id });
                      }}
                      className="w-3.5 h-3.5 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <span>{exp.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Privacy Protection Information Box */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/60 space-y-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-900">
                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                <span>Contact Protection</span>
              </div>
              <p className="text-[11px] text-emerald-800 leading-relaxed font-normal">
                Phone and email stay private to prevent spam. They unlock after you hire.
              </p>
            </div>

          </aside>

          {/* ================= RIGHT MAIN LIST: PROFESSIONAL CARDS ================= */}
          <main className="lg:col-span-3 space-y-4">
            
            {loading ? (
              <div className="space-y-4" aria-busy="true" aria-label="Loading professionals">
                {[0,1,2].map(i=>(<div key={i} className="bg-white rounded-3xl border border-neutral-200 p-6 space-y-4"><div className="flex gap-4"><div className="vz-skeleton w-16 h-16 rounded-2xl"/><div className="flex-1 space-y-2"><div className="vz-skeleton h-5 w-1/2 rounded"/><div className="vz-skeleton h-4 w-1/3 rounded"/></div></div><div className="vz-skeleton h-4 w-full rounded"/><div className="vz-skeleton h-10 w-40 rounded-xl"/></div>))}
              </div>
            ) : professionals.length === 0 ? (
              <div className="rounded-[20px] border border-dashed border-neutral-300 bg-white p-8 text-center space-y-4 sm:p-12">
                <div className="w-14 h-14 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto text-neutral-400">
                  <UserCheck className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-black text-neutral-900">{loadError ? 'Could not load professionals' : 'No professionals found'}</h3>
                <p className="text-xs text-neutral-500 max-w-md mx-auto">
                  {loadError ? 'Check your connection and try again.' : 'Try clearing some filters, or post your request free and professionals will send you prices.'}
                </p>
                {loadError && <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="mr-2 inline-flex items-center gap-2 rounded-xl bg-[#0b7a43] px-5 py-2.5 text-xs font-bold text-white">Retry</button>}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-900 text-white font-bold text-xs hover:bg-black transition cursor-pointer"
                >
                  Reset all filters
                </button>
                <a href="/post-requirement" className="flex sm:inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0b7a43] text-white font-bold text-xs hover:bg-[#09663a] transition mt-3 sm:mt-0 sm:ml-2">Post your requirement free</a>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2">
                {professionals.map((pro) => (
                  <ProfessionalCard key={pro.id} pro={pro} variant="browse" />
                ))}
              </div>
            )}

          </main>

        </div>
      </div>

      {/* ================= MOBILE FILTERS DRAWER ================= */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-white h-full shadow-2xl p-6 overflow-y-auto space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <span className="font-black text-sm text-neutral-900">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Verification */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-neutral-900 uppercase">Verification</label>
              <label className="flex items-center gap-2 text-xs font-semibold text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => {
                    setVerifiedOnly(e.target.checked);
                    updateFilter({ verified: e.target.checked ? 'true' : null });
                  }}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
                <span>ID-verified only (DigiLocker)</span>
              </label>
            </div>

            {/* City */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-neutral-900 uppercase">City</label>
              <select
                value={selectedCity}
                onChange={(e) => {
                  setSelectedCity(e.target.value);
                  updateFilter({ city: e.target.value });
                }}
                className="w-full bg-white border border-neutral-300 rounded-xl p-2 text-xs font-bold"
              >
                {DELHI_NCR_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Rate */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-neutral-900 uppercase">Hourly Rate</label>
              <div className="space-y-1.5 text-xs text-neutral-700">
                {[
                  { id: 'any', label: 'Any rate' },
                  { id: 'under500', label: 'Under ₹500' },
                  { id: '500to1000', label: '₹500 - ₹1,000' },
                  { id: 'above1000', label: 'Above ₹1,000' },
                ].map((r) => (
                  <label key={r.id} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="m-rate"
                      value={r.id}
                      checked={rateRange === r.id}
                      onChange={() => {
                        setRateRange(r.id);
                        updateFilter({ rate: r.id });
                      }}
                      className="text-emerald-600"
                    />
                    <span>{r.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-neutral-900 uppercase">Experience</label>
              <div className="space-y-1.5 text-xs text-neutral-700">
                {[
                  { id: 'any', label: 'Any experience' },
                  { id: '3plus', label: '3+ years' },
                  { id: '5plus', label: '5+ years' },
                  { id: '10plus', label: '10+ years' },
                ].map((exp) => (
                  <label key={exp.id} className="flex min-h-10 items-center gap-2">
                    <input type="radio" name="m-exp" value={exp.id} checked={expRange === exp.id} onChange={() => { setExpRange(exp.id); updateFilter({ exp: exp.id }); }} className="text-emerald-600" />
                    <span>{exp.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <button type="button" onClick={clearAllFilters} className="min-h-11 w-full rounded-xl border border-neutral-300 bg-white py-3 text-xs font-bold text-neutral-800">Clear all filters</button>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="min-h-12 w-full bg-[#0b7a43] text-white py-3 rounded-xl font-bold text-sm"
            >
              Show {professionals.length} professionals
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrowseProfessionalsPage;
