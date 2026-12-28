import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Download, Share, SquarePlus, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'vaziro-pwa-install-dismissed-at';
const DISMISS_DAYS = 14;

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari(): boolean {
  const ua = window.navigator.userAgent;
  const isIos = /iphone|ipad|ipod/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
  return isIos && isSafari;
}

function recentlyDismissed(): boolean {
  try {
    const at = Number(window.localStorage.getItem(DISMISS_KEY) || 0);
    return at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

/**
 * "Install Vaziro app" card (PWA), like the VaidyaNest install option.
 * Android/desktop Chrome: one-tap native prompt via beforeinstallprompt.
 * iPhone/iPad Safari has no install prompt, so it shows Share ->
 * Add to Home Screen steps instead. Hidden when already installed,
 * for 14 days after dismissal, and on auth/admin/callback screens.
 */
export const PwaInstallCard: React.FC = () => {
  const { pathname } = useLocation();
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);
  const [ios] = useState(() => typeof window !== 'undefined' && isIosSafari());

  const hiddenRoute =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/verify/callback') ||
    pathname.startsWith('/auth/') ||
    ['/login', '/signup'].includes(pathname);

  useEffect(() => {
    if (isStandalone() || recentlyDismissed()) return;
    let timer: number | undefined;
    const showSoon = () => {
      timer = window.setTimeout(() => setVisible(true), 2500);
    };
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
      showSoon();
    };
    const onInstalled = () => {
      setVisible(false);
      setPromptEvent(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    if (ios) showSoon();
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      if (timer) window.clearTimeout(timer);
    };
  }, [ios]);

  if (!visible || hiddenRoute || isStandalone()) return null;
  if (!promptEvent && !ios) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch { /* private mode: just hide for this visit */ }
    setVisible(false);
  };

  const install = async () => {
    if (ios && !promptEvent) {
      setShowIosSteps((v) => !v);
      return;
    }
    if (!promptEvent) return;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice.catch(() => null);
    setPromptEvent(null);
    if (choice?.outcome === 'accepted') setVisible(false);
    else dismiss();
  };

  return (
    <div
      role="region"
      aria-label="Install the Vaziro app"
      className="fixed bottom-[calc(9.5rem+env(safe-area-inset-bottom))] left-3 right-3 z-40 max-w-sm rounded-3xl border border-neutral-200 bg-white p-3.5 shadow-[0_16px_45px_rgba(20,52,42,0.20)] sm:left-4 lg:bottom-6 lg:left-6 lg:right-auto lg:w-[360px]"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss install suggestion"
        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-center gap-3 pr-6">
        <img
          src="/icons/icon-192.png"
          alt=""
          width={48}
          height={48}
          className="h-12 w-12 shrink-0 rounded-2xl border border-neutral-100"
        />
        <div className="min-w-0">
          <p className="text-[15px] font-extrabold leading-tight text-[#14342a]">Install the Vaziro app</p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-neutral-500">
            Faster access to professionals, requests and chats from your home screen.
          </p>
        </div>
      </div>
      {showIosSteps && (
        <ol className="mt-3 space-y-1.5 rounded-2xl bg-[#f2f7f3] px-3.5 py-3 text-[13px] font-medium text-[#14342a]">
          <li className="flex items-center gap-2">
            <Share className="h-4 w-4 shrink-0 text-[#0b7a43]" /> 1. Tap the Share button in Safari
          </li>
          <li className="flex items-center gap-2">
            <SquarePlus className="h-4 w-4 shrink-0 text-[#0b7a43]" /> 2. Choose “Add to Home Screen”
          </li>
          <li className="pl-6">3. Tap “Add” — Vaziro opens like an app</li>
        </ol>
      )}
      <button
        type="button"
        onClick={install}
        className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#0b7a43] px-5 text-[15px] font-bold text-white shadow-sm transition hover:bg-[#096638] active:scale-[0.99]"
      >
        <Download className="h-[18px] w-[18px]" />
        {ios && !promptEvent ? (showIosSteps ? 'Hide steps' : 'Show me how') : 'Install app'}
      </button>
    </div>
  );
};
