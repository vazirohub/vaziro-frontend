import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { PolicyKey, textParagraphs, useSiteContent } from '../services/siteContent';

/**
 * Owner-managed blocks rendered from GET /site-content.
 * Both render nothing when the owner has not set the content, so the
 * built-in website copy is untouched by default.
 */

/** Sitewide announcement banner (Owner Control → Website Content). */
export const SiteBanner: React.FC = () => {
  const { banner } = useSiteContent();
  const [dismissed, setDismissed] = useState(false);
  if (!banner.enabled || !banner.text.trim() || dismissed) return null;

  const link = banner.linkUrl.trim();
  const label = banner.linkLabel.trim();
  const isExternal = /^https?:\/\//i.test(link);
  const linkCls = 'ml-2 font-bold text-[#c9f27d] underline underline-offset-2 hover:text-white';

  return (
    <div className="relative bg-[#183e33] px-10 py-2.5 text-center text-xs font-semibold leading-5 text-white sm:text-sm">
      <span>{banner.text}</span>
      {link && label &&
        (isExternal ? (
          <a href={link} target="_blank" rel="noreferrer" className={linkCls}>{label}</a>
        ) : (
          <Link to={link.startsWith('/') ? link : `/${link}`} className={linkCls}>{label}</Link>
        ))}
      <button
        type="button"
        aria-label="Dismiss announcement"
        onClick={() => setDismissed(true)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

/**
 * Owner text for a policy page (Owner Control → Policies), shown above the
 * built-in legal policy so the owner can publish updates without a deploy.
 */
export const PolicyOverride: React.FC<{ policy: PolicyKey }> = ({ policy }) => {
  const { policies } = useSiteContent();
  const text = policies[policy]?.trim();
  if (!text) return null;
  return (
    <section aria-label="Latest update from Vaziro" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
      <h2 className="text-xs font-black uppercase tracking-wider text-[#0b7a43]">Latest update from Vaziro</h2>
      <div className="mt-3 space-y-3 text-sm leading-7 text-neutral-800">
        {textParagraphs(text).map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
    </section>
  );
};
