import React from 'react';
import { Link } from 'react-router-dom';
import { POLICY_VERSION } from './PolicyLayout';

export const CONSENT_VERSION = POLICY_VERSION;

export interface ConsentChoice {
  service: boolean;
  marketing: boolean;
  version: string;
  source: string;
}

export const makeConsent = (service: boolean, marketing: boolean, source: string): ConsentChoice => ({
  service,
  marketing,
  version: CONSENT_VERSION,
  source,
});

/**
 * Unticked, purpose-wise consent. Service consent is required for the
 * account/booking; marketing is a separate optional choice.
 */
export const ConsentChoices: React.FC<{
  idPrefix: string;
  serviceLabel: React.ReactNode;
  serviceChecked: boolean;
  onServiceChange: (v: boolean) => void;
  marketingChecked: boolean;
  onMarketingChange: (v: boolean) => void;
}> = ({ idPrefix, serviceLabel, serviceChecked, onServiceChange, marketingChecked, onMarketingChange }) => (
  <div className="space-y-3 rounded-md border border-[#e7e8df] bg-[#f7f7f1] p-3.5">
    <div className="flex items-start gap-2.5">
      <input
        type="checkbox"
        id={`${idPrefix}-service-consent`}
        checked={serviceChecked}
        onChange={(e) => onServiceChange(e.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 rounded border-[#dfe2d9] accent-[#527346] focus:ring-[#78935f] cursor-pointer"
        required
      />
      <label htmlFor={`${idPrefix}-service-consent`} className="cursor-pointer text-xs leading-5 text-[#59645b]">
        {serviceLabel}{' '}
        <Link to="/consent" className="font-semibold text-[#40583d] underline">Consent Policy</Link>
        {' · '}
        <Link to="/privacy" className="font-semibold text-[#40583d] underline">Privacy Policy</Link>
      </label>
    </div>
    <div className="flex items-start gap-2.5">
      <input
        type="checkbox"
        id={`${idPrefix}-marketing-consent`}
        checked={marketingChecked}
        onChange={(e) => onMarketingChange(e.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 rounded border-[#dfe2d9] accent-[#527346] focus:ring-[#78935f] cursor-pointer"
      />
      <label htmlFor={`${idPrefix}-marketing-consent`} className="cursor-pointer text-xs leading-5 text-[#59645b]">
        <strong>Optional:</strong> Send me offers, tips and service updates by email, SMS, WhatsApp or
        call. I can withdraw this anytime; it is not required to use Vaziro.
      </label>
    </div>
  </div>
);
