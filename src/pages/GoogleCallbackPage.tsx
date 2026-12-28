import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CONSENT_VERSION } from '../components/ConsentChoices';

/** Lands here after Google sign-in; exchanges the one-time code for a session. */
export const GoogleCallbackPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { updateUser } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const code = params.get('code') || '';
    // Keep the one-time code out of history/back-button replays.
    window.history.replaceState({}, '', '/auth/google/callback');
    if (!code) {
      setError('Google sign-in link is incomplete. Please try again.');
      return;
    }
    api
      .googleExchange(code)
      .then((res) => {
        const data = res.data?.data;
        if (!data?.accessToken || !data?.user) throw new Error('Google sign-in failed. Please try again.');
        localStorage.setItem('vaziro_token', data.accessToken);
        localStorage.setItem('vaziro_user', JSON.stringify(data.user));
        updateUser(data.user);
        // Record the consent choices ticked on the signup screen.
        try {
          const pending = JSON.parse(localStorage.getItem('vaziro_pending_consent') || 'null');
          if (pending?.service) {
            void api.recordConsent({ purpose: 'service', granted: true, version: CONSENT_VERSION, source: pending.source || 'google-signup' });
            void api.recordConsent({ purpose: 'marketing', granted: Boolean(pending.marketing), version: CONSENT_VERSION, source: pending.source || 'google-signup' });
          }
          localStorage.removeItem('vaziro_pending_consent');
        } catch {}
        const roles: string[] = data.user.roles || [];
        if (roles.some((r) => ['ADMIN', 'SUPER_ADMIN'].includes(r))) navigate('/admin', { replace: true });
        else if (roles.includes('PROFESSIONAL')) navigate('/profile', { replace: true });
        else {
          let pendingPublish = false;
          try { pendingPublish = Boolean(JSON.parse(localStorage.getItem('vaziro_pending_requirement_draft') || 'null')?.pendingPublish); } catch {}
          if (pendingPublish) navigate('/post-requirement', { replace: true });
          else if (!data.user.phone) navigate('/profile?addMobile=1', { replace: true });
          else navigate('/dashboard', { replace: true });
        }
      })
      .catch((err: any) => {
        setError(err.response?.data?.error?.message || 'Google sign-in failed. Please try again.');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-[70vh] bg-[#fcfbf8] px-4 py-12 flex items-center justify-center">
      <div className="w-full max-w-md rounded-[10px] border border-[#e7e8df] bg-[#fffefa] p-8 text-center shadow-sm">
        <img src="/logo-dark-v3.png" alt="Vaziro" className="h-11 mx-auto mb-4 object-contain bg-transparent" />
        {error ? (
          <>
            <h2 className="text-xl font-semibold text-[#29382e]">Google sign-in</h2>
            <p role="alert" className="mt-3 text-sm leading-6 text-red-700">{error}</p>
            <Link to="/login" className="mt-5 inline-flex min-h-11 items-center rounded-md bg-[#203c32] px-5 text-sm font-semibold text-white">
              Go to sign in
            </Link>
          </>
        ) : (
          <>
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#506e40]" />
            <p className="mt-4 text-sm font-medium text-[#59645b]">Signing you in with Google…</p>
          </>
        )}
      </div>
    </div>
  );
};

export default GoogleCallbackPage;
