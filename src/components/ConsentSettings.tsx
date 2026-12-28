import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { CONSENT_VERSION } from './ConsentChoices';

/** Profile privacy choices: marketing on/off and withdrawal routes. */
export const ConsentSettings: React.FC = () => {
  const [marketing, setMarketing] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .getConsents()
      .then((res) => {
        const latest = res.data?.data?.latest || {};
        setMarketing(Boolean(latest.marketing?.granted));
      })
      .catch(() => setMarketing(false));
  }, []);

  const saveMarketing = async (granted: boolean) => {
    setBusy(true);
    setMessage(null);
    try {
      await api.recordConsent({
        purpose: 'marketing',
        granted,
        version: CONSENT_VERSION,
        source: 'profile-settings',
      });
      setMarketing(granted);
      setMessage(granted ? 'Marketing consent saved.' : 'Marketing consent withdrawn. Future offers will stop.');
    } catch {
      setMessage('Could not save this choice. Please try again or email support@vaziro.in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-5">
      <div>
        <h3 className="text-sm font-black text-neutral-900">Privacy & consent</h3>
        <p className="mt-1 text-xs leading-5 text-neutral-600">
          Marketing is optional and separate from your account. Service messages about OTPs, jobs and
          payments will still be sent. Read the{' '}
          <Link to="/consent" className="font-semibold underline">Consent Policy</Link> and{' '}
          <Link to="/privacy" className="font-semibold underline">Privacy Policy</Link>.
        </p>
      </div>
      <label className="flex items-start gap-2.5 text-xs leading-5 text-neutral-700">
        <input
          type="checkbox"
          checked={Boolean(marketing)}
          disabled={marketing === null || busy}
          onChange={(e) => saveMarketing(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-neutral-300 accent-emerald-700 cursor-pointer"
        />
        <span>
          Send me offers, tips and service updates by email, SMS, WhatsApp or call. Untick to withdraw
          marketing consent.
        </span>
      </label>
      {message && <p role="status" className="text-xs font-semibold text-emerald-800">{message}</p>}
      <p className="text-xs leading-5 text-neutral-600">
        To withdraw account/service consent, request account deletion, or ask for your data, email{' '}
        <a href="mailto:support@vaziro.in" className="font-semibold underline">support@vaziro.in</a>{' '}
        from your registered email or include your registered mobile. Withdrawing service consent may
        close or limit your account, as explained in the Consent Policy.
      </p>
    </div>
  );
};
