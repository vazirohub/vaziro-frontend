import React, { useEffect, useState } from 'react';
import { X, CalendarDays, Briefcase, FileText, Wallet, MessageCircle, ShieldCheck, Clock } from 'lucide-react';
import { api } from '../../services/api';

const fmtDate = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const fmtDateTime = (v?: string | null) =>
  v ? new Date(v).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
const money = (v: any) => (v == null ? '' : `₹${Number(v).toLocaleString('en-IN')}`);

const Stat: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode }> = ({ icon, label, value }) => (
  <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-3">
    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-neutral-400">{icon}{label}</div>
    <div className="mt-1 text-lg font-black text-neutral-900">{value}</div>
  </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="rounded-3xl border border-neutral-200 bg-white p-4">
    <h4 className="mb-3 text-xs font-black uppercase tracking-wider text-neutral-500">{title}</h4>
    {children}
  </section>
);

const Row: React.FC<{ title: string; sub?: string; right?: string; at?: string }> = ({ title, sub, right, at }) => (
  <div className="flex items-start justify-between gap-3 border-b border-neutral-100 py-2.5 last:border-0">
    <div className="min-w-0">
      <div className="truncate text-xs font-bold text-neutral-900">{title}</div>
      {sub && <div className="mt-0.5 text-[11px] text-neutral-500">{sub}</div>}
      {at && <div className="mt-0.5 text-[10px] text-neutral-400">{fmtDateTime(at)}</div>}
    </div>
    {right && <div className="shrink-0 text-xs font-black text-neutral-800">{right}</div>}
  </div>
);

const Empty = () => <p className="py-2 text-xs text-neutral-400">Nothing yet.</p>;

