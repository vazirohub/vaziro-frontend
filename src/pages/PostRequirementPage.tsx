import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { Category, Subcategory, City } from '../types';
import { useAuth } from '../context/AuthContext';
import { CategoryIcon } from '../components/CategoryIcon';
import { ConsentChoices, makeConsent } from '../components/ConsentChoices';
import {
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  HeartHandshake,
  Dumbbell,
  ChefHat,
  Cross,
  GraduationCap,
  Baby,
  Activity,
  Sparkles,
  ArrowRight,
  AlertTriangle,
  Briefcase,
  Loader2,
} from 'lucide-react';

const iconMap: Record<string, React.ReactNode> = {
  HeartHandshake: <HeartHandshake className="w-5 h-5 text-black" />,
  Dumbbell: <Dumbbell className="w-5 h-5 text-black" />,
  ChefHat: <ChefHat className="w-5 h-5 text-black" />,
  Cross: <Cross className="w-5 h-5 text-black" />,
  GraduationCap: <GraduationCap className="w-5 h-5 text-black" />,
  Baby: <Baby className="w-5 h-5 text-black" />,
  Activity: <Activity className="w-5 h-5 text-black" />,
  Sparkles: <Sparkles className="w-5 h-5 text-black" />,
};

const categoryThumbnails: Record<string, string> = {
  'elderly-caregiver': '/assets/categories/elderly-caregiver-polo-natural.webp',
  'fitness-trainer': '/assets/categories/fitness-trainer-polo-natural.webp',
  'home-cook-chef': '/assets/categories/home-cook-chef-polo-natural.webp',
  'home-nurse': '/assets/categories/home-nurse-polo-natural.webp',
  'home-tutor': '/assets/categories/home-tutor-polo-natural.webp',
  'nanny-baby-care': '/assets/categories/nanny-baby-care-polo-natural.webp',
  'baby-caregiver-japa-maid': '/assets/categories/baby-caregiver-japa-maid-polo-natural.webp',
  'physiotherapist': '/assets/categories/physiotherapist-polo-natural.webp',
  'yoga-instructor': '/assets/categories/yoga-instructor-polo-natural.webp',
  'yoga-trainer': '/assets/categories/yoga-trainer-polo-natural.webp',
};

// Match a ?category= value (slug, id or display name) to a category.
const findCategory = (cats: Category[], wanted: string | null) => {
  if (!wanted) return undefined;
  const w = wanted.trim().toLowerCase();
  const slugified = w.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return cats.find((c) => c.slug?.toLowerCase() === w || c.slug?.toLowerCase() === slugified
    || c.id === wanted || c.name?.toLowerCase() === w);
};

// Complete offline-ready fallback catalog so page never displays an error even before backend wakes up
const defaultMasterCategories: Category[] = [
  {
    id: 'cat-1',
    name: 'Elderly Caregiver',
    slug: 'elderly-caregiver',
    description: 'Compassionate assistance for senior citizens, dementia care, post-op recovery',
    icon: 'HeartHandshake',
    subcategories: [
      { id: 'sub-1', name: 'Dementia Care', slug: 'dementia-care' },
      { id: 'sub-2', name: 'Elderly Companion', slug: 'elderly-companion' },
      { id: 'sub-3', name: 'Full-Time Caregiver', slug: 'full-time-caregiver' },
      { id: 'sub-4', name: 'Live-In Caregiver', slug: 'live-in-caregiver' },
      { id: 'sub-5', name: 'Part-Time Caregiver', slug: 'part-time-caregiver' },
      { id: 'sub-6', name: 'Post-Hospital Care', slug: 'post-hospital-care' },
    ],
  },
  {
    id: 'cat-2',
    name: 'Fitness Trainer',
    slug: 'fitness-trainer',
    description: 'Personalized in-home gym training, weight loss, mobility coaching',
    icon: 'Dumbbell',
    subcategories: [
      { id: 'sub-7', name: 'Personal Trainer', slug: 'personal-trainer' },
      { id: 'sub-8', name: 'Weight Loss Coach', slug: 'weight-loss-coach' },
      { id: 'sub-9', name: 'Strength Training', slug: 'strength-training' },
      { id: 'sub-10', name: 'Home Workout', slug: 'home-workout' },
      { id: 'sub-11', name: 'Senior Fitness', slug: 'senior-fitness' },
      { id: 'sub-12', name: 'Sports Conditioning', slug: 'sports-conditioning' },
    ],
  },
  {
    id: 'cat-3',
    name: 'Home Cook / Chef',
    slug: 'home-cook-chef',
    description: 'Hygienic daily meals, regional specialties, party catering',
    icon: 'ChefHat',
    subcategories: [
      { id: 'sub-13', name: 'Daily Home Cook', slug: 'daily-home-cook' },
      { id: 'sub-14', name: 'North Indian Chef', slug: 'north-indian-chef' },
      { id: 'sub-15', name: 'South Indian Cook', slug: 'south-indian-cook' },
      { id: 'sub-16', name: 'Jain Food Cook', slug: 'jain-food-cook' },
      { id: 'sub-17', name: 'Diet & Healthy Meals', slug: 'diet-healthy-meals' },
      { id: 'sub-18', name: 'Party Chef', slug: 'party-chef' },
    ],
  },
  {
    id: 'cat-4',
    name: 'Home Nurse',
    slug: 'home-nurse',
    description: 'Certified clinical nurses for injections, catheter care, post-op vitals',
    icon: 'Cross',
    subcategories: [
      { id: 'sub-19', name: 'General Nursing', slug: 'general-nursing' },
      { id: 'sub-20', name: 'Post-Operative Care', slug: 'post-operative-care' },
      { id: 'sub-21', name: 'ICU at Home', slug: 'icu-at-home' },
      { id: 'sub-22', name: 'Injection / IV Drip', slug: 'injection-iv-drip' },
      { id: 'sub-23', name: 'Wound Dressing', slug: 'wound-dressing' },
      { id: 'sub-24', name: 'Catheter & Ryles Tube', slug: 'catheter-ryles-tube' },
    ],
  },
  {
    id: 'cat-5',
    name: 'Home Tutor',
    slug: 'home-tutor',
    description: 'Expert private academic tutoring for CBSE, ICSE, IIT-JEE, and languages',
    icon: 'GraduationCap',
    subcategories: [
      { id: 'sub-25', name: 'School Tutor (1-10)', slug: 'school-tutor' },
      { id: 'sub-26', name: 'Mathematics Specialist', slug: 'mathematics' },
      { id: 'sub-27', name: 'Science & Physics', slug: 'science' },
      { id: 'sub-28', name: 'English Grammar & Lit', slug: 'english' },
      { id: 'sub-29', name: 'Competitive Exams', slug: 'competitive-exam' },
      { id: 'sub-30', name: 'Language Tutor', slug: 'language-tutor' },
    ],
  },
  {
    id: 'cat-6',
    name: 'Nanny & Baby Care',
    slug: 'nanny-baby-care',
    description: 'Police-verified newborn caregivers, babysitters, and daytime nannies',
    icon: 'Baby',
    subcategories: [
      { id: 'sub-31', name: 'Newborn Care (Japa)', slug: 'newborn-care' },
      { id: 'sub-32', name: 'Daytime Babysitter', slug: 'babysitter' },
      { id: 'sub-33', name: 'Full-Time Nanny', slug: 'full-time-nanny' },
      { id: 'sub-34', name: 'Part-Time Nanny', slug: 'part-time-nanny' },
      { id: 'sub-35', name: 'Night Baby Care', slug: 'night-care' },
    ],
  },
  {
    id: 'cat-7',
    name: 'Physiotherapist',
    slug: 'physiotherapist',
    description: 'Licensed BPT/MPT doctors for stroke, ortho, back pain, and sports recovery',
    icon: 'Activity',
    subcategories: [
      { id: 'sub-36', name: 'Home Physiotherapy', slug: 'home-physiotherapy' },
      { id: 'sub-37', name: 'Post-Surgery Rehab', slug: 'post-surgery-physiotherapy' },
      { id: 'sub-38', name: 'Back & Neck Pain', slug: 'pain-management' },
      { id: 'sub-39', name: 'Elderly Mobility Rehab', slug: 'elderly-physiotherapy' },
      { id: 'sub-40', name: 'Sports Injury Therapy', slug: 'sports-physiotherapy' },
    ],
  },
  {
    id: 'cat-8',
    name: 'Yoga Instructor',
    slug: 'yoga-instructor',
    description: 'Certified yoga masters for home classes, weight management, and prenatal yoga',
    icon: 'Sparkles',
    subcategories: [
      { id: 'sub-41', name: 'Home Yoga Session', slug: 'home-yoga' },
      { id: 'sub-42', name: 'Weight Loss Yoga', slug: 'weight-loss-yoga' },
      { id: 'sub-43', name: 'Meditation & Pranayama', slug: 'meditation' },
      { id: 'sub-44', name: 'Prenatal Yoga', slug: 'prenatal-yoga' },
      { id: 'sub-45', name: 'Senior Gentle Yoga', slug: 'senior-yoga' },
    ],
  },
];

