import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, MapPin, Pencil, Plus, Search, Star, Trash2, ToggleLeft, ToggleRight, X } from 'lucide-react';
import { api } from '../../services/api';

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const input = 'w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0b7a43]';
const btn = 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b7a43] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#09663a] cursor-pointer disabled:opacity-50';
const ghost = 'inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-bold text-neutral-700 hover:bg-neutral-50 cursor-pointer disabled:opacity-50';

export function LocationsManager({ states, onChanged, notify }: { states: any[]; onChanged: () => void; notify: (t: 'success' | 'error', m: string) => void }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'featured' | 'active' | 'off'>('all');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState('');
  const [cityForm, setCityForm] = useState<any>(null); // {id?,name,slug,stateId,isActive,isFeatured,sortOrder}
  const [areaForm, setAreaForm] = useState<any>(null); // {id?,name,slug,locality,cityId,cityName,isActive}
  const [stateForm, setStateForm] = useState<any>(null);

  const cities = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows: any[] = [];
    for (const st of states || []) for (const ct of st.cities || []) {
      const areas = (ct.areas || []).filter((a: any) => !needle || a.name.toLowerCase().includes(needle) || (a.locality || '').toLowerCase().includes(needle) || ct.name.toLowerCase().includes(needle) || st.name.toLowerCase().includes(needle));
      const cityMatch = !needle || ct.name.toLowerCase().includes(needle) || (ct.slug || '').includes(needle) || st.name.toLowerCase().includes(needle) || areas.length > 0;
      if (!cityMatch) continue;
      if (filter === 'featured' && !ct.isFeatured) continue;
      if (filter === 'active' && !ct.isActive) continue;
      if (filter === 'off' && ct.isActive) continue;
      rows.push({ ...ct, stateName: st.name, stateCode: st.code, shownAreas: needle && !ct.name.toLowerCase().includes(needle) ? areas : ct.areas || [] });
    }
    return rows.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.name.localeCompare(b.name));
  }, [states, q, filter]);

  const totals = useMemo(() => {
    let c = 0, a = 0, f = 0;
    for (const st of states || []) for (const ct of st.cities || []) { c++; a += ct.areas?.length || 0; if (ct.isFeatured) f++; }
    return { states: states?.length || 0, cities: c, areas: a, featured: f };
  }, [states]);

  const run = async (key: string, fn: () => Promise<any>, ok: string) => {
    setBusy(key);
    try { await fn(); notify('success', ok); onChanged(); }
    catch (e: any) { notify('error', e.response?.data?.error?.message || 'Something went wrong.'); }
    finally { setBusy(''); }
  };
  const err = (m: string) => notify('error', m);

  const saveCity = () => {
    if (!cityForm.name.trim()) return err('City name is required.');
    if (!cityForm.stateId) return err('Select a state.');
    const data = { name: cityForm.name.trim(), slug: slugify(cityForm.slug || cityForm.name), stateId: cityForm.stateId, isActive: cityForm.isActive, isFeatured: cityForm.isFeatured, sortOrder: Number(cityForm.sortOrder) || 999 };
    run('city', async () => { cityForm.id ? await api.updateAdminCity(cityForm.id, data) : await api.createAdminCity(data); setCityForm(null); }, cityForm.id ? 'City updated.' : 'City added.');
  };
  const saveArea = () => {
    if (!areaForm.name.trim()) return err('Area / locality name is required.');
    const data = { name: areaForm.name.trim(), slug: slugify(areaForm.slug || areaForm.name), locality: areaForm.locality?.trim() || areaForm.name.trim(), cityId: areaForm.cityId, isActive: areaForm.isActive };
    run('area', async () => { areaForm.id ? await api.updateAdminArea(areaForm.id, data) : await api.createAdminArea(data); setAreaForm(null); }, areaForm.id ? 'Area updated.' : 'Area added.');
  };
  const saveState = () => {
    if (!stateForm.name.trim() || !stateForm.code.trim()) return err('State name and code are required.');
    run('state', async () => { await api.createAdminState({ name: stateForm.name.trim(), code: stateForm.code.trim().toUpperCase(), isActive: true }); setStateForm(null); }, 'State added.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-base text-neutral-900">Locations</h3>
          <p className="text-xs text-neutral-500">State → City → Locality / Area. Featured cities show first on the website.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={ghost} onClick={() => setStateForm({ name: '', code: '' })}><Plus className="h-3.5 w-3.5" /> Add State</button>
          <button type="button" className={btn} onClick={() => setCityForm({ name: '', slug: '', stateId: states?.[0]?.id || '', isActive: true, isFeatured: false, sortOrder: 999 })}><Plus className="h-4 w-4" /> Add City</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[['States', totals.states], ['Cities', totals.cities], ['Localities / Areas', totals.areas], ['Featured cities', totals.featured]].map(([label, n]: any) => (
          <div key={label} className="rounded-2xl border border-neutral-200 bg-white p-4"><p className="text-2xl font-black text-neutral-900">{n}</p><p className="text-[11px] font-bold text-neutral-500">{label}</p></div>
        ))}
      </div>

      <div className="flex flex-col gap-2 rounded-3xl border border-neutral-200 bg-white p-4 sm:flex-row">
        <label className="relative flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search city, locality or area… e.g. Sector 62, Rohini, Indiranagar" className={`${input} pl-9`} /></label>
        <div className="flex gap-1.5">
          {([['all', 'All'], ['featured', 'Featured'], ['active', 'On'], ['off', 'Off']] as const).map(([v, label]) => (
            <button key={v} type="button" onClick={() => setFilter(v)} className={`rounded-xl px-3 py-2 text-xs font-bold cursor-pointer ${filter === v ? 'bg-[#0b7a43] text-white' : 'border border-neutral-200 text-neutral-700'}`}>{label}</button>
          ))}
        </div>
      </div>

      {stateForm && (
        <div className="grid gap-3 rounded-3xl border border-emerald-200 bg-emerald-50/50 p-4 sm:grid-cols-3">
          <input autoFocus value={stateForm.name} onChange={(e) => setStateForm({ ...stateForm, name: e.target.value })} placeholder="State name, e.g. Gujarat" className={input} />
          <input value={stateForm.code} onChange={(e) => setStateForm({ ...stateForm, code: e.target.value.toUpperCase() })} placeholder="Code, e.g. GJ" maxLength={3} className={input} />
          <div className="flex gap-2"><button type="button" disabled={busy === 'state'} onClick={saveState} className={btn}>Save State</button><button type="button" onClick={() => setStateForm(null)} className={ghost}><X className="h-3.5 w-3.5" /> Cancel</button></div>
        </div>
      )}

      {cityForm && (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-4">
          <p className="mb-3 text-sm font-extrabold">{cityForm.id ? `Edit ${cityForm.name}` : 'Add a city'}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-[11px] font-bold text-neutral-500">City name<input autoFocus value={cityForm.name} onChange={(e) => setCityForm({ ...cityForm, name: e.target.value, slug: cityForm.id ? cityForm.slug : slugify(e.target.value) })} placeholder="e.g. Faridabad" className={input} /></label>
            <label className="text-[11px] font-bold text-neutral-500">SEO slug<input value={cityForm.slug} onChange={(e) => setCityForm({ ...cityForm, slug: slugify(e.target.value) })} placeholder="faridabad" className={input} /></label>
            <label className="text-[11px] font-bold text-neutral-500">State<select value={cityForm.stateId} onChange={(e) => setCityForm({ ...cityForm, stateId: e.target.value })} className={input}><option value="">Select state</option>{(states || []).map((st: any) => <option key={st.id} value={st.id}>{st.name}</option>)}</select></label>
            <label className="text-[11px] font-bold text-neutral-500">Order (1 = first)<input type="number" min={0} max={9999} value={cityForm.sortOrder} onChange={(e) => setCityForm({ ...cityForm, sortOrder: e.target.value })} className={input} /></label>
            <label className="flex items-center gap-2 pt-6 text-xs font-bold"><input type="checkbox" checked={cityForm.isFeatured} onChange={(e) => setCityForm({ ...cityForm, isFeatured: e.target.checked })} className="h-4 w-4 accent-[#0b7a43]" /> Featured city</label>
            <label className="flex items-center gap-2 pt-6 text-xs font-bold"><input type="checkbox" checked={cityForm.isActive} onChange={(e) => setCityForm({ ...cityForm, isActive: e.target.checked })} className="h-4 w-4 accent-[#0b7a43]" /> Live on website</label>
          </div>
          <div className="mt-3 flex gap-2"><button type="button" disabled={busy === 'city'} onClick={saveCity} className={btn}>{cityForm.id ? 'Save City' : 'Add City'}</button><button type="button" onClick={() => setCityForm(null)} className={ghost}><X className="h-3.5 w-3.5" /> Cancel</button></div>
        </div>
      )}

      {areaForm && (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-4">
          <p className="mb-3 text-sm font-extrabold">{areaForm.id ? `Edit area in ${areaForm.cityName}` : `Add locality / area in ${areaForm.cityName}`}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-[11px] font-bold text-neutral-500">Area name<input autoFocus value={areaForm.name} onChange={(e) => setAreaForm({ ...areaForm, name: e.target.value, slug: areaForm.id ? areaForm.slug : slugify(e.target.value) })} placeholder="e.g. Sector 62" className={input} /></label>
            <label className="text-[11px] font-bold text-neutral-500">Locality<input value={areaForm.locality || ''} onChange={(e) => setAreaForm({ ...areaForm, locality: e.target.value })} placeholder="e.g. Sector 62, Noida" className={input} /></label>
            <label className="text-[11px] font-bold text-neutral-500">SEO slug<input value={areaForm.slug || ''} onChange={(e) => setAreaForm({ ...areaForm, slug: slugify(e.target.value) })} placeholder="sector-62" className={input} /></label>
            <label className="flex items-center gap-2 pt-6 text-xs font-bold"><input type="checkbox" checked={areaForm.isActive} onChange={(e) => setAreaForm({ ...areaForm, isActive: e.target.checked })} className="h-4 w-4 accent-[#0b7a43]" /> Live on website</label>
          </div>
          <div className="mt-3 flex gap-2"><button type="button" disabled={busy === 'area'} onClick={saveArea} className={btn}>{areaForm.id ? 'Save Area' : 'Add Area'}</button><button type="button" onClick={() => setAreaForm(null)} className={ghost}><X className="h-3.5 w-3.5" /> Cancel</button></div>
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-neutral-200 bg-white">
        {cities.length === 0 && <p className="p-8 text-center text-sm font-semibold text-neutral-500">No location found. Try another search, or add a city.</p>}
        {cities.map((ct: any) => {
          const isOpen = open[ct.id] ?? Boolean(q);
          return (
            <div key={ct.id} className="border-b border-neutral-100 last:border-0">
              <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                <button type="button" onClick={() => setOpen({ ...open, [ct.id]: !isOpen })} className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer">
                  {isOpen ? <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400" /> : <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400" />}
                  <MapPin className="h-4 w-4 shrink-0 text-[#0b7a43]" />
                  <span className="min-w-0"><span className="flex items-center gap-1.5 text-sm font-extrabold text-neutral-900">{ct.name}{ct.isFeatured && <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800"><Star className="h-3 w-3 fill-amber-500 text-amber-500" /> Featured</span>}</span>
                  <span className="block truncate text-[11px] text-neutral-500">{ct.stateName} · /{ct.slug} · Order {ct.sortOrder ?? 999}</span></span>
                </button>
                <span className="hidden text-[11px] font-bold text-neutral-500 md:block">{ct.counts?.areas ?? ct.areas?.length ?? 0} areas · {ct.counts?.professionals ?? 0} pros · {ct.counts?.jobs ?? 0} jobs</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${ct.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-100 text-neutral-500'}`}>{ct.isActive ? 'ON' : 'OFF'}</span>
                <button type="button" className={ghost} onClick={() => setAreaForm({ name: '', slug: '', locality: '', cityId: ct.id, cityName: ct.name, isActive: true })}><Plus className="h-3 w-3" /> Area</button>
                <button type="button" className={ghost} onClick={() => setCityForm({ id: ct.id, name: ct.name, slug: ct.slug, stateId: ct.stateId, isActive: ct.isActive, isFeatured: Boolean(ct.isFeatured), sortOrder: ct.sortOrder ?? 999 })}><Pencil className="h-3 w-3" /> Edit</button>
                <button type="button" title={ct.isActive ? 'Switch off' : 'Switch on'} className="cursor-pointer" onClick={() => run(`t-${ct.id}`, () => api.toggleAdminLocation('city', ct.id, !ct.isActive), `${ct.name} switched ${ct.isActive ? 'off' : 'on'}.`)}>{ct.isActive ? <ToggleRight className="h-6 w-6 text-[#0b7a43]" /> : <ToggleLeft className="h-6 w-6 text-neutral-300" />}</button>
                <button type="button" title={`Remove ${ct.name}`} className="cursor-pointer text-neutral-400 hover:text-red-600" onClick={() => { if (window.confirm(`Remove ${ct.name}?${ct.inUse ? ' It is in use, so removal may be blocked — switch it off instead.' : ''}`)) run(`d-${ct.id}`, () => api.deleteAdminCity(ct.id), `${ct.name} removed.`); }}><Trash2 className="h-4 w-4" /></button>
              </div>
              {isOpen && (
                <div className="bg-neutral-50/70 px-4 pb-4 pt-1 sm:pl-14">
                  {(ct.shownAreas || []).length === 0 ? <p className="py-2 text-xs font-semibold text-neutral-500">No locality / area yet. Click “+ Area” to add one.</p> :
                    <div className="flex flex-wrap gap-2">
                      {ct.shownAreas.map((a: any) => (
                        <span key={a.id} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold ${a.isActive ? 'border-neutral-200 bg-white text-neutral-800' : 'border-neutral-200 bg-neutral-100 text-neutral-400 line-through'}`}>
                          {a.name}
                          <span className="font-semibold text-neutral-400">{a.counts?.professionals ?? 0} pros · {a.counts?.jobs ?? 0} jobs</span>
                          <button type="button" title="Edit area" className="cursor-pointer text-neutral-400 hover:text-neutral-800" onClick={() => setAreaForm({ id: a.id, name: a.name, slug: a.slug || slugify(a.name), locality: a.locality || '', cityId: ct.id, cityName: ct.name, isActive: a.isActive })}><Pencil className="h-3 w-3" /></button>
                          <button type="button" title={a.isActive ? 'Switch off' : 'Switch on'} className="cursor-pointer" onClick={() => run(`ta-${a.id}`, () => api.toggleAdminLocation('area', a.id, !a.isActive), `${a.name} switched ${a.isActive ? 'off' : 'on'}.`)}>{a.isActive ? <ToggleRight className="h-4 w-4 text-[#0b7a43]" /> : <ToggleLeft className="h-4 w-4 text-neutral-300" />}</button>
                          <button type="button" title="Remove area" className="cursor-pointer text-neutral-400 hover:text-red-600" onClick={() => { if (window.confirm(`Remove ${a.name} from ${ct.name}?${a.inUse ? ' It is in use, so removal may be blocked.' : ''}`)) run(`da-${a.id}`, () => api.deleteAdminArea(a.id), `${a.name} removed.`); }}><Trash2 className="h-3 w-3" /></button>
                        </span>
                      ))}
                    </div>}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-neutral-500">Removing a city/area that users or jobs use is blocked — switch it OFF instead, old data stays safe.</p>
    </div>
  );
}
