'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Plus, Pencil, Trash2, Eye, EyeOff, Star, StarOff, Loader2,
  ArrowLeft, PenSquare,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { useLocale } from '@/components/providers/LocaleProvider';

interface Post {
  id: string; slug: string; title: string; excerpt: string;
  category: string; published: boolean; featured: boolean;
  readTime: string; createdAt: string; publishedAt: string | null;
}

interface SessionUser {
  id: string;
  email: string;
  role: string;
}

export default function SuperAdminBlogListPage() {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();
  const { t } = useLocale();

  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState('');

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((data) => setSessionUser(data.user ?? null))
      .catch(() => setSessionUser(null))
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    if (!authLoading && sessionUser && sessionUser.role !== 'SUPER_ADMIN') {
      router.replace('/dashboard');
    }
    if (!authLoading && !sessionUser) {
      router.replace('/login');
    }
  }, [sessionUser, authLoading, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/super-admin/blog');
      if (res.status === 401 || res.status === 403) { router.replace('/login'); return; }
      setPosts(await res.json());
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (sessionUser?.role === 'SUPER_ADMIN') load();
  }, [sessionUser, load]);

  const toggle = async (id: string, field: 'published' | 'featured', current: boolean) => {
    setActionId(id);
    try {
      const res = await fetch(`/api/super-admin/blog/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: !current }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showError('Update failed', data.error);
        return;
      }
      await load();
    } finally {
      setActionId('');
    }
  };

  const remove = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    setActionId(id);
    try {
      const res = await fetch(`/api/super-admin/blog/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        showError('Delete failed');
        return;
      }
      showSuccess(`"${title}" deleted.`);
      await load();
    } finally {
      setActionId('');
    }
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
          <Link href="/super-admin" className="text-slate-400 hover:text-slate-600 transition-colors" title="Back to Super Admin">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-lg flex items-center justify-center">
            <PenSquare className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Blog Admin</h1>
          <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
            {posts.length} post{posts.length !== 1 ? 's' : ''}
          </span>
        </div>
        <Link
          href="/super-admin/blog/new"
          className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white text-sm font-semibold rounded-xl hover:bg-teal-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> New Post
        </Link>
      </div>

      {/* Table */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <p className="text-lg font-medium">No posts yet.</p>
            <Link href="/super-admin/blog/new" className="mt-3 inline-block text-teal-600 text-sm font-semibold hover:underline">
              Create your first post →
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs text-slate-400 font-semibold uppercase tracking-wide">
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Featured</th>
                  <th className="px-5 py-3">Published</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-800 line-clamp-1">{post.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{post.excerpt}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                        {post.category}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          post.published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {post.published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => toggle(post.id, 'featured', post.featured)}
                        disabled={actionId === post.id}
                        className="text-slate-400 hover:text-amber-500 transition-colors disabled:opacity-40"
                      >
                        {post.featured
                          ? <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                          : <StarOff className="w-4 h-4" />}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">
                      {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {/* Preview */}
                        <a
                          href={`/blog/${post.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 text-slate-400 hover:text-teal-600 transition-colors"
                          title="Preview"
                        >
                          <Eye className="w-4 h-4" />
                        </a>
                        {/* Publish toggle */}
                        <button
                          onClick={() => toggle(post.id, 'published', post.published)}
                          disabled={actionId === post.id}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors disabled:opacity-40"
                          title={post.published ? 'Unpublish' : 'Publish'}
                        >
                          {post.published
                            ? <EyeOff className="w-4 h-4" />
                            : <Eye className="w-4 h-4 text-indigo-400" />}
                        </button>
                        {/* Edit */}
                        <Link
                          href={`/super-admin/blog/${post.id}`}
                          className="p-1.5 text-slate-400 hover:text-slate-700 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        {/* Delete */}
                        <button
                          onClick={() => remove(post.id, post.title)}
                          disabled={actionId === post.id}
                          className="p-1.5 text-slate-400 hover:text-red-500 transition-colors disabled:opacity-40"
                          title="Delete"
                        >
                          {actionId === post.id
                            ? <Loader2 className="w-4 h-4 animate-spin" />
                            : <Trash2 className="w-4 h-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
