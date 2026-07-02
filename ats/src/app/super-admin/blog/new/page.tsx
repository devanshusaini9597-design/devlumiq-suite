'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useLocale } from '@/components/providers/LocaleProvider';

const GRADIENTS = [
  { label: 'Teal → Cyan',     value: 'from-teal-500 to-cyan-600' },
  { label: 'Indigo → Purple', value: 'from-indigo-500 to-purple-600' },
  { label: 'Rose → Pink',     value: 'from-rose-500 to-pink-600' },
  { label: 'Amber → Orange',  value: 'from-amber-500 to-orange-600' },
  { label: 'Slate → Gray',    value: 'from-slate-600 to-gray-700' },
  { label: 'Green → Emerald', value: 'from-green-500 to-emerald-600' },
];

// Must match the category filter buckets on /resources (categoryMeta +
// categoryFilterDefs in (marketing)/resources/page.tsx) so every
// published post lands in a known, styled filter category there.
const CATEGORIES = ['Best Practices', 'Product Updates', 'Industry Insights', 'Case Study', 'Guides', 'Templates'];

interface SessionUser { id: string; email: string; role: string; }

export default function NewPostPage() {
  const router = useRouter();
  const { t } = useLocale();
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '', excerpt: '', content: '', category: CATEGORIES[0],
    readTime: '5 min read', coverGradient: GRADIENTS[0].value,
    featured: false, published: false,
  });

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((data) => setSessionUser(data.user ?? null))
      .catch(() => setSessionUser(null))
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    if (!authLoading && sessionUser && sessionUser.role !== 'SUPER_ADMIN') router.replace('/dashboard');
    if (!authLoading && !sessionUser) router.replace('/login');
  }, [sessionUser, authLoading, router]);

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async (publish = false) => {
    if (!form.title.trim() || !form.content.trim()) {
      setError('Title and content are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/super-admin/blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, published: publish }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Failed to save'); return; }
      router.push('/super-admin/blog');
    } catch { setError('Network error — try again.'); }
    finally { setSaving(false); }
  };

  if (authLoading || !sessionUser) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }
  if (sessionUser.role !== 'SUPER_ADMIN') return null;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top bar */}
      <div className="bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/super-admin/blog" className="text-slate-400 hover:text-slate-600 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900">New Post</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleSave(false)}
            disabled={saving}
            className="px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-60"
          >
            Save Draft
          </button>
          <button
            onClick={() => handleSave(true)}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition-colors disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Publish
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">{error}</div>
        )}

        {/* Title */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Title *</label>
          <input
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="Your post title…"
            className="w-full text-2xl font-bold text-slate-900 border-0 outline-none placeholder-slate-300 bg-transparent"
          />
        </div>

        {/* Excerpt */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Excerpt</label>
          <textarea
            value={form.excerpt}
            onChange={(e) => set('excerpt', e.target.value)}
            placeholder="Short description shown in listings…"
            rows={2}
            className="w-full text-slate-700 border-0 outline-none placeholder-slate-300 resize-none bg-transparent"
          />
        </div>

        {/* Content */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
            Content * <span className="normal-case font-normal text-slate-300">(HTML supported)</span>
          </label>
          <textarea
            value={form.content}
            onChange={(e) => set('content', e.target.value)}
            placeholder="Write your post content here. HTML tags like <h2>, <p>, <ul>, <code> are supported."
            rows={20}
            className="w-full text-sm text-slate-700 font-mono border border-slate-100 rounded-xl p-4 outline-none focus:ring-2 focus:ring-teal-500 resize-y bg-slate-50"
          />
        </div>

        {/* Metadata */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 grid grid-cols-2 gap-6">
          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Category</label>
            <select
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          {/* Read time */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Read Time</label>
            <input
              value={form.readTime}
              onChange={(e) => set('readTime', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Cover gradient */}
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Cover Colour</label>
            <div className="flex gap-3 flex-wrap">
              {GRADIENTS.map((g) => (
                <button
                  key={g.value}
                  onClick={() => set('coverGradient', g.value)}
                  title={g.label}
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${g.value} transition-all ${
                    form.coverGradient === g.value ? 'ring-2 ring-offset-2 ring-teal-500 scale-110' : 'opacity-60 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="featured"
              checked={form.featured}
              onChange={(e) => set('featured', e.target.checked)}
              className="w-4 h-4 accent-teal-600"
            />
            <label htmlFor="featured" className="text-sm text-slate-700 font-medium">Featured post</label>
          </div>
        </div>

        {/* Preview */}
        {form.title && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <p className="px-6 pt-4 text-xs font-semibold text-slate-400 uppercase tracking-wide">Card Preview</p>
            <div className="p-6 flex gap-4">
              <div className={`flex-shrink-0 w-16 h-16 rounded-xl bg-gradient-to-br ${form.coverGradient}`} />
              <div>
                <span className="text-xs text-teal-600 font-semibold uppercase">{form.category}</span>
                <p className="font-bold text-slate-900 mt-0.5">{form.title}</p>
                <p className="text-sm text-slate-500 mt-0.5 line-clamp-2">{form.excerpt}</p>
                <p className="text-xs text-slate-400 mt-1">{form.readTime}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
