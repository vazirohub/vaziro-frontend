import React, { Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { PhoneOtpModal } from './components/PhoneOtpModal';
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
const ProfilePage = React.lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const PaymentSuccessPage = React.lazy(() => import('./pages/PaymentSuccessPage').then((m) => ({ default: m.PaymentSuccessPage })));
const PaymentFailedPage = React.lazy(() => import('./pages/PaymentFailedPage').then((m) => ({ default: m.PaymentFailedPage })));
const LoginPage = React.lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const SignupPage = React.lazy(() => import('./pages/SignupPage').then((m) => ({ default: m.SignupPage })));
const DigiLockerCallbackPage = React.lazy(() => import('./pages/DigiLockerCallbackPage').then((m) => ({ default: m.DigiLockerCallbackPage })));
const PublicProfessionalProfilePage = React.lazy(() => import('./pages/PublicProfessionalProfilePage').then((m) => ({ default: m.PublicProfessionalProfilePage })));
const BrowseProfessionalsPage = React.lazy(() => import('./pages/BrowseProfessionalsPage').then((m) => ({ default: m.BrowseProfessionalsPage })));
import { ScrollToTop } from './components/ScrollToTop';
import { MobileBottomNav } from './components/MobileBottomNav';
import { IshaChatWidget } from './components/IshaChatWidget';
const WorkflowPreviewPage = React.lazy(() => import('./pages/WorkflowPreviewPage').then((m) => ({ default: m.WorkflowPreviewPage })));
import { ErrorBoundary } from './components/ErrorBoundary';
import { NotFoundPage } from './pages/NotFoundPage';
import { initNativeApp } from './utils/nativeApp';

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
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
      '/post-requirement': 'Post a Requirement | Vaziro',
      '/login': 'Login | Vaziro',
      '/signup': 'Sign Up | Vaziro',
      '/dashboard': 'Dashboard | Vaziro',
      '/profile': 'My Profile | Vaziro',
      '/about': 'About Us | Vaziro',
      '/terms': 'Terms & Conditions | Vaziro',
      '/privacy': 'Privacy Policy | Vaziro',
      '/refund-policy': 'Refund Policy | Vaziro',
      '/disclaimer': 'Disclaimer | Vaziro',
      '/credits': 'Credits Wallet | Vaziro',
      '/chat': 'Chat | Vaziro',
      '/admin': 'Admin | Vaziro',
      '/workflow-preview': 'How Vaziro Works | Vaziro',
    };
    if (titles[pathname]) document.title = titles[pathname];
    else if (pathname.startsWith('/professionals/') || pathname.startsWith('/professional/')) document.title = 'Professional Profile | Vaziro';
    else if (pathname.startsWith('/requirements/')) document.title = 'Requirement Details | Vaziro';
    else if (pathname.startsWith('/jobs/')) document.title = 'Job Tracker | Vaziro';
    else document.title = 'Page Not Found | Vaziro';
  }, [pathname]);

  const hasMobileNavigation = !pathname.startsWith('/admin') && !['/login', '/signup'].includes(pathname) && !pathname.startsWith('/verify/callback');

  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col overflow-x-clip text-[#1e2824] selection:bg-[#c9f27d] selection:text-[#183e33]">
          <Navbar />
          <main className={`min-w-0 flex-1 bg-[#fcfbf8] ${hasMobileNavigation ? 'pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0' : 'pb-0'}`}>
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
              <Route path="/talent" element={<Navigate to="/professionals" replace />} />
              <Route path="/professionals/:idOrSlug" element={<PublicProfessionalProfilePage />} />
              <Route path="/professional/:idOrSlug" element={<PublicProfessionalProfilePage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/payment/success" element={<PaymentSuccessPage />} />
              <Route path="/payment/failed" element={<PaymentFailedPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/verify/callback" element={<DigiLockerCallbackPage />} />
              
              {/* Corporate and Legal Policy Pages */}
              <Route path="/about" element={<AboutUsPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/refund-policy" element={<RefundPolicyPage />} />
              <Route path="/disclaimer" element={<DisclaimerPage />} />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
              </Suspense>
          </ErrorBoundary>
          </main>
      <Footer />
      <PhoneOtpModal />
      <MobileBottomNav />
      <IshaChatWidget />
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
