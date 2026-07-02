'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-stone-100 last:border-0 px-6 py-5 hover:bg-stone-50/60 transition-colors">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between text-left gap-4"
      >
        <span className="font-semibold text-stone-900 text-sm sm:text-base">{q}</span>
        <ChevronDown className={`w-5 h-5 text-stone-400 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <p className="mt-3 text-stone-500 text-sm leading-relaxed pr-9">{a}</p>}
    </div>
  );
}
