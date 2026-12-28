import React, { Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { SiteBanner } from './components/SiteContentBlocks';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
const DashboardPage = React.lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const PostRequirementPage = React.lazy(() => import('./pages/PostRequirementPage').then((m) => ({ default: m.PostRequirementPage })));
const BrowseRequirementsPage = React.lazy(() => import('./pages/BrowseRequirementsPage').then((m) => ({ default: m.BrowseRequirementsPage })));
const RequirementDetailPage = React.lazy(() => import('./pages/RequirementDetailPage').then((m) => ({ default: m.RequirementDetailPage })));
const JobTrackerPage = React.lazy(() => import('./pages/JobTrackerPage').then((m) => ({ default: m.JobTrackerPage })));
const CreditsWalletPage = React.lazy(() => import('./pages/CreditsWalletPage').then((m) => ({ default: m.CreditsWalletPage })));
const ChatPage = React.lazy(() => import('./pages/ChatPage').then((m) => ({ default: m.ChatPage })));
const AdminDashboardPage = React.lazy(() => import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const AboutUsPage = React.lazy(() => import('./pages/AboutUsPage').then((m) => ({ default: m.AboutUsPage })));
const TermsPage = React.lazy(() => import('./pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const PrivacyPolicyPage = React.lazy(() => import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })));
const RefundPolicyPage = React.lazy(() => import('./pages/RefundPolicyPage').then((m) => ({ default: m.RefundPolicyPage })));
const DisclaimerPage = React.lazy(() => import('./pages/DisclaimerPage').then((m) => ({ default: m.DisclaimerPage })));
const CookiePolicyPage = React.lazy(() => import('./pages/PolicyExtraPages').then((m) => ({ default: m.CookiePolicyPage })));
const GrievancePolicyPage = React.lazy(() => import('./pages/PolicyExtraPages').then((m) => ({ default: m.GrievancePolicyPage })));
const ConsentPolicyPage = React.lazy(() => import('./pages/PolicyExtraPages').then((m) => ({ default: m.ConsentPolicyPage })));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const PaymentSuccessPage = React.lazy(() => import('./pages/PaymentSuccessPage').then((m) => ({ default: m.PaymentSuccessPage })));
const PaymentFailedPage = React.lazy(() => import('./pages/PaymentFailedPage').then((m) => ({ default: m.PaymentFailedPage })));
const LoginPage = React.lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const SignupPage = React.lazy(() => import('./pages/SignupPage').then((m) => ({ default: m.SignupPage })));
const GoogleCallbackPage = React.lazy(() => import('./pages/GoogleCallbackPage').then((m) => ({ default: m.GoogleCallbackPage })));
const DigiLockerCallbackPage = React.lazy(() => import('./pages/DigiLockerCallbackPage').then((m) => ({ default: m.DigiLockerCallbackPage })));
const PublicProfessionalProfilePage = React.lazy(() => import('./pages/PublicProfessionalProfilePage').then((m) => ({ default: m.PublicProfessionalProfilePage })));
const BrowseProfessionalsPage = React.lazy(() => import('./pages/BrowseProfessionalsPage').then((m) => ({ default: m.BrowseProfessionalsPage })));
import { ScrollToTop } from './components/ScrollToTop';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PwaInstallCard } from './components/PwaInstallCard';
const PhoneOtpModal = React.lazy(() => import('./components/PhoneOtpModal').then((m) => ({ default: m.PhoneOtpModal })));
const IshaChatWidget = React.lazy(() => import('./components/IshaChatWidget').then((m) => ({ default: m.IshaChatWidget })));
const WorkflowPreviewPage = React.lazy(() => import('./pages/WorkflowPreviewPage').then((m) => ({ default: m.WorkflowPreviewPage })));
const ServiceLandingPage = React.lazy(() => import('./pages/ServiceLandingPage').then((m) => ({ default: m.ServiceLandingPage })));
const BlogIndexPage = React.lazy(() => import('./pages/BlogPages').then((m) => ({ default: m.BlogIndexPage })));
const BlogPostPage = React.lazy(() => import('./pages/BlogPages').then((m) => ({ default: m.BlogPostPage })));
import { ErrorBoundary } from './components/ErrorBoundary';
import { NotFoundPage } from './pages/NotFoundPage';
import { initNativeApp } from './utils/nativeApp';

const AppShell: React.FC = () => {
  const { pathname: rawPathname } = useLocation();
  const pathname = rawPathname.length > 1 ? rawPathname.replace(/\/+$/, '') : rawPathname;
  const navigate = useNavigate();

  useEffect(() => {
    initNativeApp(navigate);
  }, [navigate]);

  // Route title fallback so SPA navigation never leaves a stale title.
  // Pages that set their own title (SEOHead / professional profile) win.
  useEffect(() => {
    if (document.documentElement.dataset.pageTitlePath === pathname) return;
    const titles: Record<string, string> = {
      '/': 'Vaziro™ — Verified Home Care, Nurses, Physio, Tutors & Cooks in Delhi NCR',
      '/professionals': 'Verified Professionals in Delhi NCR | Vaziro',
      '/requirements': 'Customer Requirements | Vaziro',
      '/post-requirement': 'Post a Request — Free | Vaziro',
      '/login': 'Login | Vaziro',
      '/signup': 'Sign Up | Vaziro',
      '/dashboard': 'Dashboard | Vaziro',
      '/profile': 'My Profile | Vaziro',
      '/about': 'About Us | Vaziro',
      '/terms': 'Terms & Conditions | Vaziro',
      '/privacy': 'Privacy Policy | Vaziro',
      '/refund-policy': 'Refund Policy | Vaziro',
      '/disclaimer': 'Disclaimer | Vaziro',
      '/cookie-policy': 'Cookie Policy | Vaziro',
      '/grievance': 'Grievance Policy | Vaziro',
      '/consent': 'Consent Policy | Vaziro',
      '/credits': 'Credits Wallet | Vaziro',
      '/chat': 'Chat | Vaziro',
      '/admin': 'Admin | Vaziro',
      '/workflow-preview': 'How Vaziro Works | Vaziro',
      '/blog': 'Home Care Blog | Vaziro',
    };
    // Reset canonical/robots so SPA navigation never inherits the previous
    // page's values (e.g. home canonical or 404 noindex on a legal page).
    // SEOHead pages return early above and manage their own tags.
    const isPrivate = /^\/(admin|dashboard|chat|credits|profile|login|signup|jobs|payment|verify)(\/|$)/.test(pathname);
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (isPrivate) {
      canonicalLink?.remove();
    } else {
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute('href', `https://vaziro.in${pathname === '/' ? '/' : pathname}`);
    }
    let robotsMeta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', isPrivate ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    if (titles[pathname]) document.title = titles[pathname];
    else if (pathname.startsWith('/professionals/') || pathname.startsWith('/professional/')) document.title = 'Professional Profile | Vaziro';
    else if (pathname.startsWith('/requirements/')) document.title = 'Requirement Details | Vaziro';
    else if (pathname.startsWith('/jobs/')) document.title = 'Job Tracker | Vaziro';
    else document.title = 'Page Not Found | Vaziro';
  }, [pathname]);

  const hasMobileNavigation = !pathname.startsWith('/admin') && !['/login', '/signup'].includes(pathname) && !pathname.startsWith('/verify/callback');

  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col overflow-x-clip text-[#1e2824] selection:bg-[#c9f27d] selection:text-[#183e33]">
          <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold">Skip to main content</a>
          <SiteBanner />
          <Navbar />
          <main id="main-content" tabIndex={-1} className={`min-w-0 flex-1 bg-[#fcfbf8] ${hasMobileNavigation ? 'pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0' : 'pb-0'}`}>
            <ErrorBoundary>
              <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center text-sm font-semibold text-neutral-500">Loading…</div>}>
              <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/workflow-preview" element={<WorkflowPreviewPage />} />
              <Route path="/post-requirement" element={<PostRequirementPage />} />
              <Route path="/requirements" element={<BrowseRequirementsPage />} />
              <Route path="/requirements/:id" element={<RequirementDetailPage />} />
              <Route path="/jobs/:id" element={<JobTrackerPage />} />
              <Route path="/credits" element={<CreditsWalletPage />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/professionals" element={<BrowseProfessionalsPage />} />
              <Route path="/services/:servicePath" element={<ServiceLandingPage />} />
              <Route path="/blog" element={<BlogIndexPage />} />
              <Route path="/blog/:slug" element={<BlogPostPage />} />
              <Route path="/talent" element={<Navigate to="/professionals" replace />} />
              <Route path="/services" element={<Navigate to="/professionals" replace />} />
              <Route path="/contact" element={<Navigate to="/about" replace />} />
              <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
              <Route path="/join-pro" element={<Navigate to="/signup?role=professional" replace />} />
              <Route path="/professionals/:idOrSlug" element={<PublicProfessionalProfilePage />} />
              <Route path="/professional/:idOrSlug" element={<PublicProfessionalProfilePage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/payment/success" element={<PaymentSuccessPage />} />
              <Route path="/payment/failed" element={<PaymentFailedPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
              <Route path="/verify/callback" element={<DigiLockerCallbackPage />} />
              
              {/* Corporate and Legal Policy Pages */}
              <Route path="/about" element={<AboutUsPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/refund-policy" element={<RefundPolicyPage />} />
              <Route path="/disclaimer" element={<DisclaimerPage />} />
              <Route path="/cookie-policy" element={<CookiePolicyPage />} />
              <Route path="/grievance" element={<GrievancePolicyPage />} />
              <Route path="/consent" element={<ConsentPolicyPage />} />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
              </Suspense>
          </ErrorBoundary>
          </main>
      <Footer />
      <Suspense fallback={null}><PhoneOtpModal /></Suspense>
      <MobileBottomNav />
      <PwaInstallCard />
      {!pathname.startsWith('/admin') && <Suspense fallback={null}><IshaChatWidget /></Suspense>}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <AppShell />
      </Router>
    </AuthProvider>
  );
};

export default App;
