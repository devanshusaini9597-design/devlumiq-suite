'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Save, Plus, Trash2 } from 'lucide-react';
import AdminChrome from '@/components/admin/AdminChrome';
import { DEFAULT_LANDING_CMS, type LandingCmsContent, type CmsFaq, type CmsService, type CmsStep, type CmsStat, type CmsTestimonial } from '@/lib/landing-cms-model';

type Tab = 'en' | 'mk' | 'contact';

export default function AdminLandingPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('en');
  const [content, setContent] = useState<LandingCmsContent>(DEFAULT_LANDING_CMS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/landing')
      .then(async (res) => {
        if (res.status === 401) {
          router.replace('/admin/login');
          return;
        }
        const data = await res.json();
        if (data.content) setContent(data.content);
      })
      .catch(() => setError('Could not load CMS content'))
      .finally(() => setLoading(false));
  }, [router]);

  const save = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/admin/landing', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Save failed');
        return;
      }
      if (data.content) setContent(data.content);
      setMessage('Saved. The public homepage will show this on the next load.');
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  };

  const loc = tab === 'mk' ? content.mk : content.en;
  const setLoc = (patch: Partial<typeof loc>) => {
    if (tab === 'mk') setContent((c) => ({ ...c, mk: { ...c.mk, ...patch } }));
    else setContent((c) => ({ ...c, en: { ...c.en, ...patch } }));
  };

  const services = tab === 'mk' ? content.servicesMk : content.servicesEn;
  const setServices = (next: CmsService[]) => {
    if (tab === 'mk') setContent((c) => ({ ...c, servicesMk: next }));
    else setContent((c) => ({ ...c, servicesEn: next }));
  };

  const steps = tab === 'mk' ? content.stepsMk : content.stepsEn;
  const setSteps = (next: CmsStep[]) => {
    if (tab === 'mk') setContent((c) => ({ ...c, stepsMk: next }));
    else setContent((c) => ({ ...c, stepsEn: next }));
  };

  const faqs = tab === 'mk' ? content.faqMk : content.faqEn;
  const setFaqs = (next: CmsFaq[]) => {
    if (tab === 'mk') setContent((c) => ({ ...c, faqMk: next }));
    else setContent((c) => ({ ...c, faqEn: next }));
  };

  const stats = tab === 'mk' ? content.statsMk : content.statsEn;
  const setStats = (next: CmsStat[]) => {
    if (tab === 'mk') setContent((c) => ({ ...c, statsMk: next }));
    else setContent((c) => ({ ...c, statsEn: next }));
  };

  const industries = tab === 'mk' ? content.industriesMk : content.industriesEn;
  const setIndustries = (next: CmsService[]) => {
    if (tab === 'mk') setContent((c) => ({ ...c, industriesMk: next }));
    else setContent((c) => ({ ...c, industriesEn: next }));
  };

  const quotes = tab === 'mk' ? content.testimonialsMk : content.testimonialsEn;
  const setQuotes = (next: CmsTestimonial[]) => {
    if (tab === 'mk') setContent((c) => ({ ...c, testimonialsMk: next }));
    else setContent((c) => ({ ...c, testimonialsEn: next }));
  };

  const field = (label: string, value: string, onChange: (v: string) => void, rows = 1) => (
    <label className="block text-xs font-semibold text-slate-600 mb-3">
      {label}
      {rows > 1 ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={rows}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900"
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900"
        />
      )}
    </label>
  );

  if (loading) {
    return (
      <AdminChrome>
        <div className="flex justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
        </div>
      </AdminChrome>
    );
  }

  return (
    <AdminChrome>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-start justify-between gap-3 mb-6">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Landing page CMS</h1>
            <p className="text-sm text-slate-500 mt-1">
              Edit English and Macedonian copy. Changes go live on workflow.mk after save (no code deploy).
            </p>
          </div>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save
          </button>
        </div>

        {message && <p className="mb-4 text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">{message}</p>}
        {error && <p className="mb-4 text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}

        <div className="flex gap-2 mb-6">
          {(['en', 'mk', 'contact'] as Tab[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${tab === id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
            >
              {id === 'en' ? 'English' : id === 'mk' ? 'Македонски' : 'Contact & buttons'}
            </button>
          ))}
        </div>

        {tab === 'contact' ? (
          <div className="bg-white border border-slate-100 rounded-2xl p-5">
            {field('Brand name', content.brandName, (v) => setContent((c) => ({ ...c, brandName: v })))}
            {field('Primary button URL', content.primaryCtaHref, (v) => setContent((c) => ({ ...c, primaryCtaHref: v })))}
            {field('Secondary button URL', content.secondaryCtaHref, (v) => setContent((c) => ({ ...c, secondaryCtaHref: v })))}
            <label className="flex items-center gap-2 text-sm text-slate-700 mb-4">
              <input
                type="checkbox"
                checked={content.showDemo}
                onChange={(e) => setContent((c) => ({ ...c, showDemo: e.target.checked }))}
              />
              Show demo button
            </label>
            {field('Contact email', content.contactEmail, (v) => setContent((c) => ({ ...c, contactEmail: v })))}
            {field('Phone', content.contactPhone, (v) => setContent((c) => ({ ...c, contactPhone: v })))}
            {field('City', content.contactCity, (v) => setContent((c) => ({ ...c, contactCity: v })))}
          </div>
        ) : (
          <div className="space-y-6">
            <section className="bg-white border border-slate-100 rounded-2xl p-5">
              <h2 className="text-sm font-bold text-slate-900 mb-3">Hero</h2>
              {field('Badge', loc.badge, (v) => setLoc({ badge: v }))}
              {field('Headline', loc.headline, (v) => setLoc({ headline: v }))}
              {field('Subtitle', loc.sub, (v) => setLoc({ sub: v }), 3)}
              {field('Primary button', loc.ctaPrimary, (v) => setLoc({ ctaPrimary: v }))}
              {field('Secondary button', loc.ctaSecondary, (v) => setLoc({ ctaSecondary: v }))}
              {field('Bottom title', loc.finalTitle, (v) => setLoc({ finalTitle: v }))}
              {field('Bottom subtitle', loc.finalSub, (v) => setLoc({ finalSub: v }), 2)}
              {field('Demo title', loc.demoTitle, (v) => setLoc({ demoTitle: v }))}
              {field('Demo subtitle', loc.demoSub, (v) => setLoc({ demoSub: v }), 2)}
            </section>

            <section className="bg-white border border-slate-100 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900">Stats</h2>
                <button type="button" className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1" onClick={() => setStats([...(stats || []), { value: 0, suffix: '', label: '' }])}>
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              {(stats || []).map((s, i) => (
                <div key={i} className="mb-3 grid grid-cols-12 gap-2 items-end">
                  <label className="col-span-3 text-[11px] font-semibold text-slate-600">
                    Number
                    <input type="number" value={s.value} onChange={(e) => setStats(stats.map((x, j) => j === i ? { ...x, value: Number(e.target.value) } : x))} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm" />
                  </label>
                  <label className="col-span-2 text-[11px] font-semibold text-slate-600">
                    Suffix
                    <input value={s.suffix} onChange={(e) => setStats(stats.map((x, j) => j === i ? { ...x, suffix: e.target.value } : x))} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm" />
                  </label>
                  <label className="col-span-6 text-[11px] font-semibold text-slate-600">
                    Label
                    <input value={s.label} onChange={(e) => setStats(stats.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm" />
                  </label>
                  <button type="button" className="col-span-1 text-slate-400 hover:text-red-600 pb-2" onClick={() => setStats(stats.filter((_, j) => j !== i))}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </section>

            <section className="bg-white border border-slate-100 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900">Industries</h2>
                <button type="button" className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1" onClick={() => setIndustries([...(industries || []), { title: '', description: '' }])}>
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              {(industries || []).map((s, i) => (
                <div key={i} className="mb-4 pb-4 border-b border-slate-100 last:border-0">
                  <div className="flex justify-end">
                    <button type="button" onClick={() => setIndustries(industries.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {field('Title', s.title, (v) => setIndustries(industries.map((x, j) => (j === i ? { ...x, title: v } : x))))}
                  {field('Description', s.description, (v) => setIndustries(industries.map((x, j) => (j === i ? { ...x, description: v } : x))), 2)}
                </div>
              ))}
            </section>

            <section className="bg-white border border-slate-100 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900">Testimonials</h2>
                <button type="button" className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1" onClick={() => setQuotes([...(quotes || []), { quote: '', name: '', role: '' }])}>
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              {(quotes || []).map((s, i) => (
                <div key={i} className="mb-4 pb-4 border-b border-slate-100 last:border-0">
                  <div className="flex justify-end">
                    <button type="button" onClick={() => setQuotes(quotes.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {field('Quote', s.quote, (v) => setQuotes(quotes.map((x, j) => (j === i ? { ...x, quote: v } : x))), 3)}
                  {field('Name', s.name, (v) => setQuotes(quotes.map((x, j) => (j === i ? { ...x, name: v } : x))))}
                  {field('Role / company', s.role, (v) => setQuotes(quotes.map((x, j) => (j === i ? { ...x, role: v } : x))))}
                </div>
              ))}
            </section>

            <section className="bg-white border border-slate-100 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900">Services</h2>
                <button
                  type="button"
                  className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1"
                  onClick={() => setServices([...services, { title: '', description: '' }])}
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              {services.map((s, i) => (
                <div key={i} className="mb-4 pb-4 border-b border-slate-100 last:border-0">
                  <div className="flex justify-end">
                    <button type="button" onClick={() => setServices(services.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {field('Title', s.title, (v) => setServices(services.map((x, j) => (j === i ? { ...x, title: v } : x))))}
                  {field('Description', s.description, (v) => setServices(services.map((x, j) => (j === i ? { ...x, description: v } : x))), 2)}
                </div>
              ))}
            </section>

            <section className="bg-white border border-slate-100 rounded-2xl p-5">
              <h2 className="text-sm font-bold text-slate-900 mb-3">How it works (4 steps)</h2>
              {steps.map((s, i) => (
                <div key={i} className="mb-4">
                  {field(`Step ${i + 1} title`, s.title, (v) => setSteps(steps.map((x, j) => (j === i ? { ...x, title: v } : x))))}
                  {field('Description', s.description, (v) => setSteps(steps.map((x, j) => (j === i ? { ...x, description: v } : x))), 2)}
                </div>
              ))}
            </section>

            <section className="bg-white border border-slate-100 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900">FAQ</h2>
                <button
                  type="button"
                  className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1"
                  onClick={() => setFaqs([...faqs, { q: '', a: '' }])}
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              {faqs.map((f, i) => (
                <div key={i} className="mb-4 pb-4 border-b border-slate-100 last:border-0">
                  <div className="flex justify-end">
                    <button type="button" onClick={() => setFaqs(faqs.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {field('Question', f.q, (v) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, q: v } : x))))}
                  {field('Answer', f.a, (v) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, a: v } : x))), 3)}
                </div>
              ))}
            </section>
          </div>
        )}
      </div>
    </AdminChrome>
  );
}
