import React from 'react';

const API_BASE =
  (import.meta as any).env?.VITE_API_URL ||
  (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:5000/api/v1'
    : 'https://api.vaziro.in/api/v1');

/** Starts the server-side Google OAuth flow. Role is chosen before redirect
 *  so a new account is created as the right type (customer/professional). */
export const GoogleSignInButton: React.FC<{
  role?: 'CUSTOMER' | 'PROFESSIONAL' | 'LOGIN';
  label?: string;
  disabled?: boolean;
  marketingConsent?: boolean;
}> = ({ role = 'LOGIN', label = 'Continue with Google', disabled = false, marketingConsent = false }) => (
  <a
    href={disabled ? undefined : `${API_BASE}/auth/google?role=${role}`}
    aria-disabled={disabled}
    onClick={(e) => {
      if (disabled) {
        e.preventDefault();
        return;
      }
      if (role !== 'LOGIN') {
        // Consent choices made on the signup screen, recorded after the
        // Google account is created (see GoogleCallbackPage).
        localStorage.setItem(
          'vaziro_pending_consent',
          JSON.stringify({ service: true, marketing: marketingConsent, source: 'google-signup' })
        );
      }
    }}
    className={`flex min-h-12 w-full items-center justify-center gap-3 rounded-md border border-[#dfe2d9] bg-white px-4 py-3 text-sm font-semibold text-[#2e3930] shadow-sm transition hover:border-[#c5d5a8] hover:bg-[#f7f8f2] ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
  >
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
    </svg>
    <span>{label}</span>
  </a>
);

export const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  not_configured: 'Google sign-in is being set up. Please use email/mobile sign-in for now.',
  cancelled: 'Google sign-in was cancelled.',
  invalid: 'Google sign-in could not be completed. Please try again.',
  invalid_state: 'Google sign-in expired. Please try again.',
  email_unverified: 'Your Google email is not verified. Please verify it with Google first.',
  no_account: 'No Vaziro account found for this Google email. Please sign up first and choose Customer or Professional.',
  customer_account: 'This email already has a customer account. Please sign in as a customer, or sign up as a professional with a different email.',
  professional_account: 'This email already has a professional account. Please sign in as a professional, or sign up as a customer with a different email.',
  account_conflict: 'This email is linked to a different Google account. Please sign in with email/mobile.',
  account_unavailable: 'This account is not available. Please contact support@vaziro.in.',
  role_unavailable: 'Sign-up is temporarily unavailable. Please try again shortly.',
  failed: 'Google sign-in failed. Please try again.',
};
