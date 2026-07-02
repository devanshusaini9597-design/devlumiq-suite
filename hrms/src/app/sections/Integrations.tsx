'use client';

import FadeIn from './FadeIn';

const INTEGRATIONS = [
  { name: 'Google Workspace', bg: 'bg-blue-50', border: 'border-blue-100', text: 'text-blue-700', dot: 'bg-blue-500' },
  { name: 'Slack', bg: 'bg-violet-50', border: 'border-violet-100', text: 'text-violet-700', dot: 'bg-violet-500' },
  { name: 'Microsoft 365', bg: 'bg-sky-50', border: 'border-sky-100', text: 'text-sky-700', dot: 'bg-sky-500' },
  { name: 'QuickBooks', bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  { name: 'Zoom', bg: 'bg-brand-50', border: 'border-brand-100', text: 'text-brand-700', dot: 'bg-brand-500' },
  { name: 'Okta SSO', bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-700', dot: 'bg-amber-500' },
  { name: 'Xero', bg: 'bg-teal-50', border: 'border-teal-100', text: 'text-teal-700', dot: 'bg-teal-500' },
  { name: 'WhatsApp Alerts', bg: 'bg-green-50', border: 'border-green-100', text: 'text-green-700', dot: 'bg-green-500' },
];

export default function Integrations() {
  return (
    <section className="py-16 sm:py-20 bg-stone-50 border-y border-stone-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn className="text-center mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-white border border-stone-200 text-stone-500 text-xs font-bold uppercase tracking-widest mb-4">Integrations</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">Connects with the tools you already use</h2>
          <p className="mt-3 text-stone-500 max-w-xl mx-auto">Workflow.mk plugs into your existing stack out of the box — no expensive middleware required.</p>
        </FadeIn>
        <FadeIn delay={0.1}>
          <div className="flex flex-wrap justify-center gap-3">
            {INTEGRATIONS.map(itg => (
              <div key={itg.name} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm font-semibold ${itg.bg} ${itg.border} ${itg.text}`}>
                <span className={`w-2 h-2 rounded-full ${itg.dot} flex-shrink-0`} />
                {itg.name}
              </div>
            ))}
          </div>
        </FadeIn>
        <FadeIn delay={0.2} className="mt-8 text-center">
          <p className="text-stone-400 text-xs">Native integrations &nbsp;·&nbsp; REST API &nbsp;·&nbsp; Webhooks &nbsp;·&nbsp; CSV import / export</p>
        </FadeIn>
      </div>
    </section>
  );
}
