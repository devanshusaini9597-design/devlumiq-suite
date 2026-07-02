'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, Trash2 } from 'lucide-react';
import { useLocale } from '@/components/providers/LocaleProvider';

const GRADIENTS = [
  { label: 'Teal → Cyan',     value: 'from-teal-500 to-cyan-600' },
  { label: 'Indigo → Purple', value: 'from-indigo-500 to-purple-600' },
  { label: 'Rose → Pink',     value: 'from-rose-500 to-pink-600' },
  { label: 'Amber → Orange',  value: 'from-amber-500 to-orange-600' },
  { label: 'Slate → Gray',    value: 'from-slate-600 to-gray-700' },
  { label: 'Green → Emerald', value: 'from-green-500 to-emerald-600' },
];

// Must match the category filter buckets on /resources.
const CATEGORIES = ['Best Practices', 'Product Updates', 'Industry Insights', 'Case Study', 'Guides', 'Templates'];

interface Post {
  id: string; slug: string; title: string; excerpt: string; content: string;
  category: string; readTime: string; coverGradient: string;
  featured: boolean; published: boolean;
}

interface SessionUser { id: string; email: string; role: string; }

export default function EditPostPage() {
  const router = useRouter();
  const { t } = useLocale();
  const { id } = useParams<{ id: string }>();

  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState<Post | null>(null);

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

  useEffect(() => {
    if (sessionUser?.role !== 'SUPER_ADMIN') return;
    fetch(`/api/super-admin/blog/${id}`)
      .then((r) => {
        if (r.status === 401 || r.status === 403) { router.replace('/login'); return null; }
        return r.json();
      })
      .then((data) => { if (data) setForm(data); setLoading(false); })
      .catch(() => { setError('Failed to load post.'); setLoading(false); });
  }, [id, router, sessionUser]);

  const set = (k: string, v: string | boolean) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const handleSave = async (publish?: boolean) => {
    if (!form) return;
    if (!form.title.trim() || !form.content.trim()) { setError('Title and content are required.'); return; }
    setSaving(true);
    setError('');
    const body = publish !== undefined ? { ...form, published: publish } : form;
    try {
      const res = await fetch(`/api/super-admin/blog/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Save failed'); return; }
      router.push('/super-admin/blog');
    } catch { setError('Network error.'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!form || !confirm(`Delete "${form.title}"? This cannot be undone.`)) return;
    await fetch(`/api/super-admin/blog/${id}`, { method: 'DELETE' });
    router.push('/super-admin/blog');
  };

  if (authLoading || !sessionUser || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }
  if (sessionUser.role !== 'SUPER_ADMIN') return null;

  if (!form) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Post not found. <Link href="/super-admin/blog" className="ml-2 text-teal-600">Go back</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/super-admin/blog" className="text-slate-400 hover:text-slate-600 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900">Edit Post</h1>
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              form.published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}
          >
            {form.published ? 'Published' : 'Draft'}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-xl transition-colors"
          >
            <Trash2 className="w-4 h-4" /> Delete
          </button>
          <button
            onClick={() => handleSave()}
            disabled={saving}
            className="px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-60"
          >
            Save
          </button>
          <button
            onClick={() => handleSave(!form.published)}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition-colors disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {form.published ? 'Unpublish' : 'Publish'}
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {error && <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">{error}</div>}

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Title *</label>
          <input
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            className="w-full text-2xl font-bold text-slate-900 border-0 outline-none bg-transparent"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Excerpt</label>
          <textarea
            value={form.excerpt}
            onChange={(e) => set('excerpt', e.target.value)}
            rows={2}
            className="w-full text-slate-700 border-0 outline-none resize-none bg-transparent"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
            Content * <span className="normal-case font-normal text-slate-300">(HTML supported)</span>
          </label>
          <textarea
            value={form.content}
            onChange={(e) => set('content', e.target.value)}
            rows={22}
            className="w-full text-sm text-slate-700 font-mono border border-slate-100 rounded-xl p-4 outline-none focus:ring-2 focus:ring-teal-500 resize-y bg-slate-50"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 grid grid-cols-2 gap-6">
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
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Read Time</label>
            <input
              value={form.readTime}
              onChange={(e) => set('readTime', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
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
      </div>
    </div>
  );
}
