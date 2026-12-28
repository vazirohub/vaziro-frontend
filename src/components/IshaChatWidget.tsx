import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  Headphones,
  PhoneCall,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isAccountSpecific?: boolean;
  suggestHandover?: boolean;
}

const QUICK_QUESTIONS: { label: string; question: string }[] = [
  { label: 'Post a requirement', question: 'How do I post a requirement and get quotes?' },
  { label: 'Find a professional', question: 'How do I find and hire a professional?' },
  { label: 'How payment works', question: 'How does payment work on Vaziro?' },
  { label: 'Commission', question: 'Is there a commission on Vaziro?' },
  { label: 'Credits', question: 'How do credits work?' },
];

const now = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const IshaChatWidget: React.FC = () => {
  const { user } = useAuth();
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  if (pathname === '/login' || pathname === '/signup') return null;
  const isProfessionalProfile = /^\/(professionals|professional)\/[^/]+/.test(pathname);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasOpenedBefore, setHasOpenedBefore] = useState(false);
  // Visible height while the mobile keyboard is open (visualViewport shrinks,
  // 100dvh does not on iOS), so the input row stays above the keyboard.
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Human Support Handover States
  const [showHandoverForm, setShowHandoverForm] = useState(false);
  const [handoverPhone, setHandoverPhone] = useState('');
  const [handoverName, setHandoverName] = useState('');
  const [handoverNotes, setHandoverNotes] = useState('');
  const [isSubmittingHandover, setIsSubmittingHandover] = useState(false);
  const [handoverError, setHandoverError] = useState('');

  const scrollToBottom = () => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen, showHandoverForm, isLoading, viewportHeight]);

  // Track the visual viewport + lock page scroll while the panel is open.
  useEffect(() => {
    if (!isOpen) return;
    const vv = window.visualViewport;
    const update = () => setViewportHeight(vv ? vv.height : null);
    update();
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    // Focus the input on desktop only; on phones this would pop the
    // keyboard over the welcome message before the user taps anything.
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    return () => {
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      setViewportHeight(null);
    };
  }, [isOpen]);

  // Sync user info into handover fields when user changes
  useEffect(() => {
    if (user) {
      if (user.phone) setHandoverPhone(user.phone);
      setHandoverName(`${user.firstName || ''} ${user.lastName || ''}`.trim());
    }
  }, [user]);

  // Global event listener to open Isha Chat from Navbar or other buttons
  useEffect(() => {
    const handleOpenChat = () => setIsOpen(true);
    window.addEventListener('vaziro:open_ai_chat', handleOpenChat);
    return () => window.removeEventListener('vaziro:open_ai_chat', handleOpenChat);
  }, []);

  // Initialize welcome message upon first open
  useEffect(() => {
    if (isOpen && !hasOpenedBefore) {
      setHasOpenedBefore(true);
      if (messages.length === 0) {
        const welcomeText = user
          ? `Hi ${user.firstName}, I'm Isha, the Vaziro assistant.\n\nAsk me how hiring, posting a requirement, payments or credits work. For anything about your own account, you can also request a callback from our support team.`
          : `Hello, I'm Isha, the Vaziro assistant.\n\nAsk me how to find a professional, post a requirement, or how payments and credits work. You can also request a callback from our support team.`;

        setMessages([
          { id: 'welcome-1', sender: 'assistant', text: welcomeText, timestamp: now() },
        ]);
      }
    }
  }, [isOpen, hasOpenedBefore, user, messages.length]);

  const handleRequestHumanSupport = () => {
    setHandoverError('');
    setShowHandoverForm(true);
    setMessages((prev) => [
      ...prev,
      {
        id: `handover-prompt-${Date.now()}`,
        sender: 'assistant',
        text: 'Share your mobile number below and our support team will call you back.',
        timestamp: now(),
        suggestHandover: true,
      },
    ]);
  };

  const handleSubmitCallback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoverPhone.trim() || isSubmittingHandover) return;

    setIsSubmittingHandover(true);
    setHandoverError('');
    try {
      const transcript = messages.map((m) => `${m.sender.toUpperCase()}: ${m.text}`).join('\n');
      const res = await api.requestSupportCallback({
        phone: handoverPhone.trim(),
        name: handoverName.trim() || undefined,
        notes: handoverNotes.trim() || undefined,
        transcript,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `callback-confirmed-${Date.now()}`,
          sender: 'assistant',
          text:
            res.data?.message ||
            `Your callback request is logged. Our support team will call ${handoverPhone.trim()}.`,
          timestamp: now(),
        },
      ]);
      setShowHandoverForm(false);
      setHandoverNotes('');
    } catch (err: any) {
      // Be honest: the request did not go through, keep the form open.
      setHandoverError(
        'We could not log your callback request just now. Please try again, or email support@vaziro.in.'
      );
    } finally {
      setIsSubmittingHandover(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

    const lower = text.toLowerCase();
    const isHumanRequest =
      lower.includes('human') ||
      lower.includes('real person') ||
      lower.includes('agent') ||
      lower.includes('executive') ||
      lower.includes('transfer') ||
      lower.includes('call back') ||
      lower.includes('callback') ||
      lower.includes('talk to someone') ||
      lower.includes('support team') ||
      lower.includes('customer care');

    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, sender: 'user', text, timestamp: now() },
    ]);
    setInputMessage('');

    if (isHumanRequest) {
      handleRequestHumanSupport();
      return;
    }

    setIsLoading(true);
    try {
      const history = messages.slice(-6).map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }],
      }));

      const res = await api.aiChat(text, history);

      const replyData = res.data?.data;
      if (res.data?.success && replyData?.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: 'assistant',
            text: replyData.reply,
            timestamp: now(),
            isAccountSpecific: replyData.isAccountSpecific,
            suggestHandover: replyData.suggestHandover,
          },
        ]);
        if (replyData.suggestHandover) setShowHandoverForm(true);
      } else {
        throw new Error('No reply from assistant service');
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text:
            err.response?.data?.error?.message ||
            "I'm having trouble connecting right now. Please try again in a moment, or request a callback below.",
          timestamp: now(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    setShowHandoverForm(false);
    setHandoverError('');
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'assistant',
        text: 'Conversation reset. How can I help you with Vaziro?',
        timestamp: now(),
      },
    ]);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <div className={`fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6 right-3 sm:right-4 md:right-6 z-40 ${isProfessionalProfile ? 'hidden lg:block' : ''}`}>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="flex min-h-12 items-center gap-2 rounded-full border border-white/10 bg-[#14342a] px-4 text-white shadow-lg transition hover:bg-[#0f2a21] active:scale-95"
            aria-label="Ask Isha, the Vaziro assistant"
          >
            <Sparkles className="h-5 w-5 text-[#c9f27d]" />
            <span className="text-sm font-bold">Ask Isha</span>
          </button>
        </div>
      )}

      {/* Chat panel: full-screen sheet on phones, floating card on larger screens */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ask Isha, the Vaziro assistant"
          style={
            viewportHeight && window.innerWidth < 640
              ? { height: `${viewportHeight}px` }
              : undefined
          }
          className="fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden bg-white animate-in fade-in slide-in-from-bottom-6 duration-200 sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(640px,calc(100dvh-3rem))] sm:w-[420px] sm:rounded-3xl sm:border sm:border-neutral-200 sm:shadow-2xl"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 bg-[#14342a] px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white sm:pt-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                <Sparkles className="h-5 w-5 text-[#c9f27d]" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-extrabold leading-tight">Isha</p>
                <p className="truncate text-xs text-white/70">Vaziro assistant</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleRequestHumanSupport}
                className="flex min-h-11 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-bold text-[#c9f27d] transition hover:bg-white/20"
              >
                <Headphones className="h-4 w-4" />
                <span>Callback</span>
              </button>
              <button
                type="button"
                onClick={handleResetChat}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-white/70 transition hover:bg-white/10 hover:text-white"
                title="Restart conversation"
                aria-label="Restart conversation"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-white/70 transition hover:bg-white/10 hover:text-white"
                title="Close chat"
                aria-label="Close chat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={messagesRef}
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#f4f7f2] px-3 py-4 sm:px-4"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 text-sm leading-relaxed shadow-sm sm:max-w-[80%] ${
                    msg.sender === 'user'
                      ? 'rounded-2xl rounded-br-md bg-[#0b7a43] text-white'
                      : 'rounded-2xl rounded-bl-md border border-neutral-200 bg-white text-neutral-800'
                  }`}
                >
                  <div className="whitespace-pre-wrap break-words">{msg.text}</div>
                  <div
                    className={`mt-1 text-right text-[10px] ${
                      msg.sender === 'user' ? 'text-white/70' : 'text-neutral-400'
                    }`}
                  >
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            ))}

            {/* Callback form */}
            {showHandoverForm && (
              <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef6e9] text-[#0b7a43]">
                    <Headphones className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-neutral-900">
                      Request a callback
                    </h4>
                    <p className="mt-0.5 text-xs leading-relaxed text-neutral-500">
                      Confirm your number and our support team will call you back.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmitCallback} className="mt-3 space-y-3">
                  <div>
                    <label
                      htmlFor="isha-callback-phone"
                      className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-neutral-600"
                    >
                      Your mobile number
                    </label>
                    <input
                      id="isha-callback-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={handoverPhone}
                      onChange={(e) => setHandoverPhone(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-neutral-300 px-3 text-base font-semibold focus:outline-none focus:ring-2 focus:ring-[#0b7a43] sm:text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="isha-callback-notes"
                      className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-neutral-600"
                    >
                      What is it about? (optional)
                    </label>
                    <input
                      id="isha-callback-notes"
                      type="text"
                      placeholder="e.g. payment, a job, a dispute"
                      value={handoverNotes}
                      onChange={(e) => setHandoverNotes(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-neutral-300 px-3 text-base focus:outline-none focus:ring-2 focus:ring-[#0b7a43] sm:text-sm"
                    />
                  </div>

                  {handoverError && (
                    <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                      {handoverError}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowHandoverForm(false)}
                      className="min-h-11 px-3 text-sm font-semibold text-neutral-500 transition hover:text-neutral-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingHandover || !handoverPhone.trim()}
                      className="flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0b7a43] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#09663a] disabled:opacity-50"
                    >
                      <PhoneCall className="h-4 w-4" />
                      <span>{isSubmittingHandover ? 'Sending…' : 'Request callback'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-500 shadow-sm">
                  <span className="flex gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0b7a43]"></span>
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0b7a43] [animation-delay:0.2s]"></span>
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0b7a43] [animation-delay:0.4s]"></span>
                  </span>
                  <span>Isha is typing…</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick replies: one swipeable row, always available */}
          {!isLoading && !showHandoverForm && (
            <div className="flex shrink-0 gap-2 overflow-x-auto border-t border-neutral-100 bg-white px-3 py-2.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => handleSendMessage(q.question)}
                  className="min-h-9 shrink-0 whitespace-nowrap rounded-full border border-emerald-200 bg-[#eef6e9] px-3.5 text-xs font-bold text-[#0b5c33] transition hover:bg-emerald-100 active:scale-95"
                >
                  {q.label}
                </button>
              ))}
              {user && (
                <button
                  type="button"
                  onClick={() => handleSendMessage('Check my account and wallet status')}
                  className="min-h-9 shrink-0 whitespace-nowrap rounded-full border border-emerald-200 bg-[#eef6e9] px-3.5 text-xs font-bold text-[#0b5c33] transition hover:bg-emerald-100 active:scale-95"
                >
                  My account
                </button>
              )}
            </div>
          )}

          {/* Input */}
          <div className="shrink-0 border-t border-neutral-200 bg-white px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2.5 sm:pb-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                aria-label="Message Isha assistant"
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Ask Isha…"
                enterKeyHint="send"
                autoComplete="off"
                className="min-h-11 min-w-0 flex-1 rounded-full border border-neutral-300 bg-neutral-50 px-4 text-base text-neutral-900 transition placeholder:text-neutral-400 focus:border-[#0b7a43] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b7a43]/30 sm:text-sm"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0b7a43] text-white shadow-sm transition hover:bg-[#09663a] active:scale-95 disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="h-5 w-5" />
              </button>
            </form>
            <p className="mt-2 text-center text-[11px] text-neutral-400">
              Isha can make mistakes — please confirm important details with our team.
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export default IshaChatWidget;