const defaultCities: City[] = [
  { id: 'ce9d2ca4-1e47-473b-bab1-6d97c53bc61b', stateId: '88c64a19-46e0-4f7d-baad-e1fc477c519b', name: 'Delhi', slug: 'delhi', isActive: true },
  { id: '0453b9b5-db67-493c-8aae-21eaf9f4c787', stateId: '88c64a19-46e0-4f7d-baad-e1fc477c519b', name: 'Noida', slug: 'noida', isActive: true },
  { id: '95a27243-a6db-47d6-bcef-60e7ee5cbc2f', stateId: '88c64a19-46e0-4f7d-baad-e1fc477c519b', name: 'Gurugram', slug: 'gurugram', isActive: true },
  { id: '419869db-1287-493b-9bc7-7ab69a6b7c66', stateId: '88c64a19-46e0-4f7d-baad-e1fc477c519b', name: 'Ghaziabad', slug: 'ghaziabad', isActive: true },
  { id: 'c7578c55-b999-4554-8e3e-9ed23cffbf41', stateId: '88c64a19-46e0-4f7d-baad-e1fc477c519b', name: 'Greater Noida', slug: 'greater-noida', isActive: true },
];

const DRAFT_STORAGE_KEY = 'vaziro_pending_requirement_draft';

interface RequirementDraft {
  categoryId: string;
  subcategoryId: string;
  title: string;
  description: string;
  budgetType: 'FIXED' | 'RANGE';
  budgetMin: number;
  budgetMax: number;
  cityId: string;
  pincode: string;
  preferredDate: string;
  preferredTime: string;
  frequency: string;
  genderPreference: string;
  specialInstructions: string;
  step: number;
  idempotencyKey: string;
  pendingPublish: boolean;
  savedAt: number;
  bookingConsent?: boolean;
  marketingConsent?: boolean;
}