/** Owner/Admin only: full user details, jobs, transactions and activity timeline. */
export const UserActivityModal: React.FC<{ user: any; onClose: () => void }> = ({ user, onClose }) => {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'activity' | 'jobs' | 'money'>('activity');

  useEffect(() => {
    let live = true;
    api.getAdminUserActivity(user.id)
      .then((r: any) => { if (live) setData(r.data?.data); })
      .catch((e: any) => { if (live) setError(e.response?.data?.error?.message || 'Could not load user details.'); });
    return () => { live = false; };
  }, [user.id]);

  const u = data?.user;
  const pro = data?.professionalProfile;
  const cust = data?.customerProfile;

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-neutral-50 shadow-2xl sm:rounded-3xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-neutral-200 bg-white px-5 py-4">
          <div>
            <h3 className="text-base font-black text-neutral-900">{u?.name || `${user.firstName || ''} ${user.lastName || ''}`}</h3>
            <p className="mt-0.5 text-xs text-neutral-500">
              {u ? `${u.roles.join(', ')} · Joined ${fmtDate(u.joinedAt)} via ${u.signupMethod} · ${u.status}` : 'Loading user details…'}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-xl p-2 text-neutral-500 hover:bg-neutral-100 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {error && <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-bold text-red-700">{error}</div>}
          {!data && !error && <div className="py-16 text-center text-sm font-bold text-neutral-400">Loading…</div>}

          {data && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat icon={<CalendarDays className="h-3.5 w-3.5" />} label="Joined" value={fmtDate(u.joinedAt)} />
                <Stat icon={<FileText className="h-3.5 w-3.5" />} label="Jobs posted" value={data.counts.jobsPosted} />
                <Stat icon={<Briefcase className="h-3.5 w-3.5" />} label="Jobs applied" value={data.counts.jobsApplied} />
                <Stat icon={<Wallet className="h-3.5 w-3.5" />} label="Transactions" value={data.counts.transactions} />
                <Stat icon={<Briefcase className="h-3.5 w-3.5" />} label="Jobs done / hired" value={data.counts.jobsAsCustomer + data.counts.jobsAsProfessional} />
                <Stat icon={<MessageCircle className="h-3.5 w-3.5" />} label="Chats / messages" value={`${data.counts.chatThreads} / ${data.counts.messagesSent}`} />
                <Stat icon={<ShieldCheck className="h-3.5 w-3.5" />} label="Verification" value={data.verification?.status || (pro ? 'NOT STARTED' : '—')} />
                <Stat icon={<Clock className="h-3.5 w-3.5" />} label="Last active" value={fmtDate(u.lastActiveAt)} />
              </div>

              <Section title="User details">
                <div className="grid gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                  <div><span className="font-bold text-neutral-400">Email:</span> {u.email || '—'} {u.emailVerifiedAt ? '✓ verified' : ''}</div>
                  <div><span className="font-bold text-neutral-400">Mobile:</span> {u.phone || '—'} {u.phoneVerifiedAt ? '✓ verified' : ''}</div>
                  <div><span className="font-bold text-neutral-400">Signup:</span> {u.signupMethod}{u.googleLinked ? ' (Google linked)' : ''}</div>
                  <div><span className="font-bold text-neutral-400">Last login:</span> {fmtDateTime(u.lastLoginAt)} ({u.loginCount} sessions)</div>
                  {cust && <div><span className="font-bold text-neutral-400">City:</span> {[cust.area, cust.city].filter(Boolean).join(', ') || '—'}</div>}
                  {cust?.address && <div><span className="font-bold text-neutral-400">Address:</span> {cust.address}</div>}
                  {pro && <div><span className="font-bold text-neutral-400">Work:</span> {[pro.category, pro.subcategory].filter(Boolean).join(' · ') || '—'}</div>}
                  {pro && <div><span className="font-bold text-neutral-400">Rate / experience:</span> {pro.hourlyRate ? `₹${pro.hourlyRate}/hr` : 'Rate on request'} · {pro.yearsOfExperience} yrs</div>}
                  {pro && <div><span className="font-bold text-neutral-400">Profile:</span> {pro.visibility} · {pro.availabilityStatus}{pro.isFeatured ? ' · Featured' : ''}</div>}
                  {pro && <div><span className="font-bold text-neutral-400">Credits:</span> {pro.creditBalance ?? 0} balance · {pro.lifetimeCreditsPurchased ?? 0} bought · {pro.lifetimeCreditsSpent ?? 0} spent</div>}
                  {pro?.serviceAreas?.length > 0 && <div><span className="font-bold text-neutral-400">Areas:</span> {[...new Set(pro.serviceAreas)].join(', ')}</div>}
                  <div><span className="font-bold text-neutral-400">Consent:</span>{' '}
                    {Object.keys(data.consents || {}).length
                      ? Object.entries(data.consents).map(([k, v]: any) => `${k}: ${v.granted ? 'Yes' : 'No'} (${fmtDate(v.recordedAt)})`).join(' · ')
                      : 'No record'}
                  </div>
                </div>
                {pro?.bio && <p className="mt-3 rounded-2xl bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-600">{pro.bio}</p>}
              </Section>

              <div className="flex gap-1 rounded-2xl border border-neutral-200 bg-white p-1">
                {([['activity', 'Activity timeline'], ['jobs', 'Jobs'], ['money', 'Transactions']] as const).map(([key, label]) => (
                  <button key={key} type="button" onClick={() => setTab(key)}
                    className={`flex-1 rounded-xl px-3 py-2 text-xs font-black cursor-pointer ${tab === key ? 'bg-[#0b7a43] text-white' : 'text-neutral-600 hover:bg-neutral-50'}`}>
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'activity' && (
                <Section title="Everything this user did">
                  {data.timeline.length === 0 ? <Empty /> : data.timeline.map((t: any, i: number) => (
                    <Row key={i} title={t.title} sub={t.detail || undefined} at={t.at} />
                  ))}
                </Section>
              )}

              {tab === 'jobs' && (
                <>
                  <Section title={`Jobs posted (${data.counts.jobsPosted})`}>
                    {data.jobsPosted.length === 0 ? <Empty /> : data.jobsPosted.map((j: any) => (
                      <Row key={j.id} title={j.title} sub={`${j.category || ''} · ${j.city || ''} · ${j.applications} applied · ${j.status}`}
                        right={j.budgetMax ? `${money(j.budgetMin)}–${money(j.budgetMax)}` : money(j.budgetMin)} at={j.createdAt} />
                    ))}
                  </Section>
                  <Section title={`Jobs applied (${data.counts.jobsApplied}) · Quotes (${data.counts.quotesSent})`}>
                    {data.jobsApplied.length === 0 && data.quotes.length === 0 ? <Empty /> : (<>
                      {data.jobsApplied.map((j: any) => (
                        <Row key={j.id} title={j.title || 'Job'} sub={`Applied · ${j.status}${j.creditsSpent ? ` · ${j.creditsSpent} credits` : ''}`} at={j.createdAt} />
                      ))}
                      {data.quotes.map((q: any) => (
                        <Row key={q.id} title={`Quote: ${q.title || 'Job'}`} sub={q.status} right={money(q.proposedPrice)} at={q.createdAt} />
                      ))}
                    </>)}
                  </Section>
                  <Section title="Hired jobs">
                    {data.jobs.length === 0 ? <Empty /> : data.jobs.map((j: any) => (
                      <Row key={j.id} title={j.title || 'Job'} sub={`${j.side === 'CUSTOMER' ? 'Hired a professional' : 'Working for a customer'} · ${j.status} · ${j.paymentStatus}`}
                        right={money(j.agreedPrice)} at={j.createdAt} />
                    ))}
                  </Section>
                </>
              )}

              {tab === 'money' && (
                <Section title="Transaction history">
                  {data.transactions.length === 0 ? <Empty /> : data.transactions.map((t: any) => (
                    <Row key={t.id} title={t.label}
                      sub={[t.detail, t.method, t.status, t.reference ? `Ref ${t.reference}` : ''].filter(Boolean).join(' · ')}
                      right={t.amount != null ? money(t.amount) : t.credits != null ? `${t.credits > 0 ? '+' : ''}${t.credits} credits` : ''}
                      at={t.at} />
                  ))}
                </Section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