export const PostRequirementPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const isProfessional = Boolean(user?.roles?.includes('PROFESSIONAL'));
  const isAdmin = Boolean(user?.roles?.some((r) => ['ADMIN', 'SUPER_ADMIN'].includes(r)));

  const [searchParams] = useSearchParams();
  const cityQuery = searchParams.get('city');
  const matchedCity = defaultCities.find(
    (c) => c.name.toLowerCase() === cityQuery?.toLowerCase() || c.slug === cityQuery?.toLowerCase()
  );

  const [categories, setCategories] = useState<Category[]>(defaultMasterCategories);
  const [cities, setCities] = useState<City[]>(defaultCities);
  const [submitting, setSubmitting] = useState(false);
  const [autoPublishing, setAutoPublishing] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPublishingRef = useRef(false);
  const isInitialMount = useRef(true);

  // Form State
  const queryCategory = searchParams.get('category');
  const prefProfessional = searchParams.get('prefProfessional');
  const initialCategory = findCategory(defaultMasterCategories, queryCategory);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(initialCategory || null);
  const [selectedSubcategory, setSelectedSubcategory] = useState<Subcategory | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [budgetType, setBudgetType] = useState<'FIXED' | 'RANGE'>('FIXED');
  const [budgetMin, setBudgetMin] = useState<number | ''>('');
  const [budgetMax, setBudgetMax] = useState<number | ''>('');
  const [selectedCityId, setSelectedCityId] = useState(matchedCity ? matchedCity.id : '');
  const [pincode, setPincode] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('Morning (8 AM - 12 PM)');
  const [frequency, setFrequency] = useState('ONE_TIME');
  const [genderPreference, setGenderPreference] = useState('NO_PREFERENCE');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [bookingConsent, setBookingConsent] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);

  // Step wizard: 1 = Service, 2 = Details & Location, 3 = Budget & Timeline
  const [step, setStep] = useState(1);

  // 1. Restore draft on initial mount if available
  useEffect(() => {
    const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (saved) {
      try {
        const draft: RequirementDraft = JSON.parse(saved);
        if (draft.title || draft.description || (draft.step && draft.step > 1)) {
          if (draft.title) setTitle(draft.title);
          if (draft.description) setDescription(draft.description);
          if (draft.budgetType) setBudgetType(draft.budgetType);
          if (draft.budgetMin) setBudgetMin(draft.budgetMin);
          if (draft.budgetMax) setBudgetMax(draft.budgetMax);
          if (draft.cityId) setSelectedCityId(draft.cityId);
          if (draft.pincode) setPincode(draft.pincode);
          if (draft.preferredDate) setPreferredDate(draft.preferredDate);
          if (draft.preferredTime) setPreferredTime(draft.preferredTime);
          if (draft.frequency) setFrequency(draft.frequency);
          if (draft.genderPreference) setGenderPreference(draft.genderPreference);
          if (draft.specialInstructions) setSpecialInstructions(draft.specialInstructions);
          if (draft.step) setStep(draft.step);
          if (draft.bookingConsent) setBookingConsent(true);
          if (draft.marketingConsent) setMarketingConsent(true);
          setDraftRestored(true);
        }
      } catch (e) {
        console.error('Failed to parse saved draft', e);
      }
    }
  }, []);

  // 2. Load dynamic categories & cities from API while preserving selected draft IDs
  useEffect(() => {
    const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
    let draftCatId = '';
    let draftSubId = '';
    if (saved) {
      try {
        const d = JSON.parse(saved);
        draftCatId = d.categoryId;
        draftSubId = d.subcategoryId;
      } catch {}
    }

    api.getCategories()
      .then((catRes) => {
        if (catRes.data?.data && catRes.data.data.length > 0) {
          const loadedCats = catRes.data.data;
          setCategories(loadedCats);

          const queryCat = findCategory(loadedCats, new URLSearchParams(window.location.search).get('category'));
          if (queryCat) {
            setSelectedCategory(queryCat);
            setSelectedSubcategory(null);
            return;
          }

          if (draftCatId) {
            const foundCat = loadedCats.find((c: any) => c.id === draftCatId || c.slug === draftCatId);
            if (foundCat) {
              setSelectedCategory(foundCat);
              if (draftSubId && foundCat.subcategories) {
                const foundSub = foundCat.subcategories.find((s: any) => s.id === draftSubId || s.slug === draftSubId);
                if (foundSub) {
                  setSelectedSubcategory(foundSub);
                  return;
                }
              }
              setSelectedSubcategory(null);
              return;
            }
          }

          // Leave service unselected until the customer taps one.
        }
      })
      .catch(() => {
        // Retain default master catalog silently
      });

    api.getCities()
      .then((cRes) => {
        if (cRes.data?.data && cRes.data.data.length > 0) {
          const ncrSlugs = ['delhi', 'new-delhi', 'noida', 'gurugram', 'ghaziabad', 'greater-noida'];
          const ncrCities = cRes.data.data.filter((c: any) =>
            ncrSlugs.includes(c.slug?.toLowerCase()) ||
            ncrSlugs.some((s) => c.name?.toLowerCase().includes(s.replace('-', ' ')))
          );
          const finalCities = ncrCities.length > 0 ? ncrCities : cRes.data.data;
          setCities(finalCities);

          const savedCity = localStorage.getItem(DRAFT_STORAGE_KEY);
          let savedCityId = '';
          if (savedCity) {
            try {
              savedCityId = JSON.parse(savedCity).cityId;
            } catch {}
          }

          if (savedCityId) {
            const matchedSaved = finalCities.find((c: any) => c.id === savedCityId);
            if (matchedSaved) {
              setSelectedCityId(matchedSaved.id);
              return;
            }
          }

          const queryCity = new URLSearchParams(window.location.search).get('city');
          if (queryCity) {
            const matched = finalCities.find((c: any) =>
              c.name.toLowerCase() === queryCity.toLowerCase() ||
              c.slug.toLowerCase() === queryCity.toLowerCase()
            );
            if (matched) {
              setSelectedCityId(matched.id);
              return;
            }
          }
          // Leave city unselected until the customer chooses it.
        }
      })
      .catch(() => {
        // Retain default cities with real seeded UUIDs
      });
  }, []);

  // 3. Auto-save draft whenever user updates form fields
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (title.trim() || description.trim() || step > 1) {
      const existing = localStorage.getItem(DRAFT_STORAGE_KEY);
      let key = '';
      let pending = false;
      if (existing) {
        try {
          const parsed = JSON.parse(existing);
          key = parsed.idempotencyKey;
          pending = parsed.pendingPublish || false;
        } catch {}
      }
      if (!key) {
        key = 'req_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      }

      const draft: RequirementDraft = {
        categoryId: selectedCategory?.id || '',
        subcategoryId: selectedSubcategory?.id || '',
        title,
        description,
        budgetType,
        budgetMin: Number(budgetMin || 0),
        budgetMax: Number(budgetMax || 0),
        cityId: selectedCityId,
        pincode,
        preferredDate,
        preferredTime,
        frequency,
        genderPreference,
        specialInstructions,
        step,
        idempotencyKey: key,
        pendingPublish: pending,
        savedAt: Date.now(),
        bookingConsent,
        marketingConsent,
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    }
  }, [
    selectedCategory,
    selectedSubcategory,
    title,
    description,
    budgetType,
    budgetMin,
    budgetMax,
    selectedCityId,
    pincode,
    preferredDate,
    preferredTime,
    frequency,
    genderPreference,
    specialInstructions,
    step,
    bookingConsent,
    marketingConsent,
  ]);

  const handleCategorySelect = (cat: Category) => {
    setSelectedCategory(cat);
    if (cat.subcategories && cat.subcategories.length > 0) {
      setSelectedSubcategory(null);
    }
  };

  const handleDiscardDraft = () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setDraftRestored(false);
    setTitle('');
    setDescription('');
    setStep(1);
    setPincode('');
    setSelectedCityId('');
    setBudgetMin('');
    setBudgetMax('');
    setBookingConsent(false);
    setMarketingConsent(false);
    setSpecialInstructions('');
    setSelectedCategory(null);
    setSelectedSubcategory(null);
    setBudgetType('FIXED');
    setPreferredDate('');
    setPreferredTime('Morning (8 AM - 12 PM)');
    setFrequency('ONE_TIME');
    setGenderPreference('NO_PREFERENCE');
    setError(null);
  };

  // 4. Execution logic for publishing (both manual and auto-publish after auth)
  const executePublish = async (overrideData?: Partial<RequirementDraft>) => {
    if (isPublishingRef.current) return;
    isPublishingRef.current = true;

    try {
      setSubmitting(true);
      setError(null);

      const targetCatId = overrideData?.categoryId || selectedCategory?.id;
      const targetSubId = overrideData?.subcategoryId || selectedSubcategory?.id;
      const targetTitle = (overrideData?.title ?? title).trim();
      const targetDesc = (overrideData?.description ?? description).trim();
      const targetBudgetType = overrideData?.budgetType ?? budgetType;
      const targetBudgetMin = Number(overrideData?.budgetMin ?? budgetMin);
      const targetBudgetMax = targetBudgetType === 'RANGE' ? Number(overrideData?.budgetMax ?? budgetMax) : targetBudgetMin;
      const targetCityId = overrideData?.cityId ?? selectedCityId;
      const targetPincode = overrideData?.pincode ?? pincode;
      const targetDate = overrideData?.preferredDate ?? preferredDate;
      const targetTime = overrideData?.preferredTime ?? preferredTime;
      const targetFreq = overrideData?.frequency ?? frequency;
      const targetGender = overrideData?.genderPreference ?? genderPreference;
      const targetInstructions = overrideData?.specialInstructions ?? specialInstructions;

      if (!targetCatId || !targetSubId || !targetTitle || !targetDesc || !targetCityId) {
        setError('Please fill all mandatory fields marked with an asterisk (*).');
        return;
      }

      const consentGiven = overrideData?.bookingConsent ?? bookingConsent;
      if (!consentGiven) {
        setStep(3);
        setError('Please tick the required booking consent box so we can share this requirement with relevant professionals. Marketing consent is optional.');
        return;
      }

      const payload = {
        categoryId: targetCatId,
        subcategoryId: targetSubId,
        title: targetTitle,
        description: targetDesc,
        budgetType: targetBudgetType,
        budgetMin: targetBudgetMin,
        budgetMax: targetBudgetMax,
        cityId: targetCityId,
        pincode: targetPincode,
        preferredDate: targetDate || undefined,
        preferredTime: targetTime,
        frequency: targetFreq,
        genderPreference: targetGender,
        specialInstructions: [targetInstructions, prefProfessional ? `Preferred professional profile: ${prefProfessional}` : ''].filter(Boolean).join('\n'),
        consent: makeConsent(true, overrideData?.marketingConsent ?? marketingConsent, 'booking-post-requirement'),
      };

      const res = await api.createRequirement(payload);
      if (res.data?.success && res.data?.data) {
        // Success: clear draft and navigate
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setDraftRestored(false);
        navigate(`/requirements/${res.data.data.id}`);
      } else {
        setError('Could not publish requirement. Please try again.');
        // Safely set pendingPublish: false in localStorage so user can retry with button
        const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            parsed.pendingPublish = false;
            localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(parsed));
          } catch {}
        }
      }
    } catch (err: any) {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to post requirement.';
      setError(msg);
      // Safely set pendingPublish: false in localStorage so user can retry with button
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          parsed.pendingPublish = false;
          localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(parsed));
        } catch {}
      }
      if (
        err.response?.status === 401 ||
        msg.toLowerCase().includes('token') ||
        msg.toLowerCase().includes('expired') ||
        msg.toLowerCase().includes('auth')
      ) {
        openAuthModal('CUSTOMER');
      }
    } finally {
      setSubmitting(false);
      setAutoPublishing(false);
      isPublishingRef.current = false;
    }
  };

  // 5. Auto-publish when user logs in or signs up with pending draft
  useEffect(() => {
    if (isAuthenticated && !isProfessional) {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        try {
          const draft: RequirementDraft = JSON.parse(saved);
          if (draft.pendingPublish && !isPublishingRef.current) {
            setAutoPublishing(true);
            executePublish(draft);
          }
        } catch {}
      }
    }
  }, [isAuthenticated, isProfessional]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCategory || !selectedSubcategory || !title.trim() || !description.trim() || !selectedCityId) {
      setError('Please fill all mandatory fields marked with an asterisk (*).');
      return;
    }

    if (!/^\d{6}$/.test(pincode)) {
      setStep(2);
      setError('Enter a valid 6-digit PIN code so professionals can confirm they serve your area.');
      return;
    }

    if (Number(budgetMin) < 500 || (budgetType === 'RANGE' && Number(budgetMax) < Number(budgetMin))) {
      setError(budgetType === 'RANGE' ? 'Your maximum budget must be at least your minimum budget.' : 'Enter a budget of at least ₹500.');
      return;
    }

    if (!bookingConsent) {
      setError('Please tick the required booking consent box so we can share this requirement with relevant professionals. Marketing consent is optional.');
      return;
    }

    if (!isAuthenticated) {
      // Save draft with pendingPublish = true and open auth modal
      const draftKey = 'req_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      const draft: RequirementDraft = {
        categoryId: selectedCategory?.id || '',
        subcategoryId: selectedSubcategory?.id || '',
        title: title.trim(),
        description: description.trim(),
        budgetType,
        budgetMin: Number(budgetMin),
        budgetMax: budgetType === 'RANGE' ? Number(budgetMax) : Number(budgetMin),
        cityId: selectedCityId,
        pincode,
        preferredDate: preferredDate || '',
        preferredTime,
        frequency,
        genderPreference,
        specialInstructions,
        step: 3,
        idempotencyKey: draftKey,
        pendingPublish: true,
        savedAt: Date.now(),
        bookingConsent,
        marketingConsent,
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      openAuthModal('CUSTOMER');
      return;
    }

    await executePublish();
  };

  // Service Professionals apply for jobs; they do not post requirements
  if (isAuthenticated && isProfessional && !isAdmin) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4 bg-neutral-50">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-neutral-200 shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto shadow-sm">
            <Briefcase className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Service Professional Account
            </span>
            <h1 className="text-2xl font-black text-black tracking-tight mt-3">
              Partners Apply for Customer Jobs
            </h1>
            <p className="text-xs text-neutral-500 mt-2 leading-relaxed font-medium">
              You are currently logged in as a verified service professional. Requirements are posted by customers seeking your services.
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2.5">
            <Link
              to="/requirements"
              className="w-full bg-black hover:bg-neutral-800 text-white py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider shadow-md transition cursor-pointer"
            >
              Browse Open Jobs in Delhi NCR
            </Link>
            <Link
              to="/credits"
              className="w-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 py-3 rounded-2xl font-bold text-xs transition cursor-pointer"
            >
              Manage My Credit Wallet
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-11">
      {/* Header */}
      <div className="mb-7 max-w-3xl">
        <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[1.6px] text-[#718044]">
          <span className="h-2 w-2 rounded-full bg-[#8bb647]" /> Free to post · No obligation to hire
        </span>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#24352b] sm:text-4xl">
          Tell us what you need.
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#68716b] sm:text-base">
          Share the details once. Compare prices from local professionals and choose who suits you.
        </p>

        <ol className="mt-6 grid grid-cols-3 gap-2" aria-label="Request progress">
          {[
            { number: '01', label: 'Service' },
            { number: '02', label: 'Details' },
            { number: '03', label: 'Budget' },
          ].map((item, index) => {
            const stepNumber = index + 1;
            const active = step === stepNumber;
            const complete = step > stepNumber;
            return (
              <li key={item.number}>
                <button
                  type="button"
                  onClick={() => stepNumber <= step && setStep(stepNumber)}
                  disabled={stepNumber > step}
                  aria-current={active ? 'step' : undefined}
                  className={`flex min-h-12 w-full items-center gap-2 border-t-2 px-1 pt-2 text-left transition sm:gap-3 ${active ? 'border-[#719453] text-[#344b35]' : complete ? 'border-[#b7c79e] text-[#607653]' : 'border-[#e7e8df] text-[#9a9f98]'} disabled:cursor-not-allowed`}
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${active ? 'bg-[#203c32] text-white' : complete ? 'bg-[#e9efdd] text-[#668044]' : 'bg-[#f1f2e9] text-[#899087]'}`}>{complete ? <CheckCircle2 className="h-4 w-4" /> : item.number}</span>
                  <span className="min-w-0 truncate text-[11px] font-semibold sm:text-xs">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {prefProfessional && (<div role="status" className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">You are requesting a quote from your selected professional. Your requirement will also be visible to other matching professionals.</div>)}
      {autoPublishing && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 shadow-sm animate-in fade-in duration-200">
          <Loader2 className="w-5 h-5 text-emerald-600 animate-spin shrink-0" />
          <div>
            <h4 className="text-xs font-black text-emerald-900">Publishing Your Requirement...</h4>
            <p className="text-[11px] text-emerald-700 mt-0.5">
              Authentication verified. Publishing your job requirement to verified professionals now.
            </p>
          </div>
        </div>
      )}

      {draftRestored && !autoPublishing && (
        <div role="status" className="mb-6 flex flex-col items-start justify-between gap-3 rounded-md border border-[#dce8ce] bg-[#f5f8ef] p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-blue-900 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Welcome back — we saved your half-filled request.</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="text-[11px] text-neutral-500 hover:text-red-600 font-bold px-2 py-1 transition cursor-pointer"
            >
              Start fresh
            </button>
            <button
              type="button"
              onClick={() => setDraftRestored(false)}
              className="text-[11px] text-blue-700 hover:text-blue-900 font-bold px-2.5 py-1 bg-white rounded-lg border border-blue-200 shadow-2xs transition cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="mb-6 flex flex-col items-start justify-between gap-3 rounded-md border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-red-800 text-xs font-bold">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  if (!bookingConsent) {
                    setStep(3);
                    setError('Please tick the required booking consent box so we can share this requirement with relevant professionals. Marketing consent is optional.');
                    return;
                  }
                  const draftKey = 'req_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
                  const draft: RequirementDraft = {
                    categoryId: selectedCategory?.id || '',
                    subcategoryId: selectedSubcategory?.id || '',
                    title: title.trim(),
                    description: description.trim(),
                    budgetType,
                    budgetMin: Number(budgetMin),
                    budgetMax: budgetType === 'RANGE' ? Number(budgetMax) : Number(budgetMin),
                    cityId: selectedCityId,
                    pincode,
                    preferredDate: preferredDate || '',
                    preferredTime,
                    frequency,
                    genderPreference,
                    specialInstructions,
                    step: 3,
                    idempotencyKey: draftKey,
                    pendingPublish: true,
                    savedAt: Date.now(),
                    bookingConsent,
                    marketingConsent,
                  };
                  localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
                  openAuthModal('CUSTOMER');
                }}
                className="shrink-0 px-4 py-2 bg-black hover:bg-neutral-800 text-white rounded-xl text-xs font-black shadow transition cursor-pointer"
              >
                Sign In & Publish
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => executePublish()}
                className="shrink-0 px-4 py-2 bg-black hover:bg-neutral-800 text-white rounded-xl text-xs font-black shadow transition cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Retrying...' : 'Retry Publish'}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_270px]">
      <form onSubmit={handleSubmit} className="min-w-0 rounded-[9px] border border-[#e7e8df] bg-[#fffefa] p-5 shadow-[0_10px_32px_-26px_rgba(48,67,45,0.3)] sm:p-7">
        
        {/* STEP 1: CATEGORY SELECTION */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#718044]">Step 1 of 3</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#29382e]">What kind of help are you looking for?</h2>
              <p className="mt-1 text-sm text-[#778078]">Tap a service, then tap the exact help you need.</p>
            </div>

            {/* 8 Photo / Icon Category Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {categories.map((cat) => {
                const isSelected = selectedCategory?.id === cat.id;
                const photo = categoryThumbnails[cat.slug] || '/videos/hero-poster-polo-natural.webp';

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySelect(cat)}
                    aria-pressed={isSelected}
                    className={`min-h-[158px] rounded-lg overflow-hidden border text-left flex flex-col justify-between transition-all group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#719453] focus-visible:ring-offset-2 ${
                      isSelected
                        ? 'border-[#78935f] bg-[#f5f8ef] shadow-sm ring-2 ring-[#78935f]/15'
                        : 'border-[#e7e8df] hover:border-[#c5d5a8] bg-white'
                    }`}
                  >
                    {/* Thumbnail Image */}
                    <div className="relative h-24 w-full overflow-hidden bg-[#f1f2e9]">
                      <img
                        src={photo}
                        alt={`${cat.name} professional at home in Delhi NCR`}
                        loading="lazy"
                        decoding="async"
                        width={900}
                        height={675}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => { if (!e.currentTarget.src.endsWith('/videos/hero-poster-polo-natural.webp')) e.currentTarget.src = '/videos/hero-poster-polo-natural.webp'; }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
                      
                      <div className="absolute bottom-2 left-2.5 right-2 flex items-center justify-between text-white">
                        <div className="w-7 h-7 rounded-lg bg-white/90 backdrop-blur-sm flex items-center justify-center">
                          <CategoryIcon icon={cat.icon} className="w-4 h-4 text-black" />
                        </div>
                        {isSelected && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#c9f27d] text-[#1c3227]">
                            <CheckCircle2 className="h-4 w-4" />
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Text Details */}
                    <div className="p-3">
                      <div className="font-semibold text-[#303b32] text-xs group-hover:text-[#355e3e] leading-tight">
                        {cat.name}
                      </div>
                      <div className="text-[10px] text-neutral-400 mt-1 font-semibold">
                        {cat.subcategories?.length || 6} options
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Subcategories */}
            {selectedCategory && selectedCategory.subcategories && (
              <div className="mt-8 pt-6 border-t border-neutral-100">
                <h3 className="text-sm font-semibold text-[#344137] mb-3">
                  Choose a specific service <span className="text-[#8b9289]">(required)</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {selectedCategory.subcategories.map((sub) => {
                    const isSubSelected = selectedSubcategory?.id === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSelectedSubcategory(sub)}
                        aria-pressed={isSubSelected}
                        className={`min-h-12 p-3 rounded-md border text-left text-xs font-semibold transition flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#719453] focus-visible:ring-offset-1 ${
                          isSubSelected
                            ? 'border-[#78935f] bg-[#edf2e8] text-[#344b35] shadow-sm'
                            : 'border-[#e7e8df] text-[#505c52] hover:bg-[#f7f8f3]'
                        }`}
                      >
                        <span>{sub.name}</span>
                        {isSubSelected && (
                          <CheckCircle2 className="w-4 h-4 text-white" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4">
              <button
                type="button"
                disabled={!selectedCategory || !selectedSubcategory}
                onClick={() => { setError(null); setStep(2); }}
                className="inline-flex min-h-12 items-center gap-2 rounded-md bg-[#203c32] px-6 text-sm font-semibold text-white transition hover:bg-[#2d5144] disabled:cursor-not-allowed disabled:bg-neutral-300"
              >
                <span>{selectedCategory && selectedSubcategory ? 'Continue to details' : 'Choose service to continue'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: SCOPE & LOCATION */}
        {step === 2 && (
        <div className="space-y-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#718044]">Step 2 of 3</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#29382e]">Describe the service and where you need it</h2>
              <p className="mt-1 text-sm text-[#778078]">2–3 lines is enough: who it is for, timing, and any special needs.</p>
            </div>

            <div>
              <label htmlFor="requirement-title" className="mb-1.5 block text-sm font-semibold text-[#374239]">
                Give your request a short title <span className="text-[#788078]">*</span>
              </label>
              <input
                id="requirement-title"
                type="text"
                minLength={8}
                maxLength={120}
                autoComplete="off"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="For example: Home physiotherapist for post-surgery recovery"
                className="w-full min-w-0 max-w-full box-border min-h-12 rounded-md border border-[#dfe2d9] bg-white px-3 text-base font-medium text-[#2e3930] placeholder:text-[#8b928c] outline-none transition focus:border-[#78935f] focus:ring-2 focus:ring-[#7a945f]/20"
                required
              />
            </div>

            <div>
              <label htmlFor="requirement-description" className="mb-1.5 block text-sm font-semibold text-[#374239]">
                What should the professional know? <span className="text-[#788078]">*</span>
              </label>
              <textarea
                id="requirement-description"
                value={description}
                minLength={20}
                maxLength={3000}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Describe the work, any important requirements, and what a good result would look like..."
                className="w-full rounded-md border border-[#dfe2d9] bg-white px-3 py-3 text-base font-medium text-[#2e3930] placeholder:text-[#8b928c] outline-none transition focus:border-[#78935f] focus:ring-2 focus:ring-[#7a945f]/20"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="requirement-city" className="mb-1.5 block text-sm font-semibold text-[#374239]">
                  City <span className="text-[#788078]">*</span>
                </label>
                <select
                  id="requirement-city"
                  value={selectedCityId}
                  onChange={(e) => setSelectedCityId(e.target.value)}
                  className="w-full min-w-0 max-w-full box-border min-h-12 rounded-md border border-[#dfe2d9] bg-white px-3 text-base font-medium text-[#2e3930] outline-none transition focus:border-[#78935f] focus:ring-2 focus:ring-[#7a945f]/20"
                  required
                >
                  <option value="">Choose your city</option>
                  {cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="requirement-pincode" className="mb-1.5 block text-sm font-semibold text-[#374239]">
                  PIN code <span className="text-[#788078]">*</span>
                </label>
                <input
                  id="requirement-pincode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 201301"
                  className="w-full min-w-0 max-w-full box-border min-h-12 rounded-md border border-[#dfe2d9] bg-white px-3 text-base font-medium text-[#2e3930] outline-none transition focus:border-[#78935f] focus:ring-2 focus:ring-[#7a945f]/20"
                  required
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold text-[#374239]">Professional preference <span className="font-normal text-[#788078]">(optional)</span></p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'NO_PREFERENCE', label: 'No preference' },
                  { key: 'FEMALE', label: 'Female' },
                  { key: 'MALE', label: 'Male' },
                ].map((item) => (
                  <button key={item.key} type="button" aria-pressed={genderPreference === item.key} onClick={() => setGenderPreference(item.key)} className={`min-h-12 rounded-md border px-2 text-sm font-semibold transition ${genderPreference === item.key ? 'border-[#78935f] bg-[#edf2e8] text-[#344b35]' : 'border-[#e7e8df] text-[#505c52] hover:bg-[#f7f8f3]'}`}>{item.label}</button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="requirement-area" className="mb-1.5 block text-sm font-semibold text-[#374239]">Area / locality <span className="font-normal text-[#788078]">(optional)</span></label>
              <input id="requirement-area" type="text" maxLength={200} value={specialInstructions} onChange={(e) => setSpecialInstructions(e.target.value)} placeholder="e.g. Sector 62, near metro station" className="min-h-12 w-full rounded-md border border-[#dfe2d9] bg-white px-3 text-base font-medium text-[#2e3930] outline-none transition focus:border-[#78935f] focus:ring-2 focus:ring-[#7a945f]/20" />
            </div>

            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-bold text-neutral-600 hover:text-black py-2.5 px-4"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (title.trim().length < 8 || description.trim().length < 20) {
                    setError('Add a title with at least 8 characters and a description with at least 20 characters.');
                    return;
                  }
                  if (!selectedCityId) {
                    setError('Choose your city so nearby professionals can respond.');
                    return;
                  }
                  if (!/^\d{6}$/.test(pincode)) {
                    setError('Enter a valid 6-digit PIN code so professionals can confirm they serve your area.');
                    return;
                  }
                  setError(null);
                  setStep(3);
                }}
                className="inline-flex min-h-12 items-center gap-2 rounded-md bg-[#203c32] px-6 text-sm font-semibold text-white transition hover:bg-[#2d5144]"
              >
                <span>Continue to budget</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: BUDGET & SCHEDULE */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#718044]">Step 3 of 3</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#29382e]">Set your budget and timing</h2>
              <p className="mt-1 text-sm text-[#778078]">Write the amount for the full service you selected above. Professionals will send their own prices.</p>
            </div>

            {/* Budget Type Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-neutral-100 rounded-xl max-w-sm">
              <button
                type="button"
                onClick={() => setBudgetType('FIXED')}
                aria-pressed={budgetType === 'FIXED'}
                className={`min-h-11 rounded-md text-sm font-semibold transition ${
                  budgetType === 'FIXED' ? 'bg-[#203c32] text-white shadow-sm' : 'text-neutral-600 hover:text-black'
                }`}
              >
                One amount
              </button>
              <button
                type="button"
                onClick={() => setBudgetType('RANGE')}
                aria-pressed={budgetType === 'RANGE'}
                className={`min-h-11 rounded-md text-sm font-semibold transition ${
                  budgetType === 'RANGE' ? 'bg-[#203c32] text-white shadow-sm' : 'text-neutral-600 hover:text-black'
                }`}
              >
                A range
              </button>
            </div>

            {/* Budget Inputs */}
            {budgetType === 'FIXED' ? (
              <div>
                <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                  Your budget (₹) *
                </label>
                <div className="relative flex items-center max-w-sm">
                  <span className="absolute left-4 text-neutral-500 font-bold">₹</span>
                  <input
                    type="number"
                    min={500}
                    step={100}
                    value={budgetMin}
                    onChange={(e) => setBudgetMin(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full min-h-12 rounded-md border border-[#dfe2d9] bg-white pl-8 pr-4 text-base font-semibold text-[#2e3930] outline-none transition focus:border-[#78935f] focus:ring-2 focus:ring-[#7a945f]/20"
                    required
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md">
                <div>
                  <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                    Lowest budget (₹) *
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-4 text-neutral-500 font-bold">₹</span>
                    <input
                      type="number"
                      min={500}
                      step={100}
                      value={budgetMin}
                      onChange={(e) => setBudgetMin(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full min-h-12 rounded-md border border-[#dfe2d9] bg-white pl-8 pr-4 text-base font-semibold text-[#2e3930] outline-none transition focus:border-[#78935f] focus:ring-2 focus:ring-[#7a945f]/20"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                    Highest budget (₹) *
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-4 text-neutral-500 font-bold">₹</span>
                    <input
                      type="number"
                      min={Number(budgetMin || 500)}
                      step={100}
                      value={budgetMax}
                      onChange={(e) => setBudgetMax(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full min-h-12 rounded-md border border-[#dfe2d9] bg-white pl-8 pr-4 text-base font-semibold text-[#2e3930] outline-none transition focus:border-[#78935f] focus:ring-2 focus:ring-[#7a945f]/20"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Preferred Date & Timing */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 min-w-0">
              <div className="min-w-0">
                <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                  When do you want to start? (optional)
                </label>
                <input
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full min-w-0 max-w-full box-border min-h-12 rounded-md border border-[#dfe2d9] bg-white px-3 text-base font-medium text-[#2e3930] outline-none transition focus:border-[#78935f] focus:ring-2 focus:ring-[#7a945f]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                  Preferred time
                </label>
                <select
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full min-w-0 max-w-full box-border min-h-12 rounded-md border border-[#dfe2d9] bg-white px-3 text-base font-medium text-[#2e3930] outline-none transition focus:border-[#78935f] focus:ring-2 focus:ring-[#7a945f]/20"
                >
                  <option value="Morning (8 AM - 12 PM)">Morning (8 AM - 12 PM)</option>
                  <option value="Afternoon (12 PM - 4 PM)">Afternoon (12 PM - 4 PM)</option>
                  <option value="Evening (4 PM - 8 PM)">Evening (4 PM - 8 PM)</option>
                  <option value="Full Day (24x7 / Live-in)">Full Day (24x7 / Live-in)</option>
                </select>
              </div>
            </div>

            {/* Service Frequency */}
            <div>
              <label className="block text-xs font-bold text-black uppercase tracking-wider mb-1.5">
                How often do you need this?
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'ONE_TIME', label: 'Just once' },
                  { key: 'WEEKLY', label: 'Every week' },
                  { key: 'MONTHLY', label: 'Every month' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setFrequency(item.key)}
                    aria-pressed={frequency === item.key}
                    className={`min-h-12 rounded-md border px-2 text-xs font-semibold transition ${
                      frequency === item.key
                        ? 'border-[#78935f] bg-[#edf2e8] text-[#344b35] shadow-sm'
                        : 'border-[#e7e8df] text-neutral-700 hover:bg-[#f7f7f1]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <section className="rounded-md border border-[#e7e8df] bg-[#f7f7f1] p-4 lg:hidden" aria-label="Review your request">
              <h3 className="text-sm font-semibold text-[#344137]">Check before posting</h3>
              <p className="mt-1 text-sm leading-6 text-[#626e64]">{selectedSubcategory?.name || selectedCategory?.name || 'Service'} · {cities.find((city) => city.id === selectedCityId)?.name || 'City'} {pincode} · {budgetType === 'RANGE' ? `₹${Number(budgetMin || 0).toLocaleString('en-IN')}–₹${Number(budgetMax || 0).toLocaleString('en-IN')}` : `₹${Number(budgetMin || 0).toLocaleString('en-IN')}`}</p>
              <p className="mt-1 text-sm text-[#626e64]">{title}</p>
            </section>

            <ConsentChoices
              idPrefix="booking"
              serviceChecked={bookingConsent}
              onServiceChange={setBookingConsent}
              marketingChecked={marketingConsent}
              onMarketingChange={setMarketingConsent}
              serviceLabel={<>I consent to Vaziro sharing this request — service, locality, schedule, budget and instructions — with relevant professionals so they can send prices, and using it to manage the booking and any problem. My contact details are shared only as needed for a confirmed job or where I choose to share them. I can withdraw consent as explained in the</>}
            />

            {/* Submit Bar */}
            <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 -mx-5 flex justify-between gap-3 border-t border-[#e8e9e2] bg-[#fffefa]/95 px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur sm:-mx-7 sm:px-7 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:pb-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-12 rounded-md px-4 text-sm font-semibold text-[#59645b] hover:bg-[#f1f2e9] hover:text-[#203c32]"
              >
                ← Back
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-[#203c32] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2d5144] disabled:cursor-wait disabled:opacity-60 sm:flex-none sm:px-7"
              >
                {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Publishing...</> : <>{isAuthenticated ? 'Post my request' : 'Sign in to post — free'} <ArrowRight className="w-4 h-4" /></>}
              </button>
            </div>
          </div>
        )}

      </form>
      <aside className="space-y-4 lg:sticky lg:top-28">
        <section className="rounded-[9px] border border-[#e7e8df] bg-[#fffefa] p-5">
          <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#718044]">Your request so far</p>
          <h2 className="mt-2 text-base font-semibold text-[#344137]">{selectedCategory?.name || 'Choose a service'}</h2>
          {selectedSubcategory?.name && <p className="mt-1 text-sm text-[#778078]">{selectedSubcategory.name}</p>}
          <div className="my-4 border-t border-[#e8e9e2]" />
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-[#858c84]">Request</dt>
              <dd className="mt-0.5 break-words font-medium text-[#354137]">{title.trim() || 'Add a short title'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#858c84]">Service area</dt>
              <dd className="mt-0.5 font-medium text-[#354137]">{cities.find((city) => city.id === selectedCityId)?.name || 'Choose a city'}{pincode ? ` · ${pincode}` : ''}</dd>
            </div>
            {step === 3 && <div>
              <dt className="text-xs text-[#858c84]">Budget</dt>
              <dd className="mt-0.5 font-semibold text-[#354137]">{budgetType === 'RANGE' ? `₹${Number(budgetMin || 0).toLocaleString('en-IN')}–₹${Number(budgetMax || 0).toLocaleString('en-IN')}` : `₹${Number(budgetMin || 0).toLocaleString('en-IN')}`}</dd>
            </div>}
            {preferredDate && <div>
              <dt className="text-xs text-[#858c84]">Preferred start</dt>
              <dd className="mt-0.5 font-medium text-[#354137]">{new Date(`${preferredDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</dd>
            </div>}
          </dl>
        </section>
        <section className="rounded-[9px] border border-[#e4e8dc] bg-[#f1f4e9] p-5">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#668044]" />
            <div>
              <h3 className="text-sm font-semibold text-[#3d4e3c]">You stay in control</h3>
              <p className="mt-1 text-xs leading-5 text-[#6e786f]">Posting is free. Compare prices and hire only if you want to. Your draft is saved in this browser as you go.</p>
            </div>
          </div>
        </section>
      </aside>
      </div>
    </div>
  );
};
